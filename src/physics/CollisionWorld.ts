export interface Collider2D {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  enabled?: () => boolean;
}

/** Small, deterministic capsule-footprint collision proxy for the first playable district. */
export class CollisionWorld {
  constructor(private readonly colliders: Collider2D[]) {}

  move(x: number, z: number, dx: number, dz: number, radius: number): { x: number; z: number } {
    let nextX = x + dx;
    let nextZ = z;
    for (const collider of this.colliders) {
      if (collider.enabled && !collider.enabled()) continue;
      if (this.overlaps(nextX, nextZ, radius, collider)) nextX = x;
    }
    nextZ = z + dz;
    for (const collider of this.colliders) {
      if (collider.enabled && !collider.enabled()) continue;
      if (this.overlaps(nextX, nextZ, radius, collider)) nextZ = z;
    }
    return { x: Math.max(-105, Math.min(105, nextX)), z: Math.max(-105, Math.min(105, nextZ)) };
  }

  private overlaps(x: number, z: number, radius: number, collider: Collider2D): boolean {
    const closestX = Math.max(collider.minX, Math.min(x, collider.maxX));
    const closestZ = Math.max(collider.minZ, Math.min(z, collider.maxZ));
    const dx = x - closestX;
    const dz = z - closestZ;
    return dx * dx + dz * dz < radius * radius;
  }
}
