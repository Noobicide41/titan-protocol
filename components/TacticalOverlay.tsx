import React from 'react';
import { GameState, UnitEntity, StatusEffectDef } from '../types';
import { Activity, Shield, Zap, Crosshair, ChevronUp, Star, Lock, Unlock } from 'lucide-react';
import { ROLES, SKILL_LIB, PASSIVE_LIB } from '../constants';

interface Props {
  gameState: GameState;
  logs: string[];
  intel: string | null;
  onGetIntel: () => void;
  squad: UnitEntity[]; // Passed from Engine
  onSelectUnit: (id: number) => void;
}

export const TacticalOverlay: React.FC<Props> = ({ gameState, logs, intel, onGetIntel, squad, onSelectUnit }) => {
  const selectedUnit = squad.find(u => u.id === gameState.selectedUnitId) || squad[0];

  const handleUnlock = (skillId: string, isPassive: boolean) => {
    if ((window as any).unlockSkill && selectedUnit) {
      (window as any).unlockSkill(selectedUnit.id, skillId, isPassive);
    }
  };

  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-6">
      {/* Top Bar */}
      <div className="flex justify-between items-start pointer-events-auto">
        <div className="bg-slate-900/90 border border-cyan-500/50 p-4 rounded backdrop-blur-md shadow-[0_0_15px_rgba(6,182,212,0.3)] min-w-[300px]">
          <h1 className="text-2xl font-bold tracking-widest text-cyan-400 font-mono">TITAN PROTOCOL</h1>
          <div className="flex gap-4 mt-2 text-sm text-cyan-200">
            <div className="flex items-center gap-2">
              <Activity size={16} /> <span>WAVE: {gameState.wave}</span>
            </div>
            <div className="flex items-center gap-2">
              <Shield size={16} /> <span>ALIVE: {squad.length}</span>
            </div>
            <div className="flex items-center gap-2">
              <Zap size={16} /> <span>RES: {gameState.money}</span>
            </div>
          </div>
        </div>

        {/* Activity Log */}
        <div className="w-80 h-32 overflow-hidden bg-slate-950/90 border-l-2 border-purple-500 p-2 font-mono text-xs shadow-lg">
          <div className="border-b border-slate-800 mb-1 pb-1 text-purple-400 font-bold flex justify-between">
            <span>COMBAT LOG</span>
            <span className="animate-pulse">● LIVE</span>
          </div>
          <div className="flex flex-col-reverse h-full overflow-hidden">
             {logs.slice(-5).reverse().map((log, i) => (
               <div key={i} className="mb-1 text-slate-300 opacity-90 border-b border-slate-900 pb-1">
                 <span className="text-slate-500">[{new Date().toLocaleTimeString([], {hour12: false, minute:'2-digit', second:'2-digit'})}]</span> {log}
               </div>
             ))}
          </div>
        </div>
      </div>

      {/* TACTICAL COMMAND CENTER (Visible when Paused) */}
      {gameState.isPaused && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/80 backdrop-blur-md pointer-events-auto z-40">
          <div className="w-[90%] h-[85%] bg-slate-900 border border-cyan-500 flex flex-col overflow-hidden shadow-2xl">
            {/* Header */}
            <div className="bg-slate-950 p-4 border-b border-slate-800 flex justify-between items-center">
              <h2 className="text-3xl font-bold text-white tracking-[0.2em] font-mono flex items-center gap-3">
                <Crosshair className="text-cyan-400" /> TACTICAL COMMAND
              </h2>
              <div className="text-slate-400 text-sm">PRESS SPACE TO RESUME</div>
            </div>

            <div className="flex flex-1 overflow-hidden">
              {/* Left: Squad List */}
              <div className="w-1/4 bg-slate-950/50 border-r border-slate-800 overflow-y-auto">
                <div className="p-4 text-cyan-500 font-bold text-sm tracking-wider">SQUAD ROSTER</div>
                {squad.map(u => (
                  <div 
                    key={u.id}
                    onClick={() => onSelectUnit(u.id)}
                    className={`p-4 border-b border-slate-800 cursor-pointer hover:bg-slate-800 transition-colors ${selectedUnit?.id === u.id ? 'bg-slate-800 border-l-4 border-l-cyan-500' : ''}`}
                  >
                    <div className="flex justify-between items-center mb-1">
                      <span className="font-bold text-white">{ROLES[u.roleId].name}</span>
                      <span className="text-xs text-yellow-400 font-mono">LVL {u.level}</span>
                    </div>
                    <div className="w-full bg-slate-700 h-1 rounded-full mb-1">
                      <div className="bg-green-500 h-1 rounded-full" style={{ width: `${(u.hp/u.maxHp)*100}%` }}></div>
                    </div>
                    <div className="w-full bg-slate-700 h-1 rounded-full">
                      <div className="bg-blue-500 h-1 rounded-full" style={{ width: `${(u.xp/u.maxXp)*100}%` }}></div>
                    </div>
                    {u.skillPoints > 0 && (
                      <div className="mt-2 text-xs text-yellow-400 animate-pulse flex items-center gap-1">
                        <ChevronUp size={12} /> UPGRADE AVAILABLE
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Center: Selected Unit Stats */}
              <div className="w-1/3 bg-slate-900 p-6 border-r border-slate-800 overflow-y-auto">
                {selectedUnit ? (
                  <>
                     <div className="flex items-center gap-4 mb-6">
                        <div className="w-16 h-16 rounded border-2 border-cyan-500 flex items-center justify-center bg-slate-950" style={{ color: ROLES[selectedUnit.roleId].color }}>
                           {/* Placeholder Icon based on Shape */}
                           <div className="w-8 h-8 bg-current opacity-80" style={{ borderRadius: ROLES[selectedUnit.roleId].shape === 'circle' ? '50%' : '2px' }}></div>
                        </div>
                        <div>
                           <h3 className="text-2xl text-white font-bold">{ROLES[selectedUnit.roleId].name}</h3>
                           <div className="text-cyan-400 text-sm">Class: {selectedUnit.roleId}</div>
                        </div>
                     </div>

                     <div className="space-y-4 mb-8">
                        <StatRow label="Hit Points" value={`${Math.floor(selectedUnit.hp)} / ${selectedUnit.maxHp}`} color="text-green-400" />
                        <StatRow label="Mana" value={`${Math.floor(selectedUnit.mana)} / ${selectedUnit.maxMana}`} color="text-blue-400" />
                        <StatRow label="Experience" value={`${Math.floor(selectedUnit.xp)} / ${selectedUnit.maxXp}`} color="text-yellow-400" />
                        <StatRow label="Skill Points" value={selectedUnit.skillPoints} color="text-white" highlight />
                     </div>

                     <div className="mb-6">
                        <h4 className="text-slate-400 text-xs font-bold mb-3 uppercase tracking-wider">Active Abilities</h4>
                        <div className="space-y-2">
                           {selectedUnit.unlockedSkills.map(sid => (
                              <AbilityCard key={sid} id={sid} lib={SKILL_LIB} />
                           ))}
                        </div>
                     </div>

                     <div>
                        <h4 className="text-slate-400 text-xs font-bold mb-3 uppercase tracking-wider">Passive Enhancements</h4>
                        <div className="space-y-2">
                           {selectedUnit.unlockedPassives.map(pid => (
                              <AbilityCard key={pid} id={pid} lib={PASSIVE_LIB} isPassive />
                           ))}
                           {selectedUnit.unlockedPassives.length === 0 && <div className="text-slate-600 text-xs italic">No passives installed.</div>}
                        </div>
                     </div>
                  </>
                ) : (
                  <div className="flex items-center justify-center h-full text-slate-500">Select a unit</div>
                )}
              </div>

              {/* Right: Upgrade Tree */}
              <div className="flex-1 bg-slate-950/30 p-6 overflow-y-auto">
                 <h3 className="text-lg text-white font-bold mb-4 flex items-center gap-2">
                    <Star className="text-yellow-400" size={20} /> UPGRADE PROTOCOLS
                 </h3>
                 {selectedUnit && selectedUnit.skillPoints > 0 ? (
                    <div className="space-y-6">
                       <p className="text-cyan-300 text-sm mb-4">
                          Select an upgrade module to install. <br/>
                          <span className="text-white font-bold">{selectedUnit.skillPoints} Points Available.</span>
                       </p>

                       {/* Unlockable Actives */}
                       <div>
                          <h4 className="text-slate-500 text-xs font-bold mb-2">NEW ABILITIES</h4>
                          <div className="grid grid-cols-1 gap-2">
                             {ROLES[selectedUnit.roleId].skillTree.actives
                                .filter(sid => !selectedUnit.unlockedSkills.includes(sid))
                                .map(sid => (
                                   <UpgradeCard 
                                      key={sid} 
                                      id={sid} 
                                      lib={SKILL_LIB} 
                                      onUnlock={() => handleUnlock(sid, false)} 
                                   />
                                ))
                             }
                             {ROLES[selectedUnit.roleId].skillTree.actives.filter(sid => !selectedUnit.unlockedSkills.includes(sid)).length === 0 && (
                                <div className="text-slate-600 text-sm">All Active modules installed.</div>
                             )}
                          </div>
                       </div>

                       {/* Unlockable Passives */}
                       <div>
                          <h4 className="text-slate-500 text-xs font-bold mb-2">PASSIVE MODULES</h4>
                          <div className="grid grid-cols-1 gap-2">
                             {ROLES[selectedUnit.roleId].skillTree.passives
                                .filter(pid => !selectedUnit.unlockedPassives.includes(pid))
                                .map(pid => (
                                   <UpgradeCard 
                                      key={pid} 
                                      id={pid} 
                                      lib={PASSIVE_LIB} 
                                      isPassive 
                                      onUnlock={() => handleUnlock(pid, true)} 
                                   />
                                ))
                             }
                              {ROLES[selectedUnit.roleId].skillTree.passives.filter(pid => !selectedUnit.unlockedPassives.includes(pid)).length === 0 && (
                                <div className="text-slate-600 text-sm">All Passive modules installed.</div>
                             )}
                          </div>
                       </div>
                    </div>
                 ) : (
                    <div className="flex flex-col items-center justify-center h-full opacity-50">
                       <Lock size={48} className="mb-4 text-slate-600" />
                       <p className="text-slate-500">Accumulate XP to unlock protocols.</p>
                    </div>
                 )}
              </div>
            </div>
          </div>
        </div>
      )}

      {gameState.isGameOver && (
        <div className="absolute inset-0 flex items-center justify-center bg-red-950/80 pointer-events-auto z-50">
          <div className="text-center">
            <h2 className="text-6xl font-bold text-red-500 mb-4 tracking-widest font-mono">CRITICAL FAILURE</h2>
            <p className="text-white text-xl mb-8">SIGNAL LOST</p>
            <button 
              onClick={() => window.location.reload()}
              className="px-8 py-3 bg-red-600 hover:bg-red-500 text-white font-bold rounded shadow-[0_0_20px_rgba(220,38,38,0.5)] transition-all"
            >
              REBOOT SYSTEM
            </button>
          </div>
        </div>
      )}

      {/* Bottom HUD */}
      <div className="flex justify-center pointer-events-auto">
        {!gameState.isPaused && !gameState.isGameOver && (
          <div className="flex gap-4 mb-4 items-end">
             <div className="text-slate-500 font-mono text-xs">SPACE: TACTICAL MENU</div>
          </div>
        )}
      </div>
    </div>
  );
};

// Helper Components for UI
const StatRow = ({ label, value, color, highlight }: any) => (
  <div className={`flex justify-between items-center text-sm p-2 rounded ${highlight ? 'bg-slate-800' : 'border-b border-slate-800'}`}>
    <span className="text-slate-400">{label}</span>
    <span className={`font-mono font-bold ${color}`}>{value}</span>
  </div>
);

const AbilityCard = ({ id, lib, isPassive }: any) => {
   const data = lib[id];
   if (!data) return null;
   return (
      <div className={`p-3 rounded border ${isPassive ? 'border-slate-700 bg-slate-900' : 'border-cyan-900 bg-cyan-950/30'}`}>
         <div className="flex justify-between mb-1">
            <span className={`font-bold text-sm ${isPassive ? 'text-slate-300' : 'text-cyan-300'}`}>{data.name}</span>
            {!isPassive && <span className="text-xs text-blue-400">{data.mana_cost} MP</span>}
         </div>
         <div className="text-xs text-slate-500">{data.description}</div>
      </div>
   )
}

const UpgradeCard = ({ id, lib, isPassive, onUnlock }: any) => {
   const data = lib[id];
   if (!data) return null;
   return (
      <button 
         onClick={onUnlock}
         className="w-full text-left p-3 rounded border border-slate-700 bg-slate-900 hover:bg-slate-800 hover:border-yellow-500 transition-all group flex justify-between items-center"
      >
         <div>
            <div className="font-bold text-sm text-yellow-100 group-hover:text-yellow-400 transition-colors">{data.name}</div>
            <div className="text-xs text-slate-500">{data.description}</div>
            {isPassive && <div className="text-[10px] text-slate-600 mt-1 uppercase tracking-wider">{data.type.replace('_', ' ')}</div>}
         </div>
         <Unlock size={16} className="text-slate-600 group-hover:text-yellow-400" />
      </button>
   )
}