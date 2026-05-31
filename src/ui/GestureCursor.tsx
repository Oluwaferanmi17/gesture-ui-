import { useEffect, useRef } from 'react';
import { useGestureStore } from '../store/gestureStore';

const CFG: Record<string, { color: string; scale: number; label: string }> = {
  none:        { color: '#00ffe0', scale: 1,   label: '' },
  point:       { color: '#00bfff', scale: 0.7, label: 'HOVER' },
  pinch:       { color: '#ff4aff', scale: 0.4, label: 'SELECT' },
  open_palm:   { color: '#ffff00', scale: 1.6, label: 'MENU' },
  fist:        { color: '#ff3300', scale: 0.9, label: 'GRAB' },
  swipe_left:  { color: '#00ff88', scale: 1.2, label: '← PREV' },
  swipe_right: { color: '#ff8800', scale: 1.2, label: 'NEXT →' },
};

export function GestureCursor() {
  const wrapRef  = useRef<HTMLDivElement>(null);
  const ringRef  = useRef<HTMLDivElement>(null);
  const outerRef = useRef<HTMLDivElement>(null);
  const dotRef   = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef(useGestureStore.getState());
  const rafRef   = useRef(0);

  useEffect(() => useGestureStore.subscribe(s => { stateRef.current = s; }), []);

  useEffect(() => {
    let scale   = 1;
    let opacity = 0;
    let rot     = 0;

    const tick = () => {
      rafRef.current = requestAnimationFrame(tick);
      const { cursorPosition, gesture, handState } = stateRef.current;
      const cfg     = CFG[gesture] ?? CFG.none;
      const hasHand = handState && handState.landmarks.length > 0;

      const x = cursorPosition.x * window.innerWidth;
      const y = cursorPosition.y * window.innerHeight;

      scale   += (cfg.scale - scale) * 0.12;
      opacity += ((hasHand ? 1 : 0) - opacity) * 0.1;
      rot     = (rot + 1.5) % 360;

      if (wrapRef.current) {
        wrapRef.current.style.transform = `translate(${x - 20}px, ${y - 20}px) scale(${scale})`;
        wrapRef.current.style.opacity   = String(opacity);
      }
      if (ringRef.current) {
        ringRef.current.style.borderColor = cfg.color;
        ringRef.current.style.boxShadow   = `0 0 14px ${cfg.color}88`;
      }
      if (outerRef.current) {
        outerRef.current.style.transform  = `rotate(${rot}deg)`;
        outerRef.current.style.borderColor = cfg.color + '55';
      }
      if (dotRef.current) {
        dotRef.current.style.background  = cfg.color;
        dotRef.current.style.boxShadow   = `0 0 8px ${cfg.color}`;
      }
      if (labelRef.current) {
        labelRef.current.textContent = cfg.label;
        labelRef.current.style.color   = cfg.color;
        labelRef.current.style.opacity = cfg.label ? '1' : '0';
      }
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  return (
    <div ref={wrapRef} style={{
      position: 'fixed', top: 0, left: 0,
      width: 40, height: 40,
      pointerEvents: 'none', zIndex: 9999,
      willChange: 'transform',
    }}>
      {/* Main ring */}
      <div ref={ringRef} style={{
        position: 'absolute', inset: 0,
        borderRadius: '50%',
        border: '2px solid #00ffe0',
        transition: 'border-color 0.15s, box-shadow 0.15s',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <div ref={dotRef} style={{
          width: 6, height: 6, borderRadius: '50%',
          background: '#00ffe0',
          transition: 'background 0.15s',
        }} />
      </div>

      {/* Outer scanning ring */}
      <div ref={outerRef} style={{
        position: 'absolute', inset: -10,
        borderRadius: '50%',
        border: '1px dashed #00ffe055',
        transition: 'border-color 0.15s',
      }} />

      {/* Label */}
      <div ref={labelRef} style={{
        position: 'absolute', top: '115%', left: '50%',
        transform: 'translateX(-50%)',
        fontFamily: '"Courier New", monospace',
        fontSize: 8, letterSpacing: '0.2em',
        color: '#00ffe0', whiteSpace: 'nowrap',
        transition: 'opacity 0.1s',
      }} />
    </div>
  );
}
