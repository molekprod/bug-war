/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import Header from './components/Header';
import MutationPanel from './components/MutationPanel';
import GameCanvas from './components/GameCanvas';
import Footer from './components/Footer';
import { SwarmType, GameStats, Insect, Upgrades, DifficultyType } from './types';
import { Sparkles, ShieldCheck } from 'lucide-react';
import { gameAudio } from './utils/gameAudio';

const INITIAL_UPGRADES: Upgrades = {
  [SwarmType.SMG]: { hp: 0, damage: 0, cooldown: 0, range: 0 },
  [SwarmType.SHOTGUN]: { hp: 0, damage: 0, cooldown: 0, range: 0 },
  [SwarmType.SNIPER]: { hp: 0, damage: 0, cooldown: 0, range: 0 },
  [SwarmType.GRENADE]: { hp: 0, damage: 0, cooldown: 0, range: 0, extraBombs: 0, explosionRadius: 0 },
  [SwarmType.QUEEN]: { hp: 0, damage: 0, cooldown: 0, range: 0 },
  general: {
    queenHp: 0,
    queenSpeed: 0,
    larvaeCap: 0,
    oasisHeal: 0,
    queenAttack: 0,
  },
  ether: {
    shield: 0,
    parasiticide: 0,
    dnaBonus: 0,
    magnet: 0,
    dashCost: 0,
  }
} as any;

