/** Must match the alphabet in private.generate_player_id() (no 0/O/1/I). */
export const PLAYER_ID_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const PLAYER_ID_LENGTH = 12;

const PLAYER_ID_PATTERN = /^[A-HJ-NP-Z2-9]{12}$/;

/** Accepts user input like "abcd-efgh-jk23" or "ABCD EFGH JK23"; returns the raw id or null. */
export function normalizePlayerId(input: string): string | null {
  const raw = input.replace(/[\s-]/g, "").toUpperCase();
  return PLAYER_ID_PATTERN.test(raw) ? raw : null;
}

export function isPlayerId(value: string): boolean {
  return PLAYER_ID_PATTERN.test(value);
}

/** "ABCDEFGHJK23" -> "ABCD-EFGH-JK23" */
export function formatPlayerId(raw: string): string {
  return raw.match(/.{1,4}/g)?.join("-") ?? raw;
}
