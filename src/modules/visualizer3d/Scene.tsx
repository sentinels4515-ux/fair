import React, { useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Nodes } from './Nodes';
import { VisualizerData } from './VisualizerPage';

interface SceneProps {
  data: VisualizerData;
  isFixed: boolean;
  isSimulating: boolean;
  onStageChange: (stage: string) => void;
}

export function Scene({ data, isFixed, isSimulating, onStageChange }: SceneProps) {
  const groupRef = useRef<THREE.Group>(null);
  const [selectedNode, setSelectedNode] = useState<string | null>(null);

  // Slowly rotate the entire pipeline for cinematic feel
  useFrame((state) => {
    if (groupRef.current) {
       groupRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.1) * 0.1;
    }
  });

  return (
    <group ref={groupRef}>
      {/* Grid Floor */}
      <gridHelper args={[30, 30, '#101423', '#0a0d18']} position={[0, -2, 0]} />

      <Nodes 
         data={data}
         isFixed={isFixed}
         isSimulating={isSimulating}
         selectedNode={selectedNode}
         setSelectedNode={setSelectedNode}
         onStageChange={onStageChange}
      />

    </group>
  );
}
