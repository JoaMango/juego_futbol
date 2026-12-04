import { BALL_KINDS, DIZZY_IMPACT, type BallKind, type BallKindDef } from '../balls';
import { BALL, GROUND_Y } from '../config';
import { clamp, closestPoint, type Rect } from '../core/math';
import { FIELD } from '../field';

/** Obstáculo móvil (un jugador) contra el que choca la pelota. */
export interface BallObstacle {
  rect: Rect;
  vx: number;
  vy: number;
  /** Tiene el botón de patear apretado: la pelota frena en seco contra él. */
  brake: boolean;
  /** Pelota pesada que le pegó de frente o desde arriba sin patear. */
  onDizzy?: () => void;
}

/** Avance máximo por subpaso: con esto la pelota no atraviesa el travesaño. */
const MAX_SUBSTEP = 2.5;

/**
 * Dirección (normalizada) en la que sale la pelota al patearla desde el pie.
 * La usa la patada y también la línea de puntos que muestra el tiro.
 */
export function aimDirection(
  dx: number,
  dy: number,
  facing: 1 | -1,
): { nx: number; ny: number } {
  let ax = dx;
  let ay = dy;
  let len = Math.hypot(ax, ay);

  if (len < 0.001) {
    ax = facing;
    ay = -0.3;
    len = Math.hypot(ax, ay);
  }

  // Sesgo hacia adelante y sobre todo hacia arriba: tiro con comba, no recto.
  let nx = (ax / len) * 0.6 + facing * 0.3;
  let ny = (ay / len) * 0.6 - 0.75;

  // Nunca para atrás: si la pelota quedó detrás del pie, el tiro sale
  // igual para adelante (que no la patee lo filtra `Player.tryKick`).
  if (nx * facing < 0) nx = facing * 0.3;

  let nlen = Math.hypot(nx, ny) || 1;
  nx /= nlen;
  ny /= nlen;

  // Bien para arriba, pero nunca de punta: como máximo 66° (no 90°).
  const steepest = -2.25;
  if (ny < steepest * Math.abs(nx)) {
    ny = steepest * Math.abs(nx);
    nlen = Math.hypot(nx, ny) || 1;
    nx /= nlen;
    ny /= nlen;
  }

  return { nx, ny };
}

/**
 * Trayectoria real (con gravedad y freno del aire) que tendría la pelota
 * pateada con esa velocidad: puntos cada `spacing` px, hasta `length` px de
 * vuelo. Se corta si la pelota tocaría el piso o una pared.
 */
export function aimPath(
  x: number,
  y: number,
  vx: number,
  vy: number,
  length: number,
  spacing = 9,
  gravity: number = BALL.gravity,
  radius: number = BALL.radius,
): { x: number; y: number }[] {
  const r = radius;
  const dt = 1 / 240;
  const points: { x: number; y: number }[] = [];

  let px = x;
  let py = y;
  let speedX = vx;
  let speedY = vy;
  let flown = 0;
  let next = r + 4;

  for (let i = 0; i < 900 && flown <= next + length; i += 1) {
    speedY += gravity * dt;
    speedX *= Math.exp(-BALL.airDrag * dt);
    flown += Math.hypot(speedX, speedY) * dt;
    px += speedX * dt;
    py += speedY * dt;

    // Si la pelota chocaría con el piso o una pared, la línea se corta.
    if (py + r >= GROUND_Y || px - r < FIELD.minX || px + r > FIELD.maxX) break;
    if (flown < next) continue;

    points.push({ x: px, y: py });
    next += spacing;
  }

  return points;
}

/**
 * Pelota arcade:
 * - cae y rebota contra el suelo, las paredes y los travesaños,
 * - rueda con fricción,
 * - se puede patear (recibe una velocidad y además gira),
 * - no la dispara un choque con un jugador: sólo se deja empujar.
 */
export class Ball {
  x = 0;
  y = 0;
  vx = 0;
  vy = 0;
  /** Ángulo visual de giro (la pelota es simétrica). */
  angle = 0;
  /** Qué pelota es: la normal o una especial que salió de la burbuja. */
  kind: BallKind = 'normal';

