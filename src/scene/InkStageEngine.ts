import * as THREE from 'three';
import { createInkDioramaTextures, type InkDioramaTextures } from './inkPainter';
import {
  DIORAMA_FRAGMENT_SHADER,
  DIORAMA_VERTEX_SHADER,
  OCEAN_FRAGMENT_SHADER,
  OCEAN_VERTEX_SHADER,
  SKY_FRAGMENT_SHADER,
  SKY_VERTEX_SHADER,
  WEATHER_FRAGMENT_SHADER,
  WEATHER_VERTEX_SHADER,
} from './shaders';

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function bellCurve(x: number, start: number, peakIn: number, peakOut: number, end: number): number {
  return smoothstep(start, peakIn, x) * (1 - smoothstep(peakOut, end, x));
}

export interface StageState {
  scrollProgress: number;
  calmMotion: boolean;
}

interface DioramaLayer {
  mesh: THREE.Mesh;
  material: THREE.ShaderMaterial;
  basePos: THREE.Vector3;
}

export class InkStageEngine {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly textures: InkDioramaTextures;
  private readonly skyMaterial: THREE.ShaderMaterial;
  private readonly oceanMaterial: THREE.ShaderMaterial;
  private readonly weatherMaterial: THREE.ShaderMaterial;
  private readonly layers: Record<string, DioramaLayer>;
  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly materials: THREE.Material[] = [];

  private rafId = 0;
  private elapsed = 0;
  private lastTimestamp = 0;
  private targetScroll = 0;
  private smoothScroll = 0;
  private calmMotion = false;
  private pointerX = 0;
  private pointerY = 0;
  private smoothPointerX = 0;
  private smoothPointerY = 0;
  private lightningEnergy = 0;
  private nextLightningAt = 2.8;
  private rippleTime = 99;
  private bellPulse = 0;
  private disposed = false;

