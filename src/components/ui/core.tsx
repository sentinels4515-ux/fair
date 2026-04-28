import React from 'react';
import { motion, HTMLMotionProps } from 'framer-motion';

interface GlassCardProps extends HTMLMotionProps<"div"> {
  highlight?: boolean;
}

export const GlassCard = ({ children, className = '', highlight = false, ...props }: GlassCardProps) => (
  <motion.div 
    {...props}
    className={`relative bg-[#171E30]/70 backdrop-blur-xl border ${
      highlight ? 'border-cyan-500/50 shadow-[0_0_30px_rgba(34,211,238,0.15)] glow-cyan' : 'border-white/5'
    } rounded-2xl p-6 transition-colors duration-300 hover:border-white/20 overflow-hidden ${className}`}
  >
    {/* Subtle inner highlight for depth */}
    <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent opacity-0 hover:opacity-100 transition-opacity duration-500 pointer-events-none z-0" />
    {children as React.ReactNode}
  </motion.div>
);

export const Button = ({ children, variant = 'primary', className = '', ...props }: any) => {
  const baseStyle = "px-4 py-2 rounded-lg font-medium transition-all duration-300 flex items-center justify-center gap-2 relative overflow-hidden group";
  const variants = {
    primary: "bg-cyan-500 text-slate-900 border border-transparent hover:bg-cyan-400 hover:shadow-[0_0_20px_rgba(34,211,238,0.5)]",
    secondary: "bg-purple-500/10 text-purple-400 border border-purple-500/50 hover:bg-purple-500/20 hover:shadow-[0_0_20px_rgba(168,85,247,0.4)]",
    outline: "border border-white/20 text-white hover:bg-white/5 hover:border-white/40",
    danger: "bg-red-500/10 border border-red-500/50 text-red-400 hover:bg-red-500/20 hover:shadow-[0_0_20px_rgba(239,68,68,0.4)]"
  };
  
  return (
    <button className={`${baseStyle} ${variants[variant as keyof typeof variants]} ${className}`} {...props}>
       <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out pointer-events-none" />
       <span className="relative z-10 flex items-center gap-2">{children}</span>
    </button>
  );
};
