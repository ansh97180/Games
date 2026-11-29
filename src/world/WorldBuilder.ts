import * as THREE from 'three';
import type { Collider2D } from '../physics/CollisionWorld';

export interface DoorController {
  group: any;
  left: any;
  right: any;
  open: boolean;
  update: (delta: number) => void;
  collider: Collider2D;
}

export interface CityWorld {
  door: DoorController;
  colliders: Collider2D[];
  receptionistAnchor: any;
  conciergeRoute: any[];
  traffic: any[];
  landmarkObjects: Record<string, any>;
}

const material = (color: string, roughness = 0.82, metalness = 0): any => new THREE.MeshStandardMaterial({ color, roughness, metalness });

function box(scene: any, size: [number, number, number], position: [number, number, number], mat: any, cast = true, receive = true): any {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), mat);
  mesh.position.set(...position);
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  scene.add(mesh);
  return mesh;
}

function plane(scene: any, width: number, depth: number, position: [number, number, number], mat: any): any {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(...position);
  mesh.receiveShadow = true;
  scene.add(mesh);
  return mesh;
}

function makeSignTexture(title: string, subtitle: string, accent = '#c49c66'): any {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 360;
  const ctx = canvas.getContext('2d')!;
  const gradient = ctx.createLinearGradient(0, 0, 1024, 360);
  gradient.addColorStop(0, '#17262c');
  gradient.addColorStop(1, '#24363c');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 1024, 360);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 5;
  ctx.strokeRect(20, 20, 984, 320);
  ctx.fillStyle = accent;
  ctx.font = '600 31px Arial';
  ctx.fillText('SARAS CITY  /  HOSPITALITY', 70, 100);
  ctx.fillStyle = '#f5eee2';
  ctx.font = 'bold 76px Georgia';
  ctx.fillText(title, 70, 205);
  ctx.fillStyle = '#c4c7c4';
  ctx.font = '26px Arial';
  ctx.fillText(subtitle, 74, 270);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function addBuilding(scene: any, x: number, z: number, width: number, depth: number, height: number, palette: { wall: string; glass: string; trim: string }, seed: number, colliders: Collider2D[]): void {
  const wall = material(palette.wall, 0.88);
  const glass = material(palette.glass, 0.24, 0.35);
  const trim = material(palette.trim, 0.58, 0.22);
  box(scene, [width, height, depth], [x, height / 2, z], wall);
  const floorCount = Math.max(2, Math.floor(height / 3.1));
  const cols = Math.max(2, Math.floor(width / 2.7));
  const windowGeo = new THREE.BoxGeometry(Math.max(0.8, width / cols * 0.55), 1.45, 0.08);
  const windowMesh = new THREE.InstancedMesh(windowGeo, glass, floorCount * cols);
  const temp = new THREE.Object3D();
  let index = 0;
  for (let floor = 0; floor < floorCount; floor += 1) {
    for (let col = 0; col < cols; col += 1) {
      temp.position.set(x - width / 2 + (col + 0.5) * width / cols, 1.6 + floor * 3.05, z + depth / 2 + 0.045);
      temp.updateMatrix();
      windowMesh.setMatrixAt(index, temp.matrix);
      index += 1;
    }
  }
  windowMesh.instanceMatrix.needsUpdate = true;
  windowMesh.castShadow = true;
  windowMesh.receiveShadow = true;
  scene.add(windowMesh);
  for (let floor = 1; floor < floorCount; floor += 1) {
    box(scene, [width + 0.15, 0.12, depth + 0.15], [x, floor * 3.05, z], trim, false);
  }
  const roof = box(scene, [width + 0.5, 0.3, depth + 0.5], [x, height + 0.14, z], trim, false);
  roof.castShadow = false;
  colliders.push({ id: `building-${seed}`, minX: x - width / 2, maxX: x + width / 2, minZ: z - depth / 2, maxZ: z + depth / 2 });
}

