import React, { useState, useEffect } from 'react';
import { 
  X, 
  Settings, 
  Cloud, 
  Download, 
  Upload, 
  ShieldCheck, 
  HelpCircle,
  Share2,
  Database,
  Check,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  MapPin,
  Palette
} from 'lucide-react';
import type { Memory, CoupleSettings, Milestone, BoardThemeId } from '../types';
import { exportAllData, importAllData } from '../services/storageService';
import { testCloudConnection } from '../services/cloudSync';
import { useBodyScrollLock } from '../utils/scrollLock';
import { BOARD_THEMES, getEasternYear, resolveActiveThemeId } from '../utils/yearTheme';
import { hashPasscode, MIN_PASSPHRASE_LENGTH } from '../utils/passcode';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: CoupleSettings;
  memories: Memory[];
  milestones: Milestone[];
  onSaveSettings: (settings: CoupleSettings) => void;
  onOpenGuide: () => void;
}

const SUPABASE_SETUP_SQL = `-- Run this in your Supabase SQL Editor:
create table if not exists couple_memories (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz default now()
);

create table if not exists couple_bucket_list (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz default now()
);

-- Enable public access for your couple keepsake app
alter table couple_memories enable row level security;
drop policy if exists "Couple access" on couple_memories;
create policy "Couple access" on couple_memories for all using (true) with check (true);

alter table couple_bucket_list enable row level security;
drop policy if exists "Couple bucket access" on couple_bucket_list;
create policy "Couple bucket access" on couple_bucket_list for all using (true) with check (true);

-- Enable real-time updates
alter publication supabase_realtime add table couple_memories;
alter publication supabase_realtime add table couple_bucket_list;`;

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  settings,
  memories,
  milestones,
  onSaveSettings,
  onOpenGuide,
}) => {
  useBodyScrollLock(isOpen);

  const initPartner1 = settings.userName1?.trim() || 'Partner 1';
  const initPartner2 = settings.userName2?.trim() || 'Partner 2';

  const [userName1, setUserName1] = useState(initPartner1);
  const [userName2, setUserName2] = useState(initPartner2);
  const [startDate, setStartDate] = useState(settings.startDate);
  const [passcode, setPasscode] = useState('');
  const [passcodeError, setPasscodeError] = useState('');
  const [requirePasscodeToView, setRequirePasscodeToView] = useState(
    Boolean(settings.requirePasscodeToView)
  );
  const [showPasscode, setShowPasscode] = useState(false);
  const [cloudinaryCloudName, setCloudinaryCloudName] = useState(settings.cloudinaryCloudName || '');
  const [cloudinaryUploadPreset, setCloudinaryUploadPreset] = useState(settings.cloudinaryUploadPreset || '');
  const [googleMapsApiKey, setGoogleMapsApiKey] = useState(settings.googleMapsApiKey || '');
  
  const currentYear = getEasternYear();
  const nextYear = currentYear + 1;
  const [themeTab, setThemeTab] = useState<'current' | 'upcoming'>('current');
  const [selectedTheme, setSelectedTheme] = useState<BoardThemeId>(() =>
    resolveActiveThemeId(settings, currentYear)
  );
  const [upcomingYearTheme, setUpcomingYearTheme] = useState<BoardThemeId>(
    settings.yearlyThemes?.[nextYear] || 'classic'
  );

  // Supabase Cloud Sync states
  const [supabaseUrl, setSupabaseUrl] = useState(settings.supabaseUrl || '');
  const [supabaseAnonKey, setSupabaseAnonKey] = useState(settings.supabaseAnonKey || '');
  const [testingCloud, setTestingCloud] = useState(false);
  const [cloudStatusMsg, setCloudStatusMsg] = useState<{ success: boolean; message: string } | null>(null);
  const [copiedSql, setCopiedSql] = useState(false);

  // Sync state whenever settings modal opens
  useEffect(() => {
    if (!isOpen) return;
    const p1 = settings.userName1?.trim() || 'Partner 1';
    const p2 = settings.userName2?.trim() || 'Partner 2';
    setUserName1(p1);
    setUserName2(p2);
    setStartDate(settings.startDate);
    setPasscode('');
    setPasscodeError('');
    setRequirePasscodeToView(Boolean(settings.requirePasscodeToView));
    setCloudinaryCloudName(settings.cloudinaryCloudName || '');
    setCloudinaryUploadPreset(settings.cloudinaryUploadPreset || '');
    setGoogleMapsApiKey(settings.googleMapsApiKey || '');
    setSupabaseUrl(settings.supabaseUrl || '');
    setSupabaseAnonKey(settings.supabaseAnonKey || '');
    setSelectedTheme(resolveActiveThemeId(settings, currentYear));
    setUpcomingYearTheme(settings.yearlyThemes?.[nextYear] || 'classic');
    setCloudStatusMsg(null);
  }, [isOpen, settings, currentYear, nextYear]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedPass = passcode.trim();
    if (trimmedPass && trimmedPass.length < MIN_PASSPHRASE_LENGTH) {
      setPasscodeError(`Passphrase must be at least ${MIN_PASSPHRASE_LENGTH} characters.`);
      return;
    }

    const nextPasscodeHash = trimmedPass
      ? await hashPasscode(trimmedPass)
      : settings.passcodeHash;

    onSaveSettings({
      ...settings,
      userName1: userName1.trim() || 'Partner 1',
      userName2: userName2.trim() || 'Partner 2',
      startDate,
      passcode: nextPasscodeHash ? undefined : settings.passcode || '1234',
      passcodeHash: nextPasscodeHash,
      requirePasscodeToView,
      cloudinaryCloudName: cloudinaryCloudName.trim(),
      cloudinaryUploadPreset: cloudinaryUploadPreset.trim(),
      supabaseUrl: supabaseUrl.trim(),
      supabaseAnonKey: supabaseAnonKey.trim(),
      googleMapsApiKey: googleMapsApiKey.trim(),
      activeTheme: selectedTheme,
      activeThemeYear: currentYear,
      yearlyThemes: {
        ...(settings.yearlyThemes || {}),
        [nextYear]: upcomingYearTheme,
      },
    });
    onClose();
  };

  const handleTestCloud = async () => {
    if (!supabaseUrl.trim() || !supabaseAnonKey.trim()) {
      setCloudStatusMsg({ success: false, message: 'Please enter both the Supabase Project URL and Anon Key.' });
      return;
    }

    setTestingCloud(true);
    setCloudStatusMsg(null);
    const result = await testCloudConnection(supabaseUrl, supabaseAnonKey);
    setCloudStatusMsg(result);
    setTestingCloud(false);
  };

  const handleCopySql = () => {
    navigator.clipboard.writeText(SUPABASE_SETUP_SQL);
    setCopiedSql(true);
    setTimeout(() => setCopiedSql(false), 2500);
  };

  const handleExport = () => {
    const json = exportAllData(memories, settings, milestones);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `keepsake-memories-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const content = event.target?.result as string;
      const success = await importAllData(content);
      if (success) {
        alert('Memories & settings successfully restored!');
        window.location.reload();
      } else {
        alert('Failed to import backup file. Please verify JSON format.');
      }
    };
    reader.readAsText(file);
  };

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 z-[10000] overflow-y-auto overscroll-contain p-3 sm:p-4 bg-black/60 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div 
        className="min-h-full flex items-start sm:items-center justify-center py-4 sm:py-8"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div className="relative w-full max-w-xl bg-[#faf7f2] rounded-3xl p-6 sm:p-8 shadow-2xl border border-stone-200">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-full text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="mb-6">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-100 text-rose-700 text-xs font-semibold mb-2">
            <Settings className="w-3.5 h-3.5" />
            <span>Settings &amp; Shared Cloud</span>
          </div>
          <h2 className="font-serif text-2xl font-bold text-stone-900">
            Scrapbook Customization
          </h2>
          <p className="font-handwriting text-stone-600 text-base">
            Personalize names, relationship start date, and connect live cloud sync so you can view it wherever you want.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Couple Names */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1 uppercase tracking-wider">
                Partner 1 Name
              </label>
              <input
                type="text"
                value={userName1}
                onChange={(e) => setUserName1(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white border border-stone-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-rose-400 font-serif font-bold text-stone-900"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1 uppercase tracking-wider">
                Partner 2 Name
              </label>
              <input
                type="text"
                value={userName2}
                onChange={(e) => setUserName2(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white border border-stone-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-rose-400 font-serif font-bold text-stone-900"
              />
            </div>
          </div>

          {/* Relationship Start Date */}
          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1 uppercase tracking-wider flex items-center justify-between">
              <span>First Date / Anniversary Start Date</span>
              <span className="text-[10px] text-stone-400 font-normal">Powers the live day counter</span>
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-white border border-stone-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-rose-400 font-semibold"
            />
          </div>

          {/* Board Theme & Upcoming Year Theme */}
          <div className="p-3.5 bg-white rounded-2xl border border-stone-200 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1.5">
                <Palette className="w-4 h-4 text-rose-500" />
                <span className="text-xs font-bold text-stone-800 uppercase tracking-wider">
                  Board Theme
                </span>
              </div>
              <div className="inline-flex rounded-xl bg-stone-100 p-0.5 text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => setThemeTab('current')}
                  className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                    themeTab === 'current'
                      ? 'bg-white text-stone-900 shadow-2xs'
                      : 'text-stone-500 hover:text-stone-800'
                  }`}
                >
                  Current ({currentYear})
                </button>
                <button
                  type="button"
                  onClick={() => setThemeTab('upcoming')}
                  className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                    themeTab === 'upcoming'
                      ? 'bg-white text-stone-900 shadow-2xs'
                      : 'text-stone-500 hover:text-stone-800'
                  }`}
                >
                  Upcoming ({nextYear})
                </button>
              </div>
            </div>

            <p className="text-[11px] text-stone-500 leading-relaxed">
              {themeTab === 'current'
                ? `Choose the active look for your ${currentYear} scrapbook board.`
                : `Schedule the theme that automatically activates on January 1, ${nextYear}.`}
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-48 overflow-y-auto pr-1">
              {BOARD_THEMES.map((theme) => {
                const activeValue = themeTab === 'current' ? selectedTheme : upcomingYearTheme;
                const isSelected = activeValue === theme.id;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => {
                      if (themeTab === 'current') {
                        setSelectedTheme(theme.id);
                      } else {
                        setUpcomingYearTheme(theme.id);
                      }
                    }}
                    className={`p-2 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2 ${
                      isSelected
                        ? 'bg-rose-50 border-rose-400 ring-1 ring-rose-300'
                        : 'bg-stone-50/70 border-stone-200 hover:border-stone-300'
                    }`}
                  >
                    <span
                      className="w-7 h-7 rounded-lg shrink-0 border border-black/10 flex items-center justify-center text-sm"
                      style={{ background: theme.previewGradient }}
                    >
                      {theme.emoji}
                    </span>
                    <span className="text-[11px] font-bold text-stone-800 truncate">{theme.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Couple Passphrase & Private Mode */}
          <div className="space-y-2.5">
            <label className="block text-xs font-bold text-stone-700 mb-1 uppercase tracking-wider flex items-center justify-between">
              <span>Secret Couple Passphrase</span>
              <span className="text-[10px] text-stone-400 font-normal">
                {settings.passcodeHash ? 'SHA-256 protected • leave blank to keep current' : '8+ characters recommended'}
              </span>
            </label>
            <div className="relative">
              <input
                type={showPasscode ? 'text' : 'password'}
                value={passcode}
                onChange={(e) => {
                  setPasscode(e.target.value);
                  if (passcodeError) setPasscodeError('');
                }}
                placeholder={
                  settings.passcodeHash
                    ? 'Enter new passphrase to change (8+ chars)'
                    : 'Set a secret passphrase (8+ chars)'
                }
                className="w-full pl-3 pr-10 py-2 text-xs bg-white border border-stone-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-rose-400 font-mono font-bold"
              />
              <button
                type="button"
                onClick={() => setShowPasscode(!showPasscode)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 p-1 cursor-pointer"
              >
                {showPasscode ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
            </div>
            {passcodeError && (
              <p className="text-[11px] font-bold text-red-600">{passcodeError}</p>
            )}
            <label className="flex items-start gap-2.5 p-2.5 rounded-xl bg-white border border-stone-200 cursor-pointer">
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
                  Locks the entire site behind the passphrase screen for visitors.
                </span>
              </div>
            </label>
          </div>

          {/* ================= LIVE CLOUD SYNC (SUPABASE) ================= */}
          <div className="p-4 bg-gradient-to-br from-emerald-50/70 to-teal-50/50 rounded-2xl border-2 border-emerald-200 shadow-xs space-y-3">
            <div className="flex items-start justify-between">
              <div>
                <h4 className="text-xs font-bold text-emerald-950 flex items-center gap-1.5 uppercase tracking-wider">
                  <Database className="w-4 h-4 text-emerald-600" />
                  <span>Live Multi-Device Cloud Sync (Free)</span>
                </h4>
                <p className="text-[11px] text-emerald-800 mt-0.5 leading-snug">
                  Connect your free Supabase database so both of you see memories live on any phone, anywhere, anytime!
                </p>
              </div>

              <a
                href="https://supabase.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] font-bold text-emerald-700 hover:text-emerald-900 bg-white px-2.5 py-1 rounded-lg border border-emerald-300 flex items-center gap-1 shadow-2xs shrink-0"
              >
                <span>supabase.com</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            {/* Inputs */}
            <div className="space-y-2 pt-1">
              <div>
                <label className="block text-[10px] font-bold text-emerald-900 mb-0.5">
                  Supabase Project URL
                </label>
                <input
                  type="text"
                  placeholder="https://xyzabcdefg.supabase.co"
                  value={supabaseUrl}
                  onChange={(e) => setSupabaseUrl(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-emerald-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-emerald-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-emerald-900 mb-0.5">
                  Supabase anon / public Key
                </label>
                <input
                  type="password"
                  placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                  value={supabaseAnonKey}
                  onChange={(e) => setSupabaseAnonKey(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-emerald-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-emerald-500 font-mono"
                />
              </div>
            </div>

            {/* Action buttons & status */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleTestCloud}
                  disabled={testingCloud}
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-colors shadow-xs"
                >
                  {testingCloud ? 'Connecting...' : 'Test Connection'}
                </button>

                <button
                  type="button"
                  onClick={handleCopySql}
                  className="px-3 py-1.5 bg-white hover:bg-stone-50 text-stone-700 border border-emerald-300 rounded-lg text-xs font-bold transition-colors flex items-center gap-1"
                >
                  {copiedSql ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-stone-500" />}
                  <span>{copiedSql ? 'SQL Copied!' : 'Copy 1-Click SQL'}</span>
                </button>
              </div>

              <span className="text-[10px] text-emerald-700 italic">
                Tip: Paste SQL into Supabase SQL Editor once
              </span>
            </div>

            {cloudStatusMsg && (
              <div
                className={`p-2 rounded-lg text-xs font-semibold border ${
                  cloudStatusMsg.success
                    ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                    : 'bg-amber-100 text-amber-900 border-amber-300'
                }`}
              >
                {cloudStatusMsg.message}
              </div>
            )}
          </div>

          {/* Cloudinary Offsite Storage (Optional Free 25GB) */}
          <div className="p-4 bg-white rounded-2xl border border-stone-200 space-y-3">
            <div className="flex items-start justify-between">
              <div>
                <h4 className="text-xs font-bold text-stone-800 flex items-center gap-1.5 uppercase tracking-wider">
                  <Cloud className="w-4 h-4 text-sky-500" />
                  <span>Free Cloudinary Offsite Photo Hosting (25GB)</span>
                </h4>
                <p className="text-[11px] text-stone-500 mt-0.5">
                  Upload directly from your phone camera roll to offsite cloud storage.
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenGuide}
                className="text-xs text-rose-600 hover:underline flex items-center gap-1 shrink-0 font-medium"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span>Guide</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-medium text-stone-600 mb-1">Cloud Name</label>
                <input
                  type="text"
                  placeholder="e.g. your-cloud-name"
                  value={cloudinaryCloudName}
                  onChange={(e) => setCloudinaryCloudName(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs bg-stone-50 border border-stone-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-sky-400 font-mono"
                />
              </div>
              <div>
                <label className="block text-[10px] font-medium text-stone-600 mb-1">Upload Preset (Unsigned)</label>
                <input
                  type="text"
                  placeholder="e.g. couple_photos"
                  value={cloudinaryUploadPreset}
                  onChange={(e) => setCloudinaryUploadPreset(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs bg-stone-50 border border-stone-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-sky-400 font-mono"
                />
              </div>
            </div>
          </div>

          {/* Google Maps Platform Places & Photos (Optional) */}
          <div className="p-4 bg-white rounded-2xl border border-stone-200 space-y-3">
            <div className="flex items-start justify-between">
              <div>
                <h4 className="text-xs font-bold text-stone-800 flex items-center gap-1.5 uppercase tracking-wider">
                  <MapPin className="w-4 h-4 text-rose-500" />
                  <span>Google Maps Places &amp; Cover Photos</span>
                </h4>
                <p className="text-[11px] text-stone-500 mt-0.5">
                  Search destinations to pull official Google Maps cover photos, summaries, and ratings. (A built-in worldwide photo search works out of the box even without a key!)
                </p>
              </div>
              <a
                href="https://console.cloud.google.com/google/maps-apis/credentials?utm_campaign=gmp_git_agentskills_v1"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] font-bold text-rose-600 hover:text-rose-700 bg-rose-50 px-2.5 py-1 rounded-lg border border-rose-200 flex items-center gap-1 shrink-0"
              >
                <span>Maps Console</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            <div>
              <label className="block text-[10px] font-medium text-stone-600 mb-1">
                Google Maps API Key (Optional)
              </label>
              <input
                type="text"
                placeholder="AIzaSy..."
                value={googleMapsApiKey}
                onChange={(e) => setGoogleMapsApiKey(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs bg-stone-50 border border-stone-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-rose-400 font-mono"
              />
              <p className="text-[10px] text-stone-400 mt-1">
                Enables official Places API (New) search with direct Google Maps photo stream.
              </p>
            </div>
          </div>

          {/* Backup & Restore */}
          <div className="p-4 bg-stone-50 rounded-2xl border border-stone-200 space-y-2">
            <h4 className="text-xs font-bold text-stone-800 uppercase tracking-wider flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Offline Backup &amp; File Sync</span>
            </h4>
            <p className="text-[11px] text-stone-600 leading-snug">
              Permanent copy stored in local IndexedDB. You can also export a file copy anytime:
            </p>

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={handleExport}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-stone-800 bg-white border border-stone-300 rounded-xl hover:bg-stone-100 shadow-xs transition-colors"
              >
                <Share2 className="w-3.5 h-3.5 text-rose-500" />
                <span>Download JSON Backup</span>
              </button>

              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-stone-800 bg-white border border-stone-300 rounded-xl hover:bg-stone-100 shadow-xs cursor-pointer transition-colors">
                <Upload className="w-3.5 h-3.5 text-stone-500" />
                <span>Restore Backup File</span>
                <input
                  type="file"
                  accept=".json"
                  onChange={handleImport}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {/* Save / Cancel buttons */}
          <div className="pt-2 flex justify-end items-center gap-2 text-xs">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold text-stone-600 hover:bg-stone-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-bold bg-rose-500 hover:bg-rose-600 text-white rounded-xl shadow-xs transition-colors"
            >
              Save Settings
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
  );
};
