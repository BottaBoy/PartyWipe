// Le pouls d'une connexion : sans lui, un téléphone qui perd le réseau sans prévenir reste « là » pendant des minutes, et son équipe attend au milieu des monstres.
import type { WebSocket } from 'ws';
/** On appelle toutes les tant, et on coupe après un silence de tant */
export const APPEL = 4000, MUETTE = 12_000;
/** Le navigateur répond tout seul à ces appels, même quand la page est en arrière-plan. Sans réponse, la connexion est coupée, et le salon l'apprend comme d'habitude. */
export function battement(ws: Pick<WebSocket, 'on' | 'ping' | 'terminate' | 'readyState'>): void {
  let vu = Date.now(), avant = vu; const la = () => { vu = Date.now(); };
  const t = setInterval(() => { const n = Date.now(); if (n - avant > APPEL * 2) vu = n; /* c'est le serveur qui dormait */ avant = n; if (n - vu > MUETTE) ws.terminate(); else if (ws.readyState === 1) ws.ping(); }, APPEL); t.unref();
  ws.on('pong', la); ws.on('message', la); ws.on('close', () => clearInterval(t));
}
