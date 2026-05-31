import { useEffect, useRef, useState, useCallback } from 'react';
import { FloatingPanel } from './FloatingPanel';
import { useGestureStore } from '../store/gestureStore';
import { SoundFeedback } from '../sound/SoundFeedback';

const ROWS = [
  ['Q','W','E','R','T','Y','U','I','O','P'],
  ['A','S','D','F','G','H','J','K','L'],
  ['Z','X','C','V','B','N','M','⌫'],
  ['SPACE','ENTER'],
];

export function VirtualKeyboard({ onClose }: { onClose: () => void }) {
  const [output, setOutput]       = useState('');
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [pressedKey, setPressedKey] = useState<string | null>(null);

  const gRef     = useRef(useGestureStore.getState());
  const prevGest = useRef('none');
  const keyRects = useRef<Map<string, DOMRect>>(new Map());
  const rafRef   = useRef(0);
  const sound    = useRef(new SoundFeedback());

  useEffect(() => useGestureStore.subscribe(s => { gRef.current = s; }), []);

  const press = useCallback((key: string) => {
    setPressedKey(key);
    sound.current.keyPress();
    setTimeout(() => setPressedKey(null), 120);
    if      (key === '⌫')    setOutput(o => o.slice(0, -1));
    else if (key === 'SPACE') setOutput(o => o + ' ');
    else if (key === 'ENTER') setOutput(o => o + '\n');
    else                      setOutput(o => o + key);
  }, []);

  // Register DOMRect per key
  const registerKey = useCallback((key: string, el: HTMLDivElement | null) => {
    if (!el) return;
    // slight delay to let layout settle
    setTimeout(() => keyRects.current.set(key, el.getBoundingClientRect()), 200);
  }, []);

  useEffect(() => {
    const tick = () => {
      rafRef.current = requestAnimationFrame(tick);
      const { gesture, cursorPosition } = gRef.current;
      const cx = cursorPosition.x * window.innerWidth;
      const cy = cursorPosition.y * window.innerHeight;

      let found: string | null = null;
      keyRects.current.forEach((rect, key) => {
        if (cx >= rect.left && cx <= rect.right && cy >= rect.top && cy <= rect.bottom)
          found = key;
      });
      setHoveredKey(found);

      if (gesture !== prevGest.current) {
        if (gesture === 'pinch' && found) press(found);
        if (gesture === 'fist') onClose();
        prevGest.current = gesture;
      }
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [press, onClose]);

  return (
    <FloatingPanel title="VIRTUAL KEYBOARD" accentColor="#00bfff" onClose={onClose} width={520}>
      {/* Output */}
      <div style={{
        minHeight: 44, padding: '9px 12px',
        background: '#00bfff08', border: '1px solid #00bfff20',
        borderRadius: 8, marginBottom: 14,
        fontFamily: '"Courier New",monospace', fontSize: 13,
        color: '#00bfff', letterSpacing: '0.04em',
        wordBreak: 'break-all' as const, whiteSpace: 'pre-wrap' as const,
      }}>
        {output || <span style={{ color: '#00bfff28' }}>POINT TO KEY · PINCH TO PRESS</span>}
        <span style={{ animation: 'blink 1s step-end infinite' }}>▮</span>
      </div>

      {/* Keys */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
        {ROWS.map((row, ri) => (
          <div key={ri} style={{ display: 'flex', justifyContent: 'center', gap: 4 }}>
            {row.map(key => {
              const isHov  = hoveredKey === key;
              const isPres = pressedKey === key;
              const wide   = key === 'SPACE' ? 170 : key === 'ENTER' ? 90 : 38;
              return (
                <div
                  key={key}
                  ref={el => registerKey(key, el)}
                  onClick={() => press(key)}
                  style={{
                    width: wide, height: 36, borderRadius: 6,
                    border: `1px solid ${isPres ? '#00bfff' : isHov ? '#00bfff66' : '#ffffff14'}`,
                    background: isPres ? '#00bfff30' : isHov ? '#00bfff14' : '#ffffff05',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontFamily: '"Courier New",monospace',
                    fontSize: wide > 38 ? 8 : 11,
                    color: isPres ? '#00bfff' : isHov ? '#00bfff' : '#ffffff66',
                    letterSpacing: wide > 38 ? '0.18em' : 0,
                    cursor: 'pointer',
                    transition: 'all 0.07s',
                    boxShadow: isPres ? '0 0 14px #00bfff55' : isHov ? '0 0 7px #00bfff28' : 'none',
                    transform: isPres ? 'scale(0.92)' : 'scale(1)',
                    pointerEvents: 'auto', userSelect: 'none' as const,
                  }}
                >
                  {key}
                </div>
              );
            })}
          </div>
        ))}
      </div>

      <style>{`
        @keyframes blink { 0%,100%{opacity:1} 50%{opacity:0} }
      `}</style>
    </FloatingPanel>
  );
}
