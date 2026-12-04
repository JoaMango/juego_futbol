/**
 * Servidor de LAN: sirve el juego ya compilado y junta a dos jugadores en una
 * sala. No simula nada — el anfitrión manda el estado y el invitado sus
 * botones; acá sólo se reenvía lo que llega.
 *
 * Uso:  bun run lan
 * Abrí la dirección que imprime en la compu y en el celu (misma Wi-Fi).
 */
import { networkInterfaces } from 'node:os';
import { join, normalize } from 'node:path';

const root = join(import.meta.dir, '..', 'dist');
// Puerto propio: no se usa `PORT` para no pisar el de otras herramientas.
const port = Number(process.env.LAN_PORT ?? 8787);
const CODE_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

interface Peer {
  socket: ServerWebSocket<SocketData>;
  room: string;
  role: 'host' | 'guest';
}

interface Room {
  host: Peer;
  guest: Peer | null;
}

type SocketData = { room: string | null; role: 'host' | 'guest' | null };

const rooms = new Map<string, Room>();

function newCode(): string {
  for (let attempt = 0; attempt < 200; attempt += 1) {
    let code = '';
    for (let i = 0; i < 4; i += 1) {
      code += CODE_LETTERS[Math.floor(Math.random() * CODE_LETTERS.length)];
    }
    if (!rooms.has(code)) return code;
  }
  return String(Date.now()).slice(-4);
}

function send(peer: Peer | null | undefined, message: unknown): void {
  peer?.socket.send(JSON.stringify(message));
}

function dropRoom(code: string): void {
  rooms.delete(code);
}

async function serveStatic(pathname: string): Promise<Response> {
  const clean = decodeURIComponent(pathname).split('?')[0] ?? '/';
  const relative = clean.replace(/^\/+/, '');
  const target = normalize(join(root, relative === '' ? 'index.html' : relative));

  if (relative !== '' && !target.startsWith(normalize(root))) {
    return new Response('Prohibido', { status: 403 });
  }

  const file = Bun.file(target);
  if (await file.exists()) {
    const headers: Record<string, string> = { 'cache-control': 'no-cache' };
    // Chrome necesita este tipo para ofrecer "instalar el juego" en el celu.
    if (target.endsWith('.webmanifest')) headers['content-type'] = 'application/manifest+json';
    return new Response(file, { headers });
  }

  // Ruta desconocida: es una navegación dentro del juego.
  const index = Bun.file(join(root, 'index.html'));
  if (!(await index.exists())) {
    return new Response('Falta el build: corré "bun run build"', { status: 503 });
  }
  return new Response(index, { headers: { 'content-type': 'text/html; charset=utf-8' } });
}

const server = Bun.serve<SocketData>({
  port,
  hostname: '0.0.0.0',
  async fetch(request, srv) {
    const url = new URL(request.url);

    if (url.pathname === '/ws') {
      const upgraded = srv.upgrade(request, { data: { room: null, role: null } });
      return upgraded ? undefined : new Response('No se pudo abrir el WebSocket', { status: 400 });
    }

    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response('Método no permitido', { status: 405 });
    }

    return serveStatic(url.pathname);
  },
  websocket: {
    message(ws, raw) {
      let message: { t?: string; code?: string };
      try {
        message = JSON.parse(String(raw)) as { t?: string; code?: string };
      } catch {
        return;
      }
      if (!message || typeof message.t !== 'string') return;

      if (message.t === 'create') {
        if (ws.data.room) dropRoom(ws.data.room);
        const code = newCode();
        const host: Peer = { socket: ws, room: code, role: 'host' };
        rooms.set(code, { host, guest: null });
        ws.data.room = code;
        ws.data.role = 'host';
        send(host, { t: 'created', code });
        return;
      }

      if (message.t === 'join') {
        const code = String(message.code ?? '').toUpperCase();
        const room = rooms.get(code);

        if (!room) {
          ws.send(JSON.stringify({ t: 'error', message: 'No existe ninguna sala con ese código.' }));
          return;
        }
        if (room.guest) {
          ws.send(
            JSON.stringify({ t: 'error', message: 'Esa sala ya tiene dos jugadores.' }),
          );
          return;
        }

        const guest: Peer = { socket: ws, room: code, role: 'guest' };
        room.guest = guest;
        ws.data.room = code;
        ws.data.role = 'guest';
        send(guest, { t: 'joined', code });
        send(room.host, { t: 'peer-joined' });
        return;
      }

      // Todo lo demás (input, snapshots, fin del partido) va al otro.
      const code = ws.data.room;
      if (!code) return;
      const room = rooms.get(code);
      if (!room) return;

      const peer = ws.data.role === 'host' ? room.guest : room.host;
      send(peer, message);
    },
    close(ws) {
      const code = ws.data.room;
      if (!code) return;
      const room = rooms.get(code);
      if (!room) return;

      if (ws.data.role === 'host') {
        dropRoom(code);
        send(room.guest, { t: 'peer-left' });
      } else {
        room.guest = null;
        send(room.host, { t: 'peer-left' });
      }
      ws.data.room = null;
      ws.data.role = null;
    },
  },
});

function lanAddresses(): string[] {
  return Object.values(networkInterfaces())
    .flat()
    .filter((info) => info && info.family === 'IPv4' && !info.internal)
    .map((info) => info!.address);
}

console.log(`\n⚽ Servidor LAN del juego escuchando en el puerto ${server.port}\n`);
console.log(`  En esta compu:   http://localhost:${server.port}`);
for (const address of lanAddresses()) {
  console.log(`  Desde el celu:   http://${address}:${server.port}`);
}
console.log('\n  Los dos dispositivos tienen que estar en la misma Wi-Fi.');
console.log('  Si Windows pregunta por el firewall, permití la red privada.\n');
