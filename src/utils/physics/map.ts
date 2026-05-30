/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Upgrades, Particle, DnaPoint } from '../../types';
import { gameAudio } from '../gameAudio';
import QRCode from 'qrcode';
import { triggerCrateActivation } from './crates';

interface GameState {
  qrGrid?: { cols: number; rows: number; cellSize: number; grid: number[]; hp: number[] };
  particles: Particle[];
  specialBlocksRemaining?: number;
  combatLogs: { text: string; tint: string; timer: number }[];
  dnaPoints: DnaPoint[];
  score: number;
  hasWonConquest?: boolean;
}

function isCloseToEtherBlock(grid: number[], cols: number, rows: number, idx: number, radius: number): boolean {
  const col = idx % cols;
  const row = Math.floor(idx / cols);
  for (let r = row - radius; r <= row + radius; r++) {
    for (let c = col - radius; c <= col + radius; c++) {
      if (r < 0 || r >= rows || c < 0 || c >= cols) continue;
      if (grid[r * cols + c] === 4) {
        return true;
      }
    }
  }
  return false;
}

/**
 * GENERATE QR-CODE PROCEDURAL LABYRINTH MAP
 */
export function generateQrCodeMap(cols: number, rows: number, cellSize: number, qrText?: string) {
  let resultGrid: { cols: number; rows: number; cellSize: number; grid: number[]; hp: number[] };

  if (qrText && qrText.trim().length > 0) {
    try {
      const textToEncode = qrText.trim();
      // Generate genuine QR Code modules matrix
      const qrList = QRCode.create(textToEncode, { errorCorrectionLevel: 'M' });
      const qrSize = qrList.modules.size; // This is the side length typically 21, 25, 29, 33...

      // Grid will have margins of at least 2 block units, scaling to the target cols/rows
      const targetCols = Math.max(cols, qrSize + 4);
      const targetRows = Math.max(rows, qrSize + 4);
      const grid = new Array(targetCols * targetRows).fill(0);
      const hp = new Array(targetCols * targetRows).fill(500);

      const offsetCol = Math.floor((targetCols - qrSize) / 2);
      const offsetRow = Math.floor((targetRows - qrSize) / 2);

      for (let r = 0; r < targetRows; r++) {
        for (let c = 0; c < targetCols; c++) {
          const idx = r * targetCols + c;

          // 1. Establish the 4 corners as Healing Oasis Ponds (Type 2):
          if (r < 5 && c < 5) {
            grid[idx] = 2; // Healing water pond
            continue;
          }
          if (r < 5 && c >= targetCols - 5) {
            grid[idx] = 2; // Healing water pond
            continue;
          }
          if (r >= targetRows - 5 && c < 5) {
            grid[idx] = 2; // Healing water pond
            continue;
          }
          if (r >= targetRows - 5 && c >= targetCols - 5) {
            grid[idx] = 2; // Healing water pond
            continue;
          }

          // 2. Also keep a safe buffer zone of 2 extra cells around the top-left oasis (Queen Mother zone)
          if (r < 7 && c < 7) {
            grid[idx] = 0; // Standard walkable grass clearing to avoid suffocating the queen
            continue;
          }

          // 3. Map QR modules inside the grid
          const qrCol = c - offsetCol;
          const qrRow = r - offsetRow;
          if (qrCol >= 0 && qrCol < qrSize && qrRow >= 0 && qrRow < qrSize) {
            let isBlack = false;
            // Retrieve modules in safe format
            if (typeof qrList.modules.get === 'function') {
              isBlack = !!qrList.modules.get(qrRow, qrCol);
            } else if ((qrList.modules as any).data) { // buffer fallback
              isBlack = !!(qrList.modules as any).data[qrRow * qrSize + qrCol];
            }

            if (isBlack) {
              grid[idx] = 1; // Destructible Wall
            } else {
              grid[idx] = 0; // Walkable path
            }
          }
        }
      }

      resultGrid = { cols: targetCols, rows: targetRows, cellSize, grid, hp };
    } catch (err) {
      console.warn("Failed to generate QRCode, fallback to procedural", err);
      resultGrid = generateProceduralFallback(cols, rows, cellSize);
    }
  } else {
    resultGrid = generateProceduralFallback(cols, rows, cellSize);
  }

  // POST-PROCESS: Transform about 12% of type 1 cells (destructible walls) into type 4 Special Ether blocks
  const wallIndices: number[] = [];
  for (let i = 0; i < resultGrid.grid.length; i++) {
    if (resultGrid.grid[i] === 1) {
      wallIndices.push(i);
    }
  }

  // Convert 12% of walls, with a reasonable floor/ceiling
  const targetSpecialCount = Math.max(8, Math.min(30, Math.floor(wallIndices.length * 0.12)));
  if (wallIndices.length > 0) {
    for (let s = 0; s < targetSpecialCount; s++) {
      // Pick a wall index evenly distributed
      const selectIdx = Math.floor((s / targetSpecialCount) * wallIndices.length);
      const cellIdx = wallIndices[selectIdx];
      resultGrid.grid[cellIdx] = 4; // Type 4 = Bioluminescent Special Ether Block
      resultGrid.hp[cellIdx] = 1000; // Double the health of a normal wall (1000 hp)
    }
  }

  // POST-PROCESS 2: Place TNT (type 5) and Nitro (type 6) boxes sequentially in areally isolated configurations
  // Filter candidates to ensure crates are not placed too close to Special Ether blocks (type 4)
  let remainingWallIndices: number[] = [];
  let currentCheckRadius = 3;
  while (currentCheckRadius >= 0) {
    remainingWallIndices = [];
    for (let i = 0; i < resultGrid.grid.length; i++) {
      if (resultGrid.grid[i] === 1) {
        if (currentCheckRadius === 0 || !isCloseToEtherBlock(resultGrid.grid, resultGrid.cols, resultGrid.rows, i, currentCheckRadius)) {
          remainingWallIndices.push(i);
        }
      }
    }
    // If we have at least 15 candidates remaining, or if we've relaxed the check to 0, use them!
    if (remainingWallIndices.length >= 15 || currentCheckRadius === 0) {
      break;
    }
    currentCheckRadius--;
  }

  // Modern Fisher-Yates element shuffle
  for (let i = remainingWallIndices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const temp = remainingWallIndices[i];
    remainingWallIndices[i] = remainingWallIndices[j];
    remainingWallIndices[j] = temp;
  }

  const maxCratesToPlace = Math.min(30, Math.floor(remainingWallIndices.length * 0.25));
  let tntPlaced = 0;
  let nitroPlaced = 0;

  for (const cellIdx of remainingWallIndices) {
    if (tntPlaced < maxCratesToPlace) {
      resultGrid.grid[cellIdx] = 5; // TNT Block
      resultGrid.hp[cellIdx] = 150; // Decent health, but rapid trigger
      tntPlaced++;
    } else if (nitroPlaced < maxCratesToPlace) {
      resultGrid.grid[cellIdx] = 6; // Nitro Block
      resultGrid.hp[cellIdx] = 10;  // Minimal health (triggers instantly on standard contact/dmg)
      nitroPlaced++;
    } else {
      break;
    }
  }

  return resultGrid;
}

