import React from 'react';
import { StoryStep } from './GuidedVisualizer';
import { Play, Pause, RefreshCw, AlertTriangle, Lightbulb } from 'lucide-react';

interface ControlsProps {
  step: StoryStep;
  isPlaying: boolean;
  setIsPlaying: (p: boolean) => void;
  isGuidedMode: boolean;
  setIsGuidedMode: (m: boolean) => void;
  onApplyFix: () => void;
  onReplay: () => void;
}

export function Controls({ step, isPlaying, setIsPlaying, isGuidedMode, setIsGuidedMode, onApplyFix, onReplay }: ControlsProps) {
  return (
    <div className="absolute bottom-0 left-0 w-full z-10 p-4 sm:p-6 bg-[#04060C]/80 backdrop-blur-md border-t border-white/10">
       <div className="flex justify-between items-center max-w-6xl mx-auto">
          
          {/* Left Controls */}
          <div className="flex items-center gap-4">
             <button 
                onClick={() => setIsPlaying(!isPlaying)}
                className="w-12 h-12 flex items-center justify-center rounded-full bg-slate-800 hover:bg-slate-700 text-white border border-slate-600 transition-colors"
                disabled={step === 3 || step === 6} // Use specific actions on these steps
             >
                {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-1" />}
             </button>
             
             <button 
                onClick={onReplay}
                className="flex items-center gap-2 text-slate-400 hover:text-white px-3 py-2 rounded transition-colors"
             >
                <RefreshCw className="w-4 h-4" /> Restart
             </button>
          </div>

          {/* Center Action (Dynamic entirely based on step) */}
          <div className="flex-1 flex justify-center px-4">
             {step === 3 && (
                <button 
                   onClick={onApplyFix}
                   className="flex items-center gap-2 bg-gradient-to-r from-red-500/20 to-cyan-500/20 hover:from-red-500/30 hover:to-cyan-500/30 border border-cyan-500/50 text-cyan-300 px-6 py-3 rounded-full font-bold shadow-[0_0_20px_rgba(0,240,255,0.2)] animate-pulse hover:animate-none transition-all"
                >
                   <AlertTriangle className="w-5 h-5 text-red-400" />
                   Apply Fairness Fix
                </button>
             )}
             
             {step === 6 && (
                <div className="flex items-center gap-2 text-emerald-400 font-bold bg-emerald-500/10 px-6 py-3 rounded-full border border-emerald-500/30">
                   Workflow Complete
                </div>
             )}
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-3 border-l border-white/10 pl-6">
             <span className="text-sm text-slate-400 hidden sm:inline-block flex items-center gap-2">
                <Lightbulb className="w-4 h-4 inline" /> Guided Mode
             </span>
             <button 
                onClick={() => setIsGuidedMode(!isGuidedMode)}
                className={`w-12 h-6 rounded-full relative transition-colors ${isGuidedMode ? 'bg-cyan-500' : 'bg-slate-700'}`}
             >
                <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${isGuidedMode ? 'left-7' : 'left-1'}`} />
             </button>
          </div>

       </div>
    </div>
  );
}
