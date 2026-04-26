import React from 'react';

interface LogoProps {
  size?: number;
  showText?: boolean;
}

const Logo = ({ size = 32, showText = true }: LogoProps) => {
  return (
    <div className="flex items-center gap-3">
      <div 
        className="relative flex items-center justify-center shrink-0" 
        style={{ width: size, height: size }}
      >
        <div className="absolute inset-0 bg-primary/20 rounded-lg rotate-45 animate-pulse"></div>
        <div 
          className="relative z-10 font-mono font-black text-primary"
          style={{ fontSize: size * 0.6 }}
        >
          A
        </div>
      </div>
      {showText && (
        <span 
          className="font-mono font-black tracking-tighter text-white"
          style={{ fontSize: size * 0.75 }}
        >
          ASTRYX<span className="text-primary">.</span>
        </span>
      )}
    </div>
  );
};

export default Logo;
