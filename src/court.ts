import type { Sprites } from './assets';
import { BALL } from './config';

/**
 * Canchas.
 *
 * La **grande** usa la franja larga, el arco alto y la pelota normal. La
 * **chica** usa el pasto corto, el arco de palos (`arco_palos.png`, el mismo
 * dibujo cortado a la altura del palo) y una pelota más chica: la mitad.
 */
export type CourtId = 'grande' | 'chica';

export interface CourtDef {
  /** Franja de pasto; su ancho es el ancho de la cancha. */
  ground: keyof Sprites;
  /** Ancho de la cancha: la chica (600) queda centrada en la de 800. */
  width: number;
  /** Sprite del arco. */
  goal: keyof Sprites;
  /** Tamaño del PNG del arco, para respetar su proporción. */
  goalSprite: { width: number; height: number };
  /** Alto de la boca del arco, en px de la cancha. */
  goalHeight: number;
  /** Sprite y radio de la pelota normal de esta cancha. */
  ballSprite: keyof Sprites;
  ballRadius: number;
}

export const COURTS: Record<CourtId, CourtDef> = {
  grande: {
    ground: 'pasto_largo',
    width: 800,
    goal: 'arco',
    goalSprite: { width: 50, height: 200 },
    goalHeight: 130,
    ballSprite: 'pelota',
    ballRadius: BALL.radius,
  },
  chica: {
    ground: 'pasto_corto',
    width: 600,
    goal: 'arco_palos',
    goalSprite: { width: 50, height: 72 },
    goalHeight: 72,
    ballSprite: 'pelota_chica',
    ballRadius: BALL.radius / 2,
  },
};

export const COURT_OPTIONS: { value: CourtId; label: string }[] = [
  { value: 'grande', label: 'GRANDE' },
  { value: 'chica', label: 'CHICA' },
];
