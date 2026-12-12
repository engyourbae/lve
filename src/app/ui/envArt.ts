import { sceneDataUrl, type SceneKind } from '../../game/art/scenes';

/**
 * Pasang gambar pemandangan lingkungan sebagai latar elemen. Gradasi CSS lama tetap jadi cadangan
 * (bila canvas tidak tersedia), sehingga kartu tidak pernah kosong.
 */
export function paintEnvArt(el: HTMLElement, envId: string, kind: SceneKind = 'thumb'): void {
  const url = sceneDataUrl(envId, kind);
  if (!url) return;
  el.style.backgroundImage = `url("${url}")`;
  el.style.backgroundSize = 'cover';
  el.style.backgroundPosition = 'center bottom';
  el.classList.add('has-scene');
}
