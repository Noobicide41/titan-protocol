import React, { useEffect, useRef, useState, useCallback } from 'react';
import { UnitEntity, Projectile, Particle, GameState, Vector } from '../types';
import { ROLES, SKILL_LIB, PASSIVE_LIB, COLORS } from '../constants';
import { 
  vecAdd, vecSub, vecMult, vecNorm, vecMag, dist, vecLimit,
  applyFriction, drawShape, drawHealthBar, createUnit 
} from '../gameUtils';
import { GoogleGenAI } from "@google/genai";

// Engine Constants - SLOWED DOWN
const FRICTION = 0.94; // Higher friction = slippier but slows down faster naturally
const ACCEL = 0.3; // Much slower acceleration (was 0.8)
const MAX_SPEED = 1.8; // Capped speed (was 3.5)
const SEPARATION_DIST = 40;
const CANVAS_WIDTH = window.innerWidth;
const CANVAS_HEIGHT = window.innerHeight;

// Procedural Generation Constants
const GRID_SIZE = 120;
const WORLD_SEED = Math.random() * 1000;

export const useGameEngine = (
  canvasRef: React.RefObject<HTMLCanvasElement>,
  onLog: (msg: string) => void
) => {
  // Game State Refs
  const gameState = useRef<GameState>({
    wave: 1,
    isPaused: false,
    isGameOver: false,
    isDrafting: false,
    draftOptions: [],
    money: 0,
    selectedUnitId: undefined,
    autoCast: true
  });

  const units = useRef<UnitEntity[]>([]);
  const projectiles = useRef<Projectile[]>([]);
  const particles = useRef<Particle[]>([]);
  const camera = useRef<Vector>({ x: 0, y: 0 });
  
  // Input State
  const keys = useRef<Record<string, boolean>>({});
  const mouse = useRef<Vector>({ x: 0, y: 0 });

  // React State for UI overlays (Syncs less frequently)
  const [uiState, setUiState] = useState<GameState>(gameState.current);
  const [squadData, setSquadData] = useState<UnitEntity[]>([]);

  // Force update UI for stat sheet
  const forceUpdateUI = () => {
    setUiState({ ...gameState.current });
    setSquadData([...units.current.filter(u => !u.isEnemy)]);
  };

  // --- Core Logic Helpers ---

  const spawnWave = (waveNum: number) => {
    // Check for Draft Trigger (Every 3 waves)
    if (waveNum > 1 && waveNum % 3 === 0) {
      triggerDraft();
      return;
    }

    onLog(`Warning: Wave ${waveNum} Incoming!`);
    
    // Spawn pattern: Circle around the player
    const leader = units.current.find(u => u.isLeader);
    const center = leader ? leader.pos : { x: 0, y: 0 };
    const radius = 800;
    const count = 3 + Math.floor(waveNum * 1.5);

    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count;
      const x = center.x + Math.cos(angle) * radius;
      const y = center.y + Math.sin(angle) * radius;
      
      // Enemy composition logic
      let type = 'DRONE';
      if (waveNum >= 4 && waveNum % 4 === 0 && i < 2) {
        type = 'ARTILLERY';
      } else if (waveNum >= 3 && waveNum % 3 === 0 && i < 2) {
        type = 'TANKBOT';
      } else if (waveNum >= 5 && Math.random() > 0.8) {
        type = 'SNIPER_BOT';
      } else if (waveNum >= 6 && Math.random() > 0.85) {
        type = 'KAMIKAZE';
      } else if (waveNum >= 7 && Math.random() > 0.9) {
        type = 'SHIELD_BEARER';
      } else if (waveNum >= 8 && Math.random() > 0.9) {
        type = 'VOID_RAY';
      } else if (Math.random() > 0.6) {
        type = 'SWARMER';
      }

      const enemy = createUnit(
        Date.now() + Math.random(), 
        type, 
        ROLES[type], 
        x, y, 
        false, 
        true
      );
      // Scale Enemy HP by Wave
      enemy.maxHp *= (1 + waveNum * 0.2);
      enemy.hp = enemy.maxHp;
      units.current.push(enemy);
    }
  };

  const triggerDraft = () => {
    // Generate 3 random options
    const allyRoles = Object.keys(ROLES).filter(r => !ROLES[r].color.includes('#ef4444') && !['DRONE', 'TANKBOT', 'SWARMER', 'ARTILLERY', 'KAMIKAZE', 'SNIPER_BOT', 'VOID_RAY', 'SHIELD_BEARER'].includes(r));
    const options = [];
    for(let i=0; i<3; i++) {
      const randomRole = allyRoles[Math.floor(Math.random() * allyRoles.length)];
      options.push(randomRole);
    }
    gameState.current.draftOptions = options;
    gameState.current.isDrafting = true;
    gameState.current.isPaused = true;
    forceUpdateUI();
    onLog("REINFORCEMENTS AVAILABLE: Select a new unit.");
  };

  const selectDraft = (roleId: string) => {
    const leader = units.current.find(u => u.isLeader);
    const center = leader ? leader.pos : { x: 0, y: 0 };
    // Spawn near leader
    const newUnit = createUnit(
      Date.now(),
      roleId,
      ROLES[roleId],
      center.x + (Math.random() - 0.5) * 100,
      center.y + (Math.random() - 0.5) * 100,
      false,
      false
    );
    // Give half of leader's XP to new unit so it's not totally useless
    if (leader) {
      newUnit.level = Math.max(1, Math.floor(leader.level / 2));
      newUnit.skillPoints = newUnit.level - 1;
      newUnit.maxHp += (newUnit.level - 1) * 50;
      newUnit.hp = newUnit.maxHp;
    }

    units.current.push(newUnit);
    spawnParticle(newUnit.pos, '#fff', 30);
    
    gameState.current.isDrafting = false;
    gameState.current.isPaused = false;
    gameState.current.draftOptions = [];
    
    // Resume wave spawning
    onLog(`Reinforcement ${ROLES[roleId].name} Joined.`);
    spawnWave(gameState.current.wave); // Resume normal spawn
    forceUpdateUI();
  };
  (window as any).selectDraft = selectDraft;

  const spawnParticle = (pos: Vector, color: string, count: number = 5) => {
    for (let i = 0; i < count; i++) {
      particles.current.push({
        id: Math.random(),
        pos: { ...pos },
        vel: { x: (Math.random() - 0.5) * 4, y: (Math.random() - 0.5) * 4 },
        life: 1.0,
        maxLife: 1.0,
        color: color,
        size: Math.random() * 3 + 1
      });
    }
  };

  const applyStatusEffect = (target: UnitEntity, effectDef: any) => {
    if (!effectDef) return;
    target.statusEffects = target.statusEffects.filter(e => e.type !== effectDef.type);
    target.statusEffects.push({
      type: effectDef.type,
      duration: effectDef.duration,
      magnitude: effectDef.magnitude
    });
  };

  const distributeXP = (amount: number) => {
    const allies = units.current.filter(u => !u.isEnemy && u.hp > 0);
    const splitXp = Math.ceil(amount / (allies.length || 1));
    
    allies.forEach(u => {
      u.xp += splitXp;
      // Level Up Logic
      if (u.xp >= u.maxXp) {
        u.level++;
        u.xp -= u.maxXp;
        u.maxXp = Math.floor(u.maxXp * 1.5);
        u.skillPoints++;
        u.maxHp += 50; // Stat boost on level up
        u.hp = u.maxHp;
        u.maxMana += 20;
        u.mana = u.maxMana;
        onLog(`${ROLES[u.roleId].name} Reached Level ${u.level}!`);
        spawnParticle(u.pos, '#fbbf24', 30); // Level up flash
      }
    });
  };

  const castSkill = (caster: UnitEntity, target: UnitEntity | null, skillId: string) => {
    const stats = SKILL_LIB[skillId] || (skillId === 'basic' ? ROLES[caster.roleId].atk : null);
    if (!stats) return;

    // Check Mana/CD
    if (caster.mana < stats.mana_cost) return;
    if (caster.cooldowns[skillId] > 0) return;

    // Check Stun
    if (caster.statusEffects.some(e => e.type === 'stun')) return;
    // Check Freeze
    if (caster.statusEffects.some(e => e.type === 'freeze')) return;

    // Passive CD Reduction check
    let cdMultiplier = 1.0;
    if (caster.unlockedPassives.includes('mana_flow')) cdMultiplier = 0.8;

    // Apply Weakness
    const weakness = caster.statusEffects.find(e => e.type === 'weakness');
    let damageMultiplier = 1.0;
    if (weakness) damageMultiplier = weakness.magnitude || 0.5;

    const finalDamage = stats.damage * damageMultiplier;

    // Consume
    caster.mana -= stats.mana_cost;
    caster.cooldowns[skillId] = stats.cooldown * cdMultiplier;

    // Execute Logic
    if (stats.type === 'bolt' || stats.type === 'homing' || stats.type === 'orb') {
        const targetPos = target ? target.pos : vecAdd(caster.pos, vecMult(vecNorm(vecSub(mouse.current, vecSub(caster.pos, camera.current))), 100));
        let dir = vecNorm(vecSub(targetPos, caster.pos));
        if (dir.x === 0 && dir.y === 0) dir = { x: 1, y: 0 };
        
        const projSpeed = stats.type === 'orb' ? 3 : 6; 

        projectiles.current.push({
          id: Math.random(),
          pos: { ...caster.pos },
          vel: vecMult(dir, projSpeed),
          type: stats.type,
          damage: finalDamage,
          color: stats.color,
          life: 600,
          ownerId: caster.id,
          isEnemy: caster.isEnemy,
          targetId: stats.type === 'homing' && target ? target.id : undefined,
          statusEffect: stats.statusEffect
        });
    } else if (stats.type === 'nova' || stats.type === 'implode') {
       spawnParticle(caster.pos, stats.color, 20);
       units.current.forEach(u => {
         if (u.id === caster.id) return;
         const d = dist(caster.pos, u.pos);
         if (d < stats.range) {
           if (finalDamage < 0 && !u.isEnemy && !caster.isEnemy) {
              u.hp = Math.min(u.maxHp, u.hp - finalDamage);
              if (stats.statusEffect) applyStatusEffect(u, stats.statusEffect);
           } else if (finalDamage > 0 && u.isEnemy !== caster.isEnemy) {
              u.hp -= finalDamage;
              spawnParticle(u.pos, '#fff', 3);
              if (stats.statusEffect) applyStatusEffect(u, stats.statusEffect);
           }
         }
       });
    } else if (stats.type === 'beam') {
        // Instant damage line
        // Find best target if not provided
        const actualTarget = target || units.current.find(u => u.isEnemy !== caster.isEnemy && dist(caster.pos, u.pos) < stats.range);
        
        // Visual Beam (Added to particles just for visual)
        if (actualTarget) {
            actualTarget.hp -= finalDamage;
            spawnParticle(actualTarget.pos, stats.color, 5);
            // Hack: add a short-lived projectile just to render the beam
             projectiles.current.push({
                id: Math.random(),
                pos: { ...caster.pos },
                vel: {x:0, y:0},
                type: 'beam_visual',
                damage: 0,
                color: stats.color,
                life: 10,
                ownerId: caster.id,
                isEnemy: caster.isEnemy,
                targetId: actualTarget.id
            });
        }
    }
  };

  const unlockSkill = (unitId: number, skillId: string, isPassive: boolean) => {
    const unit = units.current.find(u => u.id === unitId);
    if (!unit || unit.skillPoints <= 0) return;

    if (isPassive) {
      if (!unit.unlockedPassives.includes(skillId)) {
        unit.unlockedPassives.push(skillId);
        unit.skillPoints--;
        const def = PASSIVE_LIB[skillId];
        if (def && def.type === 'stat_boost') {
             if (def.id === 'vitality_boost') {
                unit.maxHp += def.value;
                unit.hp += def.value;
             }
        }
      }
    } else {
      if (!unit.unlockedSkills.includes(skillId)) {
        unit.unlockedSkills.push(skillId);
        unit.skillPoints--;
      }
    }
    forceUpdateUI();
  };
  
  (window as any).unlockSkill = unlockSkill;
  (window as any).toggleAutoCast = () => {
      gameState.current.autoCast = !gameState.current.autoCast;
      forceUpdateUI();
  };


  // --- Initialization ---
  useEffect(() => {
    if (!canvasRef.current) return;
    
    // Init Squad
    units.current = [];
    units.current.push(createUnit(1, 'VANGUARD', ROLES['VANGUARD'], 0, 0, true, false));
    units.current.push(createUnit(2, 'SPECTRE', ROLES['SPECTRE'], -60, 40, false, false));
    units.current.push(createUnit(3, 'PHOENIX', ROLES['PHOENIX'], 60, 40, false, false));
    units.current.push(createUnit(4, 'REANIMATOR', ROLES['REANIMATOR'], -40, -40, false, false));
    units.current.push(createUnit(5, 'STORM_HARBINGER', ROLES['STORM_HARBINGER'], 40, -40, false, false));

    gameState.current.selectedUnitId = 1;

    spawnWave(1);

    const handleKeyDown = (e: KeyboardEvent) => {
      keys.current[e.key.toLowerCase()] = true;
      if (e.code === 'Space') {
        if (!gameState.current.isDrafting) {
            gameState.current.isPaused = !gameState.current.isPaused;
            forceUpdateUI();
        }
      }
      if (e.key.toLowerCase() === 'f') {
        const leader = units.current.find(u => u.isLeader);
        if (leader) {
          spawnParticle(leader.pos, '#fff', 20);
          units.current.forEach(u => {
            if (!u.isEnemy && !u.isLeader) {
              spawnParticle(u.pos, u.isEnemy ? '#f00' : '#0ff', 5);
              u.pos = vecAdd(leader.pos, { x: (Math.random() - 0.5) * 50, y: (Math.random() - 0.5) * 50 });
            }
          });
          onLog("RALLY: Squad regrouped!");
        }
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => keys.current[e.key.toLowerCase()] = false;
    const handleMouseMove = (e: MouseEvent) => {
        mouse.current = { x: e.clientX, y: e.clientY };
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('mousemove', handleMouseMove);

    // --- GAME LOOP ---
    let frameId: number;
    let frameCount = 0;
    const ctx = canvasRef.current.getContext('2d');

    const loop = () => {
      if (!ctx || !canvasRef.current) return;
      const currentCanvas = canvasRef.current;
      
      if (currentCanvas.width !== window.innerWidth || currentCanvas.height !== window.innerHeight) {
        currentCanvas.width = window.innerWidth;
        currentCanvas.height = window.innerHeight;
      }

      const leader = units.current.find(u => u.isLeader);

      if (!gameState.current.isPaused && !gameState.current.isGameOver) {
        frameCount++;

        // PASSIVE TICK
        if (frameCount % 60 === 0) {
           units.current.forEach(source => {
              if (source.unlockedPassives) {
                 source.unlockedPassives.forEach(pid => {
                    const def = PASSIVE_LIB[pid];
                    if (!def) return;
                    if (def.type === 'aura_regen' || def.type === 'aura_damage') {
                       if (def.range) {
                           spawnParticle(source.pos, def.color || '#fff', 2);
                           units.current.forEach(target => {
                               if (source.id === target.id) return;
                               if (dist(source.pos, target.pos) < def.range!) {
                                   if (def.type === 'aura_regen' && !source.isEnemy && !target.isEnemy) {
                                       target.hp = Math.min(target.maxHp, target.hp + def.value);
                                   } else if (def.type === 'aura_damage' && source.isEnemy !== target.isEnemy) {
                                       target.hp -= def.value;
                                       spawnParticle(target.pos, '#a855f7', 1);
                                   }
                               }
                           });
                       }
                    } else if (def.id === 'cryo_rounds') {
                        // handled in skill cast
                    }
                 });
              }
           });
           
           // Burn Damage
           units.current.forEach(u => {
               const burn = u.statusEffects.find(e => e.type === 'burn');
               if (burn) {
                   u.hp -= (burn.magnitude || 2);
                   spawnParticle(u.pos, '#f97316', 1);
               }
           });
        }

        // Check Wave Clear
        const enemies = units.current.filter(u => u.isEnemy);
        if (enemies.length === 0) {
           gameState.current.wave++;
           setUiState({...gameState.current});
           spawnWave(gameState.current.wave);
        }

        if (!leader) {
          gameState.current.isGameOver = true;
          setUiState({...gameState.current});
          onLog("MISSION FAILED: Leader Destroyed");
        }

        units.current.forEach(unit => {
          if (isNaN(unit.pos.x) || isNaN(unit.pos.y)) {
             unit.pos = { x: 0, y: 0 };
             unit.vel = { x: 0, y: 0 };
          }

          let moveMult = 1.0;
          let canAct = true;
          let confusion = false;
          
          unit.statusEffects = unit.statusEffects.filter(e => {
            e.duration--;
            return e.duration > 0;
          });

          unit.statusEffects.forEach(e => {
            if (e.type === 'stun') { moveMult = 0; canAct = false; }
            else if (e.type === 'freeze') { moveMult *= 0.3; }
            else if (e.type === 'haste') moveMult *= (e.magnitude || 1.5);
            else if (e.type === 'confusion') confusion = true;
          });
          
          if (unit.unlockedPassives.includes('swift_engines')) moveMult *= 1.3;

          let force = { x: 0, y: 0 };
          const role = ROLES[unit.roleId];

          if (moveMult > 0) {
            if (unit.isLeader) {
              if (confusion) {
                  // Random inputs
                  force.x = (Math.random() - 0.5) * 2;
                  force.y = (Math.random() - 0.5) * 2;
              } else {
                  if (keys.current['w']) force.y -= 1;
                  if (keys.current['s']) force.y += 1;
                  if (keys.current['a']) force.x -= 1;
                  if (keys.current['d']) force.x += 1;
              }
              force = vecMult(vecNorm(force), ACCEL * role.speed * moveMult);
            } else if (!unit.isEnemy) {
              if (leader) {
                const dToLeader = dist(unit.pos, leader.pos);
                if (dToLeader > 150) {
                  force = vecMult(vecNorm(vecSub(leader.pos, unit.pos)), ACCEL * role.speed * moveMult);
                } else if (dToLeader < 60) {
                  force = vecMult(vecNorm(vecSub(unit.pos, leader.pos)), ACCEL * 0.5 * moveMult);
                }
                
                units.current.forEach(other => {
                  if (unit !== other && !other.isEnemy) {
                    const d = dist(unit.pos, other.pos);
                    if (d < SEPARATION_DIST) {
                        let pushDir = vecNorm(vecSub(unit.pos, other.pos));
                        if (d < 0.1) pushDir = { x: Math.random() - 0.5, y: Math.random() - 0.5 };
                        const push = vecMult(pushDir, (SEPARATION_DIST - d) * 0.1);
                        force = vecAdd(force, push);
                    }
                  }
                });
              }
            } else {
              // Enemy AI
              let target: UnitEntity | null = null;
              let minD = Infinity;
              units.current.forEach(u => {
                if (!u.isEnemy) {
                  const d = dist(unit.pos, u.pos);
                  if (d < minD) { minD = d; target = u; }
                }
              });

              if (target) {
                 if (confusion) {
                    force.x = (Math.random() - 0.5);
                    force.y = (Math.random() - 0.5);
                 } else if (unit.roleId === 'SNIPER_BOT') {
                    // Stay range
                    if (minD < 500) {
                        // back away
                         force = vecMult(vecNorm(vecSub(unit.pos, target.pos)), ACCEL * role.speed * moveMult);
                    } else if (minD > 600) {
                        force = vecMult(vecNorm(vecSub(target.pos, unit.pos)), ACCEL * role.speed * moveMult);
                    }
                 } else if (unit.roleId === 'KAMIKAZE') {
                    force = vecMult(vecNorm(vecSub(target.pos, unit.pos)), ACCEL * role.speed * 1.5 * moveMult);
                    if (minD < 30) {
                        // Explode
                        unit.hp = 0;
                        spawnParticle(unit.pos, '#ef4444', 30);
                        target.hp -= 150; // Big damage
                        spawnParticle(target.pos, '#fff', 10);
                    }
                 } else if (minD > 100) {
                  force = vecMult(vecNorm(vecSub(target.pos, unit.pos)), ACCEL * role.speed * 0.5 * moveMult);
                }
              }
            }
          }

          unit.vel = vecAdd(unit.vel, force);
          unit.vel = applyFriction(unit.vel, FRICTION);
          unit.vel = vecLimit(unit.vel, MAX_SPEED);
          unit.pos = vecAdd(unit.pos, unit.vel);

          if (vecMag(unit.vel) > 1 && !isNaN(unit.pos.x)) {
             unit.trail.push({ ...unit.pos });
             if (unit.trail.length > 10) unit.trail.shift();
          }

          Object.keys(unit.cooldowns).forEach(k => {
             if (unit.cooldowns[k] > 0) unit.cooldowns[k]--;
          });
          if (unit.mana < unit.maxMana) unit.mana += 0.1;

          if (canAct) {
            let target: UnitEntity | null = null;
            let minD = Infinity;
            units.current.forEach(u => {
              if (u.isEnemy !== unit.isEnemy) {
                  const d = dist(unit.pos, u.pos);
                  if (d < minD) { minD = d; target = u; }
              }
            });

            // Auto-Cast Logic
            const shouldAutoCast = !unit.isLeader || gameState.current.autoCast;

            if (shouldAutoCast && target && unit.unlockedSkills) {
              unit.unlockedSkills.forEach(skillId => {
                  const stats = SKILL_LIB[skillId];
                  if (stats && dist(unit.pos, target!.pos) <= stats.range) {
                    castSkill(unit, target, skillId);
                  }
              });
            }

            // Auto Attack
            if (target && dist(unit.pos, target.pos) <= role.atk.range) {
              if (unit.cooldowns['basic'] === undefined || unit.cooldowns['basic'] <= 0) {
                  castSkill(unit, target, 'basic');
                  unit.cooldowns['basic'] = role.atk.cooldown;
              }
            }
          }
        });

        // Projectiles
        projectiles.current.forEach(p => {
           if (p.type === 'homing' && p.targetId) {
              const target = units.current.find(u => u.id === p.targetId);
              if (target) {
                 const steer = vecMult(vecNorm(vecSub(target.pos, p.pos)), 1);
                 p.vel = vecAdd(p.vel, steer);
                 const speed = vecMag(p.vel);
                 if (speed > 8) p.vel = vecMult(vecNorm(p.vel), 8);
              }
           }

           p.pos = vecAdd(p.pos, p.vel);
           p.life--;

           let hit = false;
           
           if (p.type === 'beam_visual') {
               // do nothing, purely visual
           } else {
               for (const u of units.current) {
                  if (u.isEnemy !== p.isEnemy && dist(p.pos, u.pos) < 15) {
                     u.hp -= p.damage;
                     
                     if (p.statusEffect) applyStatusEffect(u, p.statusEffect);
                     
                     // Check for on-hit passives from owner
                     const owner = units.current.find(o => o.id === p.ownerId);
                     if (owner && owner.unlockedPassives.includes('cryo_rounds')) {
                         applyStatusEffect(u, { type: 'freeze', duration: 60 });
                     }
                     if (owner && owner.unlockedPassives.includes('static_field') && Math.random() > 0.8) {
                         applyStatusEffect(u, { type: 'stun', duration: 30 });
                     }

                     hit = true;
                     spawnParticle(p.pos, p.color);
                     break;
                  }
               }
           }
           if (hit) p.life = 0;
        });

        // Cleanup
        units.current = units.current.filter(u => {
           if (u.hp <= 0) {
              spawnParticle(u.pos, u.isEnemy ? COLORS.enemy : COLORS.ally, 15);
              if (u.isEnemy) {
                onLog(`Enemy Destroyed (+10 XP)`);
                gameState.current.money += 10;
                distributeXP(10);
              }
              return false;
           }
           return true;
        });
        projectiles.current = projectiles.current.filter(p => p.life > 0);
        particles.current.forEach(p => {
           p.pos = vecAdd(p.pos, p.vel);
           p.life -= 0.05;
        });
        particles.current = particles.current.filter(p => p.life > 0);
      }

      // --- RENDER ---
      
      // Camera
      if (leader && !isNaN(leader.pos.x) && !isNaN(leader.pos.y)) {
         const targetCam = { 
            x: leader.pos.x - CANVAS_WIDTH / 2, 
            y: leader.pos.y - CANVAS_HEIGHT / 2 
         };
         camera.current.x += (targetCam.x - camera.current.x) * 0.1;
         camera.current.y += (targetCam.y - camera.current.y) * 0.1;
      }
      if (isNaN(camera.current.x)) camera.current = { x: 0, y: 0 };

      // BG
      ctx.fillStyle = COLORS.background;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      // --- PROCEDURAL FLOOR & ATMOSPHERE ---
      const startCol = Math.floor(camera.current.x / GRID_SIZE);
      const startRow = Math.floor(camera.current.y / GRID_SIZE);
      const numCols = Math.ceil(CANVAS_WIDTH / GRID_SIZE) + 1;
      const numRows = Math.ceil(CANVAS_HEIGHT / GRID_SIZE) + 1;

      ctx.save();
      ctx.translate(-camera.current.x, -camera.current.y);
      
      // Draw Atmospheric Nebulae (Parallax Fake)
      // We generate a few large glowing spots based on coordinates
      const nebulaScale = 2000;
      const camNebulaX = Math.floor(camera.current.x / nebulaScale);
      const camNebulaY = Math.floor(camera.current.y / nebulaScale);
      
      for(let nx = camNebulaX - 1; nx <= camNebulaX + 1; nx++) {
          for(let ny = camNebulaY - 1; ny <= camNebulaY + 1; ny++) {
              // Deterministic Random for Nebula
              const pseudoRand = Math.sin(nx * 12.9898 + ny * 78.233) * 43758.5453;
              const val = pseudoRand - Math.floor(pseudoRand);
              
              if (val > 0.4) {
                 const nebulaX = nx * nebulaScale + (val * nebulaScale);
                 const nebulaY = ny * nebulaScale + ((val*10)%1 * nebulaScale);
                 const color = val > 0.7 ? 'rgba(168, 85, 247, 0.08)' : 'rgba(59, 130, 246, 0.08)'; // Purple or Blue
                 const radius = 600 + (val * 400);

                 const grad = ctx.createRadialGradient(nebulaX, nebulaY, 0, nebulaX, nebulaY, radius);
                 grad.addColorStop(0, color);
                 grad.addColorStop(1, 'transparent');
                 ctx.fillStyle = grad;
                 ctx.fillRect(nebulaX - radius, nebulaY - radius, radius*2, radius*2);
              }
          }
      }

      // Draw Grid Tiles
      ctx.lineWidth = 1;
      
      for (let c = startCol; c < startCol + numCols; c++) {
        for (let r = startRow; r < startRow + numRows; r++) {
            const cellX = c * GRID_SIZE;
            const cellY = r * GRID_SIZE;
            
            // Deterministic random for this cell
            const pseudoRand = Math.sin(c * 12.9898 + r * 78.233 + WORLD_SEED) * 43758.5453;
            const val = pseudoRand - Math.floor(pseudoRand);

            // Draw Base Grid Line (Subtle)
            ctx.strokeStyle = '#1e293b'; // Very dark blue
            ctx.strokeRect(cellX, cellY, GRID_SIZE, GRID_SIZE);

            // Varied Tile Rendering
            if (val > 0.92) {
                // Filled Tech Tile
                ctx.fillStyle = 'rgba(30, 41, 59, 0.5)';
                ctx.fillRect(cellX + 2, cellY + 2, GRID_SIZE - 4, GRID_SIZE - 4);
                // Detail
                ctx.fillStyle = 'rgba(56, 189, 248, 0.1)';
                ctx.fillRect(cellX + 10, cellY + 10, 20, 5);
                ctx.fillRect(cellX + 10, cellY + 20, 10, 5);
            } else if (val > 0.85 && val <= 0.92) {
                // Cross Marker
                ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
                ctx.beginPath();
                ctx.moveTo(cellX + 20, cellY + 20); ctx.lineTo(cellX + GRID_SIZE - 20, cellY + GRID_SIZE - 20);
                ctx.moveTo(cellX + GRID_SIZE - 20, cellY + 20); ctx.lineTo(cellX + 20, cellY + GRID_SIZE - 20);
                ctx.stroke();
            } else if (val < 0.05) {
                // Hazard Hatch
                ctx.strokeStyle = 'rgba(239, 68, 68, 0.1)';
                ctx.beginPath();
                ctx.moveTo(cellX, cellY + GRID_SIZE); ctx.lineTo(cellX + GRID_SIZE, cellY);
                ctx.stroke();
            }
        }
      }
      ctx.restore();

      // --- WORLD OBJECTS ---
      ctx.save();
      ctx.translate(-camera.current.x, -camera.current.y);

      // Particles
      ctx.globalCompositeOperation = 'lighter';
      particles.current.forEach(p => {
         ctx.globalAlpha = p.life;
         ctx.fillStyle = p.color;
         ctx.beginPath();
         ctx.arc(p.pos.x, p.pos.y, p.size, 0, Math.PI * 2);
         ctx.fill();
      });
      ctx.globalAlpha = 1.0;

      // Projectiles
      projectiles.current.forEach(p => {
         if (p.type === 'beam_visual') {
             // Already rendered via particles, but maybe add a core line
             const target = units.current.find(u => u.id === p.targetId);
             if (target) {
                 ctx.beginPath();
                 ctx.strokeStyle = p.color;
                 ctx.lineWidth = 3 + Math.random() * 2;
                 ctx.moveTo(p.pos.x, p.pos.y);
                 ctx.lineTo(target.pos.x, target.pos.y);
                 ctx.stroke();
                 ctx.lineWidth = 1;
             }
         } else {
             drawShape(ctx, p.pos.x, p.pos.y, 4, p.type === 'orb' ? 'circle' : 'diamond', p.color, true);
         }
      });

      // Units
      ctx.globalCompositeOperation = 'source-over';
      units.current.forEach(u => {
         if (u.trail.length > 1) {
            ctx.beginPath();
            ctx.strokeStyle = ROLES[u.roleId].color;
            ctx.globalAlpha = 0.3;
            u.trail.forEach((t, i) => {
              if (i === 0) ctx.moveTo(t.x, t.y);
              else ctx.lineTo(t.x, t.y);
            });
            ctx.stroke();
            ctx.globalAlpha = 1.0;
         }

         const hoverY = Math.sin(Date.now() / 200) * 3;
         const role = ROLES[u.roleId];
         drawShape(ctx, u.pos.x, u.pos.y + hoverY, u.isLeader ? 12 : 8, role.shape, role.color, true);
         
         if (u.isLeader) {
            ctx.strokeStyle = '#fff';
            ctx.beginPath();
            ctx.arc(u.pos.x, u.pos.y + hoverY, 18, Date.now()/1000, Date.now()/1000 + Math.PI);
            ctx.stroke();
         }
         
         drawHealthBar(ctx, u, u.pos.x, u.pos.y - 15);
      });

      ctx.restore();
      frameId = requestAnimationFrame(loop);
    };

    frameId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, []);

  const getSquad = () => {
    return units.current.filter(u => !u.isEnemy);
  }

  const selectUnit = (id: number) => {
    gameState.current.selectedUnitId = id;
    forceUpdateUI();
  }

  return { uiState, squad: squadData, selectUnit };
};