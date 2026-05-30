/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { Sparkles, EyeOff, Radio } from 'lucide-react';

interface AdsterraBannerProps {
  placement: 'START_MENU' | 'MUTATION_PANEL' | 'PAUSED_OVERLAY' | 'GAMEOVER';
  language: 'FR' | 'EN';
}

export function AdsterraBanner({ placement, language }: AdsterraBannerProps) {
  const [visible, setVisible] = useState(true);
  const containerRef = useRef<HTMLDivElement>(null);

  const isMutation = placement === 'MUTATION_PANEL';
  const adKey = isMutation ? '254faf9d9fb420a61ad19c114d24b637' : 'c7c8cee18683fd42f93a11fe3a2ad637';
  const width = isMutation ? 320 : 468;
  const height = isMutation ? 50 : 60;

  useEffect(() => {
    if (!visible || !containerRef.current) return;

    // Reset container contents
    containerRef.current.innerHTML = '';

    try {
      // Set the global atOptions object required by the ad script
      (window as any).atOptions = {
        'key': adKey,
        'format': 'iframe',
        'height': height,
        'width': width,
        'params': {}
      };

      // Create a wrapper div to hold the iframe injection safely
      const adWrapper = document.createElement('div');
      adWrapper.className = "flex justify-center items-center w-full overflow-hidden";
      adWrapper.style.height = `${height}px`;

      // Append inline script declaring local config for robust execution
      const configScript = document.createElement('script');
      configScript.innerHTML = `
        atOptions = {
          'key' : '${adKey}',
          'format' : 'iframe',
          'height' : ${height},
          'width' : ${width},
          'params' : {}
        };
      `;

      // Main external loader script
      const mainScript = document.createElement('script');
      mainScript.src = `https://www.highperformanceformat.com/${adKey}/invoke.js`;
      mainScript.async = true;

      adWrapper.appendChild(configScript);
      adWrapper.appendChild(mainScript);
      containerRef.current.appendChild(adWrapper);
    } catch (err) {
      console.warn("Failed to load dynamic Adsterra ad script:", err);
    }

    return () => {
      // Clean up on component unmount or visibility toggling
      if (containerRef.current) {
        containerRef.current.innerHTML = '';
      }
    };
  }, [visible, placement, adKey, width, height]);

  if (!visible) {
    return (
      <div className="w-full max-w-[490px] mx-auto flex justify-end">
        <button
          onClick={() => setVisible(true)}
          className="text-[8px] font-mono text-zinc-650 hover:text-emerald-400 bg-black/40 px-2 py-0.5 rounded border border-zinc-900/40 transition-all cursor-pointer"
        >
          {language === 'FR' ? 'Afficher la pub' : 'Show Ad'}
        </button>
      </div>
    );
  }

  return (
    <div className="w-full max-w-[490px] mx-auto my-2 animate-fade-in select-none">
      <div className="bg-[#030604]/95 border border-emerald-950/60 rounded-xl relative overflow-hidden shadow-md flex flex-col hover:border-emerald-500/40 transition-all">
        {/* Ad Tag top rail */}
        <div className="flex items-center justify-between px-2.5 py-1 bg-emerald-950/20 border-b border-emerald-950/35 text-[7px] font-mono text-zinc-500 tracking-wider">
          <div className="flex items-center space-x-1">
            <Radio className="w-2.5 h-2.5 text-amber-500 animate-pulse" />
            <span className="font-bold text-amber-500/90">SPONSORED</span>
            <span className="text-zinc-650">|</span>
            <span className="uppercase text-emerald-500/70">
              {isMutation 
                ? (language === 'FR' ? 'Alliance Évolutive' : 'Evolutionary Alliance') 
                : (language === 'FR' ? 'Partenaire Essaim' : 'Swarm Partner')}
            </span>
          </div>
          <button
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setVisible(false);
            }}
            title={language === 'FR' ? 'Masquer cette annonce' : 'Hide this advertisement'}
            className="text-zinc-500 hover:text-red-400 transition-colors cursor-pointer select-none"
          >
            <EyeOff className="w-2.5 h-2.5" />
          </button>
        </div>

        {/* Ad Container Area */}
        <div 
          className="p-1.5 flex justify-center items-center relative bg-[#040805]"
          style={{ minHeight: `${height + 12}px` }}
        >
          {/* Eco Loading Placeholder underneath highperformanceformat iframe */}
          <div className="absolute inset-0 flex items-center justify-center space-x-2.5 pointer-events-none text-zinc-600/60 z-0">
            <Sparkles className="w-3.5 h-3.5 text-emerald-900/40 animate-spin-slow animate-pulse" />
            <span className="text-[8px] font-mono tracking-widest uppercase">
              {language === 'FR' 
                ? 'CHARGE DE L\'ESPACE PARTENAIRE...' 
                : 'SYNCHRONIZING AD LINK...'}
            </span>
          </div>

          {/* Actual Inject Container (z-10 to stay on top of loading text) */}
          <div 
            ref={containerRef} 
            className="relative z-10 overflow-hidden rounded bg-black/20"
            style={{ width: `${width}px`, height: `${height}px` }}
          />
        </div>
      </div>
    </div>
  );
}
