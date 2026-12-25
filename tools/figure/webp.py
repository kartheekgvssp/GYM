"""Turns the frames from demos.js into a loop and a still: python3 webp.py frames.png curl squat"""
import sys
from pathlib import Path

from PIL import Image

OUT = Path(__file__).resolve().parents[2] / 'public/demos'
SIZE, FRAMES = 440, 14

sheet = Image.open(sys.argv[1]).convert('RGB')
for row, name in enumerate(sys.argv[2:]):
    frames = [sheet.crop((i * SIZE, row * SIZE, (i + 1) * SIZE, (row + 1) * SIZE)) for i in range(FRAMES)]
    order = [*range(FRAMES), *range(FRAMES - 2, 0, -1)]
    times = [70] * len(order)
    times[0], times[FRAMES - 1] = 260, 320  # a short rest at each end
    frames[0].save(OUT / f'{name}.webp', save_all=True, append_images=[frames[i] for i in order[1:]], duration=times, loop=0, quality=62, method=4)
    frames[-1].save(OUT / f'{name}-still.webp', quality=72, method=6)
