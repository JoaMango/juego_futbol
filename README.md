# Fútbol 1v1

Juego 2D de fútbol 1 contra 1 con sprites pixel art, hecho con TypeScript y Vite.
Se juega con teclado en la compu, con botones en pantalla en el celular, y contra
un amigo en la misma red (LAN) desde otro celu o compu.

## Requisitos

- [Bun](https://bun.sh) (probado con 1.4). No hace falta instalar Node.
- Nada más: los sprites están dentro del repo.

Si abrís el proyecto desde Freebuff, ya viene con su propio Bun: alcanza con usar
la terminal de Freebuff y no hay que instalar nada. Si lo abrís desde el `cmd` de
Windows y `bun` no aparece, **doble click en `lan.cmd`** (o `lan.cmd` en esta
carpeta), que busca el Bun que trae Freebuff.

```bash
bun install
bun run dev      # http://127.0.0.1:5173
```

## Jugar desde el celular (LAN)

Los dos dispositivos tienen que estar en la **misma red Wi-Fi**.

Sólo el que hace de **servidor** necesita Bun. El celu o la compu que sólo
juega no instala nada: abre la dirección en el navegador. Si el servidor es una
compu sin Freebuff, instalá Bun una vez con
`powershell -c "irm bun.sh/install.ps1 | iex"`, cerrá y volvé a abrir la
terminal, y después `bun install` y `bun run lan`.

1. En la compu, dentro de la carpeta del proyecto, corré `bun run lan` (o doble
   click en `lan.cmd` si estás en el `cmd` de Windows). Compila el juego y levanta
   el servidor de salas en el puerto `8787`.

2. El comando imprime dos direcciones. La que sirve para el celu es la de la red
   Wi-Fi, por ejemplo:

   ```
   En esta compu:   http://localhost:8787
   Desde el celu:   http://192.168.100.56:8787
   ```

3. Abrí esa dirección en el navegador del celular (Chrome, Safari, el que sea) y
   girá el teléfono en horizontal. En vertical el juego pide girar porque la
   cancha queda muy chica.

4. En una de las dos pantallas: **EN LAN → CREAR SALA**. Aparece un código de 4
   letras.

5. En la otra pantalla: **EN LAN → escribí el código → UNIRSE**.

6. Cuando el anfitrión vea "Rival conectado", toca **ELEGIR JUGADORES**, elige
   personajes y reglas, y arranca con **JUGAR**.

Quién maneja a quién: el anfitrión juega con el jugador de la izquierda y el
invitado con el de la derecha. En el celular los botones (`◀ ▶`, `SALTO`,
`PATEAR`) aparecen abajo y se pueden apretar varios a la vez.

### Si algo no anda

- Windows puede preguntar por el firewall la primera vez: permití la **red
  privada**, si no el celu no llega al servidor.
- Si la dirección no abre, revisá que los dos estén en la misma red y que no haya
  una VPN de por medio.
- `bun run dev` (Vite) **no** tiene el servidor de salas: el modo LAN se prueba con
  `bun run lan`.
- Ese servidor sirve lo que está compilado en `dist/`. Después de cambiar código,
  volvé a correr `bun run lan` (compila de nuevo antes de levantar el servidor).
- Para jugar con alguien que no está en tu red habría que abrir el puerto `8787`
  en el router o usar un túnel; el proyecto está pensado para LAN.

## Pantalla completa en el celular

La barra del navegador no se puede esconder en una pestaña normal; hay dos formas
que sí:

- **Botón `⛶`** arriba a la izquierda, al lado de PAUSA: entra a pantalla
  completa (el mismo botón, ahora `⛶ SALIR`, te saca). Al tocar **JUGAR** en el
  celular ya entra solo. Anda en Chrome y Brave de Android; en el iPhone Safari
  esa API no existe y el botón no aparece.
- **Agregarlo a la pantalla de inicio**: en Chrome o Brave, menú `⋮` →
  "Añadir a pantalla de inicio"; en iPhone Safari, Compartir → "Añadir a pantalla
  de inicio". Ahí se abre sin nada del navegador.

Para que el navegador lo ofrezca como app hace falta `https`; si estás jugando
por `http://` en la red, usá el botón `⛶`.

## Modos

- **1 VS 1**: dos jugadores en el mismo teclado. J1 `A`/`D`, `W` salto, `F`
  patada. J2 flechitas, `↑` salto, `↓` patada.
- **CONTRA LA IA**: la computadora maneja a J2.
- **EN LAN**: un amigo desde otro dispositivo.
- **Reglas** del partido: reloj (sin límite, 3, 5 o 10 minutos), tope de goles, y
  definición si terminan empatados (nada, gol de oro o tie-break).
- **Cancha**: **grande** (800 de ancho, pasto largo, arco alto y pelota normal)
  o **chica** (600 de ancho, centrada, con pasto corto, arco de palos y una
  pelota más chica, la mitad).
- Atajos: `R` reiniciar, `I` prender/apagar la IA. La pausa va con el botón PAUSA (en LAN pausa a los dos dispositivos) y no se pueden cambiar los personajes en medio del partido.

## Pelotas especiales

De vez en cuando aparece una **burbuja** flotando en el aire con otra pelota
adentro. Si la pelota la toca, se transforma en esa pelota, con su tamaño y su
peso (sale al saque siguiente):

- **Tenis**: chica y pica mucho.
- **Bowling**: grande y pesada: sale lenta al patearla, casi no rebota y **marea**
  al rival si le pega de frente o desde arriba sin que esté apretando patear.
- **Béisbol**: chica y pesada, también marea (pateando sólo la frena, no marea).
- **Básquet**: grande y muy rebotadora.
- **Golf**: la más chica y rápida de patear.
- **Vóley**: rebota bastante y **Americano**: pesada y pica poco.

## Obstáculo 1

Algunos partidos tienen el **círculo** (`obstáculo1.png`) flotando en el aire
abajo del marcador, en el medio de la cancha: cuando está, las burbujas no
aparecen adentro de ese círculo (se sortean de nuevo hasta quedar afuera).
Todavía no choca con la pelota ni con los jugadores.

## Sprites

Todos los personajes miden **40 x 50** y miran en 3/4 hacia la derecha.

```
sprites/equipos/412/    412_*.png, escudo_412.png
sprites/equipos/TG/     tg_*.png, escudo_topglobales.png
sprites/equipos/CA/     ca_*.png, escudo_coscuarmy.png
sprites/equipos/PLM/    plm_*.png, escudo_plm.png
sprites/cancha/         pasto_largo.png, pasto_corto.png, arco2.0.png,
                        arco_palos.png, obstáculo1.png
sprites/efectos/        botin.png, mareado.png
sprites/pelotas/        pelota.png, pelota_2.png,
                        ASSET PACK/64x64/ (pelotas especiales)
sprites/template/       archivos .pdn de origen y scripts de export
```

Para sumar un personaje: el PNG en la carpeta del equipo, el import en
`src/assets.ts` y la entrada en `src/characters.ts` (nombre, equipo, sprite y
stats). Los equipos genéricos (CoscuArmy y PLM) se generan desde
`sprites/template/template base.pdn` con
`sprites/template/export/build_template_teams.py` (necesita `pypdn`, `numpy` y
`pillow`).

## Estructura

```
src/main.ts          menús, selector de personajes, reglas y cancha
src/court.ts         cancha grande y chica (pasto, arco y pelota)
src/game/Game.ts     simulación del partido y dibujo de la cancha
src/entities/        jugador y pelota
src/input/           teclado, táctil y entrada remota (LAN)
src/net/             cliente WebSocket y protocolo del modo LAN
server/lan.ts        servidor que sirve el build y junta a dos jugadores
```

En LAN el anfitrión es el único que simula: manda el estado 30 veces por segundo
y el invitado manda sus botones, así los dos celulares no necesitan correr la
misma física.

## Scripts

| Comando | Qué hace |
| --- | --- |
| `bun run dev` | Servidor de desarrollo con recarga en caliente (`127.0.0.1:5173`) |
| `bun run build` | Typecheck + build en `dist/` |
| `bun run preview` | Sirve `dist/` en `127.0.0.1` |
| `bun run lan` | Compila y levanta el servidor de LAN con salas |