  /** Tamaño, peso y rebote de esta pelota. */
  get def(): BallKindDef {
    return BALL_KINDS[this.kind];
  }

  get radius(): number {
    return this.def.radius;
  }

  /** Sin choques con jugadores justo después de una patada. */
  private kickGrace = 0;

  reset(x: number, y: number): void {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.angle = 0;
    this.kind = 'normal';
    this.kickGrace = 0;
  }

  /**
   * Se transforma en otra pelota al tocar la burbuja. Si es más grande se
   * corre para no quedar metida en el piso ni en las paredes.
   */
  setKind(kind: BallKind): void {
    if (kind === this.kind) return;
    this.kind = kind;

    const r = this.radius;
    if (this.y + r > GROUND_Y) this.y = GROUND_Y - r;
    this.x = clamp(this.x, FIELD.minX + r, FIELD.maxX - r);
  }

  /** Marea al rival si una pelota pesada le pega de frente o desde arriba. */
  private maybeDizzy(
    obstacle: BallObstacle,
    nx: number,
    ny: number,
    incoming: number,
  ): void {
    if (!this.def.dizzy || obstacle.brake) return;
    // De frente (rebota para el costado) o cayéndole desde arriba.
    if (Math.abs(nx) < 0.55 && ny > -0.4) return;
    if (incoming > -DIZZY_IMPACT) return;
    obstacle.onDizzy?.();
  }

  step(dt: number, obstacles: readonly BallObstacle[] = []): void {
    this.vy += this.def.gravity * dt;
    this.vx *= Math.exp(-BALL.airDrag * dt);
    if (this.kickGrace > 0) this.kickGrace = Math.max(0, this.kickGrace - dt);

    // La pelota pateada puede viajar 25 px por paso y el travesaño mide unos
    // pocos píxeles: se mueve en subpasos para no colarse dentro del arco.
    const travel = Math.hypot(this.vx, this.vy) * dt;
    const steps = Math.min(16, Math.max(1, Math.ceil(travel / MAX_SUBSTEP)));
    const sub = dt / steps;

    for (let i = 0; i < steps; i += 1) {
      this.x += this.vx * sub;
      this.y += this.vy * sub;
      this.resolveWorld(sub);

      // Contra los jugadores también en subpasos: pateada a fondo, la pelota
      // no los atraviesa. Si están pateando, la frenan en seco.
      if (this.kickGrace <= 0) {
        for (const obstacle of obstacles) {
          this.resolvePlayer(obstacle, sub);
        }
      }
    }

    const speed = Math.hypot(this.vx, this.vy);
    if (speed > BALL.maxSpeed) {
      const k = BALL.maxSpeed / speed;
      this.vx *= k;
      this.vy *= k;
    }

    this.angle += (this.vx / this.radius) * dt;
  }

  /** Suelo, techo, paredes laterales y travesaños. */
  private resolveWorld(dt: number): void {
    const r = this.radius;

    if (this.y - r < 0) {
      this.y = r;
      if (this.vy < 0) this.vy *= -0.5;
    }

    if (this.y + r >= GROUND_Y) {
      this.y = GROUND_Y - r;
      this.vy = this.vy > 60 ? -this.vy * this.def.bounce : 0;
      this.vx *= Math.exp(-BALL.groundFriction * dt);
    }

    // Paredes de la cancha: en la chica la pelota no sale del pasto.
    if (this.x - r < FIELD.minX) {
      this.x = FIELD.minX + r;
      if (this.vx < 0) this.vx = -this.vx * BALL.wallRestitution;
    }
    if (this.x + r > FIELD.maxX) {
      this.x = FIELD.maxX - r;
      if (this.vx > 0) this.vx = -this.vx * BALL.wallRestitution;
    }

    // Travesaños: sólo el ancho del arco, pegados a la boca.
    const { left, right } = FIELD;
    this.resolveRect(left.crossbar, BALL.wallRestitution);
    this.resolveRect(right.crossbar, BALL.wallRestitution);

    // La pelota no puede quedarse dormida arriba del arco (nadie la alcanza):
    // el travesaño la desliza hacia la cancha.
    this.slideOffRoof(left.crossbar, 1, dt);
    this.slideOffRoof(right.crossbar, -1, dt);
  }

