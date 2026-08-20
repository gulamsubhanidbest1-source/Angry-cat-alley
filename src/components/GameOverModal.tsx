import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { RotateCcw, Home, Trophy, Flame, Zap, Crosshair, Award, Crown, Cloud } from 'lucide-react';
import { GameMode, GameStats, CatSkin } from '../types';

interface GameOverModalProps {
  stats: GameStats;
  gameMode: GameMode;
  catSkin: CatSkin;
  highScore: number;
  isNewHighScore: boolean;
  onPlayAgain: () => void;
  onReturnToMenu: () => void;
  onOpenDriveModal?: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  stats,
  gameMode,
  catSkin,
  highScore,
  isNewHighScore,
  onPlayAgain,
  onReturnToMenu,
  onOpenDriveModal,
}) => {
  useEffect(() => {
    if (isNewHighScore) {
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#f59e0b', '#ef4444', '#38bdf8', '#22c55e'],
      });
    }
  }, [isNewHighScore]);

  const accuracyPct =
    stats.totalSwipes > 0
      ? Math.min(100, Math.round((stats.accuracyHits / stats.totalSwipes) * 100))
      : 0;

  return (
    <div
      id="game-over-modal-overlay"
      className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md overflow-y-auto"
    >
      <div className="w-full max-w-md bg-slate-900 border border-slate-700/90 rounded-3xl p-6 shadow-2xl flex flex-col gap-5 text-white my-auto animate-in fade-in zoom-in-95 duration-200">
        {/* Title */}
        <div className="flex flex-col items-center text-center gap-1">
          <div className="text-3xl">🐱💥</div>
          <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white mt-1">
            {gameMode === 'time_attack' ? 'TIME UP!' : 'ALLEY HUNT OVER!'}
          </h2>
          <span className="text-xs text-slate-400 font-medium">
            {catSkin.name} completed the patrol
          </span>
        </div>

        {/* New High Score Banner */}
        {isNewHighScore ? (
          <div className="bg-gradient-to-r from-amber-500/20 via-orange-500/30 to-amber-500/20 border border-amber-500/60 rounded-2xl p-3 flex items-center justify-center gap-2 text-amber-300 shadow-lg animate-pulse">
            <Crown className="w-5 h-5 fill-current text-amber-400" />
            <span className="text-sm font-black tracking-wide uppercase">NEW HIGH SCORE!</span>
          </div>
        ) : (
          <div className="bg-slate-950/60 border border-slate-800 rounded-xl px-4 py-2 flex items-center justify-between text-xs text-slate-400">
            <span>All-Time Best</span>
            <span className="font-mono font-bold text-amber-400">{highScore.toLocaleString()} pts</span>
          </div>
        )}

        {/* Final Score Hero Card */}
        <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 flex flex-col items-center justify-center">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Final Score</span>
          <span className="text-4xl font-black text-amber-400 font-mono tracking-tight my-1">
            {stats.score.toLocaleString()}
          </span>
        </div>

        {/* Stats Grid Breakdown */}
        <div className="grid grid-cols-2 gap-2.5 text-xs">
          <div className="bg-slate-800/70 border border-slate-700/60 rounded-xl p-2.5 flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center">
              🐁
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] text-slate-400">Rats Caught</span>
              <span className="font-bold text-white font-mono">{stats.ratsCaught}</span>
            </div>
          </div>

          <div className="bg-slate-800/70 border border-slate-700/60 rounded-xl p-2.5 flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-red-500/20 text-red-400 flex items-center justify-center">
              <Flame className="w-4 h-4 fill-current" />
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] text-slate-400">Max Combo</span>
              <span className="font-bold text-white font-mono">{stats.maxCombo}x</span>
            </div>
          </div>

          <div className="bg-slate-800/70 border border-slate-700/60 rounded-xl p-2.5 flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-500/20 text-blue-400 flex items-center justify-center">
              <Crosshair className="w-4 h-4" />
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] text-slate-400">Swipe Accuracy</span>
              <span className="font-bold text-white font-mono">{accuracyPct}%</span>
            </div>
          </div>

          <div className="bg-slate-800/70 border border-slate-700/60 rounded-xl p-2.5 flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-purple-500/20 text-purple-400 flex items-center justify-center">
              <Award className="w-4 h-4" />
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] text-slate-400">Bosses Sliced</span>
              <span className="font-bold text-white font-mono">{stats.bossesDefeated}</span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col gap-2 pt-1">
          <div className="flex items-center gap-3">
            <button
              id="play-again-btn"
              onClick={onPlayAgain}
              className="flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black text-sm uppercase tracking-wider shadow-lg flex items-center justify-center gap-2 active:scale-95 transition-all cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Hunt Again
            </button>

            <button
              id="return-menu-btn"
              onClick={onReturnToMenu}
              className="py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-sm flex items-center justify-center gap-2 active:scale-95 transition-all cursor-pointer border border-slate-700"
            >
              <Home className="w-4 h-4" />
              Menu
            </button>
          </div>

          {onOpenDriveModal && (
            <button
              id="gameover-drive-btn"
              onClick={onOpenDriveModal}
              className="w-full py-2.5 px-4 rounded-xl bg-slate-800/80 hover:bg-slate-800 text-slate-300 hover:text-amber-400 font-semibold text-xs flex items-center justify-center gap-2 border border-slate-700/80 transition-colors cursor-pointer"
            >
              <Cloud className="w-4 h-4 text-amber-400" />
              <span>Save / Export Run to Google Drive</span>
            </button>
          )}

          <div className="flex items-center gap-2 pt-1">
            <button
              id="download-trophy-btn"
              onClick={() => {
                import('../utils/fileDownloader').then(({ downloadHuntReportCertificate }) => {
                  downloadHuntReportCertificate({
                    score: stats.score,
                    ratsCaught: stats.ratsCaught,
                    maxCombo: stats.maxCombo,
                    bossesDefeated: stats.bossesDefeated,
                    catName: catSkin.name,
                  });
                });
              }}
              className="flex-1 py-2 px-3 rounded-xl bg-slate-800/60 hover:bg-slate-700 text-slate-300 hover:text-amber-300 font-medium text-[11px] flex items-center justify-center gap-1.5 border border-slate-700/60 transition-colors cursor-pointer"
            >
              <span>📜 Download Trophy File (.txt)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
