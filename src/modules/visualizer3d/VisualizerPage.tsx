import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Visualizer } from './Visualizer';

export interface VisualizerData {
  fairness_score: number;
  bias_features: string[];
  risk: string;
  metrics: {
    disparate_impact: number;
  };
}

export function VisualizerPage({ data, report }: { data?: VisualizerData, report?: any }) {
  const [activeStage, setActiveStage] = useState('Ingestion');
  const [isFixed, setIsFixed] = useState(false);
  const [isSimulating, setIsSimulating] = useState(false);

  // Use provided data or fallback to mock
  const inputData: VisualizerData = data || {
    fairness_score: report?.overallScore || 68,
    bias_features: report?.featureBiases?.map((idx: any) => idx.feature) || ["gender", "zip_code"],
    risk: report?.riskLevel || "Medium",
    metrics: {
      disparate_impact: report?.metrics?.disparateImpact || 0.72
    }
  };

  const stages = ['Ingestion', 'Detection', 'Remediation', 'Simulation', 'Result'];

  const handleExport = () => {
    alert("Exporting 3D snapshot to PDF...");
  };

  return (
    <div className="relative w-full h-[600px] flex flex-col bg-[#050811] rounded-xl border border-cyan-500/20 overflow-hidden shadow-2xl">
      {/* Top Progress Tracker */}
      <div className="absolute top-0 left-0 w-full z-10 p-4 flex justify-between bg-black/40 backdrop-blur-md border-b border-white/5">
        <h3 className="text-cyan-400 font-bold truncate shrink-0 max-w-[200px]">3D Forensic Visualizer</h3>
        <div className="flex gap-2 sm:gap-6 text-xs sm:text-sm font-medium items-center ml-2 overflow-x-auto no-scrollbar w-full sm:justify-center">
          {stages.map((stage, i) => (
            <div key={stage} className={`flex items-center gap-2 ${activeStage === stage ? 'text-cyan-300' : 'text-slate-500'}`}>
              <div className={`w-2 h-2 rounded-full ${activeStage === stage ? 'bg-cyan-400 animate-pulse' : 'bg-slate-600'}`} />
              <span className="shrink-0">{stage}</span>
              {i < stages.length - 1 && <span className="text-slate-700 ml-2 hidden sm:inline">-</span>}
            </div>
          ))}
        </div>
      </div>

      {/* 3D Visualizer Canvas */}
      <div className="flex-1 w-full bg-gradient-to-b from-[#0B0F1A] to-[#04060C] relative">
         <Visualizer 
            data={inputData} 
            isFixed={isFixed} 
            isSimulating={isSimulating}
            onStageChange={setActiveStage}
         />
      </div>

      {/* Control Bar */}
      <div className="absolute bottom-0 left-0 w-full z-10 p-4 sm:p-6 bg-black/40 backdrop-blur-xl border-t border-white/10 flex justify-between items-center flex-wrap gap-4">
         <div className="flex gap-3">
            <button 
               className="bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 px-4 py-2 rounded-md text-sm transition-all"
               onClick={() => {
                  setIsFixed(false);
                  setIsSimulating(false);
                  setActiveStage('Detection');
               }}
            >
               ▶ Initialize Audit
            </button>
            <button 
               className="bg-purple-500/10 hover:bg-purple-500/20 text-purple-300 border border-purple-500/30 px-4 py-2 rounded-md text-sm transition-all"
               onClick={() => {
                  setIsFixed(true);
                  setIsSimulating(false);
                  setActiveStage('Remediation');
               }}
            >
               🛠 Apply Fix
            </button>
            <button 
               className="bg-green-500/10 hover:bg-green-500/20 text-green-300 border border-green-500/30 px-4 py-2 rounded-md text-sm transition-all"
               onClick={() => {
                  setIsFixed(true);
                  setIsSimulating(true);
                  setActiveStage('Simulation');
               }}
            >
               ⚖ Run Simulation
            </button>
         </div>

         <button 
            className="text-slate-400 hover:text-white px-4 py-2 text-sm border border-slate-700 rounded-md bg-slate-800/50 transition-colors"
            onClick={handleExport}
         >
            Export Snapshot
         </button>
      </div>
    </div>
  );
}
