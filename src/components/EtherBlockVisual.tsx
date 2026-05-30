import React from 'react';

interface EtherBlockVisualProps {
  size?: number;
}

export const EtherBlockVisual: React.FC<EtherBlockVisualProps> = ({ size = 120 }) => {
  return (
    <div 
      className="relative flex items-center justify-center select-none"
      style={{ width: size, height: size }}
    >
      {/* Outer ambient glow */}
      <div className="absolute inset-0 bg-purple-500/20 rounded-full blur-2xl animate-pulse" />
      
      {/* Interactive 3D SVG Cube */}
      <svg 
        width="100%" 
        height="100%" 
        viewBox="0 0 120 120" 
        fill="none" 
        xmlns="http://www.w3.org/2000/svg"
        className="relative z-10 filter drop-shadow-[0_0_15px_rgba(168,85,247,0.65)] hover:scale-105 transition-transform duration-300 pointer-events-none"
      >
        <defs>
          {/* Top Face Gradient */}
          <linearGradient id="topFaceGlow" x1="60" y1="20" x2="60" y2="55" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#d946ef" />
            <stop offset="100%" stopColor="#a855f7" />
          </linearGradient>

          {/* Left Face Gradient */}
          <linearGradient id="leftFaceGlow" x1="25" y1="55" x2="60" y2="90" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#8b5cf6" />
            <stop offset="100%" stopColor="#6d28d9" />
          </linearGradient>

          {/* Right Face Gradient */}
          <linearGradient id="rightFaceGlow" x1="60" y1="55" x2="95" y2="90" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#7c3aed" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#4c1d95" />
          </linearGradient>

          {/* Core Energy Pulse */}
          <radialGradient id="etherCore" cx="60" cy="55" r="30" fx="60" fy="55" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#f472b6" stopOpacity="1" />
            <stop offset="40%" stopColor="#c084fc" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#a855f7" stopOpacity="0" />
          </radialGradient>

          {/* Holographic scanner laser */}
          <linearGradient id="laserGlow" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f43f5e" stopOpacity="0" />
            <stop offset="50%" stopColor="#ec4899" stopOpacity="1" />
            <stop offset="100%" stopColor="#d946ef" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Floating background circuit sparkles */}
        <g opacity="0.45" className="animate-pulse">
          <circle cx="20" cy="30" r="1.5" fill="#f472b6" />
          <circle cx="100" cy="40" r="1" fill="#c084fc" />
          <circle cx="35" cy="85" r="2" fill="#d946ef" />
          <circle cx="85" cy="80" r="1.2" fill="#a855f7" />
        </g>

        {/* Pulsating background energy sphere */}
        <circle cx="60" cy="55" r="24" fill="url(#etherCore)">
          <animate 
            attributeName="r" 
            values="18;26;18" 
            dur="3.5s" 
            repeatCount="indefinite" 
          />
        </circle>

        {/* ==== 3D CUBE MODEL ==== */}
        
        {/* 1. Left Face of Cube */}
        <path 
          d="M 25 55 L 60 75 L 60 110 L 25 90 Z" 
          fill="url(#leftFaceGlow)" 
          stroke="#c084fc" 
          strokeWidth="1" 
          strokeLinejoin="round" 
        />

        {/* 2. Right Face of Cube */}
        <path 
          d="M 60 75 L 95 55 L 95 90 L 60 110 Z" 
          fill="url(#rightFaceGlow)" 
          stroke="#a855f7" 
          strokeWidth="1" 
          strokeLinejoin="round" 
        />

        {/* 3. Top Face of Cube */}
        <path 
          d="M 60 20 L 95 55 L 60 75 L 25 55 Z" 
          fill="url(#topFaceGlow)" 
          stroke="#f472b6" 
          strokeWidth="1.5" 
          strokeLinejoin="round" 
        />

        {/* Glowing Matrix circuits on the faces (To match QR-code block motif) */}
        
        {/* Top Face Patterns */}
        <path 
          d="M 38 48 L 60 37 L 82 48" 
          stroke="#fdf2ff" 
          strokeWidth="1.2" 
          strokeLinecap="round" 
          opacity="0.8" 
        />
        <path 
          d="M 48 51 L 60 45 L 72 51" 
          stroke="#f9a8d4" 
          strokeWidth="1" 
          strokeLinecap="round" 
          opacity="0.95" 
        />
        <circle cx="60" cy="37" r="1.8" fill="#ffffff" />

        {/* Left Face Patterns */}
        <path 
          d="M 35 65 L 50 74 L 50 95" 
          stroke="#e9d5ff" 
          strokeWidth="1" 
          strokeLinecap="round" 
          opacity="0.75" 
        />
        <path 
          d="M 42 78 L 42 98" 
          stroke="#f472b6" 
          strokeWidth="1.2" 
          strokeLinecap="round" 
          opacity="0.8" 
        />
        <circle cx="50" cy="95" r="1.5" fill="#f472b6" />

        {/* Right Face Patterns */}
        <path 
          d="M 85 65 L 70 74 L 70 95" 
          stroke="#f472b6" 
          strokeWidth="1" 
          strokeLinecap="round" 
          opacity="0.7" 
        />
        <path 
          d="M 78 78 L 78 98" 
          stroke="#fbf2ff" 
          strokeWidth="1.2" 
          strokeLinecap="round" 
          opacity="0.9" 
        />
        <circle cx="70" cy="95" r="1.5" fill="#fdf2ff" />

        {/* Core Laser Ring Overlay (Dynamic rotation) */}
        <ellipse cx="60" cy="62" rx="42" ry="16" stroke="url(#laserGlow)" strokeWidth="2" opacity="0.8" className="animate-pulse">
          <animateTransform 
            attributeName="transform" 
            type="rotate" 
            from="0 60 62" 
            to="360 60 62" 
            dur="6s" 
            repeatCount="indefinite" 
          />
        </ellipse>
      </svg>
    </div>
  );
};
