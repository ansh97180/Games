import * as THREE from 'three';

export interface InteractionTarget {
  id: string;
  label: string | (() => string);
  object: any;
  maxDistance?: number;
  unavailableReason?: () => string | null;
  execute: () => string;
}

export class InteractionSystem {
  private readonly raycaster = new THREE.Raycaster();
  private readonly targets: InteractionTarget[] = [];
  private active: InteractionTarget | null = null;

  register(target: InteractionTarget): void {
    this.targets.push(target);
  }

  update(camera: any): InteractionTarget | null {
    this.raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
    const objects = this.targets.map((target) => target.object);
    const intersections = this.raycaster.intersectObjects(objects, true);
    this.active = null;
    for (const hit of intersections) {
      const target = this.targets.find((candidate) => candidate.object === hit.object || candidate.object === hit.object.parent || candidate.object === hit.object.parent?.parent);
      if (!target) continue;
      if (hit.distance > (target.maxDistance ?? 3.2)) continue;
      this.active = target;
      break;
    }
    return this.active;
  }

  current(): InteractionTarget | null {
    return this.active;
  }

  prompt(): string | null {
    if (!this.active) return null;
    const label = typeof this.active.label === 'function' ? this.active.label() : this.active.label;
    const reason = this.active.unavailableReason?.();
    return reason ? `${label} · ${reason}` : `${label}  [E]`;
  }

  execute(): { ok: boolean; message: string; targetId?: string } {
    if (!this.active) return { ok: false, message: 'Nothing to interact with. Look at a nearby person or object.' };
    const target = this.active;
    const reason = target.unavailableReason?.();
    if (reason) return { ok: false, message: reason };
    const message = target.execute();
    return { ok: true, message, targetId: target.id };
  }
}
