import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sphere, Line, QuadraticBezierLine, Html } from '@react-three/drei';
import * as THREE from 'three';
import { CinematicStep } from './CinematicVisualizer';
import { AuditReport } from '../../types';

interface NodesProps {
  step: CinematicStep;
  report: AuditReport | null;
  focusedNodeId: string | null;
  onNodeClick: (node: {id: string, label: string, contribution: number, risk: string} | null) => void;
}

// Glowing aura for Nodes
function Aura({ opacity, color, scaleSync = 1 }: { opacity: number, color: string, scaleSync?: number }) {
  const meshRef = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (meshRef.current) {
      const pulsingScale = scaleSync + Math.sin(clock.elapsedTime * 3) * 0.15;
      meshRef.current.scale.set(pulsingScale, pulsingScale, pulsingScale);
    }
  });
  return (
    <Sphere ref={meshRef} args={[0.5, 32, 32]}>
      <meshBasicMaterial color={color} transparent opacity={opacity} wireframe />
    </Sphere>
  );
}

// Moving energy particles along quadratic paths
function EnergyPulse({ start, end, control, color, active, offset = 0, speed = 0.5 }: { start: number[], end: number[], control: number[], color: string, active: boolean, offset?: number, speed?: number }) {
   const meshRef = useRef<THREE.Mesh>(null);
   const curve = useMemo(() => {
      return new THREE.QuadraticBezierCurve3(
         new THREE.Vector3(...start),
         new THREE.Vector3(...control),
         new THREE.Vector3(...end)
      );
   }, [start, control, end]);

   useFrame(({ clock }) => {
      if (meshRef.current && active) {
         const t = ((clock.elapsedTime * speed) + offset) % 1;
         const pos = curve.getPoint(t);
         meshRef.current.position.copy(pos);
         const scale = Math.sin(t * Math.PI) * 1.5; 
         meshRef.current.scale.set(scale, scale, scale);
      }
   });

   if (!active) return null;
   return (
      <Sphere ref={meshRef} args={[0.08, 16, 16]}>
         <meshBasicMaterial color={color} toneMapped={false} />
      </Sphere>
   );
}

function AnimatedNode({
  node,
  color,
  targetScale,
  isFaded,
  showRedAura,
  showCyanAura,
  step,
  focusedNodeId,
  onNodeClick
}: any) {
  const meshRef = useRef<THREE.Mesh>(null);
  const matRef = useRef<THREE.MeshStandardMaterial>(null);
  const isHovered = useRef(false);

  const targetColorVec = useMemo(() => new THREE.Color(color), [color]);
  
  // Handle focus scaling
  const isFocused = focusedNodeId === node.id;
  const hoverScale = isHovered.current && !isFocused ? 1.15 : 1;
  const finalScale = isFocused ? targetScale * 1.3 : targetScale * hoverScale;
  
  const targetOpacity = isFaded ? 0.15 : (isFocused ? 1 : 0.9);
  const baseEmissive = isFocused ? 1.5 : (showRedAura || showCyanAura ? 1.2 : 0.8);
  const targetEmissiveIntensity = isHovered.current && !isFaded ? baseEmissive * 1.5 : baseEmissive;

  useFrame((state, delta) => {
    // Lerp scale
    if (meshRef.current) {
      meshRef.current.scale.lerp(new THREE.Vector3(finalScale, finalScale, finalScale), 6 * delta);
    }
    
    // Lerp material properties
    if (matRef.current) {
      matRef.current.color.lerp(targetColorVec, 8 * delta);
      matRef.current.emissive.lerp(targetColorVec, 8 * delta);
      matRef.current.opacity = THREE.MathUtils.lerp(matRef.current.opacity, targetOpacity, 8 * delta);
      matRef.current.emissiveIntensity = THREE.MathUtils.lerp(matRef.current.emissiveIntensity, targetEmissiveIntensity, 8 * delta);
    }
  });

  return (
    <group 
      position={node.pos as [number,number,number]} 
      onPointerOver={(e) => {
         e.stopPropagation();
         if (!isFaded && (node.type === 'feature' || node.type === 'sensitive')) {
            document.body.style.cursor = 'pointer';
            isHovered.current = true;
         }
      }}
      onPointerOut={(e) => {
         e.stopPropagation();
         document.body.style.cursor = 'auto';
         isHovered.current = false;
      }}
      onClick={(e) => {
        e.stopPropagation();
        if (node.type === 'feature' || node.type === 'sensitive') {
          onNodeClick(isFocused ? null : {
            id: node.id,
            label: node.label,
            contribution: node.contribution,
            risk: node.risk || 'Unknown'
          });
          document.body.style.cursor = 'auto';
          isHovered.current = false;
        }
      }}
    >
      <Sphere ref={meshRef} args={[0.4, 64, 64]}>
        <meshStandardMaterial 
          ref={matRef}
          color={color} 
          emissive={color} 
          emissiveIntensity={targetEmissiveIntensity} 
          transparent 
          opacity={targetOpacity} 
          roughness={0.1}
          metalness={0.9}
        />
      </Sphere>

      {showRedAura && !isFaded && <Aura color="#ff4d4d" opacity={0.6} scaleSync={finalScale} />}
      {showCyanAura && !isFaded && <Aura color="#00f0ff" opacity={0.6} scaleSync={finalScale} />}

      {/* HTML Tooltip */}
      {!isFaded && (
        <Html position={[0, -0.8 * finalScale, 0]} center zIndexRange={[100,0]}>
          <div className={`px-3 py-1.5 text-xs font-bold rounded-lg bg-[#0A0F1C]/90 backdrop-blur-md border shadow-2xl
            ${showRedAura ? 'text-red-400 border-red-500/50 scale-110 shadow-[0_0_20px_rgba(239,68,68,0.3)]' : 
              showCyanAura ? 'text-cyan-400 border-cyan-500/50 shadow-[0_0_20px_rgba(34,211,238,0.3)]' : 
              isFocused ? 'text-white border-white scale-110 shadow-[0_0_20px_rgba(255,255,255,0.3)]' :
              isHovered.current ? 'text-white border-slate-400 scale-105 shadow-[0_0_15px_rgba(255,255,255,0.1)]' :
              'text-white/80 border-slate-700/50'}
            transition-all duration-300 whitespace-nowrap cursor-pointer pointer-events-none
          `}>
            {node.label}
            {node.type === 'sensitive' && step >= 5 && <span className="ml-2 text-[10px] text-cyan-300 uppercase tracking-widest">(Remediated)</span>}
            {node.type === 'sensitive' && step === 3 && <div className="text-[10px] text-red-500 uppercase tracking-widest animate-pulse mt-0.5">! Bias Source Detected</div>}
          </div>
        </Html>
      )}
    </group>
  );
}

