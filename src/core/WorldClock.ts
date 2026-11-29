export interface ClockSnapshot {
  tick: number;
  totalGameSeconds: number;
  totalGameMinutes: number;
  day: number;
  hour: number;
  minute: number;
}

/** One clock owns all game-time scheduling. Fixed-step simulation runs at 30 Hz. */
export class WorldClockSystem {
  readonly fixedStep = 1 / 30;
  private accumulator = 0;
  private totalGameSeconds = 8 * 60 * 60;
  private tickIndex = 0;
  private lastEmittedMinute = -1;
  paused = false;
  speed = 1;

  advance(realDelta: number, step: (fixedDelta: number, snapshot: ClockSnapshot) => void): void {
    if (this.paused) return;
    this.accumulator += Math.min(Math.max(realDelta, 0), 0.25);
    let count = 0;
    while (this.accumulator >= this.fixedStep && count < 8) {
      this.accumulator -= this.fixedStep;
      this.tickIndex += 1;
      this.totalGameSeconds += this.fixedStep * 60 * this.speed;
      step(this.fixedStep, this.snapshot());
      count += 1;
    }
    if (count === 8) this.accumulator = Math.min(this.accumulator, this.fixedStep);
  }

  setTime(totalGameSeconds: number, tickIndex = 0): void {
    this.totalGameSeconds = Math.max(0, totalGameSeconds);
    this.tickIndex = Math.max(0, Math.floor(tickIndex));
    this.accumulator = 0;
    this.lastEmittedMinute = -1;
  }

  snapshot(): ClockSnapshot {
    const totalGameMinutes = Math.floor(this.totalGameSeconds / 60);
    const minutesPerDay = 24 * 60;
    const day = Math.floor(totalGameMinutes / minutesPerDay) + 1;
    const minuteOfDay = ((totalGameMinutes % minutesPerDay) + minutesPerDay) % minutesPerDay;
    return {
      tick: this.tickIndex,
      totalGameSeconds: this.totalGameSeconds,
      totalGameMinutes,
      day,
      hour: Math.floor(minuteOfDay / 60),
      minute: minuteOfDay % 60
    };
  }

  consumeMinuteChanged(): ClockSnapshot | null {
    const current = this.snapshot();
    if (current.totalGameMinutes === this.lastEmittedMinute) return null;
    this.lastEmittedMinute = current.totalGameMinutes;
    return current;
  }

  get totalGameSecondsValue(): number {
    return this.totalGameSeconds;
  }
}
