/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { BookOpen, ChevronUp, ChevronDown, QrCode, ShieldAlert, RotateCw } from 'lucide-react';
import { DifficultyType } from '../types';
import { AdsterraBanner } from './AdsterraBanner';
import { useLanguage } from '../utils/LanguageContext';
import { gameAudio } from '../utils/gameAudio';
import { useAdBlockDetector } from '../utils/useAdBlockDetector';

interface StartMenuOverlayProps {
  gameStatus: 'MENU' | 'PLAYING' | 'PAUSED' | 'GAMEOVER';
  language: 'FR' | 'EN';
  isDirectivesExpanded: boolean;
  setIsDirectivesExpanded: (v: boolean) => void;
  isQRPanelExpanded: boolean;
  setIsQRPanelExpanded: (v: boolean) => void;
  levelText: string;
  setLevelText: (v: string) => void;
  selectedDifficulty: DifficultyType;
  setSelectedDifficulty: (v: DifficultyType) => void;
  onRestart: (diff: DifficultyType) => void;
}

export function StartMenuOverlay({
  gameStatus,
  language,
  isDirectivesExpanded,
  setIsDirectivesExpanded,
  isQRPanelExpanded,
  setIsQRPanelExpanded,
  levelText,
  setLevelText,
  selectedDifficulty,
  setSelectedDifficulty,
  onRestart,
}: StartMenuOverlayProps) {
  const { setLanguage } = useLanguage();
  const { isAdBlocked, isChecking, refetch } = useAdBlockDetector();

  if (gameStatus !== 'MENU') {
    return null;
  }

  return (
    <div className="absolute inset-0 bg-black/85 z-50 overflow-y-auto pointer-events-auto">
      <div className="flex flex-col items-center justify-center min-h-full w-full px-4 py-8 sm:py-12 text-center">
        <span className="text-emerald-400 uppercase tracking-widest text-[9px] font-bold font-mono px-3 py-1 bg-emerald-950/40 rounded-full border border-emerald-800/10 mb-2">
          {language === 'FR' ? 'BIOME SACRÉ ENGAGÉ' : 'SACRED BIOME ENGAGED'}
        </span>
        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-green-500 mb-2 font-mono uppercase">
          BUG-WAR
        </h2>
      <p className="text-xs max-w-sm text-zinc-400 mb-4 leading-relaxed bg-black/40 p-2.5 rounded-lg border border-emerald-955/10">
        {language === 'FR' ? (
          <>Nourrissez et protégez la <span className="text-emerald-405 font-semibold">Reine Mère</span> contre les assauts répétés des hordes de criquets sauvages.</>
        ) : (
          <>Nurture and protect the <span className="text-emerald-405 font-semibold">Queen Mother</span> against repeated locust onslaughts.</>
        )}
      </p>

      {/* Collapsible Directives Section */}
      <div className="w-full max-w-sm mb-3 bg-[#050805]/95 border border-emerald-955/40 rounded-xl text-left shadow-xl backdrop-blur-md overflow-hidden transition-all duration-300">
        <button
          onClick={() => {
            setIsDirectivesExpanded(!isDirectivesExpanded);
            gameAudio.playMenuSuccess();
          }}
          type="button"
          className="w-full flex items-center justify-between p-3 select-none hover:bg-emerald-950/30 text-left transition-colors focus:outline-none cursor-pointer"
        >
          <div className="flex items-center space-x-2">
            <BookOpen className="w-3.5 h-3.5 text-emerald-400" />
            <span className="text-[10px] font-bold text-emerald-400 font-mono uppercase tracking-wider">
              {language === 'FR' ? 'Directives de Survie' : 'Survival Directives'}
            </span>
          </div>
          <div className="flex items-center space-x-1.5 text-[8px] font-mono text-zinc-500 font-bold">
            <span className="bg-emerald-950/30 px-1.5 py-0.5 rounded border border-emerald-900/20 text-[7px] text-zinc-400">
              {isDirectivesExpanded ? (language === 'FR' ? 'COLLAPSER' : 'HIDE') : (language === 'FR' ? 'CLIQUEZ ICI' : 'TAP TO VIEW')}
            </span>
            {isDirectivesExpanded ? <ChevronUp className="w-3.5 h-3.5 text-emerald-400" /> : <ChevronDown className="w-3.5 h-3.5 text-emerald-400" />}
          </div>
        </button>

        {isDirectivesExpanded && (
          <div className="p-4 pt-1 border-t border-emerald-950/30 space-y-2.5 bg-[#020402]/85 font-mono text-[10px]">
            <div className="flex items-center space-x-2.5 text-zinc-305">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
              <span className="text-zinc-200 font-bold uppercase w-20 sm:w-24 shrink-0">
                {language === 'FR' ? 'Simple Clic' : 'Single Click'} :
              </span>
              <span className="text-zinc-400">
                {language === 'FR' ? 'Déplacer' : 'Move'}
              </span>
            </div>
            <div className="flex items-center space-x-2.5 text-zinc-305">
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse shrink-0" />
              <span className="text-amber-400 font-bold uppercase w-20 sm:w-24 shrink-0">
                {language === 'FR' ? 'Double Clic' : 'Double Click'} :
              </span>
              <span className="text-zinc-400 font-bold text-amber-500/90">
                {language === 'FR' ? 'Dash (Consomme de l\'ADN)' : 'Dash (Consumes DNA)'}
              </span>
            </div>
            <div className="flex items-center space-x-2.5 text-zinc-305">
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse shrink-0" />
              <span className="text-rose-400 font-bold uppercase w-20 sm:w-24 shrink-0">
                {language === 'FR' ? 'Maintien' : 'Long Press'} :
              </span>
              <span className="text-zinc-400 font-bold text-rose-500/95">
                {language === 'FR' ? 'Poser une bombe (Attention !)' : 'Place bomb (Careful!)'}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Collapsible QR Arena Code Block */}
      <div className="w-full max-w-sm mb-3 bg-[#040804]/90 border border-emerald-950/45 rounded-xl text-left shadow-lg overflow-hidden transition-all duration-300">
        <button
          onClick={() => {
            setIsQRPanelExpanded(!isQRPanelExpanded);
            gameAudio.playMenuSuccess();
          }}
          type="button"
          className="w-full flex items-center justify-between p-3 select-none hover:bg-emerald-950/30 text-left transition-colors focus:outline-none cursor-pointer"
        >
          <div className="flex items-center space-x-2">
            <QrCode className="w-3.5 h-3.5 text-emerald-400" />
            <span className="text-[10px] font-bold text-emerald-400 font-mono uppercase tracking-wider">
              {language === 'FR' ? 'Générateur de Carte QR' : 'QR Code Map Generator'}
            </span>
          </div>
          <div className="flex items-center space-x-1.5 text-[8px] font-mono text-zinc-500 font-bold">
            <span className="bg-emerald-950/30 px-1.5 py-0.5 rounded border border-emerald-900/20 text-[7px] text-zinc-400">
              {isQRPanelExpanded ? (language === 'FR' ? 'COLLAPSER' : 'HIDE') : (language === 'FR' ? 'FAIRE UNE CARTE' : 'GENERATE MAP')}
            </span>
            {isQRPanelExpanded ? <ChevronUp className="w-3.5 h-3.5 text-emerald-400" /> : <ChevronDown className="w-3.5 h-3.5 text-emerald-400" />}
          </div>
        </button>

        {isQRPanelExpanded && (
          <div className="p-3 pt-1 border-t border-emerald-950/30 bg-[#010301]/85">
            <p className="text-[9px] text-zinc-500 font-mono mb-2 leading-snug">
              {language === 'FR' 
                ? "Entrez l'URL de votre choix, un texte secret, ou un mot-fétiche. L'algorithme convertit l'empreinte binaire du QR en arène forestière de combat unique !"
                : "Enter any URL, secret message, or codeword. The algorithm translates its binary footprint into a unique procedurally-generated fighting map!"}
            </p>
            <input
              type="text"
              value={levelText}
              onChange={(e) => setLevelText(e.target.value)}
              placeholder={language === 'FR' ? "Ex: https://google.com, Code Secret..." : "Ex: https://ai.studio/build, Secret Code..."}
              className="w-full px-3 py-1.5 bg-black/60 border border-emerald-950/80 text-emerald-400 font-mono text-[10px] rounded-lg focus:outline-none focus:border-emerald-500/55 focus:ring-1 focus:ring-emerald-500/20 transition-all placeholder:text-zinc-700"
            />
            <div className="flex flex-wrap gap-1 mt-2 text-[8px] font-mono">
              <span className="text-zinc-500 self-center uppercase tracking-wider text-[7px] font-bold mr-1">
                {language === 'FR' ? 'Raccourcis :' : 'Presets:'}
              </span>
              {[
                { label: "AI Studio", text: "https://ai.studio/build" },
                { label: "Horde", text: "HORDE_SAUVAGE_CRIQUETS" },
                { label: "Wikipedia", text: "https://wikipedia.org" },
                { label: "Rickroll", text: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" }
              ].map((preset) => (
                <button
                  key={preset.label}
                  onClick={() => {
                    setLevelText(preset.text);
                    gameAudio.playMenuSuccess();
                  }}
                  type="button"
                  className="px-1.5 py-0.5 border border-emerald-955/40 hover:border-emerald-700 hover:text-emerald-300 rounded bg-[#010301]/70 text-emerald-500/60 transition-all cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* SÉLECTION DE LA LANGUE */}
      <div className="w-full max-w-sm mb-3 bg-[#040804]/90 border border-emerald-955/40 p-3 rounded-xl text-left shadow-lg">
        <span className="text-[9px] font-bold text-emerald-400 font-mono block uppercase tracking-widest mb-2 border-b border-emerald-950/45 pb-1">
          {language === 'FR' ? 'SELECTIONNER LA LANGUE // SELECT LANGUAGE' : 'SELECT LANGUAGE // SELECTIONNER LA LANGUE'}
        </span>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              setLanguage('FR');
              gameAudio.playMenuSuccess();
            }}
            className={`px-2 py-1.5 rounded-lg text-center border font-mono tracking-wider font-extrabold uppercase text-[9px] transition-all duration-350 cursor-pointer flex items-center justify-center space-x-1.5 ${
              language === 'FR'
                ? 'bg-emerald-900/40 border-emerald-500 text-emerald-300 shadow-[0_0_12px_rgba(16,185,129,0.35)]'
                : 'bg-zinc-950/50 border-zinc-800 text-zinc-500 hover:border-zinc-700 hover:text-zinc-350 hover:bg-zinc-900/40'
            }`}
          >
            <span>🇫🇷</span>
            <span>FRANÇAIS</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setLanguage('EN');
              gameAudio.playMenuSuccess();
            }}
            className={`px-2 py-1.5 rounded-lg text-center border font-mono tracking-wider font-extrabold uppercase text-[9px] transition-all duration-350 cursor-pointer flex items-center justify-center space-x-1.5 ${
              language === 'EN'
                ? 'bg-emerald-900/40 border-emerald-500 text-emerald-300 shadow-[0_0_12px_rgba(16,185,129,0.35)]'
                : 'bg-zinc-950/50 border-zinc-800 text-zinc-500 hover:border-zinc-700 hover:text-zinc-350 hover:bg-zinc-900/40'
            }`}
          >
            <span>🇺🇸</span>
            <span>ENGLISH</span>
          </button>
        </div>
      </div>

      {/* NIVEAU DE DIFFICULTÉ */}
      <div className="w-full max-w-sm mb-4 bg-[#040804]/90 border border-emerald-955/40 p-3 rounded-xl text-left shadow-lg">
        <span className="text-[9px] font-bold text-emerald-400 font-mono block uppercase tracking-widest mb-2 border-b border-emerald-950/45 pb-1">
          {language === 'FR' ? 'SÉLECTIONNER LA DIFFICULTÉ' : 'SELECT THE DIFFICULTY'}
        </span>
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => {
              setSelectedDifficulty('MOYEN');
              gameAudio.playMenuSuccess();
            }}
            className={`px-2 py-1.5 rounded-lg text-center border font-mono tracking-wider font-extrabold uppercase text-[9px] transition-all duration-300 cursor-pointer ${
              selectedDifficulty === 'MOYEN'
                ? 'bg-emerald-900/40 border-emerald-500 text-emerald-300 shadow-[0_0_12px_rgba(16,185,129,0.35)]'
                : 'bg-zinc-950/50 border-zinc-800 text-zinc-500 hover:border-zinc-700 hover:text-zinc-300'
            }`}
          >
            {language === 'FR' ? 'MOYEN' : 'NORMAL'}
          </button>
          <button
            type="button"
            onClick={() => {
              setSelectedDifficulty('DUR');
              gameAudio.playMenuSuccess();
            }}
            className={`px-2 py-1.5 rounded-lg text-center border font-mono tracking-wider font-extrabold uppercase text-[9px] transition-all duration-300 cursor-pointer ${
              selectedDifficulty === 'DUR'
                ? 'bg-amber-900/40 border-amber-650 text-amber-300 shadow-[0_0_12px_rgba(245,158,11,0.35)]'
                : 'bg-zinc-950/50 border-zinc-800 text-zinc-500 hover:border-zinc-700 hover:text-zinc-300'
            }`}
          >
            {language === 'FR' ? 'DUR' : 'HARD'}
          </button>
          <button
            type="button"
            onClick={() => {
              setSelectedDifficulty('IMPOSSIBLE');
              gameAudio.playMenuSuccess();
            }}
            className={`px-2 py-1.5 rounded-lg text-center border font-mono tracking-wider font-extrabold uppercase text-[9px] transition-all duration-300 cursor-pointer ${
              selectedDifficulty === 'IMPOSSIBLE'
                ? 'bg-red-950/45 border-red-650 text-red-400 shadow-[0_0_15px_rgba(239,68,68,0.4)] animate-pulse'
                : 'bg-zinc-950/50 border-zinc-800 text-zinc-500 hover:border-zinc-700 hover:text-zinc-300'
            }`}
          >
            IMPOSSIBLE
          </button>
        </div>
        
        {/* Context description for chosen difficulty */}
        <div className="mt-2 text-[9px] text-zinc-500 font-mono leading-relaxed bg-black/40 p-2 rounded border border-emerald-950/20">
          {selectedDifficulty === 'MOYEN' && (
            <span>
              {language === 'FR' ? (
                <>• Baseline standard. <span className="text-zinc-300">100 DNA initial</span>, <span className="text-zinc-300">15 Larves</span>. Idéal pour développer sa ruche.</>
              ) : (
                <>• Baseline standard. <span className="text-zinc-300">100 starting DNA</span>, <span className="text-zinc-300">15 Larvae</span>. Perfect to grow your hive.</>
              )}
            </span>
          )}
          {selectedDifficulty === 'DUR' && (
            <span>
              {language === 'FR' ? (
                <>• Ambiance hostile. <span className="text-amber-400 font-semibold">+35% HP / +30% Dégâts</span> prédateurs, <span className="text-zinc-300">50 DNA initial</span>, <span className="text-zinc-300">12 Larves</span>.</>
              ) : (
                <>• Hostile biome. <span className="text-amber-400 font-semibold">+35% HP / +30% Damage</span> for predators, <span className="text-zinc-300">50 starting DNA</span>, <span className="text-zinc-300">12 Larvae</span>.</>
              )}
            </span>
          )}
          {selectedDifficulty === 'IMPOSSIBLE' && (
            <span>
              {language === 'FR' ? (
                <span className="text-red-350 font-medium">
                  • Enfer biologique ! <span className="text-red-400 font-bold">+80% HP / +70% Dégâts</span>, <span className="text-zinc-300">0 DNA</span>, <span className="text-zinc-300">8 Larves</span>, invasion effrénée !
                </span>
              ) : (
                <span className="text-red-300 font-medium">
                  • Biological mayhem! <span className="text-red-400 font-bold">+80% HP / +70% Damage</span>, <span className="text-zinc-300">0 starting DNA</span>, <span className="text-zinc-300">8 Larvae</span>, frenzied invasion!
                </span>
              )}
            </span>
          )}
        </div>
      </div>

      {isAdBlocked ? (
        <div className="w-full max-w-sm mb-4 p-4 bg-red-950/20 border border-red-900/40 rounded-xl text-left shadow-lg animate-fade-in">
          <div className="flex items-start space-x-3">
            <ShieldAlert className="w-5 h-5 text-red-500 shrink-0 mt-0.5 animate-pulse" />
            <div className="flex-1">
              <h3 className="text-[11px] font-extrabold text-red-400 font-mono tracking-wider uppercase mb-1">
                {language === 'FR' ? 'BLOQUEUR DE PUBLICITÉS DÉTECTÉ 🛡️' : 'AD BLOCKER DETECTED 🛡️'}
              </h3>
              <p className="text-[9.5px] leading-relaxed text-zinc-300 font-mono">
                {language === 'FR' 
                  ? "Pour soutenir notre modèle de jeu gratuit et réveiller l'essaim, merci de désactiver votre bloqueur de publicité pour ce site. Le statut est ré-évalué continuellement."
                  : "To support our free play model and awaken the swarm, please disable your ad blocker for this site. The status is re-evaluated continuously."}
              </p>
              <div className="mt-3 flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => {
                    refetch();
                    gameAudio.playMenuSuccess();
                  }}
                  disabled={isChecking}
                  className="px-3 py-1.5 bg-red-900/35 hover:bg-red-900/50 border border-red-800 text-red-300 font-mono text-[9px] font-bold rounded-lg uppercase tracking-wider flex items-center justify-center space-x-1.5 cursor-pointer disabled:opacity-50"
                >
                  <RotateCw className={`w-3 h-3 ${isChecking ? 'animate-spin' : ''}`} />
                  <span>{language === 'FR' ? 'RETESTER' : 'RETEST STATUS'}</span>
                </button>
                <span className="text-[8px] text-zinc-500 font-mono uppercase tracking-wide">
                  {language === 'FR' ? 'Vérification active...' : 'Live check active...'}
                </span>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => {
            onRestart(selectedDifficulty);
            gameAudio.playMenuSuccess();
          }}
          className="px-12 py-3.5 bg-emerald-700 hover:bg-emerald-600 border border-emerald-500/20 text-white font-extrabold tracking-widest uppercase text-[11px] rounded-full shadow-[0_4px_20px_rgba(16,185,129,0.4)] hover:shadow-[0_4px_30px_rgba(16,185,129,0.6)] transition-all transform hover:scale-105 cursor-pointer animate-pulse"
        >
          {language === 'FR' ? "ÉVEILLER L'ESSAIM" : "AWAKEN THE SWARM"}
        </button>
      )}

      <div className="w-full max-w-sm mt-4">
        <AdsterraBanner placement="START_MENU" language={language} />
      </div>
      </div>
    </div>
  );
}