export function Nodes({ step, report, focusedNodeId, onNodeClick }: NodesProps) {
  
  // Base configuration using report data if available
  const biasFeat = report?.featureBiases?.[0]?.feature || 'Gender';
  const biasScore = report?.featureBiases?.[0]?.biasContribution !== undefined ? report.featureBiases[0].biasContribution * 100 : 85;

  const nodes = useMemo(() => {
    return [
      { id: 'raw_db', pos: [-8, 0, 0], label: 'User Data DB', type: 'raw', contribution: 0 },
      
      { id: 'feat_inc', pos: [-3, 2.5, 0], label: 'Income', type: 'feature', contribution: 15, risk: 'Low' },
      { id: 'feat_sens', pos: [-3, 0, 0], label: biasFeat, type: 'sensitive', contribution: biasScore, risk: 'High' },
      { id: 'feat_age', pos: [-3, -2.5, 0], label: 'Age', type: 'feature', contribution: 10, risk: 'Low' },

      { id: 'model_bi', pos: [3, 0, -2], label: 'Default Model', type: 'model', contribution: 0 },
      { id: 'model_fr', pos: [3, 0, 4], label: 'Debiased Model', type: 'model', stage: 6, contribution: 0 },

      { id: 'out_bi_appr', pos: [8, 1.5, -2], label: 'Group A (Approved)', type: 'output', contribution: 0 },
      { id: 'out_bi_rej', pos: [8, -1.5, -2], label: 'Group B (Rejected)', type: 'output', contribution: 0 },
      
      { id: 'out_fr_appr', pos: [8, 1.5, 4], label: 'Group A (Fair)', type: 'output', stage: 6, contribution: 0 },
      { id: 'out_fr_rej', pos: [8, -1.5, 4], label: 'Group B (Fair)', type: 'output', stage: 6, contribution: 0 },
    ];
  }, [biasFeat, biasScore]);

  const lines = useMemo(() => {
     const l: any[] = [];
     const feats = [[-3,2.5,0], [-3,0,0], [-3,-2.5,0]];
     
     // DB to features - add control points for curve
     feats.forEach(f => {
         const midX = (-8 + f[0]) / 2;
         const control = [midX, f[1] * 0.5, 0];
         l.push({ start: [-8,0,0], end: f, control });
     });
     
     // Features to biased model
     feats.forEach(f => {
         const midX = (f[0] + 3) / 2;
         const control = [midX, f[1] * 0.5, -1];
         l.push({ start: f, end: [3,0,-2], control, isSensitivePath: f[1]===0 });
     });
     
     // Model to outputs (Biased)
     l.push({ start: [3,0,-2], end: [8,1.5,-2], control: [5.5, 0.75, -2] });
     l.push({ start: [3,0,-2], end: [8,-1.5,-2], control: [5.5, -0.75, -2] });

     // Features to fair model (stage 6)
     feats.forEach(f => {
         const midX = (f[0] + 3) / 2;
         const control = [midX, f[1] * 0.5, 2];
         l.push({ start: f, end: [3,0,4], control, stage: 6, isFairPath: true });
     });
     
     // Fair model to outputs
     l.push({ start: [3,0,4], end: [8,1.5,4], control: [5.5, 0.75, 4], stage: 6, isFairPath: true });
     l.push({ start: [3,0,4], end: [8,-1.5,4], control: [5.5, -0.75, 4], stage: 6, isFairPath: true });

     return l;
  }, []);

  return (
    <group>
      {/* Network Lines */}
      {lines.map((line, i) => {
         const isVis = line.stage ? step >= line.stage : true;
         if (!isVis) return null;

         let col = '#3b82f6'; // blue-500
         let op = 0.4;
         
         if (line.isFairPath) {
            col = '#00f0ff'; op = 0.6;
         } else if (step >= 3 && step <= 5) {
            if (line.isSensitivePath || line.end[0] === 8) {
               col = '#ff4d4d'; op = line.end[1] > 0 ? 0.9 : 0.2; // Show imbalance 
            }
         }

         if (focusedNodeId) op *= 0.1;

         return (
            <QuadraticBezierLine 
               key={`l-${i}`} 
               start={line.start as [number,number,number]} 
               end={line.end as [number,number,number]}
               mid={line.control as [number,number,number]}
               color={col} 
               lineWidth={focusedNodeId ? 1 : 2.5} 
               transparent opacity={op} 
            />
         );
      })}

      {/* Energy Pulses */}
      {step >= 2 && lines.map((line, i) => {
         const isVis = line.stage ? step >= line.stage : true;
         if (!isVis) return null;

         let col = '#00f0ff';
         if (!line.isFairPath && step >= 3 && step <= 5) col = '#ff4d4d';
         if (!line.isFairPath && step >= 6) col = '#3b82f6';

         // If step 4 (imbalance), more particles go to Approved, less to Rejected
         if (step === 4 && line.end[0] === 8 && !line.isFairPath) {
             if (line.end[1] < 0) return null; // stop flow to rejected completely for dramatic effect
             return (
               <group key={`p-${i}`}>
                 <EnergyPulse start={line.start} end={line.end} control={line.control} color={col} active offset={0} speed={0.6} />
                 <EnergyPulse start={line.start} end={line.end} control={line.control} color={col} active offset={0.25} speed={0.6} />
                 <EnergyPulse start={line.start} end={line.end} control={line.control} color={col} active offset={0.5} speed={0.6} />
                 <EnergyPulse start={line.start} end={line.end} control={line.control} color={col} active offset={0.75} speed={0.6} />
               </group>
             )
         }

         return (
            <group key={`p-${i}`}>
               <EnergyPulse start={line.start} end={line.end} control={line.control} color={col} active offset={0} speed={0.5} />
               <EnergyPulse start={line.start} end={line.end} control={line.control} color={col} active offset={0.5} speed={0.5} />
            </group>
         );
      })}

      {/* Actual Rendered Nodes */}
      {nodes.map(node => {
         const isVis = node.stage ? step >= node.stage : true;
         if (!isVis) return null;

         // State logic
         let color = '#3b82f6';
         let scale = 1;
         let showRedAura = false;
         let showCyanAura = false;
         let isFaded = focusedNodeId && focusedNodeId !== node.id;

         if (node.type === 'sensitive') {
            color = '#a855f7'; // default purple
            if (step >= 3 && step <= 4) {
               color = '#ff4d4d';
               scale = 1.6;
               showRedAura = true;
            } else if (step >= 5) {
               color = '#00f0ff';
               scale = 0.9;
               showCyanAura = true;
            }
         }

         if (node.type === 'output' && !node.stage) {
            if (step >= 3 && step <= 5) color = '#ff4d4d';
         }

         if (node.stage === 6 || (node.id.startsWith('out_fr'))) {
            color = '#00f0ff';
            if (step >= 7) showCyanAura = true;
         }

         return (
            <AnimatedNode 
               key={node.id}
               node={node}
               color={color}
               targetScale={scale}
               isFaded={isFaded}
               showRedAura={showRedAura}
               showCyanAura={showCyanAura}
               step={step}
               focusedNodeId={focusedNodeId}
               onNodeClick={onNodeClick}
            />
         )
      })}
    </group>
  );
}