  private slideOffRoof(bar: Rect, toward: number, dt: number): void {
    const onTop = Math.abs(this.y + this.radius - bar.y) < 0.75;
    const onSpan = this.x > bar.x - this.radius && this.x < bar.x + bar.w + this.radius;
    if (!onTop || !onSpan) return;
    this.vx += toward * 420 * dt;
  }

  /**
   * Choque con un jugador.
   * - Con el botón de patear apretado (`brake`) la pelota frena en seco: se
   *   corre para el costado que haga falta y se queda quieta, sin rebotar.
   * - Con el botón suelto rebota apenas: se la empuja, nunca sale disparada.
   * Si un jugador le cae encima, sale para arriba pero flojo.
   */
  resolvePlayer(obstacle: BallObstacle, dt: number): void {
    const rect = obstacle.rect;
    const r = this.radius;
    const near = closestPoint(this.x, this.y, rect);
    const dx = this.x - near.x;
    const dy = this.y - near.y;
    const dist = Math.hypot(dx, dy);

    if (dist > r) return;

    const onGround = this.y + r >= GROUND_Y - 0.5;
    const overlapsX = this.x + r > rect.x && this.x - r < rect.x + rect.w;

    // Apoyada en el pasto, la pelota no se hunde: si el choque la empujaría
    // contra el piso (o el centro quedó dentro del jugador), sale por el
    // costado más cercano.
    if (overlapsX && (dist < 0.001 || (onGround && dy > 0))) {
      this.pushSideways(obstacle);
      return;
    }

    let nx: number;
    let ny: number;
    if (dist > 0.001) {
      nx = dx / dist;
      ny = dy / dist;
    } else {
      nx = 0;
      ny = -1;
    }

    // La cabeza no es plana: arriba el empuje se inclina hacia el costado más
    // cercano, así la pelota rebota para un lado en vez de quedarse quieta.
    if (ny < -0.35) {
      const side = this.x < rect.x + rect.w / 2 ? -1 : 1;
      nx = nx * 0.5 + side * 0.5;
      const nlen = Math.hypot(nx, ny) || 1;
      nx /= nlen;
      ny /= nlen;
    }

    // Pelota pesada que le pega de frente o desde arriba mientras el jugador
    // no está apretando patear: lo marea. Pateando sólo la frena, no lo marea.
    const incoming = (this.vx - obstacle.vx) * nx + (this.vy - obstacle.vy) * ny;
    this.maybeDizzy(obstacle, nx, ny, incoming);

    this.x += nx * (r - dist);
    this.y += ny * (r - dist);

    // Y encima de la cabeza rueda para un lado, aunque el jugador esté
    // apretando patear: nunca se queda parada arriba del todo.
    if (ny < -0.35) {
      const side = this.x < rect.x + rect.w / 2 ? -1 : 1;
      this.x += side * BALL.headSlide * dt;
    }

    // Pateando: la deja clavada donde la tocó.
    if (obstacle.brake) {
      this.vx = 0;
      this.vy = 0;
      return;
    }

    // Suelto: devuelve sólo una parte de la velocidad que entraba.
    const rel = (this.vx - obstacle.vx) * nx + (this.vy - obstacle.vy) * ny;
    if (rel < 0) {
      this.vx -= (1 + BALL.playerRestitution) * rel * nx;
      this.vy -= (1 + BALL.playerRestitution) * rel * ny;
    }

    this.vx = clamp(this.vx, -BALL.pushSpeed, BALL.pushSpeed);
    this.vy = clamp(this.vy, -BALL.pushSpeed, BALL.pushSpeed);
  }

