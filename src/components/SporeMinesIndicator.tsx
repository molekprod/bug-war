/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

interface SporeMinesIndicatorProps {
  gameStatus: 'MENU' | 'PLAYING' | 'PAUSED' | 'GAMEOVER';
  bombCount: number;
  bombLimit: number;
  language: 'FR' | 'EN';
}

export function SporeMinesIndicator({
  gameStatus,
  bombCount,
  bombLimit,
  language,
}: SporeMinesIndicatorProps) {
  if (gameStatus !== 'PLAYING' && gameStatus !== 'PAUSED') {
    return null;
  }

  return (
    <div className="absolute bottom-4 left-4 z-20 flex bg-[#0d090d]/90 border border-[#2f193c] backdrop-blur-md px-3 py-1.5 rounded-2xl items-center space-x-2.5 shadow-[0_5px_15px_rgba(0,0,0,0.55)]">
      <span className="text-[14px]">💣</span>
      <div className="flex flex-col text-left">
        <span className="text-[8px] font-mono text-purple-400 font-bold uppercase tracking-wider">
          Mines Spores (Max {bombLimit})
        </span>
        <div className="flex items-center space-x-1.5 mt-0.5">
          {Array.from({ length: bombLimit }).map((_, idx) => {
            const available = idx >= bombCount; // Available indicator light when placed count is lower
            return (
              <div
                key={idx}
                className={`w-4 h-4 rounded-full flex items-center justify-center border transition-all duration-300 ${
                  available
                    ? 'bg-purple-900/40 border-purple-500 shadow-[0_0_8px_rgba(168,85,247,0.45)] text-[9px] text-purple-300 font-bold'
                    : 'bg-zinc-950 border-zinc-800 text-[9px] text-zinc-600'
                }`}
              >
                {available ? '▲' : '•'}
              </div>
            );
          })}
        </div>
      </div>
      <div className="border-l border-purple-900/40 pl-2.5 max-w-[130px]">
        <p className="text-[8px] text-zinc-400 leading-tight">
          {language === 'FR' 
            ? "Maintenir le clic / l'appui pour verrouiller une cible de minage." 
            : "Hold left click / touch to lock and mine Ether blocks."}
        </p>
      </div>
    </div>
  );
}
