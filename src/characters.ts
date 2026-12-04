import type { Sprites } from './assets';

export type TeamId = '412' | 'topglobales' | 'coscuarmy' | 'plm';

export interface TeamDef {
  id: TeamId;
  name: string;
  color: string;
  /** Escudo del equipo dentro de `sprites/`. */
  badge: keyof Sprites;
}

export const TEAMS: Record<TeamId, TeamDef> = {
  '412': { id: '412', name: '412', color: '#3ea35a', badge: 'escudo_412' },
  topglobales: {
    id: 'topglobales',
    name: 'TopGlobales',
    color: '#ff6a00',
    badge: 'escudo_topglobales',
  },
  coscuarmy: {
    id: 'coscuarmy',
    name: 'CoscuArmy',
    color: '#7c4dff',
    badge: 'escudo_coscuarmy',
  },
  plm: {
    id: 'plm',
    name: 'PLM',
    color: '#1f6feb',
    badge: 'escudo_plm',
  },
};

/**
 * Estadísticas simples. Son multiplicadores sobre los valores base de
 * `PLAYER`, así agregar personajes no requiere tocar la física.
 */
export interface CharacterStats {
  speed: number;
  jump: number;
  power: number;
}

export interface CharacterDef {
  id: string;
  name: string;
  /** Apodo corto del personaje (no se muestra en el selector). */
  nickname: string;
  team: TeamId;
  /** Sprite de la cabeza/cuerpo del personaje dentro de `sprites/`. */
  sprite: keyof Sprites;
  stats: CharacterStats;
}

export const DAVO: CharacterDef = {
  id: 'davo',
  name: 'Davo',
  nickname: 'El Diez',
  team: '412',
  sprite: 'davo',
  stats: { speed: 1.05, jump: 1.0, power: 1.0 },
};

export const LA_COBRA: CharacterDef = {
  id: 'la_cobra',
  name: 'La Cobra',
  nickname: 'El Mago',
  team: '412',
  sprite: 'la_cobra',
  stats: { speed: 0.95, jump: 1.12, power: 1.08 },
};

export const TEO: CharacterDef = {
  id: 'teo',
  name: 'Teo',
  nickname: 'La Joya',
  team: '412',
  sprite: 'teo',
  stats: { speed: 1.03, jump: 0.99, power: 1.03 },
};

export const BENITO: CharacterDef = {
  id: 'benitosdr',
  name: 'BenitoSDR',
  nickname: 'El Pibe',
  team: '412',
  sprite: 'benitosdr',
  stats: { speed: 1.0, jump: 1.02, power: 1.04 },
};

export const AGUSNETA: CharacterDef = {
  id: 'agusneta',
  name: 'LaAgusneta',
  nickname: 'El Capitán',
  team: '412',
  sprite: 'agusneta',
  stats: { speed: 0.98, jump: 1.02, power: 1.06 },
};

export const COKER: CharacterDef = {
  id: 'coker',
  name: 'Coker',
  nickname: 'El Crack',
  team: 'topglobales',
  sprite: 'coker',
  stats: { speed: 1.02, jump: 1.0, power: 1.05 },
};

export const GONCHO: CharacterDef = {
  id: 'goncho',
  name: 'Goncho',
  nickname: 'El Muro',
  team: 'topglobales',
  sprite: 'goncho',
  stats: { speed: 1.0, jump: 1.08, power: 0.98 },
};

export const DUENDE: CharacterDef = {
  id: 'duende',
  name: 'Duende',
  nickname: 'El Duende',
  team: 'topglobales',
  sprite: 'duende',
  stats: { speed: 1.07, jump: 1.02, power: 0.96 },
};

export const JOACO_LOPEZ: CharacterDef = {
  id: 'joaco_lopez',
  name: 'JoacoLopez',
  nickname: 'El Pulpo',
  team: 'topglobales',
  sprite: 'joaco_lopez',
  stats: { speed: 1.0, jump: 1.03, power: 1.05 },
};

