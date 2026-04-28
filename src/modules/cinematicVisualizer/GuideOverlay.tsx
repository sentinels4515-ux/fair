import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CinematicStep } from './CinematicVisualizer';

const TypewriterText = ({ text, delay = 0 }: { text: string, delay?: number }) => {
  const [displayedText, setDisplayedText] = useState("");

  useEffect(() => {
    setDisplayedText("");
    let i = 0;
    const typingInterval = setInterval(() => {
      if (i < text.length) {
        setDisplayedText((prev) => prev + text.charAt(i));
        i++;
      } else {
        clearInterval(typingInterval);
      }
    }, 20); // ms per character

    const timeout = setTimeout(() => {
       // start typing
    }, delay * 1000);

    return () => {
       clearInterval(typingInterval);
       clearTimeout(timeout);
    };
  }, [text, delay]);

  return <span>{displayedText}</span>;
};

export function GuideOverlay({ step, isGuidedMode }: { step: CinematicStep, isGuidedMode: boolean }) {
  if (!isGuidedMode) return null;

  const content = {
    1: {
       title: "AI Decision System",
       desc: "This is your model's pipeline. Data flows in, decisions flow out.",
       color: "text-blue-400",
       glow: "shadow-[0_0_30px_rgba(59,130,246,0.3)]"
    },
    2: {
       title: "Data Processing",
       desc: "Raw user data is encoded into predictive features: Age, Income, Gender.",
       color: "text-purple-400",
       glow: "shadow-[0_0_30px_rgba(168,85,247,0.3)]"
    },
    3: {
       title: "Critical Bias Detected!",
       desc: "The system is heavily relying on a sensitive attribute. Logic is distorted.",
       color: "text-red-500",
       glow: "shadow-[0_0_40px_rgba(239,68,68,0.5)] border-red-500/50",
       shake: true
    },
    4: {
       title: "Disparate Impact",
       desc: "Because of bias, approval rates severely favor one group over the other.",
       color: "text-red-400",
       glow: "shadow-[0_0_30px_rgba(248,113,113,0.3)]"
    },
    5: {
       title: "Applying FairSight Remediation",
       desc: "Recalibrating weights using Counterfactual Fairness algorithms to neutralize proxy effects.",
       color: "text-cyan-400",
       glow: "shadow-[0_0_40px_rgba(34,211,238,0.5)] border-cyan-500/50"
    },
    6: {
       title: "Before vs After",
       desc: "Simultaneous simulation demonstrates balanced outcomes without degrading overall accuracy.",
       color: "text-slate-300",
       glow: "shadow-[0_0_30px_rgba(255,255,255,0.1)]"
    },
    7: {
       title: "Fairness Achieved",
       desc: "The pipeline is stabilized. Your deployed model is now ethical and compliant.",
       color: "text-emerald-400",
       glow: "shadow-[0_0_40px_rgba(16,185,129,0.4)] border-emerald-500/50"
    }
  };

  const curr = content[step];

  return (
    <div className="absolute top-12 left-1/2 -translate-x-1/2 z-20 w-[90%] max-w-2xl pointer-events-none">
      <AnimatePresence mode="wait">
        <motion.div
           key={step}
           initial={{ opacity: 0, y: -30, filter: 'blur(10px)' }}
           animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
           exit={{ opacity: 0, y: 20, filter: 'blur(10px)' }}
           transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
           className={`bg-[#0A0F1C]/80 backdrop-blur-3xl border border-white/10 rounded-2xl p-6 md:p-8 text-center ${curr.glow} ${'shake' in curr && curr.shake ? 'animate-shake' : ''}`}
        >
           <h1 className={`text-2xl md:text-3xl font-black uppercase tracking-widest mb-3 ${curr.color}`}>
              {curr.title}
           </h1>
           <p className="text-slate-300 text-lg md:text-xl font-light h-14">
              <TypewriterText text={curr.desc} delay={0.2} />
           </p>

           <div className="flex justify-center gap-3 mt-8">
              {[1, 2, 3, 4, 5, 6, 7].map((s) => (
                 <div 
                    key={s} 
                    className={`h-1.5 rounded-full transition-all duration-[1200ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
                       s === step ? 'bg-cyan-400 w-12 opacity-100 shadow-[0_0_10px_rgba(34,211,238,0.8)]' : 
                       s < step ? 'bg-white w-4 opacity-40' : 'bg-white/10 w-2'
                    }`}
                 />
              ))}
           </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
