import type { Sprites } from './assets';
import { BALL } from './config';
import { COURTS, type CourtId } from './court';

/**
 * Pelotas especiales. De vez en cuando aparece una burbuja en el aire con
 * otra pelota: si la pelota la toca, se transforma en esa. Cada una tiene su
 * tamaño, su peso y su rebote (la de tenis es chica y pica, la de bowling es
 * pesada, la de béisbol chica y pesada...).
 */
export type BallKind =
  | 'normal'
  | 'tenis'
  | 'bowling'
  | 'baseball'
  | 'basquet'
  | 'golf'
  | 'voley'
  | 'futbol';

export interface BallKindDef {
  /** Nombre de la pelota. */
  name: string;
  /** Sprite dentro de `sprites/`. */
  sprite: keyof Sprites;
  /** Radio de choque: las chicas pasan mejor por los huecos. */
  radius: number;
  /** Gravedad propia: las pesadas caen más rápido. */
  gravity: number;
  /** Rebote contra el piso (0 = se queda muerta, 1 = de goma). */
  bounce: number;
  /** Fuerza de la patada: las pesadas salen más lentas. */
  kick: number;
  /** Marea al rival si le pega sin que esté apretando patear. */
  dizzy: boolean;
}

/** La pelota normal cambia con la cancha (la chica es más chica). */
const normal: BallKindDef = {
  name: 'Pelota',
  sprite: 'pelota',
  radius: BALL.radius,
  gravity: BALL.gravity,
  bounce: BALL.groundRestitution,
  kick: 1,
  dizzy: false,
};

export const BALL_KINDS: Record<BallKind, BallKindDef> = {
  normal,
  tenis: {
    name: 'Tenis',
    sprite: 'pelota_tenis',
    radius: 8,
    gravity: 1250,
    bounce: 0.84,
    kick: 1.1,
    dizzy: false,
  },
  bowling: {
    name: 'Bowling',
    sprite: 'pelota_bowling',
    radius: 19,
    gravity: 2600,
    bounce: 0.16,
    kick: 0.55,
    dizzy: true,
  },
  baseball: {
    name: 'Béisbol',
    sprite: 'pelota_baseball',
    radius: 9,
    gravity: 2300,
    bounce: 0.34,
    kick: 0.72,
    dizzy: true,
  },
  basquet: {
    name: 'Básquet',
    sprite: 'pelota_basquet',
    radius: 15,
    gravity: 1500,
    bounce: 0.9,
    kick: 1,
    dizzy: false,
  },
  golf: {
    name: 'Golf',
    sprite: 'pelota_golf',
    radius: 7,
    gravity: 1400,
    bounce: 0.5,
    kick: 1.2,
    dizzy: false,
  },
  voley: {
    name: 'Vóley',
    sprite: 'pelota_voley',
    radius: 12,
    gravity: 1300,
    bounce: 0.78,
    kick: 1.05,
    dizzy: false,
  },
  futbol: {
    name: 'Americano',
    sprite: 'pelota_futbol',
    radius: 13,
    gravity: 1500,
    bounce: 0.55,
    kick: 1,
    dizzy: false,
  },
};

/** La pelota normal según la cancha: sprite y radio de `COURTS`. */
export function applyCourtBall(court: CourtId): void {
  const def = COURTS[court];
  normal.sprite = def.ballSprite;
  normal.radius = def.ballRadius;
}

/** Las que pueden aparecer en la burbuja (la normal no). */
export const BUBBLE_KINDS: BallKind[] = [
  'tenis',
  'bowling',
  'baseball',
  'basquet',
  'golf',
  'voley',
  'futbol',
];

export const BUBBLE = {
  /** Radio de la burbuja en el aire. */
  radius: 22,
  /** Segundos que queda la burbuja si nadie la toca. */
  life: 16,
  /** Espera entre una burbuja y la siguiente. */
  minWait: 12,
  maxWait: 22,
} as const;

/** Velocidad relativa mínima para que una pelota pesada marea al rival. */
export const DIZZY_IMPACT = 170;
