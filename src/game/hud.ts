import { COLORS, WORLD } from '../config';

const FONT = '"Trebuchet MS", system-ui, sans-serif';

export interface HudInfo {
  /** Reloj ya formateado: cuenta atrás o, sin límite, tiempo jugado. */
  clock: string;
  /** Reglas del partido o definición en curso. */
  note: string | null;
  /** En gol de oro o tie-break el reloj se pinta en amarillo. */
  overtime: boolean;
}

export function drawHud(
  ctx: CanvasRenderingContext2D,
  score: readonly [number, number],
  leftName: string,
  rightName: string,
  info: HudInfo,
): void {
  const centerX = WORLD.width / 2;
  const text = `${score[0]} - ${score[1]}`;

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';

  ctx.font = `700 34px ${FONT}`;
  ctx.fillStyle = COLORS.hudShadow;
  ctx.fillText(text, centerX + 2, 16);
  ctx.fillStyle = COLORS.hud;
  ctx.fillText(text, centerX, 14);

  ctx.globalAlpha = 0.75;
  ctx.font = `700 12px ${FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText(leftName.toUpperCase(), centerX - 58, 26);
  ctx.textAlign = 'left';
  ctx.fillText(rightName.toUpperCase(), centerX + 58, 26);

  // Reloj debajo del marcador.
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  ctx.font = `700 15px ${FONT}`;
  ctx.fillStyle = COLORS.hudShadow;
  ctx.fillText(info.clock, centerX + 2, 53);
  ctx.fillStyle = info.overtime ? COLORS.goalText : COLORS.hud;
  ctx.fillText(info.clock, centerX, 51);

  if (info.note) {
    ctx.globalAlpha = 0.7;
    ctx.font = `700 10px ${FONT}`;
    ctx.fillStyle = COLORS.hud;
    ctx.fillText(info.note.toUpperCase(), centerX, 72);
  }

  ctx.restore();
}

export function drawBanner(ctx: CanvasRenderingContext2D, scorerName: string, remaining: number): void {
  const centerX = WORLD.width / 2;

  ctx.save();
  ctx.globalAlpha = Math.min(1, remaining * 3);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.font = `700 62px ${FONT}`;
  ctx.fillStyle = COLORS.hudShadow;
  ctx.fillText('¡GOL!', centerX + 3, 193);
  ctx.fillStyle = COLORS.goalText;
  ctx.fillText('¡GOL!', centerX, 190);

  ctx.font = `700 18px ${FONT}`;
  ctx.fillStyle = COLORS.hud;
  ctx.fillText(scorerName.toUpperCase(), centerX, 238);

  ctx.restore();
}

/** Cartel para el arranque de una definición (gol de oro o tie-break). */
export function drawNotice(
  ctx: CanvasRenderingContext2D,
  title: string,
  subtitle: string,
  alpha: number,
): void {
  const centerX = WORLD.width / 2;

  ctx.save();
  ctx.globalAlpha = Math.min(1, Math.max(0, alpha));
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.font = `700 34px ${FONT}`;
  ctx.fillStyle = COLORS.hudShadow;
  ctx.fillText(title, centerX + 2, 186);
  ctx.fillStyle = COLORS.goalText;
  ctx.fillText(title, centerX, 184);

  ctx.font = `700 13px ${FONT}`;
  ctx.fillStyle = COLORS.hud;
  ctx.fillText(subtitle.toUpperCase(), centerX, 214);

  ctx.restore();
}