export default function App() {
  const [selectedSwarm, setSelectedSwarm] = useState<SwarmType | 'ALL'>('ALL');
  const [gameStatus, setGameStatus] = useState<'MENU' | 'PLAYING' | 'PAUSED' | 'GAMEOVER'>('MENU');

  // Share mutation panel state
  const [isMutationOpen, setIsMutationOpen] = useState(false);

  // Synchronize gameStatus with isMutationOpen state safely via separate effect
  useEffect(() => {
    if (isMutationOpen) {
      setGameStatus(currentStatus => {
        if (currentStatus === 'PLAYING') {
          return 'PAUSED';
        }
        return currentStatus;
      });
    } else {
      setGameStatus(currentStatus => {
        if (currentStatus === 'PAUSED') {
          return 'PLAYING';
        }
        return currentStatus;
      });
    }
  }, [isMutationOpen]);

  // Evolution levels state
  const [upgrades, setUpgrades] = useState<Upgrades>(INITIAL_UPGRADES);

  // Camera zoom state lifted
  const [cameraZoom, setCameraZoom] = useState<1.0 | 0.65 | 0.38>(0.38);

  // Health and stats monitoring
  const [queenHp, setQueenHp] = useState(1000);
  const [queenMaxHp, setQueenMaxHp] = useState(1000);
  const [isHudHidden, setIsHudHidden] = useState(false);

  const [stats, setStats] = useState<GameStats>({
    score: 0,
    wave: 1,
    dna: 0,
    timeElapsed: 0,
    enemiesKilled: 0,
    gameStatus: 'MENU',
    larvae: 15,
    maxLarvae: 15,
    etherCrystals: 0,
    specialBlocksTotal: 0,
    specialBlocksRemaining: 0,
    hasWonConquest: false,
  });

  // Track headcount list of alive insects (updated from the game loop occasionally)
  const [insectsList, setInsectsList] = useState<Insect[]>([]);

  // Action hook to buy/incubate larvae
  const buyLarvaRef = useRef<() => void>(() => {});
  const handleBuyLarva = () => {
    buyLarvaRef.current();
  };

  // Action hook to handle upgrades verified by the physics engine
  const buyUpgradeRef = useRef<(category: SwarmType | 'general', field: string, cost: number) => boolean>(() => false);

  // Periodically read live headcount from stateRef in canvas - or let's maintain a simple sync hook
  const handleQueenHpChange = (hp: number, maxHp: number) => {
    setQueenHp(hp);
    setQueenMaxHp(maxHp);
  };

  // Keyboard shortcut command listeners
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if ((gameStatus === 'PLAYING' || gameStatus === 'PAUSED') && (key === 'escape' || key === 'p')) {
        e.preventDefault();
        if (isMutationOpen) {
          setIsMutationOpen(false);
        } else {
          setGameStatus(prev => prev === 'PLAYING' ? 'PAUSED' : 'PLAYING');
        }
        gameAudio.playUpgrade();
        return;
      }

      // Allow toggling G even if paused, especially if the mutation panel is currently open
      if (key === 'g') {
        if (gameStatus === 'PLAYING' || isMutationOpen) {
          setIsMutationOpen(prev => !prev);
          return;
        }
      }

      // Hide or show HUD using Case Insensitive "H" hotkey
      if (key === 'h') {
        if (gameStatus === 'PLAYING' || gameStatus === 'PAUSED') {
          setIsHudHidden(prev => !prev);
          gameAudio.playUpgrade();
          return;
        }
      }

      if (gameStatus !== 'PLAYING') return;

      const keyVal = e.key;
      if (keyVal === '1') setSelectedSwarm('ALL');
      else if (keyVal === '2') setSelectedSwarm(SwarmType.SMG);
      else if (keyVal === '3') setSelectedSwarm(SwarmType.SHOTGUN);
      else if (keyVal === '4') setSelectedSwarm(SwarmType.SNIPER);
      else if (keyVal === '5') setSelectedSwarm(SwarmType.GRENADE);
      else if (keyVal === '6') setSelectedSwarm(SwarmType.QUEEN);
      else if (key.toLowerCase() === 'r') {
        // Quick Reset
        handleRestart();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameStatus, isMutationOpen, isHudHidden]);

  // Handle purchases
  const handleUpgrade = (category: SwarmType | 'general' | 'ether', field: string, cost: number) => {
    if (buyUpgradeRef.current(category, field, cost)) {
      gameAudio.playUpgrade();
      setUpgrades(prev => {
        const catObj = (prev as any)[category];
        const currentVal = catObj ? catObj[field] ?? 0 : 0;
        return {
          ...prev,
          [category]: {
            ...catObj,
            [field]: currentVal + 1,
          }
        };
      });
    }
  };

  const handleRestart = (diff: DifficultyType = 'MOYEN') => {
    setIsMutationOpen(false);
    setUpgrades(INITIAL_UPGRADES);

    let startDna = 100;
    let startLarvae = 15;
    if (diff === 'DUR') {
      startDna = 50;
      startLarvae = 12;
    } else if (diff === 'IMPOSSIBLE') {
      startDna = 0;
      startLarvae = 8;
    }

    setStats({
      score: 0,
      wave: 1,
      dna: startDna,
      timeElapsed: 0,
      enemiesKilled: 0,
      gameStatus: 'PLAYING',
      larvae: startLarvae,
      maxLarvae: startLarvae,
      difficulty: diff,
      etherCrystals: 0,
      specialBlocksTotal: 0,
      specialBlocksRemaining: 0,
      hasWonConquest: false,
    });
    setGameStatus('PLAYING');
  };

  return (
    <div className="h-screen w-screen bg-[#070c09] text-zinc-400 font-sans flex flex-col overflow-hidden select-none relative">
      {/* 1. Main interactive full-screen gameplay layer */}
      <div className="flex-1 w-full h-full relative overflow-hidden flex flex-col">
        <GameCanvas
          selectedSwarm={selectedSwarm}
          setSelectedSwarm={setSelectedSwarm}
          gameStatus={gameStatus}
          setGameStatus={setGameStatus}
          stats={stats}
          setStats={setStats}
          upgrades={upgrades}
          onQueenHp={handleQueenHpChange}
          onInsectsChange={setInsectsList}
          registerBuyLarva={(fn) => { buyLarvaRef.current = fn; }}
          registerBuyUpgrade={(fn) => { buyUpgradeRef.current = fn; }}
          onRestart={handleRestart}
          isMutationOpen={isMutationOpen}
          isHudHidden={isHudHidden}
          cameraZoom={cameraZoom}
          setCameraZoom={setCameraZoom}
        />
      </div>

      {/* 2. Floating overlays: minimalist HUD & Control Modules */}
      <Header
        queenHp={queenHp}
        queenMaxHp={queenMaxHp}
        wave={stats.wave}
        timeElapsed={stats.timeElapsed}
        gameStatus={gameStatus}
        larvae={stats.larvae}
        maxLarvae={stats.maxLarvae}
        dna={stats.dna}
        isMutationOpen={isMutationOpen}
        setIsMutationOpen={setIsMutationOpen}
        difficulty={stats.difficulty}
        etherCrystals={stats.etherCrystals}
        specialBlocksRemaining={stats.specialBlocksRemaining}
        specialBlocksTotal={stats.specialBlocksTotal}
        onTogglePause={() => setGameStatus(prev => prev === 'PLAYING' ? 'PAUSED' : 'PLAYING')}
        queenInOasis={stats.queenInOasis}
        nextWaveTime={stats.nextWaveTime}
        isHudHidden={isHudHidden}
        setIsHudHidden={setIsHudHidden}
        cameraZoom={cameraZoom}
        setCameraZoom={setCameraZoom}
      />

      <MutationPanel
        isOpen={isMutationOpen}
        setIsOpen={setIsMutationOpen}
        upgrades={upgrades}
        onUpgrade={handleUpgrade}
        selectedSwarm={selectedSwarm}
        setSelectedSwarm={setSelectedSwarm}
        dna={stats.dna}
        etherCrystals={stats.etherCrystals}
        wave={stats.wave}
        gameStatus={gameStatus}
        larvae={stats.larvae}
        maxLarvae={stats.maxLarvae}
        onBuyLarva={handleBuyLarva}
        specialBlocksRemaining={stats.specialBlocksRemaining}
        specialBlocksTotal={stats.specialBlocksTotal}
        difficulty={stats.difficulty}
      />

      <Footer
        selectedSwarm={selectedSwarm}
        setSelectedSwarm={setSelectedSwarm}
        dna={stats.dna}
        gameStatus={gameStatus}
        onRestart={handleRestart}
        insectsList={insectsList}
        queenHp={queenHp}
        queenMaxHp={queenMaxHp}
        upgrades={upgrades}
      />
    </div>
  );
}
