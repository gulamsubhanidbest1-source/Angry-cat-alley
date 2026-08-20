import React, { useRef, useEffect, useCallback } from 'react';
import {
  RatEntity,
  Particle,
  FloatingText,
  SlashTrail,
  Point,
  CatSkin,
  ClawTrailStyle,
  GameMode,
  CatPlayer,
  DogEntity,
  HumanEntity,
  SpeechBubble,
  WorldCamera,
} from '../types';
import { sound } from '../utils/audio';

interface AlleyGameCanvasProps {
  gameMode: GameMode;
  isPlaying: boolean;
  isPaused: boolean;
  catSkin: CatSkin;
  clawTrail: ClawTrailStyle;
  isRageActive: boolean;
  joystickVector: { x: number; y: number };
  onCatchRat: (rat: RatEntity, combo: number, isCrit: boolean) => void;
  onHitHazard: (type: string) => void;
  onCatchPowerup: (type: string) => void;
  onSwipeRegistered: () => void;
  screenShakeEnabled: boolean;
  comboCount: number;
  triggerPounceRef?: React.MutableRefObject<(() => void) | null>;
}

// Expansive 2D Alley World Size
const WORLD_WIDTH = 2600;
const WORLD_HEIGHT = 1800;

export const AlleyGameCanvas: React.FC<AlleyGameCanvasProps> = ({
  gameMode,
  isPlaying,
  isPaused,
  catSkin,
  clawTrail,
  isRageActive,
  joystickVector,
  onCatchRat,
  onHitHazard,
  onCatchPowerup,
  onSwipeRegistered,
  screenShakeEnabled,
  comboCount,
  triggerPounceRef,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Smooth Camera Tracker
  const cameraRef = useRef<WorldCamera>({
    x: 0,
    y: 0,
    targetX: 0,
    targetY: 0,
    viewportWidth: 800,
    viewportHeight: 600,
    worldWidth: WORLD_WIDTH,
    worldHeight: WORLD_HEIGHT,
  });

  // Cat Player Entity with Locomotion & Physics
  const catPlayerRef = useRef<CatPlayer>({
    x: WORLD_WIDTH / 2,
    y: WORLD_HEIGHT / 2,
    vx: 0,
    vy: 0,
    speed: 6.0,
    facing: 'right',
    state: 'idle',
    pounceTimer: 0,
    slashTimer: 0,
    jumpY: 0,
    jumpVy: 0,
    animTimer: 0,
    width: 64,
    height: 36,
    biteAnimationTimer: 0,
    stalkFactor: 0,
    bodyBend: 0,
    headLookAngle: 0,
    skidDustTimer: 0,
    caughtRatInMouth: null,
  });

  // World Entities Refs
  const ratsRef = useRef<RatEntity[]>([]);
  const dogsRef = useRef<DogEntity[]>([]);
  const humansRef = useRef<HumanEntity[]>([]);
  const speechBubblesRef = useRef<SpeechBubble[]>([]);
  const slashTrailsRef = useRef<SlashTrail[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const floatingTextsRef = useRef<FloatingText[]>([]);
  const currentPathRef = useRef<Point[]>([]);
  const isPointerDownRef = useRef<boolean>(false);
  const shakeRef = useRef<{ x: number; y: number; trauma: number }>({ x: 0, y: 0, trauma: 0 });

  // Ambient Environment Elements
  const steamPuffsRef = useRef<{ x: number; y: number; r: number; alpha: number; vy: number }[]>([]);
  const rainDropsRef = useRef<{ x: number; y: number; len: number; speed: number }[]>([]);
  const alleyBuildingsRef = useRef<
    {
      x: number;
      y: number;
      w: number;
      h: number;
      brickColor: string;
      windows: { rx: number; ry: number; lit: boolean }[];
      fireEscape?: boolean;
    }[]
  >([]);
  const worldPropsRef = useRef<
    {
      type: 'dumpster' | 'trash_can' | 'fish_crate' | 'fence' | 'sewer_grate' | 'puddle' | 'lantern';
      x: number;
      y: number;
      w: number;
      h: number;
      detail?: string;
    }[]
  >([]);

  const spawnTimerRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(performance.now());
  const animationFrameIdRef = useRef<number | null>(null);

  // Initialize Static World Map (buildings, alleys, props, dogs, humans)
  const initWorld = useCallback(() => {
    // Generate Buildings and Alley Walls
    const buildings = [];
    const props = [];

    // North wall buildings
    for (let x = 0; x < WORLD_WIDTH; x += 320) {
      const bWidth = 300 + Math.random() * 40;
      const bHeight = 420;
      const windows = [];
      for (let wx = 30; wx < bWidth - 40; wx += 60) {
        for (let wy = 60; wy < bHeight - 80; wy += 80) {
          windows.push({ rx: wx, ry: wy, lit: Math.random() > 0.45 });
        }
      }
      buildings.push({
        x,
        y: 0,
        w: bWidth,
        h: bHeight,
        brickColor: Math.random() > 0.5 ? '#1e222d' : '#272023',
        windows,
        fireEscape: Math.random() > 0.4,
      });
    }

    // South wall buildings
    for (let x = 0; x < WORLD_WIDTH; x += 350) {
      const bWidth = 330;
      const bHeight = 350;
      const windows = [];
      for (let wx = 35; wx < bWidth - 40; wx += 70) {
        for (let wy = 50; wy < bHeight - 60; wy += 80) {
          windows.push({ rx: wx, ry: wy, lit: Math.random() > 0.5 });
        }
      }
      buildings.push({
        x,
        y: WORLD_HEIGHT - bHeight,
        w: bWidth,
        h: bHeight,
        brickColor: Math.random() > 0.5 ? '#1c202a' : '#221c24',
        windows,
        fireEscape: Math.random() > 0.5,
      });
    }
    alleyBuildingsRef.current = buildings;

    // Place World Props (Dumpsters, Trash cans, Puddles, Fish crates, Streetlights)
    props.push(
      // Dumpsters
      { type: 'dumpster' as const, x: 400, y: 520, w: 90, h: 65, detail: 'green' },
      { type: 'dumpster' as const, x: 1200, y: 530, w: 95, h: 70, detail: 'blue' },
      { type: 'dumpster' as const, x: 2000, y: 520, w: 90, h: 65, detail: 'rusty' },
      { type: 'dumpster' as const, x: 750, y: 1300, w: 90, h: 65, detail: 'green' },
      { type: 'dumpster' as const, x: 1650, y: 1320, w: 95, h: 70, detail: 'rusty' },

      // Trash cans
      { type: 'trash_can' as const, x: 220, y: 580, w: 45, h: 55 },
      { type: 'trash_can' as const, x: 620, y: 570, w: 45, h: 55 },
      { type: 'trash_can' as const, x: 980, y: 580, w: 45, h: 55 },
      { type: 'trash_can' as const, x: 1450, y: 575, w: 45, h: 55 },
      { type: 'trash_can' as const, x: 1850, y: 585, w: 45, h: 55 },
      { type: 'trash_can' as const, x: 2350, y: 570, w: 45, h: 55 },
      { type: 'trash_can' as const, x: 450, y: 1280, w: 45, h: 55 },
      { type: 'trash_can' as const, x: 1100, y: 1290, w: 45, h: 55 },
      { type: 'trash_can' as const, x: 1950, y: 1285, w: 45, h: 55 },

      // Fish market crates
      { type: 'fish_crate' as const, x: 820, y: 880, w: 70, h: 50 },
      { type: 'fish_crate' as const, x: 1520, y: 920, w: 75, h: 55 },
      { type: 'fish_crate' as const, x: 2200, y: 850, w: 70, h: 50 },

      // Sewer grates (Steam points)
      { type: 'sewer_grate' as const, x: 500, y: 900, w: 60, h: 40 },
      { type: 'sewer_grate' as const, x: 1300, y: 950, w: 60, h: 40 },
      { type: 'sewer_grate' as const, x: 2100, y: 910, w: 60, h: 40 },

      // Water Puddles (Mirroring neon light)
      { type: 'puddle' as const, x: 680, y: 720, w: 120, h: 60 },
      { type: 'puddle' as const, x: 1050, y: 1100, w: 140, h: 70 },
      { type: 'puddle' as const, x: 1750, y: 780, w: 130, h: 65 },
      { type: 'puddle' as const, x: 2280, y: 1150, w: 150, h: 75 },

      // Street Lanterns
      { type: 'lantern' as const, x: 350, y: 480, w: 30, h: 100 },
      { type: 'lantern' as const, x: 900, y: 480, w: 30, h: 100 },
      { type: 'lantern' as const, x: 1500, y: 480, w: 30, h: 100 },
      { type: 'lantern' as const, x: 2150, y: 480, w: 30, h: 100 },
      { type: 'lantern' as const, x: 600, y: 1220, w: 30, h: 100 },
      { type: 'lantern' as const, x: 1350, y: 1220, w: 30, h: 100 },
      { type: 'lantern' as const, x: 1900, y: 1220, w: 30, h: 100 }
    );
    worldPropsRef.current = props;

    // Spawn Dogs in alley zones
    dogsRef.current = [
      {
        id: 'dog_brutus',
        x: 430,
        y: 600,
        vx: 0,
        vy: 0,
        speed: 4.8,
        facing: 'right',
        state: 'sleeping',
        animTimer: 0,
        alertTimer: 0,
        barkCooldown: 0,
        biteCooldown: 0,
        patrolStartX: 300,
        patrolEndX: 650,
        detectionRadius: 220,
        breed: 'bulldog',
        size: 42,
      },
      {
        id: 'dog_spike',
        x: 1220,
        y: 620,
        vx: 1.2,
        vy: 0,
        speed: 5.2,
        facing: 'left',
        state: 'patrolling',
        animTimer: 0,
        alertTimer: 0,
        barkCooldown: 0,
        biteCooldown: 0,
        patrolStartX: 1050,
        patrolEndX: 1450,
        detectionRadius: 260,
        breed: 'bulldog',
        size: 44,
      },
      {
        id: 'dog_rex',
        x: 2020,
        y: 610,
        vx: 1.8,
        vy: 0,
        speed: 5.8,
        facing: 'right',
        state: 'patrolling',
        animTimer: 0,
        alertTimer: 0,
        barkCooldown: 0,
        biteCooldown: 0,
        patrolStartX: 1800,
        patrolEndX: 2250,
        detectionRadius: 280,
        breed: 'doberman',
        size: 46,
      },
      {
        id: 'dog_buster',
        x: 1680,
        y: 1250,
        vx: -1.2,
        vy: 0,
        speed: 5.0,
        facing: 'left',
        state: 'patrolling',
        animTimer: 0,
        alertTimer: 0,
        barkCooldown: 0,
        biteCooldown: 0,
        patrolStartX: 1400,
        patrolEndX: 1900,
        detectionRadius: 240,
        breed: 'bulldog',
        size: 40,
      },
    ];

    // Spawn Humans (Chefs, Pedestrians, Sanitation Worker)
    humansRef.current = [
      {
        id: 'human_chef',
        x: 850,
        y: 840,
        vx: 0.8,
        vy: 0,
        speed: 2.2,
        facing: 'right',
        state: 'walking',
        role: 'alley_chef',
        hasFlashlight: false,
        flashlightAngle: 0,
        shooTimer: 0,
        animTimer: 0,
        patrolMinX: 700,
        patrolMaxX: 1050,
        dropTreatCooldown: 0,
      },
      {
        id: 'human_sweeper',
        x: 1550,
        y: 880,
        vx: -0.6,
        vy: 0,
        speed: 1.8,
        facing: 'left',
        state: 'walking',
        role: 'garbage_collector',
        hasFlashlight: false,
        flashlightAngle: 0,
        shooTimer: 0,
        animTimer: 0,
        patrolMinX: 1350,
        patrolMaxX: 1750,
        dropTreatCooldown: 0,
      },
      {
        id: 'human_guard',
        x: 2150,
        y: 920,
        vx: 0.9,
        vy: 0,
        speed: 2.5,
        facing: 'right',
        state: 'walking',
        role: 'pedestrian',
        hasFlashlight: true,
        flashlightAngle: 0,
        shooTimer: 0,
        animTimer: 0,
        patrolMinX: 1950,
        patrolMaxX: 2400,
        dropTreatCooldown: 0,
      },
    ];

    // Rain Particles
    rainDropsRef.current = Array.from({ length: 85 }, () => ({
      x: Math.random() * WORLD_WIDTH,
      y: Math.random() * WORLD_HEIGHT,
      len: 12 + Math.random() * 16,
      speed: 14 + Math.random() * 9,
    }));
  }, []);

  // Trigger Meow Speech Bubble helper
  const triggerMeowBubble = useCallback((text: string, x: number, y: number) => {
    speechBubblesRef.current.push({
      id: `meow_${Date.now()}_${Math.random()}`,
      x,
      y: y - 35,
      text,
      type: 'meow',
      life: 0,
      maxLife: 0.75,
      scale: 0.2,
      color: '#fef08a',
      bgColor: '#7f1d1d',
    });
  }, []);

  // Trigger Speech Bubble helper for dogs / humans
  const triggerSpeechBubble = useCallback(
    (text: string, x: number, y: number, type: 'bark' | 'shoo' | 'squeak') => {
      speechBubblesRef.current.push({
        id: `bubble_${Date.now()}_${Math.random()}`,
        x,
        y: y - 40,
        text,
        type,
        life: 0,
        maxLife: 0.8,
        scale: 0.2,
        color: type === 'bark' ? '#fed7aa' : type === 'shoo' ? '#e2e8f0' : '#fecdd3',
        bgColor: type === 'bark' ? '#431407' : type === 'shoo' ? '#0f172a' : '#881337',
      });
    },
    []
  );

  // Pounce Action Trigger (External ref connection)
  const executePounce = useCallback(() => {
    const cat = catPlayerRef.current;
    if (cat.state === 'pouncing' || cat.pounceTimer > 0) return;

    sound.playPounceLeap(isRageActive);

    cat.state = 'pouncing';
    cat.pounceTimer = isRageActive ? 0.35 : 0.45;
    cat.jumpVy = -8.5;

    const pounceSpeed = isRageActive ? 18.0 : 14.0;
    const dirX = cat.facing === 'right' ? 1 : -1;
    cat.vx = dirX * pounceSpeed;

    // Dust explosion
    for (let i = 0; i < 14; i++) {
      particlesRef.current.push({
        id: `pounce_dust_${Date.now()}_${i}`,
        x: cat.x - dirX * 15,
        y: cat.y + 10,
        vx: -dirX * (2 + Math.random() * 4) + (Math.random() - 0.5) * 3,
        vy: (Math.random() - 0.5) * 2 - 1,
        size: 4 + Math.random() * 5,
        color: '#94a3b8',
        alpha: 0.8,
        life: 0,
        maxLife: 0.35,
        type: 'smoke',
      });
    }

    // Spawn slash trail during pounce
    slashTrailsRef.current.push({
      points: [
        { x: cat.x, y: cat.y, time: performance.now() },
        { x: cat.x + dirX * 60, y: cat.y, time: performance.now() },
      ],
      color: isRageActive ? '#ef4444' : clawTrail.color,
      glowColor: isRageActive ? '#f97316' : clawTrail.glowColor,
      width: isRageActive ? 30 : 20,
      createdAt: performance.now(),
      isRage: isRageActive,
    });
  }, [isRageActive, clawTrail]);

  useEffect(() => {
    if (triggerPounceRef) {
      triggerPounceRef.current = executePounce;
    }
  }, [triggerPounceRef, executePounce]);

  // Spawn Rats across the open world
  const spawnRat = useCallback(() => {
    if (ratsRef.current.length >= 16) return;

    const cat = catPlayerRef.current;
    const types: RatEntity['type'][] = ['common', 'common', 'speedy', 'speedy', 'shadow'];

    if (Math.random() < 0.18) types.push('chonky_boss');
    if (Math.random() < 0.08) types.push('golden');
    if (Math.random() < 0.12) types.push('decoy_can');
    if (Math.random() < 0.08) types.push('stink_bomb');

    const ratType = types[Math.floor(Math.random() * types.length)];
    const isItem = ratType === 'decoy_can' || ratType === 'stink_bomb';

    // Spawn in visible or nearby perimeter around cat
    const angle = Math.random() * Math.PI * 2;
    const dist = 350 + Math.random() * 450;
    let spawnX = Math.max(100, Math.min(WORLD_WIDTH - 100, cat.x + Math.cos(angle) * dist));
    let spawnY = Math.max(480, Math.min(WORLD_HEIGHT - 380, cat.y + Math.sin(angle) * dist));

    const facing: 'left' | 'right' = Math.random() > 0.5 ? 'right' : 'left';
    let baseSpeed = 2.5 + Math.random() * 2.5;
    let hp = 1;
    let points = 100;
    let size = 26;

    if (ratType === 'speedy') {
      baseSpeed = 5.8 + Math.random() * 2.2;
      points = 250;
      size = 24;
    } else if (ratType === 'chonky_boss') {
      baseSpeed = 1.6;
      hp = 3;
      points = 750;
      size = 46;
    } else if (ratType === 'golden') {
      baseSpeed = 6.2;
      points = 1200;
      size = 28;
    }

    const powerupReward =
      Math.random() < 0.18
        ? (['catnip', 'fury_boost', 'fish_treat', 'sonic_meow'][Math.floor(Math.random() * 4)] as any)
        : undefined;

    ratsRef.current.push({
      id: `rat_${Date.now()}_${Math.random()}`,
      type: ratType,
      x: spawnX,
      y: spawnY,
      vx: (facing === 'right' ? 1 : -1) * baseSpeed,
      vy: (Math.random() - 0.5) * 1.2,
      targetX: spawnX + (facing === 'right' ? 600 : -600),
      targetY: spawnY + (Math.random() - 0.5) * 200,
      size,
      hp,
      maxHp: hp,
      points,
      speed: baseSpeed,
      facing,
      state: 'running',
      animFrame: 0,
      animTimer: 0,
      isItem,
      powerupReward,
      opacity: 1,
      scale: 1,
      rotation: 0,
      spawnPoint: 'dumpster',
      isPanicking: false,
      panicTimer: 0,
    });
  }, []);

  // Add Cat Meow Phrases list
  const MEOW_PHRASES = ['MEOW!', 'MROOOW!', 'HISSS!', 'GOTCHA!', 'CHOMP!', 'PURRR!'];

  // Process Catch / Slash Collision
  const processHitAt = useCallback(
    (worldX: number, worldY: number, swipeSpeed: number, isPounceHit: boolean = false) => {
      const isCrit = swipeSpeed > 18 || isRageActive;
      const hitRadius = isRageActive ? 68 : 44;

      ratsRef.current.forEach((rat) => {
        if (rat.state === 'hit' || rat.state === 'escaped') return;

        const dx = rat.x - worldX;
        const dy = rat.y - worldY;
        const dist = Math.hypot(dx, dy);

        if (dist < hitRadius + rat.size / 2) {
          if (rat.isItem) {
            // Hazard hit
            rat.state = 'hit';
            sound.playHazardHit();
            onHitHazard(rat.type);

            floatingTextsRef.current.push({
              id: `hazard_txt_${Date.now()}`,
              x: rat.x,
              y: rat.y - 20,
              text: rat.type === 'decoy_can' ? 'TRASH CLANG!' : 'STINK BOMB!',
              color: '#ef4444',
              fontSize: 16,
              alpha: 1,
              life: 0,
              maxLife: 0.8,
            });
            return;
          }

          // Damage / Catch rat
          rat.hp -= isCrit ? 2 : 1;
          rat.state = rat.hp <= 0 ? 'hit' : 'running';

          if (rat.hp <= 0) {
            // Trigger Cat Meow & Audio FX!
            sound.playRatCatch(rat.type);

            // Pop triumphant cat meow speech bubble!
            const cat = catPlayerRef.current;
            const randomMeow = MEOW_PHRASES[Math.floor(Math.random() * MEOW_PHRASES.length)];
            triggerMeowBubble(randomMeow, cat.x, cat.y);

            // Rat clamp in cat's jaws
            cat.caughtRatInMouth = {
              type: rat.type,
              size: rat.size,
              color: rat.type === 'golden' ? '#eab308' : rat.type === 'chonky_boss' ? '#78716c' : '#94a3b8',
              timer: 0.65,
            };
            cat.biteAnimationTimer = 0.5;

            // Blood/Fur Sparks
            for (let i = 0; i < 14; i++) {
              particlesRef.current.push({
                id: `blood_p_${Date.now()}_${i}`,
                x: rat.x,
                y: rat.y,
                vx: (Math.random() - 0.5) * 8,
                vy: (Math.random() - 0.5) * 8 - 2,
                size: 3 + Math.random() * 4,
                color: rat.type === 'golden' ? '#fde047' : isRageActive ? '#ef4444' : '#fb7185',
                alpha: 1,
                life: 0,
                maxLife: 0.45,
                type: 'blood_spark',
              });
            }

            // Floating score text
            const finalScore = isCrit ? Math.round(rat.points * 1.5) : rat.points;
            floatingTextsRef.current.push({
              id: `score_txt_${Date.now()}`,
              x: rat.x,
              y: rat.y - 25,
              text: `+${finalScore}${isCrit ? ' CRIT!' : ''}`,
              color: isCrit ? '#f59e0b' : '#38bdf8',
              fontSize: isCrit ? 20 : 16,
              alpha: 1,
              life: 0,
              maxLife: 0.85,
              isCrit,
            });

            if (rat.powerupReward) {
              onCatchPowerup(rat.powerupReward);
              sound.playPowerup();
            }

            onCatchRat(rat, comboCount + 1, isCrit);
          } else {
            // Boss hurt squeak
            sound.playRatCatch('speedy');
            floatingTextsRef.current.push({
              id: `boss_hit_${Date.now()}`,
              x: rat.x,
              y: rat.y - 25,
              text: `HP: ${rat.hp}/${rat.maxHp}`,
              color: '#f97316',
              fontSize: 16,
              alpha: 1,
              life: 0,
              maxLife: 0.6,
            });
          }
        }
      });

      // Check Dog collisions
      dogsRef.current.forEach((dog) => {
        const dx = dog.x - worldX;
        const dy = dog.y - worldY;
        const dist = Math.hypot(dx, dy);

        if (dist < 55) {
          if (isRageActive || isPounceHit) {
            // Cat swats dog away in rage / stealth pounce!
            dog.state = 'alert';
            dog.vx = (dog.x > worldX ? 1 : -1) * 8;
            dog.alertTimer = 1.2;
            sound.playDogBark();
            triggerSpeechBubble('YELP!', dog.x, dog.y, 'bark');

            floatingTextsRef.current.push({
              id: `dog_swat_${Date.now()}`,
              x: dog.x,
              y: dog.y - 30,
              text: '+150 DOG SCARE!',
              color: '#fbbf24',
              fontSize: 16,
              alpha: 1,
              life: 0,
              maxLife: 0.8,
            });
          }
        }
      });
    },
    [isRageActive, comboCount, onCatchRat, onHitHazard, onCatchPowerup, triggerMeowBubble, triggerSpeechBubble]
  );

  // Pointer / Touch / Swipe Handlers (Screen space -> World space conversion)
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isPlaying || isPaused) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const screenX = e.clientX - rect.left;
    const screenY = e.clientY - rect.top;
    const worldX = screenX + cameraRef.current.x;
    const worldY = screenY + cameraRef.current.y;

    isPointerDownRef.current = true;
    currentPathRef.current = [{ x: worldX, y: worldY, time: performance.now() }];
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isPointerDownRef.current || !isPlaying || isPaused) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const screenX = e.clientX - rect.left;
    const screenY = e.clientY - rect.top;
    const worldX = screenX + cameraRef.current.x;
    const worldY = screenY + cameraRef.current.y;
    const now = performance.now();

    const path = currentPathRef.current;
    const lastPoint = path[path.length - 1];

    if (lastPoint) {
      const dx = worldX - lastPoint.x;
      const dy = worldY - lastPoint.y;
      const dt = Math.max(1, now - lastPoint.time);
      const speed = Math.hypot(dx, dy) / dt;

      if (Math.hypot(dx, dy) > 8) {
        path.push({ x: worldX, y: worldY, time: now });
        processHitAt(worldX, worldY, speed);
        onSwipeRegistered();

        // Audio swipe
        if (Math.random() > 0.65) {
          sound.playSlash(Math.min(2.0, speed * 0.8), isRageActive);
        }
      }
    } else {
      path.push({ x: worldX, y: worldY, time: now });
    }
  };

  const handlePointerUp = () => {
    if (!isPointerDownRef.current) return;
    isPointerDownRef.current = false;

    if (currentPathRef.current.length > 1) {
      slashTrailsRef.current.push({
        points: [...currentPathRef.current],
        color: isRageActive ? '#ef4444' : clawTrail.color,
        glowColor: isRageActive ? '#f97316' : clawTrail.glowColor,
        width: isRageActive ? 28 : 18,
        createdAt: performance.now(),
        isRage: isRageActive,
      });
    }
    currentPathRef.current = [];
  };

  // Main Simulation Loop
  useEffect(() => {
    initWorld();

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const handleResize = () => {
      const container = containerRef.current;
      if (!container || !canvas) return;
      const width = container.clientWidth;
      const height = container.clientHeight;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      cameraRef.current.viewportWidth = width;
      cameraRef.current.viewportHeight = height;
    };

    handleResize();
    window.addEventListener('resize', handleResize);

    // Game loop tick
    const loop = (currentTime: number) => {
      const dt = Math.min(0.05, (currentTime - lastTimeRef.current) / 1000);
      lastTimeRef.current = currentTime;

      const width = cameraRef.current.viewportWidth;
      const height = cameraRef.current.viewportHeight;

      if (!isPaused && isPlaying) {
        // --- 1. Cat Player Movement & Physics ---
        const cat = catPlayerRef.current;
        const jx = joystickVector.x;
        const jy = joystickVector.y;
        const isMoving = Math.hypot(jx, jy) > 0.12;

        if (isMoving) {
          cat.vx = jx * cat.speed * (isRageActive ? 1.4 : 1.0);
          cat.vy = jy * cat.speed * (isRageActive ? 1.4 : 1.0);
          cat.facing = jx > 0 ? 'right' : jx < 0 ? 'left' : cat.facing;
          cat.state = 'running';
          sound.playPawPatter();
        } else if (cat.state !== 'pouncing') {
          cat.vx *= 0.75;
          cat.vy *= 0.75;
          cat.state = 'idle';
        }

        // Pounce mechanics
        if (cat.pounceTimer > 0) {
          cat.pounceTimer -= dt;
          cat.jumpY += cat.jumpVy;
          cat.jumpVy += 0.55;
          if (cat.jumpY >= 0) {
            cat.jumpY = 0;
            cat.jumpVy = 0;
          }
          processHitAt(cat.x, cat.y, 25, true);
        }

        cat.x = Math.max(80, Math.min(WORLD_WIDTH - 80, cat.x + cat.vx));
        cat.y = Math.max(480, Math.min(WORLD_HEIGHT - 360, cat.y + cat.vy));

        // Caught rat mouth timer
        if (cat.caughtRatInMouth) {
          cat.caughtRatInMouth.timer -= dt;
          if (cat.caughtRatInMouth.timer <= 0) {
            cat.caughtRatInMouth = null;
          }
        }

        // --- 2. Smooth Camera Follow ---
        const camera = cameraRef.current;
        const targetCamX = cat.x - width / 2 + (cat.facing === 'right' ? 60 : -60);
        const targetCamY = cat.y - height / 2;

        camera.x += (targetCamX - camera.x) * 0.08;
        camera.y += (targetCamY - camera.y) * 0.08;
        camera.x = Math.max(0, Math.min(WORLD_WIDTH - width, camera.x));
        camera.y = Math.max(0, Math.min(WORLD_HEIGHT - height, camera.y));

        // --- 3. Dog AI & Patrol/Chase Behavior ---
        dogsRef.current.forEach((dog) => {
          dog.animTimer += dt * 8;
          if (dog.barkCooldown > 0) dog.barkCooldown -= dt;
          if (dog.biteCooldown > 0) dog.biteCooldown -= dt;

          const distToCat = Math.hypot(cat.x - dog.x, cat.y - dog.y);

          if (dog.state === 'sleeping') {
            // Wake up if cat is very close or running in front
            if (distToCat < dog.detectionRadius * 0.6 || (isMoving && distToCat < dog.detectionRadius)) {
              dog.state = 'alert';
              dog.alertTimer = 1.0;
              sound.playDogBark();
              triggerSpeechBubble('WOOF!', dog.x, dog.y, 'bark');
            }
          } else if (dog.state === 'alert') {
            dog.alertTimer -= dt;
            dog.facing = cat.x > dog.x ? 'right' : 'left';
            if (dog.alertTimer <= 0) {
              dog.state = 'chasing';
            }
          } else if (dog.state === 'chasing') {
            const angle = Math.atan2(cat.y - dog.y, cat.x - dog.x);
            dog.vx = Math.cos(angle) * dog.speed;
            dog.vy = Math.sin(angle) * (dog.speed * 0.6);
            dog.facing = dog.vx > 0 ? 'right' : 'left';

            dog.x += dog.vx;
            dog.y += dog.vy;

            // Periodic barking during chase
            if (dog.barkCooldown <= 0 && distToCat < 280) {
              sound.playDogBark();
              dog.barkCooldown = 2.2 + Math.random() * 1.5;
              triggerSpeechBubble('BARK!', dog.x, dog.y, 'bark');
            }

            // Dog Bite Attack on Cat
            if (distToCat < 38 && dog.biteCooldown <= 0 && !isRageActive) {
              dog.biteCooldown = 2.5;
              sound.playHazardHit();
              onHitHazard('dog_bite');
              triggerSpeechBubble('CHOMP!', dog.x, dog.y, 'bark');

              // Knockback cat
              const pushAngle = Math.atan2(cat.y - dog.y, cat.x - dog.x);
              cat.vx = Math.cos(pushAngle) * 16;
              cat.vy = Math.sin(pushAngle) * 16;

              floatingTextsRef.current.push({
                id: `dog_bite_txt_${Date.now()}`,
                x: cat.x,
                y: cat.y - 25,
                text: 'DOG BITE! -1 LIFE',
                color: '#ef4444',
                fontSize: 18,
                alpha: 1,
                life: 0,
                maxLife: 0.9,
              });
            }

            // Lose interest if cat runs far away
            if (distToCat > dog.detectionRadius * 1.8) {
              dog.state = 'patrolling';
            }
          } else if (dog.state === 'patrolling') {
            if (dog.x <= dog.patrolStartX) {
              dog.vx = Math.abs(dog.vx || 1.4);
              dog.facing = 'right';
            } else if (dog.x >= dog.patrolEndX) {
              dog.vx = -Math.abs(dog.vx || 1.4);
              dog.facing = 'left';
            }
            dog.x += dog.vx;

            if (distToCat < dog.detectionRadius) {
              dog.state = 'alert';
              dog.alertTimer = 0.6;
              sound.playDogBark();
              triggerSpeechBubble('RUFF!', dog.x, dog.y, 'bark');
            }
          }
        });

        // --- 4. Human Pedestrians AI ---
        humansRef.current.forEach((human) => {
          human.animTimer += dt * 6;
          if (human.shooTimer > 0) human.shooTimer -= dt;
          if (human.dropTreatCooldown > 0) human.dropTreatCooldown -= dt;

          human.x += human.vx;
          if (human.x <= human.patrolMinX) {
            human.vx = Math.abs(human.vx);
            human.facing = 'right';
          } else if (human.x >= human.patrolMaxX) {
            human.vx = -Math.abs(human.vx);
            human.facing = 'left';
          }

          // Check proximity to cat
          const distToCat = Math.hypot(cat.x - human.x, cat.y - human.y);
          if (distToCat < 90 && human.shooTimer <= 0) {
            human.shooTimer = 3.5;
            sound.playHumanShoo();
            triggerSpeechBubble('SHOO CAT!', human.x, human.y, 'shoo');

            // Drop fish treat powerup when startled!
            if (human.role === 'alley_chef' && human.dropTreatCooldown <= 0) {
              human.dropTreatCooldown = 15;
              onCatchPowerup('fish_treat');
              sound.playPowerup();
            }
          }
        });

        // --- 5. Spawn & Update Rats ---
        spawnTimerRef.current += dt;
        if (spawnTimerRef.current > 1.2) {
          spawnTimerRef.current = 0;
          spawnRat();
        }

        ratsRef.current.forEach((rat) => {
          rat.animTimer += dt * 10;
          rat.x += rat.vx;
          rat.y += rat.vy;

          // Rat panic if cat approaches
          const distToCat = Math.hypot(cat.x - rat.x, cat.y - rat.y);
          if (distToCat < 140 && !rat.isPanicking) {
            rat.isPanicking = true;
            rat.vx *= 1.6;
            triggerSpeechBubble('EEK!', rat.x, rat.y, 'squeak');
          }
        });

        // Remove escaped or dead rats
        ratsRef.current = ratsRef.current.filter(
          (r) => r.state !== 'hit' && r.x > -150 && r.x < WORLD_WIDTH + 150 && r.y > 400 && r.y < WORLD_HEIGHT
        );

        // --- 6. Particles & Floating Texts & Speech Bubbles ---
        particlesRef.current.forEach((p) => {
          p.x += p.vx;
          p.y += p.vy;
          p.life += dt;
          p.alpha = Math.max(0, 1 - p.life / p.maxLife);
        });
        particlesRef.current = particlesRef.current.filter((p) => p.life < p.maxLife);

        floatingTextsRef.current.forEach((ft) => {
          ft.y -= 30 * dt;
          ft.life += dt;
          ft.alpha = Math.max(0, 1 - ft.life / ft.maxLife);
        });
        floatingTextsRef.current = floatingTextsRef.current.filter((ft) => ft.life < ft.maxLife);

        speechBubblesRef.current.forEach((sb) => {
          sb.y -= 14 * dt;
          sb.life += dt;
          sb.scale = Math.min(1.0, sb.life * 5);
        });
        speechBubblesRef.current = speechBubblesRef.current.filter((sb) => sb.life < sb.maxLife);

        // Slash Trails decay
        slashTrailsRef.current = slashTrailsRef.current.filter((t) => currentTime - t.createdAt < 220);
      }

      // --- RENDERING ---
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      ctx.save();
      ctx.scale(dpr, dpr);

      // Clear Screen
      ctx.fillStyle = '#090d16';
      ctx.fillRect(0, 0, width, height);

      // Camera Offset Transform
      const cam = cameraRef.current;
      ctx.save();
      ctx.translate(-Math.round(cam.x), -Math.round(cam.y));

      // 1. Render Distant Skyline & Buildings
      alleyBuildingsRef.current.forEach((b) => {
        // Building facade
        ctx.fillStyle = b.brickColor;
        ctx.fillRect(b.x, b.y, b.w, b.h);

        // Brick texture lines
        ctx.strokeStyle = '#121620';
        ctx.lineWidth = 1;
        for (let by = b.y + 15; by < b.y + b.h; by += 20) {
          ctx.beginPath();
          ctx.moveTo(b.x, by);
          ctx.lineTo(b.x + b.w, by);
          ctx.stroke();
        }

        // Windows
        b.windows.forEach((w) => {
          ctx.fillStyle = w.lit ? '#fbbf24' : '#1e293b';
          ctx.fillRect(b.x + w.rx, b.y + w.ry, 24, 34);

          if (w.lit) {
            // Warm window glow
            ctx.fillStyle = 'rgba(251, 191, 36, 0.15)';
            ctx.fillRect(b.x + w.rx - 6, b.y + w.ry - 6, 36, 46);
          }
        });

        // Fire Escape Ladder / Platform
        if (b.fireEscape) {
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 3;
          ctx.strokeRect(b.x + 10, b.y + 120, 70, 15);
          ctx.strokeRect(b.x + 10, b.y + 220, 70, 15);
          ctx.beginPath();
          ctx.moveTo(b.x + 70, b.y + 135);
          ctx.lineTo(b.x + 20, b.y + 220);
          ctx.stroke();
        }
      });

      // 2. Render Street Pavement Ground
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 480, WORLD_WIDTH, WORLD_HEIGHT - 480);

      // Cobblestone pavement grid
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1;
      for (let x = 0; x < WORLD_WIDTH; x += 60) {
        ctx.beginPath();
        ctx.moveTo(x, 480);
        ctx.lineTo(x, WORLD_HEIGHT);
        ctx.stroke();
      }
      for (let y = 480; y < WORLD_HEIGHT; y += 40) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(WORLD_WIDTH, y);
        ctx.stroke();
      }

      // 3. Render World Props (Puddles, Dumpsters, Cans, Lights)
      worldPropsRef.current.forEach((prop) => {
        if (prop.type === 'puddle') {
          // Reflective neon puddle
          const grad = ctx.createRadialGradient(
            prop.x + prop.w / 2,
            prop.y + prop.h / 2,
            5,
            prop.x + prop.w / 2,
            prop.y + prop.h / 2,
            prop.w / 2
          );
          grad.addColorStop(0, 'rgba(56, 189, 248, 0.25)');
          grad.addColorStop(0.6, 'rgba(234, 179, 8, 0.15)');
          grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.ellipse(prop.x + prop.w / 2, prop.y + prop.h / 2, prop.w / 2, prop.h / 2, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (prop.type === 'dumpster') {
          ctx.fillStyle = prop.detail === 'green' ? '#14532d' : prop.detail === 'blue' ? '#1e3a8a' : '#78350f';
          ctx.fillRect(prop.x, prop.y, prop.w, prop.h);
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(prop.x + 5, prop.y - 8, prop.w - 10, 8); // lid
        } else if (prop.type === 'trash_can') {
          ctx.fillStyle = '#475569';
          ctx.fillRect(prop.x, prop.y, prop.w, prop.h);
          ctx.fillStyle = '#334155';
          ctx.fillRect(prop.x - 3, prop.y - 6, prop.w + 6, 6);
        } else if (prop.type === 'lantern') {
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(prop.x + 12, prop.y, 6, prop.h);
          // Lamp head
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(prop.x + 15, prop.y + 10, 12, 0, Math.PI * 2);
          ctx.fill();

          // Warm street light cone
          const lightGrad = ctx.createRadialGradient(
            prop.x + 15,
            prop.y + 10,
            10,
            prop.x + 15,
            prop.y + 80,
            120
          );
          lightGrad.addColorStop(0, 'rgba(254, 240, 138, 0.22)');
          lightGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
          ctx.fillStyle = lightGrad;
          ctx.beginPath();
          ctx.arc(prop.x + 15, prop.y + 80, 120, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      // 4. Render Dogs
      dogsRef.current.forEach((dog) => {
        ctx.save();
        ctx.translate(dog.x, dog.y);
        if (dog.facing === 'left') ctx.scale(-1, 1);

        // Dog Shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
        ctx.beginPath();
        ctx.ellipse(0, 12, 22, 8, 0, 0, Math.PI * 2);
        ctx.fill();

        // Dog Body
        ctx.fillStyle = dog.breed === 'doberman' ? '#18181b' : '#78350f';
        ctx.fillRect(-18, -12, 36, 22);

        // Spiked collar
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(10, -14, 6, 18);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(11, -12, 3, 3);
        ctx.fillRect(11, -4, 3, 3);

        // Head
        ctx.fillStyle = dog.breed === 'doberman' ? '#27272a' : '#92400e';
        ctx.fillRect(14, -20, 20, 18);

        // Snout & Jowls
        ctx.fillStyle = dog.breed === 'doberman' ? '#b45309' : '#b45309';
        ctx.fillRect(26, -14, 12, 12);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(34, -14, 4, 5); // Nose

        // Ears
        ctx.fillStyle = '#451a03';
        ctx.beginPath();
        ctx.moveTo(16, -20);
        ctx.lineTo(22, -28);
        ctx.lineTo(26, -20);
        ctx.fill();

        // Eyes (Red glowing if alert/chasing)
        ctx.fillStyle = dog.state === 'chasing' ? '#ef4444' : dog.state === 'sleeping' ? '#451a03' : '#fef08a';
        ctx.fillRect(20, -16, 4, dog.state === 'sleeping' ? 1 : 4);

        // Sleeping 'Zzz'
        if (dog.state === 'sleeping') {
          ctx.fillStyle = '#38bdf8';
          ctx.font = 'bold 12px sans-serif';
          ctx.fillText('Zzz', -5, -28);
        }

        ctx.restore();
      });

      // 5. Render Humans
      humansRef.current.forEach((human) => {
        ctx.save();
        ctx.translate(human.x, human.y);
        if (human.facing === 'left') ctx.scale(-1, 1);

        // Shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
        ctx.beginPath();
        ctx.ellipse(0, 16, 18, 6, 0, 0, Math.PI * 2);
        ctx.fill();

        // Legs
        const legOffset = Math.sin(human.animTimer) * 5;
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(-6, 2, 5, 14 + legOffset);
        ctx.fillRect(2, 2, 5, 14 - legOffset);

        // Torso / Apron / Jacket
        ctx.fillStyle =
          human.role === 'alley_chef' ? '#f8fafc' : human.role === 'garbage_collector' ? '#ea580c' : '#334155';
        ctx.fillRect(-10, -22, 20, 25);

        // Head
        ctx.fillStyle = '#fed7aa';
        ctx.beginPath();
        ctx.arc(0, -32, 9, 0, Math.PI * 2);
        ctx.fill();

        // Hat / Cap
        ctx.fillStyle = human.role === 'alley_chef' ? '#ffffff' : '#0f172a';
        ctx.fillRect(-9, -42, 18, 8);

        // Flashlight beam
        if (human.hasFlashlight) {
          const flashGrad = ctx.createRadialGradient(25, -15, 5, 120, -15, 140);
          flashGrad.addColorStop(0, 'rgba(254, 240, 138, 0.4)');
          flashGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
          ctx.fillStyle = flashGrad;
          ctx.beginPath();
          ctx.moveTo(10, -18);
          ctx.lineTo(160, -70);
          ctx.lineTo(160, 40);
          ctx.closePath();
          ctx.fill();
        }

        ctx.restore();
      });

      // 6. Render Rats
      ratsRef.current.forEach((rat) => {
        ctx.save();
        ctx.translate(rat.x, rat.y);
        if (rat.facing === 'left') ctx.scale(-1, 1);

        // Shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.beginPath();
        ctx.ellipse(0, 8, rat.size * 0.7, 5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Rat Body
        ctx.fillStyle =
          rat.type === 'golden'
            ? '#eab308'
            : rat.type === 'speedy'
            ? '#b45309'
            : rat.type === 'chonky_boss'
            ? '#57534e'
            : '#64748b';
        ctx.beginPath();
        ctx.ellipse(0, 0, rat.size * 0.6, rat.size * 0.4, 0, 0, Math.PI * 2);
        ctx.fill();

        // Head & Snout
        ctx.fillStyle = rat.type === 'golden' ? '#fde047' : '#78716c';
        ctx.beginPath();
        ctx.moveTo(rat.size * 0.4, -rat.size * 0.2);
        ctx.lineTo(rat.size * 0.9, 0);
        ctx.lineTo(rat.size * 0.4, rat.size * 0.2);
        ctx.fill();

        // Ears
        ctx.fillStyle = '#fda4af';
        ctx.beginPath();
        ctx.arc(rat.size * 0.3, -rat.size * 0.35, rat.size * 0.18, 0, Math.PI * 2);
        ctx.fill();

        // Glowing red / gold Eye
        ctx.fillStyle = rat.type === 'golden' ? '#ffffff' : '#ef4444';
        ctx.fillRect(rat.size * 0.55, -rat.size * 0.15, 3, 3);

        // Tail
        ctx.strokeStyle = '#fda4af';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-rat.size * 0.55, 0);
        ctx.quadraticCurveTo(-rat.size * 0.85, Math.sin(rat.animTimer) * 8, -rat.size * 1.2, 0);
        ctx.stroke();

        ctx.restore();
      });

      // 7. Render Cat Player (Kinematic Articulation & Jaws)
      const cat = catPlayerRef.current;
      ctx.save();
      ctx.translate(cat.x, cat.y + cat.jumpY);
      if (cat.facing === 'left') ctx.scale(-1, 1);

      // Shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.beginPath();
      ctx.ellipse(0, 14 - cat.jumpY * 0.2, 28, 9, 0, 0, Math.PI * 2);
      ctx.fill();

      // Cat Body
      ctx.fillStyle = isRageActive ? '#dc2626' : catSkin.primaryColor;
      ctx.beginPath();
      ctx.roundRect(-22, -12, 44, 24, 10);
      ctx.fill();

      // Fur Stripes / Accents
      ctx.fillStyle = isRageActive ? '#7f1d1d' : catSkin.accentColor;
      ctx.fillRect(-8, -12, 4, 18);
      ctx.fillRect(4, -12, 4, 18);

      // Head
      ctx.fillStyle = isRageActive ? '#ef4444' : catSkin.primaryColor;
      ctx.beginPath();
      ctx.arc(22, -6, 14, 0, Math.PI * 2);
      ctx.fill();

      // Ears
      ctx.fillStyle = isRageActive ? '#991b1b' : catSkin.accentColor;
      ctx.beginPath();
      ctx.moveTo(14, -16);
      ctx.lineTo(20, -28);
      ctx.lineTo(26, -16);
      ctx.fill();

      // Glowing Eyes
      ctx.fillStyle = isRageActive ? '#fef08a' : catSkin.eyeColor;
      ctx.fillRect(24, -9, 3, 5);

      // Animated Tail
      ctx.strokeStyle = isRageActive ? '#dc2626' : catSkin.primaryColor;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-20, 0);
      ctx.quadraticCurveTo(-34, -12 + Math.sin(currentTime * 0.008) * 8, -38, -18);
      ctx.stroke();

      // Caught Rat in Mouth
      if (cat.caughtRatInMouth) {
        ctx.fillStyle = cat.caughtRatInMouth.color;
        ctx.beginPath();
        ctx.ellipse(32, 2, 10, 6, 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fda4af';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(38, 4);
        ctx.lineTo(48, 8);
        ctx.stroke();
      }

      ctx.restore();

      // 8. Render Particles
      particlesRef.current.forEach((p) => {
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // 9. Render Slash Trails
      slashTrailsRef.current.forEach((trail) => {
        if (trail.points.length < 2) return;
        ctx.save();
        ctx.strokeStyle = trail.color;
        ctx.lineWidth = trail.width;
        ctx.lineCap = 'round';
        ctx.shadowColor = trail.glowColor;
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.moveTo(trail.points[0].x, trail.points[0].y);
        for (let i = 1; i < trail.points.length; i++) {
          ctx.lineTo(trail.points[i].x, trail.points[i].y);
        }
        ctx.stroke();
        ctx.restore();
      });

      // Active pointer current swipe
      if (currentPathRef.current.length > 1) {
        ctx.save();
        ctx.strokeStyle = isRageActive ? '#ef4444' : clawTrail.color;
        ctx.lineWidth = isRageActive ? 24 : 14;
        ctx.lineCap = 'round';
        ctx.shadowColor = isRageActive ? '#f97316' : clawTrail.glowColor;
        ctx.shadowBlur = 12;
        ctx.beginPath();
        const p0 = currentPathRef.current[0];
        ctx.moveTo(p0.x, p0.y);
        for (let i = 1; i < currentPathRef.current.length; i++) {
          ctx.lineTo(currentPathRef.current[i].x, currentPathRef.current[i].y);
        }
        ctx.stroke();
        ctx.restore();
      }

      // 10. Render Speech Bubbles (Meows, Barks, Shoos)
      speechBubblesRef.current.forEach((sb) => {
        ctx.save();
        ctx.translate(sb.x, sb.y);
        ctx.scale(sb.scale, sb.scale);

        // Bubble Pill
        ctx.font = '900 13px sans-serif';
        const textWidth = ctx.measureText(sb.text).width;
        const bubbleW = textWidth + 18;
        const bubbleH = 24;

        ctx.fillStyle = sb.bgColor;
        ctx.strokeStyle = sb.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(-bubbleW / 2, -bubbleH / 2, bubbleW, bubbleH, 8);
        ctx.fill();
        ctx.stroke();

        // Speech bubble tip
        ctx.beginPath();
        ctx.moveTo(-4, bubbleH / 2);
        ctx.lineTo(0, bubbleH / 2 + 6);
        ctx.lineTo(4, bubbleH / 2);
        ctx.fill();

        // Text
        ctx.fillStyle = sb.color;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(sb.text, 0, 0);

        ctx.restore();
      });

      // 11. Render Floating Texts
      floatingTextsRef.current.forEach((ft) => {
        ctx.save();
        ctx.globalAlpha = ft.alpha;
        ctx.fillStyle = ft.color;
        ctx.font = `900 ${ft.fontSize}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
      });

      ctx.restore(); // Restore Camera

      // --- SCREEN-SPACE UI: Mini Radar Map (Top Right) ---
      const radarW = 120;
      const radarH = 80;
      const radarX = width - radarW - 14;
      const radarY = 14;

      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
      ctx.strokeStyle = 'rgba(71, 85, 105, 0.6)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(radarX, radarY, radarW, radarH, 10);
      ctx.fill();
      ctx.stroke();

      // Radar Scale
      const scaleX = radarW / WORLD_WIDTH;
      const scaleY = radarH / WORLD_HEIGHT;

      // Dogs on radar (orange)
      dogsRef.current.forEach((d) => {
        ctx.fillStyle = '#f97316';
        ctx.fillRect(radarX + d.x * scaleX - 2, radarY + d.y * scaleY - 2, 4, 4);
      });

      // Humans on radar (cyan)
      humansRef.current.forEach((h) => {
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(radarX + h.x * scaleX - 2, radarY + h.y * scaleY - 2, 4, 4);
      });

      // Rats on radar (red)
      ratsRef.current.forEach((r) => {
        ctx.fillStyle = r.type === 'golden' ? '#eab308' : '#ef4444';
        ctx.beginPath();
        ctx.arc(radarX + r.x * scaleX, radarY + r.y * scaleY, 2, 0, Math.PI * 2);
        ctx.fill();
      });

      // Cat on radar (amber bright dot)
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(radarX + cat.x * scaleX, radarY + cat.y * scaleY, 3.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      ctx.restore(); // Restore Canvas scale

      animationFrameIdRef.current = requestAnimationFrame(loop);
    };

    animationFrameIdRef.current = requestAnimationFrame(loop);

    return () => {
      if (animationFrameIdRef.current) {
        cancelAnimationFrame(animationFrameIdRef.current);
      }
      window.removeEventListener('resize', handleResize);
    };
  }, [isPlaying, isPaused, isRageActive, catSkin, clawTrail, joystickVector, initWorld, processHitAt, spawnRat]);

  return (
    <div ref={containerRef} className="relative w-full h-full overflow-hidden bg-slate-950">
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className="block w-full h-full cursor-crosshair touch-none select-none"
      />
    </div>
  );
};
