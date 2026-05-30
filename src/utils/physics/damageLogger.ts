import { SwarmType } from '../../types';

export function logUnitDamage(
  s: { language?: 'FR' | 'EN'; combatLogs: { text: string; tint: string; timer: number }[] },
  unitType: SwarmType,
  damage: number,
  source: 'PROJECTILE' | 'MELEE' | 'EXPLOSIVE_PARASITE' | 'FRIENDLY_FIRE_BOMB'
) {
  const isFr = s.language === 'FR';
  const nameMap: Record<SwarmType, { fr: string; en: string }> = {
    [SwarmType.QUEEN]: { fr: 'REINE 👑', en: 'QUEEN 👑' },
    [SwarmType.SMG]: { fr: 'FAUCHETTE ⚔️', en: 'SCYTHE SWARM ⚔️' },
    [SwarmType.SHOTGUN]: { fr: 'GARDE CARAPACE 🛡️', en: 'CARAPACE GUARD 🛡️' },
    [SwarmType.SNIPER]: { fr: 'ÉLITE DU DARD 🎯', en: 'STINGER ELITE 🎯' },
    [SwarmType.GRENADE]: { fr: 'BOMBIER SPORE 💣', en: 'SPORE BOMBER 💣' },
  };

  const unitName = nameMap[unitType] ? (isFr ? nameMap[unitType].fr : nameMap[unitType].en) : unitType;
  
  let sourceStr = '';
  if (isFr) {
    if (source === 'PROJECTILE') sourceStr = 'projectiles parasitaires';
    else if (source === 'MELEE') sourceStr = 'parasites au corps-à-corps';
    else if (source === 'EXPLOSIVE_PARASITE') sourceStr = 'Explosion d\'un Parasite Volatil!';
    else if (source === 'FRIENDLY_FIRE_BOMB') sourceStr = 'TIR AMI de spore-bombe!';
  } else {
    if (source === 'PROJECTILE') sourceStr = 'parasite projectiles';
    else if (source === 'MELEE') sourceStr = 'melee locust swarm';
    else if (source === 'EXPLOSIVE_PARASITE') sourceStr = 'Volatile Pest blast!';
    else if (source === 'FRIENDLY_FIRE_BOMB') sourceStr = 'FRIENDLY FIRE spore-bomb!';
  }

  const roundedDamage = Math.round(damage);
  if (roundedDamage <= 0) return;

  const text = isFr
    ? `💥 [DÉGÂTS] ${unitName} a reçu -${roundedDamage} PV (${sourceStr})`
    : `💥 [DAMAGE] ${unitName} took -${roundedDamage} HP (${sourceStr})`;

  const tint = (unitType === SwarmType.QUEEN) ? '#f43f5e' : '#f97316';
  
  s.combatLogs.push({ text, tint, timer: 140 });

  // Limit combatLogs size to avoid memory growth / UI clutter (last 30 logs)
  if (s.combatLogs.length > 50) {
    s.combatLogs.shift();
  }
}
