import React, { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Html } from '@react-three/drei';
import { Scene } from './Scene';
import { VisualizerData } from './VisualizerPage';

interface VisualizerProps {
  data: VisualizerData;
  isFixed: boolean;
  isSimulating: boolean;
  onStageChange: (stage: string) => void;
}

export function Visualizer({ data, isFixed, isSimulating, onStageChange }: VisualizerProps) {
  return (
    <Canvas camera={{ position: [0, 5, 12], fov: 45 }}>
      <color attach="background" args={['#050811']} />
      <ambientLight intensity={0.4} />
      <directionalLight position={[10, 10, 5]} intensity={1.5} />
      <directionalLight position={[-10, 10, -5]} intensity={0.5} />
      
      <Suspense fallback={<Html center><div className="text-cyan-400 font-mono animate-pulse">Initializing 3D Pipeline...</div></Html>}>
         <Scene 
            data={data}
            isFixed={isFixed}
            isSimulating={isSimulating}
            onStageChange={onStageChange}
         />
      </Suspense>

      <OrbitControls 
        enablePan={false}
        enableZoom={true}
        minDistance={5}
        maxDistance={25}
        maxPolarAngle={Math.PI / 2}
      />
    </Canvas>
  );
}