function addTreeInstances(scene: any, specs: Array<[number, number, number]>): void {
  if (specs.length === 0) return;
  const trunk = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.18, 0.25, 2.2, 7),
    material('#594534', 0.95),
    specs.length
  );
  const foliage = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(1, 1),
    material('#496b57', 0.9),
    specs.length * 3
  );
  const transform = new THREE.Object3D();
  let leafIndex = 0;
  specs.forEach(([x, z, scale], index) => {
    transform.position.set(x, 1.1 * scale, z);
    transform.scale.set(scale, scale, scale);
    transform.updateMatrix();
    trunk.setMatrixAt(index, transform.matrix);
    for (let cluster = 0; cluster < 3; cluster += 1) {
      transform.position.set(
        x + (cluster - 1) * 0.54 * scale,
        (2.4 + cluster * 0.35) * scale,
        z + (cluster % 2) * 0.46 * scale
      );
      transform.scale.setScalar(1.2 * scale * (1 - cluster * 0.1));
      transform.updateMatrix();
      foliage.setMatrixAt(leafIndex, transform.matrix);
      leafIndex += 1;
    }
  });
  trunk.instanceMatrix.needsUpdate = true;
  foliage.instanceMatrix.needsUpdate = true;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  foliage.castShadow = true;
  foliage.receiveShadow = true;
  scene.add(trunk, foliage);
}

function addStreetLight(scene: any, x: number, z: number, register: (light: any) => void): void {
  const metal = material('#39464a', 0.48, 0.68);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 5.6, 8), metal);
  pole.position.set(x, 2.8, z);
  pole.castShadow = true;
  scene.add(pole);
  const arm = box(scene, [1.4, 0.1, 0.1], [x + 0.58, 5.45, z], metal, false);
  arm.rotation.z = 0.06;
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), new THREE.MeshStandardMaterial({ color: '#ffe2a7', emissive: '#ffb65c', emissiveIntensity: 0.05 }));
  glow.position.set(x + 1.25, 5.35, z);
  scene.add(glow);
  const light = new THREE.PointLight('#ffcf8a', 1.8, 16, 2);
  light.position.copy(glow.position);
  light.userData.glow = glow;
  scene.add(light);
  register(light);
}

function addCar(scene: any, x: number, z: number, color: string, speed: number): any {
  const root = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color, roughness: 0.28, metalness: 0.45 });
  const glass = material('#283c48', 0.16, 0.45);
  const rubber = material('#171b1c', 0.95);
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.62, 4.25), bodyMat);
  body.position.y = 0.7;
  body.castShadow = true;
  root.add(body);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.63, 0.72, 2.1), glass);
  cabin.position.set(0, 1.32, -0.14);
  cabin.castShadow = true;
  root.add(cabin);
  for (const wheelX of [-0.98, 0.98]) {
    for (const wheelZ of [-1.3, 1.3]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.18, 12), rubber);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(wheelX, 0.42, wheelZ);
      root.add(wheel);
    }
  }
  const lampMat = new THREE.MeshStandardMaterial({ color: '#fff0cf', emissive: '#ffd78b', emissiveIntensity: 1.4 });
  for (const side of [-0.62, 0.62]) {
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.18, 0.06), lampMat);
    head.position.set(side, 0.86, 2.14);
    root.add(head);
  }
  root.position.set(x, 0, z);
  root.rotation.y = speed >= 0 ? Math.PI / 2 : -Math.PI / 2;
  scene.add(root);
  return { root, speed, phase: 0 };
}

