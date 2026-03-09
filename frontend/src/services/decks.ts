import type { Deck } from "../types/domain";

function url(...path: string[]): string {
  const segments = path.filter(Boolean).join("/");
  return `/api/decks${segments ? "/" + segments : ""}`;
}

export async function listDecks(): Promise<Deck[]> {
  const res = await fetch(url());
  if (!res.ok) {
    throw new Error("Failed to load decks");
  }
  return res.json();
}

export async function getDeck(deckId: string): Promise<Deck> {
  const res = await fetch(url(deckId));
  if (!res.ok) {
    throw new Error("Deck not found");
  }
  return res.json();
}
