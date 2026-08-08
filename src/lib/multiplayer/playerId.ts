const STORAGE_KEY = "chess-player-id";

/** A stable per-browser identity, good enough for a login-free casual game. */
export function getPlayerId(): string {
  if (typeof window === "undefined") return "";

  let id = window.localStorage.getItem(STORAGE_KEY);
  if (!id) {
    id = crypto.randomUUID();
    window.localStorage.setItem(STORAGE_KEY, id);
  }
  return id;
}
