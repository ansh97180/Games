export type GameEventMap = {
  'clock:minute': { totalMinutes: number; hour: number; minute: number };
  'weather:changed': { weather: string };
  'wallet:changed': { balance: number; delta: number; reason: string };
  'booking:confirmed': { roomId: string; amount: number };
  'save:completed': { timestamp: number };
  'interaction:completed': { targetId: string; message: string };
};

export class EventBus {
  private listeners = new Map<keyof GameEventMap, Set<(payload: never) => void>>();

  on<K extends keyof GameEventMap>(event: K, listener: (payload: GameEventMap[K]) => void): () => void {
    const bucket = this.listeners.get(event) ?? new Set();
    bucket.add(listener as (payload: never) => void);
    this.listeners.set(event, bucket);
    return () => bucket.delete(listener as (payload: never) => void);
  }

  emit<K extends keyof GameEventMap>(event: K, payload: GameEventMap[K]): void {
    this.listeners.get(event)?.forEach((listener) => listener(payload as never));
  }

  clear(): void {
    this.listeners.clear();
  }
}
