import React, { useRef, useState, useEffect, useCallback } from 'react';

interface JoystickVector {
  x: number;
  y: number;
}

interface VirtualJoystickProps {
  onMove: (vector: JoystickVector) => void;
  disabled?: boolean;
}

export const VirtualJoystick: React.FC<VirtualJoystickProps> = ({ onMove, disabled = false }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [position, setPosition] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const maxRadius = 45;

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    setIsDragging(true);
    updatePosition(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || disabled) return;
    updatePosition(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    try {
      (e.target as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    setIsDragging(false);
    setPosition({ x: 0, y: 0 });
    onMove({ x: 0, y: 0 });
  };

  const updatePosition = (clientX: number, clientY: number) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    const dx = clientX - centerX;
    const dy = clientY - centerY;
    const distance = Math.hypot(dx, dy);

    if (distance === 0) {
      setPosition({ x: 0, y: 0 });
      onMove({ x: 0, y: 0 });
      return;
    }

    const angle = Math.atan2(dy, dx);
    const clampedDist = Math.min(distance, maxRadius);
    const posX = Math.cos(angle) * clampedDist;
    const posY = Math.sin(angle) * clampedDist;

    setPosition({ x: posX, y: posY });
    onMove({
      x: posX / maxRadius,
      y: posY / maxRadius,
    });
  };

  return (
    <div
      id="virtual-joystick-wrapper"
      className="relative select-none pointer-events-auto touch-none"
    >
      {/* Outer Glow Ring Base */}
      <div
        ref={containerRef}
        id="virtual-joystick-base"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`w-32 h-32 rounded-full border-2 border-amber-500/50 bg-slate-950/75 backdrop-blur-md flex items-center justify-center relative shadow-[0_0_20px_rgba(245,158,11,0.25)] transition-all ${
          isDragging ? 'ring-2 ring-amber-400/80 scale-105 border-amber-400' : 'hover:border-amber-500/80'
        }`}
      >
        {/* Direction Guides */}
        <div className="absolute inset-0 flex items-center justify-center opacity-30 pointer-events-none">
          <div className="w-full h-0.5 bg-amber-400" />
          <div className="h-full w-0.5 bg-amber-400 absolute" />
        </div>

        {/* Outer Direction Arrow Notches */}
        <span className="absolute top-1 text-[9px] font-black text-amber-400/80 pointer-events-none">▲</span>
        <span className="absolute bottom-1 text-[9px] font-black text-amber-400/80 pointer-events-none">▼</span>
        <span className="absolute left-1 text-[9px] font-black text-amber-400/80 pointer-events-none">◀</span>
        <span className="absolute right-1 text-[9px] font-black text-amber-400/80 pointer-events-none">▶</span>

        {/* Center Thumb Knob */}
        <div
          id="virtual-joystick-knob"
          className={`w-14 h-14 rounded-full bg-gradient-to-tr from-amber-600 via-orange-500 to-amber-400 border border-amber-200/60 shadow-lg flex items-center justify-center pointer-events-none transition-transform duration-75 ${
            isDragging ? 'scale-110 shadow-[0_0_15px_rgba(245,158,11,0.8)]' : ''
          }`}
          style={{
            transform: `translate(${position.x}px, ${position.y}px)`,
          }}
        >
          {/* Paw Icon on Joystick */}
          <span className="text-slate-950 font-black text-lg select-none">🐾</span>
        </div>
      </div>

      {/* Keyboard WASD Label */}
      <div className="absolute -bottom-5 inset-x-0 text-center text-[10px] font-bold text-slate-400 uppercase tracking-wider pointer-events-none">
        WASD / Move Cat
      </div>
    </div>
  );
};
