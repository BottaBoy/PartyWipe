// Deux doigts à la fois. Un navigateur n'envoie de « clic » que pour un doigt seul : tant que le pouce tient le joystick, les boutons restent muets. Ici, chaque doigt de plus a droit au sien.
/** Au-delà, le doigt a glissé : ce n'était pas un appui */
const GLISSE = 18;
/** `seuls` : les boutons qui répondent déjà dès que le doigt se pose */
export function doigts(root: HTMLElement, seuls: string): void {
  const la = new Map<number, { b: HTMLElement; x: number; y: number }>(); let fait: { b: HTMLElement; at: number } | null = null; const bouton = (e: Element | null) => e?.closest<HTMLElement>('button,summary,a[href]') ?? null;
  root.addEventListener('pointerdown', (v) => { if (v.pointerType === 'mouse' || v.isPrimary) return; const b = bouton(v.target as Element); if (b && !b.matches(seuls) && !(b as HTMLButtonElement).disabled) la.set(v.pointerId, { b, x: v.clientX, y: v.clientY }); }, true);
  root.addEventListener('pointerup', (v) => { const q = la.get(v.pointerId); la.delete(v.pointerId); if (!q || Math.hypot(v.clientX - q.x, v.clientY - q.y) > GLISSE || !q.b.isConnected || bouton(document.elementFromPoint(v.clientX, v.clientY)) !== q.b) return; fait = { b: q.b, at: performance.now() }; q.b.click(); }, true);
  root.addEventListener('pointercancel', (v) => { la.delete(v.pointerId); }, true);
  // si un navigateur envoie quand même le sien, il ne compte pas deux fois
  root.addEventListener('click', (v) => { if (v.isTrusted && fait && performance.now() - fait.at < 600 && fait.b.contains(v.target as Node)) { v.preventDefault(); v.stopImmediatePropagation(); fait = null; } }, true);
}
