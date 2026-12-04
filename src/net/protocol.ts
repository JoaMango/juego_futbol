import type { BallKind } from '../balls';
import type { CourtId } from '../court';
import type { MatchOutcome, MatchRules } from '../match';
import type { PlayerInput } from '../input/InputManager';

/**
 * Mensajes entre el anfitrión y el invitado de una partida en LAN.
 *
 * El anfitrión es el único que simula: manda el estado de la cancha 30 veces
 * por segundo. El invitado sólo manda qué botones aprieta. Así no hace falta
 * que los dos celulares corran la misma física al mismo tiempo.
 */

export type NetRole = 'host' | 'guest';

/** Lo mínimo de un jugador para dibujarlo igual en la pantalla del invitado. */
export interface PlayerNetState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  kicking: boolean;
  dizzy: boolean;
  dizzyClock: number;
  /** Giro del botín (animación de la patada). */
  boot: number;
}

/** Foto completa de la cancha en un instante. */
export interface GameSnapshot {
  score: [number, number];
  state: 'playing' | 'goal' | 'over';
  phase: 'regular' | 'golden' | 'series';
  elapsed: number;
  remaining: number;
  overtime: [number, number];
  goalTimer: number;
  scorer: 0 | 1;
  notice: number;
  noticeText: string;
  noticeSub: string;
  ball: { x: number; y: number; angle: number; kind: BallKind };
  /** Burbuja con una pelota especial, si hay una en el aire. */
  bubble: { x: number; y: number; kind: BallKind } | null;
  /** El partido tiene el obstáculo 1 (el círculo bajo el marcador). */
  obstacle: boolean;
  players: [PlayerNetState, PlayerNetState];
}

export type NetMessage =
  /** Pide crear una sala (anfitrión). */
  | { t: 'create' }
  | { t: 'created'; code: string }
  /** Pide entrar a una sala con ese código (invitado). */
  | { t: 'join'; code: string }
  | { t: 'joined'; code: string }
  /** El rival se conectó (le llega al anfitrión). */
  | { t: 'peer-joined' }
  | { t: 'peer-left' }
  | { t: 'error'; message: string }
  /** Arranca el partido: personajes elegidos, reglas y cancha. */
  | { t: 'start'; characters: [string, string]; rules: MatchRules; court: CourtId }
  | { t: 'input'; input: PlayerInput }
  /** Pausa o reanuda el partido: los dos dispositivos ven lo mismo. */
  | { t: 'pause'; paused: boolean }
  | { t: 'snap'; snap: GameSnapshot }
  | { t: 'end'; outcome: MatchOutcome };
