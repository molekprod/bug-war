import React, { createContext, useContext, useState, useEffect } from 'react';
import { SwarmType } from '../types';

export type Language = 'FR' | 'EN';

interface LanguageContextProps {
  language: Language;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextProps | undefined>(undefined);

// Static translation dictionary of strings
const STRINGS: Record<Language, Record<string, string>> = {
  FR: {
    // Shared concepts
    'Saison': 'Saison',
    'Saisons': 'Saisons',
    'Larves': 'Larves',
    'COEURS': 'COEURS',
    'DNA': 'DNA',
    'ÉTHER': 'ÉTHER',
    'Invasion': 'Invasion',
    'GÉNÔME': 'GÉNÔME',
    'CONCON': 'REPROD',
    'CONQUIS !': 'CONQUIS !',
    'BLOCS': 'BLOCS',
    'Vie de la Reine': 'Vie de la Reine',
    'Vitesse de la Reine': 'Vitesse de la Reine',
    'Couvoir & Gestation': 'Couvoir & Gestation',
    'Effet Bassin Oasis': 'Effet Bassin Oasis',
    'Dégâts Dard Reine': 'Dégâts Dard Reine',
    'Points de Vie': 'Points de Vie',
    'Force / Dégâts': 'Force / Dégâts',
    'Cadence de tir': 'Cadence de tir',
    'Portée de tir': 'Portée de tir',
    'Œufs-Mines Max': 'Œufs-Mines Max',
    "Portée d'Explosion": 'Portée d\'Explosion',
    'Aura de Bouclier': 'Aura de Bouclier',
    'Parasiticide Absolu': 'Parasiticide Absolu',
    "Catalyseur d'Extraction": 'Catalyseur d\'Extraction',
    'Gravitation Éthérique': 'Gravitation Éthérique',
    'Régulateur Cinétique': 'Régulateur Cinétique',

    // Unit cards mapping (Footer & Tutorials)
    'RUCHE': 'RUCHE',
    'Tous les swarms': 'Tous les swarms',
    'REINE': 'REINE',
    'Reine Mère du Nid': 'Reine Mère du Nid',
    'DARDEURS': 'DARDEURS',
    'Moucherons rapides': 'Moucherons rapides',
    'CARAPACES': 'CARAPACES',
    'Proches défenseurs': 'Proches défenseurs',
    'MANTES': 'MANTES',
    'Traqueurs de canopée': 'Traqueurs de canopée',
    'SPORES': 'SPORES',
    "Bombardiers d'acide": 'Bombardiers d\'acide',

    // Main Menu / Screen Initializer
    'BIENVENUE DANS L\'ESSAIM': 'BIENVENUE DANS L\'ESSAIM',
    'SIMULATEUR DE BIOME TACTIQUE EN TEMPS RÉEL': 'SIMULATEUR DE BIOME TACTIQUE EN TEMPS RÉEL',
    'SÉLECTIONNER LA COMPLEXITÉ STRATÉGIQUE': 'SÉLECTIONNER LA COMPLEXITÉ STRATÉGIQUE',
    'MOYEN': 'MOYEN',
    'DUR': 'DUR',
    'IMPOSSIBLE': 'IMPOSSIBLE',
    'Multiplicateur PV/Dégâts sauvage : Moyen. Parfait pour l\'équilibrage tactique.': 'Multiplicateur PV/Dégâts sauvage : Moyen. Parfait pour l\'équilibrage tactique.',
    'Multiplicateur PV/Dégâts sauvage : Plus fort (+50%). Larves et ADN initiaux limités.': 'Multiplicateur PV/Dégâts sauvage : Plus fort (+50%). Larves et ADN initiaux limités.',
    'Multiplicateur PV/Dégâts sauvage : Cauchemardesque (+120%). Uniquement pour la ruche ultime !': 'Multiplicateur PV/Dégâts sauvage : Cauchemardesque (+120%). Uniquement pour la ruche ultime !',
    'COMMENCER L\'INVASION': 'COMMENCER L\'INVASION',
    'générer une arène QR unique...': 'générer une arène QR unique...',
    'Entrez une adresse URL / un mot magique personnalisé pour générer une arène QR unique...': 'Entrez une adresse URL / un mot magique personnalisé pour générer une arène QR unique...',
    'GRAINE QR ACTIVE': 'GRAINE QR ACTIVE',

    // Pause menu
    'BIOME EN STASE': 'BIOME EN STASE',
    'PARTIE EN PAUSE': 'PARTIE EN PAUSE',
    'Le flux d\'invasion et le cycle d\'incubation génétique sont temporairement suspendus. Prenez le temps de revoir vos contrôles tactiques.': 'Le flux d\'invasion et le cycle d\'incubation génétique sont temporairement suspendus. Prenez le temps de revoir vos contrôles tactiques.',
    'Saison Courante': 'Saison Courante',
    'Vies de Secours': 'Vies de Secours',
    'Grains d\'ADN': 'Grains d\'ADN',
    'Cristaux Éther': 'Cristaux Éther',
    'PANEL DES CONTRÔLES TACTIQUES :': 'PANEL DES CONTRÔLES TACTIQUES :',
    '• Sélectionner les Essaims': '• Sélectionner les Essaims',
    '• Cibler et Déplacer la Meute': '• Cibler et Déplacer la Meute',
    '• Viser un Œuf-Mine Spore': '• Viser un Œuf-Mine Spore',
    '• Ouvrir l\'Évolution Génome': '• Ouvrir l\'Évolution Génome',
    '• Relancer / Reprendre': '• Relancer / Reprendre',
    'REPRENDRE LA SURVIE': 'REPRENDRE LA SURVIE',
    'RECOMMENCER CETTE ARÈNE': 'RECOMMENCER CETTE ARÈNE',
    'RETOURNER AU MENU': 'RETOURNER AU MENU',

    // GameOver
    'DÉFAITE DE LA RUCHE': 'DÉFAITE DE LA RUCHE',
    'La Reine Mère a succombé...': 'La Reine Mère a succombé...',
    'Le biome est irrémédiablement envahi par les parasites extérieurs. Votre lignée instable s\'effondre dans la poussière.': 'Le biome est irrémédiablement envahi par les parasites extérieurs. Votre lignée instable s\'effondre dans la poussière.',
    'Saisons Survécues': 'Saisons Survécues',
    'ADN d\'Évolution Collecté': 'ADN d\'Évolution Collecté',
    'Cristaux d\'Éther Extraits': 'Cristaux d\'Éther Extraits',
    'Parasites Éliminés (Tués)': 'Parasites Éliminés (Tués)',
    'RECOMMENCER LA SIMULATION': 'RECOMMENCER LA SIMULATION',

    // Mutation Panel generic texts
    'RÉDUIRE ▲': 'RÉDUIRE ▲',
    'DÉPLIER ▼': 'DÉPLIER ▼',
    'MUTATIONS D\'ÉVOLUTION DU GÉNOME': 'MUTATIONS D\'ÉVOLUTION DU GÉNOME',
    'NIVEAU': 'NIVEAU',
    'NIVEAU MAX':'NIVEAU MAX',
    'AMÉLIORATION DISPONIBLE': 'AMÉLIORATION DISPONIBLE',
    'Détruire plus d\'Éther pour débloquer': 'Détruire plus d\'Éther pour débloquer',
    'REPRODUCTION MANUELLE': 'REPRODUCTION MANUELLE',
    'Générer une unité': 'Générer une unité',
    'CONTRÔLES': 'CONTRÔLES',

    // System notifications and feedback
    'STATION HYDRO-BIOLOGIQUE': 'BASSIN SACRÉ DE RÉGÉNÉRATION',
    'Régénère la vie de la Reine à proximité': 'Régénère la vie de la Reine à proximité',
    'Raccourci [P] ou [Esc]': 'Raccourci [P] ou [Esc]',
    'Ouvrir le Génome de la Ruche (Raccourci [G])': 'Ouvrir le Génome de la Ruche (Raccourci [G])',
    'Vies de secours de la Reine (Régénérations automatiques)': 'Vies de secours de la Reine (Régénérations automatiques)',
    'Larves disponibles pour la reproduction': 'Larves disponibles pour la reproduction',
    'Objectif de conquête : détruisez tous les blocs violets d\'Éther !': 'Objectif de conquête : détruisez tous les blocs violets d\'Éther !',
    'Mettre en pause (Esc / P)': 'Mettre en pause (Esc / P)',
    'Reprendre la partie (Esc / P)': 'Reprendre la partie (Esc / P)',
    'Activer le son': 'Activer le son',
    'Couper le son': 'Couper le son'
  },
  EN: {
    // Shared concepts
    'Saison': 'Season',
    'Saisons': 'Seasons',
    'Larves': 'Larvae',
    'COEURS': 'HEARTS',
    'DNA': 'DNA',
    'ÉTHER': 'ETHER',
    'Invasion': 'Invasion',
    'GÉNÔME': 'GENOME',
    'CONCON': 'BREED',
    'CONQUIS !': 'CONQUERED!',
    'BLOCS': 'BLOCKS',
    'Vie de la Reine': 'Queen\'s Health',
    'Vitesse de la Reine': 'Queen\'s Speed',
    'Couvoir & Gestation': 'Hatchery & Gestation',
    'Effet Bassin Oasis': 'Oasis Pool Effect',
    'Dégâts Dard Reine': 'Queen Sting Damage',
    'Points de Vie': 'Hit Points',
    'Force / Dégâts': 'Strength / Damage',
    'Cadence de tir': 'Fire Rate',
    'Portée de tir': 'Attack Range',
    'Œufs-Mines Max': 'Max Spore Eggs',
    "Portée d'Explosion": 'Explosion Radius',
    'Aura de Bouclier': 'Shield Aura',
    'Parasiticide Absolu': 'Absolute Parasiticide',
    "Catalyseur d'Extraction": 'Extraction Catalyst',
    'Gravitation Éthérique': 'Etheric Gravitation',
    'Régulateur Cinétique': 'Kinetic Regulator',

    // Unit cards mapping (Footer & Tutorials)
    'RUCHE': 'HIVE',
    'Tous les swarms': 'All swarms',
    'REINE': 'QUEEN',
    'Reine Mère du Nid': 'Nesting Queen Mother',
    'DARDEURS': 'STINGERS',
    'Moucherons rapides': 'Fast darting gnats',
    'CARAPACES': 'SHELLS',
    'Proches défenseurs': 'Close shield protectors',
    'MANTES': 'MANTISES',
    'Traqueurs de canopée': 'Canopy stalkers',
    'SPORES': 'SPORES',
    "Bombardiers d'acide": 'Volatile acid bombers',

    // Main Menu / Screen Initializer
    'BIENVENUE DANS L\'ESSAIM': 'WELCOME TO THE SWARM',
    'SIMULATEUR DE BIOME TACTIQUE EN TEMPS RÉEL': 'REAL-TIME TACTICAL BIOME SIMULATOR',
    'SÉLECTIONNER LA COMPLEXITÉ STRATÉGIQUE': 'SELECT STRATEGIC COMPLEXITY',
    'MOYEN': 'MEDIUM',
    'DUR': 'HARD',
    'IMPOSSIBLE': 'IMPOSSIBLE',
    'Multiplicateur PV/Dégâts sauvage : Moyen. Parfait pour l\'équilibrage tactique.': 'Wild HP/Damage multiplier: Medium. Perfect for tactical balance.',
    'Multiplicateur PV/Dégâts sauvage : Plus fort (+50%). Larves et ADN initiaux limités.': 'Wild HP/Damage multiplier: Heavy (+50%). Initial larvae & DNA limited.',
    'Multiplicateur PV/Dégâts sauvage : Cauchemardesque (+120%). Uniquement pour la ruche ultime !': 'Wild HP/Damage multiplier: Nightmare (+120%). Only for the ultimate hive!',
    'COMMENCER L\'INVASION': 'LAUNCH THE INVASION',
    'générer une arène QR unique...': 'generate a unique QR arena...',
    'Entrez une adresse URL / un mot magique personnalisé pour générer une arène QR unique...': 'Enter a custom URL / magic seed word to mold a unique QR arena...',
    'GRAINE QR ACTIVE': 'ACTIVE QR SEED',

    // Pause menu
    'BIOME EN STASE': 'BIOME IN STASIS',
    'PARTIE EN PAUSE': 'GAME PAUSED',
    'Le flux d\'invasion et le cycle d\'incubation génétique sont temporairement suspendus. Prenez le temps de revoir vos contrôles tactiques.': 'The invasion flow and genetic incubation cycle are temporarily suspended. Take this time to review your tactical controls.',
    'Saison Courante': 'Current Season',
    'Vies de Secours': 'Back-up Hearts',
    'Grains d\'ADN': 'DNA Strands',
    'Cristaux Éther': 'Ether Crystals',
    'PANEL DES CONTRÔLES TACTIQUES :': 'TACTICAL CONTROLS PANEL:',
    '• Sélectionner les Essaims': '• Select Swarms',
    '• Cibler et Déplacer la Meute': '• Target & Move the Pack',
    '• Viser un Œuf-Mine Spore': '• Aim a Spore Mine Egg',
    '• Ouvrir l\'Évolution Génome': '• Open Genome Evolution',
    '• Relancer / Reprendre': '• Resume / Toggle Pause',
    'REPRENDRE LA SURVIE': 'RESUME SURVIVAL',
    'RECOMMENCER CETTE ARÈNE': 'RESTART THIS ARENA',
    'RETOURNER AU MENU': 'RETURN TO MAIN MENU',

    // GameOver
    'DÉFAITE DE LA RUCHE': 'HIVE OVERRUN',
    'La Reine Mère a succombé...': 'The Queen Mother has fallen...',
    'Le biome est irrémédiablement envahi par les parasites extérieurs. Votre lignée instable s\'effondre dans la poussière.': 'The biome is overrun by hostiles. Your genome lineage collapses into the stardust.',
    'Saisons Survécues': 'Seasons Survived',
    'ADN d\'Évolution Collecté': 'Evolution DNA Collected',
    'Cristaux d\'Éther Extraits': 'Ether Crystals Extracted',
    'Parasites Éliminés (Tués)': 'Parasites Exterminated',
    'RECOMMENCER LA SIMULATION': 'START A NEW SIMULATION',

    // Mutation Panel generic texts
    'RÉDUIRE ▲': 'COLLAPSE ▲',
    'DÉPLIER ▼': 'EXPAND ▼',
    'MUTATIONS D\'ÉVOLUTION DU GÉNOME': 'GENOME EVOLUTION MUTATIONS',
    'NIVEAU': 'LEVEL',
    'NIVEAU MAX':'MAX LEVEL',
    'AMÉLIORATION DISPONIBLE': 'UPGRADE AVAILABLE',
    'Détruire plus d\'Éther pour débloquer': 'Destroy more Ether blocks to unlock',
    'REPRODUCTION MANUELLE': 'MANUAL BREEDING',
    'Générer une unité': 'Spawn a Unit',
    'CONTRÔLES': 'CONTROLS',

    // System notifications and feedback
    'STATION HYDRO-BIOLOGIQUE': 'SACRED SPRING OF NATURE',
    'Régénère la vie de la Reine à proximité': 'Restores the nesting Queen\'s health nearby',
    'Raccourci [P] ou [Esc]': 'Shortcut [P] or [Esc]',
    'Ouvrir le Génome de la Ruche (Raccourci [G])': 'Open Nest Genome evolution tree (Shortcut [G])',
    'Vies de secours de la Reine (Régénérations automatiques)': 'Queen\'s backup chambers (Automatic revives)',
    'Larves disponibles pour la reproduction': 'Larvae available to incubate & spawn units',
    'Objectif de conquête : détruisez tous les blocs violets d\'Éther !': 'Conquest objective: shatter all purple Ether crystals!',
    'Mettre en pause (Esc / P)': 'Pause Biome (Esc / P)',
    'Reprendre la partie (Esc / P)': 'Resume Survival (Esc / P)',
    'Activer le son': 'Unmute Audio',
    'Couper le son': 'Mute Audio'
  }
};

// Swarm Profile Translations
export const SWARM_LANG_MAPPINGS: Record<Language, Record<string, { name: string; description: string }>> = {
  FR: {
    QUEEN: {
      name: 'REINE MÈRE',
      description: 'Le coeur du biome. Cible prioritaire des parasites. Très lente, recharge sa vie au bassin d\'eau sacrée.'
    },
    SMG: {
      name: 'MOUCHERONS DARDEURS',
      description: 'Insectes légers mitrailleurs. Cadence de tir frénétique mais dégâts individuels faibles.'
    },
    SHOTGUN: {
      name: 'SCARABÉES CARAPACES',
      description: 'Défenseurs de première ligne. Rafales larges à courte portée repoussant l\'ennemi et infligeant de l\'acide corrosif (Dégâts continus).'
    },
    SNIPER: {
      name: 'MANTES PERÇANTES',
      description: 'Tireurs d\'élite. Portée colossale, balles perforantes pouvant traverser plusieurs vagues, dégâts massifs.'
    },
    GRENADE: {
      name: 'SPORES BOMBARDIERS',
      description: 'Unités de démolition (Bomberman). Déposent des œufs-mines biologiquement instables (Dégâts de zone explosifs + incendiaires). Attention : Feu ami actif !'
    }
  },
  EN: {
    QUEEN: {
      name: 'QUEEN MOTHER',
      description: 'The neural core of the biome. High priority target of wild parasites. Slow speed, restores health near sacred pool.'
    },
    SMG: {
      name: 'STINGER SWARMS',
      description: 'Lightweight rapid gunner insects. Extreme firing rate but minor individual bullet impact.'
    },
    SHOTGUN: {
      name: 'CARAPACE BEETLES',
      description: 'Shielding front-row troopers. Shoots wide acid blasts at short range that push bad bugs back.'
    },
    SNIPER: {
      name: 'PIERCING MANTISES',
      description: 'Long-range snipers. Colossal reach with high kinetic damage that pierces through multiple monsters.'
    },
    GRENADE: {
      name: 'SPORE BOMBERS',
      description: 'Organic demolitions. Drops unstable spore field eggs that detonate with high range area damage. Warning: Friendly fire is active!'
    }
  }
};

// Tutorial Box Mappings
export const TUTORIAL_LANG_MAPPINGS: Record<Language, Record<string, { role: string; desc: string; stats: string[]; tips: string[] }>> = {
  FR: {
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
    SMG: {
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
    SHOTGUN: {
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
    SNIPER: {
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
    GRENADE: {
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
  },
  EN: {
    general: {
      role: "QUEEN MOTHER (Oasis Nexus Core)",
      desc: "She is the neural epicenter of the entire biome. If her life drops to 0, the invasion fails.",
      stats: [
        "Self-Defense: Launches local poison needles when approached",
        "Incubation: Passively generates breeding larvae over time"
      ],
      tips: [
        "Heal her by retreating back to the central sacred waters spring.",
        "Actively project defensive guards in front of her to absorb direct attacks."
      ]
    },
    SMG: {
      role: "STINGER SWARMS (Lightweight / Suppression)",
      desc: "A highly agile assault flock. Continuously harasses enemies with unmatched rate of fire.",
      stats: [
        "Fire Rate: Blazing Fast",
        "Damage: Lightweight but highly precise"
      ],
      tips: [
        "Excel at weeding out small fast-moving pests (Sprinters/Spitters).",
        "Move them quickly across corridors to cover wide enemy approach lines."
      ]
    },
    SHOTGUN: {
      role: "CARAPACE BEETLES (Area-of-Effect / Acid / Shield)",
      desc: "Heavily armored front-liners. High projectile dispersion with corrosive acid slows and severe knockback.",
      stats: [
        "Damage: Burst pellets at short range",
        "Status: Acidic corrosion damage over time + Pushback"
      ],
      tips: [
        "Hold large slow monsters (Locusts) inside narrow corridors.",
        "Their high shell armor dampens impact from incoming physical strikes."
      ]
    },
    SNIPER: {
      role: "PIERCING MANTISES (Elite Rail Taps / Piercing)",
      desc: "Ghost canopy hunters with immense targeting reach and high-velocity kinetic rail shots.",
      stats: [
        "Targeting Range: Enormous",
        "Piercing: Shreds through multiple enemies in a straight line"
      ],
      tips: [
        "Instantly drop spitting acid bugs (Spitters) from maximum safety bounds.",
        "Line them up along long corridors to maximize bullet pierce potential."
      ]
    },
    GRENADE: {
      role: "SPORE BOMBERS (Artillery / Firestorm Spreader)",
      desc: "Biological engineering siege crawlers that lay volatile spore traps over the ground.",
      stats: [
        "Blast Impact: Catastrophic Area Damage",
        "Effect: Generates expanding fire pools + High explosive shockwaves"
      ],
      tips: [
        "Ideal for shattering brick wall obstructions of the QR dungeon grid.",
        "Watch out for friendly fire! The lingering flames burn allies and foes alike."
      ]
    },
    ether: {
      role: "🧬 CONQUEST ETHER MUTATIONS",
      desc: "Antigravity physics research lab. Redeem rare violet Ether crystals harvested from QR nodes to trigger ultimate upgrades!",
      stats: [
        "Shield Aura: Permanent damage absorption of -25% per level (Max -75%)",
        "Absolute Parasiticide: Overall insectoid attack capability boosted +40% per level",
        "Extraction Catalyst: Biomass DNA harvesting yields amplified +40% per level",
        "Etheric Gravitation: Magnetizes collection range of the boid swarm by x4 (+300% per level)",
        "Kinetic Regulator: Decreases Swarm Dash DNA cost by 10% per level (down to 10% cost at Max level!)"
      ],
      tips: [
        "Shatter all purple obstacles in the QR matrix to collect crystal shards.",
        "Completing the Conquest requires crushing all ether blocks in the dungeon!"
      ]
    }
  }
};

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguage] = useState<Language>(() => {
    try {
      const persisted = localStorage.getItem('swarm_game_language');
      return (persisted === 'EN' || persisted === 'FR') ? persisted : 'FR';
    } catch {
      return 'FR';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('swarm_game_language', language);
    } catch {}
  }, [language]);

  const toggleLanguage = () => {
    setLanguage(prev => prev === 'FR' ? 'EN' : 'FR');
  };

  const t = (key: string): string => {
    const trimmed = key.trim();
    const translation = STRINGS[language][trimmed];
    if (translation !== undefined) {
      return translation;
    }
    // Fallback search inside partial translations or lowercase match
    for (const [k, val] of Object.entries(STRINGS[language])) {
      if (k.toLowerCase() === trimmed.toLowerCase()) {
        return val as string;
      }
    }
    return key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, toggleLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
