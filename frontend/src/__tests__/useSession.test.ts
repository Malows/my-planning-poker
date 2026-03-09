import { describe, it, expect, beforeEach, vi } from "vitest";
import { useSession } from "../composables/useSession";

// Mock localStorage
const localStorageMock = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
};
Object.defineProperty(window, "localStorage", {
  value: localStorageMock,
});

// Mock crypto
Object.defineProperty(window, "crypto", {
  value: {
    randomUUID: vi.fn(() => "mock-uuid-123"),
  },
});

describe("useSession", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("getToken returns stored token", () => {
    localStorageMock.getItem.mockReturnValue("stored-token");

    const { getToken } = useSession();

    expect(getToken()).toBe("stored-token");
    expect(localStorageMock.getItem).toHaveBeenCalledWith("pp_session_token");
  });

  it("getToken returns null if no token", () => {
    localStorageMock.getItem.mockReturnValue(null);

    const { getToken } = useSession();

    expect(getToken()).toBe(null);
  });

  it("setToken stores token", () => {
    const { setToken } = useSession();

    setToken("new-token");

    expect(localStorageMock.setItem).toHaveBeenCalledWith("pp_session_token", "new-token");
  });

  it("clearToken removes token", () => {
    const { clearToken } = useSession();

    clearToken();

    expect(localStorageMock.removeItem).toHaveBeenCalledWith("pp_session_token");
  });

  it("getOrCreateToken returns existing token", () => {
    localStorageMock.getItem.mockReturnValue("existing-token");

    const { getOrCreateToken } = useSession();

    expect(getOrCreateToken()).toBe("existing-token");
    expect(localStorageMock.setItem).not.toHaveBeenCalled();
  });

  it("getOrCreateToken creates and returns new token if none exists", () => {
    localStorageMock.getItem.mockReturnValue(null);

    const { getOrCreateToken } = useSession();

    expect(getOrCreateToken()).toBe("mock-uuid-123");
    expect(localStorageMock.setItem).toHaveBeenCalledWith("pp_session_token", "mock-uuid-123");
  });
});
