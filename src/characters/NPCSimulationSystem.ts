import * as THREE from 'three';

export interface NPCEntity {
  id: string;
  name: string;
  role: string;
  root: any;
  head: any;
  leftArm: any;
  rightArm: any;
  leftLeg: any;
  rightLeg: any;
  route: any[];
  waypoint: number;
  speed: number;
  state: 'on-shift' | 'commuting' | 'off-shift' | 'patrolling';
  phase: number;
  homePosition: any;
}

function mat(color: string, roughness = 0.8, metalness = 0): any {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

function limb(radius: number, length: number, material: any): any {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.82, radius, length, 8), material);
  mesh.castShadow = true;
  return mesh;
}

function createHuman(scene: any, config: { id: string; name: string; role: string; x: number; z: number; skin: string; outfit: string; hair: string; accent: string }): NPCEntity {
  const root = new THREE.Group();
  const skin = mat(config.skin, 0.62);
  const outfit = mat(config.outfit, 0.84);
  const trousers = mat(config.accent, 0.86);
  const hair = mat(config.hair, 0.95);
  const shoes = mat('#292b2b', 0.72);
  const face = new THREE.Group();

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.47, 4, 8), outfit);
  torso.position.y = 1.02;
  torso.castShadow = true;
  root.add(torso);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.11, 0.22, 8), skin);
  neck.position.y = 1.43;
  root.add(neck);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.235, 14, 12), skin);
  head.position.y = 1.67;
  head.scale.set(0.92, 1.12, 0.92);
  head.castShadow = true;
  face.add(head);
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.245, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56), hair);
  hairCap.position.y = 1.72;
  hairCap.scale.set(1.02, 0.82, 1.0);
  face.add(hairCap);
  const eyeMat = mat('#f1eee5', 0.32);
  const irisMat = mat('#3e504d', 0.25);
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 6), eyeMat);
    eye.position.set(side * 0.09, 1.69, 0.198);
    face.add(eye);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), irisMat);
    iris.position.set(side * 0.09, 1.69, 0.233);
    face.add(iris);
  }
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), skin);
  nose.position.set(0, 1.615, 0.22);
  nose.scale.set(0.6, 1.1, 0.85);
  face.add(nose);
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.018, 0.015), mat('#704c47', 0.75));
  mouth.position.set(0, 1.56, 0.213);
  face.add(mouth);
  root.add(face);

  const leftArm = limb(0.105, 0.65, outfit);
  const rightArm = limb(0.105, 0.65, outfit);
  leftArm.position.set(-0.36, 1.05, 0);
  rightArm.position.set(0.36, 1.05, 0);
  leftArm.rotation.z = -0.08;
  rightArm.rotation.z = 0.08;
  const leftHand = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), skin);
  leftHand.position.set(-0.38, 0.69, 0.02);
  const rightHand = leftHand.clone();
  rightHand.position.x = 0.38;
  root.add(leftArm, rightArm, leftHand, rightHand);

  const leftLeg = limb(0.13, 0.68, trousers);
  const rightLeg = limb(0.13, 0.68, trousers);
  leftLeg.position.set(-0.14, 0.42, 0);
  rightLeg.position.set(0.14, 0.42, 0);
  const leftShoe = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.13, 0.37), shoes);
  leftShoe.position.set(-0.14, 0.08, 0.06);
  const rightShoe = leftShoe.clone();
  rightShoe.position.x = 0.14;
  root.add(leftLeg, rightLeg, leftShoe, rightShoe);

  // Role identifiers make people readable from gameplay distance without relying on floating UI labels.
  if (config.role === 'Receptionist') {
    const scarf = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.35, 0.08), mat('#b88d5d', 0.7));
    scarf.position.set(0, 1.11, 0.27);
    root.add(scarf);
  } else if (config.role === 'Concierge') {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.08, 12), mat('#27353a', 0.7));
    cap.position.y = 1.93;
    root.add(cap);
  }

  root.position.set(config.x, 0, config.z);
  scene.add(root);
  return {
    id: config.id,
    name: config.name,
    role: config.role,
    root,
    head: face,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    route: [],
    waypoint: 0,
    speed: 1.15,
    state: 'on-shift',
    phase: config.id.length * 0.71,
    homePosition: new THREE.Vector3(config.x, 0, config.z)
  };
}

export class NPCSimulationSystem {
  readonly npcs: NPCEntity[];
  private readonly receptionist: NPCEntity;

