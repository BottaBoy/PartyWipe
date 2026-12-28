// Les textes du jeu à traduire. Le français du code est la source ; packages/client/src/i18n/en.json va du français à l'anglais.
// npm run textes            ce qui manque, et ce qui ne sert plus
// npm run textes -- liste f  écrit dans f les textes sans traduction, numérotés (numéro|texte)
// npm run textes -- pose f   lit les mêmes numéros avec l'anglais, et complète en.json
import ts from 'typescript'; import fs from 'node:fs'; import path from 'node:path';
const RACINE = path.join(import.meta.dirname, '..'), EN = path.join(RACINE, 'packages/client/src/i18n/en.json');
/** Une phrase ou un mot pour des humains, pas un code, un sélecteur ou un dessin */
const humain = (s: string): boolean => {
  const t = s.replace(/\{\w*\}/g, '').trim(); if (!/[A-Za-zÀ-ÿœŒ]{2}/.test(t) || t.startsWith('+-') || /<\/?\w|^[.#/]|https?:|^[\w-]+(\.[\w-]+)+\.?$|^M-?\d|[{};]\s*$|--\w|^\w+:\S/.test(t)) return false;
  if (/^(SELECT|INSERT|UPDATE|DELETE|CREATE|ALTER|AND|PRAGMA|WITH) /.test(t) || /\b(var|calc|translate|rotate|scale|rgba?)\(/.test(t)) return false;
  return /[À-ÿœŒ’«»…]/.test(t) || /^[A-Z][a-z]/.test(t) || /^[A-Z]{3,}[ !]/.test(t) || (/[a-z]{2,}[ ,.!?]+[a-zA-Z]{2,}/.test(t) && !/^[a-z-]+( [a-z0-9-]+)*$/.test(t)) || /^(?!(solid|normal|bold|ease|none|round|inset|sans|a|b|g|p) )[a-z]+ (de|du|des|la|le|les|un|une|en|au|aux|par|pour|sur|à|et|ou|pas|plus|dans|sans|sous|avec|fois|gagné|sont|est|a|ont|que|se|ne)\b/.test(t) || / (de|du|des|la|le|les|un|une|en|au|aux|par|pour|sur|dans|sans|sous|avec|est|sont|vaincus?)( |$)/.test(t);
};
/** Trop courts pour être reconnus comme des phrases, ou composés par le code */
const AUSSI = ['{0} salon{1} ouvert{2}', '{0} spectateur{1}', 'joue seul', 'Entrer', 'Tous', 'CLAC. Merci.', 'JE NE VOIS RIEN !', 'IL EN MANQUE !', 'LA VOIE EST LIBRE !', 'ronflement', 'ronflements', 'couvercle', 'couvercles', '{0} héros à trouver', 'une carte à finir', '{0} cartes à finir', 'un cran à ouvrir', '{0} crans à ouvrir', 'ascension', 'ET LA PORTE ! ON NE CHAUFFE PAS DEHORS !', 'ET LE CHAUFFAGE ?', '{0} par seconde', 'au contact', 'de loin', 'dans ton salon', 'dans un autre salon, à {0}', 'aucune', 'moyenne', '+{0} % de vie', '+{0} % de dégâts', '+{0} % de chances d’un bel objet', '+{0} % d’or gagné', '+{0} % de soins', '+{0} % d’expérience', 'pris !', 'à la place du Maître', 'contre le Maître', 'KO !', 'battu !', '{0} victoire{1}', 'au tapis', '{0} : encore {1} s.', '{0} et {1}', '{0} or', 'le {0}', '{0} +{1} or.', '+{0} or', 'un', '{0} sur {1}', 'absent', '{0} jours', '{0} fois', 'arty', 'avec {0}', '). Licence', '. Volume ajusté.', 'incompetech.com', 'en attente', 'en carte', 'en partie', 'en ligne', '{0} en attente', '{0}. Le gobelin en donne {1} pièces d’or.', '{0}. {1} En échange : plus d’or, et un objet de plus si vous tenez 4 minutes.', '{0}. Le moine te doit {1} pièces d’or, à la taverne.', '{0} cadeaux !', '. Un e-mail est parti, touche le bouton qu’il contient. Regarde aussi dans les indésirables.', '{0} min', '{0} dans {1} s', '{0} inconnu', '{0} objets', 'de jeu', '{0} : {1} partie{2}, {3}.', 'record {0}', '{0} donne{1}', '{0} nouvelle{1} fiche{2}', '{0} minute{1}', '{0} cran{1} ouvert{2}', 'en partie{0}', '{0} compte{1}', '{0}. Cause du décès : {1}{2} À ton tour : {3}', '{0} gagne : {1}. {2}', '{0} monstre{1}', '{0}, niv. {1}', 'joueur{0}', 'partie{0} finie{1}', 'Le plus motivé : {0}', 'de survie', 'un chat dort', 'une plante verte pousse', 'premier', 'deuxième', 'troisième', 'dernier', 'tout', 'un chapitre', '{0} chapitres', 'dans tes bras', 'fantômes', 'amour', 'catastrophe', 'L’Auteur, chapitre {0} : {1}'];
export interface Texte { t: string; f: string }
const saute = (n: ts.Node): boolean => { const p = n.parent; if (!p) return true; return ts.isImportDeclaration(p) || ts.isExportDeclaration(p) || ts.isLiteralTypeNode(p) || ts.isExternalModuleReference(p) || (ts.isPropertyAssignment(p) && p.name === n) || ts.isElementAccessExpression(p) || ts.isCaseClause(p) || ts.isPropertySignature(p) || (ts.isCallExpression(p) && ts.isImportTypeNode(p as never)) || (ts.isCallExpression(p) && /^(import|require|querySelector|querySelectorAll|closest|matches|matchMedia|prepare|exec|get|all|run|h|\$)$/.test((ts.isPropertyAccessExpression(p.expression) ? p.expression.name.text : p.expression.getText())) && p.arguments[0] === n) || (ts.isBinaryExpression(p) && [ts.SyntaxKind.EqualsEqualsEqualsToken, ts.SyntaxKind.ExclamationEqualsEqualsToken, ts.SyntaxKind.InKeyword].includes(p.operatorToken.kind)); };
export function releve(): Texte[] {
  const vus = new Map<string, Texte>(), met = (t: string, f: string) => { t = t.replace(/\u00a0|\u00ad/g, (c) => c === '\u00ad' ? '' : ' ').replace(/\{h\}/g, '{0}').trim(); if (humain(t) && !vus.has(t)) vus.set(t, { t, f }); };
  const SVG = />([^<>{}`$]*[A-Za-zÀ-ÿ]{2}[^<>{}`$]*)<\/text>/g, dossiers = ['packages/engine/src', 'packages/client/src/ui', 'packages/client/src/game', 'packages/client/src/render', 'packages/client/src/art', 'packages/server/src'];
  for (const d of dossiers) for (const n of fs.readdirSync(path.join(RACINE, d)).sort()) {
    if (!n.endsWith('.ts') || n.endsWith('.d.ts')) continue; const f = `${d.split('/')[1]}/${n}`, src = fs.readFileSync(path.join(RACINE, d, n), 'utf8'), sf = ts.createSourceFile(n, src, ts.ScriptTarget.Latest, true);
    for (const m of src.matchAll(SVG)) met(m[1], f);
    const va = (x: ts.Node): void => {
      if ((ts.isStringLiteral(x) || ts.isNoSubstitutionTemplateLiteral(x)) && !saute(x)) met(x.text, f);
      else if (ts.isTemplateExpression(x) && !ts.isTaggedTemplateExpression(x.parent)) { let i = 0; met(x.head.text + x.templateSpans.map((s) => `{${i++}}${s.literal.text}`).join(''), f); }
      ts.forEachChild(x, va);
    }; va(sf);
  }
  for (const t of AUSSI) if (!vus.has(t)) vus.set(t, { t, f: 'aussi' }); return [...vus.values()];
}
if (import.meta.main ?? process.argv[1]?.endsWith('textes.mts')) {
  const [quoi, f] = process.argv.slice(2), en = fs.existsSync(EN) ? JSON.parse(fs.readFileSync(EN, 'utf8')) as Record<string, string> : {}, l = releve(), manque = l.filter((x) => en[x.t] === undefined);
  if (quoi === 'liste') { let der = ''; fs.writeFileSync(f, l.map((x, i) => ({ x, i })).filter(({ x }) => en[x.t] === undefined).map(({ x, i }) => `${x.f !== der ? `# ${der = x.f}\n` : ''}${i}|${x.t.replace(/\n/g, '\\n')}`).join('\n')); console.log(`${manque.length} textes dans ${f}`); }
  else if (quoi === 'pose') { let n = 0; for (const li of fs.readFileSync(f, 'utf8').split('\n')) { const m = /^(\d+)\|(.*)$/.exec(li); if (m && l[Number(m[1])]) { en[l[Number(m[1])].t] = m[2].replace(/\\n/g, '\n'); n++; } } fs.mkdirSync(path.dirname(EN), { recursive: true }); fs.writeFileSync(EN, `{\n${Object.entries(en).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n')}\n}\n`); console.log(`${n} traductions posées`); }
  else { const uns = new Set(l.map((x) => x.t)), morts = Object.keys(en).filter((k) => !uns.has(k)); console.log(`${l.length} textes, ${manque.length} sans anglais, ${morts.length} traductions qui ne correspondent plus à un texte du code`); for (const x of manque.slice(0, 60)) console.log(`  ${x.f}  ${x.t.slice(0, 140)}`); process.exitCode = 0; }
}