function generateProceduralFallback(cols: number, rows: number, cellSize: number) {
  // Standard procedural QR fallback code
  const grid = new Array(cols * rows).fill(0);
  const hp = new Array(cols * rows).fill(500); // Each Wall starts at 500 HP

  // a. Construct the corner square zones as Healing Oasis Ponds (Type 2)
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 5; c++) {
      grid[r * cols + c] = 2; // Type 2 = Sacred water pond
    }
  }

  for (let r = 0; r < 5; r++) {
    for (let c = cols - 5; c < cols; c++) {
      grid[r * cols + c] = 2; // Type 2 = Sacred water pond
    }
  }

  for (let r = rows - 5; r < rows; r++) {
    for (let c = 0; c < 5; c++) {
      grid[r * cols + c] = 2; // Type 2 = Sacred water pond
    }
  }

  for (let r = rows - 5; r < rows; r++) {
    for (let c = cols - 5; c < cols; c++) {
      grid[r * cols + c] = 2; // Type 2 = Sacred water pond
    }
  }

  // b. Lay down typical QR Code timings bars (alternating pillars)
  // Horizontal timing bar at row 7
  for (let c = 5; c < cols - 5; c++) {
    if (c % 2 === 0) {
      grid[7 * cols + c] = 1;
    }
  }
  // Vertical timing bar at col 7
  for (let r = 5; r < rows - 5; r++) {
    if (r % 2 === 0) {
      grid[r * cols + 7] = 1;
    }
  }

  // c. Place authentic 3x3 QR code Alignment Pattern
  // Center centered around (row 12, col 17)
  for (let r = 10; r <= 12; r++) {
    for (let c = 15; c <= 17; c++) {
      if (r === 11 && c === 16) {
        grid[r * cols + c] = 0; // hollow center
      } else {
        grid[r * cols + c] = 1;
      }
    }
  }

  // d. Procedurally fill the remaining grid randomly with QR module chunks
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      if (grid[idx] !== 0) continue; // Skip timing bars and corners

      // Give a ~30% chance for block placement
      const rand = Math.sin(r * 29.3 + c * 59.7) * 0.5 + 0.5;
      if (rand < 0.32) {
        grid[idx] = 1; // Destructible Wall
      }
    }
  }

  return { cols, rows, cellSize, grid, hp };
}

