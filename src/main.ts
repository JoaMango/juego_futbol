import './style.css';
import { loadSprites } from './assets';
import { Music } from './audio/music';
import {
  CHARACTERS,
  COKER,
  DAVO,
  TEAMS,
  type CharacterDef,
  type TeamId,
} from './characters';
import { WORLD } from './config';
import {
  DEFAULT_RULES,
  GOAL_OPTIONS,
  TIME_OPTIONS,
  TIEBREAK_OPTIONS,
  type MatchOutcome,
  type MatchRules,
} from './match';
import { Game } from './game/Game';
import { InputManager, mergeInput } from './input/InputManager';
import { KeyboardSource } from './input/keyboard';
import { RemoteSource } from './input/RemoteSource';
import { TouchSource } from './input/touch';
import { NetClient } from './net/NetClient';
import type { NetRole } from './net/protocol';

const found = document.querySelector<HTMLCanvasElement>('#game');
if (!found) throw new Error('Falta el canvas #game');
const canvas: HTMLCanvasElement = found;

function byId<T extends HTMLElement>(selector: string): T | null {
  return document.querySelector<T>(selector);
}

/**
 * Escala la cancha virtual (800x450) al tamaño de la ventana sin deformarla.
 * En el celular se usa el alto visible (sin las barras del navegador).
 */
function fitCanvas(): void {
  const width = window.visualViewport?.width ?? window.innerWidth;
  const height = window.visualViewport?.height ?? window.innerHeight;
  const scale = Math.min(width / WORLD.width, height / WORLD.height);
  canvas.style.width = `${Math.floor(WORLD.width * scale)}px`;
  canvas.style.height = `${Math.floor(WORLD.height * scale)}px`;
}

/** Filas del panel de estadísticas, en el orden en que se muestran. */
const STAT_ROWS: [string, keyof CharacterDef['stats']][] = [
  ['VEL', 'speed'],
  ['SALTO', 'jump'],
  ['TIRO', 'power'],
];

/** Barritas de velocidad, salto y tiro del personaje. */
function buildStatRows(character: CharacterDef): HTMLElement[] {
  return STAT_ROWS.map(([label, key]) => {
    const row = document.createElement('div');
    row.className = 'stat';

    const tag = document.createElement('span');
    tag.textContent = label;

    const meter = document.createElement('b');
    // De 0.85 (barra vacía) a 1.15 (llena): las stats van de 0.95 a 1.12.
    const value = character.stats[key];
    const pct = Math.round(Math.min(1, Math.max(0, (value - 0.85) / 0.3)) * 100);
    meter.style.setProperty('--fill', `${pct}%`);

    row.append(tag, meter);
    return row;
  });
}

