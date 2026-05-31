import { useEffect, useRef, type ReactNode } from 'react';

interface Props {
  children:     ReactNode;
  title:        string;
  accentColor?: string;
  onClose?:     () => void;
  width?:       number;
}

export function FloatingPanel({ children, title, accentColor = '#00ffe0', onClose, width = 420 }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.opacity   = '0';
    el.style.transform = 'translateY(28px) scale(0.96)';
    requestAnimationFrame(() => requestAnimationFrame(() => {
      el.style.transition = 'opacity 0.35s ease, transform 0.35s cubic-bezier(0.16,1,0.3,1)';
      el.style.opacity    = '1';
      el.style.transform  = 'translateY(0) scale(1)';
    }));
  }, []);

  return (
    <div ref={ref} style={{
      width,
      background:         'rgba(2, 8, 20, 0.88)',
      backdropFilter:     'blur(28px)',
      WebkitBackdropFilter: 'blur(28px)',
      border:             `1px solid ${accentColor}2a`,
      borderTop:          `2px solid ${accentColor}`,
      borderRadius:       16,
      padding:            '18px 22px 22px',
      boxShadow:          `0 0 48px ${accentColor}14, 0 28px 64px rgba(0,0,0,0.65)`,
      pointerEvents:      'auto',
      position:           'relative',
      overflow:           'hidden',
    }}>
      {/* Animated scan line */}
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0, height: 1,
        background: `linear-gradient(90deg, transparent, ${accentColor}, transparent)`,
        animation: 'scan 3s linear infinite',
      }} />

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 7, height: 7, borderRadius: '50%',
            background: accentColor,
            boxShadow: `0 0 8px ${accentColor}`,
            animation: 'pulse 2s ease-in-out infinite',
          }} />
          <span style={{
            fontFamily: '"Courier New", monospace',
            fontSize: 10, letterSpacing: '0.28em',
            color: accentColor, textTransform: 'uppercase' as const,
          }}>
            {title}
          </span>
        </div>
        {onClose && (
          <span style={{ fontFamily: 'monospace', fontSize: 8, color: '#ffffff28', letterSpacing: '0.15em' }}>
            FIST TO CLOSE
          </span>
        )}
      </div>

      {children}

      <style>{`
        @keyframes scan  { 0% { transform:translateX(-100%) } 100% { transform:translateX(200%) } }
        @keyframes pulse { 0%,100% { opacity:1 } 50% { opacity:0.3 } }
        @keyframes fadeIn { from { opacity:0 } to { opacity:1 } }
      `}</style>
    </div>
  );
}
