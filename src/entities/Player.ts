import type { CharacterDef } from '../characters';
import { GRAVITY, GROUND_Y, PLAYER, RULES } from '../config';
import { approach, clamp, type Rect } from '../core/math';
import { FIELD } from '../field';
import { emptyInput, type PlayerInput } from '../input/InputManager';
import type { PlayerNetState } from '../net/protocol';
import type { Ball } from './Ball';

export class Player {
  /** 0 = lado izquierdo (mira a la derecha), 1 = lado derecho (mira a la izquierda). */
  readonly side: 0 | 1;
  readonly character: CharacterDef;
  readonly facing: 1 | -1;
  readonly w = PLAYER.width;
  readonly h = PLAYER.height;

  /** Escala de velocidad (la IA la baja para jugar más tranquila). */
  moveScale = 1;

  /** Botón de patear apretado: frena la pelota y muestra el botín. */
  kicking = false;
  /** Se pateó en este cuadro (lo usa el juego para ver si le pegó al rival). */
  justKicked = false;
  /** Reloj de la animación del mareado (elige el fotograma). */
  dizzyClock = 0;

  x: number;
  y = GROUND_Y - PLAYER.height;
  vx = 0;
  vy = 0;
  grounded = true;

  private kickTimer = 0;
  private prevJump = false;
  private prevKick = false;

  /** Giro del botín mientras se patalea. */
  private bootTimer = 0;
  /** Mareo restante; sólo corre desde que el jugador está en el piso. */
  private stunTimer = 0;
  /** Lo marearon en el aire: primero cae y después se cuentan los 2 s. */
  private stunPending = false;
  /** Patadas seguidas que le pegó al rival. */
  private hitChain = 0;
  private hitChainTimer = 0;

  constructor(side: 0 | 1, character: CharacterDef, x: number) {
    this.side = side;
    this.character = character;
    this.facing = side === 0 ? 1 : -1;
    this.x = x;
  }

  get rect(): Rect {
    return { x: this.x, y: this.y, w: this.w, h: this.h };
  }

  get centerX(): number {
    return this.x + this.w / 2;
  }

  get centerY(): number {
    return this.y + this.h / 2;
  }

  /** Punta del pie: desde acá sale la patada y ahí se dibuja el botín. */
  get footX(): number {
    return this.centerX + this.facing * 14;
  }

  get footY(): number {
    return this.y + this.h * 0.85;
  }

  /** Ángulo del botín (contra las agujas del reloj), `null` si no gira. */
  get bootAngle(): number | null {
    if (this.bootTimer <= 0) return null;
    const t = 1 - this.bootTimer / RULES.bootSwing;
    return -Math.PI * 0.55 * Math.sin(Math.PI * t);
  }

  /** Mareado: no puede moverse, saltar ni patear. */
  get isDizzy(): boolean {
    return this.stunTimer > 0 || this.stunPending;
  }

  reset(x: number): void {
    this.x = x;
    this.y = GROUND_Y - this.h;
    this.vx = 0;
    this.vy = 0;
    this.grounded = true;
    this.kickTimer = 0;
    this.prevJump = false;
    this.prevKick = false;
    this.kicking = false;
    this.justKicked = false;
    this.bootTimer = 0;
    this.stunTimer = 0;
    this.stunPending = false;
    this.hitChain = 0;
    this.hitChainTimer = 0;
    this.dizzyClock = 0;
  }

  clampX(): void {
    const area = FIELD.playArea;
    this.x = clamp(this.x, area.minX, area.maxX - this.w);
  }

  /**
   * Le pegaron una patada: dos seguidas lo dejan mareado 2 s. Si está en el
   * aire, primero cae y recién ahí empiezan a correr los 2 s.
   */
  registerHit(): void {
    this.hitChain = this.hitChainTimer > 0 ? this.hitChain + 1 : 1;
    this.hitChainTimer = RULES.hitWindow;

    if (this.hitChain < RULES.hitChain) return;

    this.stun();
  }

