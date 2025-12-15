import { RoleDef, SkillStats, PassiveDef } from './types';

export const COLORS = {
  background: '#0f0529', // Deep Purple
  grid: '#2e1065',       // Purple 900
  text: '#e0e7ff',       // Indigo 100
  enemy: '#f43f5e',      // Rose 500 (Neon Red)
  ally: '#06b6d4',       // Cyan 500 (Neon Cyan)
  mana: '#8b5cf6',       // Violet 500
  shield: '#eab308',
  stun: '#fde047',       // Bright Yellow
  haste: '#67e8f9',      // Bright Cyan
  weakness: '#d946ef',   // Fuchsia 500
};

export const PASSIVE_LIB: Record<string, PassiveDef> = {
  'vitality_boost': { id: 'vitality_boost', name: 'Titan Hull', description: '+200 Max HP', type: 'stat_boost', value: 200 },
  'mana_flow': { id: 'mana_flow', name: 'Leyline Tap', description: '-20% Cooldowns', type: 'cooldown_reduction', value: 0.8 },
  'aura_mending': { id: 'aura_mending', name: 'Mending Field', description: 'Heals nearby allies', type: 'aura_regen', value: 2, range: 250, color: '#4ade80' },
  'aura_decay': { id: 'aura_decay', name: 'Rad Aura', description: 'Damages nearby enemies', type: 'aura_damage', value: 5, range: 200, color: '#d946ef' }, // Neon Purple
  'swift_engines': { id: 'swift_engines', name: 'Grav Thrusters', description: '+30% Move Speed', type: 'stat_boost', value: 1.3 },
};

export const SKILL_LIB: Record<string, SkillStats> = {
  'sniper_shot': { name: 'Railgun', description: 'Long range high dmg', damage: 60, cooldown: 200, mana_cost: 40, range: 600, color: '#e879f9', type: 'bolt' }, // Neon Fuchsia
  'nanite_cloud': { name: 'Nanite Cloud', description: 'Weakens enemies', damage: 5, cooldown: 300, mana_cost: 60, range: 200, color: '#d946ef', type: 'nova', statusEffect: { type: 'weakness', duration: 180, magnitude: 0.5 } }, // Neon Purple
  'shield_bash': { name: 'Kinetic Slam', description: 'Stuns nearby foes', damage: 25, cooldown: 120, mana_cost: 20, range: 100, color: '#22d3ee', type: 'implode', statusEffect: { type: 'stun', duration: 60 } }, // Neon Cyan
  'heal_pulse': { name: 'Repair Wave', description: 'Heals & Hastes allies', damage: -40, cooldown: 240, mana_cost: 50, range: 300, color: '#34d399', type: 'nova', statusEffect: { type: 'haste', duration: 180, magnitude: 1.3 } }, // Neon Emerald
  'fireball': { name: 'Plasma Orb', description: 'Slow moving AOE', damage: 40, cooldown: 90, mana_cost: 30, range: 400, color: '#fbbf24', type: 'orb' }, // Neon Amber
  'thunder_strike': { name: 'Ion Cannon', description: 'Stuns target', damage: 35, cooldown: 120, mana_cost: 45, range: 500, color: '#f0abfc', type: 'bolt', statusEffect: { type: 'stun', duration: 45 } }, // Light Fuchsia
  'void_rift': { name: 'Void Rift', description: 'Implosion damage', damage: 50, cooldown: 300, mana_cost: 80, range: 300, color: '#818cf8', type: 'implode' }, // Indigo
  'overcharge': { name: 'Overcharge', description: 'Rapid fire bolts', damage: 15, cooldown: 10, mana_cost: 10, range: 400, color: '#fde047', type: 'bolt' }, // Bright Yellow
};