export const ZEKO: CharacterDef = {
  id: 'zeko',
  name: 'Zeko',
  nickname: 'El Rayo',
  team: 'topglobales',
  sprite: 'zeko',
  stats: { speed: 1.12, jump: 0.98, power: 1.0 },
};

/**
 * CoscuArmy todavía no tiene arte propio: los cinco usan el template base con
 * distintos tonos de piel, para reemplazarlos a mano más adelante.
 */
export const COSCU: CharacterDef = {
  id: 'coscu',
  name: 'Coscu',
  nickname: 'El Jefe',
  team: 'coscuarmy',
  sprite: 'coscu',
  stats: { speed: 1.02, jump: 1.0, power: 1.03 },
};

export const MOMO: CharacterDef = {
  id: 'momo',
  name: 'Momo',
  nickname: 'El Diez',
  team: 'coscuarmy',
  sprite: 'momo',
  stats: { speed: 0.99, jump: 1.04, power: 1.01 },
};

export const GRAFO: CharacterDef = {
  id: 'grafo',
  name: 'Grafo',
  nickname: 'El Mago',
  team: 'coscuarmy',
  sprite: 'grafo',
  stats: { speed: 1.01, jump: 0.99, power: 1.06 },
};

export const FRANKKASTER: CharacterDef = {
  id: 'frankkaster',
  name: 'Frankkaster',
  nickname: 'El Pibe',
  team: 'coscuarmy',
  sprite: 'frankkaster',
  stats: { speed: 1.04, jump: 1.0, power: 1.0 },
};

export const DRIGO: CharacterDef = {
  id: 'drigo',
  name: 'Dr Igo',
  nickname: 'El Doctor',
  team: 'coscuarmy',
  sprite: 'drigo',
  stats: { speed: 0.98, jump: 1.05, power: 1.02 },
};

/** PLM, también con sprites genéricos del template base. */
export const LUQUITA: CharacterDef = {
  id: 'luquita',
  name: 'Luquita Rodriguez',
  nickname: 'El Diez',
  team: 'plm',
  sprite: 'luquita',
  stats: { speed: 1.03, jump: 1.0, power: 1.02 },
};

export const ROBER: CharacterDef = {
  id: 'rober',
  name: 'Rober Galati',
  nickname: 'El Muro',
  team: 'plm',
  sprite: 'rober',
  stats: { speed: 0.99, jump: 1.06, power: 1.0 },
};

export const JOACO_CAVANA: CharacterDef = {
  id: 'joaco_cavana',
  name: 'Joaco Cavana',
  nickname: 'La Joya',
  team: 'plm',
  sprite: 'joaco_cavana',
  stats: { speed: 1.05, jump: 0.99, power: 1.01 },
};

export const ALFRE: CharacterDef = {
  id: 'alfre',
  name: 'Alfre Montes',
  nickname: 'El Pulpo',
  team: 'plm',
  sprite: 'alfre',
  stats: { speed: 1.0, jump: 1.02, power: 1.04 },
};

export const BEDER: CharacterDef = {
  id: 'beder',
  name: 'Germán Beder',
  nickname: 'El Capitán',
  team: 'plm',
  sprite: 'beder',
  stats: { speed: 0.98, jump: 1.03, power: 1.05 },
};

/** Los 20 personajes: 5 de 412, TopGlobales, CoscuArmy y PLM. */
export const CHARACTERS: CharacterDef[] = [
  DAVO,
  LA_COBRA,
  TEO,
  BENITO,
  AGUSNETA,
  COKER,
  GONCHO,
  DUENDE,
  ZEKO,
  JOACO_LOPEZ,
  COSCU,
  MOMO,
  GRAFO,
  FRANKKASTER,
  DRIGO,
  LUQUITA,
  ROBER,
  JOACO_CAVANA,
  ALFRE,
  BEDER,
];
