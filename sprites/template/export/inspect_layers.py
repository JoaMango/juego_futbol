"""Compone las capas visibles de cada .pdn y muestra mapas de píxeles."""
import pathlib

import numpy as np
from PIL import Image

base = pathlib.Path(__file__).parent


def load(name: str) -> Image.Image:
    return Image.open(base / name).convert('RGBA')


def compose(prefix: str, indices) -> Image.Image:
    files = sorted(base.glob(f'{prefix}__*'))
    out = Image.new('RGBA', (40, 48), (0, 0, 0, 0))
    for index in indices:
        match = [f for f in files if f.name.startswith(f'{prefix}__{index:02d}__')]
        if match:
            out.alpha_composite(load(match[0].name))
    return out


def upscale(image: Image.Image, scale: int = 8) -> Image.Image:
    return image.resize((image.width * scale, image.height * scale), Image.NEAREST)


# template.pdn: capas 0..4 en orden
template = compose('template', range(5))
upscale(template).save(base / 'template_visible_8x.png')

# template davo: sólo la capa 10 está visible, pero probemos varias combinaciones
davo_final = compose('template_davo', [10])
upscale(davo_final).save(base / 'template_davo_final_8x.png')

# mapa de símbolos por capa, colores agrupados
for prefix, count in [('template', 5), ('template_davo', 11)]:
    for index in range(count):
        match = [f for f in sorted(base.glob(f'{prefix}__*')) if f.name.startswith(f'{prefix}__{index:02d}__')]
        if not match:
            continue
        image = load(match[0].name)
        array = np.asarray(image)
        colors = [tuple(int(v) for v in c) for c in np.unique(array[..., :3].reshape(-1, 3), axis=0) if array[..., 3].max() > 0]
        # sólo colores realmente usados
        used = {}
        for y in range(array.shape[0]):
            for x in range(array.shape[1]):
                if array[y, x, 3] == 0:
                    continue
                key = tuple(int(v) for v in array[y, x, :3])
                used[key] = used.get(key, 0) + 1
        colors = sorted(used, key=lambda c: -used[c])
        palette = 'abcdefghijklmnopqrstuvwxyz'
        mapping = {c: palette[i] for i, c in enumerate(colors)}
        print(f'--- {prefix} capa {index:02d} ({match[0].name.split("__")[2][:-4]}) ---')
        for c in colors:
            print(f'  {mapping[c]} = #{c[0]:02x}{c[1]:02x}{c[2]:02x}  ({used[c]} px)')
        for y in range(array.shape[0]):
            line = ''
            for x in range(array.shape[1]):
                if array[y, x, 3] == 0:
                    line += '.'
                else:
                    line += mapping[tuple(int(v) for v in array[y, x, :3])]
            print(f'{y:02d} {line}')
        print()
