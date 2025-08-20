import { WebSocketServer, WebSocket } from 'ws';
import { type Server } from 'http';

export interface WebSocketMessage {
  type: string;
  data: any;
}

export class WebSocketService {
  private wss: WebSocketServer;
  private clients: Set<WebSocket> = new Set();

  constructor(server: Server) {
    this.wss = new WebSocketServer({ server, path: '/ws' });
    this.setupWebSocket();
  }

  private setupWebSocket() {
    this.wss.on('connection', (ws: WebSocket) => {
      console.log('New WebSocket connection established');
      this.clients.add(ws);

      ws.on('message', (message) => {
        try {
          const data = JSON.parse(message.toString());
          this.handleMessage(ws, data);
        } catch (error) {
          console.error('Error parsing WebSocket message:', error);
        }
      });

      ws.on('close', () => {
        console.log('WebSocket connection closed');
        this.clients.delete(ws);
      });

      ws.on('error', (error) => {
        console.error('WebSocket error:', error);
        this.clients.delete(ws);
      });

      // Send welcome message
      this.sendToClient(ws, {
        type: 'connection',
        data: { status: 'connected', timestamp: new Date().toISOString() }
      });
    });
  }

  private handleMessage(ws: WebSocket, message: WebSocketMessage) {
    switch (message.type) {
      case 'ping':
        this.sendToClient(ws, { type: 'pong', data: { timestamp: new Date().toISOString() } });
        break;
      case 'subscribe':
        // Handle subscription to specific data streams
        console.log('Client subscribed to:', message.data);
        break;
      default:
        console.log('Unknown message type:', message.type);
    }
  }

  public sendToClient(ws: WebSocket, message: WebSocketMessage) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(message));
    }
  }

  public broadcast(message: WebSocketMessage) {
    this.clients.forEach(client => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(JSON.stringify(message));
      }
    });
  }

  public sendProcessingUpdate(instrumentDataId: string, status: string, progress: number, message?: string) {
    this.broadcast({
      type: 'processing_update',
      data: {
        instrumentDataId,
        status,
        progress,
        message,
        timestamp: new Date().toISOString()
      }
    });
  }

  public sendDataUpdate(instrumentDataId: string, data: any) {
    this.broadcast({
      type: 'data_update',
      data: {
        instrumentDataId,
        ...data,
        timestamp: new Date().toISOString()
      }
    });
  }

  public sendError(instrumentDataId: string, error: string) {
    this.broadcast({
      type: 'error',
      data: {
        instrumentDataId,
        error,
        timestamp: new Date().toISOString()
      }
    });
  }
}

export let wsService: WebSocketService;

export function initializeWebSocket(server: Server) {
  wsService = new WebSocketService(server);
  return wsService;
}
