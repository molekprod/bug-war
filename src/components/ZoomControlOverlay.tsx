/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ZoomIn, ZoomOut } from 'lucide-react';

interface ZoomControlOverlayProps {
  gameStatus: 'MENU' | 'PLAYING' | 'PAUSED' | 'GAMEOVER';
  cameraZoom: number;
  setCameraZoom: (zoom: number) => void;
}

export function ZoomControlOverlay({
  gameStatus,
  cameraZoom,
  setCameraZoom,
}: ZoomControlOverlayProps) {
  if (gameStatus !== 'PLAYING' && gameStatus !== 'PAUSED') {
    return null;
  }

  return (
    <div className="absolute top-[72px] sm:top-20 right-4 z-20 flex items-center space-x-1 sm:space-x-2">
      <div className="flex bg-[#080d09]/90 border border-[#142516] backdrop-blur-md px-1.5 py-1 sm:px-2.5 sm:py-1.5 rounded-2xl items-center space-x-1.5 shadow-[0_5px_15px_rgba(0,0,0,0.5)]">
        <button
          onClick={() => setCameraZoom(1.0)}
          title="Zoom combat (1.0x)"
          className={`flex items-center space-x-0.5 sm:space-x-1 px-2 py-1 rounded-xl font-mono text-[9px] sm:text-[10px] font-bold border transition-all cursor-pointer ${
            cameraZoom === 1.0
              ? 'bg-emerald-950/60 text-emerald-300 border-emerald-500/40 shadow-[0_0_8px_rgba(16,185,129,0.25)]'
              : 'bg-transparent text-zinc-500 border-transparent hover:text-zinc-300 hover:bg-zinc-950/30'
          }`}
        >
          <ZoomIn className="w-3 h-3 text-emerald-400" />
          <span className="hidden xs:inline">DÉTAIL</span>
          <span>1.0x</span>
        </button>
        <button
          onClick={() => setCameraZoom(0.65)}
          title="Zoom tactique (0.65x)"
          className={`flex items-center space-x-0.5 sm:space-x-1 px-2 py-1 rounded-xl font-mono text-[9px] sm:text-[10px] font-bold border transition-all cursor-pointer ${
            cameraZoom === 0.65
              ? 'bg-amber-950/40 text-amber-300 border-amber-500/30 shadow-[0_0_8px_rgba(245,158,11,0.15)]'
              : 'bg-transparent text-zinc-500 border-transparent hover:text-zinc-300 hover:bg-zinc-950/30'
          }`}
        >
          <span className="text-[10px] leading-none">🔍</span>
          <span className="hidden xs:inline">SECTEUR</span>
          <span>0.65x</span>
        </button>
        <button
          onClick={() => setCameraZoom(0.38)}
          title="Zoom global (0.38x)"
          className={`flex items-center space-x-0.5 sm:space-x-1 px-2 py-1 rounded-xl font-mono text-[9px] sm:text-[10px] font-bold border transition-all cursor-pointer ${
            cameraZoom === 0.38
              ? 'bg-[#1e3a8a]/40 text-[#bae6fd] border-[#0284c7]/40 shadow-[0_0_8px_rgba(56,189,248,0.25)]'
              : 'bg-transparent text-zinc-500 border-transparent hover:text-zinc-300 hover:bg-zinc-950/30'
          }`}
        >
          <ZoomOut className="w-3 h-3 text-sky-400" />
          <span className="hidden xs:inline">CARTE</span>
          <span>0.38x</span>
        </button>
        
        <div className="hidden md:flex border-l border-emerald-950/30 pl-2 text-[8px] font-mono text-zinc-500 font-bold uppercase tracking-wider">
          [Z]
        </div>
      </div>
    </div>
  );
}
