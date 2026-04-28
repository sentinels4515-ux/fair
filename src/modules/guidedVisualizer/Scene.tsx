import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { FlowNodes } from './FlowNodes';
import { StoryStep } from './GuidedVisualizer';

interface SceneProps {
  step: StoryStep;
}

export function Scene({ step }: SceneProps) {
  const groupRef = useRef<THREE.Group>(null);

  // Gentle floating animation for the entire scene
  useFrame((state) => {
    if (groupRef.current) {
       groupRef.current.position.y = Math.sin(state.clock.elapsedTime * 0.5) * 0.1;
    }
  });

  return (
    <group ref={groupRef}>
      {/* Grid Floor to anchor the scene */}
      <gridHelper args={[30, 30, '#101423', '#050811']} position={[0, -2, 0]} />

      <FlowNodes step={step} />
    </group>
  );
}
