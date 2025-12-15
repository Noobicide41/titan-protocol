
export interface Vector {
  x: number;
  y: number;
}

export interface StatusEffectDef {
  type: 'stun' | 'haste' | 'weakness' | 'freeze' | 'burn' | 'confusion';
  duration: number; // frames
  magnitude?: number;
}

export interface PassiveDef {
  id: string;
  name: string;
  description: string;
  type: 'aura_regen' | 'aura_damage' | 'stat_boost' | 'cooldown_reduction';
  value: number; // e.g., 5 hp/sec, 1.2x speed
  range?: number; // for auras
  color?: string;
}

export interface SkillStats {
  damage: number;
  cooldown: number; // in frames (60fps)
  mana_cost: number;
  range: number;
  color: string;
  type: 'bolt' | 'orb' | 'beam' | 'nova' | 'implode' | 'homing';
  statusEffect?: StatusEffectDef;
  name?: string; // For UI
  description?: string; // For UI
}

export interface RoleDef {
  name: string;
  color: string;
  shape: 'circle' | 'square' | 'triangle' | 'diamond' | 'cross';
  hp: number;
  mana: number;
  speed: number;
  skills: string[]; // IDs of starting active skills
  skillTree: {
    actives: string[]; // Pool of unlockable actives
    passives: string[]; // Pool of unlockable passives
  };
  atk: SkillStats; // Auto attack
}

export interface Particle {
  id: number;
  pos: Vector;
  vel: Vector;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

export interface Projectile {
  id: number;
  pos: Vector;
  vel: Vector;
  targetId?: number; // for homing
  type: string;
  damage: number;
  color: string;
  life: number;
  ownerId: number; // check if player or enemy
  isEnemy: boolean;
  statusEffect?: StatusEffectDef;
}

export interface UnitEntity {
  id: number;
  roleId: string;
  pos: Vector;
  vel: Vector;
  hp: number;
  maxHp: number;
  mana: number;
  maxMana: number;
  cooldowns: Record<string, number>; // skillId -> frames remaining
  isLeader: boolean;
  isEnemy: boolean;
  trail: Vector[]; // For movement trail
  angle: number; // For rotation
  statusEffects: StatusEffectDef[];
  
  // Progression
  level: number;
  xp: number;
  maxXp: number;
  skillPoints: number;
  unlockedSkills: string[]; // List of active skill IDs
  unlockedPassives: string[]; // List of passive IDs
}

export interface GameState {
  wave: number;
  isPaused: boolean;
  isGameOver: boolean;
  isDrafting: boolean;
  money: number; // XP/Resources
  selectedUnitId?: number; // For UI inspection
  draftOptions?: string[];
  autoCast?: boolean;
}