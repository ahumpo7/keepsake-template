import React, { useState, useEffect } from 'react';
import confetti from 'canvas-confetti';
import { 
  Sparkles, 
  Calendar, 
  CheckCircle2, 
  Circle, 
  Plus, 
  Heart,
  Clock
} from 'lucide-react';
import { Milestone, CoupleSettings, getCouplePartners } from '../types';
import { parseLocalDate, formatDisplayDate } from '../utils/dateUtils';

interface MilestonesTimelineProps {
  milestones: Milestone[];
  onToggleMilestone: (id: string) => void;
  onAddMilestone: (milestone: Omit<Milestone, 'id'>) => void;
  settings: CoupleSettings;
  isUnlocked?: boolean;
}

export const MilestonesTimeline: React.FC<MilestonesTimelineProps> = ({
  milestones,
  onToggleMilestone,
  onAddMilestone,
  settings,
  isUnlocked = false,
}) => {
  const [timeElapsed, setTimeElapsed] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
  });

  const [partner1, partner2] = getCouplePartners(settings);

  const [isAdding, setIsAdding] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDate, setNewDate] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newIcon, setNewIcon] = useState('💖');

  useEffect(() => {
    const updateTimer = () => {
      const start = parseLocalDate(settings.startDate).getTime();
      const now = new Date().getTime();
      const diff = Math.max(0, now - start);

      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const minutes = Math.floor((diff / (1000 * 60)) % 60);
      const seconds = Math.floor((diff / 1000) % 60);

      setTimeElapsed({ days, hours, minutes, seconds });
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [settings.startDate]);

  const handleToggle = (id: string, completed: boolean) => {
    if (!isUnlocked) return;
    onToggleMilestone(id);
    if (!completed) {
      confetti({
        particleCount: 60,
        spread: 60,
        origin: { y: 0.6 },
        colors: ['#f43f5e', '#ec4899', '#fde047'],
      });
    }
  };

  const handleCreateMilestone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newDate) return;

    onAddMilestone({
      title: newTitle,
      date: newDate,
      description: newDesc,
      icon: newIcon,
      completed: false,
    });

    setNewTitle('');
    setNewDate('');
    setNewDesc('');
    setIsAdding(false);

    confetti({
      particleCount: 50,
      spread: 50,
    });
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Live Love Heartbeat Timer */}
      <div className="bg-gradient-to-r from-rose-500 via-pink-500 to-amber-400 rounded-3xl p-6 sm:p-8 text-white shadow-xl shadow-rose-200/50 mb-10 text-center relative overflow-hidden">
        <div className="absolute top-0 right-0 transform translate-x-8 -translate-y-8 w-40 h-40 bg-white/10 rounded-full blur-xl pointer-events-none" />
        
        <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/20 backdrop-blur-xs rounded-full text-xs font-semibold mb-3">
          <Clock className="w-3.5 h-3.5" />
          <span>Our Journey Together</span>
        </div>

        <h2 className="font-serif text-2xl sm:text-4xl font-extrabold tracking-tight">
          {partner1} &amp; {partner2}
        </h2>
        <p className="font-handwriting text-xl sm:text-2xl text-rose-100 mt-1">
          every second since {formatDisplayDate(settings.startDate, { month: 'long', day: 'numeric', year: 'numeric' })}
        </p>

        {/* Live Counters */}
        <div className="grid grid-cols-4 gap-2 sm:gap-4 max-w-lg mx-auto mt-6">
          <div className="bg-white/15 backdrop-blur-md rounded-2xl p-3 border border-white/20">
            <div className="text-2xl sm:text-4xl font-black">{timeElapsed.days}</div>
            <div className="text-[10px] sm:text-xs font-medium uppercase tracking-wider text-rose-100 mt-1">Days</div>
          </div>
          <div className="bg-white/15 backdrop-blur-md rounded-2xl p-3 border border-white/20">
            <div className="text-2xl sm:text-4xl font-black">{timeElapsed.hours}</div>
            <div className="text-[10px] sm:text-xs font-medium uppercase tracking-wider text-rose-100 mt-1">Hours</div>
          </div>
          <div className="bg-white/15 backdrop-blur-md rounded-2xl p-3 border border-white/20">
            <div className="text-2xl sm:text-4xl font-black">{timeElapsed.minutes}</div>
            <div className="text-[10px] sm:text-xs font-medium uppercase tracking-wider text-rose-100 mt-1">Mins</div>
          </div>
          <div className="bg-white/15 backdrop-blur-md rounded-2xl p-3 border border-white/20">
            <div className="text-2xl sm:text-4xl font-black">{timeElapsed.seconds}</div>
            <div className="text-[10px] sm:text-xs font-medium uppercase tracking-wider text-rose-100 mt-1">Secs</div>
          </div>
        </div>
      </div>

      {/* Milestones Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="font-serif text-xl sm:text-2xl font-bold text-stone-900 flex items-center gap-2">
            <span>Relationship Milestones</span>
            <span className="text-xs bg-rose-100 text-rose-700 font-sans font-semibold px-2.5 py-0.5 rounded-full">
              {milestones.filter((m) => m.completed).length} / {milestones.length} Reached
            </span>
          </h3>
          <p className="font-handwriting text-stone-500 text-lg">
            The special chapters and memories we've unlocked so far
          </p>
        </div>

        {isUnlocked && (
          <button
            onClick={() => setIsAdding(!isAdding)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-full transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Milestone</span>
          </button>
        )}
      </div>

      {/* Add Milestone Form */}
      {isAdding && (
        <form onSubmit={handleCreateMilestone} className="mb-6 bg-white p-5 rounded-2xl border border-rose-200 shadow-sm space-y-3">
          <h4 className="font-serif font-bold text-sm text-stone-800">Add a New Milestone</h4>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <input
                type="text"
                placeholder="Milestone title (e.g. First Weekend Trip Together)"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                required
                className="w-full px-3 py-1.5 text-xs border border-stone-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-rose-400"
              />
            </div>
            <div>
              <input
                type="date"
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                required
                className="w-full px-3 py-1.5 text-xs border border-stone-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-rose-400"
              />
            </div>
          </div>
          <div>
            <textarea
              placeholder="A sweet memory or note about this milestone..."
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              rows={2}
              className="w-full px-3 py-1.5 text-xs border border-stone-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-rose-400"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsAdding(false)}
              className="px-3 py-1 text-xs text-stone-600 hover:bg-stone-100 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1 text-xs font-semibold bg-rose-500 hover:bg-rose-600 text-white rounded-lg shadow-xs"
            >
              Save Milestone
            </button>
          </div>
        </form>
      )}

      {/* Milestones List */}
      <div className="space-y-4">
        {milestones.map((milestone) => (
          <div
            key={milestone.id}
            onClick={() => handleToggle(milestone.id, milestone.completed)}
            className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-start gap-4 ${
              milestone.completed
                ? 'bg-white border-rose-200/80 shadow-xs'
                : 'bg-stone-50/80 border-stone-200 opacity-70 hover:opacity-100'
            }`}
          >
            <div className="text-3xl p-2 bg-rose-50 rounded-2xl border border-rose-100 shrink-0">
              {milestone.icon}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <h4 className={`font-serif text-base font-bold ${milestone.completed ? 'text-stone-900' : 'text-stone-600'}`}>
                  {milestone.title}
                </h4>
                <span className="font-mono text-xs text-stone-400 shrink-0">
                  {formatDisplayDate(milestone.date, { month: 'short', day: 'numeric', year: 'numeric' })}
                </span>
              </div>
              <p className="font-handwriting text-stone-600 text-base mt-0.5">
                {milestone.description}
              </p>
            </div>

            <div className="pt-1">
              {milestone.completed ? (
                <CheckCircle2 className="w-5 h-5 text-rose-500 fill-rose-50" />
              ) : (
                <Circle className="w-5 h-5 text-stone-300" />
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
