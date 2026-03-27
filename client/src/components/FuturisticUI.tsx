import React from 'react';
import { motion, HTMLMotionProps } from 'framer-motion';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  glow?: boolean;
}

export function CyberButton({ children, variant = 'primary', glow = true, className = '', ...props }: ButtonProps) {
  const baseClasses = "relative px-6 py-2.5 font-display font-semibold uppercase tracking-widest rounded-md transition-all duration-300 overflow-hidden";
  
  const variants = {
    primary: "bg-primary/10 text-primary border border-primary hover:bg-primary/20",
    secondary: "bg-secondary/10 text-secondary border border-secondary hover:bg-secondary/20",
    danger: "bg-destructive/10 text-destructive border border-destructive hover:bg-destructive/20",
    ghost: "bg-transparent text-muted-foreground hover:text-primary hover:bg-primary/5 border border-transparent",
  };

  const glowClasses = glow && variant === 'primary' ? "hover:shadow-[0_0_20px_rgba(0,240,255,0.4)]" :
                      glow && variant === 'secondary' ? "hover:shadow-[0_0_20px_rgba(176,38,255,0.4)]" :
                      glow && variant === 'danger' ? "hover:shadow-[0_0_20px_rgba(255,0,0,0.4)]" : "";

  return (
    <button 
      className={`${baseClasses} ${variants[variant]} ${glowClasses} ${className}`}
      {...props}
    >
      <div className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full hover:animate-[shimmer_1.5s_infinite]" />
      {children}
    </button>
  );
}

export function GlassCard({ children, className = '', ...props }: HTMLMotionProps<"div">) {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={`glass-panel rounded-xl p-6 ${className}`}
      {...props}
    >
      {children}
    </motion.div>
  );
}

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  icon?: React.ReactNode;
}

export const CyberInput = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, icon, className = '', ...props }, ref) => {
    return (
      <div className="flex flex-col space-y-2 w-full">
        {label && <label className="text-xs font-display text-primary/80 uppercase tracking-widest">{label}</label>}
        <div className="relative">
          {icon && (
            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-primary/60">
              {icon}
            </div>
          )}
          <input
            ref={ref}
            className={`w-full bg-black/40 border border-primary/30 rounded-lg py-3 px-4 text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:shadow-[0_0_15px_rgba(0,240,255,0.2)] transition-all ${icon ? 'pl-10' : ''} ${className}`}
            {...props}
          />
        </div>
      </div>
    );
  }
);
CyberInput.displayName = "CyberInput";
