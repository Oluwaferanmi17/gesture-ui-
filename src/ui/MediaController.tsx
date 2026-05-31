import { useEffect, useRef, useState } from 'react';
import { FloatingPanel } from './FloatingPanel';
import { useGestureStore } from '../store/gestureStore';

const TRACKS = [
  { title: 'Neon Pulse',     artist: 'VECTOR',    dur: 214 },
  { title: 'Deep Frequency', artist: 'AXON',      dur: 187 },
  { title: 'Ghost Signal',   artist: 'NULL/VOID', dur: 263 },
  { title: 'Hologram Rain',  artist: 'CIPHER',    dur: 198 },
];

const fmt = (s: number) =>
  `${String(Math.floor(s / 60)).padStart(2,'0')}:${String(s % 60).padStart(2,'0')}`;

export function MediaController({ onClose }: { onClose: () => void }) {
  const [idx, setIdx]         = useState(0);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [volume, setVolume]   = useState(0.7);

  const gRef      = useRef(useGestureStore.getState());
  const prevGest  = useRef('none');
  const timerRef  = useRef(0);
  const rafRef    = useRef(0);

  useEffect(() => useGestureStore.subscribe(s => { gRef.current = s; }), []);

  useEffect(() => {
    const tick = () => {
      rafRef.current = requestAnimationFrame(tick);
      const { gesture, cursorPosition } = gRef.current;

      if (gesture === 'point') {
        const vol = (cursorPosition.x - 0.3) / 0.4;
        if (vol >= 0 && vol <= 1) setVolume(Math.min(1, Math.max(0, vol)));
      }

      if (gesture !== prevGest.current) {
        if (gesture === 'pinch' && cursorPosition.x > 0.3 && cursorPosition.x < 0.7)
          setPlaying(p => !p);
        if (gesture === 'swipe_right') { setIdx(i => (i + 1) % TRACKS.length); setProgress(0); }
        if (gesture === 'swipe_left')  { setIdx(i => (i - 1 + TRACKS.length) % TRACKS.length); setProgress(0); }
        if (gesture === 'fist') onClose();
        prevGest.current = gesture;
      }
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [onClose]);

  useEffect(() => {
    if (!playing) return;
    const dur = TRACKS[idx].dur;
    timerRef.current = window.setInterval(() => {
      setProgress(p => {
        if (p >= 1) { setIdx(i => (i + 1) % TRACKS.length); return 0; }
        return p + 1 / dur;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [playing, idx]);

  const track   = TRACKS[idx];
  const elapsed = Math.floor(progress * track.dur);

  return (
    <FloatingPanel title="MEDIA CONTROL" accentColor="#ff4aff" onClose={onClose}>
      {/* Art + track info */}
      <div style={{ textAlign: 'center', marginBottom: 20 }}>
        <div style={{ width: 72, height: 72, margin: '0 auto 14px', position: 'relative' }}>
          <div style={{
            position: 'absolute', inset: 0,
            clipPath: 'polygon(50% 0%,93% 25%,93% 75%,50% 100%,7% 75%,7% 25%)',
            background: 'linear-gradient(135deg,#ff4aff22,#00ffe022)',
            animation: playing ? 'spin 7s linear infinite' : 'none',
          }} />
          <div style={{
            position: 'absolute', inset: 8,
            clipPath: 'polygon(50% 0%,93% 25%,93% 75%,50% 100%,7% 75%,7% 25%)',
            background: '#020510',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 18,
          }}>♪</div>
        </div>
        <div style={{ fontFamily: '"Courier New",monospace', fontSize: 14, fontWeight: 700, color: '#fff', letterSpacing: '0.06em' }}>
          {track.title}
        </div>
        <div style={{ fontFamily: 'monospace', fontSize: 10, color: '#ffffff44', marginTop: 3, letterSpacing: '0.2em' }}>
          {track.artist}
        </div>
      </div>

      {/* Progress */}
      <div style={{ marginBottom: 16 }}>
        <div style={{ height: 3, background: '#ffffff10', borderRadius: 2, overflow: 'hidden' }}>
          <div style={{
            height: '100%', width: `${progress * 100}%`,
            background: 'linear-gradient(90deg,#ff4aff,#00ffe0)',
            boxShadow: '0 0 8px #ff4aff',
            transition: 'width 0.8s linear',
          }} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 5, fontFamily: 'monospace', fontSize: 9, color: '#ffffff33' }}>
          <span>{fmt(elapsed)}</span><span>{fmt(track.dur)}</span>
        </div>
      </div>

      {/* Controls */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 22, marginBottom: 18 }}>
        {[
          { icon: '⏮', hint: 'SWIPE ←', size: 36 },
          { icon: playing ? '⏸' : '▶', hint: 'PINCH', size: 50, active: playing },
          { icon: '⏭', hint: 'SWIPE →', size: 36 },
        ].map(({ icon, hint, size, active }) => (
          <div key={hint} style={{ textAlign: 'center' }}>
            <div style={{
              width: size, height: size, borderRadius: '50%',
              border: `1.5px solid ${active ? '#ff4aff' : '#ff4aff44'}`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: size * 0.38, color: active ? '#ff4aff' : '#ff4aff66',
              boxShadow: active ? '0 0 18px #ff4aff55' : 'none',
              transition: 'all 0.18s',
            }}>{icon}</div>
            <div style={{ fontFamily: 'monospace', fontSize: 8, color: '#ff4aff44', marginTop: 4, letterSpacing: '0.15em' }}>{hint}</div>
          </div>
        ))}
      </div>

      {/* Volume */}
      <div style={{ marginBottom: 18 }}>
        <div style={{ fontFamily: 'monospace', fontSize: 8, color: '#ffffff28', letterSpacing: '0.2em', marginBottom: 6 }}>
          VOL — POINT TO ADJUST
        </div>
        <div style={{ height: 3, background: '#ffffff10', borderRadius: 2, overflow: 'hidden' }}>
          <div style={{ height: '100%', width: `${volume * 100}%`, background: '#ff4aff', transition: 'width 0.1s' }} />
        </div>
      </div>

      {/* Track list */}
      {TRACKS.map((t, i) => (
        <div key={t.title} style={{
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          padding: '7px 0', borderBottom: '1px solid #ffffff07',
          opacity: i === idx ? 1 : 0.38, transition: 'opacity 0.2s',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {i === idx && playing && (
              <div style={{ display: 'flex', gap: 2, alignItems: 'flex-end', height: 12 }}>
                {[1, 0.55, 0.8].map((h, j) => (
                  <div key={j} style={{
                    width: 3, background: '#ff4aff', borderRadius: 1,
                    height: `${h * 100}%`,
                    animation: `bar${j} 0.55s ease-in-out infinite alternate`,
                  }} />
                ))}
              </div>
            )}
            <span style={{ fontFamily: 'monospace', fontSize: 11, color: i === idx ? '#ff4aff' : '#fff', letterSpacing: '0.04em' }}>
              {t.title}
            </span>
          </div>
          <span style={{ fontFamily: 'monospace', fontSize: 9, color: '#ffffff2a' }}>{fmt(t.dur)}</span>
        </div>
      ))}

      <style>{`
        @keyframes spin { to { transform: rotate(360deg) } }
        @keyframes bar0 { from { height:25% } to { height:100% } }
        @keyframes bar1 { from { height:60% } to { height:35%  } }
        @keyframes bar2 { from { height:80% } to { height:15%  } }
      `}</style>
    </FloatingPanel>
  );
}
