"""Reskin de Zeko (TopGlobales) sobre la pose del resto del plantel.

Los bustos del juego están en 3/4 mirando a la derecha, con la cabeza inclinada
hacia ese lado. En vez de dibujar una cara frontal aparte, se parte del sprite
de Goncho (misma pose, misma camiseta) y se repinta:

  - pelo castaño claro con reflejos,
  - piel clara,
  - la barba completa pasa a barba de tres días (puntos sobre la piel),
  - auricular negro sobre la oreja que se ve (pose de 3/4).

Los ojos, la nariz, la boca y el contorno son los de la pose original, así que
Zeko mira para el mismo lado que el resto.

Resultado: `sprites/equipos/TG/tg_zeko.png`.
"""

from pathlib import Path

import numpy as np
from PIL import Image

HERE = Path(__file__).parent
SPRITES = HERE.parent.parent
TEAM_DIR = SPRITES / "equipos" / "TG"
BASE = TEAM_DIR / "tg_goncho.png"
OUT = TEAM_DIR / "tg_zeko.png"

SKIN = {
    "base": (250, 196, 172),
    "mid": (238, 176, 150),
    "shade": (222, 158, 134),
    "light": (255, 222, 203),
}
LIP = (205, 130, 115)
LIP_DARK = (176, 102, 90)
HAIR_DARK = (146, 108, 66)
HAIR = (188, 150, 101)
HAIR_LIGHT = (216, 182, 130)
STUBBLE = (176, 130, 96)
PHONE = (34, 34, 36)
PHONE_HL = (62, 62, 66)

# Filas donde empieza la camiseta: de ahí para abajo no se toca nada.
SHIRT_ROW = 39

image = np.asarray(Image.open(BASE).convert("RGBA")).copy()
h, w = image.shape[:2]


def lum(r: int, g: int, b: int) -> float:
    return 0.299 * r + 0.587 * g + 0.114 * b


def is_skin(r: int, g: int, b: int) -> bool:
    return r > 195 and 115 < g < 220 and b < 200


def is_lip(r: int, g: int, b: int) -> bool:
    return 175 < r < 215 and 80 < g < 130 and 65 < b < 125


def is_hair(r: int, g: int, b: int) -> bool:
    return r < 130 and g < 100 and b < 90


for y in range(SHIRT_ROW):
    for x in range(w):
        r, g, b, a = (int(v) for v in image[y, x])
        if a < 40:
            continue
        rgb = (r, g, b)
        if rgb == (0, 0, 0):
            continue

        if is_skin(r, g, b):
            tone = "base" if g >= 160 else ("mid" if g >= 145 else "shade")
            image[y, x, :3] = SKIN[tone]
        elif rgb == (230, 206, 198):
            # Los dientes de la pose original: boca cerrada.
            image[y, x, :3] = LIP_DARK
        elif is_lip(r, g, b):
            image[y, x, :3] = LIP if lum(r, g, b) > 110 else LIP_DARK
        elif is_hair(r, g, b):
            # La barba (de la boca para abajo) se vuelve barba de tres días.
            if y >= 27:
                stubble = (x * 13 + y * 29) % 7 < 4
                image[y, x, :3] = STUBBLE if stubble else SKIN["base"]
            elif y >= 15 or (y >= 12 and x < 12):
                image[y, x, :3] = HAIR_DARK
            else:
                image[y, x, :3] = HAIR

# Barba de tres días: puntos sueltos siguiendo la mandíbula y el mentón.
STUBBLE_DOTS = [
    (28, 9), (28, 31),
    (29, 10), (29, 12), (29, 31), (29, 33),
    (30, 11), (30, 14), (30, 30), (30, 32),
    (31, 11), (31, 13), (31, 16), (31, 29), (31, 31),
    (32, 12), (32, 15), (32, 18), (32, 21), (32, 23), (32, 25), (32, 30),
    (33, 12), (33, 14), (33, 28), (33, 30),
    (34, 13), (34, 15), (34, 27), (34, 29),
    (35, 14), (35, 17), (35, 25), (35, 27),
    (36, 15), (36, 17), (36, 23), (36, 26),
    (37, 16), (37, 19), (37, 23), (37, 25),
]
for y, x in STUBBLE_DOTS:
    tone = tuple(image[y, x, :3])
    if tone in (SKIN["base"], SKIN["mid"], SKIN["shade"], SKIN["light"]):
        image[y, x, :3] = STUBBLE if (x + y) % 2 else (196, 152, 118)

# Labios finos: la boca queda en una línea y no en un manchón.
for y in (33, 35):
    for x in range(14, 30):
        if tuple(image[y, x, :3]) in (LIP, LIP_DARK):
            image[y, x, :3] = SKIN["base"]

# Reflejo del pelo: un arco fino sobre la coronilla, no un manchón.
for y, x in (
    (5, 14), (5, 15), (5, 16), (5, 17), (5, 18), (5, 19), (5, 20),
    (6, 13), (6, 21), (6, 22),
    (7, 12), (7, 23),
    (8, 11), (8, 24),
):
    if tuple(image[y, x, :3]) == HAIR:
        image[y, x, :3] = HAIR_LIGHT

# --- Auriculares -----------------------------------------------------------
# Copa redondeada tapando la oreja que se ve (lado izquierdo del cuadro).
for y in range(19, 28):
    x0, x1 = (2, 5) if y in (19, 27) else (2, 6)
    for x in range(x0, x1 + 1):
        image[y, x] = (*PHONE, 255)
for y in range(20, 26):
    image[y, 3] = (*PHONE_HL, 255)
# Almohadilla interior, del lado de la cara.
for y in range(21, 26):
    if image[y, 6, 3] > 0:
        image[y, 6] = (*PHONE_HL, 255)

Image.fromarray(image, "RGBA").save(OUT)
print("ok", OUT)
