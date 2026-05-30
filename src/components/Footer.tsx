/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { SwarmType, SWARM_PROFILES, Insect, Upgrades } from '../types';
import { useLanguage } from '../utils/LanguageContext';

interface FooterProps {
  selectedSwarm: SwarmType | 'ALL';
  setSelectedSwarm: (swarm: SwarmType | 'ALL') => void;
  dna: number;
  gameStatus: 'MENU' | 'PLAYING' | 'PAUSED' | 'GAMEOVER';
  onRestart: () => void;
  insectsList: Insect[];
  queenHp: number;
  queenMaxHp: number;
  upgrades: Upgrades;
}

export default function Footer({
  selectedSwarm,
  setSelectedSwarm,
  gameStatus,
  onRestart,
  insectsList,
  queenHp,
  queenMaxHp,
  upgrades,
}: FooterProps) {
  const { language, t } = useLanguage();

  // Multiplier or counter of alive insects
  const getInsectCount = (type: SwarmType) => {
    return insectsList.filter(i => i.type === type).length;
  };

  // Swarm cumulative HP calculation
  const getSwarmHp = (type: SwarmType) => {
    return insectsList.filter(i => i.type === type).reduce((sum, item) => sum + item.hp, 0);
  };

  if (gameStatus !== 'PLAYING' && gameStatus !== 'PAUSED') return null;

  // Profiles of unit cards
  const cards = [
    {
      id: 'ALL' as const,
      short: language === 'FR' ? 'TOUT' : 'ALL',
      title: t('RUCHE'),
      desc: t('Tous les swarms'),
      color: 'border-emerald-600/20 bg-emerald-950/5 hover:border-emerald-500/40',
      activeColor: 'border-emerald-400 bg-emerald-900/40 text-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.3)]',
      textColor: 'text-emerald-400',
      headcount: insectsList.filter(i => i.type !== SwarmType.QUEEN).length,
      maxHeadcount: 30, // 12 + 8 + 4 + 6 = 30
      currentHp: insectsList.reduce((sum, item) => sum + item.hp, 0),
      maxHp: insectsList.reduce((sum, item) => sum + item.maxHp, 0) || 1000,
    },
    {
      id: SwarmType.QUEEN,
      short: language === 'FR' ? 'REI' : 'QUN',
      title: t('REINE'),
      desc: t('Reine Mère du Nid'),
      color: 'border-rose-600/20 bg-rose-950/5 hover:border-rose-500/40',
      activeColor: 'border-rose-400 bg-rose-900/40 text-rose-300 shadow-[0_0_15px_rgba(244,63,94,0.3)]',
      textColor: 'text-rose-400',
      headcount: 1,
      maxHeadcount: 1,
      currentHp: queenHp,
      maxHp: queenMaxHp,
    },
    {
      id: SwarmType.SMG,
      short: language === 'FR' ? 'MCH' : 'STG',
      title: t('DARDEURS'),
      desc: t('Moucherons rapides'),
      color: 'border-[#14b8a6]/20 bg-teal-950/5 hover:border-[#14b8a6]/40',
      activeColor: 'border-[#14b8a6] bg-teal-900/40 text-teal-300 shadow-[0_0_15px_rgba(20,184,166,0.3)]',
      textColor: 'text-teal-400',
      headcount: getInsectCount(SwarmType.SMG),
      maxHeadcount: SWARM_PROFILES[SwarmType.SMG].count,
      currentHp: getInsectCount(SwarmType.SMG) > 0 ? getSwarmHp(SwarmType.SMG) / getInsectCount(SwarmType.SMG) : 0,
      maxHp: (() => {
        const level = upgrades[SwarmType.SMG]?.hp ?? 0;
        const baseVal = 100;
        return baseVal * (1 + level * 0.05);
      })(),
    },
    {
      id: SwarmType.SHOTGUN,
      short: language === 'FR' ? 'SCR' : 'SHL',
      title: t('CARAPACES'),
      desc: t('Proches défenseurs'),
      color: 'border-orange-500/20 bg-orange-950/5 hover:border-orange-500/40',
      activeColor: 'border-orange-400 bg-orange-900/40 text-orange-300 shadow-[0_0_15px_rgba(249,115,22,0.3)]',
      textColor: 'text-orange-400',
      headcount: getInsectCount(SwarmType.SHOTGUN),
      maxHeadcount: SWARM_PROFILES[SwarmType.SHOTGUN].count,
      currentHp: getInsectCount(SwarmType.SHOTGUN) > 0 ? getSwarmHp(SwarmType.SHOTGUN) / getInsectCount(SwarmType.SHOTGUN) : 0,
      maxHp: (() => {
        const level = upgrades[SwarmType.SHOTGUN]?.hp ?? 0;
        const baseVal = 150;
        return baseVal * (1 + level * 0.05);
      })(),
    },
    {
      id: SwarmType.SNIPER,
      short: language === 'FR' ? 'MNT' : 'MNT',
      title: t('MANTES'),
      desc: t('Traqueurs de canopée'),
      color: 'border-yellow-500/20 bg-yellow-950/5 hover:border-yellow-500/40',
      activeColor: 'border-yellow-400 bg-yellow-900/40 text-yellow-300 shadow-[0_0_15px_rgba(234,179,8,0.3)]',
      textColor: 'text-yellow-400',
      headcount: getInsectCount(SwarmType.SNIPER),
      maxHeadcount: SWARM_PROFILES[SwarmType.SNIPER].count,
      currentHp: getInsectCount(SwarmType.SNIPER) > 0 ? getSwarmHp(SwarmType.SNIPER) / getInsectCount(SwarmType.SNIPER) : 0,
      maxHp: (() => {
        const level = upgrades[SwarmType.SNIPER]?.hp ?? 0;
        const baseVal = 80;
        return baseVal * (1 + level * 0.05);
      })(),
    },
    {
      id: SwarmType.GRENADE,
      short: language === 'FR' ? 'SPO' : 'SPO',
      title: t('SPORES'),
      desc: t("Bombardiers d'acide"),
      color: 'border-purple-500/20 bg-purple-950/5 hover:border-purple-500/40',
      activeColor: 'border-purple-400 bg-purple-900/40 text-purple-300 shadow-[0_0_15px_rgba(168,85,247,0.3)]',
      textColor: 'text-purple-400',
      headcount: getInsectCount(SwarmType.GRENADE),
      maxHeadcount: SWARM_PROFILES[SwarmType.GRENADE].count,
      currentHp: getInsectCount(SwarmType.GRENADE) > 0 ? getSwarmHp(SwarmType.GRENADE) / getInsectCount(SwarmType.GRENADE) : 0,
      maxHp: (() => {
        const level = upgrades[SwarmType.GRENADE]?.hp ?? 0;
        const baseVal = 100;
        return baseVal * (1 + level * 0.05);
      })(),
    },
  ];

  return (
    <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 bg-[#080d09]/85 backdrop-blur-md border border-emerald-950/40 p-1 sm:p-2 rounded-2xl flex items-center space-x-1 sm:space-x-2 shadow-[0_10px_35px_rgba(0,0,0,0.65)] max-w-[96%] select-none overflow-x-auto pointer-events-auto">
      {/* Mini bio tabs */}
      <div className="flex space-x-1 sm:space-x-1.5 items-center">
        {cards.map(card => {
          const isSelected = selectedSwarm === card.id;
          const isLow = card.id !== 'ALL' && card.headcount === 0;

          return (
            <div
              key={card.id}
              onClick={() => setSelectedSwarm(card.id)}
              className={`flex flex-col sm:flex-row items-center sm:space-x-2 space-y-1 sm:space-y-0 px-1 py-1 sm:px-3 sm:py-2 rounded-lg sm:rounded-xl border transition-all duration-200 cursor-pointer ${
                isSelected ? card.activeColor : isLow ? 'border-red-950/40 bg-red-950/10 opacity-70' : card.color
              }`}
            >
              {/* Circular Swarm Symbol */}
              <div className={`w-[25px] h-[25px] sm:w-7 sm:h-7 rounded-full flex flex-col items-center justify-center font-bold text-[7.5px] sm:text-[9px] shrink-0 font-mono ${
                isSelected
                  ? 'bg-zinc-950 border border-current'
                  : isLow
                  ? 'bg-red-950/50 text-red-500 border border-red-500/25'
                  : 'bg-zinc-950/65 text-zinc-400 border border-zinc-900'
              }`}>
                <span>{card.short}</span>
              </div>

              {/* Text info and Health for Desktop */}
              <div className="hidden sm:flex flex-col items-start w-24">
                <span className="text-white text-[10px] font-bold tracking-tight leading-none truncate w-full">
                  {card.title}
                </span>
                
                {/* Custom Swarm Health indicators under title */}
                <div className="flex justify-between w-full text-[8.5px] font-mono leading-none mt-1">
                  <span className={isLow ? 'text-red-500 animate-pulse font-bold' : 'text-zinc-500'}>
                    {card.headcount}/{card.maxHeadcount}
                  </span>
                  <span className={`${card.currentHp === 0 ? 'text-red-500/80' : card.currentHp < (card.maxHp * 0.4) ? 'text-yellow-500' : 'text-emerald-400'}`}>
                    {Math.round(card.currentHp)}<span className="text-[7px] text-zinc-500 ml-0.5">HP</span>
                  </span>
                </div>

                {/* Miniature Horizontal Swarm Health slider */}
                <div className="w-full h-[3px] bg-zinc-950 rounded-full mt-1 overflow-hidden border border-zinc-900/30">
                  <div
                    className={`h-full transition-all duration-300 ${
                      card.currentHp === 0
                        ? 'bg-transparent'
                        : card.currentHp < (card.maxHp * 0.3)
                        ? 'bg-red-500 animate-pulse'
                        : card.currentHp < (card.maxHp * 0.6)
                        ? 'bg-amber-400'
                        : card.id === 'ALL'
                        ? 'bg-emerald-400'
                        : card.id === SwarmType.SMG
                        ? 'bg-[#14b8a6]'
                        : card.id === SwarmType.SHOTGUN
                        ? 'bg-orange-500'
                        : card.id === SwarmType.SNIPER
                        ? 'bg-yellow-400'
                        : 'bg-purple-500'
                    }`}
                    style={{ width: `${(card.currentHp / card.maxHp) * 100}%` }}
                  />
                </div>
              </div>

              {/* Sub-compact Text & Health info for Mobile Portrait */}
              <div className="flex sm:hidden flex-col items-center w-7">
                {/* Headcount ratio (very small) */}
                <span className={`text-[7.5px] font-mono leading-none ${isLow ? 'text-red-500 font-extrabold animate-pulse' : 'text-zinc-400'}`}>
                  {card.headcount}
                </span>

                {/* Micro HP slider */}
                <div className="w-full h-1 bg-zinc-950 rounded-full mt-0.5 overflow-hidden border border-zinc-900/20">
                  <div
                    className={`h-full ${
                      card.currentHp === 0
                        ? 'bg-transparent'
                        : card.currentHp < (card.maxHp * 0.3)
                        ? 'bg-red-500'
                        : card.currentHp < (card.maxHp * 0.6)
                        ? 'bg-amber-400'
                        : card.id === 'ALL'
                        ? 'bg-emerald-400'
                        : card.id === SwarmType.SMG
                        ? 'bg-[#14b8a6]'
                        : card.id === SwarmType.SHOTGUN
                        ? 'bg-orange-500'
                        : card.id === SwarmType.SNIPER
                        ? 'bg-yellow-400'
                        : 'bg-purple-500'
                    }`}
                    style={{ width: `${Math.min(100, (card.currentHp / (card.maxHp || 1)) * 100)}%` }}
                  />
                </div>
              </div>

            </div>
          );
        })}
      </div>
    </div>
  );
}
