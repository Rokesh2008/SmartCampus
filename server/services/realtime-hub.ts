import { WebSocketServer, type WebSocket } from "ws";
import type { Server } from "http";
import type { RealtimeSnapshot } from "@shared/smart-campus";

// This hub keeps client updates lightweight by broadcasting the latest snapshot over one WebSocket channel.

export class RealtimeHub {
  private wss: WebSocketServer | null = null;

  attach(server: Server, getSnapshot: () => RealtimeSnapshot) {
    if (this.wss) return;

    this.wss = new WebSocketServer({ server, path: "/ws" });
    this.wss.on("connection", (socket: WebSocket) => {
      socket.send(JSON.stringify({ type: "snapshot", payload: getSnapshot() }));
    });
  }

  broadcast(snapshot: RealtimeSnapshot) {
    if (!this.wss) return;

    const payload = JSON.stringify({ type: "snapshot", payload: snapshot });
    for (const client of Array.from(this.wss.clients)) {
      if (client.readyState === client.OPEN) {
        client.send(payload);
      }
    }
  }
}

export const realtimeHub = new RealtimeHub();
