import React, { useRef, useState, useCallback } from 'react';
import { useGameEngine } from './game/GameEngine';
import { TacticalOverlay } from './components/TacticalOverlay';
import { getTacticalAnalysis } from './services/geminiService';

const App: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [logs, setLogs] = useState<string[]>(["System Initialized...", "Squad Online."]);
  const [intel, setIntel] = useState<string | null>(null);

  const addLog = useCallback((msg: string) => {
    setLogs(prev => [...prev.slice(-19), msg]);
  }, []);

  // Deconstruct squad and selectUnit from hook
  const { uiState, squad, selectUnit } = useGameEngine(canvasRef, addLog);

  const handleGetIntel = async () => {
    setIntel("Analyzing battlefield data...");
    const result = await getTacticalAnalysis(uiState.wave, uiState.money, squad.length);
    setIntel(result);
  };

  return (
    <div className="relative w-full h-screen bg-slate-950 overflow-hidden cursor-crosshair">
      <div className="scanlines"></div>
      <div className="absolute inset-0 pointer-events-none opacity-10 crt-flicker bg-gradient-to-b from-transparent to-black"></div>
      
      <canvas 
        ref={canvasRef} 
        className="block w-full h-full"
      />

      <TacticalOverlay 
        gameState={uiState} 
        logs={logs}
        intel={intel}
        onGetIntel={handleGetIntel}
        squad={squad}
        onSelectUnit={selectUnit}
      />
    </div>
  );
};

export default App;