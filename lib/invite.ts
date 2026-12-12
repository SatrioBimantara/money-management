const TOKEN_PATTERN = /[a-f0-9]{64}/i;

export function isValidInviteToken(value: string): boolean {
  return /^[a-f0-9]{64}$/i.test(value);
}

/**
 * Accepts a raw token, a fintrack:// link, or a web invitation link and
 * returns the token. The database only ever stores a SHA-256 hash.
 */
export function parseInviteToken(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  if (isValidInviteToken(trimmed)) return trimmed.toLowerCase();

  try {
    const decoded = decodeURIComponent(trimmed);
    const direct = TOKEN_PATTERN.exec(decoded);
    if (direct) return direct[0].toLowerCase();
  } catch {
    return null;
  }
  return null;
}

export function parseInviteTokenFromUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  return parseInviteToken(url);
}
