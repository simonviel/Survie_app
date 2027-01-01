// Simule le firmware companion au niveau des trames, d'après le protocole de meshcore.js.
import Connection from '@liamcottle/meshcore.js/src/connection/connection.js';
import BufferWriter from '@liamcottle/meshcore.js/src/buffer_writer.js';

const cle = (n: number) => new Uint8Array(32).fill(n);
const w = (f: (b: any) => void): Uint8Array => { const b = new BufferWriter(); f(b); return Uint8Array.from(b.toBytes()); };

export class FauxCompanion {
  enAttente: Uint8Array[] = [];
  repond = true;
  /** Relais qui répondent : [clé, ce qu'ils entendent, ce qu'on entend], en dB. « null » : vieux logiciel. */
  relais: [number, number, number][] | null = [];
  textes: string[] = [];
  enVol = 0; maxEnVol = 0;
  private actuel: any = null;

  lien() {
    const c = this;
    class L extends Connection {
      async ouvrir() { c.actuel = this; }
      async close() { if (c.actuel === this) c.actuel = null; }
      async sendToRadioFrame(t: Uint8Array) {
        c.maxEnVol = Math.max(c.maxEnVol, ++c.enVol);
        setTimeout(() => { const r = c.traiter(t); c.enVol--; r.forEach((x) => (this as any).onFrameReceived(x)); }, 1);
      }
    }
    return new L();
  }
  pousser(t: number[]) { this.actuel?.onFrameReceived(Uint8Array.from(t)); }
  couper() { const l = this.actuel; this.actuel = null; l.onDisconnected(); }

  msgCanal(t: string) { return w((b) => { b.writeByte(8); b.writeByte(0); b.writeByte(1); b.writeByte(0); b.writeUInt32LE(1000); b.writeString(t); }); }
  msgContact(t: string) { return w((b) => { b.writeByte(7); b.writeBytes(cle(2).slice(0, 6)); b.writeByte(1); b.writeByte(0); b.writeUInt32LE(1001); b.writeString(t); }); }
  private contact(n: number, type: number, nom: string, lat: number, lon: number) {
    return w((b) => { b.writeByte(3); b.writeBytes(cle(n)); b.writeByte(type); b.writeByte(0); b.writeByte(0xff); b.writeBytes(new Uint8Array(64)); b.writeCString(nom, 32); b.writeUInt32LE(2000 + n); b.writeInt32LE(lat); b.writeInt32LE(lon); b.writeUInt32LE(1); });
  }
  private traiter(t: Uint8Array): Uint8Array[] {
    switch (t[0]) {
      case 22: return [w((b) => { b.writeByte(13); b.writeByte(8); b.writeBytes(new Uint8Array(6)); b.writeCString('1 Dec 2026', 12); b.writeString('Test'); })];
      case 1: return [w((b) => { b.writeByte(5); b.writeByte(1); b.writeByte(20); b.writeByte(22); b.writeBytes(cle(1)); b.writeInt32LE(0); b.writeInt32LE(0); b.writeBytes(new Uint8Array(3)); b.writeByte(0); b.writeUInt32LE(910525); b.writeUInt32LE(62500); b.writeByte(7); b.writeByte(5); b.writeString('Moi'); })];
      case 4: return [Uint8Array.from([2, 2, 0, 0, 0]), this.contact(2, 1, 'Alex', 46813900, -71208000), this.contact(3, 2, 'Répéteur Mont', 0, 0), Uint8Array.from([4, 0, 0, 0, 0])];
      case 31: return t[1] === 0
        ? [w((b) => { b.writeByte(18); b.writeByte(0); b.writeCString('Public', 32); b.writeBytes(new Uint8Array(16)); })]
        : t[1] < 4 ? [w((b) => { b.writeByte(18); b.writeByte(t[1]); b.writeCString('', 32); b.writeBytes(new Uint8Array(16)); })] : [Uint8Array.from([1, 2])];
      case 20: return [w((b) => { b.writeByte(12); b.writeUInt16LE(4012); })];
      case 10: return [this.enAttente.shift() ?? Uint8Array.from([10])];
      case 55: {
        if (!this.relais) return [Uint8Array.from([1, 1])];
        const q = [...t.slice(3, 7)];
        return [Uint8Array.from([0]), ...this.relais.map(([n, va, vient]) => Uint8Array.from([0x8e, (vient * 4) & 255, 200, 0, 0x92, (va * 4) & 255, ...q, ...cle(n)])), Uint8Array.from([0x8e, 20, 200, 0, 0x92, 20, 9, 9, 9, 9, ...cle(8)])];
      }
      case 2: {
        this.textes.push(new TextDecoder().decode(t.slice(13)));
        const sent = w((b) => { b.writeByte(6); b.writeByte(0); b.writeUInt32LE(777); b.writeUInt32LE(500); });
        const ack = w((b) => { b.writeByte(0x82); b.writeUInt32LE(777); b.writeUInt32LE(900); });
        return this.repond ? [sent, ack] : [sent];
      }
      default: return [Uint8Array.from([0])];
    }
  }
}
