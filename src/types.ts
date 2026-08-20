export type GameMode = 'arcade' | 'time_attack' | 'zen';
export type GameState = 'menu' | 'playing' | 'paused' | 'game_over';

export type RatType = 
  | 'common'        // standard gray rat
  | 'speedy'        // fast brownish rat with cheese/pizza slice
  | 'chonky_boss'   // big king rat requiring multiple slashes
  | 'shadow'        // sneaky rat turning semi-transparent
  | 'golden'        // rare glowing rat with huge points
  | 'decoy_can'     // hazard: rusty tin can / broken bottle
  | 'stink_bomb'    // hazard: rotten fish / poison bottle
  | 'dog_bark';     // hazard: stray bulldog peeking from behind dumpster

export type PowerupType = 
  | 'catnip'        // slow-mo & 3x score
  | 'laser_frenzy'  // laser pointer pulls rats together
  | 'fury_boost'    // instantly fills rage
  | 'fish_treat'    // +1 life
  | 'sonic_meow';   // screen-clearing paw shockwave

export interface Point {
  x: number;
  y: number;
  time: number;
}

export interface SlashTrail {
  points: Point[];
  color: string;
  glowColor: string;
  width: number;
  createdAt: number;
  isRage: boolean;
}

export interface RatEntity {
  id: string;
  type: RatType;
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetX?: number;
  targetY?: number;
  size: number;
  hp: number;
  maxHp: number;
  points: number;
  speed: number;
  facing: 'left' | 'right';
  state: 'emerging' | 'running' | 'leaping' | 'hit' | 'escaped' | 'panicking';
  animFrame: number;
  animTimer: number;
  isItem?: boolean;
  powerupReward?: PowerupType;
  opacity: number;
  scale: number;
  rotation: number;
  cheeseCaught?: boolean;
  spawnPoint: 'pipe' | 'dumpster' | 'crate' | 'drain' | 'fence';
  invulnerableTime?: number;
  isPanicking?: boolean;
  panicTimer?: number;
}

export interface Particle {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  type: 'spark' | 'smoke' | 'cheese' | 'blood_spark' | 'star' | 'claw_mark' | 'feather' | 'water_splash';
  rotation?: number;
  vRot?: number;
}

export interface FloatingText {
  id: string;
  x: number;
  y: number;
  text: string;
  color: string;
  fontSize: number;
  alpha: number;
  life: number;
  maxLife: number;
  isCrit?: boolean;
}

export interface CatSkin {
  id: string;
  name: string;
  title: string;
  description: string;
  primaryColor: string;
  accentColor: string;
  eyeColor: string;
  furPattern: 'tabby' | 'solid_black' | 'calico' | 'siamese' | 'ginger';
  bonus: string;
  rageMultiplier: number;
  unlockScore: number;
}

export interface ClawTrailStyle {
  id: string;
  name: string;
  color: string;
  glowColor: string;
  particleColor: string;
  unlockRequirement: string;
}

export interface CatPlayer {
  x: number;
  y: number;
  vx: number;
  vy: number;
  speed: number;
  facing: 'left' | 'right';
  state: 'idle' | 'walking' | 'running' | 'pouncing' | 'slashing' | 'stalking';
  pounceTimer: number;
  slashTimer: number;
  jumpY: number;
  jumpVy: number;
  animTimer: number;
  width: number;
  height: number;
  biteAnimationTimer: number;
  stalkFactor: number;
  bodyBend: number;
  headLookAngle: number;
  skidDustTimer: number;
  caughtRatInMouth: {
    type: RatType;
    size: number;
    color: string;
    timer: number;
  } | null;
}

export interface DogEntity {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  speed: number;
  facing: 'left' | 'right';
  state: 'sleeping' | 'patrolling' | 'alert' | 'chasing' | 'barking';
  animTimer: number;
  alertTimer: number;
  barkCooldown: number;
  biteCooldown: number;
  patrolStartX: number;
  patrolEndX: number;
  detectionRadius: number;
  breed: 'bulldog' | 'doberman';
  size: number;
}

export interface HumanEntity {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  speed: number;
  facing: 'left' | 'right';
  state: 'walking' | 'shooing' | 'idle' | 'surprised';
  role: 'alley_chef' | 'pedestrian' | 'garbage_collector';
  hasFlashlight: boolean;
  flashlightAngle: number;
  shooTimer: number;
  animTimer: number;
  patrolMinX: number;
  patrolMaxX: number;
  dropTreatCooldown: number;
}

export interface SpeechBubble {
  id: string;
  x: number;
  y: number;
  text: string;
  subText?: string;
  type: 'meow' | 'bark' | 'shoo' | 'squeak';
  life: number;
  maxLife: number;
  scale: number;
  color: string;
  bgColor: string;
}

export interface WorldCamera {
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  viewportWidth: number;
  viewportHeight: number;
  worldWidth: number;
  worldHeight: number;
}

export interface GameStats {
  score: number;
  ratsCaught: number;
  combo: number;
  maxCombo: number;
  lives: number;
  maxLives: number;
  rage: number;          // 0 to 100
  isRageActive: boolean;
  rageTimeRemaining: number;
  timeRemaining: number; // for time attack
  accuracyHits: number;
  totalSwipes: number;
  bossesDefeated: number;
  powerupsCollected: number;
}

export interface Achievement {
  id: string;
  title: string;
  desc: string;
  icon: string;
  unlocked: boolean;
  progress?: number;
  maxProgress?: number;
}

export interface GameSettings {
  soundEnabled: boolean;
  musicEnabled: boolean;
  soundVolume: number;
  musicVolume: number;
  screenShake: boolean;
  vibration: boolean;
  showGestureHints: boolean;
  selectedCatId: string;
  selectedTrailId: string;
}
