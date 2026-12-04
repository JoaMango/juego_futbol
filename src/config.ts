/**
 * Constantes de diseño del prototipo.
 * Todas las medidas están en píxeles de la cancha virtual (800 x 450),
 * que coincide con el ancho del sprite `pasto_largo` (800 x 24).
 */

export const WORLD = { width: 800, height: 450 } as const;

/** Altura de la superficie de la cancha (donde apoyan jugadores y pelota). */
export const GROUND_Y = 386;

/** Paso fijo de simulación: la física no depende de los FPS del dispositivo. */
export const STEP = { dt: 1 / 60, maxFrame: 1 / 15 } as const;

export const GRAVITY = 1900;

/** Ajustes base del jugador. Cada personaje los escala con sus estadísticas. */
export const PLAYER = {
  width: 40,
  height: 50,
  runSpeed: 275,
  accel: 2600,
  jumpSpeed: 680,
  kickCooldown: 0.3,
  kickRadius: 46,
  kickImpulse: 900,
} as const;

export const BALL = {
  radius: 12,
  gravity: 1500,
  groundRestitution: 0.66,
  wallRestitution: 0.7,
  groundFriction: 1.5,
  airDrag: 0.12,
  maxSpeed: 1500,
  /** Empujón máximo que puede darle un jugador al chocarle. */
  pushSpeed: 220,
  /** Altura máxima del salto cuando un jugador le cae encima. */
  popMax: 250,
  /** Tiempo sin choques con jugadores después de una patada. */
  kickGrace: 0.09,
  /** Qué tan poco rebota la pelota contra un jugador que no está pateando. */
  playerRestitution: 0.3,
  /** Qué tan rápido rueda la pelota sobre la cabeza redondeada del jugador. */
  headSlide: 90,
} as const;

/** `arco2.0.png` mide 50x200; `height` es el alto de la boca en la cancha. */
export const GOAL = { spriteWidth: 50, spriteHeight: 200, height: 130 } as const;

export const RULES = {
  /** Cuánto dura la pausa de gol antes del saque. */
  goalFreeze: 1.6,
  /** Altura desde la que cae la pelota en el saque. */
  kickoffHeight: 150,
  spawnLeftX: 210,
  spawnRightX: 550,
  /** Patadas seguidas al rival para dejarlo mareado. */
  hitChain: 2,
  /** Tiempo entre patadas para que cuenten como seguidas. */
  hitWindow: 3,
  /** Cuánto dura el mareo, contado desde que cae al piso. */
  stunTime: 2,
  /** Alcance desde la punta del pie para considerar que le pegó al rival. */
  hitReach: 40,
  /** Duración del giro del botín al patear. */
  bootSwing: 0.22,
  /** Largo de la línea de puntos que muestra para dónde sale la pelota. */
  aimLength: 120,
} as const;

export const COLORS = {
  skyTop: '#0e1730',
  skyBottom: '#2a4270',
  soil: '#2b1a10',
  hud: '#ffffff',
  hudShadow: '#0a0f1c',
  goalText: '#ffe066',
} as const;
