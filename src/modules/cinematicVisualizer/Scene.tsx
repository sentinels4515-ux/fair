import React, { useRef, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { Nodes } from './Nodes';
import { CinematicStep } from './CinematicVisualizer';
import { Environment } from '@react-three/drei';
import { AuditReport } from '../../types';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';

interface SceneProps {
  step: CinematicStep;
  report: AuditReport | null;
  focusedNodeId: string | null;
  onNodeClick: (node: {id: string, label: string, contribution: number, risk: string} | null) => void;
}

export function Scene({ step, report, focusedNodeId, onNodeClick }: SceneProps) {
  const groupRef = useRef<THREE.Group>(null);
  const { camera } = useThree();
  const currentLookAt = useRef(new THREE.Vector3(0, 0, 0));

  // Cinematic Camera Movements
  useFrame((state, delta) => {
    // Subtle float
    if (groupRef.current && !focusedNodeId) {
       groupRef.current.position.y = Math.sin(state.clock.elapsedTime * 0.5) * 0.2;
       groupRef.current.position.x = Math.cos(state.clock.elapsedTime * 0.3) * 0.1;
    }

    // Camera targets based on step
    const targetCameraPos = new THREE.Vector3();
    const targetLookAtPos = new THREE.Vector3();

    if (focusedNodeId) {
       // Focus mode view
       targetCameraPos.set(-2, 2, 8);
       targetLookAtPos.set(-3, 0, 0);
    } else {
       switch(step) {
          case 1:
          case 2:
             targetCameraPos.set(0, 4, 15);
             targetLookAtPos.set(0, 0, 0);
             break;
          case 3:
          case 4:
             // Zoom to bias
             targetCameraPos.set(1, 2, 10);
             targetLookAtPos.set(3, 0, 0);
             break;
          case 5:
             targetCameraPos.set(0, 5, 14);
             targetLookAtPos.set(0, 0, 0);
             break;
          case 6:
             targetCameraPos.set(0, 8, 16);
             targetLookAtPos.set(0, 0, 2);
             break;
          case 7:
             targetCameraPos.set(3, 3, 14);
             targetLookAtPos.set(5, 0, 0);
             break;
       }
    }

    // Determine shake
    let shakeX = 0;
    let shakeY = 0;
    if (step === 3 && !focusedNodeId) {
       shakeX = (Math.random() - 0.5) * 0.08;
       shakeY = (Math.random() - 0.5) * 0.08;
    }

    // Smooth Damping Camera lerp using cubic-like ease, delta-based
    camera.position.lerp(targetCameraPos.clone().add(new THREE.Vector3(shakeX, shakeY, 0)), 3 * delta);
    currentLookAt.current.lerp(targetLookAtPos, 2 * delta);
    camera.lookAt(currentLookAt.current);
  });

  return (
    <group ref={groupRef}>
      {/* Fog for depth */}
      <fog attach="fog" args={['#050811', 10, 40]} />

      {/* Cinematic Grid Floor */}
      <gridHelper args={[60, 60, '#1E293B', '#0f172a']} position={[0, -4, 0]} />
      
      {/* Ambient background environment to reflect on glass materials */}
      <Environment preset="night" />

      <Nodes 
         step={step} 
         report={report} 
         focusedNodeId={focusedNodeId}
         onNodeClick={onNodeClick}
      />

      <EffectComposer>
        <Bloom luminanceThreshold={0.2} luminanceSmoothing={0.9} height={300} intensity={1.5} />
        <Vignette eskil={false} offset={0.1} darkness={1.1} />
      </EffectComposer>
    </group>
  );
}
