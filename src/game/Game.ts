import type { Sprites } from '../assets';
import { BALL_KINDS, BUBBLE, BUBBLE_KINDS, type BallKind } from '../balls';
import { SimpleAI } from '../ai/SimpleAI';
import { COKER, DAVO, type CharacterDef } from '../characters';
import { GROUND_Y, OBSTACLE, PLAYER, STEP, RULES, WORLD } from '../config';
import { drawSprite } from '../core/draw';
import { closestPoint } from '../core/math';
import { Ball, aimDirection, aimPath } from '../entities/Ball';
import { Player } from '../entities/Player';
import { FIELD, drawField, drawGoal, type Goal } from '../field';
import { emptyInput, type InputManager, type PlayerInput } from '../input/InputManager';
import type { GameSnapshot } from '../net/protocol';
import { DEFAULT_RULES, formatClock, type MatchOutcome, type MatchRules } from '../match';
import { drawBanner, drawHud, drawNotice } from './hud';

type MatchState = 'playing' | 'goal' | 'over';

/** Tiempo reglamentario o una de las definiciones por empate. */
type MatchPhase = 'regular' | 'golden' | 'series';

/** Fotogramas del sprite `mareado` (cada uno mide 40 x 15). */
const DIZZY_FRAME_W = 40;
const DIZZY_FRAMES = 3;

export class Game {
  vsAI = true;

  private readonly ctx: CanvasRenderingContext2D;
  private readonly sprites: Sprites;
  private readonly inputs: InputManager;
  private readonly players: [Player, Player];
  private readonly ball = new Ball();
  private readonly ai = new SimpleAI();

  private score: [number, number] = [0, 0];
  private state: MatchState = 'playing';
  private goalTimer = 0;
  private scorer: 0 | 1 = 0;

  private rules: MatchRules = { ...DEFAULT_RULES };
  private phase: MatchPhase = 'regular';
  /** Segundos jugados desde el saque inicial. */
  private elapsed = 0;
  /** Segundos que faltan; sin límite queda en 0 y se muestra el tiempo jugado. */
  private remaining = 0;
  /** Goles de la definición por tie-break (sólo cuenta esa fase). */
  private overtime: [number, number] = [0, 0];
  private over = false;
  private notice = 0;
  private noticeText = '';
  private noticeSub = '';

  /** Burbuja con una pelota especial flotando en el aire. */
  private bubble: { x: number; y: number; kind: BallKind; life: number; bob: number } | null = null;
  /** Segundos que faltan para la próxima burbuja. */
  private bubbleWait = 0;
  /** Algunos partidos tienen el obstáculo 1 (el círculo bajo el marcador). */
  private obstacle = Math.random() < 0.5;

  /** Se llama una sola vez cuando el partido termina. */
  onMatchEnd: ((outcome: MatchOutcome) => void) | null = null;
  private lastTime = 0;
  private accumulator = 0;
  private running = false;
  private paused = false;
  /** Invitado de una partida LAN: no simula, sólo dibuja lo que le llega. */
  private remote = false;

  constructor(
    canvas: HTMLCanvasElement,
    sprites: Sprites,
    inputs: InputManager,
    characters: readonly [CharacterDef, CharacterDef] = [DAVO, COKER],
  ) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('No se pudo obtener el contexto 2D del canvas');

    this.ctx = ctx;
    this.sprites = sprites;
    this.inputs = inputs;
    this.players = [
      new Player(0, characters[0], RULES.spawnLeftX),
      new Player(1, characters[1], RULES.spawnRightX),
    ];

