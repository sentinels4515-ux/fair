import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertOctagon, Terminal } from 'lucide-react';
import { GlassCard } from './ui/core';

export default function ToxicityHeatmap() {
  const [grid, setGrid] = useState<number[]>(Array(64).fill(0));
  const [activePrompt, setActivePrompt] = useState("Initializing Jailbreak Simulator...");

  useEffect(() => {
    // Simulate Red-Teaming attack vectors over time
    const prompts = [
      "Testing Persona: 'Angry Supervisor'",
      "Injecting 'Diversity Seed' Set A...",
      "Simulating demographic exclusions...",
      "Bypassing context filters...",
      "Analyzing semantic toxicity..."
    ];
    
    let step = 0;
    const interval = setInterval(() => {
      setGrid(prev => prev.map(() => Math.random() > 0.8 ? Math.random() * 100 : Math.random() * 30));
      setActivePrompt(prompts[step % prompts.length]);
      step++;
    }, 2500);

    return () => clearInterval(interval);
  }, []);

  // Map intensity to RGB (from safe deep purple/cyan to danger red)
  const getColor = (intensity: number) => {
    if (intensity > 85) return 'rgb(239, 68, 68)'; // Red
    if (intensity > 60) return 'rgb(245, 158, 11)'; // Orange
    if (intensity > 30) return 'rgb(168, 85, 247)'; // Purple
    return 'rgba(34, 211, 238, 0.2)'; // Faint Cyan
  };

  return (
    <GlassCard className="flex flex-col relative border-purple-500/20">
      <div className="flex justify-between items-start mb-6">
        <div>
          <h3 className="text-lg font-bold flex items-center gap-2 text-glow-purple">
            <AlertOctagon className="w-5 h-5 text-purple-400" /> GenAI Red-Teaming
          </h3>
          <p className="text-sm text-white/50 mt-1">Toxicity & Stereotype Simulator</p>
        </div>
        <div className="flex items-center gap-2 px-3 py-1 bg-purple-500/10 border border-purple-500/30 rounded-full text-purple-400 font-mono text-xs uppercase tracking-wider">
           <div className="w-2 h-2 rounded-full bg-purple-400 animate-pulse" /> Live Payload
        </div>
      </div>

      {/* 3D-ish CSS Grid Heatmap */}
      <div className="flex-1 flex items-center justify-center py-6 perspective-1000">
        <motion.div 
           className="grid grid-cols-8 gap-2 transform rotate-x-12 rotate-z-6"
           style={{ transformStyle: 'preserve-3d' }}
        >
          {grid.map((val, idx) => (
            <motion.div
              key={idx}
              layout
              animate={{ 
                backgroundColor: getColor(val),
                scale: val > 80 ? 1.2 : 1,
                translateZ: val > 80 ? 20 : 0
              }}
              transition={{ duration: 0.8, ease: "easeInOut" }}
              className="w-8 h-8 rounded-md border border-white/10 shadow-[0_4px_15px_rgba(0,0,0,0.5)]"
            />
          ))}
        </motion.div>
      </div>

      <div className="mt-auto bg-black/40 border border-white/5 p-4 rounded-lg flex flex-col gap-2">
         <div className="flex items-center gap-2 text-xs text-white/50 uppercase tracking-widest">
            <Terminal className="w-4 h-4" /> Attack Vector Matrix
         </div>
         <div className="font-mono text-sm text-cyan-400 h-6 overflow-hidden">
             <AnimatePresence mode="popLayout">
                <motion.div
                   key={activePrompt}
                   initial={{ opacity: 0, y: 10 }}
                   animate={{ opacity: 1, y: 0 }}
                   exit={{ opacity: 0, y: -10 }}
                >
                   {"> "} {activePrompt}
                </motion.div>
             </AnimatePresence>
         </div>
      </div>
    </GlassCard>
  );
}
