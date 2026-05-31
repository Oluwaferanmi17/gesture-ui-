import * as THREE from 'three';
import type { Updatable } from './SceneManager';

const TRAIL = 50;

export class NeonTrail implements Updatable {
  private scene:    THREE.Scene;
  private geometry: THREE.BufferGeometry;
  private material: THREE.ShaderMaterial;
  private line:     THREE.Line;
  private positions: Float32Array;
  private alphas:    Float32Array;
  private head = 0;
  private color = new THREE.Color(0x00ffe0);

  constructor(scene: THREE.Scene) {
    this.scene     = scene;
    this.positions = new Float32Array(TRAIL * 3).fill(0);
    this.alphas    = new Float32Array(TRAIL).fill(0);

    this.geometry  = new THREE.BufferGeometry();
    this.geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    this.geometry.setAttribute('alpha',    new THREE.BufferAttribute(this.alphas,    1));

    this.material = new THREE.ShaderMaterial({
      uniforms: { uColor: { value: this.color } },
      vertexShader: `
        attribute float alpha;
        varying   float vAlpha;
        void main() {
          vAlpha      = alpha;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3  uColor;
        varying float vAlpha;
        void main() { gl_FragColor = vec4(uColor, vAlpha); }
      `,
      transparent: true,
      depthWrite:  false,
      blending:    THREE.AdditiveBlending,
    });

    this.line = new THREE.Line(this.geometry, this.material);
    this.scene.add(this.line);
  }

  addPoint(nx: number, ny: number, color: THREE.Color) {
    this.color.copy(color);
    this.material.uniforms.uColor.value = this.color;
    const i = this.head * 3;
    this.positions[i]   = (nx - 0.5) * 10;
    this.positions[i+1] = -(ny - 0.5) * 7;
    this.positions[i+2] = 0.2;
    this.alphas[this.head] = 1.0;
    this.head = (this.head + 1) % TRAIL;
  }

  update(delta: number, _elapsed: number) {
    for (let i = 0; i < TRAIL; i++) {
      this.alphas[i] = Math.max(0, this.alphas[i] - 3.0 * delta);
    }
    (this.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (this.geometry.attributes.alpha    as THREE.BufferAttribute).needsUpdate = true;
  }

  dispose() {
    this.scene.remove(this.line);
    this.geometry.dispose();
    this.material.dispose();
  }
}