  /**
   * Saca la pelota de encima del jugador, sin excepción: si quedó metida en el
   * cuerpo (pateando o empujada) la corre al costado más cercano.
   */
  pushOut(rect: Rect): void {
    const r = this.radius;
    const near = closestPoint(this.x, this.y, rect);
    const dx = this.x - near.x;
    const dy = this.y - near.y;
    const dist = Math.hypot(dx, dy);

    if (dist > 0.001) {
      if (dist >= r) return;
      this.x += (dx / dist) * (r - dist);
      this.y += (dy / dist) * (r - dist);
      return;
    }

    // El centro quedó dentro del cuerpo: sale por el costado más cercano.
    const side = this.x < rect.x + rect.w / 2 ? -1 : 1;
    this.x = side < 0 ? rect.x - r : rect.x + rect.w + r;
  }

  /** Saca la pelota por el costado del jugador, sin hundirla en el piso. */
  private pushSideways(obstacle: BallObstacle): void {
    const rect = obstacle.rect;
    const r = this.radius;
    const side = this.x < rect.x + rect.w / 2 ? -1 : 1;

    this.x = side < 0 ? rect.x - r : rect.x + rect.w + r;

    // Pateando: la pelota queda quieta al costado, sin rebotar.
    if (obstacle.brake) {
      this.vx = 0;
      this.vy = 0;
      return;
    }

    // Rebote suave: se lleva una parte chica de la velocidad del jugador.
    const rel = (this.vx - obstacle.vx) * side;
    this.maybeDizzy(obstacle, side, 0, rel);
    if (rel < 0) this.vx -= (1 + BALL.playerRestitution) * rel * side;
    this.vx = clamp(this.vx, -BALL.pushSpeed, BALL.pushSpeed);

    // Si el jugador le cae encima, salta para arriba, pero flojo.
    if (obstacle.vy > 120) this.vy = -Math.min(obstacle.vy * 0.35, BALL.popMax);
  }

  /** Rebote de la pelota (círculo) contra un rectángulo sólido. */
  resolveRect(rect: Rect, restitution: number): void {
    const r = this.radius;
    const near = closestPoint(this.x, this.y, rect);

    const dx = this.x - near.x;
    const dy = this.y - near.y;
    const dist = Math.hypot(dx, dy);

    if (dist > r) return;

    let nx: number;
    let ny: number;
    let depth = dist;

    if (dist > 0.0001) {
      nx = dx / dist;
      ny = dy / dist;
    } else {
      // El centro quedó dentro del rectángulo: empujamos por el lado más corto.
      const toLeft = this.x - rect.x;
      const toRight = rect.x + rect.w - this.x;
      const toTop = this.y - rect.y;
      const toBottom = rect.y + rect.h - this.y;
      const smallest = Math.min(toLeft, toRight, toTop, toBottom);

      if (smallest === toTop) {
        nx = 0;
        ny = -1;
      } else if (smallest === toBottom) {
        nx = 0;
        ny = 1;
      } else if (smallest === toLeft) {
        nx = -1;
        ny = 0;
      } else {
        nx = 1;
        ny = 0;
      }
      depth = 0;
    }

    this.x += nx * (r - depth);
    this.y += ny * (r - depth);

    const normalSpeed = this.vx * nx + this.vy * ny;
    if (normalSpeed >= 0) return;

    this.vx -= (1 + restitution) * normalSpeed * nx;
    this.vy -= (1 + restitution) * normalSpeed * ny;
  }

  /**
   * Patada: la pelota sale desde `foot` con la fuerza y dirección del golpe.
   * Las pesadas salen más lentas: `def.kick` les baja la fuerza.
   */
  kick(footX: number, footY: number, power: number, facing: 1 | -1): void {
    const { nx, ny } = aimDirection(this.x - footX, this.y - footY, facing);
    const impulse = power * this.def.kick;

    this.vx = nx * impulse;
    this.vy = ny * impulse;
    this.kickGrace = BALL.kickGrace;
  }
}