export function damageWallCell(
  s: GameState,
  idx: number,
  damage: number,
  impactX: number,
  impactY: number,
  isFriendly: boolean = true
) {
  if (!s.qrGrid) return;
  const currentType = s.qrGrid.grid[idx];
  
  if (currentType === 5 || currentType === 6) {
    if (!isFriendly) return; // Non-friendly/Enemy projectile hits crate -> solid impact but NO explosion trigger/activation!
    const col = idx % s.qrGrid.cols;
    const row = Math.floor(idx / s.qrGrid.cols);
    triggerCrateActivation(s, idx, col, row);
    return;
  }

  if (currentType !== 1 && currentType !== 4) return; // not a destructible block

  s.qrGrid.hp[idx] -= damage;

  // Spawn neon hit sparkles
  const sparkColor = currentType === 4 ? '#d946ef' : '#4b5563';
  if (Math.random() < 0.35) {
    s.particles.push({
      x: impactX,
      y: impactY,
      vx: (Math.random() - 0.5) * 3,
      vy: (Math.random() - 0.5) * 3,
      life: 0,
      maxLife: 15,
      size: 1.5 + Math.random() * 2,
      color: sparkColor,
      alpha: 0.85,
    });
  }

  if (s.qrGrid.hp[idx] <= 0) {
    const isSpecialBlock = currentType === 4;
    s.qrGrid.grid[idx] = 0; // Destroy!

    if (isSpecialBlock) {
      gameAudio.playSquadHealCollected(); // Play shiny sound effect
      
      if (s.specialBlocksRemaining !== undefined) {
        s.specialBlocksRemaining = Math.max(0, s.specialBlocksRemaining - 1);
      }

      const countLeft = s.specialBlocksRemaining ?? 0;
      s.combatLogs.push({
        text: `💠 BIOMATÉRIAU D'ÉTHER STRATÉGIQUE RÉCUPÉRÉ ! [Reste: ${countLeft}]`,
        tint: '#f472b6',
        timer: 180
      });

      // Award a beautiful bunch of crystals
      const crystalCount = 5;
      for (let k = 0; k < crystalCount; k++) {
        const offsetCol = idx % s.qrGrid.cols;
        const offsetRow = Math.floor(idx / s.qrGrid.cols);
        const spawnX = offsetCol * s.qrGrid.cellSize + s.qrGrid.cellSize / 2 + (Math.random() - 0.5) * 20;
        const spawnY = offsetRow * s.qrGrid.cellSize + s.qrGrid.cellSize / 2 + (Math.random() - 0.5) * 20;
        
        s.dnaPoints.push({
          id: `ether-${idx}-${k}-${Math.random()}`,
          x: spawnX,
          y: spawnY,
          value: 1, // 1 cristal d'ether per item
          magnetized: false,
          isEtherCrystal: true
        } as any);
      }

      // Explode neon purple debris
      for (let f = 0; f < 18; f++) {
        const tempAng = Math.random() * Math.PI * 2;
        const speed = 1.2 + Math.random() * 4.0;
        s.particles.push({
          x: impactX,
          y: impactY,
          vx: Math.cos(tempAng) * speed,
          vy: Math.sin(tempAng) * speed,
          life: 0,
          maxLife: 35 + Math.random() * 20,
          size: 2.2 + Math.random() * 2.5,
          color: '#d946ef',
          alpha: 0.95,
        });
      }

      // Victory Conquest Trigger!
      if (countLeft === 0 && !s.hasWonConquest) {
        s.hasWonConquest = true;
        s.combatLogs.push({
          text: `👑 CONQUÊTE ACCOMPLIE ! TOUS LES BLOCS DE CODES SONT PURIFIÉS ! Score +10,000 pts`,
          tint: '#f43f5e',
          timer: 350
        });
        s.score += 10000;
        gameAudio.playUpgrade(); // Ascension melody!
      }
    } else {
      // Normal wall crumbled
      s.combatLogs.push({ text: "CHEMIN OUVERT PAR DESTRUCTION DU QR CODE !", tint: '#34d399', timer: 120 });
      for (let f = 0; f < 10; f++) {
        s.particles.push({
          x: impactX,
          y: impactY,
          vx: (Math.random() - 0.5) * 2.8,
          vy: (Math.random() - 0.5) * 2.8,
          life: 0,
          maxLife: 25,
          size: 2.0 + Math.random() * 2,
          color: '#4b5563',
          alpha: 0.8,
        });
      }
    }
  }
}
