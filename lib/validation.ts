import { z } from 'zod';

import { isValidISODate } from '@/lib/date';

const isoDate = z.string().refine(isValidISODate, 'Choose a valid date.');

export const emailSchema = z
  .string()
  .trim()
  .min(1, 'Email is required.')
  .email('Enter a valid email address.')
  .max(254, 'Email is too long.');

export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters.')
  .max(72, 'Password must be 72 characters or fewer.');

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required.'),
});

export const registerSchema = z
  .object({
    displayName: z
      .string()
      .trim()
      .min(2, 'Enter your name.')
      .max(60, 'Name must be 60 characters or fewer.'),
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: z.string().min(1, 'Confirm your password.'),
  })
  .refine((value) => value.password === value.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match.',
  });

export const transactionSchema = z.object({
  type: z.enum(['income', 'expense']),
  description: z
    .string()
    .trim()
    .min(2, 'Description must be at least 2 characters.')
    .max(120, 'Description must be 120 characters or fewer.'),
  amount: z
    .number({ error: 'Enter an amount.' })
    .int('Amount must be a whole number.')
    .positive('Amount must be greater than zero.')
    .max(999_999_999_999, 'Amount is too large.'),
  categoryId: z.string().min(1, 'Choose a category.'),
  date: isoDate,
  notes: z
    .string()
    .trim()
    .max(500, 'Notes must be 500 characters or fewer.')
    .optional(),
});

export const categorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Category name must be at least 2 characters.')
    .max(40, 'Category name must be 40 characters or fewer.'),
  type: z.enum(['income', 'expense']),
});

export const spaceNameSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Space name must be at least 2 characters.')
    .max(60, 'Space name must be 60 characters or fewer.'),
});

export const inviteEmailSchema = z.object({
  email: emailSchema,
});

export const profileSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(2, 'Enter your name.')
    .max(60, 'Name must be 60 characters or fewer.'),
});

export const changePasswordSchema = z
  .object({
    password: passwordSchema,
    confirmPassword: z.string().min(1, 'Confirm your password.'),
  })
  .refine((value) => value.password === value.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match.',
  });

export const forgotPasswordSchema = z.object({ email: emailSchema });

export type LoginValues = z.infer<typeof loginSchema>;
export type RegisterValues = z.infer<typeof registerSchema>;
export type TransactionValues = z.infer<typeof transactionSchema>;
export type CategoryValues = z.infer<typeof categorySchema>;
export type ChangePasswordValues = z.infer<typeof changePasswordSchema>;

export type FieldErrors = Record<string, string>;

export function zodFieldErrors(error: z.ZodError): FieldErrors {
  const output: FieldErrors = {};
  for (const issue of error.issues) {
    const key = issue.path.map(String).join('.') || 'form';
    if (!output[key]) output[key] = issue.message;
  }
  return output;
}

export function passwordStrength(password: string): {
  score: 0 | 1 | 2 | 3 | 4;
  label: string;
} {
  if (!password) return { score: 0, label: 'Enter a password' };
  let score = 0;
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password) || /[^A-Za-z0-9]/.test(password)) score += 1;
  const capped = Math.min(score, 4) as 0 | 1 | 2 | 3 | 4;
  const labels = ['Too short', 'Weak', 'Fair', 'Good', 'Strong'] as const;
  return { score: capped, label: labels[capped] };
}
