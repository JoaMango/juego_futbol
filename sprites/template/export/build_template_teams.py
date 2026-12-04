"""Arma los sprites genéricos de los equipos que todavía no tienen arte propio.

Los dos equipos salen de `template base.pdn`: cabeza pelada del template, manos
completadas con el tono de piel de cada jugador y camiseta con los colores del
equipo. Son provisorios hasta que se dibujen a mano.

Resultado, por cada equipo, dentro de su carpeta:
  sprites/equipos/<equipo>/<prefijo>_<jugador>.png  (40 x 50)
  sprites/equipos/<equipo>/escudo_<equipo>.png      (32 x 32)
"""

from collections import deque
from pathlib import Path

import numpy as np
import pypdn
from PIL import Image

HERE = Path(__file__).parent
SPRITES = HERE.parent.parent
TEMPLATE = SPRITES / "template" / "template base.pdn"

GLYPHS = {
    "C": ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
    "A": ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
    "P": ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
    "L": ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
    "M": ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
}

# (id del jugador, piel base, piel en sombra, piel iluminada)
TEAMS = [
    {
        "dir": "CA",
        "badge": "escudo_coscuarmy",
        "letters": "CA",
        "shirt": ((124, 77, 255), (74, 40, 168)),
        "players": [
            ("ca_coscu", (253, 201, 178), (229, 163, 140), (255, 222, 203)),
            ("ca_momo", (240, 178, 138), (213, 148, 110), (250, 199, 163)),
            ("ca_grafo", (229, 166, 124), (199, 135, 96), (243, 188, 148)),
            ("ca_frankkaster", (206, 142, 101), (176, 113, 77), (226, 167, 126)),
            ("ca_drigo", (247, 190, 152), (220, 158, 120), (255, 211, 180)),
        ],
    },
    {
        "dir": "PLM",
        "badge": "escudo_plm",
        "letters": "PLM",
        "shirt": ((31, 111, 235), (20, 70, 160)),
        "players": [
            ("plm_luquita", (247, 190, 152), (220, 158, 120), (255, 211, 180)),
            ("plm_rober", (229, 166, 124), (199, 135, 96), (243, 188, 148)),
            ("plm_joacocavana", (253, 201, 178), (229, 163, 140), (255, 222, 203)),
            ("plm_alfre", (206, 142, 101), (176, 113, 77), (226, 167, 126)),
            ("plm_beder", (240, 178, 138), (213, 148, 110), (250, 199, 163)),
        ],
    },
]


def load_template() -> np.ndarray:
    """Devuelve el template base con el fondo blanco en transparente."""
    doc = pypdn.read(str(TEMPLATE))
    flat = doc.flatten()
    image = (flat * 255).astype(np.uint8) if flat.max() <= 1.0 else flat.astype(np.uint8)
    image = image.copy()

    h, w = image.shape[:2]
    white = np.all(image[:, :, :3] >= 250, axis=2) & (image[:, :, 3] > 0)
    visited = np.zeros((h, w), dtype=bool)
    queue: deque[tuple[int, int]] = deque()

    for x in range(w):
        queue.extend(((0, x), (h - 1, x)))
    for y in range(h):
        queue.extend(((y, 0), (y, w - 1)))

    while queue:
        y, x = queue.popleft()
        if not (0 <= y < h and 0 <= x < w) or visited[y, x] or not white[y, x]:
            continue
        visited[y, x] = True
        image[y, x, 3] = 0
        queue.extend(((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)))

    return image


def build_player(folder: Path, sprite: str, skin: tuple[tuple[int, int, int], ...], shirt) -> None:
    image = load_template()
    shirt_mid, shirt_dark = shirt

    # El template dibujó las manos con el contorno pero sin rellenar: se
    # completan con la piel del jugador (la mano de abajo, en sombra).
    for y in range(37, 42):
        for x0, x1 in ((6, 9), (31, 34)):
            for x in range(x0, x1 + 1):
                if np.all(image[y, x, :3] >= 250) and image[y, x, 3] > 0:
                    image[y, x] = (*(skin[1] if y >= 41 else skin[0]), 255)

    # Recoloreo de piel (por tono) y camiseta.
    for y in range(image.shape[0]):
        for x in range(image.shape[1]):
            r, g, b, a = image[y, x]
            if a < 40:
                continue
            key = (int(r), int(g), int(b))
            if key == (255, 0, 0):
                image[y, x, :3] = shirt_mid
            elif key == (216, 0, 0):
                image[y, x, :3] = shirt_dark
            elif key == (255, 178, 127):
                image[y, x, :3] = skin[0]
            elif key == (216, 149, 108):
                image[y, x, :3] = skin[1]
            elif key == (229, 158, 114):
                image[y, x, :3] = skin[2]

    Image.fromarray(image, "RGBA").save(folder / f"{sprite}.png")


def build_badge(folder: Path, name: str, letters: str, shirt) -> None:
    """Escudo circular con las iniciales del equipo, del tamaño de los otros."""
    shirt_mid, shirt_dark = shirt
    size = 32
    image = np.zeros((size, size, 4), dtype=np.uint8)
    center = 15.5
    for y in range(size):
        for x in range(size):
            d = ((x - center) ** 2 + (y - center) ** 2) ** 0.5
            if d <= 12.1:
                image[y, x] = (*shirt_mid, 255)
            elif d <= 13.2:
                image[y, x] = (*shirt_dark, 255)
            elif d <= 14.4:
                image[y, x] = (0, 0, 0, 255)

    width = len(letters) * 6 - 1
    start = (size - width) // 2
    white = (255, 241, 232, 255)
    for index, letter in enumerate(letters):
        for row, line in enumerate(GLYPHS[letter]):
            for col, ch in enumerate(line):
                if ch == "1":
                    image[12 + row, start + index * 6 + col] = white

    Image.fromarray(image, "RGBA").save(folder / f"{name}.png")


if __name__ == "__main__":
    for team in TEAMS:
        folder = SPRITES / "equipos" / team["dir"]
        folder.mkdir(parents=True, exist_ok=True)
        for sprite, base, shade, light in team["players"]:
            build_player(folder, sprite, (base, shade, light), team["shirt"])
        build_badge(folder, team["badge"], team["letters"], team["shirt"])
    print("ok")
