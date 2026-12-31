// Une liaison directe entre deux joueurs : les images ne passent plus par le serveur. Elle ne s'ouvre pas toujours (certains réseaux la refusent), et le serveur fait alors le facteur.
const GLACE: RTCIceServer[] = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }];
/** Sans réponse au bout de ce temps, on n'insiste pas */
const PATIENCE = 12_000;
interface Signal { o?: string; r?: string; c?: RTCIceCandidateInit }
export interface Oreille { signale(d: unknown): void; recu(d: string | Uint8Array): void; ouvert(): void; perdu(): void }
export class Pair {
  private pc: RTCPeerConnection; private dc: RTCDataChannel | null = null; private file: RTCIceCandidateInit[] = []; private pret = false; private fini = false; private minuterie = 0;
  constructor(private o: Oreille) {
    const pc = this.pc = new RTCPeerConnection({ iceServers: GLACE }); pc.onicecandidate = (e) => { if (e.candidate) o.signale({ c: e.candidate.toJSON() }); };
    pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed' || pc.connectionState === 'closed') this.perd(); }; pc.ondatachannel = (e) => this.branche(e.channel); this.minuterie = window.setTimeout(() => { if (!this.ouvert) this.perd(); }, PATIENCE);
  }
  get ouvert(): boolean { return this.dc?.readyState === 'open'; }
  /** Octets qui attendent de partir */
  get attente(): number { return this.dc?.bufferedAmount ?? 0; }
  private branche(dc: RTCDataChannel): void { this.dc = dc; dc.binaryType = 'arraybuffer'; dc.onopen = () => { clearTimeout(this.minuterie); if (!this.fini) this.o.ouvert(); }; dc.onclose = () => this.perd(); dc.onmessage = (e) => { if (!this.fini) this.o.recu(typeof e.data === 'string' ? e.data : new Uint8Array(e.data as ArrayBuffer)); }; }
  async appelle(): Promise<void> { try { this.branche(this.pc.createDataChannel('jeu')); await this.pc.setLocalDescription(await this.pc.createOffer()); this.o.signale({ o: this.pc.localDescription!.sdp }); } catch { this.perd(); } }
  async signal(d: unknown): Promise<void> {
    const s = (d ?? {}) as Signal; try {
      if (typeof s.o === 'string') { await this.pc.setRemoteDescription({ type: 'offer', sdp: s.o }); await this.pc.setLocalDescription(await this.pc.createAnswer()); this.o.signale({ r: this.pc.localDescription!.sdp }); await this.vide(); }
      else if (typeof s.r === 'string') { await this.pc.setRemoteDescription({ type: 'answer', sdp: s.r }); await this.vide(); } else if (s.c) { if (this.pret) await this.pc.addIceCandidate(s.c); else if (this.file.length < 40) this.file.push(s.c); }
    } catch { if (!s.c) this.perd(); }
  }
  private async vide(): Promise<void> { this.pret = true; for (const c of this.file.splice(0)) await this.pc.addIceCandidate(c).catch(() => null); }
  envoie(d: string | Uint8Array): void { if (this.ouvert) this.dc!.send(d as string); }
  private perd(): void { if (this.fini) return; this.ferme(); this.o.perdu(); }
  ferme(): void { if (this.fini) return; this.fini = true; clearTimeout(this.minuterie); try { this.dc?.close(); this.pc.close(); } catch { /* déjà fermée */ } }
}
