import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, AlertTriangle, TrendingUp, Cpu } from 'lucide-react';
import { AuditReport } from '../../types';

export function FocusSidebar({ node, onClose, report }: { node: any, onClose: () => void, report: AuditReport | null }) {
  
  return (
    <AnimatePresence>
      {node && (
        <motion.div 
          initial={{ x: '100%', opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: '100%', opacity: 0 }}
          transition={{ type: "spring", stiffness: 250, damping: 30 }}
          className="absolute top-0 right-0 w-full md:w-[450px] h-full bg-[#050811]/90 backdrop-blur-3xl border-l border-cyan-500/20 z-40 p-8 flex flex-col shadow-[-30px_0_60px_rgba(34,211,238,0.1)] overflow-y-auto custom-scrollbar"
        >
           <div className="flex justify-between items-start mb-8">
              <div>
                 <motion.h3 
                    initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.1 }}
                    className="text-[10px] text-cyan-400 font-bold tracking-widest uppercase mb-2 border border-cyan-500/30 bg-cyan-500/10 px-2 py-1 rounded inline-block shadow-[0_0_10px_rgba(34,211,238,0.2)]"
                 >
                    Root Cause Analysis
                 </motion.h3>
                 <motion.h2 
                    initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
                    className="text-4xl font-black text-white tracking-widest"
                 >
                    {node.label}
                 </motion.h2>
              </div>
              <button onClick={onClose} className="p-3 bg-white/5 hover:bg-white/15 hover:scale-110 rounded-2xl transition">
                 <X className="w-5 h-5 text-slate-400" />
              </button>
           </div>

           <div className="space-y-6">
              
              <motion.div 
                 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
                 className="p-6 rounded-2xl bg-gradient-to-br from-red-500/20 to-transparent border border-red-500/30 relative overflow-hidden shadow-[inset_0_0_20px_rgba(239,68,68,0.1)]"
              >
                 <div className="absolute -top-4 -right-4 p-4 opacity-10">
                    <AlertTriangle className="w-32 h-32 text-red-500" />
                 </div>
                 <h4 className="text-red-400 font-black uppercase tracking-widest flex items-center gap-2 mb-3">
                    <AlertTriangle className="w-5 h-5" /> High Risk Proxy
                 </h4>
                 <p className="text-sm text-slate-300 leading-relaxed font-medium">
                    This feature exhibits disproportionate impact on the model's predictive pathways. Historical societal biases embedded in the training data are causing the model to over-index on <strong className="text-white">[{node.label}]</strong>.
                 </p>
              </motion.div>

              <motion.div 
                 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
                 className="grid grid-cols-2 gap-4"
              >
                 <div className="p-5 bg-[#0B0F1A] rounded-2xl border border-white/5 shadow-inner flex flex-col justify-center">
                    <div className="text-[10px] text-slate-500 uppercase tracking-widest font-bold mb-1">Impact Score</div>
                    <div className="text-3xl font-black text-red-400">{node.contribution}%</div>
                 </div>
                 <div className="p-5 bg-[#0B0F1A] rounded-2xl border border-white/5 shadow-inner flex flex-col justify-center">
                    <div className="text-[10px] text-slate-500 uppercase tracking-widest font-bold mb-1">Disparate Rate</div>
                    <div className="text-3xl font-black text-yellow-400">{report?.metrics?.disparateImpact || 0.72}</div>
                 </div>
              </motion.div>

              <motion.div 
                 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}
                 className="pt-8 border-t border-white/10"
              >
                 <h3 className="text-lg font-black text-white mb-5 flex items-center gap-2 uppercase tracking-wide">
                    <Cpu className="w-5 h-5 text-cyan-400" /> Automated Fix Plan
                 </h3>
                 <ul className="space-y-4">
                    <li className="flex items-start gap-4 bg-gradient-to-r from-white/5 to-transparent p-4 rounded-xl border border-white/5 hover:border-white/10 transition-colors">
                       <div className="w-8 h-8 rounded-xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center shrink-0 mt-0.5 text-sm font-black shadow-[0_0_10px_rgba(34,211,238,0.2)]">1</div>
                       <div>
                          <div className="text-white text-md font-bold mb-1">Counterfactual Reweighting</div>
                          <div className="text-sm text-slate-400 font-medium">Balance probabilities across isolated demographic splits.</div>
                       </div>
                    </li>
                    <li className="flex items-start gap-4 bg-gradient-to-r from-white/5 to-transparent p-4 rounded-xl border border-white/5 hover:border-white/10 transition-colors">
                       <div className="w-8 h-8 rounded-xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center shrink-0 mt-0.5 text-sm font-black shadow-[0_0_10px_rgba(34,211,238,0.2)]">2</div>
                       <div>
                          <div className="text-white text-md font-bold mb-1">Adversarial Debiasing</div>
                          <div className="text-sm text-slate-400 font-medium">Train auxiliary discriminator to ensure invariant predictions.</div>
                       </div>
                    </li>
                 </ul>
              </motion.div>

           </div>
           
           <motion.div 
              initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}
              className="mt-auto pt-8"
           >
              <button 
                 onClick={onClose} 
                 className="w-full py-5 rounded-2xl bg-cyan-500 hover:bg-cyan-400 text-slate-900 font-black uppercase tracking-[0.2em] text-sm transition-all shadow-[0_0_30px_rgba(34,211,238,0.4)] hover:shadow-[0_0_40px_rgba(34,211,238,0.6)]"
              >
                 Resume Visualization
              </button>
           </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
