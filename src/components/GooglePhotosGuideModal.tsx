import React from 'react';
import { X, ExternalLink, Cloud, Check, Copy, Camera, Sparkles } from 'lucide-react';
import { useBodyScrollLock } from '../utils/scrollLock';

interface GooglePhotosGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const GooglePhotosGuideModal: React.FC<GooglePhotosGuideModalProps> = ({
  isOpen,
  onClose,
}) => {
  useBodyScrollLock(isOpen);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto overscroll-contain p-4 bg-black/60 backdrop-blur-xs">
      <div className="min-h-full flex items-start sm:items-center justify-center py-4 sm:py-8">
        <div className="relative w-full max-w-xl bg-[#faf7f2] rounded-3xl p-6 sm:p-8 shadow-2xl border border-stone-200">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-full text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="mb-6">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-100 text-rose-700 text-xs font-semibold mb-2">
            <Cloud className="w-3.5 h-3.5" />
            <span>Offsite Storage Guide</span>
          </div>
          <h2 className="font-serif text-2xl font-bold text-stone-900">
            Hosting Your Photos Offsite
          </h2>
          <p className="font-handwriting text-stone-500 text-base">
            Keep your app super fast and never worry about server limits or storage fees.
          </p>
        </div>

        <div className="space-y-4">
          {/* Option 1: Cloudinary (Best for Couple Apps) */}
          <div className="p-4 bg-white rounded-2xl border border-stone-200 shadow-xs">
            <div className="flex items-center gap-2 mb-2">
              <span className="w-6 h-6 rounded-full bg-rose-500 text-white font-bold text-xs flex items-center justify-center">1</span>
              <h3 className="font-serif font-bold text-stone-900 text-sm">
                Cloudinary (Recommended • 25 GB Free Forever)
              </h3>
            </div>
            <p className="text-xs text-stone-600 leading-relaxed mb-3">
              This gives you direct, frictionless photo uploads right from your phone camera roll or laptop without writing any backend code.
            </p>
            <ol className="text-xs text-stone-600 space-y-1.5 list-decimal list-inside pl-1">
              <li>Create a free account on <a href="https://cloudinary.com" target="_blank" rel="noopener noreferrer" className="text-rose-600 underline font-medium">cloudinary.com</a>.</li>
              <li>In Cloudinary settings, go to <b>Upload</b> &gt; <b>Upload Presets</b>.</li>
              <li>Click <b>Add Upload Preset</b>, set <i>Signing Mode</i> to <b>Unsigned</b>, and save.</li>
              <li>Paste your <i>Cloud Name</i> and <i>Preset Name</i> into this app's <b>Settings</b>.</li>
            </ol>
            <div className="mt-2.5 text-[11px] text-emerald-700 bg-emerald-50 px-3 py-1 rounded-lg border border-emerald-200 flex items-center gap-1">
              <Check className="w-3.5 h-3.5" />
              <span>Once saved, you and your partner can drop photos in anytime!</span>
            </div>
          </div>

          {/* Option 2: Google Drive & Google Photos */}
          <div className="p-4 bg-white rounded-2xl border border-stone-200 shadow-xs">
            <div className="flex items-center gap-2 mb-2">
              <span className="w-6 h-6 rounded-full bg-blue-500 text-white font-bold text-xs flex items-center justify-center">2</span>
              <h3 className="font-serif font-bold text-stone-900 text-sm">
                Google Drive &amp; Google Photos
              </h3>
            </div>
            <p className="text-xs text-stone-600 leading-relaxed mb-2">
              You can paste links directly from Google Drive or Google Photos:
            </p>
            <ol className="text-xs text-stone-600 space-y-1.5 list-decimal list-inside pl-1">
              <li>In Google Drive, right-click the photo and choose <b>Share &gt; Share</b>.</li>
              <li>Set <i>General access</i> to <b>"Anyone with the link"</b> (Viewer) — this gives permission to display the photo.</li>
              <li>Click <b>"Copy link"</b> and paste it directly into the app — the app will automatically convert it into a direct high-res image!</li>
            </ol>
          </div>

          {/* Option 3: Local Automatic Compression */}
          <div className="p-4 bg-stone-50 rounded-2xl border border-stone-200">
            <div className="flex items-center gap-2 mb-1">
              <Sparkles className="w-4 h-4 text-rose-500" />
              <h3 className="font-serif font-bold text-stone-800 text-xs">
                Zero Configuration Built-In Mode
              </h3>
            </div>
            <p className="text-xs text-stone-500 leading-relaxed">
              If you don't want to set up anything right now, simply upload any photo! The app automatically compresses it in the browser so you can test and enjoy the scrapbook right away.
            </p>
          </div>
        </div>

        <div className="mt-6 text-right">
          <button
            onClick={onClose}
            className="px-5 py-2 text-xs font-semibold bg-stone-800 hover:bg-stone-900 text-white rounded-xl shadow-xs transition-colors"
          >
            Got it, thanks!
          </button>
        </div>
      </div>
    </div>
  </div>
  );
};
