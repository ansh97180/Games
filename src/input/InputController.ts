export interface MovementInput {
  x: number;
  y: number;
}

export class InputController {
  private readonly keys = new Set<string>();
  private touchMove: MovementInput = { x: 0, y: 0 };
  private lookDeltaX = 0;
  private lookDeltaY = 0;
  private interactRequested = false;
  private phoneRequested = false;
  private movePointer: number | null = null;
  private lookPointer: number | null = null;
  private lastLookPosition = { x: 0, y: 0 };
  private stickCenter = { x: 0, y: 0 };
  private readonly stick: HTMLElement | null;
  private readonly knob: HTMLElement | null;
  private readonly mobile: boolean;

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.mobile = window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 760;
    this.stick = document.getElementById('move-stick');
    this.knob = document.getElementById('move-stick-knob');
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.clearInputs);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    document.addEventListener('mousemove', this.onMouseMove);
    canvas.addEventListener('pointerdown', this.onCanvasPointerDown);
    canvas.addEventListener('pointermove', this.onCanvasPointerMove);
    canvas.addEventListener('pointerup', this.onCanvasPointerUp);
    canvas.addEventListener('pointercancel', this.onCanvasPointerUp);
    this.stick?.addEventListener('pointerdown', this.onStickDown);
    this.stick?.addEventListener('pointermove', this.onStickMove);
    this.stick?.addEventListener('pointerup', this.onStickUp);
    this.stick?.addEventListener('pointercancel', this.onStickUp);
  }

  getMovement(): MovementInput {
    const keyboardX = Number(this.keys.has('KeyD') || this.keys.has('ArrowRight')) - Number(this.keys.has('KeyA') || this.keys.has('ArrowLeft'));
    const keyboardY = Number(this.keys.has('KeyW') || this.keys.has('ArrowUp')) - Number(this.keys.has('KeyS') || this.keys.has('ArrowDown'));
    const x = keyboardX !== 0 || keyboardY !== 0 ? keyboardX : this.touchMove.x;
    const y = keyboardX !== 0 || keyboardY !== 0 ? keyboardY : this.touchMove.y;
    const length = Math.hypot(x, y);
    if (length > 1) return { x: x / length, y: y / length };
    return { x, y };
  }

  consumeLookDelta(): MovementInput {
    const result = { x: this.lookDeltaX, y: this.lookDeltaY };
    this.lookDeltaX = 0;
    this.lookDeltaY = 0;
    return result;
  }

  consumeInteract(): boolean {
    const result = this.interactRequested;
    this.interactRequested = false;
    return result;
  }

  consumePhone(): boolean {
    const result = this.phoneRequested;
    this.phoneRequested = false;
    return result;
  }

  requestPointerLock(): void {
    if (!this.mobile && document.pointerLockElement !== this.canvas) {
      const request = this.canvas.requestPointerLock?.();
      if (request && typeof (request as Promise<void>).catch === 'function') (request as Promise<void>).catch(() => undefined);
    }
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.clearInputs);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    document.removeEventListener('mousemove', this.onMouseMove);
    this.canvas.removeEventListener('pointerdown', this.onCanvasPointerDown);
    this.canvas.removeEventListener('pointermove', this.onCanvasPointerMove);
    this.canvas.removeEventListener('pointerup', this.onCanvasPointerUp);
    this.canvas.removeEventListener('pointercancel', this.onCanvasPointerUp);
    this.stick?.removeEventListener('pointerdown', this.onStickDown);
    this.stick?.removeEventListener('pointermove', this.onStickMove);
    this.stick?.removeEventListener('pointerup', this.onStickUp);
    this.stick?.removeEventListener('pointercancel', this.onStickUp);
  }

  private onKeyDown = (event: KeyboardEvent): void => {
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) event.preventDefault();
    this.keys.add(event.code);
    if (event.code === 'KeyE' && !event.repeat) this.interactRequested = true;
    if (event.code === 'KeyM' && !event.repeat) this.phoneRequested = true;
  };

  private onKeyUp = (event: KeyboardEvent): void => {
    this.keys.delete(event.code);
  };

  private onPointerLockChange = (): void => {
    if (document.pointerLockElement !== this.canvas) this.keys.clear();
  };

  private onMouseMove = (event: MouseEvent): void => {
    if (document.pointerLockElement !== this.canvas) return;
    this.lookDeltaX += event.movementX * 0.0022;
    this.lookDeltaY += event.movementY * 0.0022;
  };

  private onCanvasPointerDown = (event: PointerEvent): void => {
    if (event.pointerType === 'mouse') {
      this.requestPointerLock();
      return;
    }
    if (event.pointerType !== 'touch') return;
    if (event.clientX < window.innerWidth * 0.43) return;
    this.lookPointer = event.pointerId;
    this.lastLookPosition = { x: event.clientX, y: event.clientY };
    this.canvas.setPointerCapture?.(event.pointerId);
  };

  private onCanvasPointerMove = (event: PointerEvent): void => {
    if (event.pointerType === 'touch' && event.pointerId === this.lookPointer) {
      const dx = event.clientX - this.lastLookPosition.x;
      const dy = event.clientY - this.lastLookPosition.y;
      this.lastLookPosition = { x: event.clientX, y: event.clientY };
      this.lookDeltaX += dx * 0.006;
      this.lookDeltaY += dy * 0.006;
    }
  };

  private onCanvasPointerUp = (event: PointerEvent): void => {
    if (event.pointerId === this.lookPointer) this.lookPointer = null;
  };

  private onStickDown = (event: PointerEvent): void => {
    event.preventDefault();
    this.movePointer = event.pointerId;
    const rect = this.stick!.getBoundingClientRect();
    this.stickCenter = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    this.stick?.setPointerCapture?.(event.pointerId);
    this.updateStick(event.clientX, event.clientY);
  };

  private onStickMove = (event: PointerEvent): void => {
    if (event.pointerId !== this.movePointer) return;
    this.updateStick(event.clientX, event.clientY);
  };

  private onStickUp = (event: PointerEvent): void => {
    if (event.pointerId !== this.movePointer) return;
    this.movePointer = null;
    this.touchMove = { x: 0, y: 0 };
    if (this.knob) this.knob.style.transform = 'translate(-50%, -50%)';
  };

  private updateStick(clientX: number, clientY: number): void {
    const maxRadius = (this.stick?.clientWidth ?? 120) * 0.32;
    let x = (clientX - this.stickCenter.x) / maxRadius;
    let y = (this.stickCenter.y - clientY) / maxRadius;
    const length = Math.hypot(x, y);
    if (length > 1) {
      x /= length;
      y /= length;
    }
    this.touchMove = { x, y };
    if (this.knob) this.knob.style.transform = `translate(calc(-50% + ${x * maxRadius}px), calc(-50% - ${y * maxRadius}px))`;
  }

  private clearInputs = (): void => {
    this.keys.clear();
    this.touchMove = { x: 0, y: 0 };
    this.movePointer = null;
    this.lookPointer = null;
    this.interactRequested = false;
    this.phoneRequested = false;
  };
}
