import { Vector, UnitEntity } from './types';
import { COLORS } from './constants';

export const vecAdd = (v1: Vector, v2: Vector): Vector => ({ x: v1.x + v2.x, y: v1.y + v2.y });
export const vecSub = (v1: Vector, v2: Vector): Vector => ({ x: v1.x - v2.x, y: v1.y - v2.y });
export const vecMult = (v: Vector, n: number): Vector => ({ x: v.x * n, y: v.y * n });
export const vecMag = (v: Vector): number => Math.sqrt(v.x * v.x + v.y * v.y);
export const vecNorm = (v: Vector): Vector => {
  const m = vecMag(v);
  return m === 0 ? { x: 0, y: 0 } : { x: v.x / m, y: v.y / m };
};
export const vecLimit = (v: Vector, max: number): Vector => {
  const m = vecMag(v);
  if (m > max) {
    return vecMult(vecNorm(v), max);
  }
  return v;
};
export const dist = (v1: Vector, v2: Vector): number => vecMag(vecSub(v1, v2));

// Physics & Steering
export const applyFriction = (vel: Vector, friction: number): Vector => {
  return vecMult(vel, friction);
};

// Rendering Helpers
export const drawShape = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  shape: string,
  color: string,
  isGlow: boolean = false
) => {
  ctx.beginPath();
  if (isGlow) {
    ctx.shadowBlur = 15;
    ctx.shadowColor = color;
  } else {
    ctx.shadowBlur = 0;
  }
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;

  switch (shape) {
    case 'circle':
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'square':
      ctx.rect(x - size, y - size, size * 2, size * 2);
      ctx.fill();
      break;
    case 'triangle':
      ctx.moveTo(x, y - size);
      ctx.lineTo(x + size, y + size);
      ctx.lineTo(x - size, y + size);
      ctx.closePath();
      ctx.fill();
      break;
    case 'diamond':
      ctx.moveTo(x, y - size);
      ctx.lineTo(x + size, y);
      ctx.lineTo(x, y + size);
      ctx.lineTo(x - size, y);
      ctx.closePath();
      ctx.fill();
      break;
    case 'cross':
      ctx.moveTo(x - size / 2, y - size);
      ctx.lineTo(x + size / 2, y - size);
      ctx.lineTo(x + size / 2, y - size / 2);
      ctx.lineTo(x + size, y - size / 2);
      ctx.lineTo(x + size, y + size / 2);
      ctx.lineTo(x + size / 2, y + size / 2);
      ctx.lineTo(x + size, y + size);
      ctx.lineTo(x - size / 2, y + size);
      ctx.lineTo(x - size / 2, y + size / 2);
      ctx.lineTo(x - size, y + size / 2);
      ctx.lineTo(x - size, y - size / 2);
      ctx.lineTo(x - size / 2, y - size / 2);
      ctx.closePath();
      ctx.fill();
      break;
  }
  ctx.shadowBlur = 0; // Reset
};

export const drawStatusEffects = (ctx: CanvasRenderingContext2D, unit: UnitEntity, x: number, y: number) => {
  const iconSize = 6;
  let offsetX = 0;

  unit.statusEffects.forEach((effect, i) => {
    ctx.save();
    ctx.translate(x + offsetX, y);

    // Blink effect if near expiration
    if (effect.duration < 30 && Math.floor(Date.now() / 100) % 2 === 0) {
      ctx.globalAlpha = 0.3;
    }

    if (effect.type === 'stun') {
      ctx.strokeStyle = COLORS.stun;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-iconSize, -iconSize / 2);
      ctx.lineTo(0, iconSize / 2);
      ctx.lineTo(0, -iconSize / 2);
      ctx.lineTo(iconSize, iconSize / 2);
      ctx.stroke();
    } else if (effect.type === 'haste') {
      ctx.strokeStyle = COLORS.haste;
      ctx.lineWidth = 2;
      ctx.beginPath();
      // Double chevron
      ctx.moveTo(-iconSize, -iconSize / 2);
      ctx.lineTo(0, 0);
      ctx.lineTo(-iconSize, iconSize / 2);
      ctx.moveTo(0, -iconSize / 2);
      ctx.lineTo(iconSize, 0);
      ctx.lineTo(0, iconSize / 2);
      ctx.stroke();
    } else if (effect.type === 'weakness') {
      ctx.strokeStyle = COLORS.weakness;
      ctx.lineWidth = 2;
      ctx.beginPath();
      // Down arrow
      ctx.moveTo(0, -iconSize / 2);
      ctx.lineTo(0, iconSize / 2);
      ctx.moveTo(-iconSize / 2, 0);
      ctx.lineTo(0, iconSize / 2);
      ctx.lineTo(iconSize / 2, 0);
      ctx.stroke();
    }

    ctx.restore();
    offsetX += (iconSize * 2.5);
  });
};

export const drawHealthBar = (ctx: CanvasRenderingContext2D, unit: UnitEntity, x: number, y: number) => {
  const width = 30;
  const height = 4;
  const yOffset = 25;

  // BG
  ctx.fillStyle = COLORS.grid;
  ctx.fillRect(x - width / 2, y - yOffset, width, height);

  // Health
  const hpPct = Math.max(0, unit.hp / unit.maxHp);
  ctx.fillStyle = unit.isEnemy ? COLORS.enemy : '#10b981'; // Neon Green for Ally HP
  ctx.fillRect(x - width / 2, y - yOffset, width * hpPct, height);

  // Mana (if Ally)
  if (!unit.isEnemy) {
    const manaPct = Math.max(0, unit.mana / unit.maxMana);
    ctx.fillStyle = COLORS.mana;
    ctx.fillRect(x - width / 2, y - yOffset + height + 1, width * manaPct, 2);
  }

  // Draw Status Effects above health bar
  if (unit.statusEffects.length > 0) {
    drawStatusEffects(ctx, unit, x - (unit.statusEffects.length * 5), y - yOffset - 12);
  }
};

export const createUnit = (
  id: number,
  roleKey: string,
  roleDef: any,
  x: number,
  y: number,
  isLeader: boolean,
  isEnemy: boolean
): UnitEntity => {
  return {
    id,
    roleId: roleKey,
    pos: { x, y },
    vel: { x: 0, y: 0 },
    hp: roleDef.hp,
    maxHp: roleDef.hp,
    mana: roleDef.mana,
    maxMana: roleDef.mana,
    cooldowns: {},
    isLeader,
    isEnemy,
    trail: [],
    angle: 0,
    statusEffects: [],

    // Leveling
    level: 1,
    xp: 0,
    maxXp: 100, // Base level 1 requirement
    skillPoints: 0,
    unlockedSkills: [...roleDef.skills],
    unlockedPassives: []
  };
};