import { emptyInput, type InputSource, type PlayerInput } from './InputManager';

type Binding = Record<keyof PlayerInput, string[]>;

/** J1: A/D + W salto + F patada. J2: flechitas, ↑ salto + ↓ patada. */
const BINDINGS: Binding[] = [
  { left: ['KeyA'], right: ['KeyD'], jump: ['KeyW', 'Space'], kick: ['KeyF'] },
  { left: ['ArrowLeft'], right: ['ArrowRight'], jump: ['ArrowUp'], kick: ['ArrowDown'] },
];

export class KeyboardSource implements InputSource {
  private readonly state: [PlayerInput, PlayerInput] = [emptyInput(), emptyInput()];

  constructor(target: Window) {
    target.addEventListener('keydown', (event) => this.handle(event, true));
    target.addEventListener('keyup', (event) => this.handle(event, false));
    target.addEventListener('blur', () => {
      this.state[0] = emptyInput();
      this.state[1] = emptyInput();
    });
  }

  private handle(event: KeyboardEvent, pressed: boolean): void {
    let handled = false;

    BINDINGS.forEach((binding, player) => {
      const actions = Object.keys(binding) as Array<keyof PlayerInput>;
      for (const action of actions) {
        if (binding[action].includes(event.code)) {
          this.state[player][action] = pressed;
          handled = true;
        }
      }
    });

    if (handled) event.preventDefault();
  }

  sample(): [PlayerInput, PlayerInput] {
    return [{ ...this.state[0] }, { ...this.state[1] }];
  }
}
