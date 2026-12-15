import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Trophy, 
  Sparkles, 
  Camera, 
  RotateCw, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  AlertCircle, 
  ChevronDown, 
  ChevronUp, 
  Crown, 
  Send, 
  X, 
  ThumbsUp, 
  ThumbsDown, 
  Layers, 
  LayoutList, 
  LayoutGrid, 
  Info,
  Trash2,
  ArrowRight,
  Lock,
  Unlock
} from 'lucide-react';
import confetti from 'canvas-confetti';
import type { 
  CoupleSettings, 
  ScavengerPrompt, 
  ScavengerSubmission, 
  ScavengerMatchRecord, 
  ScavengerScoreboard, 
  ScavengerGameState, 
  ScavengerPlayer,
  Memory
} from '../types';
import { INITIAL_SCOREBOARD, getCouplePartners } from '../types';
import { 
  fetchScoreboard, 
  saveScoreboard, 
  fetchActiveGame, 
  saveActiveGame, 
  clearActiveGame,
  getCachedPlayer,
  setCachedPlayer,
  subscribeToScavengerEvents
} from '../services/scavengerHuntSync';
import { getAllThemes, getTheme, getPromptsByTheme } from '../data/scavengerHuntDecks';
import { uploadImage } from '../services/storageService';

interface ScavengerHuntProps {
  settings: CoupleSettings;
  memories?: Memory[];
  isUnlocked: boolean;
  onOpenUnlockModal: () => void;
  onSaveMemory?: (memory: Memory) => void;
  onViewScrapbook?: () => void;
}

