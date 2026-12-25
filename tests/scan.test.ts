import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { findVariations, lookAtPhoto } from '../worker/scan';

const answer = (v: unknown) => Response.json({ candidates: [{ content: { parts: [{ text: 'thinking', thought: true }, { text: JSON.stringify(v) }] } }] });

beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'log').mockImplementation(() => {});
});
afterEach(() => vi.unstubAllGlobals());

it('moves to the next model when one is out of quota or answers badly', async () => {
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(new Response('quota', { status: 429 }))
    .mockResolvedValueOnce(answer({ name: 'x' }))
    .mockResolvedValueOnce(answer({ isGymEquipment: true, name: 'Leg press', listed: 'Leg press' }));
  vi.stubGlobal('fetch', fetch);
  expect(await lookAtPhoto('k', ['a', 'b', 'c'], 'image/jpeg', 'AAAA')).toEqual({ found: true, name: 'Leg press', listed: 'Leg press' });
  expect(fetch).toHaveBeenCalledTimes(3);
});

it('returns nothing, never a made-up result, when every model fails', async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('down')));
  expect(await lookAtPhoto('k', ['a', 'b'], 'image/jpeg', 'AAAA')).toBeNull();
  expect(await findVariations('k', ['a', 'b'], 'Sled', [])).toBeNull();
});
