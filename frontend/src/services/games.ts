import type { GameCreateRequest, PlayerJoinRequest } from "../types/api";

function url(...path: string[]): string {
  const pathSegments = path.filter(Boolean).join("/");
  return `/api/games${pathSegments ? "/" + pathSegments : ""}`;
}

export function getGame(inviteCode: string): Promise<Response> {
  return fetch(url(inviteCode));
}

export function createGame(payload: GameCreateRequest): Promise<Response> {
  return fetch(url(), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
}

export function joinGame(inviteCode: string, payload: PlayerJoinRequest): Promise<Response> {
  return fetch(url(inviteCode, "join"), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
}

export function getGameRounds(inviteCode: string): Promise<Response> {
  return fetch(url(inviteCode, "rounds"), {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
  });
}
