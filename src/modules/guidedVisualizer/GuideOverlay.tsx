import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { StoryStep } from './GuidedVisualizer';
import { ShieldAlert, BookOpen, Fingerprint, Zap, CheckCircle2, SplitSquareHorizontal } from 'lucide-react';

interface GuideOverlayProps {
  step: StoryStep;
  isGuidedMode: boolean;
}

export function GuideOverlay({ step, isGuidedMode }: GuideOverlayProps) {
  if (!isGuidedMode) return null;

  const content = {
    1: {
       icon: <BookOpen className="w-8 h-8 text-blue-400" />,
       title: "This is your AI decision pipeline",
       message: "Data comes in on the left, goes through a model, and produces a decision on the right. Let's see how it works inside.",
       borderColor: "border-blue-500/30"
    },
    2: {
       icon: <Fingerprint className="w-8 h-8 text-purple-400" />,
       title: "Data flows into features",
       message: "The raw data is split into features like Income, Age, and Gender. Some of these are 'sensitive' attributes.",
       borderColor: "border-purple-500/30"
    },
    3: {
       icon: <ShieldAlert className="w-8 h-8 text-red-500" />,
       title: "Bias Detected",
       message: "Wait! The model is relying too heavily on Gender to make decisions. This is causing unfair outcomes for certain groups.",
       borderColor: "border-red-500/50"
    },
    4: {
       icon: <Zap className="w-8 h-8 text-cyan-400" />,
       title: "Fixing the Bias",
       message: "By applying our AI corrective fix, we reduce the weight of the sensitive feature. The node shrinks, neutralizing the bias.",
       borderColor: "border-cyan-500/50"
    },
    5: {
       icon: <SplitSquareHorizontal className="w-8 h-8 text-slate-300" />,
       title: "Before and After Comparison",
       message: "Notice the old biased path in red, and the new fair path in cyan. We can test both simultaneously.",
       borderColor: "border-white/20"
    },
    6: {
       icon: <CheckCircle2 className="w-8 h-8 text-emerald-400" />,
       title: "Fairness Achieved",
       message: "Your model is now producing balanced, fair predictions without sacrificing overall accuracy. Ready for deployment.",
       borderColor: "border-emerald-500/50"
    }
  };

  const current = content[step];

  return (
    <div className="absolute top-10 left-1/2 -translate-x-1/2 z-20 w-[90%] max-w-lg pointer-events-none">
      <AnimatePresence mode="wait">
        <motion.div
           key={step}
           initial={{ opacity: 0, y: -20, scale: 0.95 }}
           animate={{ opacity: 1, y: 0, scale: 1 }}
           exit={{ opacity: 0, y: 10, scale: 0.95 }}
           transition={{ duration: 0.5, ease: "easeOut" }}
           className={`bg-[#0A0E17]/90 backdrop-blur-xl border border-t-[3px] rounded-xl p-6 shadow-2xl ${current.borderColor}`}
        >
           <div className="flex items-start gap-4">
              <div className="p-3 bg-white/5 rounded-lg shrink-0">
                 {current.icon}
              </div>
              <div>
                 <h2 className="text-xl font-bold text-white mb-2">{current.title}</h2>
                 <p className="text-slate-300 leading-relaxed text-[15px]">
                    {current.message}
                 </p>
              </div>
           </div>
           
           {/* Progress indicators */}
           <div className="flex gap-2 mt-6">
              {[1, 2, 3, 4, 5, 6].map((s) => (
                 <div 
                    key={s} 
                    className={`h-1.5 rounded-full flex-1 transition-all duration-500 ${
                       s === step ? 'bg-white opacity-100' : 
                       s < step ? 'bg-white opacity-40' : 'bg-white/10'
                    }`}
                 />
              ))}
           </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
