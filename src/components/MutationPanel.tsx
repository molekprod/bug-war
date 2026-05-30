/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { 
  Shield, 
  Zap, 
  Sparkles, 
  Heart, 
  X, 
  Crown, 
  Target, 
  Flame, 
  Crosshair, 
  Bomb, 
  Dna,
  BookOpen,
  TrendingUp
} from 'lucide-react';
import { SwarmType, Upgrades, SWARM_PROFILES } from '../types';
import { useLanguage, TUTORIAL_LANG_MAPPINGS } from '../utils/LanguageContext';
import { AdsterraBanner } from './AdsterraBanner';

interface MutationPanelProps {
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
  upgrades: Upgrades;
  onUpgrade: (category: SwarmType | 'general' | 'ether', field: string, cost: number) => void;
  selectedSwarm: SwarmType | 'ALL';
  setSelectedSwarm: (swarm: SwarmType | 'ALL') => void;
  dna: number;
  etherCrystals: number;
  wave: number;
  gameStatus: 'MENU' | 'PLAYING' | 'PAUSED' | 'GAMEOVER';
  larvae: number;
  maxLarvae: number;
  onBuyLarva: () => void;
  specialBlocksRemaining?: number;
  specialBlocksTotal?: number;
  difficulty?: 'MOYEN' | 'DUR' | 'IMPOSSIBLE';
}

// Complete interactive tutorial dictionary for each unit tab
const UNIT_TUTORIALS: Record<string, { role: string; desc: string; stats: string[]; tips: string[] }> = {
  general: {
    role: "REINE MÈRE (Cœur de l'Oasis)",
    desc: "C'est le centre névralgique du biome. Si ses points de vie descendent à 0, la partie est perdue.",
    stats: [
      "Auto-Défense : Tire des dards empoisonnés de près",
      "Gestation : Génère passivement des larves au fil du temps"
    ],
    tips: [
      "Soignez-la en la ramenant près du puits d'eau bénite central.",
      "Protégez-la activement en plaçant d'autres insectes devant elle."
    ]
  },
  [SwarmType.SMG]: {
    role: "MOUCHERONS DARDEURS (Fusil Léger / Harcèlement)",
    desc: "Nuée d'assaut d'une vivacité extrême. Harcèle continuellement les ennemis avec une cadence folle.",
    stats: [
      "Cadence : Ultra-rapide",
      "Dégâts : Faibles et précis"
    ],
    tips: [
      "Parfaits pour éliminer les petits ennemis rapides (Sprinters/Spitters).",
      "Déplacez-les rapidement pour saturer de larges lignes ennemies."
    ]
  },
  [SwarmType.SHOTGUN]: {
    role: "SCARABÉES CARAPACES (Zone / Acide / Rempart)",
    desc: "Combattants de première ligne blindés. Projecteurs de bave acide de zone qui repousse violemment les hostiles.",
    stats: [
      "Dégâts : Multiples à courte portée",
      "Effet : Jet d'acide (dégâts continus) + Recul"
    ],
    tips: [
      "Bloquez les gros monstres (Locusts) dans les goulots d'étranglement.",
      "Leur haut niveau de blindage amortit les agressions de mêlée."
    ]
  },
  [SwarmType.SNIPER]: {
    role: "MANTES PERÇANTES (Tirs d'Élite / Transperçants)",
    desc: "Prédateurs silencieux dotés d'une portée colossale et de projectiles perforants à toute épreuve.",
    stats: [
      "Portée : Énorme",
      "Pénétration : Traverse de multiples vagues"
    ],
    tips: [
      "Abattez instantanément les Spitters à distance de sécurité.",
      "Placez-les en fond de couloir pour balayer les lignes droites."
    ]
  },
  [SwarmType.GRENADE]: {
    role: "SPORES BOMBARDIERS (Artillerie / Blast de feu)",
    desc: "Unités de démolition biologique semant des œufs-mines hautement explosives sur le sol.",
    stats: [
      "Dégâts : Gigantesques",
      "Zone d'action : Grand rayon d'explosion + Flaques de feu"
    ],
    tips: [
      "Idéal pour briser les murs de briques destructibles de la grille QR.",
      "Attention au feu ami ! Les brasiers infligent aussi des dégâts à vos bêtes."
    ]
  },
  ether: {
    role: "🧬 MUTATIONS D'ÉTHER DE CONQUÊTE",
    desc: "Laboratoire hybride de l'Anti-gravité. Utilisez vos cristaux d'Éther rares extraits des blocs violets pour injecter des améliorations absolues !",
    stats: [
      "Aura de Bouclier : Réduction permanente de dégâts subis de -25% par niveau (Max -75%)",
      "Éradicateur Parasiticide : Dégâts d'armes de tout l'essaim augmentés de +40% par niveau",
      "Catalyseur d'Extraction : Gain d'ADN récupéré par l'essaim augmenté de +40% par niveau",
      "Gravitation Éthérique : Multiplie la portée magnétique d'aspiration de l'essaim par x4 (+300% par niveau)",
      "Régulateur Cinétique : Diminue le coût en ADN du Dash de l'essaim de 10% par niveau (jusqu'à 10% à niv. Max!)"
    ],
    tips: [
      "Détruisez tous les blocs violets d'Éther parsemant la grille QR pour récolter ces cristaux.",
      "Le but de la conquête QR est de purger l'intégralité des blocs éthériques !"
    ]
  }
};

