import { emptyInput, type InputSource, type PlayerInput } from './InputManager';

/**
 * Botones táctiles en pantalla. Cada botón usa eventos de puntero, así
 * funcionan varios dedos a la vez (multitouch) sin reescribir el gameplay.
 */
export class TouchSource implements InputSource {
  private readonly state: [PlayerInput, PlayerInput] = [emptyInput(), emptyInput()];

  constructor(root: HTMLElement) {
    root.querySelectorAll<HTMLButtonElement>('button[data-p]').forEach((button) => {
      const player = button.dataset.p === '1' ? 1 : 0;
      const action = button.dataset.a as keyof PlayerInput | undefined;
      if (!action) return;

      const set = (pressed: boolean): void => {
        this.state[player][action] = pressed;
        button.classList.toggle('is-pressed', pressed);
      };

      button.addEventListener('pointerdown', (event) => {
        event.preventDefault();
        button.setPointerCapture(event.pointerId);
        set(true);
      });
      button.addEventListener('pointerup', () => set(false));
      button.addEventListener('pointercancel', () => set(false));
      button.addEventListener('lostpointercapture', () => set(false));
      button.addEventListener('contextmenu', (event) => event.preventDefault());
    });
  }

  sample(): [PlayerInput, PlayerInput] {
    return [{ ...this.state[0] }, { ...this.state[1] }];
  }
}
