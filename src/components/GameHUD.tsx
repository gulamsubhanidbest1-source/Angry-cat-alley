import React from 'react';
import { Heart, Pause, Play, Volume2, VolumeX, Flame, Zap, Clock, Sparkles } from 'lucide-react';
import { GameMode, GameStats, CatSkin } from '../types';
import { VirtualJoystick } from './VirtualJoystick';

interface GameHUDProps {
  stats: GameStats;
  gameMode: GameMode;
  isPaused: boolean;
  onTogglePause: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  catSkin: CatSkin;
  onTriggerRage: () => void;
  onTriggerPounce: () => void;
  onJoystickMove: (vec: { x: number; y: number }) => void;
  activePowerup: { type: string; timeRemaining: number } | null;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  stats,
  gameMode,
  isPaused,
  onTogglePause,
  soundEnabled,
  onToggleSound,
  catSkin,
  onTriggerRage,
  onTriggerPounce,
  onJoystickMove,
  activePowerup,
}) => {
  const isRageFull = stats.rage >= 100 && !stats.isRageActive;

  return (
    <div id="game-hud" className="absolute inset-0 pointer-events-none flex flex-col justify-between p-3 sm:p-4 select-none z-10">
      {/* Top Header Bar */}
      <div className="flex items-start justify-between gap-2">
        {/* Left: Score & Combo */}
        <div className="flex flex-col gap-1 pointer-events-auto">
          {/* Main Score Box */}
          <div className="bg-slate-900/85 backdrop-blur-md border border-slate-700/60 rounded-xl px-4 py-2 shadow-lg flex items-center gap-3">
            <div className="flex flex-col">
              <span className="text-[10px] font-bold tracking-wider text-amber-400 uppercase">Hunt Score</span>
              <span className="text-2xl sm:text-3xl font-black tracking-tight text-white font-mono">
                {stats.score.toLocaleString()}
              </span>
            </div>

            {/* Rats Caught count */}
            <div className="border-l border-slate-700 pl-3 flex flex-col">
              <span className="text-[10px] font-medium text-slate-400">Rats Caught</span>
              <span className="text-sm sm:text-base font-bold text-slate-200">
                🐁 {stats.ratsCaught}
              </span>
            </div>
          </div>

          {/* Combo Multiplier Pill */}
          {stats.combo > 1 && (
            <div
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black self-start shadow-md transition-transform animate-pulse ${
                stats.combo >= 15
                  ? 'bg-gradient-to-r from-red-600 to-amber-500 text-white'
                  : stats.combo >= 5
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-slate-800 text-amber-400 border border-amber-500/40'
              }`}
            >
              <Flame className="w-3.5 h-3.5 fill-current" />
              <span>{stats.combo}x COMBO!</span>
            </div>
          )}
        </div>

        {/* Center: Time Attack Timer or Mode Badge */}
        <div className="flex flex-col items-center">
          {gameMode === 'time_attack' ? (
            <div className="bg-slate-900/90 backdrop-blur-md border border-amber-500/40 rounded-xl px-4 py-1.5 shadow-lg flex items-center gap-2">
              <Clock className={`w-4 h-4 ${stats.timeRemaining <= 10 ? 'text-red-500 animate-bounce' : 'text-amber-400'}`} />
              <span className={`text-xl sm:text-2xl font-black font-mono ${stats.timeRemaining <= 10 ? 'text-red-500 animate-pulse' : 'text-white'}`}>
                {Math.ceil(stats.timeRemaining)}s
              </span>
            </div>
          ) : (
            <div className="bg-slate-900/80 backdrop-blur-md border border-slate-700/50 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-300">
              {gameMode === 'arcade' ? '🐾 Alley Patrol' : '🌿 Zen Paws'}
            </div>
          )}

          {/* Active Power-up Banner */}
          {activePowerup && (
            <div className="mt-2 bg-sky-950/90 border border-sky-400/60 rounded-lg px-3 py-1 flex items-center gap-2 shadow-lg animate-bounce">
              <Sparkles className="w-3.5 h-3.5 text-sky-400" />
              <span className="text-xs font-black text-sky-200 uppercase tracking-wide">
                {activePowerup.type.replace('_', ' ')} ({Math.ceil(activePowerup.timeRemaining)}s)
              </span>
            </div>
          )}
        </div>

        {/* Right: Lives & Controls */}
        <div className="flex items-center gap-2 pointer-events-auto">
          {/* Hearts / Lives (Arcade mode) */}
          {gameMode === 'arcade' && (
            <div className="bg-slate-900/85 backdrop-blur-md border border-slate-700/60 rounded-xl px-3 py-2 shadow-lg flex items-center gap-1.5">
              {Array.from({ length: stats.maxLives }).map((_, i) => (
                <Heart
                  key={i}
                  className={`w-5 h-5 transition-all duration-300 ${
                    i < stats.lives
                      ? 'text-red-500 fill-red-500 scale-100 drop-shadow-[0_0_6px_rgba(239,68,68,0.6)]'
                      : 'text-slate-600 scale-75'
                  }`}
                />
              ))}
            </div>
          )}

          {/* Sound Mute Button */}
          <button
            id="toggle-sound-btn"
            onClick={onToggleSound}
            aria-label="Toggle Sound"
            className="w-10 h-10 rounded-xl bg-slate-900/85 hover:bg-slate-800 backdrop-blur-md border border-slate-700 text-slate-200 flex items-center justify-center transition-colors shadow-lg active:scale-95"
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
          </button>

          {/* Pause Button */}
          <button
            id="toggle-pause-btn"
            onClick={onTogglePause}
            aria-label="Toggle Pause"
            className="w-10 h-10 rounded-xl bg-slate-900/85 hover:bg-slate-800 backdrop-blur-md border border-slate-700 text-slate-200 flex items-center justify-center transition-colors shadow-lg active:scale-95"
          >
            {isPaused ? <Play className="w-4 h-4 text-emerald-400 fill-emerald-400" /> : <Pause className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Bottom Interactive Area: Joystick (Left) + Cat Profile (Center) + Pounce & Rage (Right) */}
      <div className="flex items-end justify-between gap-2 sm:gap-4 w-full">
        {/* Left: On-Screen Virtual Joystick */}
        <div className="pointer-events-auto flex flex-col items-center">
          <VirtualJoystick onMove={onJoystickMove} disabled={isPaused} />
        </div>

        {/* Center: Cat Avatar Profile Card (Hidden on ultra small screens to save space) */}
        <div className="hidden sm:flex pointer-events-auto bg-slate-900/90 backdrop-blur-md border border-slate-700/70 rounded-2xl p-2 shadow-xl items-center gap-2.5 mb-2">
          {/* Animated Cat Face Icon */}
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center relative overflow-hidden transition-all duration-300 ${
              stats.isRageActive
                ? 'ring-2 ring-red-500 bg-red-950/80 shadow-[0_0_15px_rgba(239,68,68,0.7)]'
                : 'bg-slate-800 ring-1 ring-slate-700'
            }`}
          >
            <div
              className="absolute inset-0 opacity-80"
              style={{ backgroundColor: stats.isRageActive ? '#dc2626' : catSkin.primaryColor }}
            />
            <div
              className="absolute top-1 left-1 w-2.5 h-2.5 rotate-45"
              style={{ backgroundColor: stats.isRageActive ? '#991b1b' : catSkin.accentColor }}
            />
            <div
              className="absolute top-1 right-1 w-2.5 h-2.5 -rotate-45"
              style={{ backgroundColor: stats.isRageActive ? '#991b1b' : catSkin.accentColor }}
            />
            <div className="relative z-10 flex items-center justify-center gap-1.5 mt-1.5">
              <div
                className="w-1.5 h-2 rounded-full"
                style={{ backgroundColor: stats.isRageActive ? '#fef08a' : catSkin.eyeColor }}
              />
              <div
                className="w-1.5 h-2 rounded-full"
                style={{ backgroundColor: stats.isRageActive ? '#fef08a' : catSkin.eyeColor }}
              />
            </div>
          </div>

          <div className="flex flex-col">
            <span className="text-xs font-bold text-white flex items-center gap-1">
              {catSkin.name}
              {stats.isRageActive && <span className="text-[9px] text-red-400 font-black animate-pulse">🔥 ENRAGED!</span>}
            </span>
            <span className="text-[10px] text-slate-400">{catSkin.title}</span>
          </div>
        </div>

        {/* Right: Pounce Action & Fury Rage Meter */}
        <div className="pointer-events-auto flex flex-col items-end gap-2 max-w-[240px] sm:max-w-[260px] w-full">
          {/* Claw Pounce / Slash Action Button */}
          <div className="flex items-center gap-2 w-full justify-end">
            <button
              id="cat-pounce-btn"
              onClick={onTriggerPounce}
              className={`group flex-1 py-2.5 px-3 rounded-2xl border-2 flex items-center justify-center gap-2 font-black text-xs uppercase tracking-wider shadow-lg active:scale-95 transition-all cursor-pointer ${
                stats.isRageActive
                  ? 'bg-gradient-to-r from-red-600 to-orange-500 border-red-400 text-white shadow-[0_0_20px_rgba(239,68,68,0.8)] animate-pulse'
                  : 'bg-slate-900/90 hover:bg-slate-800 border-amber-500/80 text-amber-300 shadow-[0_0_15px_rgba(245,158,11,0.3)]'
              }`}
            >
              <span className="text-lg group-hover:scale-125 transition-transform">🐾</span>
              <span>POUNCE / SLASH</span>
            </button>
          </div>

          {/* Fury Rage Active Timer Banner */}
          {stats.isRageActive ? (
            <div className="w-full bg-gradient-to-r from-red-600 via-orange-500 to-red-600 rounded-xl p-2 shadow-[0_0_20px_rgba(239,68,68,0.8)] animate-pulse flex flex-col items-center">
              <div className="flex items-center gap-1.5 text-xs font-black text-white uppercase tracking-wider">
                <Flame className="w-4 h-4 fill-current animate-bounce" />
                <span>RAGE MODE! x2 SLICE!</span>
              </div>
              <div className="w-full bg-black/40 rounded-full h-1.5 mt-1 overflow-hidden">
                <div
                  className="bg-amber-300 h-full rounded-full transition-all duration-100"
                  style={{ width: `${(stats.rageTimeRemaining / 8) * 100}%` }}
                />
              </div>
            </div>
          ) : (
            <div className="w-full bg-slate-900/90 backdrop-blur-md border border-slate-700/80 rounded-xl p-2 shadow-xl flex flex-col gap-1">
              <div className="flex items-center justify-between text-[10px] font-bold">
                <span className="text-slate-300 flex items-center gap-1">
                  <Zap className={`w-3 h-3 ${isRageFull ? 'text-amber-400 fill-amber-400' : 'text-slate-400'}`} />
                  FURY RAGE
                </span>
                <span className={`font-mono ${isRageFull ? 'text-amber-400 font-black animate-pulse' : 'text-slate-400'}`}>
                  {Math.floor(stats.rage)}%
                </span>
              </div>

              {/* Progress Track */}
              <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden p-0.5 border border-slate-700">
                <div
                  className={`h-full rounded-full transition-all duration-200 ${
                    isRageFull
                      ? 'bg-gradient-to-r from-amber-400 to-red-500 animate-pulse shadow-[0_0_10px_rgba(245,158,11,0.8)]'
                      : 'bg-gradient-to-r from-orange-600 to-amber-500'
                  }`}
                  style={{ width: `${Math.min(100, stats.rage)}%` }}
                />
              </div>

              {/* Unleash Button */}
              {isRageFull && (
                <button
                  id="unleash-fury-btn"
                  onClick={onTriggerRage}
                  className="w-full mt-0.5 py-1 px-2 rounded-lg bg-gradient-to-r from-red-600 to-amber-500 hover:from-red-500 hover:to-amber-400 text-white font-black text-[11px] uppercase tracking-wider shadow-[0_0_15px_rgba(239,68,68,0.7)] active:scale-95 transition-all flex items-center justify-center gap-1 cursor-pointer animate-bounce"
                >
                  <Flame className="w-3 h-3 fill-current" />
                  UNLEASH ANGRY RAGE!
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
