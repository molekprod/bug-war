/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Shield, Volume2, VolumeX, Globe, Eye, EyeOff, Zap, ZapOff } from 'lucide-react';
import { gameAudio } from '../utils/gameAudio';
import { useLanguage } from '../utils/LanguageContext';
import { performanceConfig } from '../utils/performanceConfig';

interface HeaderProps {
  queenHp: number;
  queenMaxHp: number;
  wave: number;
  timeElapsed: number;
  gameStatus: 'MENU' | 'PLAYING' | 'PAUSED' | 'GAMEOVER';
  larvae: number;
  maxLarvae: number;
  dna: number;
  isMutationOpen: boolean;
  setIsMutationOpen: (open: boolean) => void;
  difficulty?: 'MOYEN' | 'DUR' | 'IMPOSSIBLE';
  etherCrystals?: number;
  specialBlocksRemaining?: number;
  specialBlocksTotal?: number;
  onTogglePause?: () => void;
  queenInOasis?: boolean;
  nextWaveTime?: number;
  isHudHidden?: boolean;
  setIsHudHidden?: (hidden: boolean) => void;
  cameraZoom?: 1.0 | 0.65 | 0.38;
  setCameraZoom?: React.Dispatch<React.SetStateAction<1.0 | 0.65 | 0.38>>;
}

