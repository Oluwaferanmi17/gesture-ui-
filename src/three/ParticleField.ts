import * as THREE from "three";
import type { Updatable } from "./SceneManager";
import type { GestureType } from "../gesture/gestureTypes";

const GESTURE_COLORS: Record<string, THREE.Color> = {
  none: new THREE.Color(0x00ffe0),
  point: new THREE.Color(0x00bfff),
  pinch: new THREE.Color(0xff4aff),
  open_palm: new THREE.Color(0xffff00),
  fist: new THREE.Color(0xff3300),
  swipe_left: new THREE.Color(0x00ff88),
  swipe_right: new THREE.Color(0xff8800),
};

const COUNT = 2500;

export class ParticleField implements Updatable {
  private geometry: THREE.BufferGeometry;
  private material: THREE.ShaderMaterial;
  private points: THREE.Points;
  private scene: THREE.Scene;
  private base: Float32Array;
  private current: Float32Array;
  private handWorld = new THREE.Vector3(999, 999, 0);
  private targetColor = new THREE.Color(0x00ffe0);
  private currentColor = new THREE.Color(0x00ffe0);

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.base = new Float32Array(COUNT * 3);
    this.current = new Float32Array(COUNT * 3);

    for (let i = 0; i < COUNT; i++) {
      const x = (Math.random() - 0.5) * 10;
      const y = (Math.random() - 0.5) * 7;
      const z = (Math.random() - 0.5) * 6;
      this.base[i * 3] = this.current[i * 3] = x;
      this.base[i * 3 + 1] = this.current[i * 3 + 1] = y;
      this.base[i * 3 + 2] = this.current[i * 3 + 2] = z;
    }

    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute(
      "position",
      new THREE.BufferAttribute(this.current, 3),
    );

    this.material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: this.currentColor },
        uSize: { value: 2.8 },
      },
      vertexShader: `
        uniform float uTime;
        uniform float uSize;
        void main() {
          vec3 pos = position;
          float id = float(gl_VertexID);
          pos.x += sin(uTime * 0.4 + id * 0.09) * 0.015;
          pos.y += cos(uTime * 0.35 + id * 0.11) * 0.015;
          vec4 mv = modelViewMatrix * vec4(pos, 1.0);
          gl_Position  = projectionMatrix * mv;
float rawSize = uSize * (60.0 / -mv.z);
gl_PointSize  = clamp(rawSize, 0.5, 4.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        void main() {
          float d = distance(gl_PointCoord, vec2(0.5));
          if (d > 0.5) discard;
          float a = smoothstep(0.5, 0.1, d) * 0.18;
          gl_FragColor = vec4(uColor, a);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.points = new THREE.Points(this.geometry, this.material);
    this.scene.add(this.points);
  }

  setHandPosition(nx: number, ny: number, gesture: GestureType) {
    this.handWorld.set((nx - 0.5) * 10, -(ny - 0.5) * 7, 0);
    this.targetColor.copy(GESTURE_COLORS[gesture] ?? GESTURE_COLORS.none);
  }

  update(delta: number, elapsed: number) {
    this.currentColor.lerp(this.targetColor, delta * 4);
    this.material.uniforms.uColor.value = this.currentColor;
    this.material.uniforms.uTime.value = elapsed;

    const R = 1.4;
    const RS = 0.9;
    const RT = 3.5;

    for (let i = 0; i < COUNT; i++) {
      const ix = i * 3,
        iy = i * 3 + 1;
      const px = this.current[ix],
        py = this.current[iy];
      const dx = px - this.handWorld.x;
      const dy = py - this.handWorld.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist < R && dist > 0.001) {
        const f = (1 - dist / R) * RS;
        this.current[ix] += (dx / dist) * f * delta;
        this.current[iy] += (dy / dist) * f * delta;
      }
      this.current[ix] += (this.base[ix] - px) * RT * delta;
      this.current[iy] += (this.base[iy] - py) * RT * delta;
    }

    (this.geometry.attributes.position as THREE.BufferAttribute).needsUpdate =
      true;
  }

  dispose() {
    this.scene.remove(this.points);
    this.geometry.dispose();
    this.material.dispose();
  }
}
