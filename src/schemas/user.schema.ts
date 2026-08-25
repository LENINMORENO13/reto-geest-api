import { z } from 'zod';

export const createUserSchema = z
  .object({
    name: z.string().trim().min(1, 'name es obligatorio'),
    lastName: z.string().trim().min(1, 'lastName es obligatorio'),
    email: z.string().trim().email('email inválido'),
  })
  .strict();

export const idUserParamsSchema = z
  .object({
    idUser: z.coerce.number().int().positive('idUser inválido'),
  })
  .strict();

export type CreateUserInput = z.infer<typeof createUserSchema>;
