import * as THREE from 'three';
import './styles.css';
import { EventBus } from './core/EventBus';
import { WorldClockSystem } from './core/WorldClock';
import { WeatherSystem } from './core/WeatherSystem';
import { GameState } from './core/GameState';
import { GameRenderer } from './rendering/GameRenderer';
import { buildCityWorld } from './world/WorldBuilder';
import { NPCSimulationSystem } from './characters/NPCSimulationSystem';
import { InteractionSystem } from './interactions/InteractionSystem';
import { InputController } from './input/InputController';
import { CollisionWorld } from './physics/CollisionWorld';
import { SaveSystem } from './save/SaveSystem';
import { HUD } from './ui/HUD';

const $ = <T extends HTMLElement>(id: string): T => {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing required element #${id}`);
  return element as T;
};

async function boot(): Promise<void> {
  const canvas = $('game-canvas') as HTMLCanvasElement;
  const hud = new HUD();
  let renderer: GameRenderer;
  try {
    renderer = new GameRenderer(canvas);
  } catch (error) {
    hud.showError(`The 3D renderer could not start. This build requires a browser with WebGL2 support.\n\n${String(error)}`);
    return;
  }

  const events = new EventBus();
  const clock = new WorldClockSystem();
  const weather = new WeatherSystem(events);
  const gameState = new GameState(events);
  const saveSystem = new SaveSystem();
  const world = buildCityWorld(renderer.scene, (light) => renderer.registerStreetLight(light));
  const npcs = new NPCSimulationSystem(renderer.scene, world.conciergeRoute);
  const collisions = new CollisionWorld(world.colliders);
  const input = new InputController(canvas);
  const interactions = new InteractionSystem();

  let yaw = 0;
  let pitch = 0;
  let started = false;
  let autosaveElapsed = 0;
  let fpsElapsed = 0;
  let fpsFrames = 0;
  let fpsValue = 0;
  let currentPlayer = { x: renderer.camera.position.x, z: renderer.camera.position.z };

  function refreshPhone(): void {
    if (hud.isPhoneOpen()) {
      const activeTab = document.querySelector<HTMLButtonElement>('[data-phone-tab].active')?.dataset.phoneTab ?? 'map';
      hud.openPhone(activeTab, gameState, currentPlayer);
    }
  }

  function snapshotForSave() {
    return gameState.snapshot(
      { x: renderer.camera.position.x, z: renderer.camera.position.z, yaw, pitch },
      clock.totalGameSecondsValue,
      clock.snapshot().tick,
      weather.current
    );
  }

  async function saveGame(showMessage = true): Promise<void> {
    try {
      await saveSystem.save(snapshotForSave());
      events.emit('save:completed', { timestamp: Date.now() });
      if (showMessage) hud.showToast('Game saved on this device.', 'success');
    } catch (error) {
      hud.showToast(`Save failed: ${String(error)}`, 'warning');
    }
  }

  const saved = await saveSystem.load();
  if (saved) {
    gameState.restore(saved);
    clock.setTime(saved.totalGameSeconds, saved.tick);
    weather.restore(saved.weather, clock.snapshot().totalGameMinutes);
    renderer.camera.position.set(saved.player.x, 1.72, saved.player.z);
    yaw = saved.player.yaw;
    pitch = saved.player.pitch;
    renderer.camera.rotation.order = 'YXZ';
    renderer.camera.rotation.set(pitch, yaw, 0);
    currentPlayer = { x: saved.player.x, z: saved.player.z };
    hud.showToast('Previous local save restored.', 'success');
  }

  // All visible UI reads from the same authoritative game state.
  hud.updateClock(clock.snapshot());
  hud.updateWeather(weather.current);
  hud.updateWallet(gameState.wallet);
  $('district-readout').textContent = 'CENTRAL DISTRICT';
  events.on('wallet:changed', ({ balance }) => {
    hud.updateWallet(balance);
    refreshPhone();
  });
  events.on('weather:changed', ({ weather: current }) => {
    hud.updateWeather(current);
    hud.showToast(`Weather changed: ${current}.`, 'normal');
  });
  events.on('booking:confirmed', ({ roomId }) => {
    hud.showToast(`Room ${roomId} reserved. Keycard added to your bag.`, 'success');
  });
  events.on('save:completed', () => {
    // Kept as a typed event for UI, debug and persistence instrumentation.
  });

  interactions.register({
    id: 'hotel-entrance',
    label: () => world.door.open ? 'Close hotel entrance' : 'Open hotel entrance',
    object: world.door.group,
    maxDistance: 4.5,
    execute: () => {
      world.door.open = !world.door.open;
      return world.door.open ? 'The hotel entrance is opening.' : 'The hotel entrance is closing.';
    }
  });

  const receptionist = npcs.getReceptionist();
  interactions.register({
    id: receptionist.id,
    label: 'Talk to Mira · Receptionist',
    object: world.landmarkObjects.receptionTerminal,
    maxDistance: 3.4,
    unavailableReason: () => npcs.isReceptionOpen(clock.snapshot().totalGameMinutes) ? null : 'Reception is closed · 08:00–22:00',
    execute: () => {
      const booking = gameState.booking;
      hud.openDialog({
        eyebrow: 'THE SARAS HOTEL  /  RECEPTION',
        title: booking ? 'Welcome back.' : 'Good morning. Welcome in.',
        copy: booking
          ? `Your reservation for Room ${booking.roomId} is confirmed. Your keycard is in your bag. The full guest check-in and room floor are part of a later hotel milestone.`
          : 'I am Mira, the receptionist. I can reserve Room 201 for ₹120 in the in-game wallet. This is a local game transaction, not a real payment.',
        actions: booking
          ? [{ label: `VIEW ROOM ${booking.roomId} RESERVATION`, callback: () => hud.showToast(`Booking ${booking.id} · Room ${booking.roomId} · Paid ₹${booking.amount}.`, 'success') }]
          : [
              { label: 'RESERVE ROOM 201  ·  ₹120', callback: () => {
                const result = gameState.confirmHotelBooking();
                if (result.ok) {
                  hud.closeDialog();
                  hud.showToast(result.message, 'success');
                  refreshPhone();
                } else {
                  hud.showToast(result.message, 'warning');
                }
              } },
              { label: 'ASK ABOUT THE HOTEL', secondary: true, callback: () => hud.openDialog({
                eyebrow: 'THE SARAS HOTEL', title: 'A city-centre stay',
                copy: 'The lobby and reception are playable in this milestone. The restaurant, guest rooms, service lift, housekeeping and full check-in sequence are on the implementation roadmap.'
              }) }
            ]
      });
      return 'Mira is ready to help at reception.';
    }
  });

  const concierge = npcs.npcs.find((npc) => npc.role === 'Concierge');
  if (concierge) {
    interactions.register({
      id: concierge.id,
      label: `Talk to ${concierge.name} · Concierge`,
      object: concierge.root,
      maxDistance: 3.2,
      execute: () => {
        hud.openDialog({
          eyebrow: 'HOTEL LOBBY  /  CONCIERGE',
          title: 'Need a hand?',
          copy: 'The central district is just outside. I am on lobby duty and make regular rounds between the entrance and reception. The full luggage and guest-delivery routine is planned for the hotel milestone.'
        });
        return `${concierge.name} greets you.`;
      }
    });
  }

  interactions.register({
    id: 'hotel-lift-panel',
    label: 'Use hotel lift panel',
    object: world.landmarkObjects.elevatorButton,
    maxDistance: 2.8,
    unavailableReason: () => 'Lift travel is not implemented in this milestone',
    execute: () => 'Lift unavailable.'
  });

  const startButton = $('start-button');
  startButton.addEventListener('click', () => {
    if (started) return;
    started = true;
    hud.enterGame();
    input.requestPointerLock();
  });

  const interact = (): void => {
    const result = interactions.execute();
    hud.showToast(result.message, result.ok ? 'normal' : 'warning');
    if (result.ok && result.targetId) events.emit('interaction:completed', { targetId: result.targetId, message: result.message });
  };
  $('mobile-interact').addEventListener('click', interact);
  $('phone-button').addEventListener('click', () => {
    if (hud.isPhoneOpen()) hud.closePhone();
    else hud.openPhone('map', gameState, currentPlayer);
  });
  $('mobile-phone').addEventListener('click', () => {
    if (hud.isPhoneOpen()) hud.closePhone();
    else hud.openPhone('map', gameState, currentPlayer);
  });
  $('phone-close').addEventListener('click', () => hud.closePhone());
  document.querySelectorAll<HTMLButtonElement>('[data-phone-tab]').forEach((button) => {
    button.addEventListener('click', () => hud.openPhone(button.dataset.phoneTab ?? 'map', gameState, currentPlayer));
  });
  $('dialog-close').addEventListener('click', () => hud.closeDialog());
  $('weather-button').addEventListener('click', () => weather.cycle(clock.snapshot().totalGameMinutes));
  $('save-button').addEventListener('click', () => void saveGame(true));
  document.addEventListener('contextmenu', (event) => event.preventDefault());

  const clockSnapshot = clock.snapshot();
  hud.updateClock(clockSnapshot);
  hud.hideLoading();

  const playerForward = new THREE.Vector3();
  const playerRight = new THREE.Vector3();
  const movement = new THREE.Vector3();
  const clockDisplay = (): void => {
    const snapshot = clock.consumeMinuteChanged();
    if (snapshot) {
      hud.updateClock(snapshot);
      events.emit('clock:minute', { totalMinutes: snapshot.totalGameMinutes, hour: snapshot.hour, minute: snapshot.minute });
    }
  };

  let lastFrame = performance.now();
  function frame(now: number): void {
    if (started && input.consumePhone() && hud.dialogPanel.hidden) {
      if (hud.isPhoneOpen()) hud.closePhone();
      else hud.openPhone('map', gameState, currentPlayer);
    }
    const realDelta = Math.min((now - lastFrame) / 1000, 0.05);
    lastFrame = now;

    const overlayOpen = hud.overlayOpen();
    clock.paused = !started || overlayOpen;

    if (started && !overlayOpen) {
      const look = input.consumeLookDelta();
      yaw -= look.x;
      pitch = THREE.MathUtils.clamp(pitch - look.y, -1.25, 1.25);
      renderer.camera.rotation.order = 'YXZ';
      renderer.camera.rotation.set(pitch, yaw, 0);

      const controls = input.getMovement();
      playerForward.set(-Math.sin(yaw), 0, -Math.cos(yaw));
      playerRight.set(Math.cos(yaw), 0, -Math.sin(yaw));
      movement.set(0, 0, 0).addScaledVector(playerForward, controls.y).addScaledVector(playerRight, controls.x);
      if (movement.lengthSq() > 1) movement.normalize();
      movement.multiplyScalar(4.4 * realDelta);
      const result = collisions.move(renderer.camera.position.x, renderer.camera.position.z, movement.x, movement.z, 0.38);
      renderer.camera.position.x = result.x;
      renderer.camera.position.z = result.z;
      renderer.camera.position.y = 1.72;
      currentPlayer = { x: result.x, z: result.z };

      if (input.consumeInteract()) interact();
    } else {
      input.consumeLookDelta();
      input.consumeInteract();
    }

    clock.advance(realDelta, (step, snapshot) => {
      world.door.update(step);
      npcs.update(step, snapshot.totalGameMinutes, renderer.camera.position);
      weather.update(snapshot.totalGameMinutes);
      for (const traffic of world.traffic) {
        traffic.root.position.x += traffic.speed * step;
        if (traffic.root.position.x > 76) traffic.root.position.x = -76;
        if (traffic.root.position.x < -76) traffic.root.position.x = 76;
      }
    });
    clockDisplay();

    const totalMinutes = clock.snapshot().totalGameMinutes;
    renderer.updateEnvironment(totalMinutes, weather.current, realDelta);
    const target = started && !overlayOpen ? interactions.update(renderer.camera) : null;
    hud.setInteractionPrompt(target ? interactions.prompt() : null);

    autosaveElapsed += realDelta;
    if (started && autosaveElapsed > 75) {
      autosaveElapsed = 0;
      void saveGame(false);
    }

    fpsElapsed += realDelta;
    fpsFrames += 1;
    if (fpsElapsed >= 0.75) {
      fpsValue = Math.round(fpsFrames / fpsElapsed);
      hud.updatePerformance(fpsValue, renderer.renderer.info.render.triangles, renderer.renderer.info.render.calls);
      fpsElapsed = 0;
      fpsFrames = 0;
    }

    renderer.render();
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
  window.addEventListener('beforeunload', () => {
    try { localStorage.setItem('saras-save-v1', JSON.stringify(snapshotForSave())); } catch { /* browser storage may be unavailable */ }
    input.dispose();
    events.clear();
  }, { once: true });
}

boot().catch((error: unknown) => {
  const screen = document.getElementById('error-screen');
  if (screen) {
    screen.hidden = false;
    screen.textContent = `The game failed during startup.\n\n${error instanceof Error ? error.stack ?? error.message : String(error)}`;
  }
});
