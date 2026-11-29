import * as THREE from 'three';

export type VisualQuality = 'low' | 'high';

export class GameRenderer {
  readonly scene: any;
  readonly camera: any;
  readonly renderer: any;
  readonly sun: any;
  private readonly ambient: any;
  private readonly fog: any;
  private readonly rain: any;
  private readonly rainPositions: Float32Array;
  private readonly streetLights: any[] = [];
  private quality: VisualQuality = 'high';

  constructor(readonly canvas: HTMLCanvasElement) {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#9eb7c4');
    this.fog = new THREE.FogExp2('#9eb7c4', 0.0026);
    this.scene.fog = this.fog;
    this.camera = new THREE.PerspectiveCamera(72, 1, 0.08, 520);
    this.camera.position.set(0, 1.72, 13);
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !this.isMobile(),
      alpha: false,
      powerPreference: 'high-performance'
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.isMobile() ? 1.35 : 1.8));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);

    this.ambient = new THREE.HemisphereLight('#d7e6f0', '#60615d', 1.25);
    this.scene.add(this.ambient);
    this.sun = new THREE.DirectionalLight('#fff0d5', 2.0);
    this.sun.position.set(-38, 62, 24);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(this.isMobile() ? 1024 : 1536, this.isMobile() ? 1024 : 1536);
    this.sun.shadow.camera.left = -62;
    this.sun.shadow.camera.right = 62;
    this.sun.shadow.camera.top = 62;
    this.sun.shadow.camera.bottom = -62;
    this.sun.shadow.camera.near = 1;
    this.sun.shadow.camera.far = 150;
    this.sun.shadow.bias = -0.00018;
    this.scene.add(this.sun);
    this.scene.add(this.sun.target);

    const rainCount = this.isMobile() ? 420 : 850;
    this.rainPositions = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i += 1) {
      this.rainPositions[i * 3] = (Math.random() - 0.5) * 44;
      this.rainPositions[i * 3 + 1] = Math.random() * 24;
      this.rainPositions[i * 3 + 2] = (Math.random() - 0.5) * 44;
    }
    const rainGeometry = new THREE.BufferGeometry();
    rainGeometry.setAttribute('position', new THREE.BufferAttribute(this.rainPositions, 3));
    this.rain = new THREE.Points(rainGeometry, new THREE.PointsMaterial({ color: '#c8e2f5', size: 0.055, transparent: true, opacity: 0.65, depthWrite: false }));
    this.rain.visible = false;
    this.scene.add(this.rain);

    window.addEventListener('resize', this.resize);
  }

  registerStreetLight(light: any): void {
    this.streetLights.push(light);
  }

  updateEnvironment(totalGameMinutes: number, weather: string, delta: number): void {
    const minuteOfDay = ((totalGameMinutes % 1440) + 1440) % 1440;
    const hour = minuteOfDay / 60;
    const daylight = THREE.MathUtils.clamp(Math.sin(((hour - 6) / 12) * Math.PI), 0, 1);
    const night = 1 - daylight;
    const sunAngle = ((hour - 6) / 24) * Math.PI * 2;
    this.sun.position.set(Math.cos(sunAngle) * 72, 10 + daylight * 78, Math.sin(sunAngle) * 72);
    this.sun.intensity = 0.12 + daylight * (weather === 'cloudy' ? 1.15 : 1.75);
    this.ambient.intensity = 0.55 + daylight * 0.82;
    this.sun.color.set(weather === 'fog' ? '#d5d9d8' : hour > 16.5 || hour < 7.5 ? '#ffd1a0' : '#fff0d5');

    const skyDay = new THREE.Color('#9ebdce');
    const skyDusk = new THREE.Color('#c58b77');
    const skyNight = new THREE.Color('#111b2c');
    const sky = daylight > 0.08 ? skyDay.clone().lerp(skyDusk, Math.max(0, 1 - daylight) * 0.45) : skyNight.clone().lerp(skyDusk, Math.max(0, daylight) * 0.4);
    if (weather === 'cloudy' || weather === 'rain') sky.lerp(new THREE.Color('#667786'), weather === 'rain' ? 0.65 : 0.35);
    if (weather === 'fog') sky.lerp(new THREE.Color('#aab6b8'), 0.7);
    this.scene.background = sky;
    this.fog.color.copy(sky);
    this.fog.density = weather === 'fog' ? 0.009 : weather === 'rain' ? 0.0045 : 0.0026;

    const lampsOn = hour < 6.2 || hour > 18.1;
    for (const light of this.streetLights) {
      light.visible = lampsOn;
      if (light.userData.glow) light.userData.glow.material.emissiveIntensity = lampsOn ? 2.2 : 0.05;
    }
    this.rain.visible = weather === 'rain';
    if (weather === 'rain') {
      const position = this.rain.geometry.attributes.position;
      for (let i = 0; i < position.count; i += 1) {
        const y = this.rainPositions[i * 3 + 1] - delta * 20;
        this.rainPositions[i * 3 + 1] = y < 0 ? 18 + Math.random() * 5 : y;
      }
      this.rain.position.set(this.camera.position.x, 0, this.camera.position.z);
      position.needsUpdate = true;
    }
  }

  setQuality(quality: VisualQuality): void {
    this.quality = quality;
    const cap = quality === 'low' ? (this.isMobile() ? 1 : 1.25) : (this.isMobile() ? 1.35 : 1.8);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, cap));
    this.sun.shadow.mapSize.set(quality === 'low' ? 768 : this.isMobile() ? 1024 : 1536, quality === 'low' ? 768 : this.isMobile() ? 1024 : 1536);
    this.sun.shadow.needsUpdate = true;
  }

  getQuality(): VisualQuality {
    return this.quality;
  }

  render(): void {
    this.renderer.render(this.scene, this.camera);
  }

  resize = (): void => {
    const width = Math.max(1, window.innerWidth);
    const height = Math.max(1, window.innerHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  };

  dispose(): void {
    window.removeEventListener('resize', this.resize);
    this.scene.traverse((object: any) => {
      object.geometry?.dispose?.();
      if (Array.isArray(object.material)) object.material.forEach((material: any) => material.dispose?.());
      else object.material?.dispose?.();
    });
    this.renderer.dispose();
  }

  private isMobile(): boolean {
    return window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 760;
  }
}
