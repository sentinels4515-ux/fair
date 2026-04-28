import React from 'react';
import { DollarSign, AlertTriangle } from 'lucide-react';
import { GlassCard } from './ui/core';

export default function ROIWidget({ report }: { report: any }) {
  // Purely demo business logic
  const penaltyFactor = (100 - (report?.overallScore || 0)) / 100;
  const lostOpportunity = Math.round(1500000 * penaltyFactor);

  return (
    <GlassCard className="flex flex-col relative overflow-hidden group border-red-500/20">
      <div className="absolute inset-0 bg-gradient-to-br from-red-500/5 to-transparent pointer-events-none" />
      <div className="flex justify-between items-start mb-6 z-10 relative">
        <h3 className="text-lg font-bold flex items-center gap-2 text-glow-red">
          <AlertTriangle className="w-5 h-5 text-red-400" /> ROI & Risk
        </h3>
      </div>

      <div className="flex-1 flex flex-col justify-center my-2 z-10 relative">
        <div className="text-sm text-white/40 uppercase tracking-widest mb-2 font-bold">Lost Opportunities</div>
        <div className="flex items-baseline gap-2">
          <DollarSign className="w-8 h-8 text-red-400" />
          <div className="text-5xl font-bold font-mono tracking-tight text-white drop-shadow-[0_0_15px_rgba(239,68,68,0.3)]">
            {lostOpportunity.toLocaleString('en-US', { maximumFractionDigits: 0 })}
          </div>
        </div>
        <div className="text-sm mt-4 text-red-200/80">
           Bias constraints are actively restricting potential revenue across minority segments.
        </div>
      </div>
    </GlassCard>
  );
}
