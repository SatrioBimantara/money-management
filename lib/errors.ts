export class AppError extends Error {
  readonly code?: string;

  constructor(message: string, code?: string) {
    super(message);
    this.name = 'AppError';
    this.code = code;
  }
}

interface ErrorLike {
  message?: string;
  code?: string;
  details?: string;
  hint?: string;
  status?: number;
}

const MESSAGE_MAP: Array<{ test: RegExp; message: string }> = [
  {
    test: /invalid login credentials/i,
    message: 'Email or password is incorrect.',
  },
  {
    test: /email not confirmed/i,
    message: 'Confirm your email before signing in. Check your inbox.',
  },
  {
    test: /user already registered|already been registered/i,
    message: 'An account with this email already exists.',
  },
  {
    test: /password should be at least|weak password/i,
    message: 'Choose a stronger password with at least 8 characters.',
  },
  {
    test: /rate limit|too many requests/i,
    message: 'Too many attempts. Please wait a moment and try again.',
  },
  {
    test: /invitation-only/i,
    message:
      'Fintrack is invitation-only. Ask your partner to invite this email address first.',
  },
  {
    test: /invalid, expired, or already used/i,
    message: 'This invitation is invalid, expired, or already used.',
  },
  {
    test: /belongs to a different email address/i,
    message: 'Sign in with the email address this invitation was sent to.',
  },
  {
    test: /already belongs to a shared space/i,
    message: 'You already belong to a shared space.',
  },
  {
    test: /at most two members|already has two members/i,
    message: 'This shared space already has two members.',
  },
  {
    test: /only the shared space owner/i,
    message: 'Only the shared space owner can do that.',
  },
  {
    test: /category must belong to this space/i,
    message: 'Choose a category that matches the transaction type.',
  },
  {
    test: /only (edit|create) (your|in your) own|own name/i,
    message: 'You can only change your own transactions.',
  },
  {
    test: /row-level security|permission denied|violates row-level security/i,
    message: 'You do not have permission to change this record.',
  },
  {
    test: /duplicate key|already exists/i,
    message: 'That record already exists.',
  },
  {
    test: /JWT expired|refresh token|session.*expired/i,
    message: 'Your session has expired. Please sign in again.',
  },
  {
    test: /network request failed|failed to fetch|fetch failed|timeout|networkerror/i,
    message: 'Network unavailable. Check your connection and try again.',
  },
];

export function toUserMessage(error: unknown): string {
  if (!error) return 'Something went wrong. Please try again.';
  if (typeof error === 'string') return matchMessage(error);
  if (error instanceof AppError) return error.message;
  const candidate = error as ErrorLike;
  const raw = [candidate.message, candidate.details, candidate.hint]
    .filter(Boolean)
    .join(' ');
  if (!raw) return 'Something went wrong. Please try again.';
  return matchMessage(raw);
}

function matchMessage(raw: string): string {
  for (const entry of MESSAGE_MAP) {
    if (entry.test.test(raw)) return entry.message;
  }
  if (raw.length > 180) {
    return 'Something went wrong. Please try again.';
  }
  return raw;
}

export function logError(context: string, error: unknown): void {
  if (__DEV__) {
    // Keep diagnostics in development only; never log credentials or tokens.
    console.warn(`[fintrack:${context}]`, error);
  }
}
