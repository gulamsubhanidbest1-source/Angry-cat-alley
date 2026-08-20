import React from 'react';
import { X, Volume2, VolumeX, Music, Vibrate, Sparkles, Sliders, Shield } from 'lucide-react';
import { GameSettings } from '../types';

interface SettingsModalProps {
  settings: GameSettings;
  onUpdateSettings: (newSettings: Partial<GameSettings>) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onUpdateSettings,
  onClose,
}) => {
  return (
    <div
      id="settings-modal-overlay"
      className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md overflow-y-auto"
    >
      <div className="w-full max-w-md bg-slate-900 border border-slate-700/80 rounded-3xl p-6 shadow-2xl flex flex-col gap-5 text-white my-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-slate-800 text-slate-300 flex items-center justify-center">
              <Sliders className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-black text-white">Game Settings</h3>
          </div>

          <button
            id="close-settings-btn"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Setting Toggles */}
        <div className="flex flex-col gap-3 text-sm">
          {/* Sound Effects Toggle */}
          <div className="bg-slate-800/60 p-3.5 rounded-2xl border border-slate-700/60 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Volume2 className="w-5 h-5 text-amber-400" />
              <div className="flex flex-col">
                <span className="font-bold text-white">Sound Effects</span>
                <span className="text-[11px] text-slate-400">Claw slashes, rat squeaks & meows</span>
              </div>
            </div>
            <button
              id="setting-sound-toggle"
              onClick={() => onUpdateSettings({ soundEnabled: !settings.soundEnabled })}
              className={`w-12 h-7 rounded-full transition-colors relative p-1 cursor-pointer ${
                settings.soundEnabled ? 'bg-amber-500' : 'bg-slate-700'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white transition-transform ${
                  settings.soundEnabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Music BGM Toggle */}
          <div className="bg-slate-800/60 p-3.5 rounded-2xl border border-slate-700/60 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Music className="w-5 h-5 text-sky-400" />
              <div className="flex flex-col">
                <span className="font-bold text-white">Alley BGM Music</span>
                <span className="text-[11px] text-slate-400">Synthesized stealth alley beat</span>
              </div>
            </div>
            <button
              id="setting-music-toggle"
              onClick={() => onUpdateSettings({ musicEnabled: !settings.musicEnabled })}
              className={`w-12 h-7 rounded-full transition-colors relative p-1 cursor-pointer ${
                settings.musicEnabled ? 'bg-sky-500' : 'bg-slate-700'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white transition-transform ${
                  settings.musicEnabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Screen Shake Toggle */}
          <div className="bg-slate-800/60 p-3.5 rounded-2xl border border-slate-700/60 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Sparkles className="w-5 h-5 text-orange-400" />
              <div className="flex flex-col">
                <span className="font-bold text-white">Screen Shake FX</span>
                <span className="text-[11px] text-slate-400">Dynamic feedback on critical slices</span>
              </div>
            </div>
            <button
              id="setting-shake-toggle"
              onClick={() => onUpdateSettings({ screenShake: !settings.screenShake })}
              className={`w-12 h-7 rounded-full transition-colors relative p-1 cursor-pointer ${
                settings.screenShake ? 'bg-orange-500' : 'bg-slate-700'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white transition-transform ${
                  settings.screenShake ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Haptic Vibration */}
          <div className="bg-slate-800/60 p-3.5 rounded-2xl border border-slate-700/60 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Vibrate className="w-5 h-5 text-emerald-400" />
              <div className="flex flex-col">
                <span className="font-bold text-white">Haptic Vibration</span>
                <span className="text-[11px] text-slate-400">Mobile swipe feedback</span>
              </div>
            </div>
            <button
              id="setting-vibration-toggle"
              onClick={() => onUpdateSettings({ vibration: !settings.vibration })}
              className={`w-12 h-7 rounded-full transition-colors relative p-1 cursor-pointer ${
                settings.vibration ? 'bg-emerald-500' : 'bg-slate-700'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white transition-transform ${
                  settings.vibration ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>

        {/* Local File Backup & Download Section */}
        <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-3.5 flex flex-col gap-2">
          <span className="text-xs font-bold text-slate-300">💾 Game Save Data & Files</span>
          <div className="flex items-center gap-2">
            <button
              id="download-backup-btn"
              onClick={() => {
                const highScores = localStorage.getItem('angry_cat_high_scores_v1');
                const achievements = localStorage.getItem('angry_cat_achievements_v1');
                const settingsStr = localStorage.getItem('angry_cat_settings_v1');
                const backupPayload = {
                  version: '1.0.0',
                  exportedAt: new Date().toISOString(),
                  highScores: highScores ? JSON.parse(highScores) : {},
                  achievements: achievements ? JSON.parse(achievements) : [],
                  settings: settingsStr ? JSON.parse(settingsStr) : settings,
                };
                import('../utils/fileDownloader').then(({ downloadGameSaveBackup }) => {
                  downloadGameSaveBackup(backupPayload);
                });
              }}
              className="flex-1 py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs font-bold flex items-center justify-center gap-1.5 border border-slate-700 transition-colors cursor-pointer"
            >
              <span>📥 Download Save (.json)</span>
            </button>
          </div>
        </div>

        {/* Done Button */}
        <button
          id="save-settings-btn"
          onClick={onClose}
          className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm uppercase tracking-wider transition-all cursor-pointer"
        >
          Save & Return
        </button>
      </div>
    </div>
  );
};
