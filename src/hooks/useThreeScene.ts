import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';
import * as THREE from 'three';
import { SceneManager } from '../three/SceneManager';
import { ParticleField } from '../three/ParticleField';
import { NeonTrail } from '../three/NeonTrail';
import { useGestureStore } from '../store/gestureStore';

const TRAIL_COLORS: Record<string, THREE.Color> = {
  none:        new THREE.Color(0x00ffe0),
  point:       new THREE.Color(0x00bfff),
  pinch:       new THREE.Color(0xff4aff),
  open_palm:   new THREE.Color(0xffff00),
  fist:        new THREE.Color(0xff3300),
  swipe_left:  new THREE.Color(0x00ff88),
  swipe_right: new THREE.Color(0xff8800),
};

export function useThreeScene(canvasRef: RefObject<HTMLCanvasElement | null>) {
  const stateRef = useRef(useGestureStore.getState());

  useEffect(() => {
    return useGestureStore.subscribe(s => { stateRef.current = s; });
  }, []);

  useEffect(() => {
    if (!canvasRef.current) return;

    const scene     = new SceneManager(canvasRef.current);
    const particles = new ParticleField(scene.scene);
    const trail     = new NeonTrail(scene.scene);

    const bridge = {
      update(_delta: number, _elapsed: number) {
        const { cursorPosition, gesture } = stateRef.current;
        const { x, y } = cursorPosition;
        particles.setHandPosition(x, y, gesture);
        const color = TRAIL_COLORS[gesture] ?? TRAIL_COLORS.none;
        trail.addPoint(x, y, color);
      },
      dispose() {},
    };

    scene.register(particles);
    scene.register(trail);
    scene.register(bridge);
    scene.start();

    return () => scene.dispose();
  }, [canvasRef]);
}