  constructor(private readonly container: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });

    const isMobile = window.innerWidth < 768;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      46,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      120,
    );
    this.camera.position.set(0, 2.2, 8.5);

    this.textures = createInkDioramaTextures();

    // 1. Atmospheric sumi-e ink-wash sky backdrop
    const skyGeo = new THREE.PlaneGeometry(86, 52, 1, 1);
    this.skyMaterial = new THREE.ShaderMaterial({
      vertexShader: SKY_VERTEX_SHADER,
      fragmentShader: SKY_FRAGMENT_SHADER,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uScroll: { value: 0 },
        uStorm: { value: 0 },
        uUnderwater: { value: 0 },
        uDawn: { value: 0 },
        uLightning: { value: 0 },
      },
    });
    const skyMesh = new THREE.Mesh(skyGeo, this.skyMaterial);
    skyMesh.position.set(0, 5.5, -34);
    this.scene.add(skyMesh);
    this.geometries.push(skyGeo);
    this.materials.push(this.skyMaterial);

    // 2. High-subdivision smooth organic ocean mesh (zero low-poly facets)
    const oceanSegs = isMobile ? 110 : 180;
    const oceanGeo = new THREE.PlaneGeometry(54, 48, oceanSegs, oceanSegs);
    oceanGeo.rotateX(-Math.PI / 2);
    this.oceanMaterial = new THREE.ShaderMaterial({
      vertexShader: OCEAN_VERTEX_SHADER,
      fragmentShader: OCEAN_FRAGMENT_SHADER,
      transparent: true,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uWaveAmp: { value: 0.35 },
        uCalm: { value: 0 },
        uStorm: { value: 0 },
        uUnderwater: { value: 0 },
        uDawn: { value: 0 },
        uLightning: { value: 0 },
        uBellGlow: { value: 0 },
        uRippleTime: { value: 99 },
        uRippleCenter: { value: new THREE.Vector2(0, -4.5) },
        uCameraPos: { value: new THREE.Vector3() },
      },
    });
    const oceanMesh = new THREE.Mesh(oceanGeo, this.oceanMaterial);
    oceanMesh.position.set(0, -0.45, -8);
    this.scene.add(oceanMesh);
    this.geometries.push(oceanGeo);
    this.materials.push(this.oceanMaterial);

    // 3. Staggered 3D sumi-e ink-brush diorama layers
    this.layers = {
      horizon: this.createDioramaLayer(this.textures.volcanicHorizon, 38, 16.5, new THREE.Vector3(0, 3.6, -24), 0.04),
      clouds: this.createDioramaLayer(this.textures.stormClouds, 36, 17, new THREE.Vector3(0, 7.2, -19), 0.28),
      jetty: this.createDioramaLayer(this.textures.woodenJetty, 13.5, 9.5, new THREE.Vector3(4.1, 1.35, -3.2), 0.03),
      boat: this.createDioramaLayer(this.textures.outriggerBoat, 11.4, 7.8, new THREE.Vector3(-0.3, 1.45, -4.6), 0.14),
      kelp: this.createDioramaLayer(this.textures.kelpForest, 18.5, 12.2, new THREE.Vector3(0, -3.6, -6.4), 0.24),
      bell: this.createDioramaLayer(this.textures.bronzeBell, 7.2, 7.2, new THREE.Vector3(0.2, -3.85, -4.4), 0.02),
      birds: this.createDioramaLayer(this.textures.dawnSeabirds, 24, 11.5, new THREE.Vector3(0.5, 4.4, -14.5), 0.12),
    };

    // 4. 3D slanted monsoon rain & submerged sediment particle field
    const count = isMobile ? 420 : 880;
    const positions = new Float32Array(count * 3);
    const scales = new Float32Array(count);
    const phases = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 26;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 16;
      positions[i * 3 + 2] = -18 + Math.random() * 24;
      scales[i] = 0.55 + Math.random() * 1.15;
      phases[i] = Math.random();
    }
    const weatherGeo = new THREE.BufferGeometry();
    weatherGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    weatherGeo.setAttribute('aScale', new THREE.BufferAttribute(scales, 1));
    weatherGeo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    this.weatherMaterial = new THREE.ShaderMaterial({
      vertexShader: WEATHER_VERTEX_SHADER,
      fragmentShader: WEATHER_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uStorm: { value: 0 },
        uUnderwater: { value: 0 },
        uCalm: { value: 0 },
      },
    });
    const weatherPoints = new THREE.Points(weatherGeo, this.weatherMaterial);
    this.scene.add(weatherPoints);
    this.geometries.push(weatherGeo);
    this.materials.push(this.weatherMaterial);

    window.addEventListener('resize', this.handleResize);
    window.addEventListener('pointermove', this.handlePointerMove, { passive: true });

    this.lastTimestamp = performance.now();
    this.loop(this.lastTimestamp);
  }

  private createDioramaLayer(
    texture: THREE.CanvasTexture,
    width: number,
    height: number,
    basePos: THREE.Vector3,
    sway: number,
  ): DioramaLayer {
    const geo = new THREE.PlaneGeometry(width, height, 18, 12);
    const mat = new THREE.ShaderMaterial({
      vertexShader: DIORAMA_VERTEX_SHADER,
      fragmentShader: DIORAMA_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uMap: { value: texture },
        uTime: { value: 0 },
        uSway: { value: sway },
        uCalm: { value: 0 },
        uOpacity: { value: 0 },
        uLightning: { value: 0 },
        uDawn: { value: 0 },
        uTintWarmth: { value: 0 },
        uPulse: { value: 0 },
      },
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(basePos);
    this.scene.add(mesh);
    this.geometries.push(geo);
    this.materials.push(mat);
    return { mesh, material: mat, basePos };
  }

  public setState(state: StageState): void {
    this.targetScroll = clamp01(state.scrollProgress);
    this.calmMotion = state.calmMotion;
  }

  public triggerBellStrike(): void {
    this.rippleTime = 0.001;
    this.bellPulse = 1.0;
  }

  private readonly handleResize = (): void => {
    if (this.disposed) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  private readonly handlePointerMove = (event: PointerEvent): void => {
    if (this.calmMotion) return;
    this.pointerX = (event.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
    this.pointerY = (event.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
  };

  private readonly loop = (timestamp: number): void => {
    if (this.disposed) return;
    this.rafId = window.requestAnimationFrame(this.loop);

    const dt = Math.min(0.05, Math.max(0.001, (timestamp - this.lastTimestamp) / 1000));
    this.lastTimestamp = timestamp;
    this.elapsed += dt;

    // Smooth scroll & pointer damping
    const lerpSpeed = this.calmMotion ? 10 : 5.5;
    this.smoothScroll += (this.targetScroll - this.smoothScroll) * Math.min(1, dt * lerpSpeed);
    const targetPX = this.calmMotion ? 0 : this.pointerX;
    const targetPY = this.calmMotion ? 0 : this.pointerY;
    this.smoothPointerX += (targetPX - this.smoothPointerX) * Math.min(1, dt * 3.5);
    this.smoothPointerY += (targetPY - this.smoothPointerY) * Math.min(1, dt * 3.5);

    const p = this.smoothScroll;

    // Narrative climate curves across 5 chapters (0..1)
    const storm = bellCurve(p, 0.16, 0.30, 0.44, 0.56);
    const underwater = bellCurve(p, 0.45, 0.56, 0.76, 0.87);
    const bellFocus = bellCurve(p, 0.54, 0.65, 0.80, 0.89);
    const dawn = smoothstep(0.77, 0.93, p);

    // Occasional monsoon lightning flashes in Chapter II (suppressed in calm mode)
    if (!this.calmMotion && storm > 0.45 && this.elapsed >= this.nextLightningAt) {
      this.lightningEnergy = 0.95;
      this.nextLightningAt = this.elapsed + 3.2 + Math.random() * 4.5;
    }
    this.lightningEnergy = Math.max(0, this.lightningEnergy - dt * 2.6);

    // Interactive bell shockwave & resonance pulse
    if (this.rippleTime < 6.5) {
      this.rippleTime += dt;
    }
    this.bellPulse = Math.max(0, this.bellPulse - dt * 0.75);

    const calmVal = this.calmMotion ? 1 : 0;

    // Choreographed 3D camera journey
    const baseY = 2.15 + storm * 0.45 - underwater * 6.05 + dawn * 0.65;
    const baseZ = 8.8 - p * 3.2 - bellFocus * 1.4 + dawn * 2.2;
    const swellMotion = this.calmMotion ? 0 : 1;

    const pitchSway = (Math.sin(this.elapsed * 1.15) * 0.18 + Math.cos(this.elapsed * 2.1) * 0.12) * storm * swellMotion;
    const rollSway = Math.sin(this.elapsed * 0.92) * 0.085 * storm * swellMotion;

    this.camera.position.set(
      this.smoothPointerX * 0.65 + Math.sin(this.elapsed * 0.55) * 0.25 * storm * swellMotion,
      baseY + pitchSway - this.smoothPointerY * 0.35,
      baseZ,
    );
    this.camera.lookAt(
      this.smoothPointerX * 0.25,
      baseY - 0.55 - underwater * 0.25 + dawn * 0.35,
      -8.5,
    );
    this.camera.rotation.z += rollSway;

    // Update sky uniforms
    this.skyMaterial.uniforms.uTime.value = this.elapsed;
    this.skyMaterial.uniforms.uScroll.value = p;
    this.skyMaterial.uniforms.uStorm.value = storm;
    this.skyMaterial.uniforms.uUnderwater.value = underwater;
    this.skyMaterial.uniforms.uDawn.value = dawn;
    this.skyMaterial.uniforms.uLightning.value = this.lightningEnergy;

    // Update ocean uniforms
    this.oceanMaterial.uniforms.uTime.value = this.elapsed;
    this.oceanMaterial.uniforms.uWaveAmp.value = 0.28 + storm * 1.42 - underwater * 0.18 - dawn * 0.08;
    this.oceanMaterial.uniforms.uCalm.value = calmVal;
    this.oceanMaterial.uniforms.uStorm.value = storm;
    this.oceanMaterial.uniforms.uUnderwater.value = underwater;
    this.oceanMaterial.uniforms.uDawn.value = dawn;
    this.oceanMaterial.uniforms.uLightning.value = this.lightningEnergy;
    this.oceanMaterial.uniforms.uBellGlow.value = bellFocus * (0.65 + this.bellPulse * 0.85);
    this.oceanMaterial.uniforms.uRippleTime.value = this.rippleTime;
    this.oceanMaterial.uniforms.uCameraPos.value.copy(this.camera.position);

    // Update weather particle uniforms
    this.weatherMaterial.uniforms.uTime.value = this.elapsed;
    this.weatherMaterial.uniforms.uStorm.value = storm;
    this.weatherMaterial.uniforms.uUnderwater.value = underwater;
    this.weatherMaterial.uniforms.uCalm.value = calmVal;

    // Choreograph each 3D sumi-e ink diorama plane
    this.updateLayer('horizon', 1.0 - underwater * 0.92, dawn, 0, 0, calmVal);
    this.updateLayer('clouds', 0.38 + storm * 0.58 - underwater * 0.35 - dawn * 0.22, dawn, 0, 0, calmVal);

    const jettyOpacity = 1.0 - smoothstep(0.14, 0.28, p);
    this.updateLayer('jetty', jettyOpacity, dawn, 0.45, 0, calmVal);
    this.layers.jetty.mesh.position.x = this.layers.jetty.basePos.x + p * 8.5;

    const boatOpacity = bellCurve(p, 0.12, 0.24, 0.46, 0.56);
    this.updateLayer('boat', boatOpacity, dawn, 0.25, 0, calmVal);
    const boatBob = Math.sin(this.elapsed * 1.45) * 0.36 * storm * swellMotion;
    const boatTilt = Math.cos(this.elapsed * 1.12) * 0.11 * storm * swellMotion;
    this.layers.boat.mesh.position.y = this.layers.boat.basePos.y + boatBob;
    this.layers.boat.mesh.rotation.z = boatTilt;

    this.updateLayer('kelp', underwater * 0.95, dawn, 0, 0, calmVal);
    this.updateLayer('bell', bellFocus, dawn, 0.6, this.bellPulse, calmVal);
    this.layers.bell.mesh.position.y =
      this.layers.bell.basePos.y + Math.sin(this.elapsed * 0.7) * 0.08 * swellMotion;

    this.updateLayer('birds', dawn * 0.92, dawn, 0.4, 0, calmVal);
    this.layers.birds.mesh.position.x =
      this.layers.birds.basePos.x + Math.sin(this.elapsed * 0.22) * 0.85 * swellMotion;

    this.renderer.render(this.scene, this.camera);
  };

  private updateLayer(
    key: string,
    opacity: number,
    dawn: number,
    warmth: number,
    pulse: number,
    calmVal: number,
  ): void {
    const layer = this.layers[key];
    if (!layer) return;
    const clamped = clamp01(opacity);
    layer.mesh.visible = clamped > 0.01;
    layer.material.uniforms.uTime.value = this.elapsed;
    layer.material.uniforms.uOpacity.value = clamped;
    layer.material.uniforms.uLightning.value = this.lightningEnergy;
    layer.material.uniforms.uDawn.value = dawn;
    layer.material.uniforms.uTintWarmth.value = warmth;
    layer.material.uniforms.uPulse.value = pulse;
    layer.material.uniforms.uCalm.value = calmVal;
  }

  public dispose(): void {
    this.disposed = true;
    window.cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('pointermove', this.handlePointerMove);

    for (const geo of this.geometries) {
      geo.dispose();
    }
    for (const mat of this.materials) {
      mat.dispose();
    }
    this.textures.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}

export function isWebGLAvailable(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl')),
    );
  } catch {
    return false;
  }
}
