/**
 * Música de la partida: un loop arcade armado con WebAudio, sin archivos.
 * Sólo puede arrancar con un click (el navegador no deja sonar solo).
 */

/** Corcheas por minuto. */
const BPM = 138;
const STEP_TIME = 60 / BPM / 2;

/** Acorde de cada tramo del loop: Am - F - C - G. */
const CHORDS = [
  [57, 60, 64, 69],
  [53, 57, 60, 65],
  [48, 52, 55, 60],
  [43, 47, 50, 55],
];

/** Bajo: la fundamental del acorde en los tiempos fuertes. */
const BASS = [45, 0, 45, 0, 41, 0, 41, 0, 48, 0, 48, 0, 43, 0, 43, 0];

/** Arpegio de la melodía, una nota por corchea. */
const LEAD = CHORDS.flat();

/** Bombo en los tiempos 1 y 3. */
const KICK = [2, 0, 0, 0, 1, 0, 0, 0, 2, 0, 0, 0, 1, 0, 0, 0];

const STEPS = BASS.length;

function midi(note: number): number {
  return 440 * 2 ** ((note - 69) / 12);
}

export class Music {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private timer: number | null = null;
  private nextTime = 0;
  private step = 0;

  /** Arranca el loop (o lo reanuda si ya estaba sonando). */
  start(): void {
    if (!this.ctx) {
      const ctx = new AudioContext();
      const master = ctx.createGain();
      master.gain.value = 0.12;
      master.connect(ctx.destination);
      this.ctx = ctx;
      this.master = master;
      this.nextTime = ctx.currentTime + 0.1;
    }

    void this.ctx.resume();
    if (this.timer === null) this.timer = window.setInterval(this.schedule, 50);
  }

  pause(): void {
    void this.ctx?.suspend();
  }

  resume(): void {
    void this.ctx?.resume();
  }

  private schedule = (): void => {
    const ctx = this.ctx;
    if (!ctx) return;

    // Se agendan las notas un poquito antes de que suenen.
    while (this.nextTime < ctx.currentTime + 0.2) {
      this.playStep(this.step, this.nextTime);
      this.nextTime += STEP_TIME;
      this.step = (this.step + 1) % STEPS;
    }
  };

  private playStep(step: number, time: number): void {
    const bass = BASS[step];
    if (bass) this.tone(midi(bass), time, STEP_TIME * 1.5, 'triangle', 0.5);

    const lead = LEAD[step % LEAD.length];
    this.tone(midi(lead), time, STEP_TIME * 0.85, 'square', 0.16);

    const kick = KICK[step % KICK.length];
    if (kick > 0) this.thump(time, kick === 2 ? 0.75 : 0.4);
  }

  private tone(
    freq: number,
    time: number,
    dur: number,
    type: OscillatorType,
    gain: number,
  ): void {
    const ctx = this.ctx;
    const master = this.master;
    if (!ctx || !master) return;

    const osc = ctx.createOscillator();
    const env = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, time);

    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(gain, time + 0.01);
    env.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    osc.connect(env).connect(master);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  private thump(time: number, gain: number): void {
    const ctx = this.ctx;
    const master = this.master;
    if (!ctx || !master) return;

    const osc = ctx.createOscillator();
    const env = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, time);
    osc.frequency.exponentialRampToValueAtTime(45, time + 0.12);

    env.gain.setValueAtTime(gain, time);
    env.gain.exponentialRampToValueAtTime(0.0001, time + 0.14);

    osc.connect(env).connect(master);
    osc.start(time);
    osc.stop(time + 0.16);
  }
}
