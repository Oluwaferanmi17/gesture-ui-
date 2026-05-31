import { classifyGesture, getPinchDistance, detectSwipe } from './GestureClassifier';
import type { HandState, GestureType } from './gestureTypes';

type GestureCallback = (state: HandState) => void;

// MediaPipe loads via CDN <script> tags → available as window globals
declare const Hands: any;
declare const Camera: any;

function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) { resolve(); return; }
    const s = document.createElement('script');
    s.src = src; s.crossOrigin = 'anonymous';
    s.onload = () => resolve();
    s.onerror = () => reject(new Error(`Failed to load ${src}`));
    document.head.appendChild(s);
  });
}

async function loadMediaPipe() {
  const base = 'https://cdn.jsdelivr.net/npm';
  await loadScript(`${base}/@mediapipe/hands@0.4.1675469240/hands.js`);
  await loadScript(`${base}/@mediapipe/camera_utils@0.3.1675466862/camera_utils.js`);
}

export class GestureEngine {
  private hands: any = null;
  private camera: any = null;
  private videoEl: HTMLVideoElement;
  private callback: GestureCallback;
  private smoothedPos  = { x: 0.5, y: 0.5 };
  private prevPos      = { x: 0.5, y: 0.5 };
  private lastSwipe    = 0;

  constructor(videoEl: HTMLVideoElement, callback: GestureCallback) {
    this.videoEl  = videoEl;
    this.callback = callback;
  }

  async start() {
    await loadMediaPipe();

    this.hands = new Hands({
      locateFile: (f: string) =>
        `https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1675469240/${f}`,
    });

    this.hands.setOptions({
      maxNumHands: 1,
      modelComplexity: 1,
      minDetectionConfidence: 0.7,
      minTrackingConfidence: 0.7,
    });

    this.hands.onResults(this.onResults.bind(this));

    this.camera = new Camera(this.videoEl, {
      onFrame: async () => {
        if (this.hands) await this.hands.send({ image: this.videoEl });
      },
      width: 640,
      height: 480,
    });

    await this.camera.start();
  }

  stop() {
    this.camera?.stop();
    this.hands?.close();
  }

  private onResults(results: any) {
    if (!results.multiHandLandmarks?.length) {
      this.callback({
        landmarks: [], gesture: 'none',
        position: this.smoothedPos,
        pinchDistance: 1, velocity: { x: 0, y: 0 },
      });
      return;
    }

    const lm  = results.multiHandLandmarks[0];
    const raw = lm[8]; // index tip

    const LERP = 0.35;
    this.smoothedPos = {
      x: this.smoothedPos.x + ((1 - raw.x) - this.smoothedPos.x) * LERP,
      y: this.smoothedPos.y + (raw.y       - this.smoothedPos.y) * LERP,
    };

    const velocity = {
      x: this.smoothedPos.x - this.prevPos.x,
      y: this.smoothedPos.y - this.prevPos.y,
    };
    this.prevPos = { ...this.smoothedPos };

    const mapped: { x: number; y: number; z: number }[] =
      lm.map((p: any) => ({ x: p.x, y: p.y, z: p.z }));

    let gesture: GestureType = classifyGesture(mapped);

    if (gesture === 'point') {
      const now = Date.now();
      const swipe = detectSwipe(velocity, gesture);
      if (swipe !== gesture && now - this.lastSwipe > 800) {
        gesture = swipe;
        this.lastSwipe = now;
      }
    }

    this.callback({
      landmarks: mapped, gesture,
      position: this.smoothedPos,
      pinchDistance: getPinchDistance(mapped),
      velocity,
    });
  }
}
