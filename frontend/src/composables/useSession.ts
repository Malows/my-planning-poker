const STORAGE_KEY = "pp_session_token";

export function useSession() {
  function getToken(): string | null {
    return localStorage.getItem(STORAGE_KEY);
  }

  function setToken(token: string): void {
    localStorage.setItem(STORAGE_KEY, token);
  }

  function clearToken(): void {
    localStorage.removeItem(STORAGE_KEY);
  }

  function getOrCreateToken(): string {
    let token = getToken();
    if (!token) {
      token = crypto.randomUUID();
      setToken(token);
    }
    return token;
  }

  return { getToken, setToken, clearToken, getOrCreateToken };
}