export default function MutationPanel({
  isOpen,
  setIsOpen,
  upgrades,
  onUpgrade,
  selectedSwarm,
  setSelectedSwarm,
  dna,
  etherCrystals,
  gameStatus,
  larvae,
  maxLarvae,
  onBuyLarva,
  specialBlocksRemaining = 0,
  specialBlocksTotal = 0,
  difficulty = 'MOYEN',
}: MutationPanelProps) {
  if ((gameStatus !== 'PLAYING' && gameStatus !== 'PAUSED') || !isOpen) return null;

  const [currentTab, setCurrentTab] = React.useState<SwarmType | 'general' | 'ether'>('general');
  const [isDescExpanded, setIsDescExpanded] = React.useState(false);

  const getsStatsForCurrentTab = () => {
    const currentLevelOf = (field: string) => (upgrades as any)[currentTab]?.[field] ?? 0;
    const etherParasiticide = upgrades.ether?.parasiticide ?? 0;
    const etherDmgMult = 1 + etherParasiticide * 0.40;

    if (currentTab === 'general') {
      const hpLvl = upgrades.general?.queenHp ?? 0;
      const speedLvl = upgrades.general?.queenSpeed ?? 0;
      const capLvl = upgrades.general?.larvaeCap ?? 0;
      const healLvl = upgrades.general?.oasisHeal ?? 0;
      const atkLvl = upgrades.general?.queenAttack ?? 0;

      const baseHp = difficulty === 'DUR' ? 900 : difficulty === 'IMPOSSIBLE' ? 800 : 1000;
      const currentHp = Math.round(baseHp * (1 + hpLvl * 0.05));
      const currentSpeed = (1.6 * (1 + speedLvl * 0.10));
      
      const passiveGestation = Math.max(1.5, 12 - capLvl * 0.9);
      const respawnTime = Math.max(0.3, 2.5 - capLvl * 0.18);
      const oasisHealAmount = 20 + healLvl * 20;
      
      const qDmg = Math.round(18 * (1 + atkLvl * 0.25) * etherDmgMult);
      const qCd = 700 / (1 + atkLvl * 0.18);
      const qCadence = (1000 / qCd).toFixed(2);
      const dashDmg = Math.round(120 * (1 + atkLvl * 0.20));

      return [
        { label: language === 'FR' ? '🛡️ Points de Vie Max' : '🛡️ Max Hit Points', base: `${baseHp} PV`, current: `${currentHp} PV`, detail: `+${hpLvl * 5}%` },
        { label: language === 'FR' ? '🏃 Vitesse de déplacement' : '🏃 Movement Speed', base: '1.60 px/f', current: `${currentSpeed.toFixed(2)} px/f`, detail: `+${speedLvl * 10}%` },
        { label: language === 'FR' ? '🥚 Gestation Larve Passive' : '🥚 Passive Larva Gestation', base: '12.0s', current: `${passiveGestation.toFixed(1)}s`, detail: language === 'FR' ? 'plus rapide' : 'faster' },
        { label: language === 'FR' ? '🔄 Temps de réapparition' : '🔄 Respawn Interval', base: '2.5s', current: `${respawnTime.toFixed(1)}s`, detail: language === 'FR' ? 'plus rapide' : 'faster' },
        { label: language === 'FR' ? '⛲ Soin Bassin sacré' : '⛲ Sacred Pool Regeneration', base: '20 PV/s', current: `${oasisHealAmount} PV/s`, detail: `+${healLvl * 20} PV/s` },
        { label: language === 'FR' ? '⚔️ Dégâts Dards Reine' : '⚔️ Queen Sting Damage', base: `${Math.round(18 * etherDmgMult)} PV`, current: `${qDmg} PV`, detail: `+${atkLvl * 25}%` },
        { label: language === 'FR' ? '⚡ Cadence de tir (Reine)' : '⚡ Fire Rate (Queen)', base: '1.43 t/s', current: `${qCadence} t/s`, detail: `-${(100 - (100 / (1 + atkLvl * 0.18))).toFixed(0)}% CD` },
        { label: language === 'FR' ? '💥 Impact Écrasement Dash' : '💥 Dash Slam Impact', base: '120 PV', current: `${dashDmg} PV`, detail: `+${atkLvl * 20}%` }
      ];
    }

    if (currentTab === 'ether') {
      const shieldLvl = upgrades.ether?.shield ?? 0;
      const paraLvl = upgrades.ether?.parasiticide ?? 0;
      const dnaLvl = upgrades.ether?.dnaBonus ?? 0;
      const magLvl = upgrades.ether?.magnet ?? 0;
      const dashLvl = upgrades.ether?.dashCost ?? 0;

      return [
        { label: language === 'FR' ? '🛡️ Absorption de Bouclier' : '🛡️ Permanent Shield Absorption', base: '0%', current: `-${shieldLvl * 25}%`, detail: language === 'FR' ? 'Moins de dégâts reçus' : 'Damage mitigation' },
        { label: language === 'FR' ? '🔥 Parasiticide de Combat' : '🔥 Combat Parasiticide', base: '100%', current: `+${paraLvl * 40}%`, detail: language === 'FR' ? 'Dégâts d\'armes ruche' : 'Hive weapons boost' },
        { label: language === 'FR' ? '🧬 Catalyseur d\'Extraction' : '🧬 Extraction Catalyst', base: '100%', current: `+${dnaLvl * 40}%`, detail: language === 'FR' ? 'ADN supplémentaire' : 'Bonus DNA per orb' },
        { label: language === 'FR' ? '🧲 Gravitation Éthérique' : '🧲 Etheric Attraction Radius', base: '100%', current: `+${magLvl * 300}%`, detail: language === 'FR' ? 'Aura d\'aspiration d\'ADN' : 'DNA magnet reach' },
        { label: language === 'FR' ? '⚡ Ratio de Dash Énergétique' : '⚡ Dynamic Dash Energy Cost', base: '70%', current: `${Math.round((Math.max(0.10, 0.70 - dashLvl * 0.10)) * 100)}%`, detail: language === 'FR' ? 'du total d\'ADN' : 'of current DNA pool' }
      ];
    }

    // Unit categories: SMG, SHOTGUN, SNIPER, GRENADE
    const profile = SWARM_PROFILES[currentTab as SwarmType];
    const hpLvl = currentLevelOf('hp');
    const dmgLvl = currentLevelOf('damage');
    const cdLvl = currentLevelOf('cooldown');
    const rngLvl = currentLevelOf('range');

    const baseHp = currentTab === SwarmType.SHOTGUN ? 150 : currentTab === SwarmType.SNIPER ? 80 : 100;
    const currentHp = Math.round(baseHp * (1 + hpLvl * 0.15));

    const baseDamage = profile.weapon.damage;
    const currentDamage = Math.round(baseDamage * (1 + dmgLvl * 0.25) * etherDmgMult);

    const baseCd = profile.weapon.cooldown;
    const currentCd = baseCd / (1 + cdLvl * 0.18);
    const baseCadence = (1000 / baseCd).toFixed(2);
    const currentCadence = (1000 / currentCd).toFixed(2);

    const baseSpeed = currentTab === SwarmType.SMG ? 4.2 : currentTab === SwarmType.SNIPER ? 3.2 : currentTab === SwarmType.SHOTGUN ? 2.6 : 2.3;
    const currentSpeed = baseSpeed * (1 + cdLvl * 0.10);

    const baseRange = currentTab === SwarmType.GRENADE ? 130 : profile.weapon.range;
    const currentRange = Math.round(baseRange * (1 + rngLvl * 0.12));

    const dashDmg = Math.round(75 * (1 + dmgLvl * 0.15));

    const statsList = [
      { label: language === 'FR' ? '🛡️ Points de Vie Max' : '🛡️ Max Hit Points', base: `${baseHp} PV`, current: `${currentHp} PV`, detail: `+${hpLvl * 15}%` },
      { label: language === 'FR' ? '⚔️ Dégâts d\'Arme Directs' : '⚔️ Active Bullet Damage', base: `${Math.round(baseDamage * etherDmgMult)} PV`, current: `${currentDamage} PV`, detail: `+${dmgLvl * 25}%` },
      { label: language === 'FR' ? '⚡ Cadence de Tir' : '⚡ Shooting Fire Rate', base: `${baseCadence}/s`, current: `${currentCadence}/s`, detail: `+${cdLvl * 18}% CD speed` },
      { label: language === 'FR' ? '🏃 Vitesse de Déplacement' : '🏃 Agility Run Speed', base: `${baseSpeed.toFixed(1)} px/f`, current: `${currentSpeed.toFixed(2)} px/f`, detail: `+${cdLvl * 10}% speed` },
      { label: language === 'FR' ? '🎯 Portée Ballistique' : '🎯 Weapon Safe Range', base: `${baseRange} px`, current: `${currentRange} px`, detail: `+${rngLvl * 12}%` },
      { label: language === 'FR' ? '💥 Dash d\'Impact Nuée' : '💥 Dash Tackle Impact', base: '75 PV', current: `${dashDmg} PV`, detail: `+${dmgLvl * 15}%` }
    ];

    if (currentTab === SwarmType.GRENADE) {
      const extraLvl = (upgrades as any)[SwarmType.GRENADE]?.extraBombs ?? 0;
      const radLvl = (upgrades as any)[SwarmType.GRENADE]?.explosionRadius ?? 0;
      
      const baseBombs = 3;
      const currentBombs = 3 + extraLvl;
      const baseRad = profile.weapon.splashRadius;
      const currentRad = Math.round(baseRad * (1 + radLvl * 0.15));

      statsList.push(
        { label: language === 'FR' ? '💣 Capacité Mines Max' : '💣 Max Simultaneous Mines', base: `${baseBombs}`, current: `${currentBombs}`, detail: `+${extraLvl} mines` },
        { label: language === 'FR' ? '🌋 Rayon d\'explosion' : '🌋 Splosion Blast Radius', base: `${baseRad} px`, current: `${currentRad} px`, detail: `+${radLvl * 15}%` }
      );
    }

    return statsList;
  };

  const handleTabChange = (tab: SwarmType | 'general' | 'ether') => {
    setCurrentTab(tab);
    if (tab === 'general') {
      setSelectedSwarm('ALL');
    } else if (tab === 'ether') {
      setSelectedSwarm('ALL');
    } else {
      setSelectedSwarm(tab);
    }
  };

  // Simplified Upgrade registry names (Crisp & Simple labels) with infinite upgrade levels (maxLevel: 999)
  const getUpgradesForCurrentTab = () => {
    if (currentTab === 'ether') {
      return [
        {
          field: 'shield',
          name: 'Aura de Bouclier',
          baseCost: 2,
          multiplier: 2,
          maxLevel: 3,
          icon: Shield,
        },
        {
          field: 'parasiticide',
          name: 'Parasiticide Absolu',
          baseCost: 3,
          multiplier: 2,
          maxLevel: 3,
          icon: Flame,
        },
        {
          field: 'dnaBonus',
          name: "Catalyseur d'Extraction",
          baseCost: 1,
          multiplier: 1,
          maxLevel: 3,
          icon: Dna,
        },
        {
          field: 'magnet',
          name: 'Gravitation Éthérique',
          baseCost: 2,
          multiplier: 2,
          maxLevel: 3,
          icon: Target,
        },
        {
          field: 'dashCost',
          name: 'Régulateur Cinétique',
          baseCost: 1,
          multiplier: 1,
          maxLevel: 6,
          icon: Zap,
        },
      ];
    }

    if (currentTab === 'general') {
      return [
        {
          field: 'queenHp',
          name: 'Vie de la Reine',
          baseCost: 250,
          multiplier: 100,
          maxLevel: 12,
          icon: Shield,
        },
        {
          field: 'queenSpeed',
          name: 'Vitesse de la Reine',
          baseCost: 220,
          multiplier: 90,
          maxLevel: 12,
          icon: Zap,
        },
        {
          field: 'larvaeCap',
          name: 'Couvoir & Gestation',
          baseCost: 200,
          multiplier: 90,
          maxLevel: 12,
          icon: Sparkles,
        },
        {
          field: 'oasisHeal',
          name: 'Effet Bassin Oasis',
          baseCost: 180,
          multiplier: 80,
          maxLevel: 12,
          icon: Heart,
        },
        {
          field: 'queenAttack',
          name: 'Dégâts Dard Reine',
          baseCost: 250,
          multiplier: 100,
          maxLevel: 12,
          icon: Flame,
        },
      ];
    } else {
      const upgradesList = [
        {
          field: 'hp',
          name: 'Points de Vie',
          baseCost: 150,
          multiplier: 75,
          maxLevel: 12,
          icon: Shield,
        },
        {
          field: 'damage',
          name: "Force / Dégâts",
          baseCost: 150,
          multiplier: 75,
          maxLevel: 12,
          icon: Sparkles,
        },
        {
          field: 'cooldown',
          name: "Cadence de tir",
          baseCost: 180,
          multiplier: 75,
          maxLevel: 12,
          icon: Zap,
        },
        {
          field: 'range',
          name: 'Portée de tir',
          baseCost: 150,
          multiplier: 75,
          maxLevel: 12,
          icon: Target,
        },
      ];

      if (currentTab === SwarmType.GRENADE) {
        upgradesList.push({
          field: 'extraBombs',
          name: 'Œufs-Mines Max',
          baseCost: 250,
          multiplier: 120,
          maxLevel: 12,
          icon: Bomb,
        });
        upgradesList.push({
          field: 'explosionRadius',
          name: "Portée d'Explosion",
          baseCost: 180,
          multiplier: 90,
          maxLevel: 12,
          icon: Flame,
        });
      }

      return upgradesList;
    }
  };

  const { language, t } = useLanguage();
  const activeUpgrades = getUpgradesForCurrentTab().map(upg => ({
    ...upg,
    name: t(upg.name)
  }));
  const tutorial = TUTORIAL_LANG_MAPPINGS[language][currentTab] || { role: '', desc: '', stats: [], tips: [] };

  const getTabColors = (tab: SwarmType | 'general' | 'ether') => {
    if (tab === 'ether') {
      return {
        bg: 'hover:bg-purple-950/20 border-purple-500/35',
        text: 'text-purple-400',
        glow: 'shadow-[0_0_12px_rgba(168,85,247,0.3)]',
        accent: '#c084fc', // Light neon violet
      };
    }
    if (tab === 'general') {
      return {
        bg: 'hover:bg-emerald-950/20 border-emerald-500/30',
        text: 'text-emerald-400',
        glow: 'shadow-[0_0_12px_rgba(16,185,129,0.2)]',
        accent: '#10b981',
      };
    }
    const profile = SWARM_PROFILES[tab];
    return {
      bg: `hover:bg-zinc-800/20 border-${profile.textColor.replace('text-', '')}/35`,
      text: profile.textColor,
      glow: `shadow-[0_0_12px_rgba(168,85,247,0.15)]`,
      accent: profile.color,
    };
  };

  const currentColors = getTabColors(currentTab);

  return (
    <>
      {/* Backdrop */}
      <div 
        onClick={() => setIsOpen(false)}
        className="absolute inset-0 bg-black/50 backdrop-blur-[1px] z-30 pointer-events-auto cursor-pointer transition-all" 
      />

      {/* Genome Mutation Panel Drawer */}
      <div className="absolute inset-y-0 right-0 w-full sm:w-85 max-w-md bg-[#070509]/98 backdrop-blur-md border-l border-zinc-900/60 p-3 sm:p-4 flex flex-col space-y-3 sm:space-y-3.5 z-40 shadow-[-10px_0_30px_rgba(0,0,0,0.8)] select-none pointer-events-auto overflow-y-auto">
        
        {/* Header */}
        <div className="flex justify-between items-center border-b border-zinc-900 pb-2.5 shrink-0">
          <div className="flex flex-col">
            <span className="text-[8px] uppercase tracking-widest text-purple-400 font-bold font-mono flex items-center gap-1">
              <Dna className="w-3 h-3 text-purple-400 animate-pulse" />
              {language === 'FR' ? 'Génomique de Combat' : 'Combat Genomics'}
            </span>
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-zinc-200 mt-0.5">
              {language === 'FR' ? 'LABORATOIRE ÉVOLUTIF' : 'EVOLUTIONARY LAB'}
            </h3>
          </div>
          <button 
            onClick={() => setIsOpen(false)}
            className="p-1 rounded-full hover:bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-100 transition-all cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Resources Panel HUD */}
        <div className="grid grid-cols-2 gap-1.5 shrink-0">
          <div className="flex items-center space-x-1.5 bg-[#0e0a12]/90 border border-amber-500/15 p-1.5 px-2 rounded-lg text-xs font-mono">
            <span className="text-amber-400 font-extrabold text-[12px] animate-pulse">🧬</span>
            <div className="flex flex-col min-w-0">
              <span className="text-[7.5px] text-zinc-500 font-semibold uppercase tracking-wider leading-none">{language === 'FR' ? 'ADN DISPO' : 'DNA BANK'}</span>
              <span className="text-[10px] sm:text-[11px] font-black text-amber-300 tracking-tight mt-0.5 leading-none">{dna}</span>
            </div>
          </div>
          <div className="flex items-center space-x-1.5 bg-[#0e0a12]/90 border border-purple-500/15 p-1.5 px-2 rounded-lg text-xs font-mono">
            <span className="text-purple-400 font-extrabold text-[12px] animate-pulse">🔮</span>
            <div className="flex flex-col min-w-0">
              <span className="text-[7.5px] text-zinc-500 font-semibold uppercase tracking-wider leading-none">{language === 'FR' ? 'ÉTHER DISPO' : 'ETHER BANK'}</span>
              <span className="text-[10px] sm:text-[11px] font-black text-purple-300 tracking-tight mt-0.5 leading-none">{etherCrystals}</span>
            </div>
          </div>
        </div>

        {/* Dynamic Nav Tabs */}
        <div className="shrink-0 flex items-center justify-between bg-zinc-950 border border-zinc-900 p-0.5 rounded-lg gap-0.5">
          {/* General Tab */}
          <button
            onClick={() => handleTabChange('general')}
            className={`flex-1 py-1 px-0.5 text-[8.5px] font-mono leading-none rounded font-bold flex flex-col items-center justify-center transition-all cursor-pointer ${
              currentTab === 'general'
                ? 'bg-emerald-950/40 text-emerald-400 border border-emerald-500/20 shadow-inner'
                : 'text-zinc-500 hover:text-zinc-300 border border-transparent'
            }`}
          >
            <Crown className="w-3 h-3 mb-0.5" />
            <span>{t('REINE')}</span>
          </button>

          {/* SMG */}
          <button
            onClick={() => handleTabChange(SwarmType.SMG)}
            className={`flex-1 py-1 px-0.5 text-[8.5px] font-mono leading-none rounded font-bold flex flex-col items-center justify-center transition-all cursor-pointer ${
              currentTab === SwarmType.SMG
                ? 'bg-cyan-950/40 text-cyan-400 border border-cyan-500/20 shadow-inner'
                : 'text-zinc-500 hover:text-zinc-300 border border-transparent'
            }`}
          >
            <Zap className="w-3 h-3 mb-0.5" />
            <span>{t('DARDEURS')}</span>
          </button>

          {/* SHOTGUN */}
          <button
            onClick={() => handleTabChange(SwarmType.SHOTGUN)}
            className={`flex-1 py-1 px-0.5 text-[8.5px] font-mono leading-none rounded font-bold flex flex-col items-center justify-center transition-all cursor-pointer ${
              currentTab === SwarmType.SHOTGUN
                ? 'bg-orange-950/40 text-orange-400 border border-orange-500/20 shadow-inner'
                : 'text-zinc-500 hover:text-zinc-300 border border-transparent'
            }`}
          >
            <Shield className="w-3 h-3 mb-0.5" />
            <span>{t('CARAPACES')}</span>
          </button>

          {/* SNIPER */}
          <button
            onClick={() => handleTabChange(SwarmType.SNIPER)}
            className={`flex-1 py-1 px-0.5 text-[8.5px] font-mono leading-none rounded font-bold flex flex-col items-center justify-center transition-all cursor-pointer ${
              currentTab === SwarmType.SNIPER
                ? 'bg-yellow-950/40 text-yellow-400 border border-yellow-500/20 shadow-inner'
                : 'text-zinc-500 hover:text-zinc-300 border border-transparent'
            }`}
          >
            <Crosshair className="w-3 h-3 mb-0.5" />
            <span>{t('MANTES')}</span>
          </button>

          {/* GRENADE */}
          <button
            onClick={() => handleTabChange(SwarmType.GRENADE)}
            className={`flex-1 py-1 px-0.5 text-[8.5px] font-mono leading-none rounded font-bold flex flex-col items-center justify-center transition-all cursor-pointer ${
              currentTab === SwarmType.GRENADE
                ? 'bg-purple-950/40 text-purple-400 border border-purple-500/20 shadow-inner'
                : 'text-zinc-500 hover:text-zinc-300 border border-transparent'
            }`}
          >
            <Bomb className="w-3 h-3 mb-0.5" />
            <span>{t('SPORES')}</span>
          </button>

          {/* ETHER */}
          <button
            onClick={() => handleTabChange('ether')}
            className={`flex-1 py-1 px-0.5 text-[8.5px] font-mono leading-none rounded font-bold flex flex-col items-center justify-center transition-all cursor-pointer ${
              currentTab === 'ether'
                ? 'bg-purple-950/40 text-purple-400 border border-purple-550/20 shadow-inner'
                : 'text-zinc-500 hover:text-zinc-300 border border-transparent'
            }`}
          >
            <Sparkles className="w-3 h-3 mb-0.5 text-purple-400 animate-pulse" />
            <span>{t('ÉTHER')}</span>
          </button>
        </div>

        {/* Selected Unit LIVE STATS CARD (Collapsible) */}
        <div className="shrink-0 bg-zinc-950/80 border border-zinc-900 rounded-xl p-2.5 flex flex-col relative overflow-hidden transition-all duration-200">
          <div 
            className="absolute -right-6 -bottom-6 w-16 h-16 opacity-10 rounded-full blur-xl animate-pulse animate-duration-[3000ms]" 
            style={{ backgroundColor: currentColors.accent }}
          />
          
          <div 
            onClick={() => setIsDescExpanded(!isDescExpanded)}
            className="flex items-center justify-between cursor-pointer select-none hover:opacity-85 transition-opacity py-0.5"
            title={language === 'FR' ? "Cliquez pour afficher ou masquer les statistiques réelles" : "Click to show or hide real-time stats"}
          >
            <div className="flex items-center space-x-1.5 truncate pr-2">
              <TrendingUp className="w-3.5 h-3.5 opacity-85 shrink-0" style={{ color: currentColors.accent }} />
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-zinc-300 truncate">
                {language === 'FR' ? `ATTRIBUTS DE COMBAT DE L'UNITÉ` : `UNIT COMBAT ATTRIBUTES`}
              </span>
            </div>
            <span className="text-[8.5px] text-zinc-500 hover:text-emerald-400 font-mono font-bold transition-colors shrink-0">
              {isDescExpanded 
                ? (language === 'FR' ? "RÉDUIRE ▲" : "CLOSE ▲") 
                : (language === 'FR' ? "STATS DE COMBAT ▼" : "STATS ▼")}
            </span>
          </div>

          {isDescExpanded && (
            <div className="border-t border-zinc-900 mt-2 pt-2 space-y-2">
              <div className="space-y-1.5 font-mono">
                {getsStatsForCurrentTab().map((st, i) => (
                  <div key={i} className="flex flex-col text-[8.5px] border-b border-zinc-900/40 last:border-0 pb-1 mb-1 last:pb-0 last:mb-0">
                    <div className="flex items-center justify-between font-sans">
                      <span className="text-zinc-400 text-[8.5px] font-medium truncate max-w-[150px]">{st.label}</span>
                      <span className="text-[7.5px] opacity-75 font-semibold text-emerald-400">{st.detail}</span>
                    </div>
                    <div className="flex items-center justify-end space-x-1.5 mt-0.5 font-mono">
                      <span className="text-zinc-500 line-through text-[7.5px]">{st.base}</span>
                      <span className="text-zinc-400 text-[7px]">➔</span>
                      <span className="text-emerald-400 font-bold text-[8.5px]">{st.current}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Special Action: Manual reproduction */}
        <div
          onClick={() => {
            if (dna >= 30 && larvae < maxLarvae) {
              onBuyLarva();
            }
          }}
          className={`shrink-0 p-2.5 rounded-xl border transition-all duration-150 ${
            larvae >= maxLarvae
              ? 'bg-zinc-950/30 border-zinc-905 opacity-50 cursor-not-allowed'
              : (dna >= 30)
              ? 'bg-amber-500/5 border-amber-500/25 hover:border-amber-400/40 cursor-pointer shadow-[0_2px_10px_rgba(245,158,11,0.05)]'
              : 'bg-zinc-950/30 border-zinc-905 opacity-50 cursor-not-allowed'
          }`}
        >
          <div className="flex justify-between items-center">
            <span className="text-[11px] font-bold text-amber-400 flex items-center gap-1">
              <span>🥚</span>
              {language === 'FR' ? 'Incuber une Larve' : 'Incubate a Larva'}
            </span>
            <span className={`text-[9px] px-1 py-0.5 rounded font-mono font-bold ${
              larvae >= maxLarvae
                ? 'bg-zinc-900 text-zinc-600'
                : (dna >= 30)
                ? 'bg-amber-500/15 text-amber-300'
                : 'bg-zinc-900 text-zinc-500'
            }`}>
              {larvae}/{maxLarvae} {language === 'FR' ? 'DISPO' : 'AVAIL'}
            </span>
          </div>
          <div className="flex items-center justify-between mt-1.5 text-[9px] font-mono">
            <span className="text-zinc-500">{language === 'FR' ? 'Revivre / Renforcer :' : 'Revive / Strengthen:'}</span>
            <span className={`${dna >= 30 ? 'text-amber-400 font-bold' : 'text-zinc-500'}`}>
              30 DNA
            </span>
          </div>
        </div>

        {/* Minimalist, Clean Upgrade List (no text, just simple item, levels, bullet bar, buy pill) */}
        <div className="space-y-1.5 flex-1 overflow-y-auto pr-1">
          {activeUpgrades.map(up => {
            const currentLevel = (upgrades as any)[currentTab]?.[up.field] ?? 0;
            const maxLvl = up.maxLevel;
            const isMax = currentLevel >= maxLvl;

            // Custom Dynamic Ether Cost calculation: perfectly scales cost to match total crystals available (Total = specialBlocksTotal * 5)
            const getEtherCost = (field: string, level: number) => {
              const T = (specialBlocksTotal || 8) * 5;
              if (field === 'shield') {
                if (level === 0) return Math.max(1, Math.round(T * 0.06));
                if (level === 1) return Math.max(2, Math.round(T * 0.09));
                return Math.max(3, Math.round(T * 0.12));
              }
              if (field === 'parasiticide') {
                if (level === 0) return Math.max(1, Math.round(T * 0.07));
                if (level === 1) return Math.max(2, Math.round(T * 0.10));
                return Math.max(3, Math.round(T * 0.13));
              }
              if (field === 'dnaBonus') {
                if (level === 0) return Math.max(1, Math.round(T * 0.04));
                if (level === 1) return Math.max(2, Math.round(T * 0.06));
                return Math.max(3, Math.round(T * 0.08));
              }
              if (field === 'magnet') {
                if (level === 0) return Math.max(1, Math.round(T * 0.05));
                if (level === 1) return Math.max(2, Math.round(T * 0.08));
                return Math.max(3, Math.round(T * 0.12));
              }
              if (field === 'dashCost') {
                if (level === 0) return Math.max(1, Math.round(T * 0.03));
                if (level === 1) return Math.max(1, Math.round(T * 0.04));
                if (level === 2) return Math.max(2, Math.round(T * 0.05));
                if (level === 3) return Math.max(2, Math.round(T * 0.06));
                if (level === 4) return Math.max(3, Math.round(T * 0.08));
                return Math.max(3, Math.round(T * 0.10));
              }
              return 2;
            };

            const currentCost = currentTab === 'ether'
              ? getEtherCost(up.field, currentLevel)
              : up.baseCost + currentLevel * up.multiplier;

            const canAfford = currentTab === 'ether' ? etherCrystals >= currentCost : dna >= currentCost;

            // Dynamic locks requiring block destruction ratios
            let blockLockMsg = '';
            let isBlockedByObjective = false;

            const isClickable = canAfford && !isMax && !isBlockedByObjective;
            const Icon = up.icon;

            // Tier Calculation (each tier is 4 levels for a clean total of 3 Tiers)
            const tier = currentLevel === 0 ? 1 : Math.floor((currentLevel - 1) / 4) + 1;

            return (
              <div
                key={up.field}
                onClick={() => isClickable && onUpgrade(currentTab, up.field, currentCost)}
                className={`p-2 px-3 rounded-lg border transition-all duration-150 flex items-center justify-between ${
                  isMax
                    ? 'bg-emerald-950/10 border-emerald-500/10 opacity-80'
                    : isClickable
                    ? 'bg-zinc-950/70 hover:bg-zinc-900/70 border-zinc-900 hover:border-zinc-800 cursor-pointer shadow-[0_2px_8px_rgba(0,0,0,0.2)]'
                    : 'bg-zinc-950/30 border-zinc-950/40 opacity-50 cursor-not-allowed'
                }`}
              >
                {/* Left: Name and current/max level */}
                <div className="flex flex-col min-w-[125px] flex-1 mr-2">
                  <span className="text-[10px] font-bold text-zinc-200 flex items-center gap-1.5 align-middle">
                    <Icon className="w-3.5 h-3.5 opacity-80 shrink-0" style={{ color: currentColors.accent }} />
                    <span className="truncate">{up.name}</span>
                  </span>
                  <span className="text-[8px] font-mono text-zinc-500 mt-0.5 leading-tight">
                    {blockLockMsg ? (
                      <span className="text-[8px] text-purple-400 font-bold uppercase animate-pulse">
                        🔒 {blockLockMsg}
                      </span>
                    ) : isMax ? (
                      <span className="text-emerald-400 font-bold uppercase">{language === 'FR' ? 'Optimisé au MAX' : 'MAX OPTIMIZED'} {currentLevel}/{maxLvl}</span>
                    ) : (
                      <>
                        {language === 'FR' ? 'Niveau' : 'Level'} {currentLevel}/{maxLvl} {currentTab !== 'ether' && <span className="text-[7.5px] text-zinc-600 font-bold ml-1 uppercase">Tier {Math.min(3, tier)}</span>}
                      </>
                    )}
                  </span>
                </div>

                {/* Center: Gauge Bar representing standard milestones of level limits */}
                <div className="flex-1 max-w-[80px] px-1.5 shrink-0">
                  <div className="w-full h-1 bg-zinc-900 rounded-full overflow-hidden flex border border-zinc-950 shadow-inner">
                    {Array.from({ length: maxLvl }).map((_, i) => (
                      <div
                        key={i}
                        className="flex-1 h-full border-r border-zinc-950 last:border-0 transition-all"
                        style={{
                          backgroundColor: i < currentLevel ? currentColors.accent : '#1b1b1f'
                        }}
                      />
                    ))}
                  </div>
                </div>

                {/* Right: Buy Button / Lvl marker */}
                <div className="shrink-0 flex items-center pl-1">
                  {isMax ? (
                    <span className="px-2 py-0.5 text-[8.5px] font-bold font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded">
                      MAX
                    </span>
                  ) : (
                    <button
                      disabled={!isClickable}
                      className={`px-1.5 py-0.5 rounded text-[9.5px] font-bold font-mono transition-all flex items-center space-x-0.5 cursor-pointer ${
                        isClickable
                          ? currentTab === 'ether'
                            ? 'text-purple-300 bg-purple-500/15 hover:bg-purple-500/25 border border-purple-500/30 shadow-[0_2px_6px_rgba(168,85,247,0.12)]'
                            : 'text-amber-400 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/25 shadow-[0_2px_6px_rgba(245,158,11,0.08)]'
                          : 'text-zinc-600 bg-zinc-950 border border-zinc-900'
                      }`}
                    >
                      <span>{currentCost}</span>
                      <span className="text-[8px] opacity-75">{currentTab === 'ether' ? '🔮' : '🧬'}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Adsterra advertisement placeholder */}
        <div className="shrink-0 px-1">
          <AdsterraBanner placement="MUTATION_PANEL" language={language} />
        </div>

        {/* Tips Footer */}
        <div className="bg-[#0b080c]/60 p-2 rounded-lg border border-purple-950/10 shrink-0 text-center">
          <p className="text-[8.5px] text-zinc-500 italic flex items-center justify-center gap-1">
            <span>💡</span>
            <span>
              {language === 'FR' 
                ? "Cliquez sur l'onglet d'une unité pour voir son guide et ses optimisations." 
                : "Click on any unit's tab to view its tactical description and evolutionary genomic options."}
            </span>
          </p>
        </div>
      </div>
    </>
  );
}
