import type { EventBus } from './EventBus';

export interface BookingState {
  id: string;
  roomId: string;
  status: 'confirmed';
  amount: number;
}

export interface GameSnapshot {
  version: 1;
  wallet: number;
  booking: BookingState | null;
  inventory: string[];
  player: { x: number; z: number; yaw: number; pitch: number };
  totalGameSeconds: number;
  tick: number;
  weather: 'clear' | 'cloudy' | 'rain' | 'fog';
}

export class GameState {
  wallet = 500;
  booking: BookingState | null = null;
  inventory: string[] = [];

  constructor(private readonly events: EventBus) {}

  confirmHotelBooking(): { ok: true; message: string } | { ok: false; message: string } {
    if (this.booking) return { ok: false, message: `Room ${this.booking.roomId} is already reserved in your name.` };
    const price = 120;
    if (this.wallet < price) return { ok: false, message: 'Insufficient funds. A room reservation costs ₹120.' };
    this.wallet -= price;
    this.booking = { id: 'BK-0001', roomId: '201', status: 'confirmed', amount: price };
    this.inventory.push('Hotel keycard · Room 201');
    this.events.emit('wallet:changed', { balance: this.wallet, delta: -price, reason: 'Hotel room reservation' });
    this.events.emit('booking:confirmed', { roomId: '201', amount: price });
    return { ok: true, message: 'Reservation confirmed for Room 201. A keycard has been added to your bag.' };
  }

  snapshot(player: GameSnapshot['player'], totalGameSeconds: number, tick: number, weather: GameSnapshot['weather']): GameSnapshot {
    return {
      version: 1,
      wallet: this.wallet,
      booking: this.booking ? { ...this.booking } : null,
      inventory: [...this.inventory],
      player: { ...player },
      totalGameSeconds,
      tick,
      weather
    };
  }

  restore(snapshot: GameSnapshot): void {
    this.wallet = Math.max(0, Number(snapshot.wallet) || 0);
    this.booking = snapshot.booking ? { ...snapshot.booking } : null;
    this.inventory = Array.isArray(snapshot.inventory) ? snapshot.inventory.filter((item) => typeof item === 'string') : [];
  }
}
