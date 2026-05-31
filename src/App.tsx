import { useRef, useEffect, useState, useCallback } from "react";
import { useGesture } from "./hooks/useGesture";
import { useThreeScene } from "./hooks/useThreeScene";
import { useGestureStore } from "./store/gestureStore";
import { GestureCursor } from "./ui/GestureCursor";
import { MediaController } from "./ui/MediaController";
import { SmartHomeDashboard } from "./ui/SmartHomeDashboard";
import { VirtualKeyboard } from "./ui/VirtualKeyboard";

type Panel = "media" | "smarthome" | "keyboard" | null;

const MENU = [
  {
    id: "media" as Panel,
    label: "MEDIA",
    icon: "♪",
    color: "#ff4aff",
    angle: 180,
  },
  {
    id: "smarthome" as Panel,
    label: "HOME",
    icon: "⌂",
    color: "#00ff88",
    angle: 60,
  },
  {
    id: "keyboard" as Panel,
    label: "TYPE",
    icon: "⌨",
    color: "#00bfff",
    angle: 300,
  },
];

// How long (ms) to hover over a menu item before it opens
const DWELL_MS = 900;

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useGesture();
  useThreeScene(canvasRef);

  const [activePanel, setActivePanel] = useState<Panel>(null);
  const [hoveredItem, setHoveredItem] = useState<Panel>(null);
  const [dwellProgress, setDwellProgress] = useState(0); // 0–1

  const isMenuOpen = useGestureStore((s) => s.isMenuOpen);

  // Refs for each menu item DOM element
  const itemRefs = useRef<Map<Panel, HTMLDivElement>>(new Map());
  const gRef = useRef(useGestureStore.getState());
  const prevGest = useRef("none");
  const dwellRef = useRef<{ id: Panel; start: number } | null>(null);
  const rafRef = useRef(0);

  useEffect(
    () =>
      useGestureStore.subscribe((s) => {
        gRef.current = s;
      }),
    [],
  );

  const registerItem = useCallback((id: Panel, el: HTMLDivElement | null) => {
    if (el) itemRefs.current.set(id, el);
    else itemRefs.current.delete(id);
  }, []);

  useEffect(() => {
    if (activePanel) return; // stop loop when panel is open

    const tick = () => {
      rafRef.current = requestAnimationFrame(tick);

      const { gesture, cursorPosition, isMenuOpen } = gRef.current;
      const cx = cursorPosition.x * window.innerWidth;
      const cy = cursorPosition.y * window.innerHeight;

      if (!isMenuOpen) {
        // Reset dwell when menu closes
        dwellRef.current = null;
        setHoveredItem(null);
        setDwellProgress(0);
        prevGest.current = gesture;
        return;
      }

      // ── Hit-test against real DOM rects ──────────────────────
      let hit: Panel = null;
      itemRefs.current.forEach((el, id) => {
        const rect = el.getBoundingClientRect();
        // Generous hit area: expand rect by 20px on each side
        if (
          cx >= rect.left - 20 &&
          cx <= rect.right + 20 &&
          cy >= rect.top - 20 &&
          cy <= rect.bottom + 20
        )
          hit = id;
      });

      setHoveredItem(hit);

      // ── Dwell timer ───────────────────────────────────────────
      if (hit) {
        if (!dwellRef.current || dwellRef.current.id !== hit) {
          // Started hovering a new item
          dwellRef.current = { id: hit, start: performance.now() };
        }
        const elapsed = performance.now() - dwellRef.current.start;
        const progress = Math.min(elapsed / DWELL_MS, 1);
        setDwellProgress(progress);

        if (progress >= 1) {
          // Dwell complete → open panel
          setActivePanel(hit);
          dwellRef.current = null;
          setDwellProgress(0);
          setHoveredItem(null);
        }
      } else {
        dwellRef.current = null;
        setDwellProgress(0);
      }

      // ── Also support pinch to select (for fast users) ─────────
      if (gesture !== prevGest.current) {
        if (gesture === "pinch" && hit) {
          setActivePanel(hit);
          dwellRef.current = null;
          setDwellProgress(0);
          setHoveredItem(null);
        }
        prevGest.current = gesture;
      }
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [activePanel]);

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "#020510",
        overflow: "hidden",
        cursor: "none",
      }}
    >
      {/* Hidden camera feed */}
      <video
        ref={videoRef}
        style={{
          position: "absolute",
          width: 1,
          height: 1,
          opacity: 0,
          pointerEvents: "none",
        }}
        playsInline
        muted
      />

      {/* Three.js canvas */}
      <canvas
        ref={canvasRef}
        style={{ position: "absolute", inset: 0, zIndex: 0 }}
      />

      {/* Radial menu */}
      {isMenuOpen && !activePanel && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            zIndex: 10,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            pointerEvents: "none",
          }}
        >
          {/* Centre instruction */}
          <div
            style={{
              position: "absolute",
              textAlign: "center",
            }}
          >
            <div
              style={{
                fontFamily: "monospace",
                fontSize: 10,
                color: "#ffff0077",
                letterSpacing: "0.25em",
              }}
            >
              OPEN PALM
            </div>
            <div
              style={{
                fontFamily: "monospace",
                fontSize: 8,
                color: "#ffffff33",
                letterSpacing: "0.2em",
                marginTop: 4,
              }}
            >
              HOVER TO SELECT
            </div>
          </div>

          {MENU.map((item, i) => {
            const rad = (item.angle * Math.PI) / 180;
            const r = 130;
            const isHov = hoveredItem === item.id;
            const progress = isHov ? dwellProgress : 0;
            // SVG circle dwell arc
            const radius = 30;
            const circ = 2 * Math.PI * radius;
            const dash = circ * progress;

            return (
              <div
                key={item.id}
                ref={(el) => registerItem(item.id, el)}
                style={{
                  position: "absolute",
                  transform: `translate(${Math.cos(rad) * r}px, ${Math.sin(rad) * r}px)`,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: 8,
                  animation: `menuPop 0.35s cubic-bezier(0.16,1,0.3,1) ${i * 0.07}s both`,
                }}
              >
                {/* Dwell ring SVG — sits behind the icon */}
                <div style={{ position: "relative", width: 64, height: 64 }}>
                  <svg
                    width="64"
                    height="64"
                    style={{
                      position: "absolute",
                      inset: 0,
                      transform: "rotate(-90deg)",
                    }}
                  >
                    {/* Track */}
                    <circle
                      cx="32"
                      cy="32"
                      r={radius}
                      fill="none"
                      stroke={`${item.color}22`}
                      strokeWidth="3"
                    />
                    {/* Progress arc */}
                    <circle
                      cx="32"
                      cy="32"
                      r={radius}
                      fill="none"
                      stroke={item.color}
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeDasharray={`${dash} ${circ}`}
                      style={{
                        transition: "stroke-dasharray 0.05s linear",
                        filter: `drop-shadow(0 0 4px ${item.color})`,
                      }}
                    />
                  </svg>

                  {/* Icon button */}
                  <div
                    style={{
                      position: "absolute",
                      inset: 6,
                      borderRadius: "50%",
                      border: `1.5px solid ${isHov ? item.color : item.color + "55"}`,
                      background: isHov ? `${item.color}22` : `${item.color}0a`,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 22,
                      color: item.color,
                      boxShadow: isHov
                        ? `0 0 28px ${item.color}88, 0 0 8px ${item.color}`
                        : `0 0 16px ${item.color}33`,
                      transition: "all 0.15s",
                      transform: isHov ? "scale(1.12)" : "scale(1)",
                    }}
                  >
                    {item.icon}
                  </div>
                </div>

                {/* Label */}
                <span
                  style={{
                    fontFamily: "monospace",
                    fontSize: 9,
                    color: isHov ? item.color : item.color + "88",
                    letterSpacing: "0.22em",
                    transition: "color 0.15s",
                    textShadow: isHov ? `0 0 10px ${item.color}` : "none",
                  }}
                >
                  {item.label}
                </span>

                {/* "Hold..." hint when hovering */}
                {isHov && progress < 1 && (
                  <span
                    style={{
                      fontFamily: "monospace",
                      fontSize: 7,
                      color: item.color + "aa",
                      letterSpacing: "0.15em",
                      marginTop: -4,
                      animation: "fadeIn 0.2s ease",
                    }}
                  >
                    HOLD...
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Active panels */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          zIndex: 20,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          pointerEvents: "none",
        }}
      >
        {activePanel === "media" && (
          <MediaController onClose={() => setActivePanel(null)} />
        )}
        {activePanel === "smarthome" && (
          <SmartHomeDashboard onClose={() => setActivePanel(null)} />
        )}
        {activePanel === "keyboard" && (
          <VirtualKeyboard onClose={() => setActivePanel(null)} />
        )}

        {!activePanel && !isMenuOpen && (
          <div style={{ textAlign: "center", pointerEvents: "none" }}>
            <div
              style={{
                fontFamily: '"Courier New",monospace',
                fontSize: 12,
                color: "#00ffe018",
                letterSpacing: "0.35em",
                marginBottom: 8,
              }}
            >
              GESTURE INTERFACE v1
            </div>
            <div
              style={{
                fontFamily: "monospace",
                fontSize: 9,
                color: "#ffffff12",
                letterSpacing: "0.22em",
              }}
            >
              RAISE HAND · OPEN PALM FOR MENU
            </div>
          </div>
        )}
      </div>

      <GestureCursor />

      <style>{`
        @keyframes menuPop {
          from { opacity: 0; transform: translate(0px, 0px) scale(0.5); }
        }
        @keyframes fadeIn { from { opacity: 0 } to { opacity: 1 } }
      `}</style>
    </div>
  );
}