export default function Header({
  queenHp,
  queenMaxHp,
  wave,
  timeElapsed,
  gameStatus,
  larvae,
  maxLarvae,
  dna,
  isMutationOpen,
  setIsMutationOpen,
  difficulty,
  etherCrystals = 0,
  specialBlocksRemaining = 0,
  specialBlocksTotal = 0,
  onTogglePause,
  queenInOasis = false,
  nextWaveTime = 60,
  isHudHidden = false,
  setIsHudHidden,
  cameraZoom,
  setCameraZoom,
}: HeaderProps) {
  const [isMuted, setIsMuted] = useState(gameAudio.isMuted());
  const [isPerf, setIsPerf] = useState(performanceConfig.isPerformanceMode());
  const { language, toggleLanguage, t } = useLanguage();

  const toggleMute = () => {
    const nextVal = !isMuted;
    gameAudio.setMuted(nextVal);
    setIsMuted(nextVal);
  };

  const togglePerf = () => {
    const nextVal = !isPerf;
    performanceConfig.setPerformanceMode(nextVal);
    setIsPerf(nextVal);
  };

  // Calculate next swarm timer (60s / 1:00 waves)
  const defaultWaveDur = 60;
  const waveCountdown = (gameStatus === 'PLAYING' || gameStatus === 'PAUSED')
    ? (nextWaveTime !== undefined ? nextWaveTime : Math.max(0, defaultWaveDur - (timeElapsed % defaultWaveDur)))
    : defaultWaveDur;
  const minutes = Math.floor(waveCountdown / 60);
  const seconds = Math.floor(waveCountdown % 60);
  const formattedCountdown = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

  if (gameStatus !== 'PLAYING' && gameStatus !== 'PAUSED') return null;

  if (isHudHidden) {
    return (
      <>
        {/* Compact Toggle Button to Restore HUD on the Top-Left of the screen */}
        <div className="absolute top-2 sm:top-3 left-2 sm:left-4 z-30 pointer-events-auto">
          <button
            onClick={() => setIsHudHidden?.(false)}
            title={language === 'FR' ? "Afficher l'interface (H)" : "Show HUD (H)"}
            className="flex items-center space-x-1.5 border border-emerald-500/20 bg-[#080c09]/95 text-emerald-400 hover:text-emerald-300 px-2 sm:px-2.5 py-1.5 rounded-full text-[10px] font-mono font-bold shadow-[0_4px_10px_rgba(0,0,0,0.6)] cursor-pointer hover:bg-emerald-950/40 transition-all select-none animate-fade-in"
          >
            <Eye className="w-3.5 h-3.5 text-emerald-400" />
            <span className="text-[8.5px] uppercase tracking-wider">{language === 'FR' ? 'AFFICHER' : 'SHOW HUD'}</span>
          </button>
        </div>

        {/* Compact Floating Textless HUD on the Top-Right of the screen (styled as a thin horizontal capsule to prevent overlapping zoom controls below) */}
        <div className="absolute top-2 sm:top-3 right-2 sm:right-4 z-25 bg-[#080c09]/95 border border-emerald-950/50 backdrop-blur-md px-3 sm:px-4 py-1.5 sm:py-2 rounded-full flex flex-row items-center gap-3 sm:gap-4 shadow-[0_4px_12px_rgba(0,0,0,0.6)] text-[10.5px] sm:text-xs select-none animate-fade-in pointer-events-auto">
          {/* DNA Block - Interactive toggle for the Hive Genome panel */}
          <button
            onClick={() => setIsMutationOpen(!isMutationOpen)}
            title={language === 'FR' ? "Ouvrir le Génome de la Ruche (G)" : "Open Hive Genome (G)"}
            className={`flex items-center space-x-1 font-bold transition-all duration-200 cursor-pointer active:scale-95 ${
              isMutationOpen
                ? 'text-emerald-400 hover:text-emerald-300 scale-105 filter drop-shadow-[0_0_5px_rgba(16,185,129,0.5)]'
                : 'text-amber-400 hover:text-amber-300 hover:scale-105'
            }`}
          >
            <span className="text-[11.5px] sm:text-xs animate-pulse">🧬</span>
            <span className="font-mono">{dna}</span>
          </button>

          {/* Divider */}
          <div className="h-3 w-px bg-emerald-950/65" />

          {/* Ether Block */}
          {etherCrystals > 0 && (
            <>
              <div className="flex items-center space-x-1 font-bold text-purple-400" title={language === 'FR' ? 'Éther' : 'Ether'}>
                <span className="text-[11px] sm:text-xs">🔮</span>
                <span className="font-mono">{etherCrystals}</span>
              </div>
              <div className="h-3 w-px bg-emerald-950/65" />
            </>
          )}

          {/* Remaining conquest targets */}
          {specialBlocksTotal > 0 && specialBlocksRemaining > 0 && (
            <>
              <div className="flex items-center space-x-1 font-bold text-purple-300" title={language === 'FR' ? "Cibles d'Éther restantes" : "Ether Targets remaining"}>
                <span className="text-[10px]">🎯</span>
                <span className="font-mono text-[9px] sm:text-[10px]">{specialBlocksRemaining}/{specialBlocksTotal}</span>
              </div>
              <div className="h-3 w-px bg-emerald-950/65" />
            </>
          )}

          {/* Larvae Block */}
          <div className="flex items-center space-x-1 font-bold text-[#f59e0b]" title={language === 'FR' ? 'Larves disponibles' : 'Larvae available'}>
            <span className="text-[11px] sm:text-xs">🥚</span>
            <span className="font-mono">{larvae}/{maxLarvae}</span>
          </div>

          {/* Divider */}
          <div className="h-3 w-px bg-emerald-950/65" />

          {/* Queen Mother HP Block */}
          <div className="flex items-center space-x-1 font-bold text-red-500" title={language === 'FR' ? 'Santé de la Reine Mère' : 'Queen Mother Health'}>
            <span className="animate-pulse text-[11px] sm:text-xs">❤️</span>
            <span className="font-mono text-[10px] sm:text-[11px] font-black">{Math.round(queenHp)}/{queenMaxHp}</span>
          </div>

          {/* Divider */}
          <div className="h-3 w-px bg-emerald-950/65" />

          {/* Wave & Wave countdown timer */}
          <div className="flex items-center space-x-1 font-bold text-emerald-400" title={language === 'FR' ? 'Vague & Compte à rebours' : 'Wave & Countdown'}>
            <span className="text-[8px] sm:text-[9px] uppercase tracking-wider text-emerald-500/80 font-mono">⚔️W{wave}</span>
            <span className="font-mono text-[10px] sm:text-[11px]">{formattedCountdown}</span>
          </div>
        </div>
      </>
    );
  }

  return (
    <div className="absolute top-2 sm:top-3 left-0 right-0 z-20 w-full px-2 sm:px-4 flex flex-col pointer-events-none gap-1.5 select-none">
      {/* HUD Top Stats Row */}
      <div className="flex items-center justify-between w-full pointer-events-none gap-1 sm:gap-2">
        {/* LEFT WING HUD: Season status & available Larvae eggs */}
        <div className="flex items-center space-x-1 sm:space-x-2 bg-[#080c09]/95 backdrop-blur-md border border-emerald-950/45 px-1.5 sm:px-3 py-1 sm:py-1.5 rounded-full shadow-[0_5px_15px_rgba(0,0,0,0.55)] pointer-events-auto shrink-0 select-none">
          <div className="flex items-center space-x-1 shrink-0">
            <div className="flex h-1.5 w-1.5 relative shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-655"></span>
            </div>
            <div className="flex items-baseline space-x-0.5 font-mono">
              <span className="text-[9px] uppercase tracking-wider text-[#a0b0a2] font-semibold hidden sm:inline-block">
                {t('Saison')}
              </span>
              <span className="text-[9px] uppercase tracking-wider text-[#a0b0a2] font-semibold sm:hidden">W</span>
              <span className="text-xs sm:text-sm text-white font-bold leading-none">{wave}</span>
            </div>
            {difficulty && (
              <span className={`text-[7px] sm:text-[8px] font-mono font-extrabold uppercase px-1 py-0.5 rounded leading-none border shrink-0 ${
                difficulty === 'MOYEN' ? 'bg-emerald-950/40 border-emerald-500/20 text-emerald-404' :
                difficulty === 'DUR' ? 'bg-amber-950/40 border-amber-500/25 text-amber-404 font-bold' :
                'bg-red-950/50 border-red-650/30 text-red-404 font-bold shadow-[0_0_8px_rgba(239,68,68,0.2)]'
              }`}>
                {t(difficulty).substring(0, 3)}
              </span>
            )}
            {queenInOasis && (
              <span className="flex items-center space-x-0.5 sm:space-x-1 bg-cyan-950/60 text-[#22d3ee] border border-cyan-500/30 px-1 sm:px-1.5 py-0.5 rounded-full text-[8.5px] sm:text-[9.5px] font-mono leading-none font-bold tracking-tight shadow-[0_0_10px_rgba(34,211,238,0.35)] animate-pulse shrink-0 ml-1" title={language === 'FR' ? "Oasis active : Régénération de vos PV et ponte accélérée des larves !" : "Active Oasis: HP regeneration & accelerated larva incubation!"}>
                <span className="text-[9px] sm:text-[11px]">⛲</span>
                <span className="hidden sm:inline font-extrabold">{language === 'FR' ? 'REGEN.' : 'REGEN.'}</span>
                <span className="sm:hidden font-extrabold">{language === 'FR' ? 'OASIS' : 'OASIS'}</span>
              </span>
            )}
          </div>

          {/* Vertical Separator */}
          <div className="h-3.5 w-px bg-zinc-800/40 shrink-0"></div>

          {/* Nest Eggs */}
          <div className="flex items-center space-x-0.5 bg-amber-950/25 px-1 sm:px-2 py-0.5 rounded-full border border-amber-500/15 shrink-0" title={t("Larves disponibles pour la reproduction")}>
            <span className="text-[10px] sm:text-xs leading-none">🥚</span>
            <span className="text-[9px] sm:text-xs font-mono font-bold text-[#f59e0b] leading-none">{larvae}/{maxLarvae}</span>
          </div>

          {/* Compact Zoom Controls next to Eggs (DESKTOP ONLY) */}
          {cameraZoom !== undefined && setCameraZoom && (
            <div className="hidden sm:flex items-center shrink-0">
              <div className="h-3.5 w-px bg-zinc-800/40 mx-1.5 shrink-0"></div>
              <div className="flex items-center space-x-0.5 bg-black/45 p-0.5 rounded-full border border-emerald-950/45">
                <button
                  onClick={() => setCameraZoom(1.0)}
                  title={language === 'FR' ? "Zoom combat (1.0x)" : "Combat Zoom (1.0x)"}
                  className={`flex items-center justify-center h-5 px-1.5 rounded-full text-[8.5px] font-mono font-black border transition-all cursor pointer ${
                    cameraZoom === 1.0
                      ? 'bg-emerald-950/60 text-emerald-300 border-emerald-500/35 shadow-[0_0_6px_rgba(16,185,129,0.35)]'
                      : 'bg-transparent text-zinc-500 border-transparent hover:text-zinc-350'
                  }`}
                >
                  1.0
                </button>
                <button
                  onClick={() => setCameraZoom(0.65)}
                  title={language === 'FR' ? "Zoom tactique (0.65x)" : "Tactical Zoom (0.65x)"}
                  className={`flex items-center justify-center h-5 px-1.5 rounded-full text-[8.5px] font-mono font-black border transition-all cursor-pointer ${
                    cameraZoom === 0.65
                      ? 'bg-amber-950/50 text-amber-300 border-amber-500/30'
                      : 'bg-transparent text-zinc-500 border-transparent hover:text-zinc-350'
                  }`}
                >
                  .65
                </button>
                <button
                  onClick={() => setCameraZoom(0.38)}
                  title={language === 'FR' ? "Zoom global (0.38x)" : "Global Zoom (0.38x)"}
                  className={`flex items-center justify-center h-5 px-1.5 rounded-full text-[8.5px] font-mono font-black border transition-all cursor-pointer ${
                    cameraZoom === 0.38
                      ? 'bg-sky-950/50 text-sky-300 border-sky-500/30'
                      : 'bg-transparent text-zinc-500 border-transparent hover:text-zinc-350'
                  }`}
                >
                  .38
                </button>
              </div>
            </div>
          )}
        </div>

        {/* MIDDLE HUD: Conquest Goals (DESKTOP ONLY - centered to avoid mobile clutter) */}
        {specialBlocksTotal > 0 && (
          <div 
            className="hidden sm:flex items-center space-x-1.5 bg-[#0b080c]/90 border border-purple-950/45 backdrop-blur-md px-2 py-1 rounded-full text-[10px] font-mono font-bold shadow-md transition-all shrink-0 pointer-events-auto"
            title={t("Objectif de conquête : détruisez tous les blocs violets d'Éther !")}
          >
            <span className="text-[10px]">🔮</span>
            <span className="text-purple-300">
              {specialBlocksRemaining === 0 ? (
                <span className="text-emerald-400 font-extrabold uppercase animate-pulse">{t('CONQUIS !')}</span>
              ) : (
                <span>
                  {specialBlocksRemaining}/{specialBlocksTotal}
                </span>
              )}
            </span>
            <span className="h-2.5 w-px bg-purple-500/15"></span>
            <span className="text-purple-300 font-bold">
              {etherCrystals}
            </span>
          </div>
        )}

        {/* RIGHT WING HUD: Hive DNA, Invasion stats, Language & System controls */}
        <div className="flex items-center space-x-1 sm:space-x-2 bg-[#080c09]/95 backdrop-blur-md border border-emerald-950/45 px-1.5 sm:px-3 py-1 sm:py-1.5 rounded-full shadow-[0_5px_15px_rgba(0,0,0,0.55)] pointer-events-auto shrink-0 select-none">
          
          {/* Interactive Mutation Pill */}
          <button
            onClick={() => setIsMutationOpen(!isMutationOpen)}
            title={t("Ouvrir le Génome de la Ruche (Raccourci [G])")}
            className={`flex items-center space-x-0.5 sm:space-x-1 px-1 sm:px-1.5 py-0.5 rounded-full border transition-all duration-200 cursor-pointer text-[10px] sm:text-xs font-mono font-bold ${
              isMutationOpen
                ? 'bg-emerald-500/20 text-emerald-355 border-emerald-500/40 shadow-[0_0_8px_rgba(16,185,129,0.3)]'
                : 'bg-amber-500/10 border-amber-500/20 text-amber-404 hover:border-amber-400/40 hover:bg-amber-500/15'
            }`}
          >
            <span className="text-[10px] sm:text-xs animate-pulse">🧬</span>
            <span className="hidden sm:inline text-[9px] text-zinc-300 font-sans tracking-wide uppercase mr-0.5">{t('GÉNÔME')}</span>
            <span className="leading-none text-[10px] sm:text-xs">{dna}</span>
          </button>

          <div className="h-3.5 w-px bg-zinc-800/40 shrink-0"></div>

          {/* Counter Wave Time */}
          <div className="text-right flex items-center space-x-0.5" title={t('Temps avant la prochaine invasion')}>
            <span className="text-[10px] leading-none">⏳</span>
            <span className={`text-[10px] sm:text-xs font-mono font-bold leading-none ${waveCountdown <= 5 ? 'text-red-400 animate-pulse' : 'text-emerald-400'}`}>
              {formattedCountdown}
            </span>
          </div>

          {/* Desktop settings bar embedded within upper layout */}
          <div className="hidden sm:flex items-center space-x-1.5">
            <div className="h-3.5 w-px bg-zinc-800/40 shrink-0" />

            {/* Hide HUD switcher */}
            <button
              onClick={() => setIsHudHidden?.(true)}
              title={language === 'FR' ? "Masquer l'interface (H)" : "Hide HUD (H)"}
              className="h-5 px-1 sm:h-6 sm:px-1.5 text-[8px] font-mono font-black border border-emerald-500/10 text-emerald-400 hover:text-emerald-300 hover:bg-emerald-950/45 cursor-pointer bg-emerald-950/15 flex items-center justify-center space-x-1 rounded transition-colors shrink-0"
            >
              <EyeOff className="w-3 h-3 text-emerald-400" />
              <span className="hidden md:inline text-[8px]">{language === 'FR' ? "MASQUER HUD" : "HIDE HUD"}</span>
            </button>

            <div className="h-3.5 w-px bg-zinc-800/40 shrink-0" />

            {/* Language switcher */}
            <button
              onClick={toggleLanguage}
              title={language === 'FR' ? "Switch to English" : "Passer en français"}
              className="h-5 px-1 sm:h-6 sm:px-1.5 text-[8px] font-mono font-black border border-emerald-500/10 text-emerald-400 hover:bg-emerald-950/45 cursor-pointer bg-emerald-950/15 flex items-center justify-center space-x-0.5 rounded transition-colors shrink-0"
            >
              <span>{language === 'FR' ? 'FR' : 'EN'}</span>
            </button>

            {/* Volume */}
            <button
              onClick={toggleMute}
              title={isMuted ? t("Activer le son") : t("Couper le son")}
              className="h-5 w-5 sm:h-6 sm:w-6 rounded border border-emerald-500/10 flex items-center justify-center text-emerald-400 hover:bg-emerald-950/45 cursor-pointer bg-emerald-950/15 transition-colors shrink-0 animate-fade-in"
            >
              {isMuted ? <VolumeX className="w-3 h-3 text-zinc-400" /> : <Volume2 className="w-3 h-3 text-emerald-400" />}
            </button>

            {/* Performance Mode */}
            <button
              onClick={togglePerf}
              title={isPerf ? (language === 'FR' ? "Mode Performance Actif (cliquez pour Haute Qualité)" : "Performance Mode Active (click for High Quality)") : (language === 'FR' ? "Passer en Mode Performance (sans ombres)" : "Switch to Performance Mode (no shadows)")}
              className={`h-5 w-5 sm:h-6 sm:w-6 rounded border flex items-center justify-center cursor-pointer transition-colors shrink-0 animate-fade-in ${
                isPerf ? 'border-amber-500/30 text-amber-400 bg-amber-950/35 hover:bg-amber-900/40' : 'border-emerald-500/10 text-emerald-405 hover:bg-emerald-950/45 bg-emerald-950/15'
              }`}
            >
              {isPerf ? <Zap className="w-3 h-3 text-amber-400" /> : <ZapOff className="w-3 h-3 text-zinc-400" />}
            </button>

            {/* Play/Pause icon button */}
            {onTogglePause && (
              <button
                onClick={onTogglePause}
                title={gameStatus === 'PAUSED' ? t("Reprendre la partie (Esc / P)") : t("Mettre en pause (Esc / P)")}
                className={`h-5 w-5 sm:h-6 sm:w-6 rounded border flex items-center justify-center cursor-pointer transition-colors shrink-0 ${
                  gameStatus === 'PAUSED'
                    ? 'border-[#ffea73] text-[#ffea73] bg-[#78350f]/30 hover:bg-[#78350f]/55 animate-pulse'
                    : 'border-emerald-500/10 text-emerald-405 hover:bg-emerald-950/45 bg-emerald-950/15'
                }`}
              >
                {gameStatus === 'PAUSED' ? (
                  <svg className="w-2.5 h-2.5 fill-current" viewBox="0 0 24 24">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                ) : (
                  <svg className="w-2.5 h-2.5 fill-current" viewBox="0 0 24 24">
                    <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
                  </svg>
                )}
              </button>
            )}
          </div>

        </div>
      </div>

      {/* HUD SECOND ROW: Mobile-only panel (contains Zoom on the left and any Conquest Goals on the right) */}
      <div className="flex sm:hidden items-center justify-between w-full pointer-events-none gap-1 px-1 mt-[-3px]">
        {/* Left Side: Handy Camera Zoom Bar for easy thumb taps */}
        {cameraZoom !== undefined && setCameraZoom && (
          <div className="flex items-center bg-[#080c09]/95 backdrop-blur-md border border-emerald-950/45 p-0.5 rounded-full pointer-events-auto shadow-[0_4px_10px_rgba(0,0,0,0.5)] select-none">
            <button
              onClick={() => setCameraZoom(1.0)}
              className={`flex items-center justify-center h-[20px] px-2 rounded-full text-[8.5px] font-mono font-black border transition-all cursor-pointer ${
                cameraZoom === 1.0
                  ? 'bg-emerald-900/60 text-emerald-300 border-emerald-500/35 shadow-[0_0_6px_rgba(16,185,129,0.35)]'
                  : 'bg-transparent text-zinc-500 border-transparent hover:text-zinc-350'
              }`}
            >
              1.0
            </button>
            <button
              onClick={() => setCameraZoom(0.65)}
              className={`flex items-center justify-center h-[20px] px-2 rounded-full text-[8.5px] font-mono font-black border transition-all cursor-pointer ${
                cameraZoom === 0.65
                  ? 'bg-amber-950/50 text-amber-300 border-amber-500/30'
                  : 'bg-transparent text-zinc-500 border-transparent hover:text-zinc-350'
              }`}
            >
              .65
            </button>
            <button
              onClick={() => setCameraZoom(0.38)}
              className={`flex items-center justify-center h-[20px] px-2 rounded-full text-[8.5px] font-mono font-black border transition-all cursor-pointer ${
                cameraZoom === 0.38
                  ? 'bg-sky-950/50 text-sky-300 border-sky-500/30'
                  : 'bg-transparent text-zinc-500 border-transparent hover:text-zinc-350'
              }`}
            >
              .38
            </button>
          </div>
        )}

        {/* Right Side: Ether active Goals */}
        {specialBlocksTotal > 0 && (
          <div 
            className="flex items-center space-x-1.5 bg-[#0b080c]/95 border border-purple-950/45 backdrop-blur-md px-2 py-0.5 rounded-full text-[8.5px] font-mono font-bold shadow-md transition-all shrink-0 pointer-events-auto select-none"
            title={t("Objectif de conquête : détruisez tous les blocs violets d'Éther !")}
          >
            <span className="text-[10px]">🔮</span>
            <span className="text-purple-300">
              {specialBlocksRemaining === 0 ? (
                <span className="text-emerald-400 font-extrabold uppercase animate-pulse text-[8px]">{t('CONQUIS !')}</span>
              ) : (
                <span>
                  {specialBlocksRemaining}/{specialBlocksTotal}
                </span>
              )}
            </span>
            <span className="h-2.5 w-px bg-purple-500/15"></span>
            <span className="text-purple-300 font-bold">
              {etherCrystals}
            </span>
          </div>
        )}
      </div>

      {/* Mobile-only Supplementary System Options Controls overlay pill */}
      <div className="flex sm:hidden justify-end w-full pointer-events-none px-1">
        <div className="flex items-center space-x-2 bg-[#080c09]/95 backdrop-blur-md border border-emerald-950/45 px-2 py-0.5 rounded-full shadow-[0_5px_15px_rgba(0,0,0,0.55)] pointer-events-auto select-none mt-[-2px]">
          {/* Hide HUD switcher */}
          <button
            onClick={() => setIsHudHidden?.(true)}
            title={language === 'FR' ? "Masquer l'interface (H)" : "Hide HUD (H)"}
            className="h-5 w-5 rounded border border-emerald-500/10 flex items-center justify-center text-emerald-400 hover:bg-emerald-950/45 cursor-pointer bg-emerald-950/15 transition-colors shrink-0"
          >
            <EyeOff className="w-2.5 h-2.5 text-emerald-400" />
          </button>

          {/* Language Switch */}
          <button
            onClick={toggleLanguage}
            title={language === 'FR' ? "Switch to English" : "Passer en français"}
            className="h-5 px-1.5 text-[8px] font-mono font-extrabold border border-emerald-500/10 text-emerald-400 hover:bg-emerald-950/45 cursor-pointer bg-emerald-950/15 flex items-center justify-center space-x-0.5 rounded transition-colors shrink-0"
          >
            <Globe className="w-2.5 h-2.5 mr-0.5 text-emerald-400/70" />
            <span>{language === 'FR' ? 'FR' : 'EN'}</span>
          </button>

          {/* Volume */}
          <button
            onClick={toggleMute}
            title={isMuted ? t("Activer le son") : t("Couper le son")}
            className="h-5 w-5 rounded border border-emerald-500/10 flex items-center justify-center text-emerald-400 hover:bg-emerald-950/45 cursor-pointer bg-emerald-950/15 transition-colors shrink-0"
          >
            {isMuted ? <VolumeX className="w-2.5 h-2.5 text-zinc-400" /> : <Volume2 className="w-2.5 h-2.5 text-emerald-400" />}
          </button>

          {/* Performance Mode */}
          <button
            onClick={togglePerf}
            title={isPerf ? (language === 'FR' ? "Mode Performance Actif" : "Performance Mode Active") : (language === 'FR' ? "Passer en Mode Performance" : "Switch to Performance Mode")}
            className={`h-5 w-5 rounded border flex items-center justify-center cursor-pointer transition-colors shrink-0 ${
              isPerf ? 'border-amber-500/30 text-amber-400 bg-amber-950/35 hover:bg-amber-900/40' : 'border-emerald-500/10 text-emerald-400 hover:bg-emerald-950/45 bg-emerald-950/15'
            }`}
          >
            {isPerf ? <Zap className="w-2.5 h-2.5 text-amber-400" /> : <ZapOff className="w-2.5 h-2.5 text-zinc-400" />}
          </button>

          {/* Play/Pause */}
          {onTogglePause && (
            <button
              onClick={onTogglePause}
              title={gameStatus === 'PAUSED' ? t("Reprendre") : t("Pause")}
              className={`h-5 w-5 rounded border flex items-center justify-center cursor-pointer transition-colors shrink-0 ${
                gameStatus === 'PAUSED'
                  ? 'border-[#ffea73] text-[#ffea73] bg-[#78350f]/30 hover:bg-[#78350f]/55 animate-pulse'
                  : 'border-emerald-500/10 text-emerald-400 hover:bg-emerald-950/45 bg-emerald-950/15'
              }`}
            >
              {gameStatus === 'PAUSED' ? (
                <svg className="w-2 h-2 fill-current" viewBox="0 0 24 24">
                  <path d="M8 5v14l11-7z" />
                </svg>
              ) : (
                <svg className="w-2h-2 fill-current w-2 h-2" viewBox="0 0 24 24">
                  <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
                </svg>
              )}
            </button>
          )}
        </div>
      </div>

    </div>
  );
}

