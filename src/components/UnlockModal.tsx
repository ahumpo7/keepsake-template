import React, { useState, useEffect } from 'react';
import { Lock, KeyRound, X, Heart, Sparkles, ShieldAlert } from 'lucide-react';
import confetti from 'canvas-confetti';
import { useBodyScrollLock } from '../utils/scrollLock';

interface UnlockModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUnlock: (passcode: string) => boolean | Promise<boolean>;
  isFullLock?: boolean;
}

export const UnlockModal: React.FC<UnlockModalProps> = ({
  isOpen,
  onClose,
  onUnlock,
  isFullLock = false,
}) => {
  useBodyScrollLock(isOpen);

  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState(false);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lockoutTimer, setLockoutTimer] = useState(0);

  useEffect(() => {
    let timer: any;
    if (lockoutTimer > 0) {
      timer = setInterval(() => {
        setLockoutTimer((prev) => Math.max(0, prev - 1));
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [lockoutTimer]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (lockoutTimer > 0) return;
    if (!passcode.trim()) return;

    const success = await onUnlock(passcode.trim());
    if (success) {
      setError(false);
      setFailedAttempts(0);
      setPasscode('');
      confetti({
        particleCount: 25,
        spread: 60,
        origin: { y: 0.6 },
        colors: ['#fb7185', '#fda4af', '#f43f5e', '#fecdd3'],
      });
      onClose();
    } else {
      setError(true);
      const nextFailed = failedAttempts + 1;
      setFailedAttempts(nextFailed);
      if (nextFailed >= 5) {
        setLockoutTimer(30); // 30-second security cooldown
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-xs overscroll-contain animate-in fade-in duration-200">
      <div className="relative w-full max-w-sm bg-white rounded-3xl shadow-2xl border border-stone-200 overflow-hidden p-6 sm:p-7">
        
        {/* Close Button (hidden when Private View Lock is active) */}
        {!isFullLock && (
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 text-stone-400 hover:text-stone-700 hover:bg-stone-100 rounded-full transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        {/* Lock Icon Header */}
        <div className="text-center mb-5">
          <div className="w-14 h-14 bg-rose-100 text-rose-500 rounded-full flex items-center justify-center mx-auto mb-3 shadow-inner">
            <Lock className="w-7 h-7" />
          </div>
          <h3 className="font-serif text-2xl font-bold text-stone-900 flex items-center justify-center gap-1.5">
            <span>{isFullLock ? 'Private Keepsake' : 'Couple Mode'}</span>
            <Heart className="w-5 h-5 text-rose-500 fill-rose-500" />
          </h3>
          <p className="text-xs text-stone-500 mt-1 max-w-xs mx-auto">
            {isFullLock
              ? 'This scrapbook is private. Enter your secret passphrase to view and edit.'
              : 'Enter your secret passphrase to unlock editing and settings.'}
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                value={passcode}
                disabled={lockoutTimer > 0}
                onChange={(e) => {
                  setPasscode(e.target.value);
                  if (error) setError(false);
                }}
                placeholder="Enter passphrase"
                autoFocus
                className={`w-full pl-10 pr-4 py-2.5 bg-stone-50 border ${
                  error ? 'border-red-400 ring-2 ring-red-100' : 'border-stone-200'
                } rounded-xl text-center text-stone-900 placeholder:text-stone-400 font-mono text-base font-bold tracking-wider focus:outline-hidden focus:ring-2 focus:ring-rose-400 focus:bg-white transition-all`}
              />
            </div>
            {error && lockoutTimer === 0 && (
              <p className="text-[11px] font-bold text-red-500 text-center mt-1.5">
                Incorrect passphrase. Access denied.
              </p>
            )}
            {lockoutTimer > 0 && (
              <p className="text-[11px] font-bold text-amber-600 flex items-center justify-center gap-1 mt-1.5">
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>Too many attempts. Cooldown: {lockoutTimer}s</span>
              </p>
            )}
          </div>

          <div className="pt-1 flex flex-col gap-2">
            <button
              type="submit"
              disabled={lockoutTimer > 0}
              className={`w-full py-2.5 font-bold rounded-xl text-sm shadow-md transition-all flex items-center justify-center gap-1.5 ${
                lockoutTimer > 0
                  ? 'bg-stone-300 text-stone-500 cursor-not-allowed'
                  : 'bg-gradient-to-r from-rose-500 to-pink-500 hover:from-rose-600 hover:to-pink-600 text-white shadow-rose-200 hover:shadow-lg cursor-pointer active:scale-98'
              }`}
            >
              <Sparkles className="w-4 h-4" />
              <span>Unlock Access</span>
            </button>
            {!isFullLock && (
              <button
                type="button"
                onClick={onClose}
                className="w-full py-2 bg-stone-100 hover:bg-stone-200 text-stone-600 font-semibold rounded-xl text-xs transition-colors cursor-pointer"
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
