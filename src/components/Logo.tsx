import React from 'react';
import { motion } from 'framer-motion';

interface LogoProps {
  className?: string;
  size?: number;
  showText?: boolean;
}

const Logo: React.FC<LogoProps> = ({ className = "", size = 40, showText = true }) => {
  return (
    <div className={`flex items-center gap-4 ${className} group`}>
      <motion.div 
        whileHover={{ scale: 1.1, rotate: 5 }}
        className="relative flex items-center justify-center"
        style={{ width: size, height: size }}
      >
        {/* Outer Glow */}
        <div className="absolute inset-[-4px] bg-primary/20 rounded-xl blur-lg opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
        
        {/* Logo Icon (SVG) */}
        <svg 
          viewBox="0 0 100 100" 
          fill="none" 
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-full drop-shadow-[0_0_8px_rgba(195,100,50,0.3)]"
        >
          {/* Main Body (Premium Gradient) */}
          <path 
            d="M50 10L90 85H75L50 35L25 85H10L50 10Z" 
            fill="url(#logo-grad)" 
            className="transition-all duration-500"
          />
          {/* Accent Element (Cybernetic Line) */}
          <motion.path 
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 2, repeat: Infinity, repeatType: "reverse" }}
            d="M20 90H80" 
            stroke="#C36432" 
            strokeWidth="4" 
            strokeLinecap="round" 
            strokeOpacity="0.5"
          />
          {/* Central Core */}
          <circle cx="50" cy="55" r="5" fill="white" className="animate-pulse" />
          
          <defs>
            <linearGradient id="logo-grad" x1="10" y1="10" x2="90" y2="85" gradientUnits="userSpaceOnUse">
              <stop stopColor="#C36432" />
              <stop offset="1" stopColor="#8B4513" />
            </linearGradient>
          </defs>
        </svg>
      </motion.div>

      {showText && (
        <div className="flex flex-col">
          <span className="text-2xl font-black tracking-[-0.05em] text-white leading-none">
            AST<span className="text-primary italic">RYX</span>
          </span>
          <span className="text-[7px] font-black uppercase tracking-[0.6em] text-white/20 mt-1">
            Tactical Systems
          </span>
        </div>
      )}
    </div>
  );
};

export default Logo;
