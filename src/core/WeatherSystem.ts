import type { EventBus } from './EventBus';

export type WeatherKind = 'clear' | 'cloudy' | 'rain' | 'fog';

const WEATHER_SEQUENCE: WeatherKind[] = ['clear', 'cloudy', 'rain', 'fog'];

/** Weather is deterministic from game time, but can also be changed through the player UI. */
export class WeatherSystem {
  current: WeatherKind = 'clear';
  private nextScheduledChange = 8 * 60 + 180;
  private manualOverrideUntil = 0;

  constructor(private readonly events: EventBus) {}

  update(totalGameMinutes: number): void {
    if (totalGameMinutes < this.manualOverrideUntil) return;
    if (totalGameMinutes >= this.nextScheduledChange) {
      const index = WEATHER_SEQUENCE.indexOf(this.current);
      this.setWeather(WEATHER_SEQUENCE[(index + 1) % WEATHER_SEQUENCE.length]);
      this.nextScheduledChange = totalGameMinutes + 150 + ((totalGameMinutes * 7) % 90);
    }
  }

  cycle(totalGameMinutes: number): WeatherKind {
    const index = WEATHER_SEQUENCE.indexOf(this.current);
    this.manualOverrideUntil = totalGameMinutes + 120;
    this.nextScheduledChange = this.manualOverrideUntil;
    this.setWeather(WEATHER_SEQUENCE[(index + 1) % WEATHER_SEQUENCE.length]);
    return this.current;
  }

  restore(weather: WeatherKind, totalGameMinutes = 8 * 60): void {
    this.manualOverrideUntil = 0;
    this.nextScheduledChange = totalGameMinutes + 180;
    this.setWeather(weather);
  }

  private setWeather(weather: WeatherKind): void {
    if (this.current === weather) return;
    this.current = weather;
    this.events.emit('weather:changed', { weather });
  }
}
