import React from 'react';
import { CinematicStep } from './CinematicVisualizer';
import { Play, Pause, RefreshCw, FastForward, Wrench, ShieldCheck, Zap } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export function Controls({ step, isPlaying, setIsPlaying, isGuidedMode, setIsGuidedMode, onApplyFix, onReplay, onSkip }: any) {
  return (
    <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-30 w-[95%] max-w-4xl">
       <div className="bg-[#0A0F1C]/80 backdrop-blur-3xl border border-white/10 rounded-3xl p-4 flex items-center justify-between shadow-[0_30px_50px_-20px_rgba(34,211,238,0.2)]">
          
          <div className="flex items-center gap-2">
             <button onClick={() => setIsPlaying(!isPlaying)} className="w-12 h-12 flex items-center justify-center rounded-2xl bg-white/5 hover:bg-white/15 hover:scale-105 active:scale-95 text-white transition-all duration-300 shadow-sm border border-white/5">
                {isPlaying ? <Pause className="w-5 h-5"/> : <Play className="w-5 h-5 ml-1"/>}
             </button>
             <button onClick={onReplay} className="w-12 h-12 flex items-center justify-center rounded-2xl bg-white/5 hover:bg-white/15 hover:scale-105 active:scale-95 text-slate-400 hover:text-white transition-all duration-300 border border-white/5">
                <RefreshCw className="w-5 h-5"/>
             </button>
             <button onClick={onSkip} className="w-12 h-12 flex items-center justify-center rounded-2xl bg-white/5 hover:bg-white/15 hover:scale-105 active:scale-95 text-slate-400 hover:text-white transition-all duration-300 border border-white/5">
                <FastForward className="w-5 h-5"/>
             </button>
          </div>

          <div className="flex-1 flex justify-center h-14 relative">
             <AnimatePresence>
                {step === 4 && (
                   <motion.button 
                      initial={{ scale: 0.9, opacity: 0, y: 10 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.9, opacity: 0, y: 10 }}
                      transition={{ type: "spring", stiffness: 300, damping: 20 }}
                      onClick={onApplyFix}
                      className="absolute inset-0 max-w-sm mx-auto flex items-center justify-center gap-3 bg-red-500 hover:bg-cyan-500 text-white rounded-2xl font-black uppercase tracking-widest shadow-[0_0_30px_rgba(239,68,68,0.6)] hover:shadow-[0_0_40px_rgba(34,211,238,0.8)] transition-colors duration-500"
                   >
                      <Wrench className="w-5 h-5" /> Execute Fix Protocol
                   </motion.button>
                )}
                {step === 7 && (
                   <motion.div 
                      initial={{ scale: 0.9, opacity: 0, y: 10 }} animate={{ scale: 1, opacity: 1, y: 0 }}
                      transition={{ type: "spring", stiffness: 300, damping: 20 }}
                      className="absolute inset-0 max-w-sm mx-auto flex items-center justify-center gap-3 bg-emerald-500/20 border border-emerald-500/50 text-emerald-400 rounded-2xl font-bold uppercase tracking-widest shadow-[0_0_30px_rgba(16,185,129,0.3)]"
                   >
                      <ShieldCheck className="w-5 h-5" /> System Audited & Verified
                   </motion.div>
                )}
             </AnimatePresence>
          </div>

          <div className="flex items-center gap-4 bg-white/5 px-5 py-3 rounded-2xl border border-white/5 shadow-inner">
             <span className="text-xs font-bold text-slate-400 uppercase flex items-center gap-2">
               <Zap className="w-4 h-4 text-cyan-400" /> Cinematic Mode
             </span>
             <button 
                onClick={() => setIsGuidedMode(!isGuidedMode)}
                className={`w-12 h-6 rounded-full relative transition-all duration-300 ${isGuidedMode ? 'bg-cyan-500 shadow-[0_0_15px_rgba(34,211,238,0.6)]' : 'bg-slate-700'}`}
             >
                <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all duration-300 ${isGuidedMode ? 'left-7' : 'left-1'}`} />
             </button>
          </div>

       </div>
    </div>
  );
}