export const ROLES: Record<string, RoleDef> = {
  'VANGUARD': {
    name: 'Vanguard',
    color: '#06b6d4', // Cyan
    shape: 'square',
    hp: 800,
    mana: 100,
    speed: 0.45,
    skills: ['shield_bash'],
    skillTree: {
      actives: ['void_rift', 'nanite_cloud'],
      passives: ['vitality_boost', 'aura_decay', 'swift_engines']
    },
    atk: { damage: 15, cooldown: 45, mana_cost: 0, range: 150, color: '#22d3ee', type: 'bolt' }
  },
  'SPECTRE': {
    name: 'Spectre',
    color: '#d946ef', // Fuchsia
    shape: 'triangle',
    hp: 400,
    mana: 200,
    speed: 0.7,
    skills: ['sniper_shot'],
    skillTree: {
      actives: ['overcharge', 'nanite_cloud'],
      passives: ['mana_flow', 'swift_engines']
    },
    atk: { damage: 12, cooldown: 30, mana_cost: 0, range: 450, color: '#e879f9', type: 'homing' }
  },
  'REANIMATOR': {
    name: 'Reanimator',
    color: '#10b981', // Emerald (Neon Greenish)
    shape: 'cross',
    hp: 500,
    mana: 250,
    speed: 0.4,
    skills: ['heal_pulse'],
    skillTree: {
      actives: ['shield_bash', 'void_rift'],
      passives: ['aura_mending', 'mana_flow']
    },
    atk: { damage: 8, cooldown: 60, mana_cost: 0, range: 300, color: '#34d399', type: 'beam' }
  },
  'PHOENIX': {
    name: 'Phoenix',
    color: '#f59e0b', // Amber
    shape: 'diamond',
    hp: 550,
    mana: 180,
    speed: 0.55,
    skills: ['fireball'],
    skillTree: {
      actives: ['void_rift', 'overcharge'],
      passives: ['vitality_boost', 'aura_decay']
    },
    atk: { damage: 20, cooldown: 50, mana_cost: 0, range: 250, color: '#fbbf24', type: 'orb' }
  },
  'STORM_HARBINGER': {
    name: 'Storm Harbinger',
    color: '#d946ef', // Fuchsia
    shape: 'diamond',
    hp: 450,
    mana: 220,
    speed: 0.45,
    skills: ['thunder_strike'],
    skillTree: {
      actives: ['overcharge', 'sniper_shot'],
      passives: ['mana_flow', 'aura_decay']
    },
    atk: { damage: 12, cooldown: 50, mana_cost: 0, range: 400, color: '#e879f9', type: 'bolt' }
  },
  // Enemies
  'DRONE': {
    name: 'Drone',
    color: '#f43f5e', // Rose
    shape: 'triangle',
    hp: 100,
    mana: 0,
    speed: 0.35,
    skills: [],
    skillTree: { actives: [], passives: [] },
    atk: { damage: 5, cooldown: 80, mana_cost: 0, range: 200, color: '#fb7185', type: 'bolt' }
  },
  'TANKBOT': {
    name: 'Tankbot',
    color: '#be123c', // Rose 700
    shape: 'square',
    hp: 400,
    mana: 0,
    speed: 0.2,
    skills: [],
    skillTree: { actives: [], passives: [] },
    atk: { damage: 20, cooldown: 120, mana_cost: 0, range: 100, color: '#fb7185', type: 'orb' }
  },
  'SWARMER': {
    name: 'Swarmer',
    color: '#e11d48', // Rose 600
    shape: 'circle',
    hp: 60,
    mana: 0,
    speed: 0.55,
    skills: [],
    skillTree: { actives: [], passives: [] },
    atk: { damage: 3, cooldown: 30, mana_cost: 0, range: 100, color: '#fda4af', type: 'bolt' }
  },
  'ARTILLERY': {
    name: 'Artillery',
    color: '#881337', // Rose 900
    shape: 'cross',
    hp: 350,
    mana: 0,
    speed: 0.15,
    skills: [],
    skillTree: { actives: [], passives: [] },
    atk: { damage: 35, cooldown: 180, mana_cost: 0, range: 700, color: '#f43f5e', type: 'orb' }
  },
};