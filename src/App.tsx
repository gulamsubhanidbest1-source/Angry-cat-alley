import React, { useState, useEffect, useRef, useCallback } from 'react';
import { User } from 'firebase/auth';
import { AlleyGameCanvas } from './components/AlleyGameCanvas';
import { GameHUD } from './components/GameHUD';
import { MenuModal } from './components/MenuModal';
import { GameOverModal } from './components/GameOverModal';
import { AchievementsModal } from './components/AchievementsModal';
import { SettingsModal } from './components/SettingsModal';
import { GoogleDriveModal } from './components/GoogleDriveModal';
import { initAuth } from './services/firebaseAuth';
import { GameSavePayload } from './services/googleDriveService';
import {
  GameMode,
  GameState,
  GameStats,
  CatSkin,
  ClawTrailStyle,
  GameSettings,
  Achievement,
  RatEntity,
} from './types';
import { CAT_SKINS, CLAW_TRAILS, INITIAL_ACHIEVEMENTS } from './utils/constants';
import { sound } from './utils/audio';

const STORAGE_KEYS = {
  HIGH_SCORES: 'angry_cat_high_scores_v1',
  ACHIEVEMENTS: 'angry_cat_achievements_v1',
  SETTINGS: 'angry_cat_settings_v1',
};

export default function App() {
  // --- Game State ---
  const [gameState, setGameState] = useState<GameState>('menu');
  const [gameMode, setGameMode] = useState<GameMode>('arcade');
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [isNewHighScore, setIsNewHighScore] = useState<boolean>(false);

  // --- Cat Movement & Controls ---
  const [joystickVector, setJoystickVector] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const keyboardKeysRef = useRef<{ [key: string]: boolean }>({});
  const triggerPounceRef = useRef<(() => void) | null>(null);

  // --- Google Drive & User Auth State ---
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [showDriveModal, setShowDriveModal] = useState<boolean>(false);

  // --- Modals ---
  const [showAchievements, setShowAchievements] = useState<boolean>(false);
  const [showSettings, setShowSettings] = useState<boolean>(false);

  // --- Cat & Cosmetics ---
  const [selectedCat, setSelectedCat] = useState<CatSkin>(CAT_SKINS[0]);
  const [selectedTrail, setSelectedTrail] = useState<ClawTrailStyle>(CLAW_TRAILS[0]);

  // --- High Scores & Achievements ---
  const [highScores, setHighScores] = useState<{ arcade: number; time_attack: number; zen: number }>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.HIGH_SCORES);
      return saved ? JSON.parse(saved) : { arcade: 0, time_attack: 0, zen: 0 };
    } catch {
      return { arcade: 0, time_attack: 0, zen: 0 };
    }
  });

  const [achievements, setAchievements] = useState<Achievement[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.ACHIEVEMENTS);
      return saved ? JSON.parse(saved) : INITIAL_ACHIEVEMENTS;
    } catch {
      return INITIAL_ACHIEVEMENTS;
    }
  });

  // --- Settings ---
  const [settings, setSettings] = useState<GameSettings>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      return saved
        ? JSON.parse(saved)
        : {
            soundEnabled: true,
            musicEnabled: true,
            soundVolume: 0.8,
            musicVolume: 0.45,
            screenShake: true,
            vibration: true,
            showGestureHints: true,
            selectedCatId: 'scrapper',
            selectedTrailId: 'crimson',
          };
    } catch {
      return {
        soundEnabled: true,
        musicEnabled: true,
        soundVolume: 0.8,
        musicVolume: 0.45,
        screenShake: true,
        vibration: true,
        showGestureHints: true,
        selectedCatId: 'scrapper',
        selectedTrailId: 'crimson',
      };
    }
  });

  // --- Live Match Stats ---
  const [stats, setStats] = useState<GameStats>({
    score: 0,
    ratsCaught: 0,
    combo: 0,
    maxCombo: 0,
    lives: 3,
    maxLives: 3,
    rage: 0,
    isRageActive: false,
    rageTimeRemaining: 0,
    timeRemaining: 60,
    accuracyHits: 0,
    totalSwipes: 0,
    bossesDefeated: 0,
    powerupsCollected: 0,
  });

  // Active Power-up state (Catnip slow-mo, etc.)
  const [activePowerup, setActivePowerup] = useState<{ type: string; timeRemaining: number } | null>(null);

  // Sync settings to sound engine
  useEffect(() => {
    sound.setSettings(settings.soundEnabled, settings.musicEnabled, settings.soundVolume, settings.musicVolume);
    try {
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
    } catch {
      // ignore
    }
  }, [settings]);

  // Initialize Firebase Auth listener for Google Drive on app launch
  useEffect(() => {
    const unsubscribe = initAuth(
      (user) => {
        setCurrentUser(user);
      },
      () => {
        setCurrentUser(null);
      }
    );
    return () => unsubscribe();
  }, []);

  // Restore game state from Google Drive
  const handleRestoreSave = useCallback((payload: GameSavePayload) => {
    if (!payload) return;

    if (payload.highScore) {
      setHighScores((prev) => {
        const updated = {
          ...prev,
          arcade: Math.max(prev.arcade, payload.highScore),
        };
        try {
          localStorage.setItem(STORAGE_KEYS.HIGH_SCORES, JSON.stringify(updated));
        } catch {
          // ignore
        }
        return updated;
      });
    }

    if (payload.selectedCatId) {
      const foundCat = CAT_SKINS.find((c) => c.id === payload.selectedCatId);
      if (foundCat) setSelectedCat(foundCat);
    }

    if (payload.selectedTrailId) {
      const foundTrail = CLAW_TRAILS.find((t) => t.id === payload.selectedTrailId);
      if (foundTrail) setSelectedTrail(foundTrail);
    }

    if (payload.unlockedAchievements && payload.unlockedAchievements.length > 0) {
      setAchievements((prev) => {
        const updated = prev.map((ach) => ({
          ...ach,
          unlocked: ach.unlocked || payload.unlockedAchievements.includes(ach.id),
        }));
        try {
          localStorage.setItem(STORAGE_KEYS.ACHIEVEMENTS, JSON.stringify(updated));
        } catch {
          // ignore
        }
        return updated;
      });
    }

    sound.playPowerup();
  }, []);

  // Unlock achievement helper
  const updateAchievement = useCallback((id: string, progressAdd: number = 1) => {
    setAchievements((prev) => {
      const updated = prev.map((ach) => {
        if (ach.id === id && !ach.unlocked) {
          const newProg = (ach.progress || 0) + progressAdd;
          const isUnlocked = ach.maxProgress ? newProg >= ach.maxProgress : true;
          return {
            ...ach,
            progress: newProg,
            unlocked: isUnlocked,
          };
        }
        return ach;
      });
      try {
        localStorage.setItem(STORAGE_KEYS.ACHIEVEMENTS, JSON.stringify(updated));
      } catch {
        // ignore
      }
      return updated;
    });
  }, []);

  // --- Start Game ---
  const handleStartGame = (mode: GameMode) => {
    setGameMode(mode);
    setGameState('playing');
    setIsPaused(false);
    setIsNewHighScore(false);
    setActivePowerup(null);
    setJoystickVector({ x: 0, y: 0 });

    setStats({
      score: 0,
      ratsCaught: 0,
      combo: 0,
      maxCombo: 0,
      lives: mode === 'zen' ? 999 : 3,
      maxLives: 3,
      rage: 0,
      isRageActive: false,
      rageTimeRemaining: 0,
      timeRemaining: 60,
      accuracyHits: 0,
      totalSwipes: 0,
      bossesDefeated: 0,
      powerupsCollected: 0,
    });

    sound.playMeow('angry');
    sound.startBGM();
  };

  // --- End Game ---
  const handleEndGame = useCallback(() => {
    setGameState('game_over');
    sound.playMeow('angry');

    const currentScore = stats.score;
    const prevBest = highScores[gameMode];
    if (currentScore > prevBest) {
      setIsNewHighScore(true);
      const updatedScores = { ...highScores, [gameMode]: currentScore };
      setHighScores(updatedScores);
      try {
        localStorage.setItem(STORAGE_KEYS.HIGH_SCORES, JSON.stringify(updatedScores));
      } catch {
        // ignore
      }
    }

    // Check Score Achievements
    if (currentScore >= 10000) {
      updateAchievement('master_hunter', currentScore);
    }
  }, [stats.score, highScores, gameMode, updateAchievement]);

  // --- Rage Trigger ---
  const handleTriggerRage = () => {
    if (stats.isRageActive || stats.rage < 100) return;

    sound.playCatRage();
    const duration = 8 * (selectedCat.id === 'inferno' ? 1.4 : 1.0);

    setStats((prev) => ({
      ...prev,
      isRageActive: true,
      rageTimeRemaining: duration,
      rage: 0,
    }));

    updateAchievement('rage_unleashed', 1);
  };

  // --- Pounce / Slash Action ---
  const handleTriggerPounce = () => {
    if (triggerPounceRef.current) {
      triggerPounceRef.current();
    }
  };

  // --- Game Tickers (Timers, Rage duration, Combo decay) ---
  useEffect(() => {
    if (gameState !== 'playing' || isPaused) return;

    const interval = setInterval(() => {
      // 1. Time Attack Countdown
      if (gameMode === 'time_attack') {
        setStats((prev) => {
          const nextTime = prev.timeRemaining - 0.1;
          if (nextTime <= 0) {
            handleEndGame();
            return { ...prev, timeRemaining: 0 };
          }
          return { ...prev, timeRemaining: nextTime };
        });
      }

      // 2. Rage Mode Countdown
      setStats((prev) => {
        if (prev.isRageActive) {
          const nextRageTime = prev.rageTimeRemaining - 0.1;
          if (nextRageTime <= 0) {
            return { ...prev, isRageActive: false, rageTimeRemaining: 0 };
          }
          return { ...prev, rageTimeRemaining: nextRageTime };
        }
        return prev;
      });

      // 3. Active Power-up decay
      setActivePowerup((prev) => {
        if (!prev) return null;
        const nextT = prev.timeRemaining - 0.1;
        if (nextT <= 0) return null;
        return { ...prev, timeRemaining: nextT };
      });
    }, 100);

    return () => clearInterval(interval);
  }, [gameState, isPaused, gameMode, handleEndGame]);

  // --- Catch Rat Event Handler ---
  const handleCatchRat = (rat: RatEntity, currentCombo: number, isCrit: boolean) => {
    const basePts = rat.points;
    const critMult = isCrit ? 1.5 : 1.0;
    const comboMult = 1.0 + currentCombo * 0.15;
    const rageMult = stats.isRageActive ? 2.0 : 1.0;
    const scoreAdd = Math.floor(basePts * critMult * comboMult * rageMult);

    const rageGain = (rat.type === 'golden' ? 35 : rat.type === 'chonky_boss' ? 30 : 12) * selectedCat.rageMultiplier;

    setStats((prev) => {
      const newScore = prev.score + scoreAdd;
      const newCaught = prev.ratsCaught + 1;
      const newCombo = currentCombo;
      const newMaxCombo = Math.max(prev.maxCombo, newCombo);
      const newRage = prev.isRageActive ? 0 : Math.min(100, prev.rage + rageGain);
      const newBosses = rat.type === 'chonky_boss' ? prev.bossesDefeated + 1 : prev.bossesDefeated;

      return {
        ...prev,
        score: newScore,
        ratsCaught: newCaught,
        combo: newCombo,
        maxCombo: newMaxCombo,
        rage: newRage,
        accuracyHits: prev.accuracyHits + 1,
        bossesDefeated: newBosses,
      };
    });

    // Check Achievements
    updateAchievement('first_catch', 1);
    if (currentCombo >= 10) updateAchievement('combo_10', currentCombo);
    if (currentCombo >= 25) updateAchievement('combo_25', currentCombo);
    if (rat.type === 'chonky_boss') updateAchievement('boss_slayer', 1);
    if (rat.type === 'golden') updateAchievement('golden_squeak', 1);
  };

  // --- Hazard Hit Handler ---
  const handleHitHazard = (type: string) => {
    if (gameMode === 'zen') return;

    setStats((prev) => {
      const nextLives = prev.lives - 1;
      if (nextLives <= 0) {
        handleEndGame();
      }
      return {
        ...prev,
        lives: Math.max(0, nextLives),
        combo: 0,
      };
    });
  };

  // --- Catch Power-up Handler ---
  const handleCatchPowerup = (type: string) => {
    setStats((prev) => ({ ...prev, powerupsCollected: prev.powerupsCollected + 1 }));

    if (type === 'fish_treat') {
      setStats((prev) => ({
        ...prev,
        lives: Math.min(prev.maxLives, prev.lives + 1),
      }));
      sound.playMeow('high');
    } else if (type === 'catnip') {
      setActivePowerup({ type: 'catnip', timeRemaining: 7 });
    } else if (type === 'laser_frenzy') {
      setActivePowerup({ type: 'laser_frenzy', timeRemaining: 8 });
    } else if (type === 'sonic_meow') {
      setStats((prev) => ({ ...prev, rage: 100 }));
      handleTriggerRage();
    }
  };

  const handleSwipeRegistered = () => {
    setStats((prev) => ({ ...prev, totalSwipes: prev.totalSwipes + 1 }));
  };

  // --- Keyboard Controller (WASD / Arrows for movement & Space for Pounce/Rage) ---
  useEffect(() => {
    const updateKeyboardVector = () => {
      if (gameState !== 'playing' || isPaused) return;
      const keys = keyboardKeysRef.current;
      let dx = 0;
      let dy = 0;

      if (keys['KeyA'] || keys['ArrowLeft']) dx -= 1;
      if (keys['KeyD'] || keys['ArrowRight']) dx += 1;
      if (keys['KeyW'] || keys['ArrowUp']) dy -= 1;
      if (keys['KeyS'] || keys['ArrowDown']) dy += 1;

      if (dx !== 0 && dy !== 0) {
        dx *= 0.7071;
        dy *= 0.7071;
      }

      // If keys are pressed, override joystick vector
      if (dx !== 0 || dy !== 0) {
        setJoystickVector({ x: dx, y: dy });
      } else {
        // Only clear if no physical joystick touch is actively overriding
        setJoystickVector((prev) => (prev.x !== 0 || prev.y !== 0 ? { x: 0, y: 0 } : prev));
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      keyboardKeysRef.current[e.code] = true;

      if (e.code === 'Space' || e.code === 'KeyJ' || e.code === 'KeyK') {
        if (gameState === 'playing' && !isPaused) {
          if (stats.rage >= 100 && !stats.isRageActive) {
            handleTriggerRage();
          } else {
            handleTriggerPounce();
          }
        }
      } else if (e.code === 'KeyM') {
        setSettings((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }));
      } else if (e.code === 'Escape') {
        if (gameState === 'playing') {
          setIsPaused((p) => !p);
        }
      }

      updateKeyboardVector();
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keyboardKeysRef.current[e.code] = false;
      updateKeyboardVector();
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [gameState, isPaused, stats.rage, stats.isRageActive]);

  return (
    <main id="app-root" className="relative w-screen h-screen overflow-hidden bg-slate-950 flex flex-col items-center justify-center font-sans select-none">
      {/* 60FPS Game Canvas with Physical Cat Player */}
      <AlleyGameCanvas
        gameMode={gameMode}
        isPlaying={gameState === 'playing'}
        isPaused={isPaused}
        catSkin={selectedCat}
        clawTrail={selectedTrail}
        isRageActive={stats.isRageActive}
        joystickVector={joystickVector}
        onCatchRat={handleCatchRat}
        onHitHazard={handleHitHazard}
        onCatchPowerup={handleCatchPowerup}
        onSwipeRegistered={handleSwipeRegistered}
        screenShakeEnabled={settings.screenShake}
        comboCount={stats.combo}
        triggerPounceRef={triggerPounceRef}
      />

      {/* Heads-Up Display (HUD) with On-Screen Joystick */}
      {gameState === 'playing' && (
        <GameHUD
          stats={stats}
          gameMode={gameMode}
          isPaused={isPaused}
          onTogglePause={() => setIsPaused((p) => !p)}
          soundEnabled={settings.soundEnabled}
          onToggleSound={() => setSettings((s) => ({ ...s, soundEnabled: !s.soundEnabled }))}
          catSkin={selectedCat}
          onTriggerRage={handleTriggerRage}
          onTriggerPounce={handleTriggerPounce}
          onJoystickMove={setJoystickVector}
          activePowerup={activePowerup}
        />
      )}

      {/* Pause Screen Overlay */}
      {isPaused && gameState === 'playing' && (
        <div
          id="pause-overlay"
          className="absolute inset-0 z-25 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4"
        >
          <div className="bg-slate-900 border border-slate-700 rounded-3xl p-6 shadow-2xl flex flex-col items-center gap-4 text-white max-w-xs w-full">
            <h3 className="text-2xl font-black tracking-tight">GAME PAUSED</h3>
            <div className="flex flex-col gap-2 w-full">
              <button
                id="resume-game-btn"
                onClick={() => setIsPaused(false)}
                className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm uppercase tracking-wider cursor-pointer"
              >
                Resume Hunting
              </button>
              <button
                id="quit-to-menu-btn"
                onClick={() => {
                  setIsPaused(false);
                  setGameState('menu');
                }}
                className="w-full py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-sm cursor-pointer border border-slate-700"
              >
                Quit to Menu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Menu Modal */}
      {gameState === 'menu' && (
        <MenuModal
          onStartGame={handleStartGame}
          selectedCat={selectedCat}
          onSelectCat={setSelectedCat}
          selectedTrail={selectedTrail}
          onSelectTrail={setSelectedTrail}
          highScores={highScores}
          onOpenAchievements={() => setShowAchievements(true)}
          onOpenSettings={() => setShowSettings(true)}
          currentUser={currentUser}
          onOpenDriveModal={() => setShowDriveModal(true)}
        />
      )}

      {/* Game Over Modal */}
      {gameState === 'game_over' && (
        <GameOverModal
          stats={stats}
          gameMode={gameMode}
          catSkin={selectedCat}
          highScore={highScores[gameMode]}
          isNewHighScore={isNewHighScore}
          onPlayAgain={() => handleStartGame(gameMode)}
          onReturnToMenu={() => setGameState('menu')}
          onOpenDriveModal={() => setShowDriveModal(true)}
        />
      )}

      {/* Google Drive Cloud Save / Manager Modal */}
      {showDriveModal && (
        <GoogleDriveModal
          isOpen={showDriveModal}
          onClose={() => setShowDriveModal(false)}
          currentUser={currentUser}
          onAuthChange={setCurrentUser}
          currentStats={stats}
          highScore={Math.max(highScores.arcade, highScores.time_attack)}
          selectedCatId={selectedCat.id}
          selectedTrailId={selectedTrail.id}
          unlockedSkins={CAT_SKINS.map((c) => c.id)}
          unlockedTrails={CLAW_TRAILS.map((t) => t.id)}
          achievements={achievements}
          onRestoreSave={handleRestoreSave}
        />
      )}

      {/* Achievements Modal */}
      {showAchievements && (
        <AchievementsModal
          achievements={achievements}
          onClose={() => setShowAchievements(false)}
        />
      )}

      {/* Settings Modal */}
      {showSettings && (
        <SettingsModal
          settings={settings}
          onUpdateSettings={(newVals) => setSettings((s) => ({ ...s, ...newVals }))}
          onClose={() => setShowSettings(false)}
        />
      )}
    </main>
  );
}