  constructor(scene: any, conciergeRoute: any[]) {
    this.receptionist = createHuman(scene, {
      id: 'npc-hotel-receptionist-001', name: 'Mira', role: 'Receptionist', x: 0, z: -9.55,
      skin: '#bd896e', outfit: '#283c42', hair: '#2a2525', accent: '#343b3a'
    });
    const concierge = createHuman(scene, {
      id: 'npc-hotel-concierge-001', name: 'Arjun', role: 'Concierge', x: 3.8, z: -10,
      skin: '#9b6f54', outfit: '#4b5c55', hair: '#231f1c', accent: '#272d2c'
    });
    concierge.route = conciergeRoute;
    concierge.waypoint = 1;
    concierge.speed = 0.95;

    const pedestrianA = createHuman(scene, {
      id: 'npc-citizen-014', name: 'Dev', role: 'Resident', x: -17, z: 4.8,
      skin: '#d1a07e', outfit: '#8e6557', hair: '#302620', accent: '#3a4d50'
    });
    pedestrianA.route = [new THREE.Vector3(-17, 0, 4.8), new THREE.Vector3(-28, 0, 4.8), new THREE.Vector3(-32, 0, 9), new THREE.Vector3(-20, 0, 9)];
    pedestrianA.speed = 1.05;
    const pedestrianB = createHuman(scene, {
      id: 'npc-citizen-021', name: 'Nisha', role: 'Resident', x: 19, z: 31,
      skin: '#a9795f', outfit: '#536e75', hair: '#211d1b', accent: '#303a3e'
    });
    pedestrianB.route = [new THREE.Vector3(19, 0, 31), new THREE.Vector3(31, 0, 31), new THREE.Vector3(31, 0, 39), new THREE.Vector3(19, 0, 39)];
    pedestrianB.speed = 0.82;

    this.npcs = [this.receptionist, concierge, pedestrianA, pedestrianB];
  }

  update(delta: number, totalGameMinutes: number, playerPosition: any): void {
    const minuteOfDay = ((totalGameMinutes % 1440) + 1440) % 1440;
    const receptionOpen = minuteOfDay >= 8 * 60 && minuteOfDay < 22 * 60;
    this.receptionist.state = receptionOpen ? 'on-shift' : 'off-shift';
    this.receptionist.root.position.y = Math.sin(totalGameMinutes * 0.035) * 0.018;
    const dx = playerPosition.x - this.receptionist.root.position.x;
    const dz = playerPosition.z - this.receptionist.root.position.z;
    if (dx * dx + dz * dz < 64) {
      this.receptionist.root.rotation.y = Math.atan2(dx, dz);
    } else {
      this.receptionist.root.rotation.y = 0;
    }
    this.receptionist.leftArm.rotation.x = Math.sin(totalGameMinutes * 0.11) * 0.025 - 0.08;
    this.receptionist.rightArm.rotation.x = Math.sin(totalGameMinutes * 0.1 + 1.5) * 0.025 + 0.08;

    for (const npc of this.npcs) {
      if (npc === this.receptionist) continue;
      if (npc.route.length < 2) continue;
      npc.state = npc.role === 'Concierge' ? (minuteOfDay >= 7 * 60 && minuteOfDay < 23 * 60 ? 'patrolling' : 'off-shift') : 'commuting';
      if (npc.state === 'off-shift') continue;
      const target = npc.route[npc.waypoint];
      const current = npc.root.position;
      const vx = target.x - current.x;
      const vz = target.z - current.z;
      const distance = Math.hypot(vx, vz);
      if (distance < 0.16) {
        npc.waypoint = (npc.waypoint + 1) % npc.route.length;
      } else {
        const step = Math.min(distance, npc.speed * delta);
        current.x += (vx / distance) * step;
        current.z += (vz / distance) * step;
        npc.root.rotation.y = Math.atan2(vx, vz);
      }
      npc.phase += delta * (npc.speed * 4.2);
      const stride = Math.sin(npc.phase) * (distance > 0.2 ? 0.42 : 0.02);
      npc.leftLeg.rotation.x = stride;
      npc.rightLeg.rotation.x = -stride;
      npc.leftArm.rotation.x = -stride * 0.7;
      npc.rightArm.rotation.x = stride * 0.7;
      npc.root.position.y = Math.abs(Math.sin(npc.phase * 2)) * 0.025;
    }
  }

  isReceptionOpen(totalGameMinutes: number): boolean {
    const minuteOfDay = ((totalGameMinutes % 1440) + 1440) % 1440;
    return minuteOfDay >= 8 * 60 && minuteOfDay < 22 * 60;
  }

  getReceptionist(): NPCEntity {
    return this.receptionist;
  }
}
