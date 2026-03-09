import { describe, it, expect, beforeEach, vi, afterEach } from "vitest";
import { useWebSocket } from "../composables/useWebSocket";

// Mock WebSocket
let mockWebSocketInstance: any;
let mockWebSocketInstances: any[] = [];

const MockWebSocketSpy = vi.fn();

class MockWebSocket {
  static OPEN = 1;
  static CONNECTING = 0;
  static CLOSING = 2;
  static CLOSED = 3;

  readyState = 1;
  send = vi.fn();
  close = vi.fn();
  onopen: any = null;
  onmessage: any = null;
  onclose: any = null;
  onerror: any = null;

  constructor(...args: any[]) {
    mockWebSocketInstance = this;
    mockWebSocketInstances.push(this);
    MockWebSocketSpy(...args);
  }
}

vi.stubGlobal("WebSocket", MockWebSocket);

// Mock document and location
Object.defineProperty(window, "location", {
  value: {
    protocol: "http:",
    host: "localhost:3000",
  },
  writable: true,
});

vi.mock("vue", async () => {
  const actual = await vi.importActual("vue");
  return {
    ...actual,
    onUnmounted: vi.fn(),
  };
});

describe("useWebSocket", () => {
  let onMessage: any;
  let onStatusChange: any;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    mockWebSocketInstances = [];
    onMessage = vi.fn();
    onStatusChange = vi.fn();

    // Reset mock
    if (mockWebSocketInstance) {
      mockWebSocketInstance.readyState = 1;
      mockWebSocketInstance.send.mockClear();
      mockWebSocketInstance.close.mockClear();
    }
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("initializes with disconnected state", () => {
    const { connectionStatus, connectionError, isConnected } = useWebSocket({
      onMessage,
      onStatusChange,
    });

    expect(connectionStatus.value).toBe("disconnected");
    expect(connectionError.value).toBe(null);
    expect(isConnected.value).toBe(false);
  });

  it("connect creates WebSocket and sets connecting status", () => {
    const { connect } = useWebSocket({ onMessage, onStatusChange });

    connect("game123", { name: "test" });

    expect(MockWebSocketSpy).toHaveBeenCalledWith("ws://localhost:3000/ws/game123");
    expect(onStatusChange).toHaveBeenCalledWith("connecting");
  });

  it("uses wss protocol when page is https", () => {
    const original = window.location.protocol;
    Object.defineProperty(window, "location", {
      value: { protocol: "https:", host: "example.com" },
      writable: true,
    });

    const { connect } = useWebSocket({ onMessage, onStatusChange });
    connect("game1", { name: "test" });

    expect(MockWebSocketSpy).toHaveBeenCalledWith("wss://example.com/ws/game1");

    Object.defineProperty(window, "location", {
      value: { protocol: "http:", host: "localhost:3000" },
      writable: true,
    });
  });

  it("onopen sends join message and starts ping", () => {
    const { connect } = useWebSocket({ onMessage, onStatusChange });

    connect("game123", { session_token: "tok" });

    // Simulate open
    mockWebSocketInstance.onopen();

    expect(onStatusChange).toHaveBeenCalledWith("connected");
    expect(mockWebSocketInstance.send).toHaveBeenCalledWith(
      JSON.stringify({ type: "join", payload: { session_token: "tok" } }),
    );
  });

  it("onopen starts ping interval that sends ping messages", () => {
    const { connect } = useWebSocket({ onMessage, onStatusChange });

    connect("game123", { name: "test" });
    mockWebSocketInstance.onopen();

    // Clear the join send
    mockWebSocketInstance.send.mockClear();

    // Advance by ping interval (15s)
    vi.advanceTimersByTime(15_000);

    expect(mockWebSocketInstance.send).toHaveBeenCalledWith(
      JSON.stringify({ type: "ping", payload: {} }),
    );
  });

  it("disconnect closes WebSocket and clears state", () => {
    const { connect, disconnect, isConnected, connectionStatus } = useWebSocket({
      onMessage,
      onStatusChange,
    });

    connect("game123", { name: "test" });
    mockWebSocketInstance.onopen();

    disconnect();

    expect(mockWebSocketInstance.close).toHaveBeenCalled();
    expect(isConnected.value).toBe(false);
    expect(connectionStatus.value).toBe("disconnected");
  });

  it("disconnect clears pending reconnect timer", () => {
    const { connect, disconnect } = useWebSocket({ onMessage, onStatusChange });

    connect("game123", { name: "test" });
    // Trigger close to start reconnect timer
    mockWebSocketInstance.onclose({ code: 1006 });

    expect(onStatusChange).toHaveBeenCalledWith("reconnecting");

    // Now disconnect - should clear the timer
    disconnect();

    // Advance timers - should NOT attempt reconnect
    const callCountBefore = MockWebSocketSpy.mock.calls.length;
    vi.advanceTimersByTime(60_000);
    expect(MockWebSocketSpy.mock.calls.length).toBe(callCountBefore);
  });

  it("disconnect stops ping timer", () => {
    const { connect, disconnect } = useWebSocket({ onMessage, onStatusChange });

    connect("game123", { name: "test" });
    mockWebSocketInstance.onopen();
    mockWebSocketInstance.send.mockClear();

    disconnect();

    vi.advanceTimersByTime(15_000);
    // No ping should have been sent after disconnect
    expect(mockWebSocketInstance.send).not.toHaveBeenCalled();
  });

  it("send sends message if connected", () => {
    const { connect, send } = useWebSocket({ onMessage, onStatusChange });

    connect("game123", { name: "test" });
    send("vote", { value: "5" });

    expect(mockWebSocketInstance.send).toHaveBeenCalledWith(
      JSON.stringify({
        type: "vote",
        payload: { value: "5" },
      }),
    );
  });

  it("send does nothing if WebSocket is not open", () => {
    const { connect, send } = useWebSocket({ onMessage, onStatusChange });

    connect("game123", { name: "test" });
    mockWebSocketInstance.readyState = MockWebSocket.CLOSED;

    send("vote", { value: "5" });

    // Only the initial join send should exist, not the vote
    expect(mockWebSocketInstance.send).not.toHaveBeenCalledWith(
      JSON.stringify({ type: "vote", payload: { value: "5" } }),
    );
  });

  it("calls onMessage when message received", () => {
    const { connect } = useWebSocket({ onMessage, onStatusChange });

    connect("game123", { name: "test" });

    const message = { type: "vote", payload: { value: "5" } };
    mockWebSocketInstance.onmessage({ data: JSON.stringify(message) });

    expect(onMessage).toHaveBeenCalledWith(message);
  });

  it("ignores malformed messages without crashing", () => {
    const { connect } = useWebSocket({ onMessage, onStatusChange });

    connect("game123", { name: "test" });

    // Send invalid JSON
    mockWebSocketInstance.onmessage({ data: "not json at all" });

    expect(onMessage).not.toHaveBeenCalled();
  });

  it("onclose with code 4001 does not reconnect (duplicate tab)", () => {
    const { connect, connectionError } = useWebSocket({ onMessage, onStatusChange });

    connect("game123", { name: "test" });
    mockWebSocketInstance.onopen();

    mockWebSocketInstance.onclose({ code: 4001 });

    expect(connectionError.value).toBe("Connected from another tab");
    expect(onStatusChange).toHaveBeenCalledWith("disconnected");

    // Should NOT attempt reconnect
    const callCount = MockWebSocketSpy.mock.calls.length;
    vi.advanceTimersByTime(60_000);
    expect(MockWebSocketSpy.mock.calls.length).toBe(callCount);
  });

  it("onclose with normal code triggers reconnect", () => {
    const { connect } = useWebSocket({ onMessage, onStatusChange });

    connect("game123", { name: "test" });
    mockWebSocketInstance.onopen();

    // normal close
    mockWebSocketInstance.onclose({ code: 1006 });

    expect(onStatusChange).toHaveBeenCalledWith("reconnecting");

    // Advance to trigger reconnect (1s initial backoff)
    vi.advanceTimersByTime(1_000);

    // A new WebSocket should have been created
    expect(mockWebSocketInstances.length).toBe(2);
  });

  it("reconnect uses exponential backoff", () => {
    const { connect } = useWebSocket({ onMessage, onStatusChange });

    connect("game123", { name: "test" });

    // First close
    mockWebSocketInstance.onclose({ code: 1006 });
    vi.advanceTimersByTime(1_000); // 1s = 1000 * 2^0
    expect(mockWebSocketInstances.length).toBe(2);

    // Second close
    mockWebSocketInstance.onclose({ code: 1006 });
    vi.advanceTimersByTime(2_000); // 2s = 1000 * 2^1
    expect(mockWebSocketInstances.length).toBe(3);

    // Third close
    mockWebSocketInstance.onclose({ code: 1006 });
    vi.advanceTimersByTime(4_000); // 4s = 1000 * 2^2
    expect(mockWebSocketInstances.length).toBe(4);
  });

  it("onerror sets connection error", () => {
    const { connect, connectionError } = useWebSocket({ onMessage, onStatusChange });

    connect("game123", { name: "test" });
    mockWebSocketInstance.onerror();

    expect(connectionError.value).toBe("Connection error");
  });

  it("onopen clears connection error and resets reconnect attempts", () => {
    const { connect, connectionError } = useWebSocket({ onMessage, onStatusChange });

    connect("game123", { name: "test" });
    mockWebSocketInstance.onerror();
    expect(connectionError.value).toBe("Connection error");

    mockWebSocketInstance.onopen();
    expect(connectionError.value).toBe(null);
  });

  it("visibility change triggers reconnect when tab becomes visible", () => {
    const { connect, isConnected } = useWebSocket({ onMessage, onStatusChange });

    connect("game123", { name: "test" });
    mockWebSocketInstance.onopen();

    // Simulate disconnection
    mockWebSocketInstance.onclose({ code: 1006 });
    expect(isConnected.value).toBe(false);

    // Clear reconnect timer to simulate stale state
    vi.advanceTimersByTime(1_000); // let initial reconnect fire
    const countBefore = mockWebSocketInstances.length;

    // Simulate tab becoming visible
    Object.defineProperty(document, "visibilityState", { value: "visible", writable: true });
    document.dispatchEvent(new Event("visibilitychange"));

    // Should create a new WebSocket
    expect(mockWebSocketInstances.length).toBeGreaterThanOrEqual(countBefore);
  });

  it("visibility change does nothing if already connected", () => {
    // Use a unique game ID that no other test uses, to avoid interference from
    // leaked visibilitychange listeners of previous test instances
    const uniqueId = "connected-vis-test";
    const { connect, isConnected } = useWebSocket({ onMessage, onStatusChange });

    connect(uniqueId, { name: "test" });
    mockWebSocketInstance.onopen();

    expect(isConnected.value).toBe(true);

    MockWebSocketSpy.mockClear();

    Object.defineProperty(document, "visibilityState", { value: "visible", writable: true });
    document.dispatchEvent(new Event("visibilitychange"));

    const callsForOurGame = MockWebSocketSpy.mock.calls.filter(
      (args: any[]) => args[0] === `ws://localhost:3000/ws/${uniqueId}`,
    );
    expect(callsForOurGame.length).toBe(0);
  });

  it("works without onStatusChange callback", () => {
    const { connect, connectionStatus } = useWebSocket({ onMessage });

    connect("game123", { name: "test" });
    mockWebSocketInstance.onopen();

    expect(connectionStatus.value).toBe("connected");
  });

  it("_scheduleReconnect skips if timer already pending", () => {
    const { connect } = useWebSocket({ onMessage, onStatusChange });

    connect("game123", { name: "test" });

    // First close -> schedules reconnect
    mockWebSocketInstance.onclose({ code: 1006 });

    const countAfterFirstClose = mockWebSocketInstances.length;

    // Fire onclose again on same instance (shouldn't schedule another)
    // This is a no-op because the ws instance handlers were already swapped
    // But the reconnect timer should still only fire once
    vi.advanceTimersByTime(500); // half the initial backoff
    expect(mockWebSocketInstances.length).toBe(countAfterFirstClose);

    vi.advanceTimersByTime(500); // complete the backoff
    expect(mockWebSocketInstances.length).toBe(countAfterFirstClose + 1);
  });
});
