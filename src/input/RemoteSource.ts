import { emptyInput, type InputSource, type PlayerInput } from './InputManager';

/**
 * Entrada del jugador que está en otro dispositivo. El servidor de LAN no
 * simula nada: el anfitrión recibe acá los botones del invitado y los usa
 * como si fueran un segundo teclado.
 */
export class RemoteSource implements InputSource {
  private current: PlayerInput = emptyInput();

  set(input: PlayerInput): void {
    this.current = {
      left: Boolean(input.left),
      right: Boolean(input.right),
      jump: Boolean(input.jump),
      kick: Boolean(input.kick),
    };
  }

  clear(): void {
    this.current = emptyInput();
  }

  sample(): [PlayerInput, PlayerInput] {
    return [emptyInput(), { ...this.current }];
  }
}
