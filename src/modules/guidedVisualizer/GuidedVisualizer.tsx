import React, { useState, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Environment, Html } from '@react-three/drei';
import { Scene } from './Scene';
import { GuideOverlay } from './GuideOverlay';
import { Controls } from './Controls';
import { Suspense } from 'react';

export type StoryStep = 1 | 2 | 3 | 4 | 5 | 6;

export function GuidedVisualizer() {
  const [step, setStep] = useState<StoryStep>(1);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isGuidedMode, setIsGuidedMode] = useState(true);

  // Auto-advance logic
  useEffect(() => {
    if (!isPlaying || !isGuidedMode) return;

    let timer: NodeJS.Timeout;
    
    // Step timings
    const stepDurations: Record<number, number> = {
      1: 4000, // Intro -> Data Flow
      2: 5000, // Data Flow -> Bias Detection
      3: 5000, // Bias Detection -> Wait for user to 'Apply Fix' (we will pause auto-advance here)
      // Step 4 is triggered by button click
      4: 4000, // Apply Fix -> Comparison
      5: 6000, // Comparison -> Final Result
      6: 5000  // Final -> stay or reset
    };

    // Pause on Step 3 (Waiting for Fix)
    if (step === 3) {
       setIsPlaying(false);
       return;
    }

    if (step < 6) {
      timer = setTimeout(() => {
        setStep((prev) => (prev + 1) as StoryStep);
      }, stepDurations[step] || 4000);
    } else if (step === 6) {
       // Stop after finishing
       setIsPlaying(false);
    }

    return () => clearTimeout(timer);
  }, [step, isPlaying, isGuidedMode]);

  const handleApplyFix = () => {
     if (step === 3) {
        setStep(4);
        setIsPlaying(true);
     }
  };

  const handleReplay = () => {
     setStep(1);
     setIsPlaying(true);
  };

  return (
    <div className="relative w-full h-[700px] flex flex-col bg-[#050811] rounded-xl border border-cyan-500/20 overflow-hidden shadow-2xl">
      <GuideOverlay step={step} isGuidedMode={isGuidedMode} />
      
      <div className="flex-1 w-full bg-gradient-to-b from-[#0B0F1A] to-[#04060C] relative">
         <Canvas camera={{ position: [0, 5, 14], fov: 45 }}>
           <color attach="background" args={['#050811']} />
           <ambientLight intensity={0.4} />
           <directionalLight position={[10, 10, 5]} intensity={1.5} />
           <directionalLight position={[-10, 10, -5]} intensity={0.5} />
           
           <Suspense fallback={<Html center><div className="text-cyan-400 font-mono animate-pulse">Initializing Visualization...</div></Html>}>
              <Scene step={step} />
              <Environment preset="city" />
           </Suspense>

           <OrbitControls 
             enablePan={false}
             enableZoom={true}
             minDistance={5}
             maxDistance={25}
             maxPolarAngle={Math.PI / 2}
             autoRotate={isPlaying && step < 3}
             autoRotateSpeed={0.5}
           />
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
      />
    </div>
  );
}
