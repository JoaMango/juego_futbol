import type { Sprites } from './assets';
import { COLORS, GOAL, GROUND_Y, WORLD } from './config';
import { drawSprite } from './core/draw';
import type { Rect } from './core/math';

export type GoalSide = 'left' | 'right';

export interface Goal {
  side: GoalSide;
  /** Posición y tamaño con los que se dibuja el sprite del arco. */
  x: number;
  y: number;
  w: number;
  h: number;
  /** Boca del arco: la pelota tiene que pasarla para que sea gol. */
  lineX: number;
  /** Único sólido del arco: el travesaño, justo sobre la boca. */
  crossbar: Rect & { bottom: number };
}

export interface Field {
  left: Goal;
  right: Goal;
  /** Zona jugable: los jugadores no pueden meterse en los arcos. */
  playArea: { minX: number; maxX: number };
}

/** Filas transparentes arriba del travesaño dentro del sprite. */
const BAR_TOP = 4;
/** Grosor del travesaño dibujado en el sprite. */
const BAR_THICK = 4;

/**
 * Arma la geometría a partir del alto de la boca. El arco va pegado al borde
 * de la cancha (no queda hueco entre el arco y la pared) y su único sólido es
 * el travesaño, así la pelota sólo puede entrar por la boca.
 */
function createField(): Field {
  const height = GOAL.height;
  const scale = height / GOAL.spriteHeight;
  const w = Math.max(10, Math.round(GOAL.spriteWidth * scale));
  const y = GROUND_Y - height;
  const barY = y + Math.round(BAR_TOP * scale);
  const barH = Math.max(3, Math.round(BAR_THICK * scale));
  const barBottom = barY + barH;

  const build = (side: GoalSide): Goal => {
    const x = side === 'left' ? 0 : WORLD.width - w;
    return {
      side,
      x,
      y,
      w,
      h: height,
      lineX: side === 'left' ? x + w : x,
      crossbar: { x, y: barY, w, h: barH, bottom: barBottom },
    };
  };

  const left = build('left');
  const right = build('right');

  return {
    left,
    right,
    playArea: { minX: left.lineX, maxX: right.lineX },
  };
}

/** Cancha fija del prototipo. */
export const FIELD: Field = createField();

function drawBackground(ctx: CanvasRenderingContext2D): void {
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, COLORS.skyTop);
  sky.addColorStop(1, COLORS.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WORLD.width, GROUND_Y);

  // Tribuna simple de fondo.
  ctx.fillStyle = 'rgba(8, 14, 28, 0.45)';
  ctx.fillRect(0, GROUND_Y - 130, WORLD.width, 130);
}

export function drawField(ctx: CanvasRenderingContext2D, sprites: Sprites): void {
  drawBackground(ctx);

  // Franja de pasto (800 x 24) tal cual, sin escalar.
  ctx.drawImage(sprites.pasto_largo, 0, GROUND_Y);

  ctx.fillStyle = COLORS.soil;
  ctx.fillRect(0, GROUND_Y + sprites.pasto_largo.height, WORLD.width, WORLD.height);
}

export function drawGoal(ctx: CanvasRenderingContext2D, goal: Goal, sprites: Sprites): void {
  // El arco izquierdo es el mismo sprite espejado: así el poste grueso
  // queda siempre del lado de la boca.
  drawSprite(ctx, sprites.arco, goal.x, goal.y, goal.side === 'left', goal.w, goal.h);
}
