/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { Maximize2, Minimize2, ChevronLeft, ChevronRight, MousePointer, Sparkles, Shield, AlertTriangle, Eye, HelpCircle } from 'lucide-react';
import { useLanguage } from '../utils/LanguageContext';

// Modular UI Overlay Components
import { SporeMinesIndicator } from './SporeMinesIndicator';
import { StartMenuOverlay } from './StartMenuOverlay';
import { PausedOverlay } from './PausedOverlay';
import { GameOverOverlay } from './GameOverOverlay';
import { EtherBlockVisual } from './EtherBlockVisual';

import {
  SwarmType,
  EnemyType,
  SWARM_PROFILES,
  GameStats,
  Insect,
  Enemy,
  Projectile,
  Particle,
  DnaPoint,
  FloatingText,
  Upgrades,
  DifficultyType,
} from '../types';
import {
  respawnInsects,
  updateBoidsFlocking,
  spawnEnemiesIfNeeded,
  updateEnemiesMovement,
  updateAlliesShooting,
  updateProjectiles,
  updateDnaCollection,
  updateParticlesAndLogs,
  updateCameraTracking,
  generateQrCodeMap,
  updateBombsAndFires,
  tickStatusTimersAndRegen,
  spawnFloatingText,
} from '../utils/gamePhysics';
import {
  drawFoliage,
  drawObstacle,
  drawEnemy,
  drawInsect,
  drawQrGrid,
  drawFungalBomb,
  drawFirePool,
} from '../utils/gameRenderer';
import { gameAudio } from '../utils/gameAudio';
import { performanceConfig } from '../utils/performanceConfig';

interface GameCanvasProps {
  selectedSwarm: SwarmType | 'ALL';
  setSelectedSwarm: (swarm: SwarmType | 'ALL') => void;
  gameStatus: 'MENU' | 'PLAYING' | 'PAUSED' | 'GAMEOVER';
  setGameStatus: (status: 'MENU' | 'PLAYING' | 'PAUSED' | 'GAMEOVER') => void;
  stats: GameStats;
  setStats: React.Dispatch<React.SetStateAction<GameStats>>;
  upgrades: Upgrades;
  onQueenHp: (hp: number, maxHp: number) => void;
  onInsectsChange: (insects: Insect[]) => void;
  registerBuyLarva: (buyLarvaFn: () => void) => void;
  registerBuyUpgrade: (buyUpgradeFn: (category: SwarmType | 'general' | 'ether', field: string, cost: number) => boolean) => void;
  onRestart: (diff?: DifficultyType) => void;
  isMutationOpen: boolean;
  isHudHidden?: boolean;
  cameraZoom: 1.0 | 0.65 | 0.38;
  setCameraZoom: React.Dispatch<React.SetStateAction<1.0 | 0.65 | 0.38>>;
}

