import React, { useRef, useState } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';

/**
 * 3D Perspective Tilt Card with dynamic thumb/cursor radial glare
 */
export const TiltSpotlightCard: React.FC<{
  children: React.ReactNode;
  className?: string;
  glowColor?: string;
}> = ({ children, className = '', glowColor = 'rgba(184, 255, 0, 0.16)' }) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const [spot, setSpot] = useState({ x: 50, y: 50, active: false });

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const rotateX = useSpring(useTransform(mouseY, [-0.5, 0.5], [6, -6]), {
    stiffness: 320,
    damping: 26,
  });
  const rotateY = useSpring(useTransform(mouseX, [-0.5, 0.5], [-6, 6]), {
    stiffness: 320,
    damping: 26,
  });

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    mouseX.set(px - 0.5);
    mouseY.set(py - 0.5);
    setSpot({ x: px * 100, y: py * 100, active: true });
  };

  const handlePointerLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
    setSpot((s) => ({ ...s, active: false }));
  };

  return (
    <motion.div
      ref={cardRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={{
        rotateX,
        rotateY,
        transformPerspective: 900,
      }}
      whileTap={{ scale: 0.985 }}
      className={`relative overflow-hidden transition-shadow ${className}`}
    >
      {/* Dynamic Radial Specular Glare */}
      <div
        className="pointer-events-none absolute inset-0 z-10 transition-opacity duration-300"
        style={{
          opacity: spot.active ? 1 : 0,
          background: `radial-gradient(280px circle at ${spot.x}% ${spot.y}%, ${glowColor}, transparent 70%)`,
        }}
      />
      <div className="relative z-20">{children}</div>
    </motion.div>
  );
};

/**
 * Animated Rotating Conic-Gradient Border Beam Container
 */
export const BorderBeamCard: React.FC<{
  children: React.ReactNode;
  className?: string;
  accent?: string;
}> = ({ children, className = '', accent = '#B8FF00' }) => {
  return (
    <div className={`relative rounded-3xl p-[1.5px] overflow-hidden ${className}`}>
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ repeat: Infinity, duration: 5, ease: 'linear' }}
        className="pointer-events-none absolute -inset-[120%] z-0"
        style={{
          background: `conic-gradient(from 0deg, transparent 0deg, transparent 270deg, ${accent} 325deg, transparent 360deg)`,
        }}
      />
      <div className="relative z-10 rounded-[22.5px] bg-[#101014] h-full w-full">
        {children}
      </div>
    </div>
  );
};

/**
 * Vertical Slot-Machine Rolling Number Display
 */
export const RollingCounter: React.FC<{
  value: number;
  suffix?: string;
  className?: string;
}> = ({ value, suffix = '', className = '' }) => {
  return (
    <span className={`inline-flex items-baseline overflow-hidden tabular-nums ${className}`}>
      <motion.span
        key={value}
        initial={{ y: 14, opacity: 0.25 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 460, damping: 28 }}
        className="inline-block"
      >
        {value.toLocaleString()}
      </motion.span>
      {suffix && <span className="ml-1">{suffix}</span>}
    </span>
  );
};