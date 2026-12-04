/**
 * La lógica del jugador nunca lee el teclado ni la pantalla táctil:
 * recibe un `PlayerInput`. Así se pueden sumar fuentes (teclado, táctil,
 * IA, gamepad) sin tocar el gameplay.
 */
export interface PlayerInput {
  left: boolean;
  right: boolean;
  jump: boolean;
  kick: boolean;
}

export function emptyInput(): PlayerInput {
  return { left: false, right: false, jump: false, kick: false };
}

export function mergeInput(target: PlayerInput, other: PlayerInput): void {
  target.left = target.left || other.left;
  target.right = target.right || other.right;
  target.jump = target.jump || other.jump;
  target.kick = target.kick || other.kick;
}

export interface InputSource {
  /** Entrada de cada jugador humano: índice 0 = J1, índice 1 = J2. */
  sample(): [PlayerInput, PlayerInput];
}

export class InputManager {
  private readonly sources: InputSource[] = [];

  add(source: InputSource): void {
    this.sources.push(source);
  }

  sample(): [PlayerInput, PlayerInput] {
    const player1 = emptyInput();
    const player2 = emptyInput();

    for (const source of this.sources) {
      const [a, b] = source.sample();
      mergeInput(player1, a);
      mergeInput(player2, b);
    }

    return [player1, player2];
  }
}
