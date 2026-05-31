import * as THREE from "three";

export interface Updatable {
  update(delta: number, elapsed: number): void;
  dispose(): void;
}

export class SceneManager {
  public renderer: THREE.WebGLRenderer;
  public scene: THREE.Scene;
  public camera: THREE.PerspectiveCamera;

  private animationId = 0;
  private updatables = new Set<Updatable>();
  private startTime = 0;
  private lastTime = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setClearColor(0x000000, 0);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      75,
      window.innerWidth / window.innerHeight,
      0.1,
      1000,
    );
    this.camera.position.set(0, 0, 7);

    window.addEventListener("resize", this.onResize);
  }

  register(u: Updatable) {
    this.updatables.add(u);
  }
  unregister(u: Updatable) {
    this.updatables.delete(u);
  }

  start() {
    this.startTime = this.lastTime = performance.now();
    this.animate();
  }

  stop() {
    cancelAnimationFrame(this.animationId);
  }

  dispose() {
    this.stop();
    this.updatables.forEach((u) => u.dispose());
    this.updatables.clear();
    this.renderer.dispose();
    window.removeEventListener("resize", this.onResize);
  }

  private animate = () => {
    this.animationId = requestAnimationFrame(this.animate);
    const now = performance.now();
    const delta = Math.min((now - this.lastTime) / 1000, 0.1); // cap at 100ms
    const elapsed = (now - this.startTime) / 1000;
    this.lastTime = now;
    this.updatables.forEach((u) => u.update(delta, elapsed));
    this.renderer.render(this.scene, this.camera);
  };

  private onResize = () => {
    const w = window.innerWidth,
      h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  };
}
