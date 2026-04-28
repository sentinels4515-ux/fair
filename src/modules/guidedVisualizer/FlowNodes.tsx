import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sphere, Line, Html } from '@react-three/drei';
import * as THREE from 'three';
import { StoryStep } from './GuidedVisualizer';

interface FlowNodesProps {
  step: StoryStep;
}

// Helper to draw glowing auras
function GlowingAura({ opacity, color, scaleSync }: { opacity: number, color: string, scaleSync?: number }) {
  const meshRef = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (meshRef.current) {
      const baseScale = scaleSync || 1;
      const pulsingScale = baseScale + Math.sin(clock.elapsedTime * 4) * 0.15;
      meshRef.current.scale.set(pulsingScale, pulsingScale, pulsingScale);
    }
  });

  return (
    <Sphere ref={meshRef} args={[0.5, 16, 16]}>
      <meshBasicMaterial color={color} transparent opacity={opacity} wireframe />
    </Sphere>
  );
}

// Data point moving through the pipeline
function MovingParticle({ start, end, color, active, progressOffset = 0 }: { start: number[], end: number[], color: string, active: boolean, progressOffset?: number }) {
   const meshRef = useRef<THREE.Mesh>(null);
   useFrame(({ clock }) => {
      if (meshRef.current && active) {
         // Loop progress from 0 to 1
         const t = ((clock.elapsedTime * 0.5) + progressOffset) % 1;
         
         const x = THREE.MathUtils.lerp(start[0], end[0], t);
         const y = THREE.MathUtils.lerp(start[1], end[1], t);
         const z = THREE.MathUtils.lerp(start[2], end[2], t);
         meshRef.current.position.set(x, y, z);
      } else if (meshRef.current) {
         meshRef.current.position.set(start[0], start[1], start[2]);
      }
   });

   if (!active) return null;

   return (
      <Sphere ref={meshRef} args={[0.1, 8, 8]}>
         <meshBasicMaterial color={color} />
      </Sphere>
   );
}

