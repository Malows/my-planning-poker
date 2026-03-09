import { ref, onUnmounted } from "vue";
import type { WSInboundType, WSMessage, ConnectionStatus } from "../types";

const MAX_BACKOFF = 30_000;
const INITIAL_BACKOFF = 1_000;
const PING_INTERVAL = 15_000;

export interface UseWebSocketOptions {
  /** Called for every incoming message from the server */
  onMessage: (msg: WSMessage) => void;
  /** Called whenever the connection status changes */
  onStatusChange?: (status: ConnectionStatus) => void;
}

export function useWebSocket(options: UseWebSocketOptions) {
  const isConnected = ref(false);
  const connectionStatus = ref<ConnectionStatus>("disconnected");
  const connectionError = ref<string | null>(null);

  let ws: WebSocket | null = null;
  let reconnectAttempts = 0;
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  let pingTimer: ReturnType<typeof setInterval> | null = null;
  let gameId: string | null = null;
  let pendingJoin: Record<string, unknown> | null = null;

  function getWsUrl(gId: string): string {
    const proto = location.protocol === "https:" ? "wss" : "ws";
    return `${proto}://${location.host}/ws/${gId}`;
  }

  function connect(gId: string, joinPayload: Record<string, unknown>) {
    gameId = gId;
    pendingJoin = joinPayload;
    _setStatus("connecting");
    connectionError.value = null;
    _doConnect();
  }

  function _doConnect() {
    if (!gameId) return;

    try {
      ws = new WebSocket(getWsUrl(gameId));
    } catch {
      _scheduleReconnect();
      return;
    }

    ws.onopen = () => {
      isConnected.value = true;
      _setStatus("connected");
      connectionError.value = null;
      reconnectAttempts = 0;

      // Send join message as first message
      if (pendingJoin) {
        ws!.send(JSON.stringify({ type: "join", payload: pendingJoin }));
      }

      _startPing();
    };

    ws.onmessage = (event) => {
      try {
        const msg: WSMessage = JSON.parse(event.data);
        options.onMessage(msg);
      } catch {
        // Ignore malformed messages
      }
    };

    ws.onclose = (event) => {
      isConnected.value = false;
      _stopPing();

      if (event.code === 4001) {
        // Closed because of duplicate tab — don't reconnect
        _setStatus("disconnected");
        connectionError.value = "Connected from another tab";
        return;
      }

      _scheduleReconnect();
    };

    ws.onerror = () => {
      connectionError.value = "Connection error";
    };
  }

  function _setStatus(status: ConnectionStatus) {
    connectionStatus.value = status;
    options.onStatusChange?.(status);
  }

  function _scheduleReconnect() {
    if (reconnectTimer) return;
    _setStatus("reconnecting");

    const delay = Math.min(INITIAL_BACKOFF * 2 ** reconnectAttempts, MAX_BACKOFF);
    reconnectAttempts++;

    reconnectTimer = setTimeout(() => {
      reconnectTimer = null;
      _doConnect();
    }, delay);
  }

  function _startPing() {
    _stopPing();
    pingTimer = setInterval(() => {
      send("ping", {});
    }, PING_INTERVAL);
  }

  function _stopPing() {
    if (pingTimer) {
      clearInterval(pingTimer);
      pingTimer = null;
    }
  }

  function send(type: WSInboundType, payload: Record<string, unknown>) {
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type, payload }));
    }
  }

  function disconnect() {
    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
    _stopPing();
    gameId = null;
    pendingJoin = null;

    if (ws) {
      ws.onclose = null;
      ws.onerror = null;
      ws.onmessage = null;
      ws.close();
      ws = null;
    }

    isConnected.value = false;
    _setStatus("disconnected");
  }

  // Reconnect on tab visibility
  function _onVisibilityChange() {
    if (document.visibilityState === "visible" && !isConnected.value && gameId) {
      reconnectAttempts = 0;
      if (reconnectTimer) {
        clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }
      _doConnect();
    }
  }

  document.addEventListener("visibilitychange", _onVisibilityChange);

  onUnmounted(() => {
    disconnect();
    document.removeEventListener("visibilitychange", _onVisibilityChange);
  });

  return {
    isConnected,
    connectionStatus,
    connectionError,
    connect,
    disconnect,
    send,
  };
}
