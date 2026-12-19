import { z } from 'zod';

const email = z.string().trim().min(1, 'Enter your email address').email('Enter a valid email address');

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Enter your password'),
});
export type LoginValues = z.infer<typeof loginSchema>;

export const forgotSchema = z.object({ email });
export type ForgotValues = z.infer<typeof forgotSchema>;

export const signUpSchema = z
  .object({
    name: z.string().trim().min(2, 'Enter your full name').max(80, 'That name is too long'),
    email,
    password: z
      .string()
      .min(8, 'Use at least 8 characters')
      .regex(/[A-Za-z]/, 'Include at least one letter')
      .regex(/\d/, 'Include at least one number'),
    confirm: z.string().min(1, 'Confirm your password'),
    terms: z.boolean().refine((v) => v === true, { message: 'Please accept the terms to continue' }),
  })
  .refine((d) => d.password === d.confirm, { message: 'Passwords do not match', path: ['confirm'] });
export type SignUpValues = z.infer<typeof signUpSchema>;

export const TOPICS = ['General enquiry', 'Education', 'Mentorship', 'Community', 'Partnership'] as const;

export const contactSchema = z.object({
  name: z.string().trim().min(2, 'Enter your name').max(80, 'That name is too long'),
  email: z.string().trim().email('Enter a valid email address').or(z.literal('')),
  topic: z.enum(TOPICS),
  message: z.string().trim().min(10, 'Please write at least 10 characters').max(1000, 'Please keep it under 1000 characters'),
  website: z.string().max(0), // honeypot, real people leave this empty
});
export type ContactValues = z.infer<typeof contactSchema>;