async function boot(): Promise<void> {
  const sprites = await loadSprites();

  const inputs = new InputManager();
  inputs.add(new KeyboardSource(window));

  // Jugador que juega desde otro dispositivo en una partida LAN.
  const remoteInput = new RemoteSource();
  inputs.add(remoteInput);

  const touchRoot = byId('#touch');
  if (touchRoot) inputs.add(new TouchSource(touchRoot));

  const touchCapable = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  document.body.classList.toggle('is-touch', touchCapable);

  const menu = byId('#menu');
  const select = byId('#select');
  const selectHint = byId('#select-hint');
  const flags = byId('#flags');
  const pickName = byId('#pick-name');
  const pickTeam = byId('#pick-team');
  const pickChars = byId('#pick-chars');
  const pickStats = byId('#pick-stats');
  const pickField = byId('#pick-field');
  const pauseRoster = byId('#pause-roster');
  const pausePanel = byId('#pause');
  const ruleTime = byId('#rule-time');
  const ruleGoals = byId('#rule-goals');
  const ruleTie = byId('#rule-tie');
  const fulltime = byId('#fulltime');
  const ftTitle = byId('#ft-title');
  const ftDetail = byId('#ft-detail');

  /** Jugador elegido para J1 y J2 (cada uno puede ser de cualquier equipo). */
  const pick: [CharacterDef, CharacterDef] = [DAVO, COKER];
  /** Personajes con los que arrancó el partido que está detrás del menú. */
  const started: [CharacterDef, CharacterDef] = [DAVO, COKER];
  /** Jugador que se está eligiendo en el selector (0 = J1, 1 = J2). */
  let slot: 0 | 1 = 0;
  let game: Game | null = null;
  let paused = false;
  /** J2 controlado por la IA; se elige en el menú de modo. */
  let wantsAI = true;
  /** Reglas del partido que se van a jugar. */
  const rules: MatchRules = { ...DEFAULT_RULES };
  /** Reglas con las que está armado el partido que hay detrás de los menús. */
  let appliedRules = JSON.stringify(rules);
  /** Música de la partida: arranca con el click de JUGAR. */
  const music = new Music();

  const teamCharacters = (team: TeamId): CharacterDef[] =>
    CHARACTERS.filter((character) => character.team === team);

  const renderRoster = (): void => {
    if (!pauseRoster) return;

    pauseRoster.replaceChildren(
      ...CHARACTERS.map((character) => {
        const team = TEAMS[character.team];

        const card = document.createElement('div');
        card.className = 'char';
        card.style.setProperty('--team', team.color);
        if (pick[0] === character || pick[1] === character) card.classList.add('is-picked');

        // En el roster se ve el personaje, tal cual su sprite.
        const portrait = document.createElement('img');
        portrait.className = 'portrait';
        portrait.src = sprites[character.sprite].src;
        portrait.alt = character.name;
        portrait.draggable = false;

        const name = document.createElement('strong');
        name.textContent = character.name;

        const squad = document.createElement('small');
        squad.textContent = team.name;

        const stats = document.createElement('div');
        stats.className = 'stats';
        stats.append(...buildStatRows(character));

        const picks = document.createElement('div');
        picks.className = 'picks';

        ([0, 1] as const).forEach((index) => {
          const button = document.createElement('button');
          button.type = 'button';
          button.textContent = index === 0 ? 'J1' : 'J2';
          button.classList.toggle('is-on', pick[index] === character);
          button.addEventListener('click', () => {
            pick[index] = character;
            renderRoster();
            // En la pausa el cambio se aplica enseguida, sin salir del partido.
            if (game) game.swapCharacters(pick);
            if (!select || select.hidden) return;
            renderSelect();
          });
          picks.append(button);
        });

        card.append(portrait, name, squad, stats, picks);
        return card;
      }),
    );
  };

  /** Selector de personajes: banderas, panel de stats y los dos en la cancha. */
  const renderSelect = (): void => {
    const current = pick[slot];
    const team = TEAMS[current.team];

    if (selectHint) {
      selectHint.textContent = `Jugador ${slot + 1} · ${
        wantsAI ? 'contra la IA' : '1 vs 1'
      }`;
    }

    if (flags) {
      flags.replaceChildren(
        ...Object.values(TEAMS).map((option) => {
          const button = document.createElement('button');
          button.type = 'button';
          button.className = 'flag';
          button.title = option.name;
          // La bandera es el escudo del equipo.
          const badge = document.createElement('img');
          badge.src = sprites[option.badge].src;
          badge.alt = option.name;
          badge.draggable = false;
          button.append(badge);
          button.classList.toggle('is-on', current.team === option.id);
          button.addEventListener('click', () => {
            if (pick[slot].team !== option.id) pick[slot] = teamCharacters(option.id)[0];
            renderSelect();
          });
          return button;
        }),
      );
    }

    if (pickName) pickName.textContent = current.name;

    if (pickTeam) {
      pickTeam.textContent = team.name;
      pickTeam.style.setProperty('--team', team.color);
    }

    if (pickChars) {
      pickChars.replaceChildren(
        ...teamCharacters(current.team).map((character) => {
          const button = document.createElement('button');
          button.type = 'button';
          button.className = 'pick-char';
          button.classList.toggle('is-on', character === current);

          const portrait = document.createElement('img');
          portrait.src = sprites[character.sprite].src;
          portrait.alt = character.name;
          portrait.draggable = false;

          button.append(portrait);
          button.addEventListener('click', () => {
            pick[slot] = character;
            renderSelect();
          });
          return button;
        }),
      );
    }

    if (pickStats) pickStats.replaceChildren(...buildStatRows(current));

    if (pickField) {
      pickField.style.backgroundImage = `linear-gradient(180deg, rgba(10, 17, 30, 0.55), rgba(0, 0, 0, 0) 65%), url(${sprites.pasto_largo.src})`;
      pickField.replaceChildren(
        ...([0, 1] as const).map((index) => {
          const chosen = pick[index];

          const button = document.createElement('button');
          button.type = 'button';
          button.className = 'pick-player';
          if (index === 1) button.classList.add('is-right');
          button.classList.toggle('is-active', index === slot);
          button.title = `Elegir a ${chosen.name}`;

          const tag = document.createElement('span');
          tag.className = 'tag';
          tag.textContent = index === 0 ? 'J1' : 'J2';

          const portrait = document.createElement('img');
          portrait.src = sprites[chosen.sprite].src;
          portrait.alt = chosen.name;
          portrait.draggable = false;

          button.append(tag, portrait);
          button.addEventListener('click', () => {
            slot = index;
            renderSelect();
          });
          return button;
        }),
      );
    }
  };

  /** Chips de una fila de reglas. */
  const ruleChip = (
    label: string,
    on: boolean,
    onClick: () => void,
    disabled = false,
  ): HTMLButtonElement => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'rule-chip';
    button.textContent = label;
    button.classList.toggle('is-on', on);
    button.disabled = disabled;
    button.addEventListener('click', onClick);
    return button;
  };

  /**
   * Reglas del partido: el reloj y el tope de goles son independientes (se
   * pueden usar los dos a la vez) y la definición sólo aplica si hay reloj.
   */
  const renderRules = (): void => {
    if (ruleTime) {
      ruleTime.replaceChildren(
        ...TIME_OPTIONS.map((option) =>
          ruleChip(option.label, rules.timeLimit === option.value, () => {
            rules.timeLimit = option.value;
            if (option.value === null) rules.tiebreak = 'none';
            renderRules();
          }),
        ),
      );
    }

    if (ruleGoals) {
      ruleGoals.replaceChildren(
        ...GOAL_OPTIONS.map((option) =>
          ruleChip(option.label, rules.goalLimit === option.value, () => {
            rules.goalLimit = option.value;
            renderRules();
          }),
        ),
      );
    }

    if (ruleTie) {
      // Sin reloj no hay empate al tiempo que definir.
      const noClock = rules.timeLimit === null;
      ruleTie.replaceChildren(
        ...TIEBREAK_OPTIONS.map((option) =>
          ruleChip(
            option.label,
            rules.tiebreak === option.value,
            () => {
              rules.tiebreak = option.value;
              renderRules();
            },
            noClock,
          ),
        ),
      );
    }
  };

  const syncAI = (): void => {
    const on = game ? game.vsAI : wantsAI;
    document.querySelectorAll<HTMLButtonElement>('[data-ai]').forEach((button) => {
      button.textContent = on ? 'IA: SÍ' : 'IA: NO';
    });
    document.body.classList.toggle('vs-ai', on);
  };

  const setPaused = (value: boolean): void => {
    if (!game) return;
    paused = value;
    game.setPaused(paused);
    if (paused) music.pause();
    else music.resume();
    document.body.classList.toggle('is-paused', paused);
    if (pausePanel) pausePanel.hidden = !paused;
    if (paused) renderRoster();
  };

  const toggleAI = (): void => {
    wantsAI = !wantsAI;
    if (game) game.setAI(wantsAI);
    syncAI();
  };

  const restart = (): void => {
    if (!game) return;
    game.restart();
    setPaused(false);
    music.start();
    if (fulltime) {
      fulltime.hidden = true;
      fulltime.classList.remove('is-net-over');
    }
    sendNetStart();
  };

  /** Vuelve al menú principal con el partido congelado detrás. */
  const backToMenu = (): void => {
    if (!game) return;
    leaveNet();
    setPaused(false);
    game.setPaused(true);
    music.pause();
    document.body.classList.remove('is-playing');
    if (select) select.hidden = true;
    if (menu) menu.hidden = false;
  };

  /** Del menú de modo al selector de personajes. */
  const openSelect = (vsAI: boolean): void => {
    wantsAI = vsAI;
    if (game) game.setAI(wantsAI);
    slot = 0;
    if (menu) menu.hidden = true;
    if (select) select.hidden = false;
    renderSelect();
  };

  const closeSelect = (): void => {
    if (select) select.hidden = true;
    if (menu) menu.hidden = false;
  };

  /** Cartel de fin de partido. */
  const showFullTime = (outcome: MatchOutcome): void => {
    if (!fulltime) return;

    const [left, right] = outcome.score;
    const reason: Record<MatchOutcome['reason'], string> = {
      time: 'Se terminó el tiempo',
      goals: 'Llegó al tope de goles',
      golden: 'Ganó con gol de oro',
      series: 'Ganó el tie-break',
      draw: 'Se terminó el tiempo',
    };

    if (ftTitle) {
      ftTitle.textContent =
        outcome.winner === null ? 'EMPATE' : `GANÓ ${pick[outcome.winner].name.toUpperCase()}`;
    }

    if (ftDetail) {
      const team = outcome.winner === null ? '' : ` · ${TEAMS[pick[outcome.winner].team].name}`;
      ftDetail.textContent = `${left} - ${right}${team} · ${reason[outcome.reason]}`;
    }

    fulltime.hidden = false;
    music.pause();
  };

  // ---- Partida en LAN ------------------------------------------------------
  // El anfitrión simula y manda la cancha 30 veces por segundo; el invitado
  // manda sus botones y dibuja lo que llega. El servidor sólo reenvía.
  const lan = byId('#lan');
  const lanStatus = byId('#lan-status');
  const lanCode = byId('#lan-code');
  const lanInput = byId<HTMLInputElement>('#lan-code-input');
  const lanStart = byId<HTMLButtonElement>('#btn-lan-start');
  const net = new NetClient();
  let netRole: NetRole | null = null;

  const setLanStatus = (text: string, tone: 'info' | 'error' = 'info'): void => {
    if (lanStatus) {
      lanStatus.textContent = text;
      lanStatus.classList.toggle('is-error', tone === 'error');
    }
  };

  const openLan = (): void => {
    if (menu) menu.hidden = true;
    if (select) select.hidden = true;
    if (lan) lan.hidden = false;
    if (lanCode) lanCode.hidden = true;
    if (lanStart) lanStart.hidden = true;
    setLanStatus('');
  };

  const closeLan = (): void => {
    if (lan) lan.hidden = true;
    if (menu) menu.hidden = false;
  };

  /** Corta la sesión y deja la pantalla como si fuera un partido local. */
  const leaveNet = (): void => {
    netRole = null;
    net.close();
    remoteInput.clear();
    document.body.classList.remove('is-net-guest', 'is-net-host');
    if (fulltime) fulltime.classList.remove('is-net-over');
    if (lanStart) lanStart.hidden = true;
    if (lanCode) lanCode.hidden = true;
  };

  /** El otro se desconectó: no hay partido que seguir. */
  const showNetOver = (): void => {
    leaveNet();
    if (game) game.setPaused(true);
    music.pause();
    if (!fulltime) return;
    if (ftTitle) ftTitle.textContent = 'SE CORTÓ LA CONEXIÓN';
    if (ftDetail) ftDetail.textContent = 'El rival se desconectó o se cayó la red.';
    fulltime.classList.add('is-net-over');
    fulltime.hidden = false;
  };

  /** El invitado recibe los personajes y las reglas y arranca a dibujar. */
  const startGuestMatch = (
    characters: [string, string],
    incomingRules: MatchRules,
  ): void => {
    const [left, right] = characters.map(
      (id) => CHARACTERS.find((character) => character.id === id) ?? DAVO,
    ) as [CharacterDef, CharacterDef];

    pick[0] = left;
    pick[1] = right;
    started[0] = left;
    started[1] = right;
    Object.assign(rules, incomingRules);
    appliedRules = JSON.stringify(rules);
    wantsAI = false;

    if (!game) {
      game = new Game(canvas, sprites, inputs, pick);
      game.start();
    }

    game.setRemote(true);
    game.setAI(false);
    game.setRules(rules);
    game.restart();
    game.swapCharacters(pick);
    game.setPaused(false);

    if (lan) lan.hidden = true;
    if (menu) menu.hidden = true;
    if (select) select.hidden = true;
    if (fulltime) {
      fulltime.hidden = true;
      fulltime.classList.remove('is-net-over');
    }

    paused = false;
    document.body.classList.add('is-playing', 'is-net-guest');
    syncAI();
    music.start();
    fitCanvas();
  };

  /** Le avisa al invitado con qué personajes y reglas se juega. */
  const sendNetStart = (): void => {
    if (netRole !== 'host' || !net.connected) return;
    net.send({ t: 'start', characters: [pick[0].id, pick[1].id], rules: { ...rules } });
  };

  net.onMessage = (message) => {
    switch (message.t) {
      case 'created':
        netRole = 'host';
        document.body.classList.add('is-net-host');
        if (lanCode) {
          lanCode.textContent = message.code;
          lanCode.hidden = false;
        }
        setLanStatus('Sala creada. Pasale el código a tu rival.');
        break;

      case 'joined':
        netRole = 'guest';
        setLanStatus('Conectado. Esperando que el anfitrión arme el partido…');
        break;

      case 'peer-joined':
        setLanStatus('Rival conectado. Elegí los jugadores y jugá.');
        if (lanStart) lanStart.hidden = false;
        break;

      case 'peer-left':
        showNetOver();
        break;

      case 'error':
        setLanStatus(message.message, 'error');
        break;

      case 'start':
        startGuestMatch(message.characters, message.rules);
        break;

      case 'input':
        remoteInput.set(message.input);
        break;

      case 'snap':
        game?.applySnapshot(message.snap);
        break;

      case 'end':
        showFullTime(message.outcome);
        break;
    }
  };

  net.onClose = () => {
    if (!netRole) return;
    if (document.body.classList.contains('is-playing')) {
      showNetOver();
      return;
    }
    netRole = null;
    setLanStatus('Se cortó la conexión con el servidor.', 'error');
  };

  // El anfitrión manda la cancha, el invitado sus botones.
  window.setInterval(() => {
    if (netRole === 'host' && game && net.connected) {
      net.send({ t: 'snap', snap: game.snapshot() });
    }
  }, 1000 / 30);

  window.setInterval(() => {
    if (netRole !== 'guest' || !net.connected) return;
    const [first, second] = inputs.sample();
    mergeInput(first, second);
    net.send({ t: 'input', input: first });
  }, 1000 / 30);

  const startMatch = (): void => {
    const changed = started[0] !== pick[0] || started[1] !== pick[1];
    const rulesKey = JSON.stringify(rules);
    const rulesChanged = rulesKey !== appliedRules;

    if (!game) {
      game = new Game(canvas, sprites, inputs, pick);
      game.onMatchEnd = showFullTime;
      game.setRules(rules);
      game.start();
    } else if (rulesChanged || game.isOver) {
      // Otras reglas o un partido que ya terminó: se juega uno nuevo desde cero.
      game.setRules(rules);
      game.restart();
      if (changed) game.swapCharacters(pick);
    } else if (changed) {
      // Cambió algún personaje: se rearma el partido sin tocar el marcador.
      game.swapCharacters(pick);
    }

    appliedRules = rulesKey;
    if (fulltime) fulltime.hidden = true;

    started[0] = pick[0];
    started[1] = pick[1];

    game.setAI(wantsAI);

    music.start();
    document.body.classList.add('is-playing');
    if (menu) menu.hidden = true;
    if (select) select.hidden = true;
    setPaused(false);
    syncAI();
    fitCanvas();
    if (fulltime) fulltime.classList.remove('is-net-over');
    sendNetStart();
    // En el celular el toque en JUGAR ya es gesto: entra a pantalla completa.
    if (touchCapable) enterFullscreen();
  };

  byId<HTMLButtonElement>('#btn-mode-1v1')?.addEventListener('click', () => openSelect(false));
  byId<HTMLButtonElement>('#btn-mode-lan')?.addEventListener('click', openLan);
  byId<HTMLButtonElement>('#btn-mode-ai')?.addEventListener('click', () => openSelect(true));
  byId<HTMLButtonElement>('#btn-select-back')?.addEventListener('click', closeSelect);
  byId<HTMLButtonElement>('#btn-play')?.addEventListener('click', startMatch);

  byId<HTMLButtonElement>('#btn-lan-back')?.addEventListener('click', () => {
    leaveNet();
    closeLan();
  });

  byId<HTMLButtonElement>('#btn-lan-host')?.addEventListener('click', async () => {
    setLanStatus('Conectando…');
    try {
      await net.connect();
      net.send({ t: 'create' });
    } catch {
      setLanStatus(
        'No hay servidor LAN. En la compu corré "bun run lan" y abrí la dirección que muestra.',
        'error',
      );
    }
  });

  const joinRoom = async (): Promise<void> => {
    const code = (lanInput?.value ?? '').trim().toUpperCase();
    if (code.length !== 4) {
      setLanStatus('Poné el código de 4 letras de la sala.', 'error');
      return;
    }
    setLanStatus('Conectando…');
    try {
      await net.connect();
      net.send({ t: 'join', code });
    } catch {
      setLanStatus(
        'No hay servidor LAN. En la compu corré "bun run lan" y abrí la dirección que muestra.',
        'error',
      );
    }
  };

  byId<HTMLButtonElement>('#btn-lan-join')?.addEventListener('click', () => void joinRoom());
  lanInput?.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    void joinRoom();
  });
  lanStart?.addEventListener('click', () => {
    if (lan) lan.hidden = true;
    openSelect(false);
  });

  document
    .querySelectorAll<HTMLButtonElement>('[data-ai]')
    .forEach((button) => button.addEventListener('click', toggleAI));
  byId<HTMLButtonElement>('#btn-restart')?.addEventListener('click', restart);
  byId<HTMLButtonElement>('#btn-pause')?.addEventListener('click', () => setPaused(!paused));
  byId<HTMLButtonElement>('#btn-resume')?.addEventListener('click', () => setPaused(false));
  byId<HTMLButtonElement>('#btn-pause-restart')?.addEventListener('click', restart);
  byId<HTMLButtonElement>('#btn-pause-menu')?.addEventListener('click', backToMenu);

  byId<HTMLButtonElement>('#btn-ft-again')?.addEventListener('click', restart);
  byId<HTMLButtonElement>('#btn-ft-select')?.addEventListener('click', () => {
    if (fulltime) fulltime.hidden = true;
    if (game) game.setPaused(true);
    slot = 0;
    if (menu) menu.hidden = true;
    if (select) select.hidden = false;
    renderSelect();
  });
  byId<HTMLButtonElement>('#btn-ft-menu')?.addEventListener('click', () => {
    if (fulltime) fulltime.hidden = true;
    backToMenu();
  });

  window.addEventListener('keydown', (event) => {
    if (!game || event.repeat) return;

    const inMenus = Boolean((menu && !menu.hidden) || (select && !select.hidden));
    const atFullTime = Boolean(fulltime && !fulltime.hidden);
    if (inMenus || atFullTime) {
      // En los menús sólo ESC vuelve atrás: no se toca el partido de atrás.
      if (event.code === 'Escape' && select && !select.hidden) closeSelect();
      if (atFullTime && event.code === 'KeyR') restart();
      return;
    }

    if (event.code === 'KeyR') restart();
    if (event.code === 'KeyI') toggleAI();
    if (event.code === 'KeyP' || event.code === 'Escape') setPaused(!paused);
  });

  // ---- Pantalla completa ---------------------------------------------------
  // Chrome y Brave de Android esconden su barra con esta API; en el iPhone
  // Safari no existe y el botón ni se muestra.
  const fullscreenBtn = byId<HTMLButtonElement>('#btn-fullscreen');
  const canFullscreen = document.fullscreenEnabled;

  const syncFullscreen = (): void => {
    const on = document.fullscreenElement !== null;
    if (fullscreenBtn) {
      fullscreenBtn.textContent = on ? '⛶ SALIR' : '⛶';
      fullscreenBtn.title = on ? 'Salir de pantalla completa' : 'Pantalla completa';
    }
    fitCanvas();
  };

  const enterFullscreen = (): void => {
    if (document.fullscreenElement || !canFullscreen) return;
    void document.documentElement.requestFullscreen().catch(() => {});
  };

  if (fullscreenBtn) {
    if (!canFullscreen) fullscreenBtn.hidden = true;
    fullscreenBtn.addEventListener('click', () => {
      if (document.fullscreenElement) {
        void document.exitFullscreen();
        return;
      }
      enterFullscreen();
    });
  }
  document.addEventListener('fullscreenchange', syncFullscreen);

  // Con https (o localhost) el celu puede instalar el juego sin barra; por
  // http en la red no, ahí queda el botón ⛶.
  if ('serviceWorker' in navigator && window.isSecureContext) {
    void navigator.serviceWorker.register('sw.js').catch(() => {});
  }

  window.addEventListener('resize', fitCanvas);
  window.visualViewport?.addEventListener('resize', fitCanvas);

  renderRoster();
  renderRules();
  syncAI();
  fitCanvas();
}

void boot();
