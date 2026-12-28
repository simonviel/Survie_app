import { Capacitor } from '@capacitor/core';
import { BleClient } from '@capacitor-community/bluetooth-le';
// Imports directs : l'index de la bibliothèque tire des modules réservés à Node.
import Connection from '@liamcottle/meshcore.js/src/connection/connection.js';
import Constants from '@liamcottle/meshcore.js/src/constants.js';

const S = Constants.Ble.ServiceUuid.toLowerCase();
const RX = Constants.Ble.CharacteristicUuidRx.toLowerCase();
const TX = Constants.Ble.CharacteristicUuidTx.toLowerCase();

/** Companion MeshCore par Bluetooth. Fonctionne avec tout modèle qui a le firmware « Companion BLE ». */
export class ConnexionBle extends Connection {
  constructor(readonly id: string) { super(); }

  static async choisir(): Promise<{ id: string; nom: string }> {
    await BleClient.initialize({ androidNeverForLocation: true });
    const d = await BleClient.requestDevice({ services: [S] });
    return { id: d.deviceId, nom: d.name ?? 'Companion' };
  }

  async ouvrir() {
    await BleClient.initialize({ androidNeverForLocation: true });
    // Le companion exige un jumelage avec NIP avant d'accepter la moindre commande.
    if (Capacitor.getPlatform() === 'android' && !(await BleClient.isBonded(this.id))) {
      await BleClient.createBond(this.id, { timeout: 60000 });
    }
    await BleClient.connect(this.id, () => this.onDisconnected(), { timeout: 15000 });
    try {
      await BleClient.startNotifications(this.id, S, TX, (v) => {
        this.onFrameReceived(new Uint8Array(v.buffer.slice(v.byteOffset, v.byteOffset + v.byteLength)));
      });
    } catch (e) { await this.close(); throw e; }
  }

  async close() { try { await BleClient.disconnect(this.id); } catch { /* déjà coupé */ } }

  async sendToRadioFrame(trame: Uint8Array) {
    await BleClient.write(this.id, S, RX, new DataView(trame.buffer, trame.byteOffset, trame.byteLength));
  }
}
