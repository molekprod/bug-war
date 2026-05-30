/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { DifficultyType } from '../types';
import { Tv, Sparkles, AlertCircle, Heart, Film, ArrowRight, X, Share2, Copy, Check } from 'lucide-react';
import { AdsterraBanner } from './AdsterraBanner';

interface GameOverOverlayProps {
  gameStatus: 'MENU' | 'PLAYING' | 'PAUSED' | 'GAMEOVER';
  language: 'FR' | 'EN';
  stats: {
    wave: number;
    enemiesKilled: number;
    timeElapsed: number;
    score: number;
  };
  selectedDifficulty: DifficultyType;
  onRestart: (diff: DifficultyType) => void;
  hasRevivedThisRun?: boolean;
  onRevive?: () => void;
  specialBlocksTotal: number;
  specialBlocksRemaining: number;
}

export function GameOverOverlay({
  gameStatus,
  language,
  stats,
  selectedDifficulty,
  onRestart,
  hasRevivedThisRun = false,
  onRevive,
  specialBlocksTotal,
  specialBlocksRemaining,
}: GameOverOverlayProps) {
  const [isWatchingAd, setIsWatchingAd] = useState(false);
  const [adTimer, setAdTimer] = useState(5);
  const [rewardReady, setRewardReady] = useState(false);
  const [copied, setCopied] = useState(false);
  const [roastIndex, setRoastIndex] = useState(0);

  // Set a stable random roast index whenever game status transitions to GAMEOVER
  useEffect(() => {
    if (gameStatus === 'GAMEOVER') {
      setRoastIndex(Math.floor(Math.random() * 4));
    }
  }, [gameStatus]);

  // Generate localized share text and link
  const shareUrl = window.location.href.split('?')[0];
  const getShareText = () => {
    if (language === 'FR') {
      return `🚨 BUG-WAR ALERTE MAXIMALE 🚨\n\nJ'ai pondu un score colossal de ${stats.score} PTS 👑 ! J'ai survécu à ${stats.wave} saisons infernales 🌪️ et pulvérisé ${stats.enemiesKilled} mutants d'éther 👾 !\n\nAlors l'asticot 🪱, tu vas continuer à ramper au fond du couvoir ou t'as enfin le courage d'essayer de me battre ? 💀🔥 Prépare-toi à te faire humilier !`;
    }
    return `🚨 BUG-WAR ULTIMATE CHALLENGE 🚨\n\nJust dropped a colossal high-score of ${stats.score} PTS 👑! I survived ${stats.wave} brutal seasons 🌪️ and annihilated ${stats.enemiesKilled} ether mutants 👾!\n\nWhat about you, you absolute earthworm 🪱? Are you going to keep hiding in your soil cocoon, or do you have the guts to try and beat me? 💀🔥 Prepare to be humiliated!`;
  };

  const handleCopyLink = () => {
    const fullText = `${getShareText()}\n\n👉 ${language === 'FR' ? 'Joue ici et relève le défi :' : 'Play here and take the challenge:'} ${shareUrl}`;
    navigator.clipboard.writeText(fullText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Countdown effect when watching the Monetag ad
  useEffect(() => {
    let interval: any = null;
    if (isWatchingAd) {
      setAdTimer(5);
      setRewardReady(false);
      interval = setInterval(() => {
        setAdTimer((prev) => {
          if (prev <= 1) {
            setRewardReady(true);
            clearInterval(interval);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isWatchingAd]);

  if (gameStatus !== 'GAMEOVER') {
    return null;
  }

  const handleStartRewardVideo = () => {
    setIsWatchingAd(true);
  };

  const handleClaimRevive = () => {
    setIsWatchingAd(false);
    if (onRevive) {
      onRevive();
    }
  };

  // RENDER INTERSTITIAL FULL-SCREEN VIDEO AD MODAL
  if (isWatchingAd) {
    return (
      <div className="absolute inset-0 bg-[#020503] flex flex-col items-center justify-center p-6 text-center z-55 pointer-events-auto select-none animate-fade-in">
        {/* Floating sponsor banner background decoration */}
        <div className="absolute top-4 left-4 right-4 flex items-center justify-between border-b border-emerald-950/40 pb-2 text-[8px] font-mono text-zinc-500 tracking-widest">
          <div className="flex items-center space-x-1.5">
            <Film className="w-3.5 h-3.5 text-amber-500 animate-pulse" />
            <span className="text-amber-500 uppercase font-extrabold font-mono">Adsterra Interstitial Video</span>
          </div>
          <div>
            {rewardReady ? (
              <span className="text-emerald-400 font-bold">RÉCOMPENSE DISPONIBLE • COMPLÉTÉ</span>
            ) : (
              <span>ANNONCE SPONSORISÉE • {adTimer}s restante(s)</span>
            )}
          </div>
        </div>

        {/* Ad Content box / simulated game preview */}
        <div className="max-w-md w-full bg-[#050a06]/95 border border-emerald-900/40 p-6 rounded-2xl shadow-2xl relative flex flex-col items-center">
          {/* Animated circles/glowing effects */}
          <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-amber-500/10 to-red-500/10 border border-amber-500/25 flex items-center justify-center text-amber-500 mb-4 animate-pulse">
            {rewardReady ? (
              <Heart className="w-8 h-8 text-emerald-400 animate-bounce" />
            ) : (
              <span className="text-xl font-black font-mono tracking-tighter text-amber-500">{adTimer}</span>
            )}
          </div>

          <span className="text-zinc-500 font-mono text-[8px] uppercase tracking-wider mb-1">
            Recommandé pour vous
          </span>
          <h3 className="text-lg font-bold text-slate-100 uppercase tracking-tight font-mono mb-2">
            🧬 Mutants Arena: Clash of swarms 3D
          </h3>
          
          <p className="text-[10px] text-zinc-400 max-w-xs mb-6 font-sans leading-relaxed">
            {language === 'FR' 
              ? "Installez l'incubateur bionique ultime et libérez des dizaines de drosophiles géantes cracheuses de venin dans un monde multijoueur persistant !" 
              : "Install the ultimate bionic incubator and unleash wild acid-spitting monster locusts in a real-time persistent multiplayer war!"}
          </p>

          {/* Simulated progress bar */}
          <div className="w-full bg-zinc-950 h-1.5 rounded-full mb-6 overflow-hidden border border-emerald-950/30">
            <div 
              className="bg-gradient-to-r from-amber-500 to-emerald-500 h-full transition-all duration-1000" 
              style={{ width: `${((5 - adTimer) / 5) * 100}%` }}
            />
          </div>

          {/* Bottom Call-To-Action (highly interactive) */}
          <a
            href="https://www.effectivecpmnetwork.com/ewwd8kina?key=a305f5239213b7fa5348359adf6676c0"
            target="_blank"
            rel="noopener noreferrer"
            className="mb-2"
          >
            <button 
              type="button"
              className="px-6 py-2 bg-amber-600 hover:bg-amber-500 text-white font-mono text-[9px] font-bold uppercase tracking-widest rounded-lg border border-amber-400/20 transition-all flex items-center space-x-2 cursor-pointer"
            >
              <span>{language === 'FR' ? "PROUVER MON INSTINCT (INSTALL)" : "TEST MY INSTINCT (INSTALL)"}</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </a>
          
          <span className="text-[7.5px] text-zinc-600 font-mono">
            {language === 'FR' ? "Propulsé par la régie publicitaire Adsterra" : "Delivered by Adsterra Sponsored Ad Networks"}
          </span>
        </div>

        {/* Floating exit block: either locked or ready to claim */}
        <div className="absolute bottom-6 flex flex-col items-center">
          {rewardReady ? (
            <button
              onClick={handleClaimRevive}
              className="px-10 py-3 bg-emerald-600 hover:bg-emerald-500 border border-emerald-400/20 text-white text-[11px] font-extrabold tracking-widest uppercase rounded-full shadow-[0_0_20px_rgba(16,185,129,0.5)] transition-all transform hover:scale-105 cursor-pointer animate-pulse"
            >
              {language === 'FR' ? "FERMER & REVIVRE (+1 VIE) 💚" : "CLOSE & REVIVE (+1 LIFE) 💚"}
            </button>
          ) : (
            <div className="px-6 py-2 bg-zinc-950/70 border border-zinc-900 text-zinc-500 text-[9px] font-bold tracking-widest uppercase rounded-full font-mono flex items-center space-x-2">
              <span className="w-1.5 h-1.5 bg-rose-500 rounded-full animate-ping" />
              <span>{language === 'FR' ? `RÉCOMPENSE DISPONIBLE DANS : ${adTimer}s` : `REWARD READY IN: ${adTimer}s`}</span>
            </div>
          )}
        </div>
      </div>
    );
  }

  const collected = Math.max(0, specialBlocksTotal - specialBlocksRemaining);
  const percentage = specialBlocksTotal > 0 ? (collected / specialBlocksTotal) * 100 : 0;

  // Determine roast rank/title and mean description
  let roastTitle = '';
  let roastDesc = '';

  if (specialBlocksTotal > 0 && specialBlocksRemaining === 0) {
    roastTitle = language === 'FR' ? "👑 LE SAINT GRAAL ÉTHÉRIQUE" : "👑 THE ETHERIC HOLY GRAIL";
    roastDesc = language === 'FR'
      ? `🏆 INCROYABLE ! Vous avez conquis TOUS les cristaux d'Éther (${collected}/${specialBlocksTotal}). L'essaim s'éteint peut-être aujourd'hui, mais votre héritage bionique est éternel. Vous êtes le Maître suprême de la forêt !`
      : `🏆 UNBELIEVABLE! You conquered EVERY single Ether crystal (${collected}/${specialBlocksTotal}). The swarm might fade today, but your bionic legacy is eternal. You're the Supreme Overlord of the forest!`;
  } else if (percentage <= 25) {
    const titlesFR = [
      "💀 L'HUMILIÉ CÉLESTE",
      "🪱 LE VER DE TERRE TACTIQUE",
      "🍽️ LE BANQUET DES CRIQUETS",
      "🥚 LE REJETÉ DU COUVOIR"
    ];
    const titlesEN = [
      "💀 THE BIONIC HEAP",
      "🪱 THE TACTICAL EARTHWORM",
      "🍽️ THE LOCUST BUFFET",
      "🥚 THE NEST FAILURE"
    ];
    const descsFR = [
      `C'était honnêtement tragique. Les larves avaient une meilleure conscience tactique que vous. La Reine regrette d'avoir pondu vos gènes (${collected}/${specialBlocksTotal} Éther).`,
      `Un leader ? Vous ressemblez plutôt à un ver de terre perdu sous l'orage. Même les parasites du bois se moquent de votre timing (${collected}/${specialBlocksTotal} Éther).`,
      `On n'appelle pas ça diriger un essaim, on appelle ça un banquet gratuit pour criquets bioniques. Les buissons pleurent votre incompétence (${collected}/${specialBlocksTotal} Éther).`,
      `Avez-vous essayé d'appuyer sur l'écran avec vos doigts plutôt que de vous rouler sur le clavier ? L'essaim méritait mieux (${collected}/${specialBlocksTotal} Éther).`
    ];
    const descsEN = [
      `That was honestly tragic. The larvae had better tactical awareness than you. The Queen Mother deeply regrets laying your genes (${collected}/${specialBlocksTotal} Ether).`,
      `A leader? You look more like an earthworm lost in a thunderstorm. Even the wood parasites are laughing at your timing (${collected}/${specialBlocksTotal} Ether).`,
      `This isn't leading a swarm, this is a free buffet for bionic crickets. The foliage literally weeps for your incompetence (${collected}/${specialBlocksTotal} Ether).`,
      `Did you try clicking with your actual fingers instead of rolling face-first on your screen? The swarm deserved better (${collected}/${specialBlocksTotal} Ether).`
    ];
    roastTitle = language === 'FR' ? titlesFR[roastIndex] : titlesEN[roastIndex];
    roastDesc = language === 'FR' ? descsFR[roastIndex] : descsEN[roastIndex];
  } else if (percentage <= 50) {
    const titlesFR = [
      "😠 LE MANAGER À MOITIÉ CUIT",
      "🦟 LE MOUCHERON FRUSTRÉ",
      "🥴 LE CHEF DE CLAN EN CARTON",
      "🗑️ LE STRATÈGE DE CANIVEAU"
    ];
    const titlesEN = [
      "😠 THE HALF-COOKED DESPOT",
      "🦟 THE FRUSTRATED GNAT",
      "🥴 THE CARDBOARD CHIEFTAIN",
      "🗑️ THE GUTTER STRATEGIST"
    ];
    const descsFR = [
      `Vous avez récolté quelques cristaux, mais votre stratégie reste digne d'un moucheron aveugle. Retournez au couvoir, vous n'êtes pas prêt (${collected}/${specialBlocksTotal} Éther).`,
      `L'essaim a cru en vous pendant précisément sept secondes. Puis ils ont réalisé que vous les envoyiez tous mourir pour rien (${collected}/${specialBlocksTotal} Éther).`,
      `Pas totalement nul, mais tellement décevant. On dirait un drosophile qui tente de résoudre une équation différentielle (${collected}/${specialBlocksTotal} Éther).`,
      `Il y a du progrès, mais si peu... C'est comme vouloir éteindre un incendie en crachant de minuscules gouttes d'acide (${collected}/${specialBlocksTotal} Éther).`
    ];
    const descsEN = [
      `You snatched a few crystals, but your strategy is still on par with a blind gnat. Shoo, back to the incubator, you are far from ready (${collected}/${specialBlocksTotal} Ether).`,
      `The swarm believed in you for exactly seven seconds. Then they realized you were sending them all to a useless death (${collected}/${specialBlocksTotal} Ether).`,
      `Not completely useless, but majorly disappointing. Watching you is like watching a fruit fly attempt differential calculus (${collected}/${specialBlocksTotal} Ether).`,
      `There is progress, but so minuscule... It's like trying to put out a forest fire by spitting tiny droplets of acid (${collected}/${specialBlocksTotal} Ether).`
    ];
    roastTitle = language === 'FR' ? titlesFR[roastIndex] : titlesEN[roastIndex];
    roastDesc = language === 'FR' ? descsFR[roastIndex] : descsEN[roastIndex];
  } else if (percentage <= 75) {
    const titlesFR = [
      "🎗️ L'ASPIRANT DU DIMANCHE",
      "🤏 LE GUERRIER DU PRESQUE-MOITIÉ",
      "🧠 LE NEURONE EN SURCHAUFFE",
      "🐌 LE COULISSEUR DE LIMACES"
    ];
    const titlesEN = [
      "🎗️ THE WEEKEND PROTO-PRODIGY",
      "🤏 THE ALMOST-AVERAGE COMMANDER",
      "🧠 THE OVERHEATING WEAK LINK",
      "🐌 THE SLUG GLIDER"
    ];
    const descsFR = [
      `Un score presque honorable. Malheureusement, « presque » ne sauve pas les fesses de la Reine de l'extinction totale (${collected}/${specialBlocksTotal} Éther).`,
      `Vous aviez fait la moitié du chemin, et puis paf... un excès de confiance absurde s'est transformé en suicide d'essaim (${collected}/${specialBlocksTotal} Éther).`,
      `Vos moucherons spores savaient viser, mais votre propre cerveau a manqué de carburant ADN au pire moment. Les parasites vous saluent (${collected}/${specialBlocksTotal} Éther).`,
      `Pas mal, vous commencez à comprendre comment bouger la colonie. Mais le niveau d'erreur reste trop élevé (${collected}/${specialBlocksTotal} Éther).`
    ];
    const descsEN = [
      `An almost honorable score. Sadly, 'almost' does not shield the Queen Mother from total extinction (${collected}/${specialBlocksTotal} Ether).`,
      `You were halfway there, and then boom... overconfidence morphed into a collective swarm suicide (${collected}/${specialBlocksTotal} Ether).`,
      `Your Spore Bombers knew how to aim, but your brain flatlined on DNA at the worst absolute millisecond (${collected}/${specialBlocksTotal} Ether).`,
      `Not bad, you're finally grasping how to move the colony. But your error rate remains too high (${collected}/${specialBlocksTotal} Ether).`
    ];
    roastTitle = language === 'FR' ? titlesFR[roastIndex] : titlesEN[roastIndex];
    roastDesc = language === 'FR' ? descsFR[roastIndex] : descsEN[roastIndex];
  } else {
    const titlesFR = [
      "🔥 LE FLÉAU DU PRESQUE",
      "🤡 LE ROI DES INATTENTIFS",
      "💔 LA TRAGÉDIE AU TOUT BOUT",
      "🪦 LE COMPOST HAUT DE GAMME"
    ];
    const titlesEN = [
      "🔥 THE TRAGICALLY NEAR",
      "🤡 THE CLOWN OF OVERPOWER",
      "💔 THE FINISHING LINE CRASH",
      "🪦 THE HIGH-END COMPOST"
    ];
    const descsFR = [
      `Mourir si près du but ? C'est de l'art à ce niveau de ridicule. Un dernier effort et vous étiez une légende (${collected}/${specialBlocksTotal} Éther).`,
      `La victoire vous tendait les bras, mais vous avez préféré faire un câlin affectueux à un groupe de criquets géants radioactifs (${collected}/${specialBlocksTotal} Éther).`,
      `Vous avez récolté presque tout l'Éther de la zone, mais vous avez oublié de surveiller les PV de la Reine Mère, n'est-ce pas (${collected}/${specialBlocksTotal} Éther) ?`,
      `Argh ! C'était tellement chaud qu'on pouvait déjà entendre l'hymne de la ruche. Vos ancêtres sont fiers, mais déçus (${collected}/${specialBlocksTotal} Éther).`
    ];
    const descsEN = [
      `Dying this close to the goal? That is pure performance art at this tier of failure (${collected}/${specialBlocksTotal} Ether).`,
      `Victory was reaching out to you, but you preferred hugging a cluster of radioactive mammoth locusts (${collected}/${specialBlocksTotal} Ether).`,
      `You parsed almost the entire map's Ether, but you forgot to monitor the Queen Mother's HP bar, didn't you (${collected}/${specialBlocksTotal} Ether)?`,
      `Argh! It was so close we could already hear the core hive's victory anthem. Your ancestors are proud, but let down (${collected}/${specialBlocksTotal} Ether).`
    ];
    roastTitle = language === 'FR' ? titlesFR[roastIndex] : titlesEN[roastIndex];
    roastDesc = language === 'FR' ? descsFR[roastIndex] : descsEN[roastIndex];
  }

  return (
    <div className="absolute inset-0 bg-black/85 flex flex-col items-center justify-center px-4 text-center z-50 pointer-events-auto overflow-y-auto pt-16 pb-8 animate-fade-in">
      <div className="w-12 h-12 border border-red-500/25 rounded-full flex items-center justify-center text-red-500 bg-red-950/35 mb-3 shadow-[0_0_12px_#ef4444]">
        <span className="text-lg font-bold font-mono animate-bounce">!</span>
      </div>
      <span className="text-red-400 uppercase tracking-widest text-[9px] font-bold font-mono mb-2">
        {language === 'FR' ? 'BIOME PARASITÉ' : 'BIOME OVERRUN'}
      </span>
      <h2 className="text-2xl font-black tracking-tight text-white mb-2 uppercase">
        {language === 'FR' ? "LA REINE MÈRE S'EST ÉTEINTE" : "THE QUEEN MOTHER HAS FALLEN"}
      </h2>

      {/* Cyber-Bullying Leadership Badge */}
      <div className="mb-4 px-3 sm:px-4 py-2 bg-red-950/35 border border-red-500/25 rounded-xl max-w-sm w-full shadow-[0_2px_10px_rgba(239,68,68,0.15)] flex flex-col items-center">
        <span className="text-[8px] font-mono font-black text-rose-400 tracking-wider uppercase mb-1">
          {language === 'FR' ? '🚨 APPRÉCIATION DU COMMANDEMENT 🚨' : '🚨 STRATEGIC EFFICIENCY REPORT 🚨'}
        </span>
        <div className="text-[11px] font-extrabold text-amber-400 font-mono tracking-tight text-center">
          {roastTitle}
        </div>
      </div>

      <p className="text-[11px] max-w-md text-[#fca5a5]/95 mb-4 leading-relaxed px-5 bg-rose-950/15 py-2.5 rounded-lg border border-rose-900/10 italic text-center">
        "{roastDesc}"
      </p>

      {/* MAGNIFICENT DEDICATED ETHER CONQUEST PROGRESS CONTAINER */}
      <div className="w-full max-w-xs bg-purple-950/20 border border-purple-500/30 rounded-2xl p-4 mb-4 text-center shadow-[0_0_15px_rgba(168,85,247,0.15)] select-none">
        <div className="flex items-center justify-between font-mono text-[10px] text-purple-400 font-bold uppercase tracking-wider mb-2">
          <span>🔮 {language === 'FR' ? "Énergie d'Éther Conquise" : "Ether Energy Conquered"}</span>
          <span className="text-[12px] text-purple-300 font-black">{collected} / {specialBlocksTotal}</span>
        </div>
        
        {/* Dynamic customized beautiful progress container with glassmorphic backing */}
        <div className="w-full h-3.5 bg-black/40 border border-purple-950/45 rounded-full overflow-hidden p-0.5 shadow-[inset_0_1px_5px_rgba(0,0,0,0.8)]">
          <div 
            className="h-full bg-gradient-to-r from-purple-600 via-[#d946ef] to-[#ec4899] rounded-full transition-all duration-1000 relative shadow-[0_0_8px_#d946ef]"
            style={{ width: `${Math.max(4, percentage)}%` }}
          >
            {/* Gloss shine effect overlay */}
            <div className="absolute inset-0 bg-gradient-to-b from-white/20 to-transparent w-full h-1/2" />
          </div>
        </div>
        
        <div className="flex justify-between font-mono text-[8.5px] text-purple-400/80 mt-1.5 font-black">
          <span>0%</span>
          <span className="px-2 py-0.5 bg-purple-950/65 border border-purple-500/15 rounded text-white text-[9.5px] shadow-[0_0_6px_rgba(168,85,247,0.25)]">{percentage.toFixed(0)}%</span>
          <span>100% {language === 'FR' ? 'GRAAL' : 'GRAIL'}</span>
        </div>
      </div>

      {/* CORE STATS GRID */}
      <div className="grid grid-cols-2 gap-4 bg-[#080d09]/95 border border-emerald-950/40 p-5 rounded-2xl w-full max-w-xs mb-4 text-left font-mono text-[11px] shadow-lg">
        <div>
          <span className="text-zinc-500 text-[9px] block uppercase">
            {language === 'FR' ? 'Saisons Survolées' : 'Seasons Survived'}
          </span>
          <span className="text-sm text-white font-bold">{stats.wave} {language === 'FR' ? 'Saisons' : 'Seasons'}</span>
        </div>
        <div>
          <span className="text-zinc-500 text-[9px] block uppercase">
            {language === 'FR' ? 'Parasites Éliminés' : 'Parasites Purged'}
          </span>
          <span className="text-sm text-white font-bold">{stats.enemiesKilled} {language === 'FR' ? 'Criquets' : 'Locusts'}</span>
        </div>
        <div>
          <span className="text-zinc-500 text-[9px] block uppercase">
            {language === 'FR' ? 'Cycle de Survie' : 'Survival Duration'}
          </span>
          <span className="text-sm text-white font-bold">{Math.floor(stats.timeElapsed / 60)}m {Math.floor(stats.timeElapsed % 60)}s</span>
        </div>
        <div>
          <span className="text-zinc-500 text-[9px] block uppercase">
            {language === 'FR' ? 'Score Ancestral' : 'Ancestor High-Score'}
          </span>
          <span className="text-sm text-emerald-400 font-bold">{stats.score} PTS</span>
        </div>
      </div>

      {/* SOCIAL MEDIA SCORE AND APP LINK SHARING PANEL */}
      <div className="w-full max-w-xs bg-zinc-950/75 border border-[#10b981]/15 rounded-2xl p-4 mb-4 text-center shadow-lg">
        <div className="flex items-center justify-center space-x-1.5 text-emerald-400 text-[9px] font-mono font-bold tracking-wider uppercase mb-3">
          <Share2 className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
          <span>{language === 'FR' ? 'PARTAGER MA PROUESSSE' : 'SHARE MY BIOLOGICAL SAGA'}</span>
        </div>

        <div className="grid grid-cols-4 gap-2 mb-3">
          {/* Twitter / X Share */}
          <a
            href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(getShareText() + "\n👉 Joue ici : ")}&url=${encodeURIComponent(shareUrl)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-col items-center justify-center py-2.5 rounded-xl bg-zinc-900/40 border border-zinc-900 hover:border-zinc-700/80 transition-all hover:scale-105 group"
            title={language === 'FR' ? 'Partager sur X (Twitter)' : 'Share on X (Twitter)'}
          >
            <svg className="w-4 h-4 text-zinc-400 group-hover:text-white transition-colors fill-current" viewBox="0 0 24 24">
              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
            </svg>
            <span className="text-[7.5px] font-mono text-zinc-500 group-hover:text-zinc-300 mt-1">X</span>
          </a>

          {/* WhatsApp Share */}
          <a
            href={`https://api.whatsapp.com/send?text=${encodeURIComponent(getShareText() + "\n👉 " + (language === 'FR' ? "Joue ici : " : "Play here: ") + shareUrl)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-col items-center justify-center py-2.5 rounded-xl bg-zinc-900/40 border border-zinc-900 hover:border-emerald-850/60 transition-all hover:scale-105 group"
            title={language === 'FR' ? 'Partager sur WhatsApp' : 'Share on WhatsApp'}
          >
            <svg className="w-4 h-4 text-zinc-400 group-hover:text-emerald-400 transition-colors fill-current" viewBox="0 0 24 24">
              <path d="M17.472 14.382c-.022-.015-.072-.03-.122-.05s-.618-.304-.713-.338-.17-.052-.243.05-.282.338-.344.402-.124.075-.245.024A9.799 9.799 0 0112.54 12c-.859-.8-1.571-1.63-1.848-2.09-.08-.137-.008-.21.06-.278.06-.062.136-.15.175-.21a1.2 1.2 0 00.08-.13c.045-.09.023-.17-.01-.24-.033-.07-.282-.688-.387-.944-.1-.23-.205-.2-.282-.204-.064 0-.138-.003-.21-.003s-.188.026-.287.133c-.098.107-.376.368-.376.897 0 .53.385 1.04.44 1.11.053.07 1.574 2.406 3.813 3.38.532.23 1.135.344 1.649.332.57-.013 1.144-.311 1.303-.755.158-.445.158-.826.111-.905-.047-.08-.17-.124-.244-.153zM12 2C6.477 2 2 6.477 2 12c0 2.01.593 3.88 1.61 5.44L2 22l4.72-1.55C8.16 21.36 9.99 22 12 22c5.523 0 10-4.477 10-10S17.523 2 12 2zm0 18c-1.84 0-3.55-.53-5.01-1.44l-.36-.22-2.8 1.04.56-2.68-.24-.38A7.957 7.957 0 014 12c0-4.41 3.59-8 8-8s8 3.59 8 8-3.59 8-8 8z" />
            </svg>
            <span className="text-[7.5px] font-mono text-zinc-500 group-hover:text-emerald-400 mt-1">WhatsApp</span>
          </a>

          {/* Facebook Share */}
          <a
            href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-col items-center justify-center py-2.5 rounded-xl bg-zinc-900/40 border border-zinc-900 hover:border-blue-800/60 transition-all hover:scale-105 group"
            title={language === 'FR' ? 'Partager sur Facebook' : 'Share on Facebook'}
          >
            <svg className="w-4 h-4 text-zinc-400 group-hover:text-blue-400 transition-colors fill-current" viewBox="0 0 24 24">
              <path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3v3h-3v6.95c4.56-.93 8-4.96 8-9.75z" />
            </svg>
            <span className="text-[7.5px] font-mono text-zinc-500 group-hover:text-blue-400 mt-1">Facebook</span>
          </a>

          {/* LinkedIn Share */}
          <a
            href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-col items-center justify-center py-2.5 rounded-xl bg-zinc-900/40 border border-zinc-900 hover:border-sky-750/60 transition-all hover:scale-105 group"
            title={language === 'FR' ? 'Partager sur LinkedIn' : 'Share on LinkedIn'}
          >
            <svg className="w-4 h-4 text-zinc-400 group-hover:text-sky-400 transition-colors fill-current" viewBox="0 0 24 24">
              <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" />
            </svg>
            <span className="text-[7.5px] font-mono text-zinc-500 group-hover:text-sky-400 mt-1">LinkedIn</span>
          </a>
        </div>

        {/* Copy Link to Clipboard */}
        <button
          onClick={handleCopyLink}
          className={`w-full py-1.5 px-3 rounded-lg border font-mono text-[9px] uppercase tracking-wider flex items-center justify-center space-x-1.5 transition-all cursor-pointer ${
            copied
              ? 'bg-emerald-950/45 border-emerald-500/40 text-emerald-300 shadow-[2_4px_12px_rgba(16,185,129,0.15)]'
              : 'bg-zinc-900/30 border-zinc-850 hover:border-zinc-700 text-zinc-400 hover:text-zinc-200'
          }`}
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-zinc-400" />}
          <span>{copied ? (language === 'FR' ? 'SCORES & LIEN COPIÉS !' : 'SCORES & LINK COPIED!') : (language === 'FR' ? 'COPIER LA SÉRIE & LIEN' : 'COPY STORY & LINK')}</span>
        </button>
      </div>

      {/* HIGHLY STRATEGIC AD-RENEWAL OPTION FOR A 2ND LIFE */}
      <div className="w-full max-w-xs bg-[#040804]/90 border border-emerald-900/15 rounded-2xl p-4 mb-4 text-center shadow-md">
        {!hasRevivedThisRun ? (
          <div className="flex flex-col items-center w-full">
            <div className="flex items-center space-x-1.5 text-emerald-400 text-[9px] font-mono font-bold tracking-wider uppercase mb-1.5">
              <Tv className="w-3 h-3 text-emerald-400 animate-pulse" />
              <span>Ad par Adsterra</span>
            </div>
            <p className="text-[10px] text-zinc-400 mb-3 font-sans leading-snug">
              {language === 'FR' 
                ? "Bénéficiez d'une seconde chance immédiate (+3s d'invulnérabilité) en écoutant un court spot publicitaire." 
                : "Earn an immediate second chance (+3s invulnerability shielding) by screening a swift partner spot."}
            </p>
            <button
              type="button"
              onClick={handleStartRewardVideo}
              aria-label="Regarder une annonce sponsorisée"
              className="w-full py-3 bg-gradient-to-r from-amber-600 to-[#881337] hover:from-amber-500 hover:to-[#9f1239] border border-amber-500/20 text-white font-mono tracking-widest uppercase text-[9.5px] font-bold rounded-xl shadow-[0_4px_16px_rgba(245,158,11,0.28)] transition-all duration-300 transform hover:scale-[1.03] cursor-pointer inline-flex items-center justify-center space-x-2"
            >
              <Heart className="w-3.5 h-3.5 text-red-400" />
              <span>{language === 'FR' ? "REVIVRE AVEC 1 VIE🎬" : "REVIVE & CONTINUE 🎬"}</span>
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-center text-[9px] font-mono text-zinc-600 font-bold uppercase space-x-1.5 py-1">
            <AlertCircle className="w-3.5 h-3.5" />
            <span>{language === 'FR' ? "Récompense de survie déjà consommée" : "One-shot recovery already spent"}</span>
          </div>
        )}
      </div>

      {/* RESTART ACTIONS */}
      <div className="flex flex-col gap-2 w-full max-w-xs">
        <button
          type="button"
          onClick={() => onRestart(selectedDifficulty)}
          className="w-full py-2.5 bg-zinc-950 hover:bg-zinc-900 border border-zinc-850 hover:border-zinc-700 text-zinc-300 font-extrabold tracking-widest uppercase text-[10px] rounded-full transition-all cursor-pointer"
        >
          {language === 'FR' ? "RECOMMENCER À ZÉRO" : "RESTART ENTIRE RUN"}
        </button>
      </div>

      {/* Static Adsterra Banner Placeholder */}
      <div className="w-full max-w-xs mt-3">
        <AdsterraBanner placement="GAMEOVER" language={language} />
      </div>
    </div>
  );
}
