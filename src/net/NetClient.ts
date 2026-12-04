import type { NetMessage, NetRole } from './protocol';

/** Tiempo máximo para abrir la conexión antes de avisar que no hay servidor. */
const CONNECT_TIMEOUT = 6000;

/**
 * Un WebSocket contra `server/lan.ts`. Sirve tanto para crear una sala como
 * para entrar a una: el servidor sólo junta a los dos y reenvía los mensajes.
 */
export class NetClient {
  role: NetRole | null = null;
  onMessage: ((message: NetMessage) => void) | null = null;
  onClose: (() => void) | null = null;

  private socket: WebSocket | null = null;

  get connected(): boolean {
    return this.socket !== null && this.socket.readyState === WebSocket.OPEN;
  }

  connect(): Promise<void> {
    if (this.connected) return Promise.resolve();

    this.close();

    const protocol = location.protocol === 'https:' ? 'wss' : 'ws';
    const socket = new WebSocket(`${protocol}://${location.host}/ws`);
    this.socket = socket;

    return new Promise<void>((resolve, reject) => {
      let settled = false;

      const fail = (message: string): void => {
        if (settled) return;
        settled = true;
        this.socket = null;
        try {
          socket.close();
        } catch {
          // Si ya estaba cerrado no importa.
        }
        reject(new Error(message));
      };

      const timer = window.setTimeout(() => fail('No contestó el servidor LAN'), CONNECT_TIMEOUT);

      socket.addEventListener(
        'open',
        () => {
          if (settled) return;
          settled = true;
          window.clearTimeout(timer);
          resolve();
        },
        { once: true },
      );

      socket.addEventListener('error', () => fail('No se pudo conectar al servidor LAN'), {
        once: true,
      });

      socket.addEventListener('message', (event) => {
        let message: NetMessage;
        try {
          message = JSON.parse(String(event.data)) as NetMessage;
        } catch {
          return;
        }
        this.onMessage?.(message);
      });

      socket.addEventListener('close', () => {
        window.clearTimeout(timer);
        if (this.socket === socket) this.socket = null;
        if (!settled) {
          fail('No se pudo conectar al servidor LAN');
          return;
        }
        this.onClose?.();
      });
    });
  }

  send(message: NetMessage): void {
    if (!this.connected) return;
    this.socket?.send(JSON.stringify(message));
  }

  close(): void {
    const socket = this.socket;
    this.socket = null;
    this.role = null;
    if (socket) {
      try {
        socket.close();
      } catch {
        // Nada que hacer si ya estaba cerrado.
      }
    }
  }
}
