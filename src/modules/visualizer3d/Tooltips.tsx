import React from 'react';
import { Html } from '@react-three/drei';

interface NodeData {
  id: string;
  position: [number, number, number];
  label: string;
  type: string;
  contribution?: number;
  risk?: string;
}

interface TooltipsProps {
  node: NodeData;
  isFixed: boolean;
  isSelected: boolean;
  opacity: number;
}

export function Tooltips({ node, isFixed, isSelected, opacity }: TooltipsProps) {
  if (opacity < 0.5) return null; // hide if not selected in focus mode

  return (
    <Html position={[0, 0.7, 0]} center zIndexRange={[100, 0]}>
      <div 
        className={`px-3 py-2 rounded-lg backdrop-blur-md border text-xs w-48 shadow-2xl transition-all duration-300 pointer-events-none
          ${isSelected ? 'scale-110' : 'scale-100'}
          ${node.type === 'sensitive' && !isFixed ? 'bg-red-950/80 border-red-500/50' : 
            isFixed && node.type === 'sensitive' ? 'bg-cyan-950/80 border-cyan-500/50' : 
            'bg-slate-900/80 border-slate-700'}
        `}
      >
        <div className="font-bold text-white mb-1 truncate">{node.label}</div>
        
        {/* Detail info for features */}
        {(node.type === 'feature' || node.type === 'sensitive') && (
          <div className="space-y-1 mt-2 text-slate-300">
            <div className="flex justify-between">
              <span className="opacity-70">Contribution:</span>
              <span className={`font-mono ${node.type === 'sensitive' && !isFixed ? 'text-red-400 font-bold' : ''}`}>
                {node.contribution}%
              </span>
            </div>
            {node.risk && (
              <div className="flex justify-between">
                <span className="opacity-70">Proxy Risk:</span>
                <span className={`font-mono 
                   ${node.risk === 'High' ? 'text-red-400' : 
                     node.risk === 'Medium' ? 'text-yellow-400' : 'text-green-400'}`
                }>
                  {node.risk}
                </span>
              </div>
            )}
            
            {node.type === 'sensitive' && (
              <div className="mt-2 pt-2 border-t border-white/10">
                <span className={`text-[10px] uppercase font-bold tracking-wider 
                  ${isFixed ? 'text-cyan-400' : 'text-red-400'}`
                }>
                  {isFixed ? '● Reweighted' : '● Bias Detected'}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Info for Output */}
        {node.type === 'output' && (
           <div className="mt-1 text-slate-300 text-[10px]">
              {node.id === 'out_biased' && !isFixed ? 'Inherits 72% bias from upstream' : 'Output balanced across demographics'}
           </div>
        )}
      </div>
    </Html>
  );
}
