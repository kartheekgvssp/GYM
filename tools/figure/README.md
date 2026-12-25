# Figure tools

These scripts draw the moving demos and prepared the body on Home. The app doesn't need them to run. They need Node with Playwright, and Python with NumPy, SciPy and Pillow.

The body comes from [MakeHuman](https://github.com/makehumancommunity/makehuman), whose model is released as CC0. The muscles, poses and movements are our own.

## Add a demo

1. Run `sh fetch.sh` once. It downloads the body and prepares it in `.cache`.
2. Describe the movement in `moves.js`: which muscles light up, the camera, and the pose from `t = 0` (start) to `t = 1` (end).
3. Draw it: `node draw.cjs demos.js .cache/frames.png <id>`, then `python3 webp.py .cache/frames.png <id>`. This writes two files to `public/demos`. Look at both.
4. Add a line with the exercise's name and the id to `src/data/demos.ts`.

An exercise without a demo shows a still body with its main muscle lit.

## The body on Home

`public/body` holds gzipped binary files, read by `src/figure/figure.ts`:

- `mesh.bin`: the corners of each four-sided face.
- `male.bin` and `female.bin`: which muscle each point belongs to, how far it bulges, and clothes and hair.
- `male-bulky.bin` and the other five: the body in 6 stages, from thin to fully built. `bake.js` works these out.
