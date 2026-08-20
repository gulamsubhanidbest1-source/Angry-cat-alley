import React from 'react';
import { X, Trophy, CheckCircle, Lock, Flame, Award, Zap, Sparkles } from 'lucide-react';
import { Achievement } from '../types';

interface AchievementsModalProps {
  achievements: Achievement[];
  onClose: () => void;
}

export const AchievementsModal: React.FC<AchievementsModalProps> = ({
  achievements,
  onClose,
}) => {
  const unlockedCount = achievements.filter((a) => a.unlocked).length;

  return (
    <div
      id="achievements-modal-overlay"
      className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md overflow-y-auto"
    >
      <div className="w-full max-w-lg bg-slate-900 border border-slate-700/80 rounded-3xl p-6 shadow-2xl flex flex-col gap-5 text-white my-auto max-h-[85vh]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold">
              <Trophy className="w-5 h-5" />
            </div>
            <div className="flex flex-col">
              <h3 className="text-lg font-black text-white">Feline Achievements</h3>
              <span className="text-xs text-slate-400">
                {unlockedCount} of {achievements.length} Unlocked
              </span>
            </div>
          </div>

          <button
            id="close-achievements-btn"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* List of achievements */}
        <div className="flex flex-col gap-2.5 overflow-y-auto pr-1">
          {achievements.map((item) => (
            <div
              key={item.id}
              className={`p-3.5 rounded-2xl border transition-all flex items-center justify-between gap-3 ${
                item.unlocked
                  ? 'bg-amber-500/10 border-amber-500/40 text-amber-200'
                  : 'bg-slate-950/60 border-slate-800 text-slate-400 opacity-70'
              }`}
            >
              <div className="flex items-center gap-3">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-base shadow ${
                    item.unlocked ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-500'
                  }`}
                >
                  {item.unlocked ? <CheckCircle className="w-5 h-5" /> : <Lock className="w-4 h-4" />}
                </div>

                <div className="flex flex-col">
                  <span className={`text-sm font-bold ${item.unlocked ? 'text-white' : 'text-slate-300'}`}>
                    {item.title}
                  </span>
                  <span className="text-xs text-slate-400">{item.desc}</span>
                </div>
              </div>

              {item.maxProgress && item.maxProgress > 1 && !item.unlocked && (
                <div className="text-[11px] font-mono text-slate-500">
                  {item.progress || 0}/{item.maxProgress}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
