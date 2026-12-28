/// <reference types="vite/client" />
declare module '@liamcottle/meshcore.js/src/connection/connection.js' {
  export default class Connection {
    on(e: string | number, f: (...a: any[]) => void): void;
    emit(e: string | number, ...a: unknown[]): void;
    onFrameReceived(t: Uint8Array): void;
    onDisconnected(): void;
  }
}
declare module '@liamcottle/meshcore.js/src/constants.js' { const c: any; export default c; }
declare module '@liamcottle/meshcore.js/src/buffer_writer.js' { const c: any; export default c; }
declare const __VERSION__: string;
