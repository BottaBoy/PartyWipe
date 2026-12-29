import { EventEmitter } from 'node:events';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { APPEL, MUETTE, battement } from '../src/battement';
import { rythme } from '../src/rooms';
class Prise extends EventEmitter { readyState = 1; appels = 0; coupee = false; repond = true; ping() { this.appels++; if (this.repond) this.emit('pong'); } terminate() { this.coupee = true; this.readyState = 3; this.emit('close'); } }
const pose = (p: Prise) => battement(p as unknown as Parameters<typeof battement>[0]);
beforeEach(() => { vi.useFakeTimers(); }); afterEach(() => { vi.useRealTimers(); });
describe('le pouls d’une connexion', () => {
  it('celui qui répond reste, même sans rien dire pendant une heure', () => { const p = new Prise(); pose(p); vi.advanceTimersByTime(3_600_000); expect(p.coupee).toBe(false); expect(p.appels).toBeGreaterThan(800); });
  it('celui qui ne répond plus est coupé, une seule fois, et on arrête de l’appeler', () => { const p = new Prise(); pose(p); vi.advanceTimersByTime(20_000); p.repond = false; vi.advanceTimersByTime(MUETTE - APPEL); expect(p.coupee).toBe(false); vi.advanceTimersByTime(APPEL * 3); expect(p.coupee).toBe(true); const n = p.appels; vi.advanceTimersByTime(60_000); expect(p.appels).toBe(n); });
  it('un message vaut une réponse', () => { const p = new Prise(); p.repond = false; pose(p); for (let i = 0; i < 30; i++) { vi.advanceTimersByTime(3000); p.emit('message', 'x'); } expect(p.coupee).toBe(false); });
  it('si c’est le serveur qui a dormi, personne n’est coupé', () => { const p = new Prise(); pose(p); vi.advanceTimersByTime(APPEL); vi.setSystemTime(Date.now() + 90_000); vi.advanceTimersByTime(APPEL); expect(p.coupee).toBe(false); vi.advanceTimersByTime(60_000); expect(p.coupee).toBe(false); });
});
describe('le serveur s’essouffle', () => { it('quinze images par seconde tant que tout va bien, puis moins, jamais zéro', () => { expect([0, 5, 16, 17, 24, 25, 200].map(rythme)).toEqual([2, 2, 2, 3, 3, 4, 4]); }); });
