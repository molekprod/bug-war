/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  SwarmType,
  EnemyType,
  SWARM_PROFILES,
  Insect,
  Enemy,
  FungalBomb,
  FirePool,
} from '../types';
import { performanceConfig } from './performanceConfig';

/**
 * Draws the QR Code Map Grid (cells of walls, water pools, and floor styles) with dynamic viewport culling (Frustum Culling)
 */
export function drawQrGrid(
  ctx: CanvasRenderingContext2D,
  qrGrid: { cols: number; rows: number; cellSize: number; grid: number[]; hp: number[] },
  cameraX?: number,
  cameraY?: number,
  viewWidth?: number,
  viewHeight?: number,
  zoomVal?: number
) {
  const { cols, rows, cellSize, grid, hp } = qrGrid;
  ctx.save();

  // Calculate viewport boundaries inside world space to skip drawing hidden offscreen cells
  let minX = -cellSize;
  let maxX = cols * cellSize + cellSize;
  let minY = -cellSize;
  let maxY = rows * cellSize + cellSize;

  if (cameraX !== undefined && cameraY !== undefined && viewWidth !== undefined && viewHeight !== undefined) {
    const zoom = zoomVal ?? 1.0;
    const halfW = (viewWidth / 2) / zoom;
    const halfH = (viewHeight / 2) / zoom;
    minX = cameraX - halfW - cellSize;
    maxX = cameraX + halfW + cellSize;
    minY = cameraY - halfH - cellSize;
    maxY = cameraY + halfH + cellSize;
  }

  for (let r = 0; r < rows; r++) {
    const ty = r * cellSize;
    if (ty < minY || ty > maxY) continue; // Row is completely off-screen!

    for (let c = 0; c < cols; c++) {
      const lx = c * cellSize;
      if (lx < minX || lx > maxX) continue; // Cell is off-screen!

      const type = grid[r * cols + c];
      if (type === 0) continue; // Walkable path

      if (type === 1) {
        // Destructible QR Code block (ancient matrix stone)
        const blockHp = hp[r * cols + c] ?? 500;
        const pct = Math.max(0, blockHp / 500);

        if (zoomVal !== undefined && zoomVal <= 0.5) {
          // SIMPLE PERFORMANCE MODE FOR WIDE ZOOM
          ctx.fillStyle = pct < 0.35 ? '#1a1f1a' : pct < 0.7 ? '#272f26' : '#333e32';
          ctx.fillRect(lx, ty, cellSize, cellSize);
          ctx.strokeStyle = pct < 0.5 ? 'rgba(74, 222, 128, 0.15)' : 'rgba(16, 185, 129, 0.4)';
          ctx.lineWidth = 1;
          ctx.strokeRect(lx + 1, ty + 1, cellSize - 2, cellSize - 2);
        } else {
          // Solid shadow beneath block
          ctx.fillStyle = 'rgba(2, 6, 3, 0.75)';
          ctx.fillRect(lx + 4, ty + 6, cellSize - 4, cellSize - 6);

          // Core block color based on health (darker/more-cracked when low)
          ctx.fillStyle = pct < 0.35 ? '#1a1f1a' : pct < 0.7 ? '#272f26' : '#333e32';
          ctx.fillRect(lx, ty, cellSize - 2, cellSize - 2);

          // Draw modern/cybernetic QR circuit veins
          ctx.strokeStyle = pct < 0.5 ? 'rgba(74, 222, 128, 0.15)' : 'rgba(16, 185, 129, 0.45)';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(lx + 6, ty + 6, cellSize - 14, cellSize - 14);

          // Centered solid sub-matrix block (authentic QR module pixel)
          ctx.fillStyle = pct < 0.5 ? '#111827' : '#040705';
          ctx.fillRect(lx + cellSize * 0.28, ty + cellSize * 0.28, cellSize * 0.44, cellSize * 0.44);

          if (pct < 1.0) {
            // Cracked lines when hit
            ctx.strokeStyle = 'rgba(244, 63, 94, 0.45)'; // Crimson crack highlight
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(lx, ty);
            ctx.lineTo(lx + cellSize * (1 - pct), ty + cellSize * pct);
            ctx.moveTo(lx + cellSize, ty);
            ctx.lineTo(lx + cellSize * pct, ty + cellSize * (1 - pct));
            ctx.stroke();
          }
        }
      } else if (type === 4) {
        // Special Bioluminescent Ether Block (crystalline purple, double HP = 1000)
        const blockHp = hp[r * cols + c] ?? 1000;
        const pct = Math.max(0, blockHp / 1000);

        if (zoomVal !== undefined && zoomVal <= 0.5) {
          // SIMPLE PERFORMANCE MODE FOR WIDE ZOOM
          ctx.fillStyle = pct < 0.35 ? '#3b0764' : pct < 0.7 ? '#581c87' : '#701a75';
          ctx.fillRect(lx, ty, cellSize, cellSize);
          ctx.strokeStyle = `rgba(217, 70, 239, ${0.4 + pct * 0.45})`;
          ctx.lineWidth = 1.5;
          ctx.strokeRect(lx + 1, ty + 1, cellSize - 2, cellSize - 2);
        } else {
          // Solid magenta / deep violet shadow underneath block
          ctx.fillStyle = 'rgba(88, 28, 135, 0.65)';
          ctx.fillRect(lx + 4, ty + 6, cellSize - 4, cellSize - 6);

          // Core crystalline block color (deeper/darker violet when cracked/low hp)
          ctx.fillStyle = pct < 0.35 ? '#3b0764' : pct < 0.7 ? '#581c87' : '#701a75';
          ctx.fillRect(lx, ty, cellSize - 2, cellSize - 2);

          // Glowing outer neon shield
          ctx.strokeStyle = `rgba(217, 70, 239, ${0.4 + pct * 0.45})`;
          ctx.lineWidth = 2.5;
          ctx.strokeRect(lx + 4, ty + 4, cellSize - 10, cellSize - 10);

          // Internal glowing diamond/crystal shape (authentic premium QR target block)
          ctx.fillStyle = pct < 0.5 ? '#1e1b4b' : '#f43f5e';
          ctx.beginPath();
          ctx.moveTo(lx + cellSize / 2, ty + 12);
          ctx.lineTo(lx + cellSize - 12, ty + cellSize / 2);
          ctx.lineTo(lx + cellSize / 2, ty + cellSize - 12);
          ctx.lineTo(lx + 12, ty + cellSize / 2);
          ctx.closePath();
          ctx.fill();

          // Shimmering crystalline circuit veins in cyber magenta
          const pulse = Math.sin(Date.now() / 200 + r * 3 + c * 5) * 0.15 + 0.85;
          ctx.strokeStyle = `rgba(232, 121, 249, ${pulse * 0.85})`;
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          // Cross shimmer veins
          ctx.moveTo(lx + cellSize * 0.3, ty + cellSize * 0.3);
          ctx.lineTo(lx + cellSize * 0.7, ty + cellSize * 0.7);
          ctx.moveTo(lx + cellSize * 0.7, ty + cellSize * 0.3);
          ctx.lineTo(lx + cellSize * 0.3, ty + cellSize * 0.7);
          ctx.stroke();

          if (pct < 1.0) {
            // Purple hot cracks when damaged
            ctx.strokeStyle = 'rgba(253, 224, 71, 0.85)'; // Yellow energy cracks leaking out of crystals!
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(lx + 2, ty + 2);
            ctx.lineTo(lx + cellSize * (1 - pct), ty + cellSize * pct);
            ctx.moveTo(lx + cellSize - 2, ty + 2);
            ctx.lineTo(lx + cellSize * pct, ty + cellSize * (1 - pct));
            ctx.stroke();
          }
        }
      } else if (type === 2) {
        // Glowing Sacred Oasis Pools (Cyan & Emerald healing water)
        const time = Date.now();
        const pulse = Math.sin(time / 300) * 0.12 + 0.88;

        if (zoomVal !== undefined && zoomVal <= 0.5) {
          // SIMPLE PERFORMANCE MODE FOR WIDE ZOOM
          ctx.fillStyle = 'rgba(6, 95, 70, 0.4)';
          ctx.fillRect(lx, ty, cellSize, cellSize);
          ctx.strokeStyle = `rgba(16, 185, 129, 0.25)`;
          ctx.lineWidth = 1;
          ctx.strokeRect(lx, ty, cellSize, cellSize);
        } else {
          // Liquid pool fill: deep, rich double-layered turquoise/cyan water
          const bgGrad = ctx.createLinearGradient(lx, ty, lx + cellSize, ty + cellSize);
          bgGrad.addColorStop(0, 'rgba(4, 47, 46, 0.4)');     // Deep forest teal
          bgGrad.addColorStop(0.5, 'rgba(6, 182, 212, 0.18)'); // Radiant cyan water
          bgGrad.addColorStop(1, 'rgba(16, 185, 129, 0.22)');  // Uplifting green emerald (health)
          ctx.fillStyle = bgGrad;
          ctx.fillRect(lx, ty, cellSize, cellSize);

          // Subtly outline the cell with a glowing bio-boundary of pure life
          ctx.strokeStyle = `rgba(16, 185, 129, ${0.12 + pulse * 0.08})`;
          ctx.lineWidth = 1.0;
          ctx.strokeRect(lx, ty, cellSize, cellSize);

          // Animated expanding water ripples (creates sense of flowing energy)
          const rippleFactor = (time / 1800 + r * 0.3 + c * 0.4) % 1.0;
          const rippleRadius = (cellSize * 0.5) * rippleFactor;
          ctx.strokeStyle = `rgba(34, 211, 238, ${0.18 * (1.0 - rippleFactor) * pulse})`;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(lx + cellSize / 2, ty + cellSize / 2, rippleRadius, 0, Math.PI * 2);
          ctx.stroke();

          // Shimmering ripple square boundary (inside the cell bounds)
          ctx.strokeStyle = `rgba(52, 211, 153, ${0.14 * pulse})`;
          ctx.lineWidth = 1.5;
          ctx.strokeRect(lx + 4, ty + 4, cellSize - 8, cellSize - 8);

          // Floating luminous white/emerald healing cross "+" marks & health sparkle sparkles
          const driftY = (time / 80 + r * 20 + c * 40) % cellSize;
          const crossY = ty + cellSize - driftY;
          const crossX = lx + cellSize * 0.5 + Math.sin(time / 200 + r) * (cellSize * 0.25);
          
          ctx.fillStyle = `rgba(34, 211, 238, ${0.35 * pulse})`;
          ctx.beginPath();
          ctx.arc(lx + cellSize * 0.25, ty + cellSize * 0.3, 1.2, 0, Math.PI * 2);
          ctx.arc(lx + cellSize * 0.75, ty + cellSize * 0.65, 1.5, 0, Math.PI * 2);
          ctx.fill();

          // Active float-up healing "+" symbol (representing health of the Oasis pools)
          ctx.strokeStyle = `rgba(16, 185, 129, ${0.5 * (1.0 - driftY / cellSize)})`;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          // vertical line
          ctx.moveTo(crossX, crossY - 3.5);
          ctx.lineTo(crossX, crossY + 3.5);
          // horizontal line
          ctx.moveTo(crossX - 3.5, crossY);
          ctx.lineTo(crossX + 3.5, crossY);
          ctx.stroke();

          // Floating organic lilypad leaves (representing lush green nature and organic life)
          const leafPulseX = lx + cellSize * 0.6 + Math.sin(time / 450 + r) * 2;
          const leafPulseY = ty + cellSize * 0.4 + Math.cos(time / 450 + c) * 1.5;
          ctx.fillStyle = 'rgba(16, 185, 129, 0.45)';
          ctx.beginPath();
          ctx.arc(leafPulseX, leafPulseY, 4, 0.1 * Math.PI, 1.8 * Math.PI); // Pacman-like circle cut represent a lily pad!
          ctx.fill();

          // Tiny lotus flower center (white & magenta core) inside the main lilypad
          ctx.fillStyle = `rgba(244, 63, 94, ${0.7 * pulse})`; // Soft rose pink flower center
          ctx.beginPath();
          ctx.arc(leafPulseX, leafPulseY, 1.3, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (type === 5) {
        // --- Crash Bandicoot style TNT crate (type 5) ---
        const cellIdx = r * cols + c;
        const fuse = (qrGrid as any).tntFuses?.find((f: any) => f.idx === cellIdx);
        const isTicking = !!fuse;
        const timeFactor = isTicking ? fuse.timer : 3.0;

        // Shadow
        ctx.fillStyle = 'rgba(2, 6, 3, 0.75)';
        ctx.fillRect(lx + 4, ty + 6, cellSize - 4, cellSize - 6);

        // Core TNT box color: pulsing fiery red if ticking
        let boxColor = '#b91c1c'; // default deep solid red
        if (isTicking) {
          const flashPulse = Math.sin(Date.now() / (timeFactor * 40 + 15)) > 0;
          boxColor = flashPulse ? '#f87171' : '#b91c1c';
        }
        ctx.fillStyle = boxColor;
        ctx.fillRect(lx, ty, cellSize - 2, cellSize - 2);

        // Outer security black border
        ctx.strokeStyle = '#1e1b4b';
        ctx.lineWidth = 2.0;
        ctx.strokeRect(lx + 1, ty + 1, cellSize - 4, cellSize - 4);

        // Yellow-black warning stripes on the background inside box corners
        ctx.strokeStyle = '#facc15'; // yellow highlight strips
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(lx + 4, ty + cellSize * 0.2);
        ctx.lineTo(lx + cellSize * 0.2, ty + 4);
        ctx.moveTo(lx + cellSize - 4, ty + cellSize * 0.8);
        ctx.lineTo(lx + cellSize * 0.8, ty + cellSize - 4);
        ctx.stroke();

        // Monospace prominent "TNT" text in Center
        ctx.fillStyle = '#ffffff';
        ctx.font = `bold ${Math.round(cellSize * 0.32)}px "Space Grotesk", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        
        if (!performanceConfig.isPerformanceMode()) {
          ctx.shadowColor = 'rgba(0,0,0,0.8)';
          ctx.shadowBlur = 4;
        }
        ctx.fillText('TNT', lx + cellSize / 2, ty + cellSize / 2);
        if (!performanceConfig.isPerformanceMode()) {
          ctx.shadowBlur = 0; // reset
        }

        // Draw counting indicator bubble if ticking
        if (isTicking) {
          const countVal = Math.ceil(timeFactor);
          // Small ticking circular overlay in the top-right corner
          ctx.fillStyle = '#facc15';
          ctx.strokeStyle = '#000000';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(lx + cellSize - 10, ty + 10, 8, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#000000';
          ctx.font = 'bold 9px "JetBrains Mono", sans-serif';
          ctx.fillText(countVal.toString(), lx + cellSize - 10, ty + 10);
        }
      } else if (type === 6) {
        // --- Crash Bandicoot style NITRO volatile crate (type 6) ---
        // Shadow
        ctx.fillStyle = 'rgba(2, 6, 3, 0.75)';
        ctx.fillRect(lx + 4, ty + 6, cellSize - 4, cellSize - 6);

        // Toxic bubbling neon green core color
        const pulse = Math.sin(Date.now() / 150 + r * 5 + c * 7) * 0.15 + 0.85;
        const opacity = 0.55 + pulse * 0.15;
        ctx.fillStyle = `rgba(16, 185, 129, ${opacity})`;
        ctx.fillRect(lx, ty, cellSize - 2, cellSize - 2);

        // Bubbling chemical sparks pulsing overlay
        ctx.fillStyle = 'rgba(52, 211, 153, 0.45)';
        ctx.beginPath();
        const bX1 = lx + cellSize * 0.3 + Math.sin(Date.now() / 200 + r) * 4;
        const bY1 = ty + cellSize * 0.4 + Math.cos(Date.now() / 200 + c) * 4;
        const bX2 = lx + cellSize * 0.7 + Math.cos(Date.now() / 250 + c) * 3;
        const bY2 = ty + cellSize * 0.7 + Math.sin(Date.now() / 250 + r) * 3;
        ctx.arc(bX1, bY1, 3, 0, Math.PI * 2);
        ctx.arc(bX2, bY2, 2.5, 0, Math.PI * 2);
        ctx.fill();

        // Neon high-warning glowing green border
        ctx.strokeStyle = '#4ade80';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(lx + 2, ty + 2, cellSize - 6, cellSize - 6);

        // Let's write "NITRO" inside
        ctx.fillStyle = '#ffffff';
        ctx.font = `bold ${Math.round(cellSize * 0.22)}px "Space Grotesk", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        
        if (!performanceConfig.isPerformanceMode()) {
          ctx.shadowColor = 'rgba(0,0,0,0.85)';
          ctx.shadowBlur = 4;
        }
        ctx.fillText('NITRO', lx + cellSize / 2, ty + cellSize / 2);
        if (!performanceConfig.isPerformanceMode()) {
          ctx.shadowBlur = 0; // reset
        }
      } else if (type === 3) {
        // Safe starting forest grass clearing
        ctx.fillStyle = 'rgba(16, 185, 129, 0.05)';
        ctx.fillRect(lx, ty, cellSize, cellSize);

        ctx.strokeStyle = 'rgba(16, 185, 129, 0.12)';
        ctx.lineWidth = 1;
        ctx.strokeRect(lx, ty, cellSize, cellSize);
      }
    }
  }

  ctx.restore();
}

/**
 * Draws active ticking biosporous fungal bombs
 */
export function drawFungalBomb(ctx: CanvasRenderingContext2D, bomb: FungalBomb) {
  ctx.save();
  ctx.translate(bomb.x, bomb.y);

  const pulse = Math.sin(Date.now() / 100) * 0.15 + 0.85;
  const sizeFactor = 10 + (1 - bomb.timer / bomb.maxTimer) * 8;

  // Outer danger radius ring - highly visible, pulsing, styled as a tactical biological bio-hazard boundary
  const pulseDangerAlpha = 0.28 + Math.sin(Date.now() / 130) * 0.08;
  ctx.strokeStyle = `rgba(244, 63, 94, ${pulseDangerAlpha})`;
  ctx.lineWidth = 1.8;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.arc(0, 0, bomb.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Soft warning fill shade representing the toxic fallout zone
  const gradientZone = ctx.createRadialGradient(0, 0, bomb.radius * 0.25, 0, 0, bomb.radius);
  gradientZone.addColorStop(0, 'rgba(168, 85, 247, 0.0)');
  gradientZone.addColorStop(0.8, 'rgba(244, 63, 94, 0.02)');
  gradientZone.addColorStop(1, `rgba(244, 63, 94, ${pulseDangerAlpha * 0.18})`);
  ctx.fillStyle = gradientZone;
  ctx.beginPath();
  ctx.arc(0, 0, bomb.radius, 0, Math.PI * 2);
  ctx.fill();

  // Pulse bioluminescent hazard field
  ctx.fillStyle = 'rgba(168, 85, 247, 0.16)';
  ctx.beginPath();
  ctx.arc(0, 0, sizeFactor * 1.5, 0, Math.PI * 2);
  ctx.fill();

  // Fused shell (magenta organic egg)
  ctx.fillStyle = '#a855f7';
  ctx.strokeStyle = '#2e1065';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 0, sizeFactor, sizeFactor * 0.82, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Core chemical heat glow
  ctx.fillStyle = `rgba(244, 63, 94, ${pulse})`;
  ctx.beginPath();
  ctx.arc(0, 0, sizeFactor * 0.45, 0, Math.PI * 2);
  ctx.fill();

  // Radial ticks ticking down countdown bar
  ctx.strokeStyle = '#f43f5e';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, sizeFactor + 5, -Math.PI / 2, (1 - bomb.timer / bomb.maxTimer) * Math.PI * 2 - Math.PI / 2);
  ctx.stroke();

  ctx.restore();
}

/**
 * Draws burning lingering incendiary floor patches
 */
export function drawFirePool(ctx: CanvasRenderingContext2D, fire: FirePool) {
  ctx.save();
  ctx.translate(fire.x, fire.y);

  const factor = Math.min(1.0, fire.timer / fire.maxTimer);
  const pulseScale = Math.sin(Date.now() / 60) * 0.05 + 0.95;
  
  // Radius reduces dynamically after the explosion
  const rad = fire.radius * pulseScale * factor;
  
  // Opacity decreases over time (desopasifie)
  const opacity = 0.35 * factor;

  // 1. Draw a clear, semi-transparent colored hazard fill inside the active area
  const gradient = ctx.createRadialGradient(0, 0, rad * 0.05, 0, 0, rad);
  gradient.addColorStop(0, `rgba(251, 146, 60, ${opacity * 1.5})`); // Vibrant light-orange center
  gradient.addColorStop(0.4, `rgba(239, 68, 68, ${opacity * 1.1})`);  // Warm red mid
  gradient.addColorStop(0.8, `rgba(185, 28, 28, ${opacity * 0.5})`);  // Darker outline
  gradient.addColorStop(1, 'rgba(0, 0, 0, 0.0)'); // Outer fade out

  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(0, 0, rad, 0, Math.PI * 2);
  ctx.fill();

  // 2. High visibility outer warning ring/circle defining where it's active
  ctx.strokeStyle = `rgba(244, 63, 94, ${0.45 * factor})`;
  ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 4]); // Dashed warning pattern
  ctx.beginPath();
  ctx.arc(0, 0, rad, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]); // Reset line dash

  // 3. Inner solid outline ring
  ctx.strokeStyle = `rgba(251, 146, 60, ${0.3 * factor})`;
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.arc(0, 0, rad * 0.75, 0, Math.PI * 2);
  ctx.stroke();

  // 4. Flickering orange sparks outlines (aesthetic)
  ctx.strokeStyle = `rgba(249, 115, 22, ${0.35 * factor})`;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let s = 0; s < 8; s++) {
    const angle = (s / 8) * Math.PI * 2 + Math.sin(Date.now() / 150 + s) * 0.2;
    const len = rad * (0.45 + (s % 2 === 0 ? 0.3 : 0.08));
    const tx = Math.cos(angle) * len;
    const ty = Math.sin(angle) * len;
    if (s === 0) ctx.moveTo(tx, ty);
    else ctx.lineTo(tx, ty);
  }
  ctx.closePath();
  ctx.stroke();

  ctx.restore();
}

