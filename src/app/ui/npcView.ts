import { NPCS, NPC_BY_ID, type NpcId, type NpcMood } from '../../game/data/npcs';
import { spriteDataUrl, type SpriteVariant } from '../../game/art/sprites';
import { h, img } from './dom';

const MOOD_ID: Record<NpcMood, string> = { calm: 'tenang', happy: 'senang', scared: 'kaget', sad: 'sedih' };
const variantFor = (m: NpcMood): SpriteVariant => (m === 'calm' ? 'normal' : m);

/** Potret NPC (ilustrasi dekoratif) dengan ekspresi tertentu. */
export function npcPortrait(id: NpcId, mood: NpcMood): HTMLImageElement {
  const d = NPC_BY_ID.get(id)!;
  const el = img(spriteDataUrl('npc', id, variantFor(mood)), `${d.name} (${MOOD_ID[mood]})`);
  el.dataset.npc = id; el.dataset.mood = mood;
  return el;
}

/** Pemeran layar menang/kalah: tiga karakter dengan ekspresi sesuai hasil. */
export function resultCast(win: boolean): HTMLElement {
  const moods: Record<NpcId, NpcMood> = win ? { wakwe: 'happy', nia: 'happy', belang: 'happy' } : { wakwe: 'sad', nia: 'scared', belang: 'scared' };
  return h('div', { class: 'result__cast' }, ...NPCS.map((n) => h('div', { class: 'result__npc' }, npcPortrait(n.id, moods[n.id]), h('small', {}, n.name))));
}

export function castList(): HTMLElement {
  return h('div', { class: 'cast-list' }, ...NPCS.map((n) => h('div', { class: 'cast-list__row' }, npcPortrait(n.id, 'calm'), h('div', {}, h('b', {}, `${n.name} · ${n.role}`), h('p', {}, n.trait)))));
}