  /**
   * Lo marea en el acto (caerle encima de la cabeza pateando). Si está en el
   * aire, primero cae y recién ahí empiezan los 2 s.
   */
  stun(): void {
    this.hitChain = 0;
    this.hitChainTimer = 0;
    this.stunTimer = 0;
    this.dizzyClock = 0;

    if (this.grounded) this.stunTimer = RULES.stunTime;
    else this.stunPending = true;
  }

  update(dt: number, rawInput: PlayerInput, ball: Ball): void {
    this.justKicked = false;
    this.kickTimer = Math.max(0, this.kickTimer - dt);
    this.bootTimer = Math.max(0, this.bootTimer - dt);
    this.hitChainTimer = Math.max(0, this.hitChainTimer - dt);

    // Mareado en el aire: los 2 s empiezan recién cuando apoya el pie.
    if (this.stunPending && this.grounded) {
      this.stunPending = false;
      this.stunTimer = RULES.stunTime;
      this.dizzyClock = 0;
    }
    if (this.stunTimer > 0) {
      this.stunTimer = Math.max(0, this.stunTimer - dt);
      this.dizzyClock += dt;
    }

    // Mareado no responde a los controles (igual cae por la gravedad).
    const input = this.isDizzy ? emptyInput() : rawInput;

    const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const targetVx = dir * PLAYER.runSpeed * this.character.stats.speed * this.moveScale;
    this.vx = approach(this.vx, targetVx, PLAYER.accel * dt);

    if (input.jump && !this.prevJump && this.grounded) {
      this.vy = -PLAYER.jumpSpeed * this.character.stats.jump;
      this.grounded = false;
    }
    this.prevJump = input.jump;

    this.vy += GRAVITY * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    if (this.y + this.h >= GROUND_Y) {
      this.y = GROUND_Y - this.h;
      this.vy = 0;
      this.grounded = true;
    } else {
      this.grounded = false;
    }

    if (this.y < 0) {
      this.y = 0;
      this.vy = 0;
    }

    this.clampX();

    this.kicking = input.kick;
    if (input.kick && !this.prevKick) this.tryKick(ball);
    this.prevKick = input.kick;
  }

  /** Lo que viaja por la red para dibujar a este jugador en el otro equipo. */
  netState(): PlayerNetState {
    return {
      x: this.x,
      y: this.y,
      vx: this.vx,
      vy: this.vy,
      kicking: this.kicking,
      dizzy: this.isDizzy,
      dizzyClock: this.dizzyClock,
      boot: this.bootTimer,
    };
  }

  /** Copia el estado que llegó del anfitrión (el invitado no simula). */
  applyNetState(state: PlayerNetState): void {
    this.x = state.x;
    this.y = state.y;
    this.vx = state.vx;
    this.vy = state.vy;
    this.kicking = state.kicking;
    this.bootTimer = state.boot;
    this.dizzyClock = state.dizzyClock;
    // Sólo para dibujar el mareado: el invitado no simula los tiempos.
    this.stunTimer = state.dizzy ? 0.1 : 0;
    this.stunPending = false;
    this.justKicked = false;
  }

  /**
   * Patea si la patada ya se enfrió. El botín se mueve siempre (aunque la
   * pelota no esté cerca): así también le puede pegar al rival.
   */
  private tryKick(ball: Ball): boolean {
    if (this.kickTimer > 0) return false;

    this.kickTimer = PLAYER.kickCooldown;
    this.bootTimer = RULES.bootSwing;
    this.justKicked = true;

    // No se patea para atrás: el botín se mueve igual (para marear al
    // rival) pero la pelota sólo sale si quedó adelante del jugador.
    if ((ball.x - this.centerX) * this.facing <= 0) return false;

    const dx = ball.x - this.footX;
    const dy = ball.y - this.footY;
    if (dx * dx + dy * dy > PLAYER.kickRadius * PLAYER.kickRadius) return false;

    ball.kick(this.footX, this.footY, PLAYER.kickImpulse * this.character.stats.power, this.facing);
    return true;
  }
}
