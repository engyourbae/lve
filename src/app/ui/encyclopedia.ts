import { h } from './dom';
import { openDialog, type DialogHandle } from './dialog';
import { PLANTS } from '../../game/data/plants';
import { PLANT_COUNTER, plantStats } from '../../game/data/plantInfo';
import { ENVIRONMENTS } from '../../game/data/stages';
import { castList } from './npcView';

export function openEncyclopedia(onClose: () => void): DialogHandle {
  const body = h('div', { style: 'display:grid;gap:12px;max-height:60vh;overflow:auto' },
    ...PLANTS.map((p) => h('div', {},
      h('b', {}, p.name), h('p', {}, `${p.role}. ${p.provisionalCost} Sun, cooldown ${p.provisionalCooldown} dtk.`),
      h('p', {}, plantStats(p.id)), h('p', {}, `Kelemahan: ${PLANT_COUNTER[p.id]}`))),
    h('h3', {}, 'Efek lingkungan'),
    ...ENVIRONMENTS.map((e) => h('div', {}, h('b', {}, e.name), h('ul', { class: 'dialog-list' }, ...e.effects.map((t) => h('li', {}, t))))),
    h('h3', {}, 'Penghuni Rumah Wak We (dekorasi, tidak memengaruhi permainan)'),
    castList());
  return openDialog({ title: 'Ensiklopedia', body, onClose, actions: [{ label: 'Tutup', kind: 'primary', autofocus: true }] });
}
