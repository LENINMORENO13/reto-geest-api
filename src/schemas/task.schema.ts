import { z } from "zod";

export const taskStatusSchema = z.enum(["open", "archived"]);

export const createTaskSchema = z
  .object({
    title: z.string().trim().min(1, "title es obligatorio"),
    description: z.string().trim().optional(),
  })
  .strict();

export const assignTaskSchema = z
  .object({
    userIds: z
      .array(z.number().int().positive())
      .min(1, "userIds debe contener al menos un usuario"),
  })
  .strict();

export const idTaskParamsSchema = z
  .object({
    idTask: z.coerce.number().int().positive("idTask inválido"),
  })
  .strict();

export const getTasksQuerySchema = z
  .object({
    status: taskStatusSchema.optional(),
  })
  .strict();

export const completeTaskSchema = z
  .object({
    userId: z.number().int().positive("userId inválido"),
  })
  .strict();

export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type AssignTaskInput = z.infer<typeof assignTaskSchema>;
export type TaskStatusFilter = z.infer<typeof taskStatusSchema>;
export type CompleteTaskInput = z.infer<typeof completeTaskSchema>;
