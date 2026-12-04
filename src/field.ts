import type { Sprites } from './assets';
import { COLORS, GROUND_Y, WORLD } from './config';
import { COURTS, type CourtDef, type CourtId } from './court';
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
  /** Sprite del arco de la cancha. */
  sprite: keyof Sprites;
  /** Boca del arco: la pelota tiene que pasarla para que sea gol. */
  lineX: number;
  /** Único sólido del arco: el travesaño, justo sobre la boca. */
  crossbar: Rect & { bottom: number };
}

export interface Field {
  left: Goal;
  right: Goal;
  /** Franja de pasto de la cancha, repetida a lo ancho. */
  ground: keyof Sprites;
  /** Bordes de la cancha: la chica queda centrada en el lienzo. */
  minX: number;
  maxX: number;
  /** Zona jugable: los jugadores no pueden meterse en los arcos. */
  playArea: { minX: number; maxX: number };
}

/** Filas transparentes arriba del travesaño dentro del sprite. */
const BAR_TOP = 4;
/** Grosor del travesaño dibujado en el sprite (el mismo en los dos arcos). */
const BAR_THICK = 4;

/**
 * Arma la geometría a partir del alto de la boca. El arco va pegado al borde
 * de la cancha (no queda hueco entre el arco y la pared) y su único sólido es
 * el travesaño, así la pelota sólo puede entrar por la boca.
 */
function createField(court: CourtDef): Field {
  const minX = (WORLD.width - court.width) / 2;
  const maxX = minX + court.width;
  const scale = court.goalHeight / court.goalSprite.height;
  const w = Math.max(10, Math.round(court.goalSprite.width * scale));
  const height = court.goalHeight;
  const y = GROUND_Y - height;
  const barY = y + Math.round(BAR_TOP * scale);
  const barH = Math.max(3, Math.round(BAR_THICK * scale));
  const barBottom = barY + barH;

  const build = (side: GoalSide): Goal => {
    const x = side === 'left' ? minX : maxX - w;
    return {
      side,
      x,
      y,
      w,
      h: height,
      sprite: court.goal,
      lineX: side === 'left' ? x + w : x,
      crossbar: { x, y: barY, w, h: barH, bottom: barBottom },
    };
  };

  const left = build('left');
  const right = build('right');

  return {
    left,
    right,
    ground: court.ground,
    minX,
    maxX,
    playArea: { minX: left.lineX, maxX: right.lineX },
  };
}

/** Cancha con la que está armado el partido. */
export let FIELD: Field = createField(COURTS.grande);

/** Cambia la cancha: se rehace la geometría de los arcos y del pasto. */
export function setFieldCourt(court: CourtId): void {
  FIELD = createField(COURTS[court]);
}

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

export function drawField(ctx: CanvasRenderingContext2D, field: Field, sprites: Sprites): void {
  drawBackground(ctx);

  // La franja de pasto se repite a lo ancho, sin estirarla: en la cancha chica
  // (600 x 30) se ve una franja centrada y el pasto corto queda nítido.
  const ground = sprites[field.ground];
  for (let x = field.minX; x < field.maxX; x += ground.width) {
    ctx.drawImage(ground, x, GROUND_Y);
  }

  // Fuera de la cancha y debajo del pasto es tierra.
  ctx.fillStyle = COLORS.soil;
  ctx.fillRect(0, GROUND_Y + ground.height, WORLD.width, WORLD.height - GROUND_Y - ground.height);
  ctx.fillRect(0, GROUND_Y, field.minX, ground.height);
  ctx.fillRect(field.maxX, GROUND_Y, WORLD.width - field.maxX, ground.height);
}

export function drawGoal(ctx: CanvasRenderingContext2D, goal: Goal, sprites: Sprites): void {
  // El arco izquierdo es el mismo sprite espejado: así el poste grueso
  // queda siempre del lado de la boca.
  drawSprite(ctx, sprites[goal.sprite], goal.x, goal.y, goal.side === 'left', goal.w, goal.h);
}
