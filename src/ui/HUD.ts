import type { GameState } from '../core/GameState';
import type { ClockSnapshot } from '../core/WorldClock';

function byId<T extends HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing required UI element: #${id}`);
  return element as T;
}

export class HUD {
  readonly startScreen = byId('start-screen');
  readonly phonePanel = byId('phone-panel');
  readonly dialogPanel = byId('dialog-panel');
  readonly errorScreen = byId('error-screen');
  private readonly clock = byId('clock-readout');
  private readonly weather = byId('weather-readout');
  private readonly district = byId('district-readout');
  private readonly wallet = byId('wallet-readout');
  private readonly prompt = byId('interaction-prompt');
  private readonly toast = byId('toast');
  private readonly phoneContent = byId('phone-content');
  private toastTimeout = 0;
  private activePhoneTab = 'map';

  hideLoading(): void {
    const loading = document.getElementById('loading-screen');
    loading?.classList.add('loading-done');
    window.setTimeout(() => loading?.remove(), 500);
  }

  enterGame(): void {
    this.startScreen.classList.add('start-hidden');
    document.body.classList.add('game-active');
  }

  updateClock(snapshot: ClockSnapshot): void {
    const hour = String(snapshot.hour).padStart(2, '0');
    const minute = String(snapshot.minute).padStart(2, '0');
    this.clock.textContent = `DAY ${String(snapshot.day).padStart(2, '0')} · ${hour}:${minute}`;
  }

  updateWeather(weather: string): void {
    const icon = weather === 'rain' ? '☂' : weather === 'fog' ? '◌' : weather === 'cloudy' ? '☁' : '☀';
    this.weather.textContent = `${icon} ${weather.toUpperCase()}`;
  }

  updateWallet(balance: number): void {
    this.wallet.textContent = Math.floor(balance).toLocaleString('en-IN');
  }

  setInteractionPrompt(label: string | null): void {
    this.prompt.hidden = !label;
    this.prompt.textContent = label ?? '';
  }

  showToast(message: string, tone: 'normal' | 'success' | 'warning' = 'normal'): void {
    this.toast.textContent = message;
    this.toast.dataset.tone = tone;
    this.toast.classList.add('toast-visible');
    window.clearTimeout(this.toastTimeout);
    this.toastTimeout = window.setTimeout(() => this.toast.classList.remove('toast-visible'), 3400);
  }

  openPhone(tab: string, state: GameState, player: { x: number; z: number }): void {
    this.activePhoneTab = tab;
    this.phonePanel.hidden = false;
    document.querySelectorAll<HTMLButtonElement>('[data-phone-tab]').forEach((button) => {
      button.classList.toggle('active', button.dataset.phoneTab === tab);
    });
    if (tab === 'wallet') {
      this.phoneContent.innerHTML = `
        <div class="phone-balance-label">AVAILABLE BALANCE</div>
        <div class="phone-balance">₹${state.wallet.toLocaleString('en-IN')}</div>
        <div class="phone-row"><span>Last activity</span><b>${state.booking ? 'Hotel reservation · −₹120' : 'No transactions yet'}</b></div>
        <div class="phone-note">In-game wallet only. No real payment service is connected.</div>`;
    } else if (tab === 'inventory') {
      const items = state.inventory.length ? state.inventory.map((item) => `<div class="inventory-item"><span>▰</span><b>${item}</b></div>`).join('') : '<div class="phone-empty">Your bag is empty.</div>';
      this.phoneContent.innerHTML = `<div class="phone-section-title">YOUR BAG <small>${state.inventory.length} ITEMS</small></div>${items}`;
    } else {
      const mapX = Math.max(5, Math.min(95, 50 + player.x));
      const mapY = Math.max(5, Math.min(95, 48 + player.z * 0.75));
      this.phoneContent.innerHTML = `
        <div class="map-frame">
          <div class="map-road map-road-horizontal"></div><div class="map-road map-road-vertical"></div>
          <div class="map-block map-hotel"><b>HOTEL</b><small>THE SARAS</small></div>
          <div class="map-block map-park"><b>CITY PARK</b></div>
          <div class="map-player" style="left:${mapX}%;top:${mapY}%"><i></i><span>YOU</span></div>
          <div class="map-label map-label-north">N ↑</div>
        </div>
        <div class="phone-row"><span>Current district</span><b>Central District</b></div>
        <div class="phone-row"><span>World position</span><b>${player.x.toFixed(1)} m, ${player.z.toFixed(1)} m</b></div>
        <div class="phone-note">Map data represents the currently playable city block. Expanded districts are planned.</div>`;
    }
  }

  closePhone(): void {
    this.phonePanel.hidden = true;
  }

  isPhoneOpen(): boolean {
    return !this.phonePanel.hidden;
  }

  openDialog(options: { eyebrow: string; title: string; copy: string; actions?: Array<{ label: string; callback: () => void; secondary?: boolean }> }): void {
    byId('dialog-eyebrow').textContent = options.eyebrow;
    byId('dialog-title').textContent = options.title;
    byId('dialog-copy').textContent = options.copy;
    const actions = byId('dialog-actions');
    actions.replaceChildren();
    for (const action of options.actions ?? []) {
      const button = document.createElement('button');
      button.className = action.secondary ? 'secondary-button' : 'primary-button dialog-action';
      button.textContent = action.label;
      button.addEventListener('click', () => {
        action.callback();
      }, { once: true });
      actions.append(button);
    }
    this.dialogPanel.hidden = false;
  }

  closeDialog(): void {
    this.dialogPanel.hidden = true;
  }

  overlayOpen(): boolean {
    return !this.phonePanel.hidden || !this.dialogPanel.hidden;
  }

  updatePerformance(fps: number, triangles: number, calls: number): void {
    const value = triangles >= 1000 ? `${(triangles / 1000).toFixed(1)}K` : String(triangles);
    byId('performance-readout').textContent = `${fps} FPS · ${value} TRIANGLES · ${calls} CALLS`;
  }

  showError(message: string): void {
    this.errorScreen.hidden = false;
    this.errorScreen.textContent = message;
  }
}
