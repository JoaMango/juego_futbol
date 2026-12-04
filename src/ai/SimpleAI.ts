import { WORLD } from '../config';
import type { Ball } from '../entities/Ball';
import type { Player } from '../entities/Player';
import { FIELD } from '../field';
import { emptyInput, type PlayerInput } from '../input/InputManager';

/** Cada cuánto vuelve a pensar (no reacciona cuadro a cuadro). */
const THINK_INTERVAL = 0.1;
/** La IA corre más lenta que el jugador humano. */
const SPEED_SCALE = 0.62;
/** Descanso después de patear: no la persigue de inmediato. */
const REST_KICK = 0.5;
/** Descanso después de saltar. */
const REST_JUMP = 0.45;

/**
 * IA mínima para poder jugar 1v1 solo. Devuelve un `PlayerInput`, igual que
 * el teclado o los botones táctiles: el jugador no sabe quién lo controla.
 * Juega tranquila: más lenta, con pausas, salta poco y espera en su mitad.
 */
export class SimpleAI {
  private readonly input: PlayerInput = emptyInput();
  private thinkTimer = 0;
  private restTimer = 0;

  think(dt: number, me: Player, ball: Ball): PlayerInput {
    me.moveScale = SPEED_SCALE;
    this.restTimer = Math.max(0, this.restTimer - dt);

    this.thinkTimer -= dt;
    if (this.thinkTimer > 0) return this.input;
    this.thinkTimer = THINK_INTERVAL;

    this.input.left = false;
    this.input.right = false;
    this.input.jump = false;
    this.input.kick = false;

    // Controla al equipo derecho: defiende el arco de la derecha, así que
    // espera cerca de su arco y sólo sale si la pelota está de su lado.
    const homeX = FIELD.playArea.maxX - me.w - 90;
    const mine = ball.x > WORLD.width / 2 - 90;
    const near = Math.abs(ball.x - me.centerX) < 170;
    const targetX = mine || near ? ball.x + 20 : homeX;

    if (this.restTimer <= 0) {
      if (me.centerX > targetX + 10) this.input.left = true;
      else if (me.centerX < targetX - 10) this.input.right = true;
    }

    const dx = Math.abs(ball.x - me.centerX);
    const dy = ball.y - me.centerY;

    // Salta poco y sólo si la pelota viene alta y cerca.
    const jump = this.restTimer <= 0 && me.grounded && dy < -40 && dx < 70;
    // Patea cuando la pelota le queda a tiro de pie.
    const kick = this.restTimer <= 0 && dx < 34 && dy > -30;

    this.input.jump = jump;
    this.input.kick = kick;

    if (jump) this.restTimer = REST_JUMP;
    if (kick) this.restTimer = REST_KICK;

    return this.input;
  }
}
