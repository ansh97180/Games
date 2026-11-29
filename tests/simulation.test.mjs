import test from 'node:test';
import assert from 'node:assert/strict';
import { WorldClockSystem } from '../src/core/WorldClock.ts';
import { EventBus } from '../src/core/EventBus.ts';
import { WeatherSystem } from '../src/core/WeatherSystem.ts';
import { GameState } from '../src/core/GameState.ts';

test('world clock advances game time in deterministic fixed steps', () => {
  const clock = new WorldClockSystem();
  const start = clock.snapshot().totalGameSeconds;
  for (let i = 0; i < 30; i += 1) clock.advance(1 / 30, () => undefined);
  assert.equal(clock.snapshot().totalGameSeconds - start, 60);
  assert.equal(clock.snapshot().hour, 8);
  assert.equal(clock.snapshot().minute, 1);
});

test('paused world clock does not advance', () => {
  const clock = new WorldClockSystem();
  const start = clock.snapshot().totalGameSeconds;
  clock.paused = true;
  for (let i = 0; i < 90; i += 1) clock.advance(1 / 30, () => undefined);
  assert.equal(clock.snapshot().totalGameSeconds, start);
});

test('hotel reservation is an atomic one-time wallet and inventory transition', () => {
  const events = new EventBus();
  const state = new GameState(events);
  const walletEvents = [];
  events.on('wallet:changed', (event) => walletEvents.push(event));
  const result = state.confirmHotelBooking();
  assert.equal(result.ok, true);
  assert.equal(state.wallet, 380);
  assert.deepEqual(state.inventory, ['Hotel keycard · Room 201']);
  assert.equal(state.booking?.roomId, '201');
  const duplicate = state.confirmHotelBooking();
  assert.equal(duplicate.ok, false);
  assert.equal(state.wallet, 380);
  assert.equal(state.inventory.length, 1);
  assert.equal(walletEvents.length, 1);
});

test('insufficient wallet blocks reservation without side effects', () => {
  const events = new EventBus();
  const state = new GameState(events);
  state.wallet = 25;
  const result = state.confirmHotelBooking();
  assert.equal(result.ok, false);
  assert.equal(state.wallet, 25);
  assert.equal(state.booking, null);
  assert.deepEqual(state.inventory, []);
});

test('weather emits a state change and cycles through the declared weather set', () => {
  const events = new EventBus();
  const weather = new WeatherSystem(events);
  const changes = [];
  events.on('weather:changed', (event) => changes.push(event.weather));
  assert.equal(weather.cycle(500), 'cloudy');
  assert.equal(weather.cycle(501), 'rain');
  assert.deepEqual(changes, ['cloudy', 'rain']);
});

test('weather restore schedules its next transition relative to the restored world clock', () => {
  const weather = new WeatherSystem(new EventBus());
  weather.restore('rain', 900);
  weather.update(1079);
  assert.equal(weather.current, 'rain');
  weather.update(1080);
  assert.equal(weather.current, 'fog');
});

test('world clock snapshot restores its canonical tick and game time', () => {
  const clock = new WorldClockSystem();
  clock.setTime(54_000, 16_200);
  const snapshot = clock.snapshot();
  assert.equal(snapshot.tick, 16_200);
  assert.equal(snapshot.totalGameSeconds, 54_000);
  assert.equal(snapshot.hour, 15);
});
