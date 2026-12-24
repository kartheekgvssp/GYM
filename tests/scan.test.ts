import { afterEach, expect, it, vi } from 'vitest';
import { scanPhoto } from '../worker/scan';

const answer = (v: unknown) => Response.json({ candidates: [{ content: { parts: [{ text: 'thinking', thought: true }, { text: JSON.stringify(v) }] } }] });
const press = { isGymEquipment: true, name: 'Leg press', about: '', variations: [{ name: 'Leg press', level: 'Beginner', muscle: 'quads', secondary: [], metric: 'reps', suggestion: '', steps: [] }] };

afterEach(() => vi.unstubAllGlobals());

it('moves to the next model when one is out of quota or answers badly', async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  const fetch = vi.fn().mockResolvedValueOnce(new Response('quota', { status: 429 })).mockResolvedValueOnce(answer({ name: 'x' })).mockResolvedValueOnce(answer(press));
  vi.stubGlobal('fetch', fetch);
  expect(await scanPhoto('k', ['a', 'b', 'c'], 'image/jpeg', 'AAAA')).toMatchObject({ found: true, equipment: { name: 'Leg press' } });
  expect(fetch).toHaveBeenCalledTimes(3);
});

it('returns nothing, never a made-up result, when every model fails', async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('down')));
  expect(await scanPhoto('k', ['a', 'b'], 'image/jpeg', 'AAAA')).toBeNull();
});
