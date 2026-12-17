import React, { useState } from 'react';
import { Heart, Sparkles, Cloud, Check, Copy, ArrowRight, Lock, Calendar, Users, Palette, ChevronDown, ChevronUp, ExternalLink } from 'lucide-react';
import type { BoardThemeId, CoupleSettings } from '../types';
import { fetchCloudSettings, testCloudConnection } from '../services/cloudSync';
import { useBodyScrollLock } from '../utils/scrollLock';
import { BOARD_THEMES, getEasternYear } from '../utils/yearTheme';
import { hashPasscode, MIN_PASSPHRASE_LENGTH } from '../utils/passcode';

interface OnboardingModalProps {
  isOpen: boolean;
  settings: CoupleSettings;
  onComplete: (newSettings: CoupleSettings) => void;
  onSkip: () => void;
}

const SUPABASE_SQL_SNIPPET = `CREATE TABLE IF NOT EXISTS public.couple_memories (
  id TEXT PRIMARY KEY,
  data JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE public.couple_memories ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public read/write on couple_memories" ON public.couple_memories;
CREATE POLICY "Allow public read/write on couple_memories" ON public.couple_memories FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
ALTER PUBLICATION supabase_realtime ADD TABLE public.couple_memories;
INSERT INTO storage.buckets (id, name, public) VALUES ('memories', 'memories', true) ON CONFLICT (id) DO UPDATE SET public = true;
DROP POLICY IF EXISTS "Allow public upload to memories bucket" ON storage.objects;
CREATE POLICY "Allow public upload to memories bucket" ON storage.objects FOR INSERT TO anon, authenticated WITH CHECK (bucket_id = 'memories');
DROP POLICY IF EXISTS "Allow public read from memories bucket" ON storage.objects;
CREATE POLICY "Allow public read from memories bucket" ON storage.objects FOR SELECT TO anon, authenticated USING (bucket_id = 'memories');
DROP POLICY IF EXISTS "Allow public update in memories bucket" ON storage.objects;
CREATE POLICY "Allow public update in memories bucket" ON storage.objects FOR UPDATE TO anon, authenticated USING (bucket_id = 'memories');`;

