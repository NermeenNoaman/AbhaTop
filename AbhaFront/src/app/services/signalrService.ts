import * as signalR from "@microsoft/signalr";
import { HttpTransportType } from "@microsoft/signalr";

const CHAT_HUB_URL = "https://abhatoptou.com/api/chatHub";

class SignalRService {
  private connection: signalR.HubConnection | null = null;
  private isConnecting: boolean = false;

  private buildConnection(): signalR.HubConnection {
    return new signalR.HubConnectionBuilder()
      .withUrl(CHAT_HUB_URL, {
        // Token is read lazily at connection time (not at class instantiation)
        accessTokenFactory: () => {
          const token = localStorage.getItem('token') || '';
          console.log("SignalR: Using token:", token ? "✅ Token found" : "❌ No token");
          return token;
        },
        // يجب أن يكون false حتى يتمكن السيرفر من إتمام الـ negotiate المطلوب لـ Long Polling
        skipNegotiation: false,
        // إجبار Long Polling فقط — يتجاوز حجب الـ WebSocket على سيرفر SmarterASP
        transport: HttpTransportType.LongPolling,
      })
      .withAutomaticReconnect()
      .configureLogging(signalR.LogLevel.Warning)
      .build();
  }

  public async startConnection() {
    // If already connected, do nothing
    if (this.connection?.state === signalR.HubConnectionState.Connected) {
      return;
    }

    // If connecting, wait
    if (this.isConnecting) {
      return;
    }

    // Always rebuild the connection to ensure the latest token is used
    this.connection = this.buildConnection();

    this.connection.onreconnecting((error) => {
      console.warn("SignalR Reconnecting...", error);
    });

    this.connection.onreconnected((connectionId) => {
      console.log("SignalR Reconnected. ID:", connectionId);
    });

    this.connection.onclose((error) => {
      console.warn("SignalR Connection Closed", error);
      this.isConnecting = false;
    });

    try {
      this.isConnecting = true;
      await this.connection.start();
      console.log("SignalR: Connected to Chat Hub! ✅");
    } catch (err) {
      console.error("SignalR: Connection Error:", err);
    } finally {
      this.isConnecting = false;
    }
  }

  public async joinRoom(roomId: number) {
    if (this.connection?.state === signalR.HubConnectionState.Connected) {
      try {
        // Send roomId as a Number (int), NOT as a string
        await this.connection.invoke("JoinRoom", roomId);
        console.log(`SignalR: Joined room ${roomId} ✅`);
      } catch (err) {
        console.error(`SignalR: Error joining room ${roomId}:`, err);
      }
    } else {
      console.warn(`SignalR: Cannot join room ${roomId} — not connected. State: ${this.connection?.state}`);
    }
  }

  public onReceiveMessage(callback: (...args: any[]) => void) {
    this.connection?.on("ReceiveMessage", callback);
  }

  public offReceiveMessage(callback: (...args: any[]) => void) {
    this.connection?.off("ReceiveMessage", callback);
  }

  public on(eventName: string, callback: (...args: any[]) => void) {
    this.connection?.on(eventName, callback);
  }

  public off(eventName: string, callback: (...args: any[]) => void) {
    this.connection?.off(eventName, callback);
  }

  public stopConnection() {
    if (this.connection?.state === signalR.HubConnectionState.Connected) {
      this.connection.stop();
    }
  }
}

const signalrService = new SignalRService();
export default signalrService;