export const ScavengerHunt: React.FC<ScavengerHuntProps> = ({
  settings,
  memories,
  isUnlocked,
  onOpenUnlockModal,
  onSaveMemory,
  onViewScrapbook,
}) => {
  // Always derive names with Stephanie first
  const [partner1, partner2] = getCouplePartners(settings);
  const stephName = partner1; // Stephanie
  const andrewName = partner2; // Andrew

  // Current active player on this device
  const [currentPlayer, setCurrentPlayer] = useState<ScavengerPlayer>(() => getCachedPlayer());

  // Scoreboard state (Stephanie first!)
  const [scoreboard, setScoreboard] = useState<ScavengerScoreboard>(INITIAL_SCOREBOARD);
  const [isScoreboardExpanded, setIsScoreboardExpanded] = useState<boolean>(false);

  // Active game state
  const [gameState, setGameState] = useState<ScavengerGameState | null>(null);
  const [selectedThemeId, setSelectedThemeId] = useState<string>('supermarket');
  const [selectedGoal, setSelectedGoal] = useState<number>(8); // Target verified finds to win

  // UI display modes to reduce scrolling
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [statusFilter, setStatusFilter] = useState<'all' | 'unfound' | 'found'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [expandedPromptId, setExpandedPromptId] = useState<string | null>(null);

  // Proof Submission Modal state
  const [submittingPrompt, setSubmittingPrompt] = useState<ScavengerPrompt | null>(null);
  const [proofImageFile, setProofImageFile] = useState<File | null>(null);
  const [proofImagePreview, setProofImagePreview] = useState<string | null>(null);
  const [defenseNote, setDefenseNote] = useState<string>('');
  const [isUploading, setIsUploading] = useState<boolean>(false);

  // Peer Verification modal state
  const [reviewingSubmission, setReviewingSubmission] = useState<ScavengerSubmission | null>(null);
  const [rejectionReason, setRejectionReason] = useState<string>('');
  const [showRejectInput, setShowRejectInput] = useState<boolean>(false);

  // Victory modal state
  const [victoryModalOpen, setVictoryModalOpen] = useState<boolean>(false);
  const [savedToScrapbook, setSavedToScrapbook] = useState<boolean>(false);

  // Dedicated post-match couple photo state
  const [couplePhotoFile, setCouplePhotoFile] = useState<File | null>(null);
  const [couplePhotoPreview, setCouplePhotoPreview] = useState<string | null>(null);
  const [isUploadingCouplePhoto, setIsUploadingCouplePhoto] = useState<boolean>(false);
  const [couplePhotoSaved, setCouplePhotoSaved] = useState<boolean>(false);
  const couplePhotoInputRef = useRef<HTMLInputElement>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Body scroll lock effect
  useEffect(() => {
    const isModalOpen = !!submittingPrompt || !!reviewingSubmission || victoryModalOpen;
    if (isModalOpen) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = originalOverflow;
      };
    }
  }, [submittingPrompt, reviewingSubmission, victoryModalOpen]);

  // Load scoreboard and active game on mount
  useEffect(() => {
    let isMounted = true;
    async function loadData() {
      try {
        const [sb, ag] = await Promise.all([
          fetchScoreboard(settings),
          fetchActiveGame(settings),
        ]);
        if (isMounted) {
          if (sb) setScoreboard(sb);
          if (ag) setGameState(ag);
        }
      } catch (err) {
        console.warn('Error loading scavenger data:', err);
      }
    }
    loadData();

    return () => {
      isMounted = false;
    };
  }, [settings]);

  // Listen to Supabase Realtime events for live 2-player sync
  useEffect(() => {
    const unsubscribe = subscribeToScavengerEvents(settings, (event, payload) => {
      if (event === 'scoreboard_update' && payload) {
        setScoreboard(payload);
      } else if (event === 'game_state_update' && payload) {
        setGameState(payload);
        if (payload.status === 'completed' && payload.winner) {
          setVictoryModalOpen(true);
          try {
            confetti({ particleCount: 90, spread: 65, origin: { y: 0.6 } });
          } catch {
            // ignore
          }
        }
      } else if (event === 'game_cleared') {
        setGameState(null);
        setVictoryModalOpen(false);
      }
    });

    return () => {
      unsubscribe();
    };
  }, [settings]);

  const handleSelectPlayer = (p: ScavengerPlayer) => {
    setCurrentPlayer(p);
    setCachedPlayer(p);
  };

  // Start new match
  const handleStartMatch = async (themeId: string, goal: number) => {
    if (!isUnlocked) {
      onOpenUnlockModal();
      return;
    }
    const allThemePrompts = getPromptsByTheme(themeId);
    const shuffled = [...allThemePrompts].sort(() => Math.random() - 0.5);
    const activePrompts = shuffled.slice(0, 20);

    const theme = getTheme(themeId);
    const newGame: ScavengerGameState = {
      matchId: `match-${Date.now()}`,
      themeId,
      themeName: theme.name,
      targetGoal: goal,
      status: 'active',
      activePrompts,
      submissions: [],
      swappedPromptIds: {
        Stephanie: [],
        Andrew: [],
      },
      stephanieScore: 0,
      andrewScore: 0,
      stephanieVerifiedCount: 0,
      andrewVerifiedCount: 0,
      startedAt: Date.now(),
    };

    setGameState(newGame);
    await saveActiveGame(newGame, settings);
  };

  // Swap challenge card
  const handleSwapPrompt = async (promptId: string) => {
    if (!isUnlocked) {
      onOpenUnlockModal();
      return;
    }
    if (!gameState) return;
    const themePrompts = getPromptsByTheme(gameState.themeId);
    const activeIds = new Set(gameState.activePrompts.map((p) => p.id));
    const availablePool = themePrompts.filter((p) => !activeIds.has(p.id));

    if (availablePool.length === 0) {
      alert('You have explored the entire challenge deck for this theme!');
      return;
    }

    const randomReplacement = availablePool[Math.floor(Math.random() * availablePool.length)];
    const newActivePrompts = gameState.activePrompts.map((p) => 
      p.id === promptId ? randomReplacement : p
    );

    const playerSwaps = [...(gameState.swappedPromptIds[currentPlayer] || []), promptId];

    const updatedGame: ScavengerGameState = {
      ...gameState,
      activePrompts: newActivePrompts,
      swappedPromptIds: {
        ...gameState.swappedPromptIds,
        [currentPlayer]: playerSwaps,
      },
    };

    setGameState(updatedGame);
    await saveActiveGame(updatedGame, settings);
  };

  // Submit proof handlers
  const handleInitiateSubmission = (prompt: ScavengerPrompt) => {
    if (!isUnlocked) {
      onOpenUnlockModal();
      return;
    }
    setSubmittingPrompt(prompt);
    setProofImageFile(null);
    setProofImagePreview(null);
    setDefenseNote('');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setProofImageFile(file);
      const url = URL.createObjectURL(file);
      setProofImagePreview(url);
    }
  };

  const handleSubmitProof = async () => {
    if (!gameState || !submittingPrompt || !proofImageFile) return;

    setIsUploading(true);
    try {
      const uploadResult = await uploadImage(proofImageFile, settings);

      const submission: ScavengerSubmission = {
        id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        promptId: submittingPrompt.id,
        promptTitle: submittingPrompt.title,
        promptIcon: submittingPrompt.icon,
        player: currentPlayer,
        timestamp: Date.now(),
        photoUrl: uploadResult.url,
        defenseNote: defenseNote.trim() || undefined,
        status: 'pending',
        pointsEarned: submittingPrompt.points,
      };

      const updatedSubmissions = [submission, ...gameState.submissions];
      const updatedGame: ScavengerGameState = {
        ...gameState,
        submissions: updatedSubmissions,
      };

      setGameState(updatedGame);
      await saveActiveGame(updatedGame, settings);

      setSubmittingPrompt(null);
      setProofImageFile(null);
      setProofImagePreview(null);
      setDefenseNote('');
    } catch (err) {
      console.error('Error submitting proof:', err);
      alert('Failed to process photo proof. Please try again.');
    } finally {
      setIsUploading(false);
    }
  };

  // Verification approvals & rejections
  const handleApproveSubmission = async (submission: ScavengerSubmission) => {
    if (!isUnlocked) {
      onOpenUnlockModal();
      return;
    }
    if (!gameState) return;

    const verifyingPlayer = currentPlayer;
    const submitter = submission.player;

    const updatedSubmissions = gameState.submissions.map((s) => {
      if (s.id === submission.id) {
        return {
          ...s,
          status: 'approved' as const,
          verifiedBy: verifyingPlayer,
          verifiedAt: Date.now(),
        };
      }
      return s;
    });

    const isSteph = submitter === 'Stephanie';
    const newStephCount = isSteph 
      ? gameState.stephanieVerifiedCount + 1 
      : gameState.stephanieVerifiedCount;
    const newStephScore = isSteph 
      ? gameState.stephanieScore + submission.pointsEarned 
      : gameState.stephanieScore;

    const isAndrew = submitter === 'Andrew';
    const newAndrewCount = isAndrew 
      ? gameState.andrewVerifiedCount + 1 
      : gameState.andrewVerifiedCount;
    const newAndrewScore = isAndrew 
      ? gameState.andrewScore + submission.pointsEarned 
      : gameState.andrewScore;

    let winner: ScavengerPlayer | undefined = undefined;
    let newStatus = gameState.status;

    if (newStephCount >= gameState.targetGoal) {
      winner = 'Stephanie';
      newStatus = 'completed';
    } else if (newAndrewCount >= gameState.targetGoal) {
      winner = 'Andrew';
      newStatus = 'completed';
    }

    const updatedGame: ScavengerGameState = {
      ...gameState,
      submissions: updatedSubmissions,
      stephanieScore: newStephScore,
      andrewScore: newAndrewScore,
      stephanieVerifiedCount: newStephCount,
      andrewVerifiedCount: newAndrewCount,
      status: newStatus,
      winner,
      completedAt: newStatus === 'completed' ? Date.now() : undefined,
    };

    setGameState(updatedGame);
    await saveActiveGame(updatedGame, settings);
    setReviewingSubmission(null);

    if (newStatus === 'completed' && winner) {
      setVictoryModalOpen(true);
      try {
        confetti({ particleCount: 110, spread: 75, origin: { y: 0.6 } });
      } catch {
        // ignore
      }
      await recordMatchCompletion(updatedGame, winner);
    }
  };

  const handleRejectSubmission = async (submission: ScavengerSubmission) => {
    if (!isUnlocked) {
      onOpenUnlockModal();
      return;
    }
    if (!gameState) return;

    const verifyingPlayer = currentPlayer;
    const updatedSubmissions = gameState.submissions.map((s) => {
      if (s.id === submission.id) {
        return {
          ...s,
          status: 'rejected' as const,
          verifiedBy: verifyingPlayer,
          verifiedAt: Date.now(),
          rejectionReason: rejectionReason.trim() || 'Partner challenged proof validity',
        };
      }
      return s;
    });

    const updatedGame: ScavengerGameState = {
      ...gameState,
      submissions: updatedSubmissions,
    };

    setGameState(updatedGame);
    await saveActiveGame(updatedGame, settings);
    setReviewingSubmission(null);
    setShowRejectInput(false);
    setRejectionReason('');
  };

  const recordMatchCompletion = async (game: ScavengerGameState, winner: ScavengerPlayer) => {
    const isStephWinner = winner === 'Stephanie';
    const isAndrewWinner = winner === 'Andrew';

    const matchRecord: ScavengerMatchRecord = {
      id: game.matchId,
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      timestamp: Date.now(),
      themeId: game.themeId,
      themeName: game.themeName,
      winner,
      stephanieScore: game.stephanieScore,
      andrewScore: game.andrewScore,
      stephanieVerifiedCount: game.stephanieVerifiedCount,
      andrewVerifiedCount: game.andrewVerifiedCount,
      targetGoal: game.targetGoal,
      photos: game.submissions
        .filter((s) => s.status === 'approved')
        .map((s) => ({
          player: s.player,
          title: s.promptTitle,
          photoUrl: s.photoUrl,
          note: s.defenseNote,
        })),
    };

    const updatedScoreboard: ScavengerScoreboard = {
      stephanieWins: scoreboard.stephanieWins + (isStephWinner ? 1 : 0),
      andrewWins: scoreboard.andrewWins + (isAndrewWinner ? 1 : 0),
      totalMatches: scoreboard.totalMatches + 1,
      matchHistory: [matchRecord, ...scoreboard.matchHistory],
      lastUpdated: Date.now(),
    };

    setScoreboard(updatedScoreboard);
    await saveScoreboard(updatedScoreboard, settings);
  };

  // DISCARD GAME AND DO NOT COUNT TOWARDS SCOREBOARD
  const handleDiscardMatchWithoutScore = async () => {
    if (!isUnlocked) {
      onOpenUnlockModal();
      return;
    }
    if (confirm('End and discard this match? It will NOT count toward the scoreboard or match history.')) {
      await clearActiveGame(settings);
      setGameState(null);
      setVictoryModalOpen(false);
    }
  };

  // Dedicated Corkboard Memory ID for The Hunt rivalry post
  const THE_HUNT_CORKBOARD_ID = 'the-hunt-rivalry-corkboard-post';

  const existingHuntMemory = useMemo(() => {
    return memories?.find((m) => m.id === THE_HUNT_CORKBOARD_ID);
  }, [memories]);

  const handleCouplePhotoSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setCouplePhotoFile(file);
      const url = URL.createObjectURL(file);
      setCouplePhotoPreview(url);
      setCouplePhotoSaved(false);
    }
  };

  const handleSaveCoupleSelfieToCorkboard = async () => {
    if (!isUnlocked) {
      onOpenUnlockModal();
      return;
    }
    if (!couplePhotoFile || !onSaveMemory || !gameState) return;

    setIsUploadingCouplePhoto(true);
    try {
      const uploadRes = await uploadImage(couplePhotoFile, settings);
      const theme = getTheme(gameState.themeId);
      const todayFormatted = new Date().toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric', 
        year: 'numeric' 
      });

      // Format caption with score underneath the picture (Stephanie always first!)
      const photoCaption = `${theme.icon} ${theme.name} (${todayFormatted}) — ${stephName}: ${gameState.stephanieScore} pts vs ${andrewName}: ${gameState.andrewScore} pts • Winner: ${gameState.winner || 'Tie'} 🏆`;

      const newPhotoItem = {
        id: `hunt-selfie-${Date.now()}`,
        url: uploadRes.url,
        caption: photoCaption,
      };

      const existing = memories?.find((m) => m.id === THE_HUNT_CORKBOARD_ID);

      let targetMemory: Memory;
      if (existing) {
        // Add new match couple photo to the front of this single post
        targetMemory = {
          ...existing,
          date: new Date().toISOString().split('T')[0],
          photos: [newPhotoItem, ...existing.photos],
          note: `🏆 Our all-time Scavenger Hunt rivalry album! Total Matches: ${scoreboard.totalMatches}. Leaderboard: ${stephName}: ${scoreboard.stephanieWins} wins vs ${andrewName}: ${scoreboard.andrewWins} wins. Flip through to see every post-match couple photo with our scores! ✨`,
        };
      } else {
        targetMemory = {
          id: THE_HUNT_CORKBOARD_ID,
          title: '🏆 The Hunt: Couples Showdown',
          date: new Date().toISOString().split('T')[0],
          location: {
            name: 'Showdown Arena',
            city: theme.shortName,
            lat: 39.8283,
            lng: -98.5795,
          },
          photos: [newPhotoItem],
          note: `🏆 Our all-time Scavenger Hunt rivalry album! Total Matches: ${scoreboard.totalMatches}. Leaderboard: ${stephName}: ${scoreboard.stephanieWins} wins vs ${andrewName}: ${scoreboard.andrewWins} wins. Flip through to see every post-match couple photo with our scores! ✨`,
          writtenBy: 'Both',
          mood: 'laughing',
          tags: ['The Hunt', 'Couples Rivalry', 'Date Night'],
          tapeStyle: 'rose',
          sticker: 'camera',
          createdAt: Date.now(),
        };
      }

      onSaveMemory(targetMemory);
      setCouplePhotoSaved(true);

      confetti({
        particleCount: 50,
        spread: 60,
        origin: { y: 0.6 },
      });
    } catch (err) {
      console.error('Failed to save couple photo to corkboard:', err);
      alert('Failed to upload photo. Please try again.');
    } finally {
      setIsUploadingCouplePhoto(false);
    }
  };

  const handleResetScoreboard = async () => {
    if (!isUnlocked) {
      onOpenUnlockModal();
      return;
    }
    if (confirm('Reset scoreboard back to default (Stephanie: 0, Andrew: 1)?')) {
      setScoreboard(INITIAL_SCOREBOARD);
      await saveScoreboard(INITIAL_SCOREBOARD, settings);
    }
  };

  const pendingApprovalsForMe = useMemo(() => {
    if (!gameState) return [];
    return gameState.submissions.filter(
      (s) => s.status === 'pending' && s.player !== currentPlayer
    );
  }, [gameState, currentPlayer]);

  const categories = useMemo(() => {
    if (!gameState) return [];
    const set = new Set(gameState.activePrompts.map((p) => p.category));
    return ['all', ...Array.from(set)];
  }, [gameState]);

  const displayedPrompts = useMemo(() => {
    if (!gameState) return [];
    let list = gameState.activePrompts;
    if (categoryFilter !== 'all') {
      list = list.filter((p) => p.category === categoryFilter);
    }
    if (statusFilter === 'unfound') {
      list = list.filter((p) => {
        const sub = gameState.submissions.find(
          (s) => s.promptId === p.id && s.player === currentPlayer && s.status === 'approved'
        );
        return !sub;
      });
    } else if (statusFilter === 'found') {
      list = list.filter((p) => {
        const sub = gameState.submissions.find(
          (s) => s.promptId === p.id && s.player === currentPlayer && s.status === 'approved'
        );
        return !!sub;
      });
    }
    return list;
  }, [gameState, categoryFilter, statusFilter, currentPlayer]);

  const getSubmissionForPrompt = (promptId: string, player: ScavengerPlayer) => {
    if (!gameState) return null;
    return gameState.submissions.find(
      (s) => s.promptId === promptId && s.player === player
    );
  };

  const themesList = getAllThemes();

  return (
    <div className="max-w-5xl mx-auto px-2 sm:px-4 py-3 pb-20">
      {/* =========================================================================
          CONDENSED TOP BAR: SCOREBOARD + PLAYER TOGGLE (Stephanie Always First)
      ========================================================================= */}
      <section className="bg-stone-900 text-white rounded-2xl p-2.5 sm:p-3 shadow-md border border-stone-800 mb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Brand & Scores */}
          <div className="flex items-center gap-2 sm:gap-3">
            <span className="text-lg">🛒</span>
            <span className="font-extrabold text-xs sm:text-sm tracking-tight text-stone-100 hidden sm:inline">
              The Hunt
            </span>

            {/* Compact Scoreboard Pill - Stephanie ALWAYS First */}
            <div className="inline-flex items-center gap-2 bg-stone-950/80 px-2.5 py-1 rounded-xl border border-stone-800 text-xs">
              <span className="inline-flex items-center gap-1 font-bold text-rose-300">
                <Crown className="w-3 h-3 text-amber-400" />
                <span>{stephName}:</span>
                <strong className="text-white text-sm">{scoreboard.stephanieWins}</strong>
              </span>
              <span className="text-stone-600">:</span>
              <span className="inline-flex items-center gap-1 font-bold text-indigo-300">
                <span>🧢 {andrewName}:</span>
                <strong className="text-white text-sm">{scoreboard.andrewWins}</strong>
              </span>
            </div>

            {/* History Toggle */}
            <button
              onClick={() => setIsScoreboardExpanded(!isScoreboardExpanded)}
              className="inline-flex items-center gap-1 text-[11px] text-stone-400 hover:text-white px-1.5 py-0.5 rounded-lg hover:bg-stone-800 transition-colors cursor-pointer"
            >
              <span>{scoreboard.totalMatches} {scoreboard.totalMatches === 1 ? 'match' : 'matches'}</span>
              {isScoreboardExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            </button>

            {existingHuntMemory && onViewScrapbook && (
              <button
                onClick={onViewScrapbook}
                className="hidden sm:inline-flex items-center gap-1 text-[11px] text-rose-300 hover:text-white px-2 py-0.5 rounded-lg bg-stone-950/70 hover:bg-stone-800 border border-stone-800 transition-colors cursor-pointer"
                title="View the dedicated The Hunt album on the corkboard"
              >
                <span>📌 Corkboard Post ({existingHuntMemory.photos.length})</span>
              </button>
            )}
          </div>

          {/* Right: Player Switcher & Discard Action */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <div className="inline-flex rounded-lg bg-stone-950 p-0.5 border border-stone-800 text-[11px] font-bold">
              <button
                onClick={() => handleSelectPlayer('Stephanie')}
                className={`px-2 py-0.5 rounded-md transition-all cursor-pointer ${
                  currentPlayer === 'Stephanie'
                    ? 'bg-rose-500 text-white shadow-xs'
                    : 'text-stone-400 hover:text-stone-200'
                }`}
              >
                👑 {stephName}
              </button>
              <button
                onClick={() => handleSelectPlayer('Andrew')}
                className={`px-2 py-0.5 rounded-md transition-all cursor-pointer ${
                  currentPlayer === 'Andrew'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-stone-400 hover:text-stone-200'
                }`}
              >
                🧢 {andrewName}
              </button>
            </div>

            {/* Spectator or Unlocked Status Pill */}
            {!isUnlocked ? (
              <button
                onClick={onOpenUnlockModal}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold text-amber-300 bg-amber-950/70 border border-amber-800/80 hover:bg-amber-900 transition-colors cursor-pointer"
                title="Unlock couple editor mode with passcode"
              >
                <Lock className="w-3 h-3 text-amber-400" />
                <span className="hidden sm:inline">Spectator (Unlock)</span>
                <span className="sm:hidden">Unlock</span>
              </button>
            ) : (
              <span className="inline-flex items-center gap-1 text-[11px] text-emerald-400 font-semibold px-1.5 py-0.5 rounded-md bg-emerald-950/40 border border-emerald-900/50">
                <Unlock className="w-3 h-3 text-emerald-400" />
                <span className="hidden sm:inline">Couple Mode</span>
              </span>
            )}

            {/* Prominent Discard Match Button if in active match */}
            {gameState && gameState.status === 'active' && (
              <button
                onClick={handleDiscardMatchWithoutScore}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold text-rose-300 bg-rose-950/60 hover:bg-rose-900 border border-rose-800 transition-all cursor-pointer"
                title="End this game now without recording any score to the scoreboard"
              >
                <Trash2 className="w-3 h-3 text-rose-400" />
                <span className="hidden sm:inline">End (Don't Count)</span>
                <span className="sm:hidden">End</span>
              </button>
            )}
          </div>
        </div>

        {/* Collapsible Match History */}
        {isScoreboardExpanded && (
          <div className="mt-2.5 pt-2 border-t border-stone-800 space-y-1.5 text-xs">
            <div className="flex items-center justify-between text-stone-400 text-[11px]">
              <span>Match History (Leader: {scoreboard.stephanieWins > scoreboard.andrewWins ? `${stephName} 👑` : scoreboard.andrewWins > scoreboard.stephanieWins ? `${andrewName} 🧢` : 'Tied'})</span>
              {isUnlocked && (
                <button
                  onClick={handleResetScoreboard}
                  className="text-stone-500 hover:text-rose-400 text-[10px]"
                >
                  Reset
                </button>
              )}
            </div>
            <div className="max-h-40 overflow-y-auto space-y-1 pr-1">
              {scoreboard.matchHistory.map((m) => (
                <div 
                  key={m.id}
                  className="bg-stone-950/60 border border-stone-800 rounded-lg px-2.5 py-1.5 flex items-center justify-between text-[11px]"
                >
                  <div>
                    <span className="font-bold text-stone-200">{m.themeName}</span>
                    <span className="text-stone-500 ml-2">({m.date})</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-rose-300 font-semibold">{stephName}: {m.stephanieScore}</span>
                    <span className="text-stone-600">-</span>
                    <span className="text-indigo-300 font-semibold">{andrewName}: {m.andrewScore}</span>
                    <span className="text-amber-400 font-bold ml-1">🏆 {m.winner}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Peer Verification Alert Banner */}
      {pendingApprovalsForMe.length > 0 && (
        <div className="mb-3 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs font-bold flex items-center justify-between gap-2 shadow-xs animate-pulse">
          <div className="flex items-center gap-2 truncate">
            <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            <span className="truncate">
              {pendingApprovalsForMe.length} find from {pendingApprovalsForMe[0].player} awaiting your review!
            </span>
          </div>
          <button
            onClick={() => setReviewingSubmission(pendingApprovalsForMe[0])}
            className="px-2 py-0.5 bg-amber-600 hover:bg-amber-700 text-white rounded-md text-[11px] font-bold shrink-0 cursor-pointer"
          >
            Review Now
          </button>
        </div>
      )}

      {/* =========================================================================
          VIEW A: CONDENSED LOBBY (FAST PICK & LAUNCH)
      ========================================================================= */}
      {!gameState || gameState.status === 'completed' ? (
        <div className="bg-white rounded-2xl p-3.5 sm:p-5 border border-stone-200/90 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-stone-100 pb-2.5 mb-3">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-stone-900 flex items-center gap-1.5">
                <span>Choose Adventure Theme</span>
                <span className="text-xs font-normal text-stone-500">(7 decks)</span>
              </h2>
            </div>

            {/* Goal Selector (Inline) */}
            <div className="flex items-center gap-1.5 text-xs">
              <span className="font-bold text-stone-500 uppercase tracking-wider text-[10px]">Win Goal:</span>
              {[5, 8, 10, 12].map((num) => (
                <button
                  key={num}
                  onClick={() => setSelectedGoal(num)}
                  className={`px-2 py-0.5 rounded-md text-xs font-bold border transition-all cursor-pointer ${
                    selectedGoal === num
                      ? 'bg-stone-900 text-white border-stone-900'
                      : 'bg-stone-50 text-stone-600 border-stone-200 hover:bg-stone-100'
                  }`}
                >
                  {num} finds
                </button>
              ))}
            </div>
          </div>

          {/* Compact Themes Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
            {themesList.map((t) => {
              const isSelected = selectedThemeId === t.id;
              return (
                <div
                  key={t.id}
                  onClick={() => setSelectedThemeId(t.id)}
                  className={`p-2.5 rounded-xl border transition-all cursor-pointer text-left flex flex-col justify-between ${
                    isSelected
                      ? 'border-rose-500 bg-rose-50/50 shadow-xs ring-2 ring-rose-500/20'
                      : 'border-stone-200 bg-stone-50/40 hover:bg-stone-50 hover:border-stone-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xl">{t.icon}</span>
                    <span className="text-[10px] font-bold text-stone-400">
                      {t.promptCount}
                    </span>
                  </div>
                  <div className="mt-1.5">
                    <h3 className="font-bold text-stone-900 text-xs truncate">
                      {t.shortName}
                    </h3>
                    <p className="text-stone-500 text-[10px] truncate">
                      {t.subtitle}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Launch Button Inline */}
          <div className="mt-3.5 pt-3 border-t border-stone-100 flex items-center justify-between gap-3">
            <span className="text-xs text-stone-500 truncate">
              {isUnlocked ? (
                <>Ready to hunt in <strong>{getTheme(selectedThemeId).shortName}</strong> as <strong>{currentPlayer}</strong></>
              ) : (
                <span className="text-amber-700 flex items-center gap-1 font-medium">
                  <Lock className="w-3 h-3 text-amber-600 shrink-0" />
                  <span>Passcode required to start a match &amp; log scores</span>
                </span>
              )}
            </span>
            <button
              onClick={() => handleStartMatch(selectedThemeId, selectedGoal)}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-rose-500 to-indigo-600 hover:from-rose-600 hover:to-indigo-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all active:scale-95 cursor-pointer shrink-0"
            >
              {!isUnlocked && <Lock className="w-3.5 h-3.5" />}
              {isUnlocked && <Sparkles className="w-3.5 h-3.5" />}
              <span>{isUnlocked ? 'Start Hunt' : 'Unlock to Play'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      ) : (
        /* =========================================================================
            VIEW B: CONDENSED ACTIVE MATCH (MINIMAL SCROLLING)
        ========================================================================= */
        <div className="space-y-2.5">
          {/* Slim Live Progress Bar (Stephanie Always First) */}
          <div className="bg-white rounded-2xl p-2.5 sm:p-3 border border-stone-200 shadow-xs">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-extrabold text-stone-900 flex items-center gap-1 text-xs">
                <span>🛒 {gameState.themeName}</span>
                <span className="text-stone-400 font-normal">| Goal: {gameState.targetGoal} finds</span>
              </span>

              {/* Explicit Way to End Game Without Score */}
              <button
                onClick={handleDiscardMatchWithoutScore}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-600 hover:text-rose-800 hover:bg-rose-50 px-2 py-0.5 rounded-md transition-colors cursor-pointer"
                title="Cancel match immediately without recording any score"
              >
                <Trash2 className="w-3 h-3" />
                <span>End Game (No Score)</span>
              </button>
            </div>

            {/* 2-Player Head-to-Head Inline Progress Bars */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              {/* Stephanie (First) */}
              <div className="bg-rose-50/80 border border-rose-200 rounded-xl p-2">
                <div className="flex items-center justify-between font-bold text-xs">
                  <span className="text-rose-700 flex items-center gap-1 truncate">
                    👑 {stephName} {currentPlayer === 'Stephanie' && '(You)'}
                  </span>
                  <span className="text-stone-900 font-black text-xs">
                    {gameState.stephanieVerifiedCount}/{gameState.targetGoal} <span className="text-[10px] text-stone-500 font-normal">({gameState.stephanieScore}p)</span>
                  </span>
                </div>
                <div className="w-full bg-rose-200/60 rounded-full h-1.5 mt-1 overflow-hidden">
                  <div 
                    className="bg-rose-500 h-1.5 rounded-full transition-all"
                    style={{ width: `${Math.min(100, (gameState.stephanieVerifiedCount / gameState.targetGoal) * 100)}%` }}
                  />
                </div>
              </div>

              {/* Andrew (Second) */}
              <div className="bg-indigo-50/80 border border-indigo-200 rounded-xl p-2">
                <div className="flex items-center justify-between font-bold text-xs">
                  <span className="text-indigo-700 flex items-center gap-1 truncate">
                    🧢 {andrewName} {currentPlayer === 'Andrew' && '(You)'}
                  </span>
                  <span className="text-stone-900 font-black text-xs">
                    {gameState.andrewVerifiedCount}/{gameState.targetGoal} <span className="text-[10px] text-stone-500 font-normal">({gameState.andrewScore}p)</span>
                  </span>
                </div>
                <div className="w-full bg-indigo-200/60 rounded-full h-1.5 mt-1 overflow-hidden">
                  <div 
                    className="bg-indigo-600 h-1.5 rounded-full transition-all"
                    style={{ width: `${Math.min(100, (gameState.andrewVerifiedCount / gameState.targetGoal) * 100)}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Compact Filter Strip & View Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-1.5 px-1 text-xs">
            {/* Status Filter */}
            <div className="flex items-center gap-1">
              {(['all', 'unfound', 'found'] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={`px-2 py-0.5 rounded-md text-[11px] font-bold capitalize transition-all cursor-pointer ${
                    statusFilter === st
                      ? 'bg-stone-900 text-white'
                      : 'bg-white text-stone-600 border border-stone-200 hover:bg-stone-50'
                  }`}
                >
                  {st === 'all' ? `All (${gameState.activePrompts.length})` : st}
                </button>
              ))}
            </div>

            {/* Layout Toggle (List vs Grid) */}
            <div className="inline-flex rounded-lg bg-stone-100 p-0.5 border border-stone-200">
              <button
                onClick={() => setViewMode('list')}
                className={`p-1 rounded-md text-xs transition-colors cursor-pointer ${
                  viewMode === 'list' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-500 hover:text-stone-900'
                }`}
                title="Compact List View"
              >
                <LayoutList className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setViewMode('grid')}
                className={`p-1 rounded-md text-xs transition-colors cursor-pointer ${
                  viewMode === 'grid' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-500 hover:text-stone-900'
                }`}
                title="Grid View"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* =====================================================================
              CHALLENGE CARDS (COMPACT LIST OR COMPACT GRID)
          ===================================================================== */}
          {viewMode === 'list' ? (
            /* ULTRA-COMPACT LIST VIEW (Barely any scrolling) */
            <div className="space-y-1.5">
              {displayedPrompts.map((prompt) => {
                const mySub = getSubmissionForPrompt(prompt.id, currentPlayer);
                const partnerPlayer: ScavengerPlayer = currentPlayer === 'Stephanie' ? 'Andrew' : 'Stephanie';
                const isFoundByMe = mySub?.status === 'approved';
                const isPending = mySub?.status === 'pending';
                const isRejected = mySub?.status === 'rejected';
                const isExpanded = expandedPromptId === prompt.id;

                return (
                  <div
                    key={prompt.id}
                    className={`bg-white rounded-xl border transition-all p-2 sm:px-3 sm:py-2 flex flex-col justify-between shadow-2xs ${
                      isFoundByMe 
                        ? 'border-emerald-300 bg-emerald-50/20' 
                        : 'border-stone-200 hover:border-stone-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      {/* Left: Icon, Title & points */}
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-xl shrink-0">{prompt.icon}</span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-bold text-stone-900 text-xs sm:text-sm truncate">
                              {prompt.title}
                            </span>
                            <span className="text-[10px] font-extrabold px-1.5 py-0.2 rounded-md bg-amber-50 text-amber-700 border border-amber-200 shrink-0">
                              +{prompt.points}p
                            </span>
                            {isFoundByMe && (
                              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-1.5 py-0.2 rounded-md shrink-0">
                                ✓ Found
                              </span>
                            )}
                            {isPending && (
                              <span className="text-[10px] font-bold text-amber-700 bg-amber-100 px-1.5 py-0.2 rounded-md shrink-0">
                                ⏳ Pending Review
                              </span>
                            )}
                            {isRejected && (
                              <span className="text-[10px] font-bold text-rose-700 bg-rose-100 px-1.5 py-0.2 rounded-md shrink-0">
                                ✕ Retry
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-stone-500 truncate max-w-sm sm:max-w-xl">
                            {prompt.description}
                          </p>
                        </div>
                      </div>

                      {/* Right: Quick Actions */}
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => setExpandedPromptId(isExpanded ? null : prompt.id)}
                          className="p-1 text-stone-400 hover:text-stone-700 rounded-md hover:bg-stone-100 transition-colors"
                          title="View description & hint"
                        >
                          <Info className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleSwapPrompt(prompt.id)}
                          className="p-1 text-stone-400 hover:text-stone-700 rounded-md hover:bg-stone-100 transition-colors"
                          title="Swap challenge card"
                        >
                          <RotateCw className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleInitiateSubmission(prompt)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold transition-all active:scale-95 cursor-pointer ${
                            isFoundByMe
                              ? 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                              : 'bg-rose-500 hover:bg-rose-600 text-white shadow-2xs'
                          }`}
                        >
                          <Camera className="w-3 h-3" />
                          <span>{isFoundByMe ? 'Retake' : 'Snap'}</span>
                        </button>
                      </div>
                    </div>

                    {/* Expandable Hint / Criteria Details */}
                    {isExpanded && (
                      <div className="mt-2 pt-2 border-t border-stone-100 text-[11px] text-stone-600 space-y-1">
                        <div><strong className="text-stone-800">Criteria:</strong> {prompt.description}</div>
                        {prompt.hint && (
                          <div className="text-stone-500"><strong className="text-stone-700">Hint:</strong> {prompt.hint}</div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            /* COMPACT GRID VIEW (Tight 2-3 column cards) */
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
              {displayedPrompts.map((prompt) => {
                const mySub = getSubmissionForPrompt(prompt.id, currentPlayer);
                const isFoundByMe = mySub?.status === 'approved';
                const isPending = mySub?.status === 'pending';

                return (
                  <div
                    key={prompt.id}
                    className={`bg-white rounded-xl border p-2.5 flex flex-col justify-between shadow-2xs ${
                      isFoundByMe ? 'border-emerald-300 bg-emerald-50/20' : 'border-stone-200'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-xl">{prompt.icon}</span>
                        <span className="text-[10px] font-extrabold px-1.5 py-0.2 rounded-md bg-amber-50 text-amber-700 border border-amber-200">
                          +{prompt.points}p
                        </span>
                      </div>
                      <h4 className="font-bold text-stone-900 text-xs mt-1 truncate">
                        {prompt.title}
                      </h4>
                      <p className="text-stone-500 text-[11px] line-clamp-2 mt-0.5 leading-snug">
                        {prompt.description}
                      </p>
                    </div>

                    <div className="mt-2 pt-2 border-t border-stone-100 flex items-center justify-between">
                      <button
                        onClick={() => handleSwapPrompt(prompt.id)}
                        className="p-1 text-stone-400 hover:text-stone-700 text-[10px] flex items-center gap-0.5"
                      >
                        <RotateCw className="w-3 h-3" />
                        <span>Swap</span>
                      </button>

                      <button
                        onClick={() => handleInitiateSubmission(prompt)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-rose-500 hover:bg-rose-600 text-white cursor-pointer"
                      >
                        <Camera className="w-3 h-3" />
                        <span>Snap</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* =========================================================================
          MODAL 1: COMPACT PHOTO PROOF SUBMISSION
      ========================================================================= */}
      {submittingPrompt && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-900/70 backdrop-blur-xs flex items-center justify-center p-3">
          <div className="bg-white rounded-2xl max-w-sm w-full p-4 shadow-xl border border-stone-200 relative animate-in fade-in zoom-in-95 duration-150">
            <button
              onClick={() => setSubmittingPrompt(null)}
              className="absolute top-3 right-3 p-1.5 text-stone-400 hover:text-stone-700 rounded-full"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2">
              <span className="text-2xl">{submittingPrompt.icon}</span>
              <div>
                <h3 className="font-bold text-stone-900 text-sm truncate max-w-[200px]">
                  {submittingPrompt.title}
                </h3>
                <span className="text-[11px] font-bold text-amber-600">
                  +{submittingPrompt.points} Points
                </span>
              </div>
            </div>

            {/* Photo Preview / Capture */}
            <div className="mt-3">
              {proofImagePreview ? (
                <div className="relative rounded-xl overflow-hidden bg-black aspect-video flex items-center justify-center">
                  <img src={proofImagePreview} alt="Proof" className="w-full h-full object-contain" />
                  <button
                    onClick={() => {
                      setProofImageFile(null);
                      setProofImagePreview(null);
                    }}
                    className="absolute top-1.5 right-1.5 p-1 bg-black/70 text-white rounded-full"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div 
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-stone-300 hover:border-rose-400 rounded-xl p-4 text-center cursor-pointer bg-stone-50"
                >
                  <Camera className="w-6 h-6 text-stone-400 mx-auto mb-1" />
                  <p className="text-xs font-bold text-stone-700">Snap or Upload Proof</p>
                </div>
              )}
              <input 
                type="file" 
                ref={fileInputRef} 
                accept="image/*" 
                capture="environment" 
                onChange={handleFileChange} 
                className="hidden" 
              />
            </div>

            {/* Defense Note */}
            <input
              type="text"
              value={defenseNote}
              onChange={(e) => setDefenseNote(e.target.value)}
              placeholder="Defense note (optional)..."
              className="mt-2.5 w-full px-3 py-1.5 rounded-lg border border-stone-200 text-xs focus:outline-hidden"
            />

            <div className="mt-3 flex justify-end gap-2">
              <button
                onClick={() => setSubmittingPrompt(null)}
                className="px-3 py-1.5 text-xs text-stone-600 hover:bg-stone-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                disabled={!proofImageFile || isUploading}
                onClick={handleSubmitProof}
                className="px-4 py-1.5 bg-rose-500 hover:bg-rose-600 disabled:bg-stone-300 text-white text-xs font-bold rounded-lg shadow-xs cursor-pointer flex items-center gap-1.5"
              >
                {isUploading ? <RotateCw className="w-3 h-3 animate-spin" /> : <Send className="w-3 h-3" />}
                <span>{isUploading ? 'Sending...' : 'Submit'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL 2: PEER VERIFICATION MODAL
      ========================================================================= */}
      {reviewingSubmission && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-900/75 backdrop-blur-xs flex items-center justify-center p-3">
          <div className="bg-white rounded-2xl max-w-sm w-full p-4 shadow-xl border border-stone-200 relative animate-in fade-in zoom-in-95 duration-150">
            <button
              onClick={() => {
                setReviewingSubmission(null);
                setShowRejectInput(false);
              }}
              className="absolute top-3 right-3 p-1.5 text-stone-400 hover:text-stone-700 rounded-full"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2">
              <span className="text-xl">{reviewingSubmission.promptIcon}</span>
              <div>
                <span className="text-[10px] font-bold text-amber-600 uppercase">
                  Verify {reviewingSubmission.player}'s Find
                </span>
                <h3 className="font-bold text-stone-900 text-sm truncate max-w-[200px]">
                  {reviewingSubmission.promptTitle}
                </h3>
              </div>
            </div>

            <div className="mt-2.5 rounded-xl overflow-hidden bg-black aspect-video flex items-center justify-center">
              <img src={reviewingSubmission.photoUrl} alt="Proof" className="w-full h-full object-contain" />
            </div>

            {reviewingSubmission.defenseNote && (
              <p className="mt-2 text-[11px] text-stone-600 italic bg-stone-50 p-2 rounded-lg border border-stone-100">
                "{reviewingSubmission.defenseNote}"
              </p>
            )}

            {showRejectInput ? (
              <div className="mt-2.5 space-y-2">
                <input
                  type="text"
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="Reason for challenge..."
                  className="w-full px-2.5 py-1.5 text-xs border rounded-lg"
                />
                <div className="flex justify-end gap-1.5">
                  <button onClick={() => setShowRejectInput(false)} className="px-2 py-1 text-xs">Back</button>
                  <button 
                    onClick={() => handleRejectSubmission(reviewingSubmission)} 
                    className="px-3 py-1 bg-rose-600 text-white rounded-lg text-xs font-bold"
                  >
                    Confirm Reject
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-3 flex items-center justify-between gap-2">
                <button
                  onClick={() => setShowRejectInput(true)}
                  className="px-3 py-1.5 text-rose-600 bg-rose-50 hover:bg-rose-100 text-xs font-bold rounded-lg border border-rose-200"
                >
                  Reject
                </button>
                <button
                  onClick={() => handleApproveSubmission(reviewingSubmission)}
                  className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg shadow-xs"
                >
                  Approve (+{reviewingSubmission.pointsEarned}p)
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL 3: VICTORY & GAME OVER MODAL
      ========================================================================= */}
      {victoryModalOpen && gameState && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/80 backdrop-blur-xs flex items-center justify-center p-3">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 text-center shadow-2xl border border-stone-200 relative animate-in fade-in zoom-in-95 duration-150">
            <div className="text-3xl mb-1">🏆</div>
            <h3 className="font-extrabold text-stone-900 text-base">
              {gameState.winner} Takes The Match!
            </h3>
            <p className="text-stone-500 text-xs mt-0.5">
              Target reached in {gameState.themeName}!
            </p>

            <div className="grid grid-cols-2 gap-2 my-3 max-w-xs mx-auto text-xs">
              <div className="p-2 rounded-xl bg-rose-50 border border-rose-200">
                <div className="font-bold text-rose-700">👑 {stephName}</div>
                <div className="font-black text-sm text-stone-900 mt-0.5">{gameState.stephanieScore}p</div>
                <div className="text-[10px] text-stone-500">{gameState.stephanieVerifiedCount} finds</div>
              </div>
              <div className="p-2 rounded-xl bg-indigo-50 border border-indigo-200">
                <div className="font-bold text-indigo-700">🧢 {andrewName}</div>
                <div className="font-black text-sm text-stone-900 mt-0.5">{gameState.andrewScore}p</div>
                <div className="text-[10px] text-stone-500">{gameState.andrewVerifiedCount} finds</div>
              </div>
            </div>

            {/* Couple Post-Match Selfie Section */}
            <div className="mt-3 pt-3 border-t border-stone-200 text-left">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-bold text-stone-900 flex items-center gap-1">
                  <span>📸 Couple Post-Match Selfie</span>
                </span>
                {existingHuntMemory && (
                  <span className="text-[10px] text-stone-500 font-medium">
                    {existingHuntMemory.photos.length} {existingHuntMemory.photos.length === 1 ? 'photo' : 'photos'} in post
                  </span>
                )}
              </div>
              <p className="text-[11px] text-stone-500 mb-2 leading-snug">
                Take a picture together to add to <strong>"The Hunt"</strong> corkboard post with your match scores!
              </p>

              {couplePhotoPreview ? (
                <div className="space-y-2">
                  <div className="relative rounded-xl overflow-hidden bg-black aspect-video flex items-center justify-center">
                    <img src={couplePhotoPreview} alt="Couple Selfie" className="w-full h-full object-contain" />
                    <button
                      onClick={() => {
                        setCouplePhotoFile(null);
                        setCouplePhotoPreview(null);
                        setCouplePhotoSaved(false);
                      }}
                      className="absolute top-1.5 right-1.5 p-1 bg-black/70 text-white rounded-full hover:bg-black"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="text-[11px] text-stone-700 bg-stone-50 p-2 rounded-lg border border-stone-200">
                    <strong className="text-stone-900">Score under picture:</strong>{' '}
                    <span>{stephName}: {gameState.stephanieScore} pts vs {andrewName}: {gameState.andrewScore} pts • Winner: {gameState.winner} 🏆</span>
                  </div>

                  {!couplePhotoSaved ? (
                    <button
                      disabled={isUploadingCouplePhoto}
                      onClick={handleSaveCoupleSelfieToCorkboard}
                      className="w-full py-2 bg-gradient-to-r from-rose-500 to-pink-500 hover:from-rose-600 hover:to-pink-600 text-white rounded-xl text-xs font-bold shadow-xs flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      {isUploadingCouplePhoto ? (
                        <>
                          <RotateCw className="w-3.5 h-3.5 animate-spin" />
                          <span>Adding to Corkboard...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Add to "The Hunt" Corkboard Post 📌</span>
                        </>
                      )}
                    </button>
                  ) : (
                    <div className="p-2 bg-emerald-50 border border-emerald-300 rounded-xl flex items-center justify-between text-xs text-emerald-800 font-bold">
                      <span className="flex items-center gap-1">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>Saved to Corkboard Post!</span>
                      </span>
                      {onViewScrapbook && (
                        <button
                          onClick={onViewScrapbook}
                          className="underline text-emerald-900 hover:text-black font-extrabold cursor-pointer text-[11px]"
                        >
                          View on Corkboard
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div
                  onClick={() => couplePhotoInputRef.current?.click()}
                  className="border-2 border-dashed border-rose-300 hover:border-rose-400 rounded-xl p-3 text-center cursor-pointer bg-rose-50/50 hover:bg-rose-100/50 transition-all"
                >
                  <Camera className="w-6 h-6 text-rose-500 mx-auto mb-1" />
                  <div className="text-xs font-bold text-stone-800">
                    Snap or Upload Photo of Us Together
                  </div>
                  <div className="text-[10px] text-stone-500 mt-0.5">
                    Will be added to your dedicated Hunt post on the corkboard with scores under it
                  </div>
                </div>
              )}

              <input
                type="file"
                ref={couplePhotoInputRef}
                accept="image/*"
                capture="user"
                onChange={handleCouplePhotoSelected}
                className="hidden"
              />
            </div>

            <div className="mt-3.5 flex flex-col gap-1.5">
              <button
                onClick={async () => {
                  await clearActiveGame(settings);
                  setGameState(null);
                  setVictoryModalOpen(false);
                  setCouplePhotoFile(null);
                  setCouplePhotoPreview(null);
                  setCouplePhotoSaved(false);
                }}
                className="w-full py-2 bg-stone-900 hover:bg-black text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
              >
                Play Another Theme
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
