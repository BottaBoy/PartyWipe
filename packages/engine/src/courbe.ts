// La difficulté au fil des minutes. Les débuts sont doux, puis la pente se redresse : sans amélioration ni objet, une équipe finit par céder.
/** Vie des monstres, en multiple de leur vie de départ */
export const viesA = (min: number): number => 1 + .09 * min + .025 * min * min;
/** Dégâts des monstres et des pièges */
export const coupsA = (min: number): number => 1 + .045 * min + .0105 * min * min;
/** Monstres visés autour d'une équipe de `team` héros */
export const fouleA = (min: number, team: number): number => Math.min(58, (10.5 + min * 1.65 + Math.max(0, min - 3) * .9) * (.79 + .055 * team));
/** Les monstres du début se font rares quand les costauds arrivent */
export const poidsA = (min: number, depuis: number): number => depuis >= 95 ? 1 : Math.max(.35, 1 - Math.max(0, min - 5) * .09);