export const OnboardingModal: React.FC<OnboardingModalProps> = ({
  isOpen,
  settings,
  onComplete,
  onSkip,
}) => {
  useBodyScrollLock(isOpen);

  const nextYear = getEasternYear() + 1;
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [userName1, setUserName1] = useState('');
  const [userName2, setUserName2] = useState('');
  const [startDate, setStartDate] = useState(settings.startDate);
  const [passcode, setPasscode] = useState('');
  const [passcodeError, setPasscodeError] = useState('');
  const [requirePasscodeToView, setRequirePasscodeToView] = useState(
    Boolean(settings.requirePasscodeToView)
  );
  const [upcomingTheme, setUpcomingTheme] = useState<BoardThemeId>(
    settings.yearlyThemes?.[nextYear] || 'classic'
  );
  const [supabaseUrl, setSupabaseUrl] = useState(settings.supabaseUrl || '');
  const [supabaseAnonKey, setSupabaseAnonKey] = useState(settings.supabaseAnonKey || '');
  const [testStatus, setTestStatus] = useState<{ ok: boolean; msg: string } | null>(null);
  const [isTesting, setIsTesting] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);
  const [cloudError, setCloudError] = useState('');
  const [showSupabaseGuide, setShowSupabaseGuide] = useState(true);
  const [isReconnectMode, setIsReconnectMode] = useState(false);

  const hasEnvCloud = Boolean(
    import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY
  );

  if (!isOpen) return null;

  const handleCopySql = () => {
    navigator.clipboard.writeText(SUPABASE_SQL_SNIPPET);
    setCopiedSql(true);
    setTimeout(() => setCopiedSql(false), 2500);
  };

  const handleTestCloud = async () => {
    setIsTesting(true);
    setTestStatus(null);
    const res = await testCloudConnection(supabaseUrl, supabaseAnonKey);
    setTestStatus({ ok: res.success, msg: res.message });
    setIsTesting(false);
  };

  const handleFinish = async () => {
    const cleanUrl = supabaseUrl.trim();
    const cleanKey = supabaseAnonKey.trim();

    if (!hasEnvCloud) {
      if (!cleanUrl.startsWith('http') || cleanKey.length < 10) {
        setCloudError('Please enter your Supabase Project URL and Anon Key to continue.');
        return;
      }
      if (!testStatus?.ok) {
        setIsTesting(true);
        setCloudError('');
        const res = await testCloudConnection(cleanUrl, cleanKey);
        setTestStatus({ ok: res.success, msg: res.message });
        setIsTesting(false);
        if (!res.success) {
          setCloudError(res.message);
          return;
        }
      }
    }

    const existingCloud = await fetchCloudSettings({
      ...settings,
      supabaseUrl: cleanUrl,
      supabaseAnonKey: cleanKey,
    });

    if (existingCloud && (existingCloud.setupCompleted || (existingCloud.userName1 && existingCloud.userName1 !== 'Partner 1'))) {
      onComplete({
        ...settings,
        ...existingCloud,
        setupCompleted: true,
        supabaseUrl: cleanUrl,
        supabaseAnonKey: cleanKey,
      });
      return;
    }

    if (isReconnectMode) {
      setCloudError('Connected to Supabase, but no existing keepsake settings were found. Fill out Step 1 to create a new one.');
      return;
    }

    const p1 = userName1.trim() || 'Partner 1';
    const p2 = userName2.trim() || 'Partner 2';
    const rawPass = passcode.trim();
    const hashed = rawPass.length >= MIN_PASSPHRASE_LENGTH ? await hashPasscode(rawPass) : settings.passcodeHash;

    onComplete({
      ...settings,
      userName1: p1,
      userName2: p2,
      customTitle: `${p1} & ${p2}’s Keepsake`,
      startDate,
      passcode: hashed ? undefined : settings.passcode || '1234',
      passcodeHash: hashed,
      requirePasscodeToView,
      setupCompleted: true,
      yearlyThemes: {
        ...(settings.yearlyThemes || {}),
        [nextYear]: upcomingTheme,
      },
      supabaseUrl: cleanUrl,
      supabaseAnonKey: cleanKey,
    });
  };

  return (
    <div className="fixed inset-0 z-[100000] overflow-y-auto overscroll-contain p-3 sm:p-6 bg-black/75 backdrop-blur-md flex items-center justify-center animate-in fade-in duration-200">
      <div className="bg-[#faf7f2] border-2 border-stone-200 rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl relative my-auto">
        <div className="flex items-center justify-between mb-4">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-100 text-rose-700 text-xs font-bold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Welcome • Step {step} of 3</span>
          </span>
          <button
            type="button"
            onClick={onSkip}
            className="text-xs font-bold text-stone-400 hover:text-stone-700 cursor-pointer"
          >
            Explore Demo →
          </button>
        </div>

        {step === 1 ? (
          <div className="space-y-4">
            <div>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-stone-900">
                Set Up Your Keepsake 💕
              </h2>
              <p className="text-xs sm:text-sm text-stone-600 mt-1">
                Personalize your shared scrapbook, love map, and cookbook in 30 seconds.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1 flex items-center gap-1">
                  <Users className="w-3.5 h-3.5 text-rose-500" />
                  <span>Partner 1 Name</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Alex"
                  value={userName1}
                  onChange={(e) => setUserName1(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-stone-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-rose-400 font-semibold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1 flex items-center gap-1">
                  <Heart className="w-3.5 h-3.5 text-rose-500" />
                  <span>Partner 2 Name</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Sam"
                  value={userName2}
                  onChange={(e) => setUserName2(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-stone-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-rose-400 font-semibold"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-rose-500" />
                  <span>Anniversary / Start Date</span>
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-stone-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-rose-400 font-semibold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1 flex items-center gap-1">
                  <Lock className="w-3.5 h-3.5 text-rose-500" />
                  <span>Secret Passphrase (8+ chars)</span>
                </label>
                <input
                  type="password"
                  placeholder="Create a secret passphrase"
                  value={passcode}
                  onChange={(e) => {
                    setPasscode(e.target.value);
                    if (passcodeError) setPasscodeError('');
                  }}
                  className="w-full px-3 py-2 text-sm bg-white border border-stone-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-rose-400 font-mono font-bold"
                />
                {passcodeError && (
                  <p className="text-[11px] font-bold text-red-600 mt-1">{passcodeError}</p>
                )}
              </div>
            </div>

            <label className="flex items-start gap-2.5 p-3 rounded-2xl bg-white border border-stone-200 cursor-pointer">
              <input
                type="checkbox"
                checked={requirePasscodeToView}
                onChange={(e) => setRequirePasscodeToView(e.target.checked)}
                className="mt-0.5 accent-rose-500"
              />
              <div>
                <span className="text-xs font-bold text-stone-800 block">
                  Private Mode (Require passphrase to view)
                </span>
                <span className="text-[11px] text-stone-500">
                  Hides all photos and notes behind the lock screen until unlocked.
                </span>
              </div>
            </label>

            <div className="pt-2 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setIsReconnectMode(true);
                  setStep(3);
                }}
                className="text-xs font-bold text-stone-500 hover:text-rose-600 underline cursor-pointer"
              >
                Already set up? Reconnect Supabase →
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsReconnectMode(false);
                  const trimmed = passcode.trim();
                  if (trimmed.length < MIN_PASSPHRASE_LENGTH) {
                    setPasscodeError(`Please enter at least ${MIN_PASSPHRASE_LENGTH} characters.`);
                    return;
                  }
                  setStep(2);
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-rose-500 to-pink-500 hover:from-rose-600 hover:to-pink-600 text-white font-bold text-sm shadow-md cursor-pointer"
              >
                <span>Next: {nextYear} Theme</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : step === 2 ? (
          <div className="space-y-4">
            <div>
              <h2 className="font-serif text-xl sm:text-2xl font-bold text-stone-900 flex items-center gap-2">
                <Palette className="w-5 h-5 text-rose-500" />
                <span>Pick Your {nextYear} Theme</span>
              </h2>
              <p className="text-xs text-stone-600 mt-1 leading-relaxed">
                Which theme would you prefer when <strong>{nextYear}</strong> arrives? You can switch themes or schedule future years anytime in <strong>Settings</strong>.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-72 overflow-y-auto pr-1">
              {BOARD_THEMES.map((theme) => {
                const isSelected = upcomingTheme === theme.id;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => setUpcomingTheme(theme.id)}
                    className={`p-2.5 rounded-2xl border text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                      isSelected
                        ? 'bg-rose-50 border-rose-400 ring-2 ring-rose-300/60 shadow-xs'
                        : 'bg-white border-stone-200 hover:border-stone-300'
                    }`}
                  >
                    <span
                      className="w-9 h-9 rounded-xl shrink-0 border border-black/10 flex items-center justify-center text-base shadow-2xs"
                      style={{ background: theme.previewGradient }}
                    >
                      {theme.emoji}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-stone-900 truncate">{theme.name}</div>
                      <div className="text-[10px] text-stone-500 line-clamp-1">{theme.description}</div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="pt-2 flex items-center justify-between gap-2 border-t border-stone-200">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="px-4 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold cursor-pointer"
              >
                ← Back
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-rose-500 to-pink-500 hover:from-rose-600 hover:to-pink-600 text-white font-bold text-sm shadow-md cursor-pointer"
              >
                <span>Next: Connect Supabase</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <h2 className="font-serif text-xl sm:text-2xl font-bold text-stone-900 flex items-center gap-2">
                <Cloud className="w-5 h-5 text-emerald-600" />
                <span>Connect Supabase (Required)</span>
              </h2>
              <p className="text-xs text-stone-600 mt-1 leading-relaxed">
                Create a free project at <a href="https://supabase.com" target="_blank" rel="noopener noreferrer" className="text-emerald-700 underline font-semibold">supabase.com</a> and paste your Project URL and Anon Key so both partners stay synced in real time.
              </p>
            </div>

            {hasEnvCloud ? (
              <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800 flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Supabase is already pre-configured via environment variables!</span>
              </div>
            ) : (
            <>
            <div className="rounded-2xl bg-emerald-50/80 border border-emerald-200 overflow-hidden">
              <button
                type="button"
                onClick={() => setShowSupabaseGuide((prev) => !prev)}
                className="w-full px-3.5 py-2.5 flex items-center justify-between text-left text-xs font-bold text-emerald-950 hover:bg-emerald-100/50 transition-colors cursor-pointer"
              >
                <span>📋 Step-by-Step Supabase Setup Guide (Free, ~2 mins)</span>
                {showSupabaseGuide ? (
                  <ChevronUp className="w-4 h-4 text-emerald-700 shrink-0" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-emerald-700 shrink-0" />
                )}
              </button>

              {showSupabaseGuide && (
                <div className="px-3.5 pb-3 pt-1 border-t border-emerald-200/70 space-y-2.5 text-[11px] text-emerald-950 leading-relaxed">
                  <ol className="list-decimal list-inside space-y-1.5">
                    <li>
                      Sign in at{' '}
                      <a
                        href="https://supabase.com"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-bold underline text-emerald-700"
                      >
                        supabase.com
                      </a>{' '}
                      and click <strong>New Project</strong> (any name &amp; region; wait ~1 min for it to finish).
                    </li>
                    <li>
                      In the left sidebar, open <strong>SQL Editor</strong> → click <strong>+ New query</strong>, paste the SQL below, and click <strong>Run</strong>.
                    </li>
                    <li>
                      Go to <strong>Project Settings (⚙️) → Data API</strong> for your <strong>Project URL</strong> (or <code>https://&lt;project-id&gt;.supabase.co</code>) and <strong>API Keys</strong> for your <strong>anon / publishable key</strong>, then paste them below.
                    </li>
                  </ol>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      onClick={handleCopySql}
                      className="px-3 py-1.5 rounded-lg bg-white hover:bg-emerald-100 text-emerald-800 border border-emerald-300 text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-2xs"
                    >
                      {copiedSql ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedSql ? 'Copied SQL!' : 'Copy Setup SQL'}</span>
                    </button>

                    <a
                      href="https://github.com/keepsake-scrapbook/keepsake-template#readme"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 hover:text-emerald-900 underline"
                    >
                      <span>Full GitHub Guide</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-2.5">
              <input
                type="text"
                placeholder="Supabase Project URL (https://xxxxx.supabase.co)"
                value={supabaseUrl}
                onChange={(e) => {
                  setSupabaseUrl(e.target.value);
                  setTestStatus(null);
                  if (cloudError) setCloudError('');
                }}
                className="w-full px-3 py-2 text-xs bg-white border border-stone-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-rose-400 font-mono"
              />
              <input
                type="text"
                placeholder="Supabase Anon / Publishable Key"
                value={supabaseAnonKey}
                onChange={(e) => {
                  setSupabaseAnonKey(e.target.value);
                  setTestStatus(null);
                  if (cloudError) setCloudError('');
                }}
                className="w-full px-3 py-2 text-xs bg-white border border-stone-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-rose-400 font-mono"
              />
            </div>

            {cloudError && (
              <p className="text-[11px] font-bold text-red-600">{cloudError}</p>
            )}

            <p className="text-[10px] text-stone-500 leading-relaxed bg-stone-100/80 px-3 py-2 rounded-xl border border-stone-200">
              💡 <strong>Tip:</strong> To stay logged in across devices and after clearing cookies, also add{' '}
              <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> in{' '}
              <strong>Vercel → Settings → Environment Variables</strong>.
            </p>
            </>
            )}

            {supabaseUrl.trim() && supabaseAnonKey.trim() && (
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={handleTestCloud}
                  disabled={isTesting}
                  className="px-3 py-1.5 rounded-xl bg-stone-900 text-white text-xs font-bold cursor-pointer"
                >
                  {isTesting ? 'Testing...' : 'Test Connection'}
                </button>
                {testStatus && (
                  <span className={`text-xs font-bold ${testStatus.ok ? 'text-emerald-700' : 'text-red-600'}`}>
                    {testStatus.msg}
                  </span>
                )}
              </div>
            )}

            <div className="pt-2 flex items-center justify-between gap-2 border-t border-stone-200">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="px-4 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold cursor-pointer"
              >
                ← Back
              </button>
              <button
                type="button"
                onClick={handleFinish}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-gradient-to-r from-rose-500 to-pink-500 hover:from-rose-600 hover:to-pink-600 text-white font-bold text-sm shadow-md cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>Launch Our Keepsake ✨</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
