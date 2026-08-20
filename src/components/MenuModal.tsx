import React, { useState } from 'react';
import { Play, Flame, Zap, Shield, Sparkles, Trophy, Settings, HelpCircle, Award, Volume2, ChevronRight, Lock, Cloud, HardDrive } from 'lucide-react';
import { User } from 'firebase/auth';
import { GameMode, CatSkin, ClawTrailStyle } from '../types';
import { CAT_SKINS, CLAW_TRAILS } from '../utils/constants';

interface MenuModalProps {
  onStartGame: (mode: GameMode) => void;
  selectedCat: CatSkin;
  onSelectCat: (cat: CatSkin) => void;
  selectedTrail: ClawTrailStyle;
  onSelectTrail: (trail: ClawTrailStyle) => void;
  highScores: { arcade: number; time_attack: number; zen: number };
  onOpenAchievements: () => void;
  onOpenSettings: () => void;
  currentUser: User | null;
  onOpenDriveModal: () => void;
}

export const MenuModal: React.FC<MenuModalProps> = ({
  onStartGame,
  selectedCat,
  onSelectCat,
  selectedTrail,
  onSelectTrail,
  highScores,
  onOpenAchievements,
  onOpenSettings,
  currentUser,
  onOpenDriveModal,
}) => {
  const [activeTab, setActiveTab] = useState<'modes' | 'cats' | 'claws' | 'guide'>('modes');
  const maxScore = Math.max(highScores.arcade, highScores.time_attack);

  return (
    <div
      id="menu-modal-overlay"
      className="absolute inset-0 z-20 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md overflow-y-auto"
    >
      <div className="w-full max-w-xl bg-slate-900 border border-slate-700/80 rounded-3xl p-6 shadow-2xl flex flex-col gap-6 text-white my-auto">
        {/* Header Branding */}
        <div className="flex flex-col items-center text-center gap-1">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-950/80 border border-red-500/50 text-red-400 text-xs font-black tracking-wider uppercase">
            <Flame className="w-3.5 h-3.5 fill-current" />
            Street Feline Hunting Action
          </div>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-white mt-1">
            ANGRY ALLEY CAT
          </h1>
          <p className="text-sm text-slate-400 max-w-sm">
            Swipe and slash to hunt sneaky rats across dark alleyways, trigger furious rage combos, and rule the streets!
          </p>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center justify-center gap-1 bg-slate-950/70 p-1.5 rounded-2xl border border-slate-800">
          <button
            id="tab-modes"
            onClick={() => setActiveTab('modes')}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'modes'
                ? 'bg-amber-500 text-slate-950 shadow-md'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
            }`}
          >
            🎮 Play Modes
          </button>
          <button
            id="tab-cats"
            onClick={() => setActiveTab('cats')}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'cats'
                ? 'bg-amber-500 text-slate-950 shadow-md'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
            }`}
          >
            🐱 Cats ({selectedCat.name})
          </button>
          <button
            id="tab-claws"
            onClick={() => setActiveTab('claws')}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'claws'
                ? 'bg-amber-500 text-slate-950 shadow-md'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
            }`}
          >
            ⚡ Claws
          </button>
          <button
            id="tab-guide"
            onClick={() => setActiveTab('guide')}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'guide'
                ? 'bg-amber-500 text-slate-950 shadow-md'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
            }`}
          >
            📖 Guide
          </button>
        </div>

        {/* Tab 1: Game Modes */}
        {activeTab === 'modes' && (
          <div className="flex flex-col gap-3">
            {/* Arcade Mode */}
            <button
              id="start-arcade-btn"
              onClick={() => onStartGame('arcade')}
              className="group relative bg-gradient-to-r from-amber-600/20 via-orange-600/30 to-amber-600/20 hover:from-amber-600/30 hover:to-orange-600/40 border-2 border-amber-500/70 rounded-2xl p-4 flex items-center justify-between transition-all hover:scale-[1.02] shadow-lg cursor-pointer text-left"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center font-black shadow-md group-hover:rotate-6 transition-transform">
                  <Flame className="w-6 h-6 fill-current" />
                </div>
                <div className="flex flex-col">
                  <div className="flex items-center gap-2">
                    <span className="text-base font-black text-white">Alley Patrol (Arcade)</span>
                    <span className="text-[10px] bg-amber-500/20 text-amber-300 font-bold px-2 py-0.5 rounded-full border border-amber-500/30">
                      Standard
                    </span>
                  </div>
                  <span className="text-xs text-slate-300">
                    3 Lives • Bosses & Hazards • Building Fury Multipliers
                  </span>
                  <span className="text-[11px] text-amber-400 font-mono mt-0.5">
                    Best: {highScores.arcade.toLocaleString()} pts
                  </span>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-amber-400 group-hover:translate-x-1 transition-transform" />
            </button>

            {/* Time Attack Mode */}
            <button
              id="start-time-attack-btn"
              onClick={() => onStartGame('time_attack')}
              className="group relative bg-slate-800/70 hover:bg-slate-800 border border-slate-700/80 rounded-2xl p-4 flex items-center justify-between transition-all hover:scale-[1.02] shadow-md cursor-pointer text-left"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-xl bg-red-600 text-white flex items-center justify-center font-black shadow-md group-hover:rotate-6 transition-transform">
                  <Zap className="w-6 h-6 fill-current" />
                </div>
                <div className="flex flex-col">
                  <div className="flex items-center gap-2">
                    <span className="text-base font-black text-white">60s Rat Blitz</span>
                    <span className="text-[10px] bg-red-500/20 text-red-300 font-bold px-2 py-0.5 rounded-full border border-red-500/30">
                      Time Attack
                    </span>
                  </div>
                  <span className="text-xs text-slate-300">
                    Pure non-stop frenzy • Maximum rats • Instant high score rush
                  </span>
                  <span className="text-[11px] text-amber-400 font-mono mt-0.5">
                    Best: {highScores.time_attack.toLocaleString()} pts
                  </span>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-slate-400 group-hover:translate-x-1 transition-transform" />
            </button>

            {/* Zen Mode */}
            <button
              id="start-zen-btn"
              onClick={() => onStartGame('zen')}
              className="group relative bg-slate-800/70 hover:bg-slate-800 border border-slate-700/80 rounded-2xl p-4 flex items-center justify-between transition-all hover:scale-[1.02] shadow-md cursor-pointer text-left"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-black shadow-md group-hover:rotate-6 transition-transform">
                  <Sparkles className="w-6 h-6 fill-current" />
                </div>
                <div className="flex flex-col">
                  <div className="flex items-center gap-2">
                    <span className="text-base font-black text-white">Zen Paws</span>
                    <span className="text-[10px] bg-emerald-500/20 text-emerald-300 font-bold px-2 py-0.5 rounded-full border border-emerald-500/30">
                      Casual
                    </span>
                  </div>
                  <span className="text-xs text-slate-300">
                    No hazards • Infinite lives • Relaxed swipe practice
                  </span>
                  <span className="text-[11px] text-amber-400 font-mono mt-0.5">
                    Best: {highScores.zen.toLocaleString()} pts
                  </span>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-slate-400 group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
        )}

        {/* Tab 2: Cat Arsenal */}
        {activeTab === 'cats' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[300px] overflow-y-auto pr-1">
            {CAT_SKINS.map((cat) => {
              const isUnlocked = maxScore >= cat.unlockScore;
              const isSelected = selectedCat.id === cat.id;

              return (
                <div
                  key={cat.id}
                  onClick={() => isUnlocked && onSelectCat(cat)}
                  className={`p-3.5 rounded-2xl border transition-all flex flex-col justify-between gap-2 cursor-pointer ${
                    isSelected
                      ? 'bg-amber-500/15 border-amber-500 ring-2 ring-amber-500/40 shadow-lg'
                      : isUnlocked
                      ? 'bg-slate-800/60 border-slate-700 hover:bg-slate-800'
                      : 'bg-slate-900/40 border-slate-800 opacity-60'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div
                        className="w-9 h-9 rounded-xl border border-white/20 flex items-center justify-center font-bold text-lg shadow"
                        style={{ backgroundColor: cat.primaryColor }}
                      >
                        🐱
                      </div>
                      <div className="flex flex-col">
                        <span className="text-sm font-bold text-white">{cat.name}</span>
                        <span className="text-[10px] text-slate-400">{cat.title}</span>
                      </div>
                    </div>

                    {!isUnlocked ? (
                      <div className="flex items-center gap-1 text-[10px] text-slate-400 font-mono bg-slate-950 px-2 py-1 rounded-md">
                        <Lock className="w-3 h-3" />
                        {cat.unlockScore.toLocaleString()} pts
                      </div>
                    ) : isSelected ? (
                      <span className="text-[10px] font-black bg-amber-500 text-slate-950 px-2 py-0.5 rounded-full">
                        ACTIVE
                      </span>
                    ) : null}
                  </div>

                  <div className="text-[11px] font-medium text-amber-300 bg-slate-950/60 p-1.5 rounded-lg border border-slate-800">
                    ✨ {cat.bonus}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Tab 3: Claw Styles */}
        {activeTab === 'claws' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[300px] overflow-y-auto pr-1">
            {CLAW_TRAILS.map((trail) => {
              const isSelected = selectedTrail.id === trail.id;
              return (
                <div
                  key={trail.id}
                  onClick={() => onSelectTrail(trail)}
                  className={`p-3 rounded-2xl border transition-all flex items-center justify-between cursor-pointer ${
                    isSelected
                      ? 'bg-slate-800 border-amber-500 ring-2 ring-amber-500/40 shadow-lg'
                      : 'bg-slate-800/60 border-slate-700 hover:bg-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="w-8 h-8 rounded-xl flex items-center justify-center font-black shadow"
                      style={{ backgroundColor: trail.color }}
                    >
                      🐾
                    </div>
                    <div className="flex flex-col">
                      <span className="text-sm font-bold text-white">{trail.name}</span>
                      <span className="text-[10px] text-slate-400">{trail.unlockRequirement}</span>
                    </div>
                  </div>
                  {isSelected && (
                    <span className="text-[10px] font-black bg-amber-500 text-slate-950 px-2 py-0.5 rounded-full">
                      SELECTED
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Tab 4: Guide */}
        {activeTab === 'guide' && (
          <div className="flex flex-col gap-3 text-xs text-slate-300 max-h-[300px] overflow-y-auto pr-1">
            <div className="bg-slate-800/80 p-3 rounded-xl border border-slate-700 flex flex-col gap-1">
              <span className="font-bold text-white text-sm">🔪 Swipe & Slash Mechanics</span>
              <p>Drag or swipe quickly across scurrying rats to slice them with your sharp claws. Fast, swift swipes trigger Critical Damage (+50% bonus score!).</p>
            </div>
            <div className="bg-slate-800/80 p-3 rounded-xl border border-slate-700 flex flex-col gap-1">
              <span className="font-bold text-white text-sm">🔥 Fury Rage Mode</span>
              <p>Chain combos to fill the Fury Rage Meter at the bottom. When full, unleash it for massive flame claw shockwaves and 2x point multipliers!</p>
            </div>
            <div className="bg-slate-800/80 p-3 rounded-xl border border-slate-700 flex flex-col gap-1">
              <span className="font-bold text-white text-sm">⚠️ Hazards & Special Rats</span>
              <p>Avoid slicing poison bottles (☠️) or barking bulldogs (🐶). Swipe green catnip leaves for slow-mo and tuna bones for extra lives!</p>
            </div>
          </div>
        )}

        {/* Footer Quick Links */}
        <div className="flex items-center justify-between border-t border-slate-800 pt-4 text-xs text-slate-400">
          <div className="flex items-center gap-3">
            <button
              id="open-achievements-btn"
              onClick={onOpenAchievements}
              className="flex items-center gap-1.5 hover:text-amber-400 transition-colors cursor-pointer"
            >
              <Trophy className="w-4 h-4 text-amber-400" />
              Achievements
            </button>

            <button
              id="open-drive-btn"
              onClick={onOpenDriveModal}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border transition-all cursor-pointer ${
                currentUser
                  ? 'bg-emerald-950/40 border-emerald-600/40 text-emerald-300 hover:bg-emerald-900/40'
                  : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:text-amber-400 hover:border-amber-500/40'
              }`}
            >
              <Cloud className="w-3.5 h-3.5 text-amber-400" />
              <span>{currentUser ? 'Drive Synced' : 'Google Drive'}</span>
            </button>
          </div>

          <button
            id="open-settings-btn"
            onClick={onOpenSettings}
            className="flex items-center gap-1.5 hover:text-amber-400 transition-colors cursor-pointer"
          >
            <Settings className="w-4 h-4 text-slate-300" />
            Settings
          </button>
        </div>
      </div>
    </div>
  );
};
