import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sphere, Line } from '@react-three/drei';
import * as THREE from 'three';
import { Tooltips } from './Tooltips';
import { VisualizerData } from './VisualizerPage';

interface NodeData {
  id: string;
  position: [number, number, number];
  label: string;
  type: 'raw' | 'feature' | 'sensitive' | 'model' | 'output';
  contribution?: number;
  risk?: 'Low' | 'Medium' | 'High';
}

interface NodesProps {
  data: VisualizerData;
  isFixed: boolean;
  isSimulating: boolean;
  selectedNode: string | null;
  setSelectedNode: (id: string | null) => void;
  onStageChange: (stage: string) => void;
}

function GlowingAura({ opacity }: { opacity: number }) {
  const meshRef = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (meshRef.current) {
      const scale = 1 + Math.sin(clock.elapsedTime * 4) * 0.1;
      meshRef.current.scale.set(scale, scale, scale);
    }
  });

  return (
    <Sphere ref={meshRef} args={[0.6, 16, 16]}>
      <meshBasicMaterial color="#ff4d4d" transparent opacity={0.3 * opacity} wireframe />
    </Sphere>
  );
}

export function Nodes({ data, isFixed, isSimulating, selectedNode, setSelectedNode, onStageChange }: NodesProps) {
  
  // Define pipeline structure
  const nodes = useMemo<NodeData[]>(() => {
    const list: NodeData[] = [];
    
    // Stage 1: Raw Data
    list.push({ id: 'raw1', position: [-6, 1, -1], label: 'User Records', type: 'raw' });
    list.push({ id: 'raw2', position: [-6, -1, 1], label: 'Transactions', type: 'raw' });

    // Stage 2: Features
    list.push({ id: 'feat1', position: [-2, 1.5, 0], label: 'Income', type: 'feature', contribution: 15, risk: 'Low' });
    list.push({ id: 'feat_sens1', position: [-2, 0, 0], label: data.bias_features[0] || 'Gender', type: 'sensitive', contribution: 85, risk: 'High' });
    if(data.bias_features.length > 1) {
       list.push({ id: 'feat_sens2', position: [-2, -1.5, 0], label: data.bias_features[1], type: 'sensitive', contribution: 45, risk: 'Medium' });
    } else {
       list.push({ id: 'feat2', position: [-2, -1.5, 0], label: 'Age', type: 'feature', contribution: 10, risk: 'Low' });
    }

    // Stage 3: Model
    list.push({ id: 'model_base', position: [2, 0, 0], label: 'Default Model', type: 'model' });
    if (isSimulating) {
       list.push({ id: 'model_fair', position: [2, 0, 2], label: 'Debiased Model', type: 'model' });
    }

    // Stage 4: Output
    list.push({ id: 'out_biased', position: [6, 0, 0], label: 'Prediction', type: 'output' });
    if (isSimulating) {
       list.push({ id: 'out_fair', position: [6, 0, 2], label: 'Fair Prediction', type: 'output' });
    }

    return list;
  }, [data, isSimulating]);

  // Handle color transitions
  const getColor = (node: NodeData) => {
    if (selectedNode && selectedNode !== node.id) return '#222222'; // fade out

    if (node.type === 'sensitive') {
      return isFixed ? '#00f0ff' : '#ff4d4d'; // Red if biased, Cyan if fixed
    }
    if (node.id === 'model_fair' || node.id === 'out_fair') return '#00f0ff';
    if (node.id === 'out_biased' && isFixed && !isSimulating) return '#00f0ff';
    if (node.id === 'out_biased' && !isFixed) return '#ff4d4d';
    
    return '#a855f7'; // Default feature color purple-ish
  };

  const particlesRef = useRef<THREE.Points>(null);

  useFrame((state) => {
     // Animate nodes pulsing if biased
     // Basic idle animations 
  });

  // Create connection lines
  const lines: [number, number, number][][] = [];
  
  // Connect Raw -> Features
  nodes.filter(n => n.type === 'raw').forEach(r => {
     nodes.filter(n => n.type === 'feature' || n.type === 'sensitive').forEach(f => {
        lines.push([r.position, f.position]);
     });
  });

  // Connect Features -> Model
  nodes.filter(n => n.type === 'feature' || n.type === 'sensitive').forEach(f => {
     lines.push([f.position, [2, 0, 0]]); // to base model
     if(isSimulating) {
        lines.push([f.position, [2, 0, 2]]); // to fair model
     }
  });

  // Connect Model -> Output
  lines.push([[2, 0, 0], [6, 0, 0]]);
  if(isSimulating) {
     lines.push([[2, 0, 2], [6, 0, 2]]);
  }

  return (
    <group>
      {/* Draw connections */}
      {lines.map((pts, i) => (
        <Line 
          key={`line-${i}`}
          points={pts} 
          color="#334155" 
          lineWidth={2}
          transparent
          opacity={selectedNode ? 0.2 : 0.6}
        />
      ))}

      {/* Draw Nodes */}
      {nodes.map((node) => {
        const color = getColor(node);
        const isSelected = selectedNode === node.id;
        const opacity = selectedNode && !isSelected ? 0.2 : 1;

        return (
           <group key={node.id} position={node.position}>
             <Sphere args={[0.4, 32, 32]} 
                onClick={(e) => {
                   e.stopPropagation();
                   setSelectedNode(isSelected ? null : node.id);
                }}
                onPointerMissed={() => setSelectedNode(null)}
             >
                <meshStandardMaterial 
                   color={color} 
                   emissive={color}
                   emissiveIntensity={isSelected ? 1 : 0.4}
                   transparent
                   opacity={opacity}
                />
             </Sphere>
             
             {/* Glow effect for sensitive nodes */}
             {node.type === 'sensitive' && !isFixed && (
                <GlowingAura opacity={opacity} />
             )}

             {/* HTML Tooltip */}
             <Tooltips node={node} isFixed={isFixed} isSelected={isSelected} opacity={opacity} />
           </group>
        );
      })}
    </group>
  );
}
