/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { DifficultyType } from '../types';
import { gameAudio } from '../utils/gameAudio';
import { AdsterraBanner } from './AdsterraBanner';

interface PausedOverlayProps {
  gameStatus: 'MENU' | 'PLAYING' | 'PAUSED' | 'GAMEOVER';
  language: 'FR' | 'EN';
  queenHp: number;
  queenMaxHp: number;
  stats: {
    wave: number;
    dna: number;
    etherCrystals: number;
    enemiesKilled: number;
    score: number;
    timeElapsed: number;
  };
  selectedDifficulty: DifficultyType;
  onRestart: (diff: DifficultyType) => void;
  setGameStatus: (status: 'MENU' | 'PLAYING' | 'PAUSED' | 'GAMEOVER') => void;
  isMutationOpen?: boolean;
}

export function PausedOverlay({
  gameStatus,
  language,
  queenHp,
  queenMaxHp,
  stats,
  selectedDifficulty,
  onRestart,
  setGameStatus,
  isMutationOpen,
}: PausedOverlayProps) {
  if (gameStatus !== 'PAUSED' || isMutationOpen) {
    return null;
  }

  return (
    <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center px-4 text-center z-50 pointer-events-auto backdrop-blur-sm">
      <div className="w-12 h-12 border border-[#ffe066]/35 rounded-full flex items-center justify-center text-[#ffea73] bg-[#78350f]/20 mb-4 shadow-[0_0_15px_#f59e0b]">
        <span className="text-xl font-bold font-mono">II</span>
      </div>
      <span className="text-amber-400 uppercase tracking-widest text-[9px] font-bold font-mono px-3 py-1 bg-amber-950/40 rounded-full border border-amber-800/10 mb-3">
        {language === 'FR' ? 'BIOME EN STASE' : 'BIOME IN STASIS'}
      </span>
      <h2 className="text-3xl font-extrabold tracking-tight text-white mb-2">
        {language === 'FR' ? 'PARTIE EN PAUSE' : 'GAME PAUSED'}
      </h2>
      <p className="text-xs max-w-sm text-zinc-400 mb-6 leading-relaxed">
        {language === 'FR' 
          ? "Le flux d'invasion et le cycle d'incubation génétique sont temporairement suspendus. Prenez le temps de revoir vos contrôles tactiques." 
          : "The locust invasion forces and genetic incubation cycles are temporarily frozen. Check your tactical command deck below."}
      </p>

      <div className="grid grid-cols-2 gap-4 bg-[#050805]/95 border border-emerald-955/45 p-4 rounded-xl max-w-xs mb-6 text-left font-mono text-[11px] shadow-xl">
        <div>
          <span className="text-zinc-500 text-[9px] block uppercase">
            {language === 'FR' ? 'Saison Courante' : 'Current Season'}
          </span>
          <span className="text-sm text-white font-bold">{stats.wave} {language === 'FR' ? 'Saisons' : 'Seasons'}</span>
        </div>
        <div>
          <span className="text-zinc-500 text-[9px] block uppercase font-mono">
            {language === 'FR' ? 'Santé de la Reine' : 'Queen Health'}
          </span>
          <span className="text-sm text-emerald-400 font-extrabold font-mono">
            {queenHp} / {queenMaxHp} HP
          </span>
        </div>
        <div>
          <span className="text-zinc-500 text-[9px] block uppercase font-mono">
            {language === 'FR' ? "Grains d'ADN" : "DNA Seeds"}
          </span>
          <span className="text-sm text-amber-400 font-bold">{stats.dna} 🧬</span>
        </div>
        <div>
          <span className="text-zinc-500 text-[9px] block uppercase font-mono">
            {language === 'FR' ? 'Cristaux Éther' : 'Ether Crystals'}
          </span>
          <span className="text-sm text-purple-400 font-bold">{stats.etherCrystals} 🔮</span>
        </div>
      </div>

      <div className="bg-[#040704]/95 border border-emerald-955/20 p-3 rounded-lg text-left w-full max-w-xs mb-6 space-y-1.5 text-[10px] text-zinc-500">
        <span className="font-bold text-emerald-400 font-mono block uppercase tracking-wider text-[8px] border-b border-emerald-950/30 pb-1">
          {language === 'FR' ? 'PANEL DES CONTRÔLES TACTIQUES :' : 'TACTICAL CONTROLS PANEL:'}
        </span>
        <div className="flex justify-between">
          <span className="text-zinc-400">
            {language === 'FR' ? '• Sélectionner les Essaims' : '• Select Swarm Cohorts'}
          </span>
          <span className="text-emerald-400 font-semibold">[1] - [6]</span>
        </div>
        <div className="flex justify-between">
          <span className="text-zinc-400">
            {language === 'FR' ? '• Cibler et Déplacer la Meute' : '• Relocate & Target Group'}
          </span>
          <span className="text-emerald-400 font-semibold">
            {language === 'FR' ? '[Clic Gauche]' : '[Left Click]'}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-zinc-400">
            {language === 'FR' ? '• Viser un Œuf-Mine Spore' : '• Aim spore-grenade mine'}
          </span>
          <span className="text-emerald-400 font-semibold">
            {language === 'FR' ? '[Maintenir Clic]' : '[Hold Click]'}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-zinc-400">
            {language === 'FR' ? "• Ouvrir l'Évolution Génome" : '• Open Genome Upgrades'}
          </span>
          <span className="text-emerald-400 font-semibold">[G]</span>
        </div>
        <div className="flex justify-between">
          <span className="text-zinc-400">
            {language === 'FR' ? '• Relancer / Reprendre' : '• Pause / Resume'}
          </span>
          <span className="text-emerald-400 font-semibold">[Esc] / [P]</span>
        </div>
      </div>

      <div className="flex flex-col gap-2 w-full max-w-xs">
        <button
          onClick={() => {
            setGameStatus('PLAYING');
            gameAudio.playUpgrade();
          }}
          className="w-full py-2.5 bg-emerald-700 hover:bg-emerald-600 border border-emerald-500/20 text-white font-bold tracking-widest uppercase text-[9px] rounded-full shadow-[0_4px_15px_rgba(16,185,129,0.3)] transition-all transform hover:scale-[1.02] cursor-pointer"
        >
          {language === 'FR' ? 'REPRENDRE LA SURVIE' : 'RESUME CHALLENGE'}
        </button>
        <button
          onClick={() => {
            onRestart(selectedDifficulty);
            gameAudio.playUpgrade();
          }}
          className="w-full py-2.5 bg-[#5b21b6] hover:bg-[#6d28d9] border border-purple-500/20 text-white font-bold tracking-widest uppercase text-[9px] rounded-full shadow-[0_4px_15px_rgba(139,92,246,0.3)] transition-all transform hover:scale-[1.02] cursor-pointer"
        >
          {language === 'FR' ? 'RECOMMENCER CETTE ARÈNE' : 'RESTART CURRENT ARENA'}
        </button>
        <button
          onClick={() => {
            setGameStatus('MENU');
            gameAudio.playUpgrade();
          }}
          className="w-full py-1.5 bg-zinc-950 hover:bg-zinc-900 border border-zinc-800 text-zinc-500 hover:text-zinc-300 font-bold tracking-wider uppercase text-[8px] rounded-full transition-all cursor-pointer"
        >
          {language === 'FR' ? 'RETOURNER AU MENU' : 'RETURN TO MAIN MENU'}
        </button>
      </div>

      <div className="w-full max-w-xs mt-3">
        <AdsterraBanner placement="PAUSED_OVERLAY" language={language} />
      </div>
    </div>
  );
}
