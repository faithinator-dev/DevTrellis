'use strict';

const { z } = require('zod');

const registerSchema = z.object({
  email: z.string().trim().email().transform((value) => value.toLowerCase()),
  password: z.string().min(8, 'Password must be at least 8 characters'),
}).strict();

const loginSchema = z.object({
  email: z.string().trim().email().transform((value) => value.toLowerCase()),
  password: z.string().min(1, 'Password is required'),
}).strict();

const updateProfileSchema = z.object({
  displayName: z.string().trim().min(1).max(80).optional(),
  username: z.string().trim().min(3).max(30)
    .regex(/^[a-zA-Z0-9_]+$/, 'Username may contain only letters, numbers, and underscores')
    .transform((value) => value.toLowerCase()).optional(),
  skillLevel: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
  preferredLanguages: z.array(z.string().trim().min(1).max(40)).max(10).optional(),
  bio: z.string().max(500).optional(),
  avatarUrl: z.string().url().refine((value) => new URL(value).protocol === 'https:', 'Avatar URL must use HTTPS').nullable().optional(),
}).strict().refine((value) => Object.keys(value).length > 0, {
  message: 'At least one profile field must be provided',
});

module.exports = { registerSchema, loginSchema, updateProfileSchema };
