import { html } from './html';

/** Barre en haut d'un menu posé sur la carte : on la touche ou on la glisse pour le baisser, puis le remonter. */
export const poignee = html`<button type="button" class="poignee" data-a="abaisser" aria-label="Baisser ou remonter le menu"></button>`;
/** Le menu qui bouge. Pour les trajets, c'est l'enveloppe : son contenu est refait à chaque calcul. */
const menuDe = (e: Element) => (e.closest('#feuille') ?? e.closest('.route-panneau')?.parentElement ?? null) as HTMLElement | null;
export function abaisser(e: Element, bas?: boolean) {
  const m = menuDe(e); if (!m?.querySelector('.poignee')) return;
  m.classList.toggle('basse', bas); m.scrollTop = 0; m.dispatchEvent(new Event('menu-bouge', { bubbles: true }));
  // Un clavier ouvert cacherait encore la carte.
  if (m.classList.contains('basse') && m.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
}

export function brancherGlisser() {
  let m: HTMLElement | null = null, boite: HTMLElement | null = null, y0 = 0, x0 = 0, prise = false, dy = 0, glisse = 0;
  const fin = () => { if (boite) { boite.style.transform = ''; boite.style.transition = ''; } m = boite = null; prise = false; dy = 0; };
  document.addEventListener('touchstart', (ev) => {
    const e = ev.target as Element; fin();
    if (ev.touches.length !== 1 || e.closest('input:not([type=radio], [type=checkbox]), select, textarea')) return;
    m = menuDe(e); if (!m?.querySelector('.poignee')) { m = null; return; }
    boite = m.id === 'feuille' ? m : m.querySelector('.route-panneau'); y0 = ev.touches[0].clientY; x0 = ev.touches[0].clientX;
    prise = !!e.closest('.poignee');
  }, { passive: true });
  document.addEventListener('touchmove', (ev) => {
    if (!m || !boite) return;
    const y = ev.touches[0].clientY - y0, x = ev.touches[0].clientX - x0;
    if (!prise) {
      if (Math.abs(y) < 8 && Math.abs(x) < 8) return;
      // Un menu plus long que l'écran défile d'abord; arrivé en haut, tirer vers le bas l'abaisse.
      if (Math.abs(x) > Math.abs(y) || !(m.classList.contains('basse') || (y > 0 && boite.scrollTop <= 0))) { m = boite = null; return; }
      prise = true;
    }
    if (ev.cancelable) ev.preventDefault();
    dy = y; boite.style.transition = 'none'; boite.style.transform = `translateY(${m.classList.contains('basse') ? Math.min(0, Math.max(dy, -40)) : Math.max(0, dy)}px)`;
  }, { passive: false });
  document.addEventListener('touchend', () => {
    if (m && prise && Math.abs(dy) > 8) { glisse = Date.now(); const basse = m.classList.contains('basse'); if (basse ? dy < -25 : dy > 50) abaisser(m.querySelector('.poignee')!, !basse); }
    fin();
  });
  document.addEventListener('touchcancel', fin);
  // Le doigt qui vient de glisser ne doit pas aussi appuyer sur ce qui est dessous.
  document.addEventListener('click', (ev) => {
    const e = ev.target as Element; if (Date.now() - glisse < 350 && menuDe(e)) { ev.preventDefault(); ev.stopPropagation(); return; }
    if (e.closest('#feuille.basse, #route.basse') && !e.closest('a, button, input, label, summary')) abaisser(e, false);
  }, true);
}