export function FlowNodes({ step }: FlowNodesProps) {
  
  // Pipeline nodes coordinates
  const nodes = useMemo(() => {
    return [
      { id: 'raw1', pos: [-7, 0, 0], label: 'Raw Data', type: 'base' },
      
      { id: 'feat_income', pos: [-3, 1.5, 0], label: 'Income', type: 'feature' },
      { id: 'feat_gender', pos: [-3, 0, 0], label: 'Gender', type: 'sensitive' },
      { id: 'feat_age', pos: [-3, -1.5, 0], label: 'Age', type: 'feature' },

      { id: 'model_biased', pos: [2, 0, -1], label: 'Model', type: 'model' },
      { id: 'model_fair', pos: [2, 0, 2], label: 'Fair Model', type: 'model', stage: 5 },

      { id: 'out_biased', pos: [7, 0, -1], label: 'Decision', type: 'output' },
      { id: 'out_fair', pos: [7, 0, 2], label: 'Fair Output', type: 'output', stage: 5 },
    ];
  }, []);

  const lines = useMemo(() => {
      const l: { start: number[], end: number[], stage?: number, isFair?: boolean }[] = [];
      // Raw to Features
      l.push({ start: [-7, 0, 0], end: [-3, 1.5, 0] });
      l.push({ start: [-7, 0, 0], end: [-3, 0, 0] });
      l.push({ start: [-7, 0, 0], end: [-3, -1.5, 0] });

      // Features to Biased Model
      l.push({ start: [-3, 1.5, 0], end: [2, 0, -1] });
      l.push({ start: [-3, 0, 0], end: [2, 0, -1] });
      l.push({ start: [-3, -1.5, 0], end: [2, 0, -1] });

      // Biased Model to Output
      l.push({ start: [2, 0, -1], end: [7, 0, -1] });

      // Fair Model Split (appears at step 5)
      l.push({ start: [-3, 1.5, 0], end: [2, 0, 2], stage: 5, isFair: true });
      l.push({ start: [-3, 0, 0], end: [2, 0, 2], stage: 5, isFair: true });
      l.push({ start: [-3, -1.5, 0], end: [2, 0, 2], stage: 5, isFair: true });
      l.push({ start: [2, 0, 2], end: [7, 0, 2], stage: 5, isFair: true });

      return l;
  }, []);


  const getSensitiveColor = (currentStep: StoryStep) => {
     if (currentStep < 3) return '#a855f7'; // Purple initially
     if (currentStep === 3) return '#ff4d4d'; // Red on Bias Detection
     return '#00f0ff'; // Cyan after fix
  };

  const getSensitiveScale = (currentStep: StoryStep) => {
     if (currentStep === 3) return 1.5; // Swell and pulse
     if (currentStep >= 4) return 0.7; // Shrink due to fix intervention
     return 1.0;
  };

  return (
    <group>
      {/* Draw connection lines */}
      {lines.map((line, i) => {
         // Show/hide lines based on step
         const isVisible = line.stage ? step >= line.stage : true;
         if (!isVisible) return null;

         const color = line.isFair ? '#00f0ff' : (step >= 3 ? '#ff4d4d' : '#3b82f6');
         const opacity = step === 1 ? 0.2 : (line.isFair ? 0.6 : 0.4);

         return (
            <Line 
               key={`line-${i}`}
               points={[line.start as [number,number,number], line.end as [number,number,number]]} 
               color={color} 
               lineWidth={2}
               transparent
               opacity={opacity}
            />
         );
      })}

      {/* Draw Nodes */}
      {nodes.map((node) => {
        // Step visibility logic
        if (node.stage && step < node.stage) return null;
        if (node.type === 'output' && step < 5 && node.id === 'out_biased' && step < 2) return null;

        let color = '#3b82f6'; // default blue
        if (node.type === 'sensitive') color = getSensitiveColor(step);
        if (node.type === 'output' && node.id === 'out_biased' && step >= 3) color = '#ff4d4d'; // biased output goes red
        if (node.stage === 5 || node.id === 'out_fair') color = '#00f0ff'; // fair path is cyan
        if (node.id === 'out_fair' && step === 6) color = '#10B981'; // green on final
        
        let scale = 1;
        if (node.type === 'sensitive') scale = getSensitiveScale(step);

        const nodeOpacity = step === 1 ? 0.5 : 1;

        return (
           <group key={node.id} position={node.pos as [number,number,number]}>
             <Sphere args={[0.3 * scale, 32, 32]}>
                <meshStandardMaterial 
                   color={color} 
                   emissive={color}
                   emissiveIntensity={0.6}
                   transparent
                   opacity={nodeOpacity}
                />
             </Sphere>
             
             {/* Glow effect for sensitive nodes on detection step */}
             {node.type === 'sensitive' && step === 3 && (
                <GlowingAura opacity={0.6} color="#ff4d4d" scaleSync={scale} />
             )}

             {/* Glow for fair output on step 6 */}
             {node.id === 'out_fair' && step === 6 && (
                <GlowingAura opacity={0.8} color="#00f0ff" />
             )}

             {/* HTML Tooltip showing label */}
             <Html position={[0, -0.6 * scale, 0]} center style={{ pointerEvents: 'none' }}>
                <div className={`px-2 py-1 text-xs font-bold rounded bg-black/50 backdrop-blur-sm border 
                   ${node.type === 'sensitive' && step === 3 ? 'text-red-400 border-red-500/50 scale-110 shadow-[0_0_15px_rgba(255,77,77,0.5)] transition-all' : 
                     node.id === 'out_fair' && step === 6 ? 'text-cyan-400 border-cyan-500/50 shadow-[0_0_15px_rgba(0,240,255,0.5)] transition-all' :
                     'text-white/80 border-white/10'}
                `}>
                   {node.label}
                   {node.type === 'sensitive' && step >= 4 && <span className="text-cyan-400 ml-1 ml-1 text-[10px]">(Adjusted)</span>}
                </div>
             </Html>
           </group>
        );
      })}

      {/* Moving Particles indicating Data Flow */}
      {step >= 2 && step <= 5 && lines.map((line, i) => {
         const isVisible = line.stage ? step >= line.stage : true;
         if (!isVisible) return null;

         const color = line.isFair ? '#00f0ff' : (step >= 3 ? '#ff4d4d' : '#8b5cf6');

         return (
            <group key={`particles-${i}`}>
               <MovingParticle start={line.start} end={line.end} color={color} active={step >= 2} progressOffset={0} />
               <MovingParticle start={line.start} end={line.end} color={color} active={step >= 2} progressOffset={0.33} />
               <MovingParticle start={line.start} end={line.end} color={color} active={step >= 2} progressOffset={0.66} />
            </group>
         );
      })}

    </group>
  );
}
