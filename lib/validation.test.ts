import { describe, expect, it } from 'vitest';

import {
  categorySchema,
  changePasswordSchema,
  emailSchema,
  forgotPasswordSchema,
  inviteEmailSchema,
  loginSchema,
  passwordSchema,
  passwordStrength,
  profileSchema,
  registerSchema,
  spaceNameSchema,
  transactionSchema,
  zodFieldErrors,
} from '@/lib/validation';

describe('authentication validation', () => {
  it('accepts valid credentials', () => {
    expect(loginSchema.safeParse({ email: 'bim@example.com', password: 'x' }).success).toBe(
      true,
    );
    expect(emailSchema.safeParse('  bim@example.com ').success).toBe(true);
  });

  it('rejects malformed email and short passwords', () => {
    const parsed = loginSchema.safeParse({ email: 'not-an-email', password: '' });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      expect(zodFieldErrors(parsed.error)).toMatchObject({
        email: 'Enter a valid email address.',
        password: 'Password is required.',
      });
    }

    expect(passwordSchema.safeParse('1234567').success).toBe(false);
    expect(passwordSchema.safeParse('12345678').success).toBe(true);
  });

  it('requires matching registration passwords', () => {
    const parsed = registerSchema.safeParse({
      displayName: 'Bim',
      email: 'bim@example.com',
      password: 'password123',
      confirmPassword: 'password124',
    });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      expect(zodFieldErrors(parsed.error)).toMatchObject({
        confirmPassword: 'Passwords do not match.',
      });
    }

    expect(
      registerSchema.safeParse({
        displayName: 'Bim',
        email: 'bim@example.com',
        password: 'password123',
        confirmPassword: 'password123',
      }).success,
    ).toBe(true);
  });

  it('requires matching new passwords for a password change', () => {
    expect(
      changePasswordSchema.safeParse({
        password: 'newpassword',
        confirmPassword: 'newpassword',
      }).success,
    ).toBe(true);
    expect(
      changePasswordSchema.safeParse({
        password: 'newpassword',
        confirmPassword: 'different',
      }).success,
    ).toBe(false);
  });

  it('validates password reset and invitation emails', () => {
    expect(forgotPasswordSchema.safeParse({ email: 'via@example.com' }).success).toBe(true);
    expect(inviteEmailSchema.safeParse({ email: 'bad' }).success).toBe(false);
  });
});

describe('password strength', () => {
  it('scores passwords from empty to strong', () => {
    expect(passwordStrength('').label).toBe('Enter a password');
    expect(passwordStrength('short').score).toBe(0);
    expect(passwordStrength('longenough').label).toBe('Weak');
    expect(passwordStrength('LongEnough123!').score).toBe(4);
    expect(passwordStrength('LongEnough123!').label).toBe('Strong');
  });
});

describe('domain validation', () => {
  it('validates transaction input', () => {
    const valid = {
      type: 'expense',
      description: 'Groceries',
      amount: 125_000,
      categoryId: 'cat-1',
      date: '2026-05-09',
      notes: 'Weekly shop',
    };
    expect(transactionSchema.safeParse(valid).success).toBe(true);
    expect(transactionSchema.safeParse({ ...valid, amount: 0 }).success).toBe(false);
    expect(transactionSchema.safeParse({ ...valid, amount: 1.5 }).success).toBe(false);
    expect(transactionSchema.safeParse({ ...valid, date: '09-05-2026' }).success).toBe(false);
    expect(transactionSchema.safeParse({ ...valid, date: '2026-02-31' }).success).toBe(false);
    expect(transactionSchema.safeParse({ ...valid, type: 'transfer' }).success).toBe(false);
    expect(transactionSchema.safeParse({ ...valid, description: ' ' }).success).toBe(false);
  });

  it('validates categories, space names, and profiles', () => {
    expect(categorySchema.safeParse({ name: 'Coffee', type: 'expense' }).success).toBe(true);
    expect(categorySchema.safeParse({ name: 'C', type: 'expense' }).success).toBe(false);
    expect(spaceNameSchema.safeParse({ name: 'Bim & Via' }).success).toBe(true);
    expect(spaceNameSchema.safeParse({ name: ' ' }).success).toBe(false);
    expect(profileSchema.safeParse({ displayName: 'Via' }).success).toBe(true);
  });

  it('collects the first error per field', () => {
    const parsed = registerSchema.safeParse({
      displayName: '',
      email: '',
      password: 'short',
      confirmPassword: '',
    });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      expect(zodFieldErrors(parsed.error)).toEqual({
        displayName: 'Enter your name.',
        email: 'Email is required.',
        password: 'Password must be at least 8 characters.',
        confirmPassword: 'Confirm your password.',
      });
    }
  });
});
