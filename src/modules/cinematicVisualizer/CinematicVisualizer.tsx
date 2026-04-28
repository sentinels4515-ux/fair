import React, { useState, useEffect, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { Environment, Html } from '@react-three/drei';
import { Scene } from './Scene';
import { GuideOverlay } from './GuideOverlay';
import { Controls } from './Controls';
import { Suspense } from 'react';
import { AuditReport } from '../../types';
import { FocusSidebar } from './FocusSidebar';

export type CinematicStep = 1 | 2 | 3 | 4 | 5 | 6 | 7;

interface CinematicVisualizerProps {
  report: AuditReport | null;
}

export function CinematicVisualizer({ report }: CinematicVisualizerProps) {
  const [step, setStep] = useState<CinematicStep>(1);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isGuidedMode, setIsGuidedMode] = useState(true);
  const [focusedNode, setFocusedNode] = useState<{ id: string, label: string, contribution: number, risk: string } | null>(null);
  const lastScrollTime = useRef(0);

  const handleWheel = (e: React.WheelEvent) => {
    if (focusedNode) return; // Don't advance steps if looking at node info
    const now = Date.now();
    if (now - lastScrollTime.current < 800) return; // 800ms cooldown

    if (e.deltaY > 50) {
      if (step < 7) {
        setStep((prev) => (prev + 1) as CinematicStep);
        setIsPlaying(false);
        lastScrollTime.current = now;
      }
    } else if (e.deltaY < -50) {
      if (step > 1) {
        setStep((prev) => (prev - 1) as CinematicStep);
        setIsPlaying(false);
        lastScrollTime.current = now;
      }
    }
  };

  useEffect(() => {
    if (!isPlaying || !isGuidedMode) return;

    let timer: NodeJS.Timeout;
    
    const stepDurations: Record<number, number> = {
      1: 4000, // Intro
      2: 4500, // Data Flow
      3: 5000, // Bias Emerges
      4: 4000, // Impact Visualization (Pause here to click fix)
      5: 5000, // Apply Fix
      6: 5500, // Before vs After
      7: 5000  // Final
    };

    if (step === 4) {
       setIsPlaying(false);
       return;
    }

    if (step < 7) {
      timer = setTimeout(() => {
        setStep((prev) => (prev + 1) as CinematicStep);
      }, stepDurations[step] || 5000);
    } else if (step === 7) {
       setIsPlaying(false);
    }

    return () => clearTimeout(timer);
  }, [step, isPlaying, isGuidedMode]);

  const handleApplyFix = () => {
     if (step === 4) {
        setStep(5);
        setIsPlaying(true);
     }
  };

  const handleReplay = () => {
     setStep(1);
     setIsPlaying(true);
  };

  const handleSkip = () => {
     if (step < 7) {
        setStep((prev) => (prev + 1) as CinematicStep);
     }
  };

  return (
    <div 
      className="relative w-full h-[800px] flex flex-col bg-[#050811] rounded-2xl border border-cyan-500/20 overflow-hidden shadow-[0_0_50px_rgba(34,211,238,0.1)]"
      onWheel={handleWheel}
    >
      
      {/* Cinematic Vignette */}
      <div className="absolute inset-0 z-10 pointer-events-none bg-[radial-gradient(ellipse_at_center,_transparent_40%,_#0B0F1A_100%)] opacity-80" />

      {/* Guide Overlays */}
      <GuideOverlay step={step} isGuidedMode={isGuidedMode} />
      
      {/* Focus Mode Sidebar */}
      <FocusSidebar 
         node={focusedNode} 
         onClose={() => setFocusedNode(null)} 
         report={report} 
      />

      {/* Scroll Down Hint Overlay */}
      {!focusedNode && step < 7 && (
         <div className="absolute top-6 right-6 z-[60] flex items-center gap-2 px-4 py-2 bg-[#0A0F1C]/80 backdrop-blur-md rounded-full border border-white/10 shadow-lg pointer-events-none animate-pulse">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-cyan-400">
               <rect x="5" y="2" width="14" height="20" rx="7" ry="7"></rect>
               <line x1="12" y1="6" x2="12" y2="10"></line>
            </svg>
            <span className="text-xs font-bold text-white/70 uppercase tracking-widest">Scroll to Advance</span>
         </div>
      )}

      <div className="flex-1 w-full bg-[#0B0F1A] relative">
         <Canvas camera={{ position: [0, 4, 15], fov: 50 }}>
           <color attach="background" args={['#0B0F1A']} />
           <ambientLight intensity={0.4} />
           <directionalLight position={[10, 15, 10]} intensity={1.5} />
           <directionalLight position={[-10, 10, -10]} intensity={0.5} />
           
           <Suspense fallback={<Html center><div className="text-cyan-400 font-mono animate-pulse tracking-widest">INITIALIZING IRON MAN PROTOCOL...</div></Html>}>
              <Scene 
                 step={step} 
                 report={report} 
                 focusedNodeId={focusedNode?.id || null}
                 onNodeClick={setFocusedNode}
              />
           </Suspense>
         </Canvas>
      </div>

      <Controls 
        step={step}
        isPlaying={isPlaying} 
        setIsPlaying={setIsPlaying}
        isGuidedMode={isGuidedMode}
        setIsGuidedMode={setIsGuidedMode}
        onApplyFix={handleApplyFix}
        onReplay={handleReplay}
        onSkip={handleSkip}
      />
    </div>
  );
}
