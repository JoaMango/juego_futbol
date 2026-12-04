/**
 * Reglas con las que termina un partido.
 *
 * El reloj y el tope de goles son independientes: se pueden usar los dos a la
 * vez (termina lo que llegue primero) o desactivar ambos para jugar sin final.
 */

export type TimeLimit = number | null;

export type GoalLimit = number | null;

/** Qué se juega si el tiempo termina empatado. */
export type Tiebreak = 'none' | 'golden' | 'series';

export interface MatchRules {
  /** Segundos de juego, o `null` si el reloj no termina el partido. */
  timeLimit: TimeLimit;
  /** Goles que hay que meter para ganar, o `null` si no hay tope. */
  goalLimit: GoalLimit;
  /** Definición cuando el tiempo se agota con el marcador igualado. */
  tiebreak: Tiebreak;
  /** Goles para ganar el tie-break. */
  seriesTarget: number;
}

export const DEFAULT_RULES: MatchRules = {
  timeLimit: 300,
  goalLimit: 10,
  tiebreak: 'golden',
  seriesTarget: 3,
};

export const TIME_OPTIONS: { value: TimeLimit; label: string }[] = [
  { value: null, label: 'SIN LÍMITE' },
  { value: 180, label: '3 MIN' },
  { value: 300, label: '5 MIN' },
  { value: 600, label: '10 MIN' },
];

export const GOAL_OPTIONS: { value: GoalLimit; label: string }[] = [
  { value: null, label: 'SIN LÍMITE' },
  { value: 3, label: '3' },
  { value: 5, label: '5' },
  { value: 10, label: '10' },
];

export const TIEBREAK_OPTIONS: { value: Tiebreak; label: string }[] = [
  { value: 'none', label: 'NADA' },
  { value: 'golden', label: 'GOL DE ORO' },
  { value: 'series', label: 'TIE-BREAK' },
];

/** Resultado de un partido terminado. */
export interface MatchOutcome {
  /** 0 = J1, 1 = J2, `null` si terminó empatado. */
  winner: 0 | 1 | null;
  reason: 'time' | 'goals' | 'golden' | 'series' | 'draw';
  score: [number, number];
}

/** "05:00" a partir de segundos. */
export function formatClock(seconds: number): string {
  const total = Math.max(0, Math.ceil(seconds));
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return `${String(minutes).padStart(2, '0')}:${String(rest).padStart(2, '0')}`;
}