export function buildCityWorld(scene: any, registerStreetLight: (light: any) => void): CityWorld {
  const asphalt = material('#30383b', 0.97);
  const pavement = material('#96948c', 0.92);
  const curb = material('#b5b0a5', 0.9);
  const whiteLine = material('#d7d3c4', 0.82);
  const grass = material('#596b50', 1);
  const concrete = material('#d0c8b8', 0.9);
  const glass = new THREE.MeshPhysicalMaterial({ color: '#6a8c96', roughness: 0.18, metalness: 0.22, transparent: true, opacity: 0.42, transmission: 0.12 });
  const colliders: Collider2D[] = [];
  const treeSpecs: Array<[number, number, number]> = [];

  // City ground, road hierarchy and central crossing.
  plane(scene, 230, 230, [0, -0.12, 0], grass);
  plane(scene, 150, 16, [0, -0.035, 18], asphalt);
  plane(scene, 16, 150, [23, -0.034, -14], asphalt);
  plane(scene, 150, 3.8, [0, 0.005, 8.05], pavement);
  plane(scene, 150, 3.8, [0, 0.005, 27.95], pavement);
  plane(scene, 3.8, 150, [13.05, 0.005, -14], pavement);
  plane(scene, 3.8, 150, [32.95, 0.005, -14], pavement);
  for (let x = -69; x <= 69; x += 5.5) {
    box(scene, [2.7, 0.018, 0.12], [x, 0.02, 18], whiteLine, false, false);
  }
  for (let i = 0; i < 7; i += 1) {
    box(scene, [1.2, 0.025, 0.22], [-5 + i * 1.7, 0.03, 10.1], whiteLine, false, false);
    box(scene, [1.2, 0.025, 0.22], [-5 + i * 1.7, 0.03, 25.9], whiteLine, false, false);
  }
  for (let i = -4; i <= 4; i += 1) {
    box(scene, [0.14, 0.02, 15], [i * 2.5, 0.025, 18], whiteLine, false, false).material = new THREE.MeshStandardMaterial({ color: '#454b4a', roughness: 1 });
  }
  for (const side of [-1, 1]) {
    box(scene, [150, 0.18, 0.22], [0, 0.1, 8.0 * side + 18], curb, false);
    box(scene, [150, 0.18, 0.22], [0, 0.1, 28.0 + (side === -1 ? -0.0 : 0.0)], curb, false);
  }

  // Distant skyline and horizon mountains, intentionally beyond the urban edge.
  const mountainMat = material('#687b7b', 1);
  for (let i = 0; i < 11; i += 1) {
    const radius = 18 + (i % 4) * 7;
    const mountain = new THREE.Mesh(new THREE.ConeGeometry(radius, 24 + (i % 5) * 8, 7), mountainMat);
    const angle = (i / 11) * Math.PI * 2;
    mountain.position.set(Math.cos(angle) * 150, 10, Math.sin(angle) * 150);
    mountain.scale.z = 0.62;
    mountain.receiveShadow = true;
    scene.add(mountain);
  }

  // Hotel shell with a real lobby volume behind the glass frontage.
  const hotelStone = material('#b8ab97', 0.88);
  const hotelTrim = material('#4f5d5e', 0.52, 0.18);
  const hotelGlass = new THREE.MeshPhysicalMaterial({ color: '#a4c8ce', roughness: 0.17, metalness: 0.22, transparent: true, opacity: 0.33, transmission: 0.18 });
  const wood = material('#5e4938', 0.56);
  const lobbyFloor = material('#6c6259', 0.76);
  const lobbyWall = material('#d6cbbc', 0.92);
  plane(scene, 18, 14, [0, 0.03, -10], lobbyFloor);
  // Side and rear walls create a navigable enclosed lobby. Front is intentionally open at the doors.
  box(scene, [0.42, 4.5, 14], [-9, 2.25, -10], lobbyWall);
  box(scene, [0.42, 4.5, 14], [9, 2.25, -10], lobbyWall);
  box(scene, [18, 4.5, 0.42], [0, 2.25, -17], lobbyWall);
  box(scene, [18, 0.28, 14], [0, 4.5, -10], hotelTrim, false);
  // Outer upper floors and facade bands.
  box(scene, [19.1, 10.5, 15.4], [0, 9.8, -10.3], hotelStone);
  for (let floor = 0; floor < 3; floor += 1) {
    for (let column = 0; column < 8; column += 1) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.55, 0.08), hotelGlass);
      win.position.set(-8 + column * 2.28, 6.5 + floor * 3.2, -2.52);
      scene.add(win);
      const balcony = box(scene, [1.72, 0.08, 0.42], [-8 + column * 2.28, 5.55 + floor * 3.2, -2.35], hotelTrim, false);
      balcony.castShadow = false;
    }
  }
  box(scene, [19.5, 0.38, 15.8], [0, 15.25, -10.3], hotelTrim, false);
  // Glass panels and entrance pillars.
  for (const side of [-1, 1]) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(4.8, 3.7, 0.12), hotelGlass);
    panel.position.set(side * 6.15, 2.0, -2.75);
    scene.add(panel);
    box(scene, [0.42, 4.4, 0.62], [side * 8.8, 2.2, -2.7], hotelTrim);
  }
  const doorGroup = new THREE.Group();
  const doorLeftPivot = new THREE.Group();
  const doorRightPivot = new THREE.Group();
  const doorLeafMat = new THREE.MeshPhysicalMaterial({ color: '#31525a', roughness: 0.18, metalness: 0.38, transparent: true, opacity: 0.52 });
  const leftLeaf = new THREE.Mesh(new THREE.BoxGeometry(1.75, 3.2, 0.14), doorLeafMat);
  leftLeaf.position.x = 0.875;
  const rightLeaf = new THREE.Mesh(new THREE.BoxGeometry(1.75, 3.2, 0.14), doorLeafMat);
  rightLeaf.position.x = -0.875;
  doorLeftPivot.position.set(-1.78, 1.65, -2.7);
  doorRightPivot.position.set(1.78, 1.65, -2.7);
  doorLeftPivot.add(leftLeaf);
  doorRightPivot.add(rightLeaf);
  doorGroup.add(doorLeftPivot, doorRightPivot);
  const doorInteractionPlane = new THREE.Mesh(
    new THREE.BoxGeometry(3.55, 3.25, 0.24),
    new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, colorWrite: false, depthWrite: false })
  );
  doorInteractionPlane.position.set(0, 0, 0);
  doorGroup.add(doorInteractionPlane);
  scene.add(doorGroup);
  const doorController: DoorController = {
    group: doorGroup,
    left: doorLeftPivot,
    right: doorRightPivot,
    open: false,
    collider: { id: 'hotel-front-door', minX: -1.82, maxX: 1.82, minZ: -2.95, maxZ: -2.48, enabled: () => !doorController.open },
    update(delta: number) {
      const target = this.open ? Math.PI * 0.48 : 0;
      const alpha = 1 - Math.exp(-7 * delta);
      this.left.rotation.y += (target - this.left.rotation.y) * alpha;
      this.right.rotation.y += (-target - this.right.rotation.y) * alpha;
    }
  };
  colliders.push(
    { id: 'hotel-left-wall', minX: -9.25, maxX: -8.72, minZ: -17.2, maxZ: -2.45 },
    { id: 'hotel-right-wall', minX: 8.72, maxX: 9.25, minZ: -17.2, maxZ: -2.45 },
    { id: 'hotel-back-wall', minX: -9.25, maxX: 9.25, minZ: -17.3, maxZ: -16.75 },
    { id: 'hotel-front-left-glass', minX: -8.6, maxX: -3.7, minZ: -2.98, maxZ: -2.55 },
    { id: 'hotel-front-right-glass', minX: 3.7, maxX: 8.6, minZ: -2.98, maxZ: -2.55 },
    { id: 'hotel-reception-desk', minX: -2.75, maxX: 2.75, minZ: -7.88, maxZ: -6.42 },
    doorController.collider
  );

  // Warm lobby pools of light, visible furniture and reception work point.
  plane(scene, 4.8, 7.8, [-5.2, 0.055, -9.2], material('#8d7561', 0.96));
  for (const x of [-5.9, -4.5]) {
    const sofa = box(scene, [1.4, 0.72, 2.5], [x, 0.48, -8.8], material('#6b7775', 0.92));
    box(scene, [1.5, 0.24, 2.55], [x, 0.9, -8.8], material('#85918b', 0.88));
  }
  box(scene, [5.4, 1.05, 1.3], [0, 0.58, -7.15], wood);
  box(scene, [5.25, 0.12, 1.38], [0, 1.14, -7.15], material('#bba17d', 0.38, 0.12));
  box(scene, [1.2, 0.55, 0.12], [0, 1.52, -7.65], material('#1b2528', 0.26, 0.24));
  const receptionTerminal = box(scene, [0.72, 0.45, 0.08], [0, 1.62, -7.55], material('#202d32', 0.2, 0.2));
  receptionTerminal.name = 'hotel-reception-terminal';
  const deskLamp = new THREE.PointLight('#f2c88d', 3.2, 10, 2);
  deskLamp.position.set(0, 3.1, -7.2);
  scene.add(deskLamp);
  // Elevator doors and floor indicator: the lift state is explicitly marked as future functionality.
  box(scene, [2.5, 3.6, 0.22], [6.1, 1.8, -16.55], hotelTrim);
  box(scene, [1.08, 3.2, 0.08], [5.55, 1.65, -16.4], hotelGlass);
  box(scene, [1.08, 3.2, 0.08], [6.65, 1.65, -16.4], hotelGlass);
  const elevatorButton = box(scene, [0.35, 0.5, 0.1], [7.8, 1.4, -15.95], material('#252f31', 0.32, 0.38));
  elevatorButton.name = 'hotel-lift-panel';
  const floorSign = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.25), new THREE.MeshBasicMaterial({ color: '#a5d3bd' }));
  floorSign.position.set(7.8, 2.05, -15.88);
  scene.add(floorSign);

  // Hotel signage and a lit poster plane with original, generated artwork.
  const hotelSign = new THREE.Mesh(new THREE.BoxGeometry(7.6, 1.45, 0.18), new THREE.MeshStandardMaterial({ map: makeSignTexture('THE SARAS HOTEL', 'CITY CENTRE  ·  ROOMS  ·  DINING'), roughness: 0.6, metalness: 0.2, emissive: '#253038', emissiveIntensity: 0.4 }));
  hotelSign.position.set(0, 15.0, -2.35);
  scene.add(hotelSign);
  const poster = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 2.8), new THREE.MeshStandardMaterial({ map: makeSignTexture('STAY AWHILE', 'A QUIET PLACE IN THE HEART OF THE CITY', '#d5b77b'), roughness: 0.86, side: THREE.DoubleSide }));
  poster.position.set(-7.25, 2.05, -2.15);
  poster.rotation.y = -0.05;
  scene.add(poster);

  // Hotel approach landscaping and street furniture.
  plane(scene, 9, 7, [-13.8, 0.02, -2.7], concrete);
  plane(scene, 9, 7, [13.8, 0.02, -2.7], concrete);
  plane(scene, 7, 4, [0, 0.018, 1.0], pavement);
  for (const x of [-13, 13]) {
    treeSpecs.push([x, -4.5, 1.05], [x, 1.2, 0.85]);
    const bench = box(scene, [2.2, 0.22, 0.55], [x * 0.7, 0.55, 3.2], wood);
    box(scene, [2.2, 0.9, 0.16], [x * 0.7, 0.98, 3.45], wood);
  }

  // Surrounding district blocks: retail, apartments, civic and office forms.
  const palettes = [
    { wall: '#8a776a', glass: '#526e78', trim: '#d1c2ae' },
    { wall: '#c3b8a6', glass: '#49636d', trim: '#7a6c5b' },
    { wall: '#777f7c', glass: '#324e59', trim: '#b6b1a2' },
    { wall: '#b18f74', glass: '#435d65', trim: '#594d42' }
  ];
  const blocks = [
    [-25, -12, 12, 12, 13], [25, -16, 14, 12, 19], [-34, 20, 16, 14, 22], [48, 18, 16, 14, 16],
    [-47, -22, 17, 17, 27], [46, -28, 18, 16, 31], [-25, 48, 16, 15, 18], [22, 48, 17, 16, 24],
    [-57, 4, 12, 16, 14], [58, 0, 12, 16, 16], [-5, 54, 20, 17, 30], [5, -52, 22, 18, 23],
    [-67, -46, 16, 16, 25], [67, -49, 18, 18, 28], [-63, 54, 19, 18, 21], [64, 55, 20, 18, 27]
  ];
  blocks.forEach((block, index) => addBuilding(scene, block[0], block[1], block[2], block[3], block[4], palettes[index % palettes.length], index, colliders));

  // A small public square, fountain and park edge.
  plane(scene, 19, 18, [-27, 0.025, 32], material('#717e67', 1));
  const pool = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 0.35, 32), material('#7c8780', 0.32, 0.12));
  pool.position.set(-27, 0.2, 31);
  scene.add(pool);
  const water = new THREE.Mesh(new THREE.CircleGeometry(2.85, 32), new THREE.MeshPhysicalMaterial({ color: '#4e8992', roughness: 0.14, metalness: 0.2, transparent: true, opacity: 0.86 }));
  water.rotation.x = -Math.PI / 2;
  water.position.set(-27, 0.4, 31);
  scene.add(water);
  const fountain = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.42, 1.3, 12), material('#b9b4a7', 0.45, 0.25));
  fountain.position.set(-27, 0.86, 31);
  scene.add(fountain);
  for (let i = 0; i < 9; i += 1) treeSpecs.push([-36 + i * 2.1, 41, 0.78 + (i % 3) * 0.08]);

  // Distant roads, streetlights and planted medians.
  for (const x of [-55, -36, -18, 18, 36, 55]) {
    addStreetLight(scene, x, 6.2, registerStreetLight);
    addStreetLight(scene, x + 7, 29.5, registerStreetLight);
  }
  for (let i = 0; i < 16; i += 1) {
    treeSpecs.push([-65 + i * 8.5, -33 - (i % 2) * 4, 0.75 + (i % 3) * 0.12]);
  }
  // A moving local taxi makes the road visibly active; it follows the same bounded loop each run.
  addTreeInstances(scene, treeSpecs);

  const traffic = [
    addCar(scene, -66, 18, '#a7a69b', 4.2),
    addCar(scene, 66, 24, '#294f5b', -3.3)
  ];

  return {
    door: doorController,
    colliders,
    receptionistAnchor: new THREE.Vector3(0, 0, -9.35),
    conciergeRoute: [new THREE.Vector3(3.8, 0, -10), new THREE.Vector3(3.8, 0, -4.5), new THREE.Vector3(5.6, 0, -4.5), new THREE.Vector3(5.6, 0, -10)],
    traffic,
    landmarkObjects: { hotelSign, poster, water, receptionTerminal, elevatorButton }
  };
}
