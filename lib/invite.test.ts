import { describe, expect, it, vi } from 'vitest';

vi.mock('expo-linking', () => ({
  createURL: (
    path: string,
    options?: { queryParams?: Record<string, string> },
  ) => {
    const query = options?.queryParams
      ? `?${new URLSearchParams(options.queryParams).toString()}`
      : '';
    return `fintrack://${path}${query}`;
  },
}));

import { buildAuthCallbackUrl, buildInviteLink } from '@/lib/links';
import {
  isValidInviteToken,
  parseInviteToken,
  parseInviteTokenFromUrl,
} from '@/lib/invite';

const TOKEN = 'a'.repeat(64);
const MIXED_CASE_TOKEN = 'ABCDEF0123456789'.repeat(4);

describe('invitation token parsing', () => {
  it('accepts a bare 64-character hex token', () => {
    expect(isValidInviteToken(TOKEN)).toBe(true);
    expect(parseInviteToken(TOKEN)).toBe(TOKEN);
  });

  it('normalizes tokens to lowercase', () => {
    expect(parseInviteToken(MIXED_CASE_TOKEN)).toBe(MIXED_CASE_TOKEN.toLowerCase());
  });

  it('rejects malformed tokens', () => {
    expect(isValidInviteToken('')).toBe(false);
    expect(isValidInviteToken('a'.repeat(63))).toBe(false);
    expect(isValidInviteToken('a'.repeat(65))).toBe(false);
    expect(isValidInviteToken('z'.repeat(64))).toBe(false);
    expect(parseInviteToken('   ')).toBeNull();
    expect(parseInviteToken('not-a-token')).toBeNull();
  });

  it('extracts tokens from deep and web links', () => {
    expect(parseInviteToken(`fintrack://invite/${TOKEN}`)).toBe(TOKEN);
    expect(parseInviteToken(`https://fintrack.app/invite/${TOKEN}`)).toBe(TOKEN);
    expect(parseInviteToken(`https://example.com/join?token=${TOKEN}`)).toBe(TOKEN);
  });

  it('decodes percent-encoded links', () => {
    const encoded = encodeURIComponent(`fintrack://invite/${TOKEN}`);
    expect(parseInviteToken(encoded)).toBe(TOKEN);
  });

  it('survives a malformed percent escape', () => {
    expect(parseInviteToken('%E0%A4%A')).toBeNull();
  });

  it('treats missing urls as invalid', () => {
    expect(parseInviteTokenFromUrl(null)).toBeNull();
    expect(parseInviteTokenFromUrl(undefined)).toBeNull();
    expect(parseInviteTokenFromUrl(`fintrack://invite/${TOKEN}`)).toBe(TOKEN);
  });
});

describe('link builders', () => {
  it('builds a usable invite link containing the token', () => {
    const link = buildInviteLink(TOKEN);
    expect(link).toContain(TOKEN);
    expect(parseInviteToken(link)).toBe(TOKEN);
  });

  it('builds auth callback links with a flow marker', () => {
    expect(buildAuthCallbackUrl('recovery')).toContain('flow=recovery');
    expect(buildAuthCallbackUrl('confirm')).toContain('flow=confirm');
  });
});
