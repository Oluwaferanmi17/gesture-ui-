import { useEffect, useRef, useState } from 'react';
import { FloatingPanel } from './FloatingPanel';
import { useGestureStore } from '../store/gestureStore';

interface Room { id: string; name: string; lights: boolean; temp: number; brightness: number; }

const INIT: Room[] = [
  { id: 'living',  name: 'Living Room', lights: true,  temp: 22, brightness: 80 },
  { id: 'bedroom', name: 'Bedroom',     lights: false, temp: 20, brightness: 40 },
  { id: 'kitchen', name: 'Kitchen',     lights: true,  temp: 23, brightness: 100 },
  { id: 'office',  name: 'Office',      lights: true,  temp: 21, brightness: 60 },
];

export function SmartHomeDashboard({ onClose }: { onClose: () => void }) {
  const [rooms, setRooms]         = useState<Room[]>(INIT);
  const [hovered, setHovered]     = useState<string | null>(null);
  const [globalTemp, setGlobalTemp] = useState(21);
  const [gestureLabel, setGestureLabel] = useState('NONE');

  const gRef     = useRef(useGestureStore.getState());
  const prevGest = useRef('none');
  const rafRef   = useRef(0);

  useEffect(() => useGestureStore.subscribe(s => { gRef.current = s; }), []);

  useEffect(() => {
    // Rough screen zones for 4 room cards (centered panel ~480px wide)
    const ZONES = [
      { id: 'living',  xMin: 0.1,  xMax: 0.48, yMin: 0.28, yMax: 0.52 },
      { id: 'bedroom', xMin: 0.52, xMax: 0.9,  yMin: 0.28, yMax: 0.52 },
      { id: 'kitchen', xMin: 0.1,  xMax: 0.48, yMin: 0.54, yMax: 0.78 },
      { id: 'office',  xMin: 0.52, xMax: 0.9,  yMin: 0.54, yMax: 0.78 },
    ];

    const tick = () => {
      rafRef.current = requestAnimationFrame(tick);
      const { gesture, cursorPosition } = gRef.current;
      const { x, y } = cursorPosition;
      setGestureLabel(gesture.toUpperCase().replace('_', ' '));

      const hit = ZONES.find(z => x >= z.xMin && x <= z.xMax && y >= z.yMin && y <= z.yMax);
      setHovered(hit?.id ?? null);

      if (gesture !== prevGest.current) {
        if (gesture === 'pinch' && hit) {
          setRooms(prev => prev.map(r => r.id === hit.id ? { ...r, lights: !r.lights } : r));
        }
        if (gesture === 'swipe_right') setGlobalTemp(t => Math.min(30, t + 1));
        if (gesture === 'swipe_left')  setGlobalTemp(t => Math.max(16, t - 1));
        if (gesture === 'fist') onClose();
        prevGest.current = gesture;
      }
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [onClose]);

  const onLights = rooms.filter(r => r.lights).length;

  return (
    <FloatingPanel title="SMART HOME" accentColor="#00ff88" onClose={onClose} width={480}>
      {/* Status bar */}
      <div style={{ display: 'flex', gap: 14, marginBottom: 18, padding: '9px 12px', background: '#00ff8808', border: '1px solid #00ff8820', borderRadius: 10 }}>
        {[
          { label: 'LIGHTS ON', value: `${onLights}/${rooms.length}`, color: '#00ff88' },
          { label: 'TEMP',      value: `${globalTemp}°C`,             color: '#00bfff' },
          { label: 'GESTURE',   value: gestureLabel,                   color: '#ffff00' },
        ].map(({ label, value, color }) => (
          <div key={label} style={{ flex: 1 }}>
            <div style={{ fontFamily: 'monospace', fontSize: 8, color: '#ffffff28', letterSpacing: '0.15em', marginBottom: 3 }}>{label}</div>
            <div style={{ fontFamily: 'monospace', fontSize: 13, color, fontWeight: 700 }}>{value}</div>
          </div>
        ))}
      </div>

      {/* Rooms */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        {rooms.map(room => {
          const isHov = hovered === room.id;
          const c     = room.lights ? '#00ff88' : '#ffffff18';
          return (
            <div key={room.id} onClick={() => setRooms(prev => prev.map(r => r.id === room.id ? { ...r, lights: !r.lights } : r))} style={{
              padding: '13px 14px', borderRadius: 11,
              background: isHov ? '#00ff8810' : room.lights ? '#00ff8806' : '#ffffff03',
              border: `1px solid ${isHov ? '#00ff8855' : room.lights ? '#00ff8820' : '#ffffff0d'}`,
              cursor: 'pointer',
              transition: 'all 0.18s',
              boxShadow: isHov ? '0 0 18px #00ff8818' : 'none',
              pointerEvents: 'auto',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                <div style={{
                  width: 30, height: 30, borderRadius: 8,
                  background: room.lights ? `${c}20` : '#ffffff07',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 15, transition: 'all 0.25s',
                  boxShadow: room.lights ? `0 0 10px ${c}44` : 'none',
                }}>💡</div>
                <div>
                  <div style={{ fontFamily: 'monospace', fontSize: 11, color: room.lights ? '#fff' : '#ffffff44', letterSpacing: '0.04em' }}>{room.name}</div>
                  <div style={{ fontFamily: 'monospace', fontSize: 9, color: room.lights ? c : '#ffffff18', marginTop: 2, letterSpacing: '0.1em' }}>
                    {room.lights ? 'ON' : 'OFF'}
                  </div>
                </div>
              </div>
              {room.lights && (
                <div style={{ height: 2, background: '#ffffff0d', borderRadius: 1, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${room.brightness}%`, background: c, boxShadow: `0 0 5px ${c}` }} />
                </div>
              )}
              {isHov && (
                <div style={{ fontFamily: 'monospace', fontSize: 8, color: '#00ff88', letterSpacing: '0.18em', marginTop: 7, animation: 'fadeIn 0.2s ease' }}>
                  PINCH TO TOGGLE
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Temp */}
      <div style={{ marginTop: 18 }}>
        <div style={{ fontFamily: 'monospace', fontSize: 8, color: '#ffffff28', letterSpacing: '0.2em', marginBottom: 8 }}>
          TEMPERATURE — SWIPE TO ADJUST
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontFamily: 'monospace', fontSize: 9, color: '#ffffff28' }}>16°</span>
          <div style={{ flex: 1, height: 4, background: '#ffffff0d', borderRadius: 2, overflow: 'hidden' }}>
            <div style={{ height: '100%', width: `${((globalTemp - 16) / 14) * 100}%`, background: 'linear-gradient(90deg,#00bfff,#ff8800)', transition: 'width 0.3s' }} />
          </div>
          <span style={{ fontFamily: 'monospace', fontSize: 9, color: '#ffffff28' }}>30°</span>
          <span style={{ fontFamily: 'monospace', fontSize: 14, color: '#00bfff', minWidth: 38, textAlign: 'right' as const }}>{globalTemp}°</span>
        </div>
      </div>
    </FloatingPanel>
  );
}