    this.kickoff();
    this.remaining = this.rules.timeLimit ?? 0;
    this.waitForBubble(6);
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.lastTime = 0;
    requestAnimationFrame(this.frame);
  }

  /** En una partida LAN el invitado sólo mira: el anfitrión manda el estado. */
  setRemote(remote: boolean): void {
    this.remote = remote;
  }

  /** Foto del partido para mandarle al invitado (30 por segundo). */
  snapshot(): GameSnapshot {
    return {
      score: [this.score[0], this.score[1]],
      state: this.state,
      phase: this.phase,
      elapsed: this.elapsed,
      remaining: this.remaining,
      overtime: [this.overtime[0], this.overtime[1]],
      goalTimer: this.goalTimer,
      scorer: this.scorer,
      notice: this.notice,
      noticeText: this.noticeText,
      noticeSub: this.noticeSub,
      obstacle: this.obstacle,
      ball: { x: this.ball.x, y: this.ball.y, angle: this.ball.angle, kind: this.ball.kind },
      bubble: this.bubble
        ? { x: this.bubble.x, y: this.bubble.y, kind: this.bubble.kind }
        : null,
      players: [this.players[0].netState(), this.players[1].netState()],
    };
  }

  /** Dibuja el estado que mandó el anfitrión, sin simular nada. */
  applySnapshot(snapshot: GameSnapshot): void {
    this.score[0] = snapshot.score[0];
    this.score[1] = snapshot.score[1];
    this.state = snapshot.state;
    this.over = snapshot.state === 'over';
    this.phase = snapshot.phase;
    this.elapsed = snapshot.elapsed;
    this.remaining = snapshot.remaining;
    this.overtime[0] = snapshot.overtime[0];
    this.overtime[1] = snapshot.overtime[1];
    this.goalTimer = snapshot.goalTimer;
    this.scorer = snapshot.scorer;
    this.notice = snapshot.notice;
    this.noticeText = snapshot.noticeText;
    this.noticeSub = snapshot.noticeSub;
    this.obstacle = snapshot.obstacle;

    this.ball.setKind(snapshot.ball.kind);
    this.ball.x = snapshot.ball.x;
    this.ball.y = snapshot.ball.y;
    this.ball.angle = snapshot.ball.angle;
    this.bubble = snapshot.bubble
      ? { x: snapshot.bubble.x, y: snapshot.bubble.y, kind: snapshot.bubble.kind, life: BUBBLE.life, bob: 0 }
      : null;

    this.players[0].applyNetState(snapshot.players[0]);
    this.players[1].applyNetState(snapshot.players[1]);
  }

  setAI(enabled: boolean): void {
    this.vsAI = enabled;
    // Si se desactiva la IA, el segundo jugador vuelve a la velocidad normal.
    if (!enabled) this.players[1].moveScale = 1;
  }

  setPaused(paused: boolean): void {
    this.paused = paused;
    if (paused) this.accumulator = 0;
  }

  restart(): void {
    this.score = [0, 0];
    this.obstacle = Math.random() < 0.5;
    this.phase = 'regular';
    this.over = false;
    this.elapsed = 0;
    this.remaining = this.rules.timeLimit ?? 0;
    this.overtime = [0, 0];
    this.notice = 0;
    this.bubble = null;
    this.waitForBubble(6);
    this.kickoff();
  }

  /** ¿El partido ya terminó? */
  get isOver(): boolean {
    return this.over;
  }

  /** Cambia las reglas y arranca el reloj de cero (el marcador no se toca). */
  setRules(rules: MatchRules): void {
    this.rules = { ...rules };
    this.phase = 'regular';
    this.over = false;
    this.elapsed = 0;
    this.remaining = rules.timeLimit ?? 0;
    this.overtime = [0, 0];
    this.notice = 0;
    this.state = 'playing';
    this.goalTimer = 0;
  }

  /** Cambia los personajes elegidos sin reiniciar el marcador. */
  swapCharacters(characters: readonly [CharacterDef, CharacterDef]): void {
    this.players[0] = new Player(0, characters[0], RULES.spawnLeftX);
    this.players[1] = new Player(1, characters[1], RULES.spawnRightX);
    this.kickoff();
  }

  private frame = (now: number): void => {
    if (!this.running) return;

    if (this.lastTime === 0) this.lastTime = now;
    const frameTime = Math.min((now - this.lastTime) / 1000, STEP.maxFrame);
    this.lastTime = now;

    if (!this.paused) {
      this.accumulator += frameTime;

      let steps = 0;
      while (this.accumulator >= STEP.dt && steps < 5) {
        this.step(STEP.dt);
        this.accumulator -= STEP.dt;
        steps += 1;
      }
    }

    this.render();
    requestAnimationFrame(this.frame);
  };

  private kickoff(): void {
    this.ball.reset(WORLD.width / 2, GROUND_Y - RULES.kickoffHeight);
    this.players[0].reset(RULES.spawnLeftX);
    this.players[1].reset(RULES.spawnRightX);
    this.state = 'playing';
    this.goalTimer = 0;
  }

  private step(dt: number): void {
    if (this.remote) return;
    if (this.state === 'over') return;

    if (this.notice > 0) this.notice = Math.max(0, this.notice - dt);

    const [human1, human2] = this.inputs.sample();

    if (this.state === 'goal') {
      // Dejamos caer a los jugadores mientras se muestra el cartel.
      this.simulate(dt, [emptyInput(), emptyInput()]);
      this.goalTimer -= dt;
      if (this.goalTimer <= 0) this.resolveAfterGoal();
      return;
    }

    // El reloj corre sólo mientras se juega: no en el festejo ni en pausa.
    this.elapsed += dt;
    if (this.phase === 'regular' && this.rules.timeLimit !== null) {
      this.remaining = Math.max(0, this.rules.timeLimit - this.elapsed);
      if (this.remaining <= 0) {
        this.onTimeUp();
        return;
      }
    }

    const input2 = this.vsAI ? this.ai.think(dt, this.players[1], this.ball) : human2;
    this.simulate(dt, [human1, input2]);
    this.checkGoal();
    this.updateBubble(dt);
  }

  private simulate(dt: number, inputs: [PlayerInput, PlayerInput]): void {
    const [a, b] = this.players;

    a.update(dt, inputs[0], this.ball);
    b.update(dt, inputs[1], this.ball);
    this.separatePlayers();

    // Patada que le pega al rival (dos seguidas lo marea).
    if (a.justKicked) this.checkKickHit(a, b);
    if (b.justKicked) this.checkKickHit(b, a);

    this.ball.step(dt, [
      { rect: a.rect, vx: a.vx, vy: a.vy, brake: a.kicking, onDizzy: () => this.dizzyByBall(a) },
      { rect: b.rect, vx: b.vx, vy: b.vy, brake: b.kicking, onDizzy: () => this.dizzyByBall(b) },
    ]);
    this.settleBallSqueeze();
    this.clearBallOverlap();

    // Caerle encima de la cabeza pateando también marea.
    this.checkHeadDrop(a, b);
    this.checkHeadDrop(b, a);
  }

  /** Una pelota pesada le pegó sin que estuviera pateando: queda mareado. */
  private dizzyByBall(target: Player): void {
    if (target.isDizzy) return;
    target.stun();
  }

  /**
   * Burbujas: de vez en cuando aparece una flotando en el aire con otra
   * pelota. Si la pelota la toca, se transforma en esa pelota especial.
   */
  private updateBubble(dt: number): void {
    const bubble = this.bubble;

    if (bubble) {
      bubble.life -= dt;
      bubble.bob += dt;

      if (bubble.life <= 0) {
        this.bubble = null;
        this.waitForBubble();
        return;
      }

      const dx = this.ball.x - bubble.x;
      const dy = this.ball.y - bubble.y;
      const reach = this.ball.radius + BUBBLE.radius;

      if (dx * dx + dy * dy <= reach * reach) {
        this.ball.setKind(bubble.kind);
        this.bubble = null;
        this.waitForBubble();
      }
      return;
    }

    this.bubbleWait -= dt;
    if (this.bubbleWait <= 0) this.spawnBubble();
  }

  private spawnBubble(): void {
    const kind = BUBBLE_KINDS[Math.floor(Math.random() * BUBBLE_KINDS.length)];
    let x = 150 + Math.random() * 500;
    // En el aire, pero a la altura del tiro: con la comba de la patada la
    // pelota llega hasta unos 140 px por arriba del pie.
    let y = 250 + Math.random() * 55;

    // El obstáculo 1 ocupa el medio de la cancha: la burbuja no puede nacer
    // adentro de ese círculo, así que se sortea de nuevo hasta que quede
    // afuera (con un poco de aire, para que no quede pegada al borde).
    if (this.obstacle) {
      const gap = OBSTACLE.radius + BUBBLE.radius + 6;
      for (let tries = 0; tries < 24; tries += 1) {
        const dx = x - OBSTACLE.x;
        const dy = y - OBSTACLE.y;
        if (dx * dx + dy * dy > gap * gap) break;
        x = 150 + Math.random() * 500;
        y = 250 + Math.random() * 55;
      }

      const dx = x - OBSTACLE.x;
      const dy = y - OBSTACLE.y;
      if (dx * dx + dy * dy <= gap * gap) {
        x = OBSTACLE.x + (dx < 0 ? -gap : gap);
      }
    }

    this.bubble = { x, y, kind, life: BUBBLE.life, bob: 0 };
  }

  private waitForBubble(base: number = BUBBLE.minWait): void {
    this.bubbleWait = base + Math.random() * (BUBBLE.maxWait - base);
  }

  /**
   * La pelota no entra entre dos jugadores que la aprietan desde los dos
   * lados: se los separa lo justo para que la pelota quede en el medio.
   */
  private settleBallSqueeze(): void {
    const ball = this.ball;
    const r = ball.radius;
    const [a, b] = this.players;

    const left = a.centerX <= b.centerX ? a : b;
    const right = left === a ? b : a;

    const gap = right.x - (left.x + left.w);
    const need = r * 2 - gap;
    if (need <= 0) return;

    // La pelota está entre los dos si su cuerpo la toca desde adentro. Se
    // compara con un pelo de margen: pegados, la pelota no entra nunca.
    const inX = ball.x + r >= left.x + left.w - 1 && ball.x - r <= right.x + 1;
    const inY =
      ball.y + r >= Math.max(left.y, right.y) &&
      ball.y - r <= Math.min(left.y + left.h, right.y + right.h);
    if (!inX || !inY) return;

    left.x -= need / 2;
    right.x += need / 2;
    left.clampX();
    right.clampX();

    // Si una pared no dejó correr a uno, el otro completa la separación.
    let missing = r * 2 - (right.x - (left.x + left.w));
    if (missing > 0) {
      right.x += missing;
      right.clampX();
    }
    missing = r * 2 - (right.x - (left.x + left.w));
    if (missing > 0) {
      left.x -= missing;
      left.clampX();
    }

    // La pelota queda justo en el medio, tocando a los dos.
    ball.x = (left.x + left.w + right.x) / 2;
  }

  /**
   * La pelota nunca queda encima de un jugador: si se metió en el cuerpo
   * (pateando, empujada o porque el jugador se le vino encima) la corre al
   * costado más cercano. Se hace al final del paso, sin importar la patada.
   */
  private clearBallOverlap(): void {
    for (let pass = 0; pass < 2; pass += 1) {
      for (const player of this.players) this.ball.pushOut(player.rect);
    }
  }

  /** Si cae sobre la cabeza del rival manteniendo patear, también lo marea. */
  private checkHeadDrop(kicker: Player, target: Player): void {
    if (kicker.grounded || kicker.vy <= 0 || !kicker.kicking) return;
    if (target.isDizzy) return;

    const feet = kicker.y + kicker.h;
    const overX = kicker.centerX > target.x - 4 && kicker.centerX < target.x + target.w + 4;
    const onHead = feet > target.y + 2 && feet < target.y + target.h * 0.35;

    if (overX && onHead) target.stun();
  }

  /** ¿La patada del pie le pegó al otro jugador? */
  private checkKickHit(kicker: Player, target: Player): void {
    const near = closestPoint(kicker.footX, kicker.footY, target.rect);
    const dx = near.x - kicker.footX;
    const dy = near.y - kicker.footY;

    if (dx * dx + dy * dy > RULES.hitReach * RULES.hitReach) return;

    target.registerHit();
  }

  private separatePlayers(): void {
    const [a, b] = this.players;
    const overlapX = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
    const overlapY = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);

    if (overlapX <= 0 || overlapY <= 0) return;

    const push = overlapX / 2 + 0.5;
    if (a.centerX < b.centerX) {
      a.x -= push;
      b.x += push;
    } else {
      a.x += push;
      b.x -= push;
    }

    a.clampX();
    b.clampX();
  }

  /** Gol cuando la pelota cruzó entera la boca, por debajo del travesaño. */
  private checkGoal(): void {
    const ball = this.ball;
    const { left, right } = FIELD;

    if (ball.y > left.crossbar.bottom && ball.x + ball.radius < left.lineX) {
      this.onGoal(1);
    } else if (ball.y > right.crossbar.bottom && ball.x - ball.radius > right.lineX) {
      this.onGoal(0);
    }
  }

  private onGoal(team: 0 | 1): void {
    this.score[team] += 1;
    if (this.phase === 'series') this.overtime[team] += 1;
    this.scorer = team;
    this.state = 'goal';
    this.goalTimer = RULES.goalFreeze;
    this.ball.vx *= 0.15;
    this.ball.vy *= 0.15;
  }

  /** Terminó el tiempo: se define o se cierra según las reglas. */
  private onTimeUp(): void {
    const [left, right] = this.score;

    if (left !== right) {
      this.finish(left > right ? 0 : 1, 'time');
      return;
    }

    if (this.rules.tiebreak === 'golden') {
      this.phase = 'golden';
      this.showNotice('GOL DE ORO', 'El primero que convierte gana');
      return;
    }

    if (this.rules.tiebreak === 'series') {
      this.phase = 'series';
      this.overtime = [0, 0];
      this.showNotice('TIE-BREAK', `Primero a ${this.rules.seriesTarget} goles`);
      return;
    }

    this.finish(null, 'draw');
  }

  /** Después del festejo: si el partido ya se definió, cierra; si no, saque. */
  private resolveAfterGoal(): void {
    const [left, right] = this.score;

    if (this.phase === 'golden') {
      this.finish(this.scorer, 'golden');
      return;
    }

    if (this.phase === 'series') {
      if (Math.max(this.overtime[0], this.overtime[1]) >= this.rules.seriesTarget) {
        this.finish(this.overtime[0] > this.overtime[1] ? 0 : 1, 'series');
        return;
      }
    } else if (this.rules.goalLimit !== null && Math.max(left, right) >= this.rules.goalLimit) {
      this.finish(left > right ? 0 : 1, 'goals');
      return;
    }

    this.kickoff();
  }

  private finish(winner: 0 | 1 | null, reason: MatchOutcome['reason']): void {
    if (this.over) return;

    this.over = true;
    this.state = 'over';
    this.goalTimer = 0;
    this.ball.vx *= 0.2;
    this.ball.vy *= 0.2;
    this.onMatchEnd?.({ winner, reason, score: [this.score[0], this.score[1]] });
  }

  private showNotice(title: string, subtitle: string): void {
    this.noticeText = title;
    this.noticeSub = subtitle;
    this.notice = 2.8;
  }

  /** Texto chico del HUD: reglas del partido o definición en curso. */
  private hudNote(): string | null {
    if (this.phase === 'golden') return 'Gol de oro';
    if (this.phase === 'series') {
      return `Tie-break ${this.overtime[0]}-${this.overtime[1]} · a ${this.rules.seriesTarget}`;
    }

    const parts: string[] = [];
    if (this.rules.timeLimit === null) parts.push('Sin límite');
    if (this.rules.goalLimit !== null) parts.push(`Primero a ${this.rules.goalLimit}`);
    if (this.rules.timeLimit !== null && this.rules.tiebreak === 'golden') parts.push('Gol de oro si empatan');
    if (this.rules.timeLimit !== null && this.rules.tiebreak === 'series') parts.push('Tie-break si empatan');

    return parts.length > 0 ? parts.join(' · ') : 'Partido sin final';
  }

  /** Arco en el que está metida la pelota, si está en alguno. */
  private ballInsideGoal(): Goal | null {
    const ball = this.ball;

    for (const goal of [FIELD.left, FIELD.right]) {
      const insideX = goal.side === 'left' ? ball.x < goal.lineX : ball.x > goal.lineX;
      if (insideX && ball.y > goal.crossbar.bottom) return goal;
    }

    return null;
  }

  private render(): void {
    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;

    drawField(ctx, FIELD, this.sprites);
    for (const goal of [FIELD.left, FIELD.right]) drawGoal(ctx, goal, this.sprites);
    if (this.obstacle) this.drawObstacle();

    for (const player of this.players) {
      drawSprite(
        ctx,
        this.sprites[player.character.sprite],
        player.x,
        player.y,
        player.facing === -1,
      );
      // Mientras aprieta patear (o patalea) se le ve el botín.
      if (player.kicking || player.bootAngle !== null) this.drawBoot(player);
      if (player.isDizzy) this.drawDizzy(player);
    }

    // Línea de puntos: para dónde sale la pelota si la patean ahora.
    for (const player of this.players) this.drawAim(player);

    // La pelota va delante de todo, salvo cuando está dentro de un arco:
    // ahí se redibuja el arco encima para que quede detrás del poste.
    const goal = this.ballInsideGoal();
    if (this.bubble) this.drawBubble();
    this.drawBall();
    if (goal) drawGoal(ctx, goal, this.sprites);

    drawHud(ctx, this.score, this.players[0].character.name, this.players[1].character.name, {
      clock:
        this.rules.timeLimit !== null ? formatClock(this.remaining) : formatClock(this.elapsed),
      note: this.hudNote(),
      overtime: this.phase !== 'regular',
    });

    if (this.state === 'goal') {
      drawBanner(ctx, this.players[this.scorer].character.name, this.goalTimer / RULES.goalFreeze);
    }

    if (this.notice > 0) {
      drawNotice(ctx, this.noticeText, this.noticeSub, this.notice * 2);
    }
  }

  /**
   * Botín (24 x 12) tal cual, en la punta del pie y mirando al rival.
   * Al patear gira hacia arriba, al revés de las agujas del reloj.
   */
  private drawBoot(player: Player): void {
    const ctx = this.ctx;
    const boot = this.sprites.botin;
    const angle = player.bootAngle;

    const mirrored = player.facing === -1;
    ctx.save();
    ctx.translate(player.footX, player.footY);
    if (mirrored) ctx.scale(-1, 1);
    // Espejado, el mismo ángulo giraría para abajo: se invierte para que
    // en los dos lados el botín suba, al revés de las agujas del reloj.
    if (angle !== null) ctx.rotate(mirrored ? -angle : angle);
    ctx.drawImage(boot, -boot.width / 2, -boot.height / 2);
    ctx.restore();
  }

  /**
   * Si la pelota está al alcance del pie, muestra una línea de puntos
   * translúcida (unos 120 px) con la trayectoria real del tiro, con su comba.
   */
  private drawAim(player: Player): void {
    if (player.isDizzy) return;

    const ball = this.ball;
    const dx = ball.x - player.footX;
    const dy = ball.y - player.footY;
    if (dx * dx + dy * dy > PLAYER.kickRadius * PLAYER.kickRadius) return;

    // Si la pelota está detrás, no se patea para atrás: sin línea.
    if ((ball.x - player.centerX) * player.facing <= 0) return;

    // Si los dos pueden patearla, la línea no se muestra: evita dos arcos
    // encimados y confusos.
    const other = player === this.players[0] ? this.players[1] : this.players[0];
    const odx = ball.x - other.footX;
    const ody = ball.y - other.footY;
    if (odx * odx + ody * ody <= PLAYER.kickRadius * PLAYER.kickRadius) return;

    const { nx, ny } = aimDirection(dx, dy, player.facing);
    const def = BALL_KINDS[this.ball.kind];
    const power = PLAYER.kickImpulse * player.character.stats.power * def.kick;
    const dots = aimPath(
      ball.x,
      ball.y,
      nx * power,
      ny * power,
      RULES.aimLength,
      9,
      def.gravity,
      def.radius,
    );
    const ctx = this.ctx;

    ctx.save();
    ctx.fillStyle = '#eaf0ff';

    dots.forEach((dot, index) => {
      const fade = 1 - index / Math.max(1, dots.length - 1);
      ctx.globalAlpha = 0.16 + 0.44 * fade;
      ctx.beginPath();
      ctx.arc(dot.x, dot.y, 2, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.restore();
  }

  /** Mareado (3 fotogramas de 40 x 15) arriba de la cabeza. */
  private drawDizzy(player: Player): void {
    const ctx = this.ctx;
    const img = this.sprites.mareado;
    const frame = Math.floor(player.dizzyClock / 0.12) % DIZZY_FRAMES;
    const bob = Math.sin(player.dizzyClock * 9) * 2;

    ctx.drawImage(
      img,
      frame * DIZZY_FRAME_W,
      0,
      DIZZY_FRAME_W,
      img.height,
      player.centerX - DIZZY_FRAME_W / 2,
      player.y - img.height - 6 + bob,
      DIZZY_FRAME_W,
      img.height,
    );
  }

  /** Obstáculo 1: el círculo que flota abajo del marcador (32 x 32 al doble). */
  private drawObstacle(): void {
    const size = OBSTACLE.radius * 2;
    this.ctx.drawImage(
      this.sprites.obstaculo,
      OBSTACLE.x - size / 2,
      OBSTACLE.y - size / 2,
      size,
      size,
    );
  }

  /** Burbuja translúcida con la pelota especial que tiene adentro. */
  private drawBubble(): void {
    const bubble = this.bubble;
    if (!bubble) return;

    const ctx = this.ctx;
    const def = BALL_KINDS[bubble.kind];
    const y = bubble.y + Math.sin(bubble.bob * 2.2) * 3;
    const r = BUBBLE.radius + def.radius * 0.35;

    ctx.save();
    ctx.globalAlpha = Math.min(1, Math.max(0, bubble.life)) * 0.92;

    ctx.beginPath();
    ctx.arc(bubble.x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(210, 232, 255, 0.22)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(235, 244, 255, 0.8)';
    ctx.stroke();

    // Brillo de la burbuja.
    ctx.beginPath();
    ctx.arc(bubble.x - r * 0.35, y - r * 0.4, r * 0.22, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.fill();

    // La pelota que tiene adentro, del tamaño que va a quedar en el juego.
    const size = def.radius * 2;
    ctx.drawImage(this.sprites[def.sprite], bubble.x - size / 2, y - size / 2, size, size);

    ctx.restore();
  }

  private drawBall(): void {
    const ctx = this.ctx;
    const sprite = this.sprites[BALL_KINDS[this.ball.kind].sprite];
    ctx.save();
    ctx.translate(this.ball.x, this.ball.y);
    ctx.rotate(this.ball.angle);
    ctx.drawImage(
      sprite,
      -this.ball.radius,
      -this.ball.radius,
      this.ball.radius * 2,
      this.ball.radius * 2,
    );
    ctx.restore();
  }
}