/**
 * Draws a foliage canopy zone
 */
export function drawFoliage(ctx: CanvasRenderingContext2D, f: { x: number; y: number; radius: number }) {
  ctx.save();
  // Lush green blur glow
  ctx.fillStyle = 'rgba(16, 185, 129, 0.07)';
  ctx.beginPath();
  ctx.arc(f.x, f.y, f.radius * 1.1, 0, Math.PI * 2);
  ctx.fill();

  // leafy crown
  ctx.fillStyle = 'rgba(6, 70, 53, 0.42)';
  ctx.strokeStyle = 'rgba(16, 185, 129, 0.22)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // soft branch lines inside leaves
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.12)';
  for (let j = 0; j < 5; j++) {
    const offsetAng = (j * Math.PI * 2) / 5;
    const leafR = f.radius * 0.75;
    ctx.beginPath();
    ctx.moveTo(f.x, f.y);
    ctx.quadraticCurveTo(
      f.x + Math.cos(offsetAng) * leafR * 0.5 + Math.sin(offsetAng) * 8,
      f.y + Math.sin(offsetAng) * leafR * 0.5 - Math.cos(offsetAng) * 8,
      f.x + Math.cos(offsetAng) * leafR,
      f.y + Math.sin(offsetAng) * leafR
    );
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Draws procedurally solid obstacle
 */
export function drawObstacle(
  ctx: CanvasRenderingContext2D,
  o: { x: number; y: number; radius: number; type: 'boulder' | 'ancient_stump' | 'relic_stone'; visualVariation: number }
) {
  ctx.save();
  if (o.type === 'boulder') {
    ctx.fillStyle = '#242a23'; // mossy stone dark grey-green
    ctx.strokeStyle = '#415241'; // mineral veins outline
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let j = 0; j < 6; j++) {
      const ang = (j * Math.PI) / 3;
      const r = o.radius * (0.84 + Math.sin(j * 17.5 + o.visualVariation) * 0.14);
      const px = o.x + Math.cos(ang) * r;
      const py = o.y + Math.sin(ang) * r;
      if (j === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // moss spot
    ctx.fillStyle = '#14532d';
    ctx.globalAlpha = 0.6;
    ctx.beginPath();
    ctx.arc(o.x - o.radius * 0.2, o.y - o.radius * 0.2, o.radius * 0.45, 0, Math.PI * 2);
    ctx.fill();
  } else if (o.type === 'ancient_stump') {
    ctx.fillStyle = '#4c321e'; // stump dark bark brown
    ctx.strokeStyle = '#2d1f14';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(o.x, o.y, o.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#634732'; // annual rings
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(o.x, o.y, o.radius * 0.7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(o.x, o.y, o.radius * 0.4, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    // Relic stone / glowing forest monolith
    ctx.fillStyle = '#1e293b'; 
    ctx.strokeStyle = '#10b981'; // bio glowing crystal edge
    ctx.lineWidth = 1.5;
    if (!performanceConfig.isPerformanceMode()) {
      ctx.shadowColor = '#10b981';
      ctx.shadowBlur = 6;
    }
    ctx.beginPath();
    ctx.moveTo(o.x, o.y - o.radius);
    ctx.lineTo(o.x + o.radius * 0.8, o.y + o.radius * 0.5);
    ctx.lineTo(o.x - o.radius * 0.8, o.y + o.radius * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Draws active crawler/locust/spitter/sprinter enemy
 */
export function drawEnemy(ctx: CanvasRenderingContext2D, ene: Enemy) {
  ctx.save();
  ctx.translate(ene.x, ene.y);

  // Status effect: acid melt wobble
  const isCorroded = (ene.acidTimer ?? 0) > 0;
  const isBurning = (ene.burnTimer ?? 0) > 0;
  
  const meltScaleX = isCorroded ? 1.0 + Math.sin(Date.now() / 60) * 0.08 : 1.0;
  const meltScaleY = isCorroded ? 1.0 - Math.sin(Date.now() / 60) * 0.08 : 1.0;
  ctx.scale(meltScaleX, meltScaleY);

  // Scurry orientation angles
  const sAngle = Math.atan2(ene.vy, ene.vx);
  ctx.rotate(sAngle);

  const isFlashing = (ene.flashTimer ?? 0) > 0;
  if (isFlashing) {
    const bounce = 1.0 + (ene.flashTimer ?? 0) * 1.4;
    ctx.scale(bounce, bounce);
  }

  ctx.fillStyle = isFlashing ? '#ffffff' : ene.color;
  ctx.strokeStyle = isFlashing ? '#ffffff' : '#000000';
  ctx.lineWidth = 1.5;

  if (ene.type === EnemyType.LOCUST) {
    // Large heavy beetle oval
    ctx.beginPath();
    ctx.ellipse(0, 0, 18, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Beetle horns
    ctx.strokeStyle = isFlashing ? '#ffffff' : '#ef4444';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(10, 0, 8, -Math.PI / 3, Math.PI / 3, false);
    ctx.stroke();
  } else if (ene.type === EnemyType.SPITTER) {
    // Venom spitter bug segments
    ctx.fillStyle = isFlashing ? '#ffffff' : '#15803d';
    ctx.beginPath();
    ctx.ellipse(0, 0, 10, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isFlashing ? '#ffffff' : '#22c55e'; // green venom stack
    ctx.beginPath();
    ctx.ellipse(-8, 0, 8, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (ene.type === EnemyType.SPRINTER) {
    // Wasp with vibrating wings
    ctx.beginPath();
    ctx.ellipse(0, 0, 7, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = '#ffffff';
    const wingFr = Math.sin(Date.now() / 25) * 5;
    ctx.beginPath();
    ctx.ellipse(0, -5, 2, 7, wingFr / 10, 0, Math.PI * 2);
    ctx.ellipse(0, 5, 2, 7, -wingFr / 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (ene.type === EnemyType.EXPLOSIVE) {
    // Parasite Volatile / Explosive contact enemy (yellow-orange pulsate)
    const hotPulse = Math.abs(Math.sin(Date.now() / 90));
    ctx.fillStyle = isFlashing ? '#ffffff' : (hotPulse < 0.5 ? '#f97316' : '#eab308');
    ctx.strokeStyle = isFlashing ? '#ffffff' : '#cf4f10';
    ctx.lineWidth = 2;

    ctx.beginPath();
    ctx.ellipse(0, 0, 11, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Pulser bio-core indicator
    ctx.fillStyle = isFlashing ? '#ffffff' : '#ef4444';
    ctx.beginPath();
    ctx.arc(-2, 0, 4.5 * hotPulse + 2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Standard Crawler
    ctx.beginPath();
    ctx.ellipse(0, 0, 9, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Scurrying legs
    ctx.strokeStyle = isFlashing ? '#ffffff' : ene.color;
    ctx.lineWidth = 1.5;
    const legOffset = Math.sin(Date.now() / 60) * 3;
    ctx.beginPath();
    ctx.moveTo(3, 0); ctx.lineTo(6, -8 + legOffset);
    ctx.moveTo(3, 0); ctx.lineTo(6, 8 - legOffset);
    ctx.moveTo(0, 0); ctx.lineTo(-1, -7 - legOffset);
    ctx.moveTo(0, 0); ctx.lineTo(-1, 7 + legOffset);
    ctx.moveTo(-3, 0); ctx.lineTo(-6, -8 + legOffset);
    ctx.moveTo(-3, 0); ctx.lineTo(-6, 8 - legOffset);
    ctx.stroke();
  }

  // Draw HUD overlays for status effects (fire burning, acid)
  if (isBurning) {
    // Draw micro fire amber flickering overlay
    ctx.fillStyle = '#fb923c';
    const rY = Math.sin(Date.now() / 30) * 3 - 3;
    ctx.beginPath();
    ctx.moveTo(-5, -3);
    ctx.lineTo(0, -14 + rY);
    ctx.lineTo(5, -3);
    ctx.fill();
  }

  if (isCorroded) {
    // Draw green slime indicators
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.arc(4, 5, 2, 0, Math.PI * 2);
    ctx.arc(-4, -5, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Draw Health indicator
  if (ene.hp < ene.maxHp) {
    const pct = ene.hp / ene.maxHp;
    ctx.fillStyle = '#374151';
    ctx.fillRect(-10, -ene.size, 20, 3);
    ctx.fillStyle = isCorroded ? '#10b8a6' : '#ef4444'; // cyan-teal if dissolved
    ctx.fillRect(-10, -ene.size, 20 * pct, 3);
  }

  ctx.restore();
}

/**
 * Draws passive / active insects and majestic Queen mother
 */
export function drawInsect(
  ctx: CanvasRenderingContext2D,
  ins: Insect,
  isSelected: boolean
) {
  ctx.save();
  ctx.translate(ins.x, ins.y);
  
  const isBurning = (ins.burnTimer ?? 0) > 0;
  if (isBurning) {
    const shake = Math.sin(Date.now() / 20) * 1.5;
    ctx.translate(shake, 0);
  }

  ctx.rotate(ins.angle);

  const isFlashing = (ins.flashTimer ?? 0) > 0;
  if (isFlashing) {
    const bounce = 1.0 + (ins.flashTimer ?? 0) * 1.4;
    ctx.scale(bounce, bounce);
  }

  const color = SWARM_PROFILES[ins.type].color;

  if (ins.type === SwarmType.QUEEN) {
    // Majestic glowing Queen Mother
    if (!performanceConfig.isPerformanceMode()) {
      ctx.shadowColor = isFlashing ? '#ffffff' : (isBurning ? '#ea580c' : '#10b981');
      ctx.shadowBlur = 12;
    }

    ctx.fillStyle = isFlashing ? '#ffffff' : (isBurning ? '#7c2d12' : '#065f46');
    ctx.strokeStyle = isFlashing ? '#ffffff' : '#052e16';
    ctx.lineWidth = 2.5;

    ctx.beginPath();
    ctx.ellipse(-14, 0, 20, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isFlashing ? '#ffffff' : (isBurning ? '#ea580c' : '#10b981');
    ctx.beginPath();
    ctx.ellipse(4, 0, 12, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(14, 0, 8, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = isFlashing ? '#ffffff' : '#34d399';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(18, -3); ctx.quadraticCurveTo(28, -12, 34, -8);
    ctx.moveTo(18, 3); ctx.quadraticCurveTo(28, 12, 34, 8);
    ctx.stroke();
  } else {
    // Small swarm fighter
    ctx.fillStyle = isFlashing ? '#ffffff' : color;
    ctx.strokeStyle = isFlashing ? '#ffffff' : '#020617';
    ctx.lineWidth = 1.5;

    ctx.beginPath();
    ctx.ellipse(0, 0, 7, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Fluttering wings
    ctx.save();
    ctx.globalAlpha = isFlashing ? 0.95 : 0.55;
    ctx.fillStyle = isFlashing ? '#ffffff' : '#e2e8f0';
    const flutter = Math.sin(Date.now() / 20 + ins.x) * 4;
    ctx.beginPath();
    ctx.ellipse(1, -4, 2, 5, flutter / 8, 0, Math.PI * 2);
    ctx.ellipse(1, 4, 2, 5, -flutter / 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Selection outline ring
  if (isSelected) {
    ctx.strokeStyle = isFlashing ? '#ffffff' : color;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, ins.type === SwarmType.QUEEN ? 32 : 12, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Status Fire Effects on Boids
  if (isBurning) {
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.arc(0, -5, 1.8, 0, Math.PI * 2);
    ctx.arc(-2, 4, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Healing sparkles
  if ((ins.healFeedbackTimer ?? 0) > 0) {
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    // small green plus sign
    ctx.moveTo(0, -10);
    ctx.lineTo(0, -4);
    ctx.moveTo(-3, -7);
    ctx.lineTo(3, -7);
    ctx.stroke();
  }

  ctx.restore();
}
