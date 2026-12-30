// Les trois camps qu'on se dispute dans la « Bataille de château » : un signe chacun, le même sur le sol, sur la petite carte et dans les annonces.
import type { LieuK } from '@pw/engine';
import { L, P, circ, g } from './figures.js';
const I = '#2B1840', OR = '#F0B52E';
export const CADRE_LIEU: [number, number, number, number] = [-26, -26, 52, 52];
export const signeLieu: Record<LieuK, () => string> = {
  // un casque de chantier devant une pioche
  interim: () => L('M-16,19L13,-15', I, 9) + L('M-16,19L13,-15', '#A06A38', 4.6) + P('M-4,-20C8,-23 22,-10 20,4C15,-6 5,-14 -4,-20Z', '#C9D0D4', { w: 3 }) + P('M-17,9C-17,-14 14,-14 14,9Z', OR, { w: 3.4 }) + P('M-21,8H19V14H-21Z', '#D98F1E', { w: 3 }) + L('M-2,-7V7M-9,-4V7M5,-4V7', '#D98F1E', 2.6),
  // une trompette, et la note qui en sort
  fanfare: () => P('M-20,-4H-3L9,-15V13L-3,4H-20Z', OR, { w: 3.4 }) + P(circ(-19, 0, 4.4), '#D98F1E', { w: 2.8 }) + L('M-13,-5V-11M-7,-5V-11', I, 4) + L('M-15,8C-15,14 -5,14 -5,8', I, 5.4) + L('M-15,8C-15,14 -5,14 -5,8', OR, 2.4) + g('translate(17 -10)', P(circ(0, 7, 3.8), I, { w: 1 }) + L('M3,7V-8L8,-5', I, 2.8)),
  // un contrat, une ligne pour signer, un gros cachet rouge
  contrat: () => P('M-14,-20H12V13C12,20 4,20 3,14H-19C-19,19 -14,19 -14,14Z', '#FFF6E3', { w: 3.4 }) + L('M-9,-13H6M-9,-7H7M-9,-1H3', '#9A8F7A', 2.6) + L('M-9,8Q-5,3 -2,7T5,6', '#2F6FD6', 2.6) + P(circ(12, 13, 7.5), '#C5341F', { w: 3 }) + P(circ(12, 13, 3), '#E8705C', { w: 1.4 }),
};