export default function GameCanvas({
  selectedSwarm,
  setSelectedSwarm,
  gameStatus,
  setGameStatus,
  stats,
  setStats,
  upgrades,
  onQueenHp,
  onInsectsChange,
  registerBuyLarva,
  registerBuyUpgrade,
  onRestart,
  isMutationOpen,
  isHudHidden = false,
  cameraZoom,
  setCameraZoom,
}: GameCanvasProps) {
  const { language, t } = useLanguage();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Virtual space dimensions (Procedural Large Forest Map, dynamically configured by QR level)
  const [simWidth, setSimWidth] = useState(2500);
  const [simHeight, setSimHeight] = useState(2000);
  const SIM_WIDTH = simWidth;
  const SIM_HEIGHT = simHeight;

  // Viewport display buffer dimensions - dynamically updated to fill the screen
  const [viewWidth, setViewWidth] = useState(1000);
  const [viewHeight, setViewHeight] = useState(750);
  const VIEW_WIDTH = viewWidth;
  const VIEW_HEIGHT = viewHeight;

  // Set up ResizeObserver to make the canvas dynamically size to the container (e.g., tablet / mobile layout optimization)
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleResize = (entries: ResizeObserverEntry[]) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        // Ensure we don't end up with 0 dimensions (e.g. if container is briefly hidden / layout shifted)
        const w = Math.max(300, Math.floor(width));
        const h = Math.max(200, Math.floor(height));
        setViewWidth(w);
        setViewHeight(h);
      }
    };

    const observer = new ResizeObserver((entries) => {
      // Use requestAnimationFrame to avoid "ResizeObserver loop limit exceeded" warnings
      requestAnimationFrame(() => {
        handleResize(entries);
      });
    });

    observer.observe(container);
    return () => {
      observer.disconnect();
    };
  }, []);

  // Game entities refs for 60fps loop processing
  const clickHoldRef = useRef({
    x: 0,
    y: 0,
    worldX: 0,
    worldY: 0,
    startTime: 0,
    progress: 0,
    locked: false,
    active: false,
  });

  const lastClickRef = useRef({
    time: 0,
    x: 0,
    y: 0,
  });

  const stateRef = useRef({
    queenHp: 1000,
    queenMaxHp: 1000,
    insects: [] as Insect[],
    enemies: [] as Enemy[],
    projectiles: [] as Projectile[],
    particles: [] as Particle[],
    dnaPoints: [] as DnaPoint[],
    targets: {
      [SwarmType.QUEEN]: { x: 1250, y: 1000 },
      [SwarmType.SMG]: { x: 1170, y: 920 },
      [SwarmType.SHOTGUN]: { x: 1210, y: 1060 },
      [SwarmType.SNIPER]: { x: 1330, y: 920 },
      [SwarmType.GRENADE]: { x: 1290, y: 1060 },
    } as Record<SwarmType, { x: number; y: number }>,
    cameraX: 1250,
    cameraY: 1000,
    obstacles: [] as { x: number; y: number; radius: number; type: 'boulder' | 'ancient_stump' | 'relic_stone'; name: string; visualVariation: number }[],
    foliage: [] as { x: number; y: number; radius: number; type: 'fern_patch' | 'mossy_bush' | 'hollow_trunk'; name: string; density: number }[],
    dnaValue: 0,
    waveValue: 1,
    enemiesKilled: 0,
    score: 0,
    timeElapsed: 0,
    nextWaveTime: 60, // seconds (1:00 minute)
    lastSpawnTime: 0,
    spawnInterval: 3200, // ms (restored sweet spot)
    lastRespawnTime: 0,
    larvae: 15,
    maxLarvae: 15,
    lastLarvaPassiveTime: 0,
    hasOutofLarvaeLogged: false,
    combatLogs: [] as { text: string; tint: string; timer: number }[],
    floatingTexts: [] as FloatingText[],
    fungalBombs: [] as any[],
    firePools: [] as any[],
    shockwaves: [] as any[],
    qrGrid: null as any,
    etherCrystals: 0,
    specialBlocksTotal: 0,
    specialBlocksRemaining: 0,
    hasWonConquest: false,
    hasRevivedThisRun: false,
  });

  // Current levels cache for loop
  const upgradesRef = useRef(upgrades);
  useEffect(() => {
    upgradesRef.current = upgrades;
    
    // Apply Queen HP upgrade, scaling based on difficulty base max HP
    const currentDiff = stateRef.current.difficulty || 'MOYEN';
    let baseQueenHp = 1000;
    if (currentDiff === 'DUR') baseQueenHp = 900;
    else if (currentDiff === 'IMPOSSIBLE') baseQueenHp = 800;

    const factorHp = 1 + (upgrades.general?.queenHp ?? 0) * 0.15;
    const oldMax = stateRef.current.queenMaxHp;
    const newMax = baseQueenHp * factorHp;
    
    // scale current hp proportion
    if (oldMax !== newMax) {
      stateRef.current.queenHp = Math.round((stateRef.current.queenHp / oldMax) * newMax);
      stateRef.current.queenMaxHp = newMax;
      onQueenHp(stateRef.current.queenHp, stateRef.current.queenMaxHp);
    }
  }, [upgrades, onQueenHp]);

  // Register active manual upgrades purchase handler
  useEffect(() => {
    registerBuyUpgrade((category, field, cost) => {
      const s = stateRef.current;
      if (category === 'ether') {
        const curCrystals = s.etherCrystals ?? 0;
        if (curCrystals >= cost) {
          s.etherCrystals = curCrystals - cost;
          setStats(prev => ({
            ...prev,
            etherCrystals: s.etherCrystals ?? 0,
          }));
          return true;
        }
        return false;
      }

      if (s.dnaValue >= cost) {
        s.dnaValue -= cost;
        
        // Trigger immediate React state refresh for stats
        setStats(prev => ({
          ...prev,
          dna: s.dnaValue,
        }));
        return true;
      }
      return false;
    });
  }, [registerBuyUpgrade, setStats]);

  // Register active manual larvae purchase handler
  useEffect(() => {
    registerBuyLarva(() => {
      const s = stateRef.current;
      const cost = 30;
      if (s.dnaValue >= cost && s.larvae < s.maxLarvae) {
        gameAudio.playUpgrade();
        s.dnaValue -= cost;
        s.larvae += 1;

        // Spark organic egg particles near the Queen
        const queen = s.insects[0];
        if (queen) {
          for (let i = 0; i < 8; i++) {
            const angle = Math.random() * Math.PI * 2;
            const velocity = 1.5 + Math.random() * 1.5;
            s.particles.push({
              x: queen.x,
              y: queen.y,
              vx: Math.cos(angle) * velocity,
              vy: Math.sin(angle) * velocity,
              life: 0,
              maxLife: 25,
              size: 2.2,
              color: '#fbbf24', // Amber/Yellow
              alpha: 1,
            });
          }
        }

        s.combatLogs.push({ text: `• INCUBATED REPRODUCTION LARVA (+1 STOCK)`, tint: '#fbbf24', timer: 150 });

        // Trigger immediate React state refresh
        setStats({
          score: s.score,
          wave: s.waveValue,
          dna: s.dnaValue,
          timeElapsed: Math.floor(s.timeElapsed),
          enemiesKilled: s.enemiesKilled,
          gameStatus: 'PLAYING',
          larvae: s.larvae,
          maxLarvae: s.maxLarvae,
          difficulty: s.difficulty,
          etherCrystals: s.etherCrystals ?? 0,
          specialBlocksTotal: s.specialBlocksTotal ?? 0,
          specialBlocksRemaining: s.specialBlocksRemaining ?? 0,
          hasWonConquest: !!s.hasWonConquest,
        });
        onInsectsChange([...s.insects]);
      }
    });
  }, [registerBuyLarva, onInsectsChange, setStats]);

  // Click position popup indicator
  const [clickIndicator, setClickIndicator] = useState<{ x: number; y: number; active: boolean; swarmColor: string } | null>(null);

  // Custom QR Code Level Seed Text/URL state and synchronized ref
  const [levelText, setLevelText] = useState("https://ai.studio/build");
  const levelTextRef = useRef("https://ai.studio/build");
  useEffect(() => {
    levelTextRef.current = levelText;
  }, [levelText]);

  const isRevivingRef = useRef(false);
  const shouldForceInitRef = useRef(false);

  const handleRestartClick = (diff?: DifficultyType) => {
    shouldForceInitRef.current = true;
    onRestart(diff);
  };

  const handleRevive = () => {
    const s = stateRef.current;
    
    // Set health to 100% full
    s.queenHp = s.queenMaxHp;
    onQueenHp(s.queenHp, s.queenMaxHp);
    
    // Also sync inside insects array directly just to be 100% secure before the frame cycle runs
    s.insects.forEach(ins => {
      if (ins.type === SwarmType.QUEEN) {
        ins.hp = s.queenMaxHp;
        ins.maxHp = s.queenMaxHp;
      }
    });

    // Clean any enemies around the queen within 400px so she doesn't die instantly
    const queen = s.insects.find(i => i.type === SwarmType.QUEEN);
    const qx = queen ? queen.x : 250;
    const qy = queen ? queen.y : 250;
    s.enemies = s.enemies.filter(ene => {
      const dSq = (ene.x - qx) ** 2 + (ene.y - qy) ** 2;
      return dSq > 400 * 400;
    });

    // Record the revive state
    s.hasRevivedThisRun = true;

    // Trigger full screen biological aura/shockwave for visual celebration
    if (!s.shockwaves) {
      s.shockwaves = [];
    }
    s.shockwaves.push({
      x: qx,
      y: qy,
      radius: 0,
      maxRadius: 450,
      life: 0,
      maxLife: 45,
      color: '#10b981', // Pure emerald protective shockwave!
    });

    // Float notification
    s.combatLogs.push({
      text: "REVIVE VALIDÉ : REINE MÈRE ENTASSÉE DE RE-SOINS !",
      tint: "#10b981",
      timer: 240
    });

    gameAudio.playUpgrade(); // Play rewarding chime Sound!
    
    // Mark that we are reviving to skip initialization reset
    isRevivingRef.current = true;

    // Resume game state to playing
    setGameStatus('PLAYING');
  };

  // Difficulty selected in starting menu
  const [selectedDifficulty, setSelectedDifficulty] = useState<DifficultyType>('MOYEN');

  // Intro mission overlay screen shown when match starts
  const [showMissionIntro, setShowMissionIntro] = useState(false);
  const showMissionIntroRef = useRef(false);
  useEffect(() => {
    showMissionIntroRef.current = showMissionIntro;
  }, [showMissionIntro]);

  const [onboardingStep, setOnboardingStep] = useState(1);
  const onboardingStepRef = useRef(1);
  useEffect(() => {
    onboardingStepRef.current = onboardingStep;
  }, [onboardingStep]);

  // Collapsible sections for starting menu to improve vertical space and view of the play button
  const [isDirectivesExpanded, setIsDirectivesExpanded] = useState(false);
  const [isQRPanelExpanded, setIsQRPanelExpanded] = useState(false);

  // Camera zoom factor: 1.0 (Détail), 0.65 (Secteur), 0.38 (Global)
  const zoomRef = useRef<1.0 | 0.65 | 0.38>(1.0);
  useEffect(() => {
    zoomRef.current = cameraZoom;
  }, [cameraZoom]);

  // Shortcut listener for 'z' to cycle through camera zoom modes (Detail -> Secteur -> Global)
  // And Space/Enter to dismiss initial mission briefing screen
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (gameStatus !== 'PLAYING') return;

      if (showMissionIntroRef.current) {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          if (onboardingStepRef.current < 3) {
            setOnboardingStep(prev => prev + 1);
          } else {
            setShowMissionIntro(false);
            setOnboardingStep(1);
          }
        }
        return;
      }

      if (e.key.toLowerCase() === 'z') {
        setCameraZoom(prev => {
          if (prev === 1.0) return 0.65;
          if (prev === 0.65) return 0.38;
          return 1.0;
        });
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameStatus]);

  const initializeGame = () => {
    const state = stateRef.current;
    const currentDiff: DifficultyType = stats.difficulty || 'MOYEN';
    state.difficulty = currentDiff;

    // Pull starting stats based on difficulty
    let startDna = 100;
    let startLarvae = 15;
    let baseSpawnInterval = 3200;
    let baseQueenHp = 1000;

    if (currentDiff === 'DUR') {
      startDna = 50;
      startLarvae = 12;
      baseSpawnInterval = 2600;
      baseQueenHp = 900;
    } else if (currentDiff === 'IMPOSSIBLE') {
      startDna = 0;
      startLarvae = 8;
      baseSpawnInterval = 2000;
      baseQueenHp = 800;
    }

    state.queenMaxHp = baseQueenHp * (1 + (upgradesRef.current.general?.queenHp ?? 0) * 0.05);
    state.queenHp = state.queenMaxHp;
    state.larvae = startLarvae;
    state.maxLarvae = startLarvae;
    state.lastLarvaPassiveTime = performance.now();
    state.hasOutofLarvaeLogged = false;
    state.dnaValue = startDna;
    state.waveValue = 1;
    state.enemiesKilled = 0;
    state.score = 0;
    state.timeElapsed = 0;
    state.nextWaveTime = 60;
    state.lastSpawnTime = 0;
    state.spawnInterval = baseSpawnInterval;
    state.projectiles = [];
    state.enemies = [];
    state.particles = [];
    state.dnaPoints = [];
    state.fungalBombs = [];
    state.firePools = [];
    
    // Generate QR code map using the user's input/seed text
    const activeLevelText = levelTextRef.current;
    const generatedGrid = generateQrCodeMap(50, 40, 100, activeLevelText);
    state.qrGrid = generatedGrid;
    
    // Count bionic special blocks (type 4)
    let spCount = 0;
    generatedGrid.grid.forEach(cell => {
      if (cell === 4) spCount++;
    });
    state.specialBlocksTotal = spCount;
    state.specialBlocksRemaining = spCount;
    state.etherCrystals = 0;
    state.hasWonConquest = false;
    state.hasRevivedThisRun = false;
    
    const activeSimWidth = generatedGrid.cols * generatedGrid.cellSize;
    const activeSimHeight = generatedGrid.rows * generatedGrid.cellSize;
    setSimWidth(activeSimWidth);
    setSimHeight(activeSimHeight);

    const levelDisplayName = activeLevelText.length > 32 
      ? activeLevelText.substring(0, 30) + '...' 
      : activeLevelText;
    state.combatLogs = [
      { text: `SÉQUENCE DÉCRYPTÉE : [${levelDisplayName.toUpperCase()}]`, tint: "#38bdf8", timer: 180 },
      { text: `ARÈNE BIONIQUE GÉNÉRÉE (${generatedGrid.cols}x${generatedGrid.rows} BLOCS)`, tint: "#10b981", timer: 180 }
    ];

    // Camera center starts locked onto the Queen core
    state.cameraX = 250;
    state.cameraY = 250;

    // Reset swarm target positions
    state.targets[SwarmType.QUEEN] = { x: 250, y: 250 };
    state.targets[SwarmType.SMG] = { x: 200, y: 180 };
    state.targets[SwarmType.SHOTGUN] = { x: 300, y: 320 };
    state.targets[SwarmType.SNIPER] = { x: 320, y: 200 };
    state.targets[SwarmType.GRENADE] = { x: 180, y: 300 };

    // PROCEDURAL GENERATION: FOREST OBSTACLES & FOLIAGE PLACES TO HIDE
    const obstacles: typeof state.obstacles = [];
    const foliage: typeof state.foliage = [];

    // Spawns 35 solid obstacles (boulders, mossy stumps, stone relics) spread across the dynamic arena
    for (let i = 0; i < 35; i++) {
      const angle = (i * 0.45) + Math.sin(i * 1.7) * 0.35;
      const dist = 220 + (i * 48) + Math.cos(i * 2.1) * 90;
      const ox = (activeSimWidth / 2) + Math.cos(angle) * dist;
      const oy = (activeSimHeight / 2) + Math.sin(angle) * dist;

      // Keep them within bounds and away from immediate queen spawn zone (Oasis at 250, 250)
      if (ox > 80 && ox < activeSimWidth - 80 && oy > 80 && oy < activeSimHeight - 80) {
        const distToQueen = Math.sqrt((ox - 250) ** 2 + (oy - 250) ** 2);
        if (distToQueen > 350) {
          const types: ('boulder' | 'ancient_stump' | 'relic_stone')[] = ['boulder', 'ancient_stump', 'relic_stone'];
          obstacles.push({
            x: ox,
            y: oy,
            radius: 30 + Math.floor((i % 4) * 10), // radii between 30px and 60px
            type: types[i % types.length],
            name: types[i % types.length] === 'boulder' ? 'Rocher de Mousse' : types[i % types.length] === 'ancient_stump' ? 'Souche Sacrée' : 'Éclat de Pierre',
            visualVariation: i,
          });
        }
      }
    }

    // Spawns 45 natural foliage hiding zones (ferns, berry bushes, hollow logs)
    for (let i = 0; i < 45; i++) {
      const angle = (i * 0.38) + Math.cos(i * 1.5) * 0.45;
      const dist = 140 + (i * 38) + Math.sin(i * 1.9) * 110;
      const fx = (activeSimWidth / 2) + Math.cos(angle) * dist;
      const fy = (activeSimHeight / 2) + Math.sin(angle) * dist;

      if (fx > 100 && fx < activeSimWidth - 100 && fy > 100 && fy < activeSimHeight - 100) {
        const distToQueen = Math.sqrt((fx - 250) ** 2 + (fy - 250) ** 2);
        if (distToQueen > 300) {
          const types: ('fern_patch' | 'mossy_bush' | 'hollow_trunk')[] = ['fern_patch', 'mossy_bush', 'hollow_trunk'];
          foliage.push({
            x: fx,
            y: fy,
            radius: 50 + Math.floor((i % 5) * 12), // hiding radii between 50px and 98px
            type: types[i % types.length],
            name: types[i % types.length] === 'fern_patch' ? 'Fougères Hautes' : types[i % types.length] === 'mossy_bush' ? 'Fourré d\'Épines' : 'Tronc Creux',
            density: 0.7,
          });
        }
      }
    }

    state.obstacles = obstacles;
    state.foliage = foliage;

    // Spawn initial insects near center
    const insects: Insect[] = [];

    // 1 Queen (big central insect)
    insects.push({
      id: 'queen-0',
      type: SwarmType.QUEEN,
      x: 250,
      y: 250,
      vx: 0,
      vy: 0,
      hp: state.queenMaxHp,
      maxHp: state.queenMaxHp,
      angle: 0,
      lastShotTime: 0,
      targetEnemyId: null,
    });

    // Spawn Swarm units in circular cluster
    const spawnGroup = (type: SwarmType, count: number, startX: number, startY: number) => {
      const baseMaxHp = type === SwarmType.SHOTGUN ? 150 : type === SwarmType.SNIPER ? 80 : 100;
      const hpLevel = upgradesRef.current[type]?.hp ?? 0;
      const upgradedMaxHp = Math.round(baseMaxHp * (1 + hpLevel * 0.05));

      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2;
        const dist = 35 + Math.random() * 25;
        insects.push({
          id: `${type}-${i}`,
          type,
          x: startX + Math.cos(angle) * dist,
          y: startY + Math.sin(angle) * dist,
          vx: (Math.random() - 0.5) * 0.5,
          vy: (Math.random() - 0.5) * 0.5,
          hp: upgradedMaxHp,
          maxHp: upgradedMaxHp,
          angle: Math.random() * Math.PI * 2,
          lastShotTime: 0,
          targetEnemyId: null,
        });
      }
    };

    spawnGroup(SwarmType.SMG, SWARM_PROFILES[SwarmType.SMG].count, 200, 180);
    spawnGroup(SwarmType.SHOTGUN, SWARM_PROFILES[SwarmType.SHOTGUN].count, 300, 320);
    spawnGroup(SwarmType.SNIPER, SWARM_PROFILES[SwarmType.SNIPER].count, 320, 200);
    spawnGroup(SwarmType.GRENADE, SWARM_PROFILES[SwarmType.GRENADE].count, 180, 300);

    state.insects = insects;

    // Trigger state callbacks
    setStats({
      score: 0,
      wave: 1,
      dna: state.dnaValue,
      timeElapsed: 0,
      enemiesKilled: 0,
      gameStatus: 'PLAYING',
      larvae: state.larvae,
      maxLarvae: state.maxLarvae,
      difficulty: state.difficulty,
      etherCrystals: state.etherCrystals ?? 0,
      specialBlocksTotal: state.specialBlocksTotal ?? 0,
      specialBlocksRemaining: state.specialBlocksRemaining ?? 0,
      hasWonConquest: !!state.hasWonConquest,
      queenInOasis: true, // starts in the Oasis
      nextWaveTime: state.nextWaveTime,
    });
    onQueenHp(state.queenHp, state.queenMaxHp);
    setShowMissionIntro(true);
  };

  const prevStatusRef = useRef<string>(gameStatus);

  // Start game when status changes to PLAYING from a non-PAUSED state
  useEffect(() => {
    if (gameStatus === 'PLAYING') {
      if ((prevStatusRef.current !== 'PAUSED' || shouldForceInitRef.current) && !isRevivingRef.current) {
        initializeGame();
      }
      isRevivingRef.current = false; // Reset revive flag
      shouldForceInitRef.current = false; // Reset force init flag
    }
    prevStatusRef.current = gameStatus;
  }, [gameStatus]);

  // Projects scale-adjusted viewport bounding client coordinates onto virtual VIEW_WIDTH and VIEW_HEIGHT coordinates
  const getCanvasCoords = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();

    const localX = clientX - rect.left;
    const localY = clientY - rect.top;

    // Direct pixel scaling mapping to viewport dimensions
    const scaleX = rect.width > 0 ? (VIEW_WIDTH / rect.width) : 1;
    const scaleY = rect.height > 0 ? (VIEW_HEIGHT / rect.height) : 1;

    const x = Math.max(0, Math.min(VIEW_WIDTH, localX * scaleX));
    const y = Math.max(0, Math.min(VIEW_HEIGHT, localY * scaleY));

    return { x, y };
  };

  // Unified Mouse & Touch Handlers supporting quick clicks (movement) and click-and-holds (bio-hazard spore bombing)
  const handleCanvasMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (gameStatus !== 'PLAYING') return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const coords = getCanvasCoords(e.clientX, e.clientY);
    const viewClickX = coords.x;
    const viewClickY = coords.y;

    const zoomVal = zoomRef.current;
    const state = stateRef.current;

    const clickX = Math.max(20, Math.min(SIM_WIDTH - 20, (viewClickX - VIEW_WIDTH / 2) / zoomVal + state.cameraX));
    const clickY = Math.max(20, Math.min(SIM_HEIGHT - 20, (viewClickY - VIEW_HEIGHT / 2) / zoomVal + state.cameraY));

    // Initialize the hold tracking metrics
    clickHoldRef.current = {
      x: viewClickX,
      y: viewClickY,
      worldX: clickX,
      worldY: clickY,
      startTime: performance.now(),
      progress: 0,
      locked: false,
      active: true,
    };
  };

  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const cl = clickHoldRef.current;
    if (!cl || !cl.active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const coords = getCanvasCoords(e.clientX, e.clientY);
    const viewClickX = coords.x;
    const viewClickY = coords.y;

    const zoomVal = zoomRef.current;
    const state = stateRef.current;

    const clickX = Math.max(20, Math.min(SIM_WIDTH - 20, (viewClickX - VIEW_WIDTH / 2) / zoomVal + state.cameraX));
    const clickY = Math.max(20, Math.min(SIM_HEIGHT - 20, (viewClickY - VIEW_HEIGHT / 2) / zoomVal + state.cameraY));

    cl.x = viewClickX;
    cl.y = viewClickY;
    cl.worldX = clickX;
    cl.worldY = clickY;
  };

  const handleCanvasMouseUp = () => {
    const cl = clickHoldRef.current;
    if (!cl || !cl.active) return;

    cl.active = false;
    const elapsed = performance.now() - cl.startTime;
    const state = stateRef.current;

    if (elapsed >= 400.0) {
      // 1. Long hold -> SPORE BOMB PLANTING MISSION!
      const activeBombsCount = state.fungalBombs.length;
      const maxBombs = 3 + (upgradesRef.current[SwarmType.GRENADE]?.extraBombs ?? 0);
      
      if (!(state as any).grenadeBombMissions) {
        (state as any).grenadeBombMissions = [];
      }
      const queuedMissionsCount = (state as any).grenadeBombMissions.length;

      if (activeBombsCount + queuedMissionsCount >= maxBombs) {
        state.combatLogs.push({ text: `⚠️ ENCOMBREMENT SPORES : MAX ${maxBombs} BOMBES EN JEU / PLANIFIÉES`, tint: '#f43f5e', timer: 100 });
      } else {
        // Queue the beautiful coordinates point
        (state as any).grenadeBombMissions.push({
          x: cl.worldX,
          y: cl.worldY,
          active: true,
          id: Math.random().toString()
        });
        
        // Play the premium placement acoustic feedback
        gameAudio.playBombPositionValidated();
        
        // Force current first item in the queue to be the immediate movement target
        const firstMission = (state as any).grenadeBombMissions[0];
        state.targets[SwarmType.GRENADE] = { x: firstMission.x, y: firstMission.y };

        const currentQueueNumber = (state as any).grenadeBombMissions.length + activeBombsCount;
        state.combatLogs.push({ text: `🎯 CIBLE DE BOMBE [${(state as any).grenadeBombMissions.length}] ENREGISTRÉE À [${Math.round(cl.worldX)}, ${Math.round(cl.worldY)}]`, tint: '#c084fc', timer: 125 });

        // Trigger gorgeous concentric purple shock rings on lock spot
        for (let pi = 0; pi < 12; pi++) {
          const a = (pi / 12) * Math.PI * 2;
          state.particles.push({
            x: cl.worldX,
            y: cl.worldY,
            vx: Math.cos(a) * 2.8,
            vy: Math.sin(a) * 2.8,
            life: 0,
            maxLife: 20,
            size: 2,
            color: '#c084fc',
            alpha: 0.9,
          });
        }
      }
    } else {
      // 2. Simple quick tap -> STANDARD UNIT REPOSITIONING!
      // Cancel any active bomb missions queue
      (state as any).grenadeBombMissions = [];

      const clickX = cl.worldX;
      const clickY = cl.worldY;

      // Double-click/tap detection
      const now = performance.now();
      const clickDist = Math.hypot(cl.x - lastClickRef.current.x, cl.y - lastClickRef.current.y);
      const isDoubleClick = (now - lastClickRef.current.time < 300) && (clickDist < 45);

      // Save click for next detection
      lastClickRef.current = {
        time: now,
        x: cl.x,
        y: cl.y,
      };

      if (isDoubleClick) {
        if (state.dnaValue <= 0) {
          spawnFloatingText(state, clickX, clickY, `PAS DE DASH SANS ADN !`, '#ef4444', 12);
          state.combatLogs.push({ text: `⚠️ DASH IMPOSSIBLE // REQUIERT AU MOINS 1 EN ADN !`, tint: '#ef4444', timer: 100 });
          return;
        }

        // Trigger Swarm Dash!
        gameAudio.playDash();

        // Calculate DNA cost (70% of current total DNA - 10% per kinetic regulator level, min 10%)
        const dashCostLvl = upgrades.ether?.dashCost ?? 0;
        const ratio = Math.max(0.10, 0.70 - dashCostLvl * 0.10);
        const dnaCost = Math.ceil(state.dnaValue * ratio);
        state.dnaValue = Math.max(0, state.dnaValue - dnaCost);

        // Spawn floating text for DNA cost
        if (dnaCost > 0) {
          spawnFloatingText(state, clickX, clickY, `-${dnaCost} ADN`, '#fbbf24', 14);
        }

        // Target insects to dash: if selectedSwarm is ALL, dash everyone. If specific, dash that swarm and QUEEN too!
        const unitsToDash = state.insects.filter(ins => {
          if (selectedSwarm === 'ALL') return true;
          return ins.type === selectedSwarm || ins.type === SwarmType.QUEEN;
        });

        unitsToDash.forEach(ins => {
          // Calculate angle/direction to target click
          const dx = clickX - ins.x;
          const dy = clickY - ins.y;
          const dist = Math.sqrt(dx * dx + dy * dy) || 1;
          const dirX = dx / dist;
          const dirY = dy / dist;

          // Set high velocity override values
          const baseDashSpeed = ins.type === SwarmType.QUEEN ? 11.0 : 16.0;
          ins.dashVx = dirX * baseDashSpeed;
          ins.dashVy = dirY * baseDashSpeed;
          ins.dashTimer = 0.35; // Dash lasts for 350ms
          ins.dashCooldown = 1.0; // 1 second cooldown
          (ins as any).hitEnemies = []; // Clear entities hit in this dash
          
          // Set new target coordinate as destination
          state.targets[ins.type] = { x: clickX, y: clickY };
        });

        // Push combat log notification
        state.combatLogs.push({ text: `⚡ DASH DE L'ESSAIM VERS [${Math.round(clickX)}, ${Math.round(clickY)}] ! (-${dnaCost} ADN)`, tint: '#c084fc', timer: 120 });
        
        // Spawn screen shake
        state.shakeIntensity = 8.0;

        // Visual shock particles on double tap
        for (let i = 0; i < 18; i++) {
          const a = (i / 18) * Math.PI * 2;
          const spSpeed = 4.0 + Math.random() * 3.0;
          state.particles.push({
            x: clickX,
            y: clickY,
            vx: Math.cos(a) * spSpeed,
            vy: Math.sin(a) * spSpeed,
            life: 0,
            maxLife: 25,
            size: 3,
            color: '#a855f7',
            alpha: 0.95,
          });
        }
      } else {
        let activeColor = '#10b981';
        if (selectedSwarm === 'ALL') {
          state.targets[SwarmType.QUEEN] = { x: clickX, y: clickY };
          state.targets[SwarmType.SMG] = { x: clickX - 45, y: clickY - 45 };
          state.targets[SwarmType.SHOTGUN] = { x: clickX - 40, y: clickY + 40 };
          state.targets[SwarmType.SNIPER] = { x: clickX + 45, y: clickY - 45 };
          state.targets[SwarmType.GRENADE] = { x: clickX + 40, y: clickY + 40 };
          activeColor = '#38bdf8';
          state.combatLogs.push({ text: `RUCHE CORRIGÉE VERS ENCADREMENT [${Math.round(clickX)}, ${Math.round(clickY)}]`, tint: '#38bdf8', timer: 100 });
        } else {
          state.targets[selectedSwarm] = { x: clickX, y: clickY };
          activeColor = SWARM_PROFILES[selectedSwarm].color;
          state.combatLogs.push({ text: `${SWARM_PROFILES[selectedSwarm].name} EN TRANSIT`, tint: activeColor, timer: 90 });
        }

        setClickIndicator({
          x: clickX,
          y: clickY,
          active: true,
          swarmColor: activeColor,
        });

        // Spawn tiny light water ripples at click location
        for (let i = 0; i < 6; i++) {
          const angle = (i / 6) * Math.PI * 2;
          state.particles.push({
            x: clickX,
            y: clickY,
            vx: Math.cos(angle) * 1.5,
            vy: Math.sin(angle) * 1.5,
            life: 0,
            maxLife: 15 + Math.random() * 10,
            size: 2,
            color: activeColor,
            alpha: 0.8,
          });
        }
      }

      setTimeout(() => {
        setClickIndicator(prev => {
          if (prev && prev.x === clickX && prev.y === clickY) {
            return { ...prev, active: false };
          }
          return prev;
        });
      }, 800);
    }
  };

  const handleCanvasTouchStart = (e: TouchEvent) => {
    if (gameStatus !== 'PLAYING') return;
    if (e.cancelable) {
      e.preventDefault();
    }
    const touch = e.touches[0];
    if (!touch) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const coords = getCanvasCoords(touch.clientX, touch.clientY);
    const viewClickX = coords.x;
    const viewClickY = coords.y;

    const zoomVal = zoomRef.current;
    const state = stateRef.current;

    const clickX = Math.max(20, Math.min(SIM_WIDTH - 20, (viewClickX - VIEW_WIDTH / 2) / zoomVal + state.cameraX));
    const clickY = Math.max(20, Math.min(SIM_HEIGHT - 20, (viewClickY - VIEW_HEIGHT / 2) / zoomVal + state.cameraY));

    clickHoldRef.current = {
      x: viewClickX,
      y: viewClickY,
      worldX: clickX,
      worldY: clickY,
      startTime: performance.now(),
      progress: 0,
      locked: false,
      active: true,
    };
  };

  const handleCanvasTouchMove = (e: TouchEvent) => {
    if (e.cancelable) {
      e.preventDefault();
    }
    const cl = clickHoldRef.current;
    if (!cl || !cl.active) return;
    const touch = e.touches[0];
    if (!touch) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const coords = getCanvasCoords(touch.clientX, touch.clientY);
    const viewClickX = coords.x;
    const viewClickY = coords.y;

    const zoomVal = zoomRef.current;
    const state = stateRef.current;

    const clickX = Math.max(20, Math.min(SIM_WIDTH - 20, (viewClickX - VIEW_WIDTH / 2) / zoomVal + state.cameraX));
    const clickY = Math.max(20, Math.min(SIM_HEIGHT - 20, (viewClickY - VIEW_HEIGHT / 2) / zoomVal + state.cameraY));

    cl.x = viewClickX;
    cl.y = viewClickY;
    cl.worldX = clickX;
    cl.worldY = clickY;
  };

  const handleCanvasTouchEnd = (e: TouchEvent) => {
    if (e.cancelable) {
      e.preventDefault(); // Stop default scroll while gaming touches
    }
    handleCanvasMouseUp();
  };

  const handleCanvasTouchCancel = () => {
    const cl = clickHoldRef.current;
    if (cl) {
      cl.active = false;
    }
  };

  // Bind manual, non-passive touch listeners to canvas to bypass Safari/Chrome gestures
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const onStart = (e: TouchEvent) => handleCanvasTouchStart(e);
    const onMove = (e: TouchEvent) => handleCanvasTouchMove(e);
    const onEnd = (e: TouchEvent) => handleCanvasTouchEnd(e);
    const onCancel = () => handleCanvasTouchCancel();

    canvas.addEventListener('touchstart', onStart, { passive: false });
    canvas.addEventListener('touchmove', onMove, { passive: false });
    canvas.addEventListener('touchend', onEnd, { passive: false });
    canvas.addEventListener('touchcancel', onCancel, { passive: false });

    return () => {
      canvas.removeEventListener('touchstart', onStart);
      canvas.removeEventListener('touchmove', onMove);
      canvas.removeEventListener('touchend', onEnd);
      canvas.removeEventListener('touchcancel', onCancel);
    };
  }, [gameStatus, selectedSwarm]);

  // Main Loop Running
  useEffect(() => {
    let animationFrameId: number;
    let lastTime = performance.now();
    let statsThrottleTimer = 0;

    const loop = (timestamp: number) => {
      const dt = (timestamp - lastTime) / 1000; // time in seconds
      lastTime = timestamp;

      if (gameStatus === 'PLAYING') {
        if (!showMissionIntroRef.current) {
          // Increment targeting hold progress
          const cl = clickHoldRef.current;
          if (cl && cl.active === true) {
            const elapsed = performance.now() - cl.startTime;
            cl.progress = Math.min(1.0, elapsed / 400.0);
            if (elapsed >= 400.0 && !cl.locked) {
              cl.locked = true;
            }
          }

          updateGame(dt);
        }
        renderGame();

        if (!showMissionIntroRef.current) {
          // Throttle UI React state updates (approx 10 times a sec is plenty)
          statsThrottleTimer += dt;
          if (statsThrottleTimer > 0.1) {
            statsThrottleTimer = 0;
            const s = stateRef.current;

            const queen = s.insects.find(i => i.type === SwarmType.QUEEN);
            let queenInOasis = false;
            if (queen) {
              if (s.qrGrid) {
                const col = Math.floor(queen.x / s.qrGrid.cellSize);
                const row = Math.floor(queen.y / s.qrGrid.cellSize);
                if (col >= 0 && col < s.qrGrid.cols && row >= 0 && row < s.qrGrid.rows) {
                  const idx = row * s.qrGrid.cols + col;
                  if (s.qrGrid.grid[idx] === 2) {
                    queenInOasis = true;
                  }
                }
              } else {
                if (queen.x < 500 && queen.y < 500) {
                  queenInOasis = true;
                }
              }
            }

            setStats({
              score: s.score,
              wave: s.waveValue,
              dna: s.dnaValue,
              timeElapsed: Math.floor(s.timeElapsed),
              enemiesKilled: s.enemiesKilled,
              gameStatus: 'PLAYING',
              larvae: s.larvae,
              maxLarvae: s.maxLarvae,
              difficulty: s.difficulty,
              etherCrystals: s.etherCrystals ?? 0,
              specialBlocksTotal: s.specialBlocksTotal ?? 0,
              specialBlocksRemaining: s.specialBlocksRemaining ?? 0,
              hasWonConquest: !!s.hasWonConquest,
              queenInOasis,
              nextWaveTime: Math.max(0, s.nextWaveTime),
            });
            onInsectsChange([...s.insects]);
            onQueenHp(s.queenHp, s.queenMaxHp);
          }
        }
      } else if (gameStatus === 'PAUSED') {
        renderGame();
      } else {
        // Just render menu preview or standby
        renderMenuPlaceholder();
      }

      animationFrameId = requestAnimationFrame(loop);
    };

    animationFrameId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animationFrameId);
  }, [gameStatus, selectedSwarm, simWidth, simHeight, viewWidth, viewHeight]);

  // CORE LOGIC - UPDATE
  const updateGame = (dt: number) => {
    const s = stateRef.current;
    (s as any)._enemyGrid = undefined; // Force a rebuild with fresh positions this frame
    (s as any).language = language;
    if (s.queenHp <= 0) {
      setGameStatus('GAMEOVER');
      return;
    }

    const oldQueenHp = s.queenHp;
    s.timeElapsed += dt;

    // Next swarm countdown
    s.nextWaveTime -= dt;
    if (s.nextWaveTime <= 0) {
      s.waveValue += 1;
      s.nextWaveTime = 60; // reset (1:00 season)
      s.spawnInterval = Math.max(1200, s.spawnInterval - 300); // speed up spawning (chaotic scaling!)
      if (language === 'FR') {
        s.combatLogs.push({ text: `⚠️ DEBUT DE LA SAISON ${s.waveValue} !`, tint: '#ef4444', timer: 200 });
        s.combatLogs.push({ text: `├ MUTATION ADVERSAIRE : PV +39% | DÉGÂTS +27% (CUMULÉ) 🔥`, tint: '#f43f5e', timer: 200 });
        s.combatLogs.push({ text: `└ INTENSITÉ INFESTATION ACCÉLÉRÉE : INTERVALLE DE SPAWN -300ms`, tint: '#fb7185', timer: 200 });
      } else {
        s.combatLogs.push({ text: `⚠️ SEASON ${s.waveValue} BEGINS!`, tint: '#ef4444', timer: 200 });
        s.combatLogs.push({ text: `├ HOSTILES MUTATED: HP +39% | DAMAGE +27% (COMPOUNDED) 🔥`, tint: '#f43f5e', timer: 200 });
        s.combatLogs.push({ text: `└ INFESTATION FREQUENCY INTENSIFIED: SPAWN INTERVAL -300ms`, tint: '#fb7185', timer: 200 });
      }
      // Restore some Queen health back between waves
      const healAmt = Math.min(s.queenMaxHp - s.queenHp, 150 * (1 + (upgradesRef.current.general?.queenHp ?? 0) * 0.15));
      if (healAmt > 0) {
        s.queenHp = Math.min(s.queenMaxHp, s.queenHp + healAmt);
        onQueenHp(s.queenHp, s.queenMaxHp);
        s.combatLogs.push({ text: `QUEEN RECOVERED +${Math.round(healAmt)} HP`, tint: '#10b981', timer: 120 });
        // spawn green healing particles
        const q = s.insects[0];
        if (q) {
          for (let i = 0; i < 20; i++) {
            s.particles.push({
              x: q.x + (Math.random() - 0.5) * 40,
              y: q.y + (Math.random() - 0.5) * 40,
              vx: (Math.random() - 0.5) * 1,
              vy: -Math.random() * 2 - 0.5,
              life: 0,
              maxLife: 40 + Math.random() * 30,
              size: 2 + Math.random() * 3,
              color: '#34d399',
              alpha: 0.9,
            });
          }
        }
      }
    }

    // Call modular physics and updater handlers
    respawnInsects(s, dt, upgradesRef.current, onQueenHp);
    updateBoidsFlocking(s, upgradesRef.current, SIM_WIDTH, SIM_HEIGHT, onQueenHp);
    spawnEnemiesIfNeeded(s, dt, SIM_WIDTH, SIM_HEIGHT);
    updateEnemiesMovement(s, dt, upgradesRef.current, onQueenHp);
    updateAlliesShooting(s, upgradesRef.current);
    updateProjectiles(s, upgradesRef.current, SIM_WIDTH, SIM_HEIGHT, onQueenHp, triggerSplosion);
    updateDnaCollection(s, dt, onQueenHp, upgradesRef.current);
    
    // Process active fungal bombs, fire fields, acid corrode, and oasis healing water
    updateBombsAndFires(s, dt, upgradesRef.current, onQueenHp);
    tickStatusTimersAndRegen(s, dt, upgradesRef.current, onQueenHp);

    updateParticlesAndLogs(s);
    updateCameraTracking(s, selectedSwarm, VIEW_WIDTH, VIEW_HEIGHT, SIM_WIDTH, SIM_HEIGHT, zoomRef.current);

    // Audio reactive state changes for the Queen
    if (s.queenHp < oldQueenHp) {
      gameAudio.playQueenDamage();
    } else if (s.queenHp > oldQueenHp) {
      if (Math.random() < 0.12) {
        gameAudio.playHealTick();
      }
    }
  };

  // Trigger Spore explosion ring visualizer
  const triggerSplosion = (x: number, y: number, radius: number) => {
    const s = stateRef.current;

    // Create a fading physical shockwave ring reflecting the actual splashRadius!
    if (!s.shockwaves) {
      s.shockwaves = [];
    }
    s.shockwaves.push({
      x,
      y,
      radius: 0,
      maxRadius: radius,
      life: 0,
      maxLife: 22,
      color: '#a855f7',
    });

    // draw rings of beautiful spores particles
    for (let c = 0; c < 24; c++) {
      const angle = (c / 24) * Math.PI * 2;
      const spread = radius * 0.8;
      const vx = Math.cos(angle) * (spread / 15);
      const vy = Math.sin(angle) * (spread / 15);
      s.particles.push({
        x,
        y,
        vx,
        vy,
        life: 0,
        maxLife: 25 + Math.random() * 10,
        size: 3 + Math.random() * 4,
        color: '#a855f7', // Green-purple toxic explosion
        alpha: 0.9,
      });
    }
  };

  // THE RENDERING LOGIC - CANVAS GRAPHICS draw loop
  const renderGame = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isPerf = performanceConfig.isPerformanceMode();
    const scaleFactor = isPerf ? 0.7 : 1.0;
    const targetW = Math.round(VIEW_WIDTH * scaleFactor);
    const targetH = Math.round(VIEW_HEIGHT * scaleFactor);

    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    // A. CLEAR CANVAS using full backing store dimensions
    ctx.fillStyle = '#060a07';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.scale(scaleFactor, scaleFactor);

    // B. DEFINE CAMERA BOUNDS VIEWPORT RENDER offset
    const state = stateRef.current;

    ctx.save();
    
    // Smoothly decay screen shake during loops
    let shakeX = 0;
    let shakeY = 0;
    if (state.shakeIntensity && state.shakeIntensity > 0.1) {
      shakeX = (Math.random() - 0.5) * state.shakeIntensity;
      shakeY = (Math.random() - 0.5) * state.shakeIntensity;
      state.shakeIntensity *= 0.88; // decay
    }

    const zoomVal = zoomRef.current;
    
    // Viewport bounds in world space for frustum culling
    const halfW = (VIEW_WIDTH / 2) / zoomVal;
    const halfH = (VIEW_HEIGHT / 2) / zoomVal;
    const minCullX = state.cameraX - halfW;
    const maxCullX = state.cameraX + halfW;
    const minCullY = state.cameraY - halfH;
    const maxCullY = state.cameraY + halfH;

    // Apply camera zoom centered on the viewport with potential micro screen-shake
    ctx.translate(VIEW_WIDTH / 2 + shakeX, VIEW_HEIGHT / 2 + shakeY);
    ctx.scale(zoomVal, zoomVal);
    ctx.translate(-state.cameraX, -state.cameraY);

    // C. Draw organic thick peat surrounding boundary vine border
    ctx.strokeStyle = '#142516';
    ctx.lineWidth = 16;
    ctx.strokeRect(0, 0, SIM_WIDTH, SIM_HEIGHT);

    // Draw faint concentric organic growth rings (like ancient tree rings spacing)
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.035)';
    ctx.lineWidth = 1.2;
    for (let r = 160; r < SIM_WIDTH; r += 260) {
      ctx.beginPath();
      ctx.arc(SIM_WIDTH / 2, SIM_HEIGHT / 2, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Draw delicate decorative wood mycelial roots branching from center spawn
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.03)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(1250, 1000);
    ctx.quadraticCurveTo(1000, 600, 370, 400);
    ctx.moveTo(1250, 1000);
    ctx.quadraticCurveTo(1550, 1360, 2100, 1640);
    ctx.moveTo(1250, 1000);
    ctx.quadraticCurveTo(870, 1300, 500, 1700);
    ctx.moveTo(1250, 1000);
    ctx.quadraticCurveTo(1600, 600, 2100, 400);
    ctx.stroke();

    // Soft drifting forest bioluminescent spores and pollen
    ctx.fillStyle = 'rgba(110, 231, 183, 0.07)';
    const timeFactor = Date.now() / 15000;
    for (let i = 0; i < 30; i++) {
      const sx = ((Math.sin(i * 4.3 + timeFactor) * 0.5 + 0.5) * SIM_WIDTH);
      const sy = ((Math.cos(i * 7.7 + timeFactor * 1.2) * 0.5 + 0.5) * SIM_HEIGHT);
      ctx.beginPath();
      ctx.arc(sx, sy, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // D. DRAW NATURAL ELEMENTS: FOLIAGE & OBSTACLES
    // Draw QR-Code procedural environment floor (Destructible QR blocks, healing oasis pond, and TNT/Nitro crates)
    if (state.qrGrid) {
      drawQrGrid(ctx, { ...state.qrGrid, tntFuses: (state as any).tntFuses }, state.cameraX, state.cameraY, VIEW_WIDTH, VIEW_HEIGHT, zoomVal);
    }

    // Draw foliage canopy zones underneath entities so units walk "through" them (with frustum culling)
    state.foliage.forEach(f => {
      if (f.x + f.radius < minCullX || f.x - f.radius > maxCullX || f.y + f.radius < minCullY || f.y - f.radius > maxCullY) {
        return;
      }
      drawFoliage(ctx, f);
    });

    // Draw solid boulder debris (with frustum culling)
    state.obstacles.forEach(o => {
      if (o.x + o.radius < minCullX || o.x - o.radius > maxCullX || o.y + o.radius < minCullY || o.y - o.radius > maxCullY) {
        return;
      }
      drawObstacle(ctx, o);
    });

    // Draw dash tactical lines from each Swarm anchor to its target position
    Object.keys(state.targets).forEach(key => {
      const type = key as SwarmType;
      // Don't draw if all swarms not shown
      if (selectedSwarm !== 'ALL' && selectedSwarm !== type) return;

      const flock = state.insects.filter(i => i.type === type);
      if (flock.length === 0) return;

      // Find average center of flock
      let sumX = 0, sumY = 0;
      flock.forEach(f => { sumX += f.x; sumY += f.y; });
      const cX = sumX / flock.length;
      const cY = sumY / flock.length;

      const targetPos = state.targets[type];
      const pColor = SWARM_PROFILES[type].color;

      ctx.save();
      ctx.strokeStyle = pColor;
      ctx.globalAlpha = 0.25;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(cX, cY);
      ctx.lineTo(targetPos.x, targetPos.y);
      ctx.stroke();

      // target circle
      ctx.beginPath();
      ctx.arc(targetPos.x, targetPos.y, 14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    });

    // DRAW CURRENT SELECTED TARGET OUTLINE
    if (selectedSwarm !== 'ALL') {
      const curT = state.targets[selectedSwarm];
      if (curT) {
        ctx.save();
        ctx.strokeStyle = SWARM_PROFILES[selectedSwarm].color;
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(curT.x, curT.y, 20 + Math.sin(Date.now() / 150) * 4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    // DRAW TACTICAL CHEMICAL FIELDS AND EXPLOSIVES
    if (state.qrGrid) {
      state.firePools.forEach(fire => drawFirePool(ctx, fire));
      state.fungalBombs.forEach(bomb => drawFungalBomb(ctx, bomb));

      // Draw energetic expanding shockwaves showing the exact physical blast radius!
      if (state.shockwaves) {
        state.shockwaves.forEach(sw => {
          ctx.save();
          // Expanding glowing shockwave circle with fading opacity
          const pct = sw.life / sw.maxLife; // 0 to 1
          const alpha = 1 - pct;
          
          // Outer expanding ring
          ctx.strokeStyle = `rgba(168, 85, 247, ${alpha * 0.7})`;
          ctx.lineWidth = 3.5 * alpha + 1;
          ctx.beginPath();
          ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
          ctx.stroke();

          // Shockwave flare fire glow inside
          const shockGrad = ctx.createRadialGradient(sw.x, sw.y, sw.radius * 0.65, sw.x, sw.y, sw.radius);
          shockGrad.addColorStop(0, 'rgba(239, 68, 68, 0)');
          shockGrad.addColorStop(0.55, `rgba(249, 115, 22, ${alpha * 0.16})`);
          shockGrad.addColorStop(1, `rgba(168, 85, 247, ${alpha * 0.28})`);
          
          ctx.fillStyle = shockGrad;
          ctx.beginPath();
          ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
          ctx.fill();

          ctx.restore();
        });
      }

      // Draw active GRENADE Spore Bomb missions
      const missions = (state as any).grenadeBombMissions;
      if (missions && Array.isArray(missions) && missions.length > 0) {
        missions.forEach((mission, index) => {
          ctx.save();
          ctx.translate(mission.x, mission.y);
          
          // Pulsing factor
          const pulse = Math.sin(Date.now() / 150 + index * 1.5) * 3 + 12;
          
          // Outer dashed reticle
          ctx.strokeStyle = '#a855f7';
          ctx.lineWidth = 1.5;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.arc(0, 0, pulse + 8, 0, Math.PI * 2);
          ctx.stroke();
          
          // Inner targeting crosshair
          ctx.setLineDash([]);
          ctx.strokeStyle = 'rgba(168, 85, 247, 0.7)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          // Crosshair lines
          ctx.moveTo(-pulse, 0); ctx.lineTo(pulse, 0);
          ctx.moveTo(0, -pulse); ctx.lineTo(0, pulse);
          ctx.stroke();
          
          // Outer solid indicator
          ctx.strokeStyle = '#c084fc';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, 4, 0, Math.PI * 2);
          ctx.stroke();
          
          // Label background badge
          const label = `🎯 BOMBE ${index + 1}`;
          ctx.font = 'bold 9px monospace';
          const textWidth = ctx.measureText(label).width;
          ctx.fillStyle = 'rgba(23, 10, 46, 0.85)';
          ctx.strokeStyle = '#a855f7';
          ctx.lineWidth = 1;
          ctx.beginPath();
          if (ctx.roundRect) {
            ctx.roundRect(-textWidth / 2 - 4, -pulse - 14, textWidth + 8, 12, 3);
          } else {
            ctx.rect(-textWidth / 2 - 4, -pulse - 14, textWidth + 8, 12);
          }
          ctx.fill();
          ctx.stroke();
          
          // Text
          ctx.fillStyle = '#f3e8ff';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(label, 0, -pulse - 8);
          
          ctx.restore();

          // Draw connecting line between consecutive queue points if index > 0
          if (index > 0) {
            ctx.save();
            ctx.strokeStyle = 'rgba(168, 85, 247, 0.4)';
            ctx.lineWidth = 1.5;
            ctx.setLineDash([6, 6]);
            ctx.beginPath();
            ctx.moveTo(missions[index - 1].x, missions[index - 1].y);
            ctx.lineTo(mission.x, mission.y);
            ctx.stroke();
            ctx.restore();
          }
        });
      }
    }

    // DRAW DNA DOTS (amber stars) / HP SQUAD DROPS
    state.dnaPoints.forEach(pt => {
      // Frustum culling for DNA points and health drops
      const pad = 12;
      if (pt.x + pad < minCullX || pt.x - pad > maxCullX || pt.y + pad < minCullY || pt.y - pad > maxCullY) {
        return;
      }
      ctx.save();
      if (pt.isHealDrop) {
        // Glowing green medical / health capsule
        ctx.fillStyle = '#10b981';
        if (!performanceConfig.isPerformanceMode()) {
          ctx.shadowColor = '#22c55e';
          ctx.shadowBlur = 12;
        }
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 6.5, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        // horizontal cross bar
        ctx.moveTo(pt.x - 3.5, pt.y);
        ctx.lineTo(pt.x + 3.5, pt.y);
        // vertical cross bar
        ctx.moveTo(pt.x, pt.y - 3.5);
        ctx.lineTo(pt.x, pt.y + 3.5);
        ctx.stroke();
      } else if ((pt as any).isEtherCrystal) {
        // Glowing crystal diamond shape
        const rSize = 6 + Math.sin(Date.now() / 100) * 1.5;
        ctx.fillStyle = '#d946ef';
        if (!performanceConfig.isPerformanceMode()) {
          ctx.shadowColor = '#a855f7';
          ctx.shadowBlur = 14;
        }
        ctx.beginPath();
        ctx.moveTo(pt.x, pt.y - rSize);
        ctx.lineTo(pt.x + rSize * 0.7, pt.y);
        ctx.lineTo(pt.x, pt.y + rSize);
        ctx.lineTo(pt.x - rSize * 0.7, pt.y);
        ctx.closePath();
        ctx.fill();

        // Inner glowing white core
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Redessiner le génome sous forme d'un magnifique double hélice d'ADN animé en 2D
        const timeFactor = Date.now() / 120;
        const spacing = 3.5;

        ctx.save();
        ctx.translate(pt.x, pt.y);
        ctx.rotate(timeFactor * 0.1); // Rotation fluide du nœud d'ADN

        if (!performanceConfig.isPerformanceMode()) {
          ctx.shadowColor = '#fbbf24';
          ctx.shadowBlur = 10;
        }

        // Étape 1 : Dessiner les liaisons hydrogène (les barreaux de l'échelle d'ADN)
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
        ctx.lineWidth = 1.2;
        for (let i = -1; i <= 1; i++) {
          const xOffset = i * spacing;
          const sineVal = Math.sin(timeFactor + i * 1.1) * 4.5;
          ctx.beginPath();
          ctx.moveTo(xOffset, -sineVal);
          ctx.lineTo(xOffset, sineVal);
          ctx.stroke();
        }

        // Étape 2 : Dessiner les nucléotides des deux brins complémentaires (les petites perles)
        for (let i = -1; i <= 1; i++) {
          const xOffset = i * spacing;
          const sineVal = Math.sin(timeFactor + i * 1.1) * 4.5;

          // Brin A (Amber doré brillant)
          ctx.fillStyle = '#fbbf24';
          ctx.beginPath();
          ctx.arc(xOffset, -sineVal, 2.8, 0, Math.PI * 2);
          ctx.fill();

          // Brin B (Jaune clair / blanc étincelant)
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(xOffset, sineVal, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      }
      ctx.restore();
    });

    // DRAW PROJECTILES (Enhanced with highly satisfying bioluminescent trails and hot-quantum cores for friendly upgrades!)
    state.projectiles.forEach(proj => {
      // Frustum culling for projectiles
      const pad = proj.size * 3;
      if (proj.x + pad < minCullX || proj.x - pad > maxCullX || proj.y + pad < minCullY || proj.y - pad > maxCullY) {
        return;
      }

      const lvl = proj.lvl || 0;
      const isEnemy = proj.isEnemy;

      if (isEnemy) {
        // Simple and performant rendering for enemy bullets
        ctx.fillStyle = proj.color;
        ctx.beginPath();
        ctx.arc(proj.x, proj.y, proj.size, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Swarm allies' bullets get increasingly glorious tracers based on genome level!
        const speed = Math.sqrt(proj.vx * proj.vx + proj.vy * proj.vy) || 1;
        const sizeMul = 1 + lvl * 0.14;
        const visualSize = proj.size * sizeMul;
        const tailLength = Math.min(32, speed * (1.3 + lvl * 0.6));

        ctx.save();
        
        // 1. Plasma motion vector tracer tail (smooth fading velocity stroke)
        const tailGrad = ctx.createLinearGradient(
          proj.x, 
          proj.y, 
          proj.x - (proj.vx / speed) * tailLength, 
          proj.y - (proj.vy / speed) * tailLength
        );
        tailGrad.addColorStop(0, proj.color);
        tailGrad.addColorStop(1, 'rgba(0,0,0,0)');

        ctx.strokeStyle = tailGrad;
        ctx.lineWidth = visualSize * (0.75 + lvl * 0.18);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(proj.x, proj.y);
        ctx.lineTo(proj.x - (proj.vx / speed) * tailLength, proj.y - (proj.vy / speed) * tailLength);
        ctx.stroke();

        // 2. Translucent outer neon energy aura (unlocked at lvl >= 1 for epic visual weight)
        if (lvl > 0) {
          ctx.fillStyle = proj.color;
          ctx.globalAlpha = 0.2 + (lvl * 0.05);
          ctx.beginPath();
          ctx.arc(proj.x, proj.y, visualSize * (1.6 + lvl * 0.22), 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1.0;
        }

        // 3. Main energy core
        ctx.fillStyle = proj.color;
        ctx.beginPath();
        ctx.arc(proj.x, proj.y, visualSize, 0, Math.PI * 2);
        ctx.fill();

        // 4. White-hot star-core focal point at high level upgrades
        if (lvl >= 1) {
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(proj.x, proj.y, visualSize * 0.52, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      }
    });

    // DRAW PARTICLES (High performance square nanites instead of circular paths, extremely fast!)
    state.particles.forEach(p => {
      // Frustum culling for visual particles
      if (p.x + p.size < minCullX || p.x - p.size > maxCullX || p.y + p.size < minCullY || p.y - p.size > maxCullY) {
        return;
      }
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size, p.y - p.size, p.size * 2, p.size * 2);
    });
    ctx.globalAlpha = 1.0;

    // DRAW FLOATING TEXTS (Dynamic combat numbers - high contrast custom font sizes with solid black boundaries)
    if (state.floatingTexts) {
      state.floatingTexts.forEach(t => {
        // Frustum culling for floating combat texts
        if (t.x + 60 < minCullX || t.x - 60 > maxCullX || t.y + 30 < minCullY || t.y - 30 > maxCullY) {
          return;
        }
        ctx.save();
        const pct = t.life / t.maxLife; // 0 to 1
        ctx.globalAlpha = Math.max(0, 1 - pct);
        // Scaled up by 1.6x for maximum scannability and visual satisfaction upon impacts!
        const displaySize = Math.max(12, Math.round(t.size * 1.6));
        ctx.font = `bold ${displaySize}px "JetBrains Mono", monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        
        // Solid black outline for ultimate high contrast legibility on the active battlefield
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 3.5;
        ctx.strokeText(t.text, t.x, t.y);
        
        // Foreground vibrant color text fill
        ctx.fillStyle = t.color;
        ctx.fillText(t.text, t.x, t.y);
        ctx.restore();
      });
    }

    // DRAW ENEMIES (Crimson bad insects)
    state.enemies.forEach(ene => {
      // Frustum culling for crimson hostiles
      const pad = ene.size * 2;
      if (ene.x + pad < minCullX || ene.x - pad > maxCullX || ene.y + pad < minCullY || ene.y - pad > maxCullY) {
        return;
      }
      drawEnemy(ctx, ene);
    });

    // DRAW INSECT ALLIES
    state.insects.forEach(ins => {
      // Frustum culling for insect allies
      const pad = ins.type === SwarmType.QUEEN ? 64 : 20;
      if (ins.x + pad < minCullX || ins.x - pad > maxCullX || ins.y + pad < minCullY || ins.y - pad > maxCullY) {
        return;
      }
      const isSelected = selectedSwarm === ins.type || (selectedSwarm === 'ALL' && ins.type !== SwarmType.QUEEN);
      drawInsect(ctx, ins, isSelected);
    });

    // DRAW BOMB PLANTING CHARGE RETICLE DIRECTLY ON CANVAS (World space)
    const holdCl = clickHoldRef.current;
    if (holdCl && holdCl.active === true) {
      ctx.save();
      ctx.translate(holdCl.worldX, holdCl.worldY);
      
      const pulse = 1 + Math.sin(Date.now() / 110) * 0.05;
      
      // Outer ring
      ctx.strokeStyle = holdCl.locked ? '#c084fc' : 'rgba(168, 85, 247, 0.4)';
      ctx.lineWidth = holdCl.locked ? 2.5 : 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, 32 * pulse, 0, Math.PI * 2);
      ctx.stroke();
      
      // Inside filling progress sector arc
      if (!holdCl.locked) {
        ctx.strokeStyle = '#c084fc';
        ctx.lineWidth = 4.0;
        ctx.beginPath();
        ctx.arc(0, 0, 32 * pulse, -Math.PI / 2, -Math.PI / 2 + holdCl.progress * Math.PI * 2);
        ctx.stroke();
      } else {
        // Crosshair reticle lines
        ctx.strokeStyle = '#c084fc';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-45 * pulse, 0); ctx.lineTo(-15 * pulse, 0);
        ctx.moveTo(15 * pulse, 0);  ctx.lineTo(45 * pulse, 0);
        ctx.moveTo(0, -45 * pulse); ctx.lineTo(0, -15 * pulse);
        ctx.moveTo(0, 15 * pulse);  ctx.lineTo(0, 45 * pulse);
        ctx.stroke();

        // Inner locking circle
        ctx.beginPath();
        ctx.arc(0, 0, 8, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(168, 85, 247, 0.4)';
        ctx.fill();
        ctx.stroke();

        // Warning text
        ctx.fillStyle = '#f5f3ff';
        ctx.font = 'bold 9px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('CIBLE VERROUILLÉE', 0, 48);
      }

      // Helper guide tip text
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.font = '8px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      if (!holdCl.locked) {
        ctx.fillText('CHARGEMENT...', 0, -42);
      }
      ctx.restore();
    }

    // Restore the main camera translation context to draw HUD in screen/viewport space
    ctx.restore();

    // Restore top-level performance mode scaling context
    ctx.restore();

    // DRAW DYNAMIC TERMINAL COMBAT LOGS ON SCREEN HUD (Disabled for spatial optimization and aesthetic clarity)
    // Combat logs on-screen drawing has been permanently hidden to avoid wasting screen real estate.
    // Instead, the damage, status, heal, and points numbers are scaled up by 1.6x with high-contrast outlines directly on the battlefield.
  };

  // DRAW UNINITIALIZED PLACEHOLDER SCREEN (A silent, misty woodland glade)
  const renderMenuPlaceholder = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isPerf = performanceConfig.isPerformanceMode();
    const scaleFactor = isPerf ? 0.7 : 1.0;
    const targetW = Math.round(VIEW_WIDTH * scaleFactor);
    const targetH = Math.round(VIEW_HEIGHT * scaleFactor);

    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    ctx.fillStyle = '#050906';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.scale(scaleFactor, scaleFactor);

    // Draw faint concentric biological expansion circles (like tree rings or water ripples)
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.035)';
    ctx.lineWidth = 1;
    for (let r = 100; r < VIEW_WIDTH; r += 140) {
      ctx.beginPath();
      ctx.arc(VIEW_WIDTH / 2, VIEW_HEIGHT / 2, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Centered title & idle indicators
    ctx.fillStyle = '#10b981';
    ctx.font = '500 24px "Inter", sans-serif';
    ctx.textAlign = 'center';
    if (!performanceConfig.isPerformanceMode()) {
      ctx.shadowColor = '#10b981';
      ctx.shadowBlur = 12;
    }
    ctx.fillText('BUG-WAR', VIEW_WIDTH / 2, VIEW_HEIGHT / 2 - 30);

    if (!performanceConfig.isPerformanceMode()) {
      ctx.shadowBlur = 0;
    }
    ctx.fillStyle = '#819383';
    ctx.font = '12px "Inter", sans-serif';
    ctx.fillText('STANDBY // HARMONIZING SWARM AWAKENING PROTOCOLS', VIEW_WIDTH / 2, VIEW_HEIGHT / 2 + 15);

    // Draw standard idle decorative circle in moss green
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 1.5;
    ctx.globalAlpha = 0.25;
    ctx.beginPath();
    ctx.arc(VIEW_WIDTH / 2, VIEW_HEIGHT / 2 + 80, 24 + Math.sin(Date.now() / 600) * 6, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore(); // Restore performance scaling factor
  };

  return (
    <div ref={containerRef} className="relative flex-1 bg-[#050906] overflow-hidden flex items-center justify-center select-none touch-none">
      <canvas
        ref={canvasRef}
        width={VIEW_WIDTH}
        height={VIEW_HEIGHT}
        onMouseDown={handleCanvasMouseDown}
        onMouseMove={handleCanvasMouseMove}
        onMouseUp={handleCanvasMouseUp}
        onContextMenu={(e) => e.preventDefault()}
        className="w-full h-full block cursor-crosshair bg-[#050906] select-none touch-none"
        style={{ 
          touchAction: 'none',
          WebkitTouchCallout: 'none',
          WebkitUserSelect: 'none',
          userSelect: 'none'
        }}
      />

      {/* Bomber Spore Ammo Indicator HUD */}
      <SporeMinesIndicator
        gameStatus={gameStatus}
        bombCount={stateRef.current.fungalBombs.length}
        bombLimit={3 + (upgrades[SwarmType.GRENADE]?.extraBombs ?? 0)}
        language={language}
      />

      {/* Renders starting overlays */}
      <StartMenuOverlay
        gameStatus={gameStatus}
        language={language}
        isDirectivesExpanded={isDirectivesExpanded}
        setIsDirectivesExpanded={setIsDirectivesExpanded}
        isQRPanelExpanded={isQRPanelExpanded}
        setIsQRPanelExpanded={setIsQRPanelExpanded}
        levelText={levelText}
        setLevelText={setLevelText}
        selectedDifficulty={selectedDifficulty}
        setSelectedDifficulty={setSelectedDifficulty}
        onRestart={handleRestartClick}
      />

      {/* Paused Overlay */}
      <PausedOverlay
        gameStatus={gameStatus}
        language={language}
        queenHp={stateRef.current.queenHp}
        queenMaxHp={stateRef.current.queenMaxHp}
        stats={{
          wave: stats.wave,
          dna: stats.dna,
          etherCrystals: stats.etherCrystals,
          enemiesKilled: stats.enemiesKilled,
          score: stats.score,
          timeElapsed: stats.timeElapsed,
        }}
        selectedDifficulty={selectedDifficulty}
        onRestart={handleRestartClick}
        setGameStatus={setGameStatus}
        isMutationOpen={isMutationOpen}
      />

      {/* Game Over Overlay */}
      <GameOverOverlay
        gameStatus={gameStatus}
        language={language}
        stats={{
          wave: stats.wave,
          enemiesKilled: stats.enemiesKilled,
          timeElapsed: stats.timeElapsed,
          score: stats.score,
        }}
        selectedDifficulty={selectedDifficulty}
        onRestart={handleRestartClick}
        hasRevivedThisRun={stateRef.current.hasRevivedThisRun}
        onRevive={handleRevive}
        specialBlocksTotal={stateRef.current.specialBlocksTotal || 0}
        specialBlocksRemaining={stateRef.current.specialBlocksRemaining || 0}
      />

      {/* Starting onboarding mission overlay */}
      {gameStatus === 'PLAYING' && showMissionIntro && (
        <div className="absolute inset-0 bg-black/80 z-45 flex items-center justify-center p-4 backdrop-blur-sm pointer-events-auto animate-fade-in font-mono">
          <div className="bg-[#0b120d]/95 border-2 border-emerald-500/30 rounded-2xl p-6 sm:p-7 max-w-md w-full text-center shadow-[0_0_40px_rgba(16,185,129,0.2)] relative overflow-hidden flex flex-col justify-between">
            {/* Ambient bio-grid background pattern decoration */}
            <div className="absolute inset-0 bg-radial-gradient from-emerald-900/5 via-transparent to-transparent pointer-events-none" />
            
            {/* Constant top border glow */}
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-500 via-teal-500 to-purple-500 animate-pulse" />
            
            {/* Compact skip & index bar */}
            <div className="flex justify-between items-center mb-4 relative z-10 animate-fade-in">
              <span className="text-emerald-400 font-mono text-[9px] font-bold tracking-widest uppercase bg-emerald-950/40 px-3 py-1 rounded-full border border-emerald-500/10">
                {language === 'FR' ? `GUIDE DE SURVIE • ${onboardingStep}/3` : `SURVIVAL GUIDE • ${onboardingStep}/3`}
              </span>
              <button 
                onClick={() => {
                  setShowMissionIntro(false);
                  setOnboardingStep(1);
                }}
                className="text-zinc-500 hover:text-emerald-400 transition-colors text-[9px] tracking-wider uppercase font-extrabold cursor-pointer border border-zinc-800/65 hover:border-emerald-500/30 bg-black/45 px-2.5 py-1 rounded-md"
              >
                {language === 'FR' ? 'PASSER' : 'SKIP'}
              </button>
            </div>

            {/* Stepper Content render logic */}
            <div className="relative z-10 flex-grow py-1">
              {onboardingStep === 1 && (
                <div className="animate-fade-in space-y-4 font-mono">
                  {/* Step Title Header */}
                  <div>
                    <h3 className="text-xs sm:text-sm font-black text-emerald-400 tracking-wider uppercase leading-none mb-1 text-center">
                      {language === 'FR' ? '1. DÉPLACEMENT & ZOOM' : '1. MOVEMENT & ZOOM'}
                    </h3>
                    <p className="text-[10px] text-zinc-400 text-center">
                      {language === 'FR' ? "Prenez en main les commandes motrices de la ruche" : "Command the hive's motor locomotion parameters"}
                    </p>
                  </div>

                  {/* High Quality Minimalist Drawing/Visual representation */}
                  <div className="bg-zinc-950/50 border border-emerald-950/30 rounded-xl p-3 flex flex-col items-center justify-center relative overflow-hidden aspect-[16/8]">
                    {/* Fake battlefield movement grid overlay */}
                    <div className="absolute inset-0 opacity-15 divide-x divide-y divide-zinc-800 pointer-events-none" style={{ backgroundImage: 'radial-gradient(#10b981 1px, transparent 1px)', backgroundSize: '16px 16px' }} />
                    
                    {/* Animated Cursor Touch indicator */}
                    <div className="absolute flex flex-col items-center justify-center top-1/2 left-2/3 -translate-x-1/2 -translate-y-1/2 animate-pulse">
                      <div className="animate-ping absolute inline-flex h-8 w-8 rounded-full bg-emerald-500/30" />
                      <MousePointer className="w-5 h-5 text-emerald-400 drop-shadow-[0_0_8px_rgba(16,185,129,0.7)] transform rotate-12" />
                      <span className="text-[7.5px] font-bold text-emerald-300 font-mono tracking-wide uppercase bg-black/80 border border-emerald-500/20 px-1 py-0.5 rounded mt-3">
                        {language === 'FR' ? 'CLIC / TOUCHER' : 'CLICK / TAP'}
                      </span>
                    </div>

                    {/* Simple insect icon with visual path line to click site */}
                    <div className="absolute top-1/3 left-1/4 -translate-y-1/2 flex flex-col items-center">
                      <div className="w-5 h-5 rounded-full bg-emerald-950 border border-emerald-400 flex items-center justify-center animate-bounce text-[9px]">
                        🐜
                      </div>
                      <span className="text-[7px] text-zinc-500 uppercase tracking-tighter mt-1">{language === 'FR' ? 'Unité' : 'Bug'}</span>
                    </div>

                    {/* Dotted target projection line */}
                    <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-40">
                      <line x1="28%" y1="33%" x2="63%" y2="50%" stroke="#10b981" strokeWidth="1.5" strokeDasharray="4 4" />
                    </svg>

                    {/* Zoom Icon with floating overlay */}
                    <div className="absolute top-2 left-2 border border-emerald-500/10 bg-emerald-950/20 rounded p-1 flex items-center gap-1">
                      <span className="text-[8.5px] text-zinc-300 font-bold uppercase">🔎 Zoom : Z</span>
                    </div>
                  </div>

                  {/* Bullet points explaining items */}
                  <div className="space-y-2.5 text-left text-[11px] text-zinc-300 leading-snug font-mono">
                    <div className="flex items-start space-x-2">
                      <span className="text-emerald-400 shrink-0 mt-0.5">•</span>
                      <div>
                        <strong className="text-zinc-100">{language === 'FR' ? "Déplacement" : "Movement"}:</strong>{' '}
                        {language === 'FR' ? "Cliquez sur le terrain pour déplacer vos unités d'insectes." : "Click or tap on the field to move your insect units there."}
                      </div>
                    </div>
                    <div className="flex items-start space-x-2">
                      <span className="text-emerald-400 shrink-0 mt-0.5">•</span>
                      <div>
                        <strong className="text-zinc-100">{language === 'FR' ? "Sélecteur d'unité" : "Swarm Selection"}:</strong>{' '}
                        {language === 'FR' ? "Cliquez sur le menu du bas pour choisir une classe (SMG, Sniper...) ou le groupe entier." : "Use selectors at the bottom to control a sub-class or the entire group."}
                      </div>
                    </div>
                    <div className="flex items-start space-x-2">
                      <span className="text-emerald-400 shrink-0 mt-0.5">•</span>
                      <div>
                        <strong className="text-zinc-100">{language === 'FR' ? "Zoom Caméra" : "Zoom Camera"}:</strong>{' '}
                        {language === 'FR' ? "Cliquez sur les boutons de loupe à l'écran pour modifier la caméra (Détail, Secteur ou Global)." : "Tap the magnifying glass buttons on-screen to adjust camera view."}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {onboardingStep === 2 && (
                <div className="animate-fade-in space-y-4 font-mono">
                  {/* Step Title Header */}
                  <div>
                    <h3 className="text-xs sm:text-sm font-black text-amber-400 tracking-wider uppercase leading-none mb-1 text-center">
                      {language === 'FR' ? '2. ÉVOLUTION, DASH & BOMBES' : '2. MUTATIONS, DASH & BIO-BOMBS'}
                    </h3>
                    <p className="text-[10px] text-zinc-400 text-center">
                      {language === 'FR' ? "Mutez l'essaim, esquivez avec style et pilonnez l'ennemi" : "Spend DNA to mutate, perform tactical dashes, and strike targets"}
                    </p>
                  </div>

                  {/* Visual block */}
                  <div className="bg-zinc-950/50 border border-amber-900/30 rounded-xl p-3 flex items-center justify-around relative aspect-[16/8]">
                    {/* Visual DNA upgrade block representation */}
                    <div className="flex flex-col items-center bg-black/60 border border-emerald-500/20 rounded-lg p-2 animate-pulse">
                      <span className="text-xl">🧬</span>
                      <span className="text-[8px] font-bold text-emerald-400 tracking-wider font-mono mt-1 uppercase">GÉNÔME (G)</span>
                      <span className="text-[7.5px] text-zinc-400 text-center leading-tight mt-0.5">{language === 'FR' ? 'Mutations\nStatistiques' : 'Mutate\nStats'}</span>
                    </div>

                    {/* VS connector */}
                    <div className="text-zinc-500 text-[10px] font-mono uppercase tracking-widest">⚡</div>

                    {/* Visual holding click spore mine bomb deployment */}
                    <div className="flex flex-col items-center bg-black/60 border border-red-500/20 rounded-lg p-2">
                      <span className="text-xl">💣</span>
                      <span className="text-[8px] font-bold text-red-400 tracking-wide font-mono mt-1 uppercase">SPORES (HOLD)</span>
                      <span className="text-[7.5px] text-zinc-400 text-center leading-tight mt-0.5">{language === 'FR' ? 'Clic Continu\n= Pose de bombe' : 'Continuous Hold\n= Deploy bomb'}</span>
                    </div>
                  </div>

                  {/* Explanatory bullet steps */}
                  <div className="space-y-2 text-left text-[11px] text-zinc-300 leading-snug font-mono">
                    <div className="flex items-start space-x-2">
                      <span className="text-amber-400 shrink-0 mt-0.5">•</span>
                      <div>
                        <strong className="text-zinc-100">{language === 'FR' ? "Génome mutations" : "Genome menu"}:</strong>{' '}
                        {language === 'FR' ? "Cliquez sur [GÉNÔME / ADN] pour augmenter vos statistiques grâce à l'ADN collectifié." : "Click the top-right [GENOME / DNA] button to spend resources mutating your hive abilities."}
                      </div>
                    </div>
                    <div className="flex items-start space-x-2">
                      <span className="text-amber-400 shrink-0 mt-0.5">•</span>
                      <div>
                        <strong className="text-zinc-100">{language === 'FR' ? "Dash d'esquive" : "Tactical Dash"}:</strong>{' '}
                        {language === 'FR' ? "Double-cliquez n'importe où pour faire dasher l'essaim. Attention, chaque dash consomme une fraction d'ADN (70% par défaut, réductible via Génome)." : "Double-click anywhere to dash. Dashing consumes a percentage of your DNA pool (70% by default, reducible via Genome upgrades)."}
                      </div>
                    </div>
                    <div className="flex items-start space-x-2">
                      <span className="text-amber-400 shrink-0 mt-0.5">•</span>
                      <div>
                        <strong className="text-zinc-100">{language === 'FR' ? "Bombes de Spores" : "Spore bombs"}:</strong>{' '}
                        {language === 'FR' ? "Sélectionnez l'unité Spores, puis maintenez le clic pour que le Spore se déplace et aille poser une bombe bio-organique." : "Select the Spore subclass and hold down your click, the Spore unit will head there and spawn a bio-organic bomb."}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {onboardingStep === 3 && (
                <div className="animate-fade-in space-y-4 font-mono">
                  {/* Step Title Header */}
                  <div>
                    <h3 className="text-xs sm:text-sm font-black text-purple-400 tracking-wider uppercase leading-none mb-1 text-center">
                      {language === 'FR' ? '3. OBJECTIFS, CAMOUFLAGE & SURVIE' : '3. GOALS, STEALTH & SURVIVAL'}
                    </h3>
                    <p className="text-[10px] text-zinc-400 text-center">
                      {language === 'FR' ? "Tirez parti du terrain et accomplissez le protocole" : "Take tactical advantage of the map layout to triumph"}
                    </p>
                  </div>

                  {/* Glowing Ether Block Visual Target Onboarding */}
                  <div className="flex flex-col items-center justify-center py-1.5 bg-purple-950/20 rounded-xl border border-purple-500/10 relative overflow-hidden aspect-[16/7.5]">
                    <div className="absolute inset-0 bg-radial-gradient from-purple-500/5 to-transparent pointer-events-none" />
                    <EtherBlockVisual size={60} />
                    <span className="text-[8px] font-black text-purple-400 font-mono tracking-widest uppercase mt-1 animate-pulse">
                      {language === 'FR' ? '🔮 CRISTAL D\'ÉTHER (A BRISER)' : '🔮 ETHER CRYSTAL (DESTROY TO GAIN)'}
                    </span>
                  </div>

                  {/* Bullet points explaining items */}
                  <div className="space-y-2.5 text-left text-[11px] text-zinc-300 leading-snug font-mono">
                    <div className="flex items-start space-x-2">
                      <span className="text-purple-400 shrink-0 mt-0.5">•</span>
                      <div>
                        <strong className="text-zinc-100">{language === 'FR' ? "But ultime" : "Ultimate Objective"}:</strong>{' '}
                        {language === 'FR' ? `Cherchez et détruisez les ${stateRef.current.specialBlocksTotal || 6} cristaux d'Éther violets du labyrinthe en gardant la Reine en vie !` : `Find and crush the ${stateRef.current.specialBlocksTotal || 6} purple crystals across the QR-Maze while keeping the Queen alive !`}
                      </div>
                    </div>
                    <div className="flex items-start space-x-2">
                      <span className="text-purple-400 shrink-0 mt-0.5">•</span>
                      <div>
                        <strong className="text-zinc-100">{language === 'FR' ? "Régénération & Camouflage" : "Regeneration & Stealth"}:</strong>{' '}
                        {language === 'FR' ? "À tous les coins de la carte se trouve un oasis de régénération. De plus, vos insectes sont invisibles et cachés des ennemis dans les buissons de mousse ainsi que dans l'oasis !" : "Each of the four corners of the map holds a regeneration oasis. Additionally, your forces are hidden/invisible to enemies inside green moss bushes or oases!"}
                      </div>
                    </div>
                    <div className="flex items-start space-x-2">
                      <span className="text-purple-400 shrink-0 mt-0.5">•</span>
                      <div>
                        <strong className="text-zinc-100">{language === 'FR' ? "Menace des Saisons" : "Seasons & Waves"}:</strong>{' '}
                        {language === 'FR' ? "Les parasites de l'invasion se multiplient et deviennent plus robustes à chaque saison de combat (vague)." : "Enemy parasites grow sturdier and level up with every passing season."}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Pagination & Footer actions block */}
            <div className="border-t border-emerald-950/45 mt-5 pt-4 relative z-10 flex flex-col space-y-3">
              <div className="flex justify-between items-center px-1">
                {/* Back step trigger */}
                {onboardingStep > 1 ? (
                  <button
                    onClick={() => setOnboardingStep(prev => prev - 1)}
                    className="flex items-center space-x-1 py-1 px-2.5 rounded-lg border border-zinc-700/60 hover:border-emerald-500/20 text-zinc-300 hover:text-white text-[9.5px] font-bold tracking-wider uppercase transition-all cursor-pointer bg-zinc-900/40 active:scale-95 duration-100"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span>{language === 'FR' ? 'RETOUR' : 'BACK'}</span>
                  </button>
                ) : (
                  <div className="w-16" /> /* spacer */
                )}

                {/* Progress Indicators dots */}
                <div className="flex items-center space-x-2">
                  {[1, 2, 3].map(step => (
                    <button
                      key={step}
                      onClick={() => setOnboardingStep(step)}
                      title={language === 'FR' ? `Étape ${step}` : `Step ${step}`}
                      className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                        step === onboardingStep 
                          ? 'w-6 bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.7)]' 
                          : 'w-2 bg-zinc-700 hover:bg-zinc-500'
                      }`}
                    />
                  ))}
                </div>

                {/* Next Step trigger */}
                {onboardingStep < 3 ? (
                  <button
                    onClick={() => setOnboardingStep(prev => prev + 1)}
                    className="flex items-center space-x-1 py-1 px-2.5 bg-emerald-900/35 hover:bg-emerald-900/55 border border-emerald-500/35 text-emerald-300 hover:text-emerald-250 text-[9.5px] font-bold tracking-wider uppercase transition-all cursor-pointer rounded-lg active:scale-95 duration-100"
                  >
                    <span>{language === 'FR' ? 'SUIVANT' : 'NEXT'}</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      setShowMissionIntro(false);
                      setOnboardingStep(1);
                    }}
                    className="flex items-center space-x-1.5 py-1 px-3 bg-emerald-600 hover:bg-emerald-500 animate-pulse border border-emerald-400/40 text-white text-[9.5px] font-extrabold tracking-widest uppercase rounded-lg shadow-[0_3px_12px_rgba(16,185,129,0.3)] hover:shadow-[0_4px_20px_rgba(16,185,129,0.55)] transition-all cursor-pointer transform active:scale-95 duration-100"
                  >
                    <span>{language === 'FR' ? 'C\'EST PARTI !' : 'LET\'S GO!'}</span>
                    <Sparkles className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Informational keytip helper at bottom */}
              <div className="text-[8px] text-zinc-500 text-center tracking-wide mt-1 select-none font-mono">
                {language === 'FR' ? "ASTUCE : Appuyez sur ESPACE ou ENTREE pour naviguer rapidement" : "QUICK TIP: Press SPACE or ENTER keys to quickly flip steps"}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
