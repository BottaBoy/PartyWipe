// Les textes du jeu à traduire. Le français du code est la source ; packages/client/src/i18n/en.json va du français à l'anglais.
// npm run textes            ce qui manque, et ce qui ne sert plus
// npm run textes -- liste f  écrit dans f les textes sans traduction, numérotés (numéro|texte)
// npm run textes -- pose f   lit les mêmes numéros avec l'anglais, et complète en.json
import ts from 'typescript'; import fs from 'node:fs'; import path from 'node:path';
const RACINE = path.join(import.meta.dirname, '..'), EN = path.join(RACINE, 'packages/client/src/i18n/en.json');
/** Une phrase ou un mot pour des humains, pas un code, un sélecteur ou un dessin */
const humain = (s: string): boolean => {
  const t = s.replace(/\{\w*\}/g, '').trim(); if (!/[A-Za-zÀ-ÿœŒ]{2}/.test(t) || /<\/?\w|^[.#/]|https?:|^[\w-]+\.[\w-]+$|^M-?\d|[{};]\s*$|--\w|^\w+:\S/.test(t)) return false;
  if (/^(SELECT|INSERT|UPDATE|DELETE|CREATE|ALTER|AND|PRAGMA|WITH) /.test(t) || /\b(var|calc|translate|rotate|scale|rgba?)\(/.test(t)) return false;
  return /[À-ÿœŒ’«»…]/.test(t) || /^[A-Z][a-z]/.test(t) || /^[A-Z]{3,}[ !]/.test(t) || (/[a-z]{2,}[ ,.!?]+[a-zA-Z]{2,}/.test(t) && !/^[a-z-]+( [a-z0-9-]+)*$/.test(t)) || /^(?!(solid|normal|bold|ease|none|round|inset|sans|a|b|g|p) )[a-z]+ (de|du|des|la|le|les|un|une|en|au|aux|par|pour|sur|à|et|ou|pas|plus|dans|sans|sous|avec|fois|gagné|sont|est|a|ont|que|se|ne)\b/.test(t) || / (de|du|des|la|le|les|un|une|en|au|aux|par|pour|sur|dans|sans|sous|avec|est|sont|vaincus?)( |$)/.test(t);
};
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
  return [...vus.values()];
}
if (import.meta.main ?? process.argv[1]?.endsWith('textes.mts')) {
  const [quoi, f] = process.argv.slice(2), en = fs.existsSync(EN) ? JSON.parse(fs.readFileSync(EN, 'utf8')) as Record<string, string> : {}, l = releve(), manque = l.filter((x) => en[x.t] === undefined);
  if (quoi === 'liste') { let der = ''; fs.writeFileSync(f, l.map((x, i) => ({ x, i })).filter(({ x }) => en[x.t] === undefined).map(({ x, i }) => `${x.f !== der ? `# ${der = x.f}\n` : ''}${i}|${x.t.replace(/\n/g, '\\n')}`).join('\n')); console.log(`${manque.length} textes dans ${f}`); }
  else if (quoi === 'pose') { let n = 0; for (const li of fs.readFileSync(f, 'utf8').split('\n')) { const m = /^(\d+)\|(.*)$/.exec(li); if (m && l[Number(m[1])]) { en[l[Number(m[1])].t] = m[2].replace(/\\n/g, '\n'); n++; } } fs.mkdirSync(path.dirname(EN), { recursive: true }); fs.writeFileSync(EN, `${JSON.stringify(en, null, 0).replace(/","/g, '",\n"')}\n`); console.log(`${n} traductions posées`); }
  else { const uns = new Set(l.map((x) => x.t)), morts = Object.keys(en).filter((k) => !uns.has(k)); console.log(`${l.length} textes, ${manque.length} sans anglais, ${morts.length} traductions qui ne correspondent plus à un texte du code`); for (const x of manque.slice(0, 60)) console.log(`  ${x.f}  ${x.t.slice(0, 140)}`); process.exitCode = 0; }
}
