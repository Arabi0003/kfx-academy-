import { z } from 'zod';

const email = z.string().trim().min(1, 'Enter your email address').email('Enter a valid email address');

export const studentSignUpSchema = z
  .object({
    name: z.string().trim().min(2, 'Enter your full name').max(80, 'That name is too long'),
    email,
    phone: z
      .string()
      .trim()
      .min(7, 'Enter a valid phone number')
      .max(20, 'That phone number is too long')
      .regex(/^\+?[0-9 ()-]+$/, 'Use digits only, for example +2348012345678'),
    password: z
      .string()
      .min(8, 'Use at least 8 characters')
      .regex(/[A-Za-z]/, 'Include at least one letter')
      .regex(/\d/, 'Include at least one number'),
    confirm: z.string().min(1, 'Confirm your password'),
    terms: z.boolean().refine((v) => v === true, { message: 'Please accept the terms and conditions to continue' }),
  })
  .refine((d) => d.password === d.confirm, { message: 'Passwords do not match', path: ['confirm'] });
export type StudentSignUpValues = z.infer<typeof studentSignUpSchema>;

export const newPasswordSchema = z
  .object({
    password: z
      .string()
      .min(8, 'Use at least 8 characters')
      .regex(/[A-Za-z]/, 'Include at least one letter')
      .regex(/\d/, 'Include at least one number'),
    confirm: z.string().min(1, 'Confirm your password'),
  })
  .refine((d) => d.password === d.confirm, { message: 'Passwords do not match', path: ['confirm'] });
export type NewPasswordValues = z.infer<typeof newPasswordSchema>;
