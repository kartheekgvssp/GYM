// Draws the frames of one or more demos as a grid: a row for each demo, 14 frames from start to end.
const FRAMES = 14;
const S = 440;
const sheet = document.createElement('canvas');
sheet.width = S * FRAMES;
sheet.height = S * ids.length;
const g = sheet.getContext('2d');
g.fillStyle = '#fff';
g.fillRect(0, 0, sheet.width, sheet.height);
g.imageSmoothingQuality = 'high';
ids.forEach((id, row) => {
  const m = X.MOVES[id];
  for (let i = 0; i < FRAMES; i++) {
    const k = i / (FRAMES - 1);
    H.draw(X.move(H, T, id, k * k * (3 - 2 * k)), { yaw: m.yaw, pitch: m.pitch ?? 0.03, W: S * 1.5, H: S * 1.5, h: m.h, c: m.c || [0, 0.5, 0] });
    g.drawImage(cv, i * S, row * S, S, S);
  }
});
return sheet.toDataURL();
