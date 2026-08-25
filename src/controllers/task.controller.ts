import { Request, Response, NextFunction } from "express";
import { AppError } from "../utils/appError.js";
import {
  createTaskSchema,
  assignTaskSchema,
  idTaskParamsSchema,
  getTasksQuerySchema,
  completeTaskSchema,
} from "../schemas/task.schema.js";
import * as taskService from "../services/task.service.js";
import * as notificationService from "../services/notification.service.js";
import { generateTaskPlan } from "../services/ai.service.js";

const formatIssues = (issues: { path: PropertyKey[]; message: string }[]) =>
  issues
    .map((issue) =>
      issue.path.length > 0
        ? `${issue.path.map(String).join(".")}: ${issue.message}`
        : issue.message,
    )
    .join("; ");

export const createTask = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const parsed = createTaskSchema.safeParse(req.body);

    if (!parsed.success) {
      throw new AppError(
        400,
        "VALIDATION_ERROR",
        formatIssues(parsed.error.issues),
      );
    }

    const task = await taskService.createTask(parsed.data);

    return res.status(201).json(task);
  } catch (error) {
    next(error);
  }
};

export const assignUsersToTask = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const params = idTaskParamsSchema.safeParse(req.params);

    if (!params.success) {
      throw new AppError(
        400,
        "VALIDATION_ERROR",
        formatIssues(params.error.issues),
      );
    }

    const body = assignTaskSchema.safeParse(req.body);

    if (!body.success) {
      throw new AppError(
        400,
        "VALIDATION_ERROR",
        formatIssues(body.error.issues),
      );
    }

    const task = await taskService.assignUsersToTask(
      params.data.idTask,
      body.data,
    );

    return res.status(200).json(task);
  } catch (error) {
    next(error);
  }
};

export const getTasks = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const query = getTasksQuerySchema.safeParse(req.query);

    if (!query.success) {
      throw new AppError(
        400,
        "VALIDATION_ERROR",
        formatIssues(query.error.issues),
      );
    }

    const tasks = await taskService.getTasks(query.data.status);

    return res.status(200).json(tasks);
  } catch (error) {
    next(error);
  }
};

export const getTaskById = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const params = idTaskParamsSchema.safeParse(req.params);

    if (!params.success) {
      throw new AppError(
        400,
        "VALIDATION_ERROR",
        formatIssues(params.error.issues),
      );
    }

    const task = await taskService.getTaskById(params.data.idTask);

    return res.status(200).json(task);
  } catch (error) {
    next(error);
  }
};

export const completeTask = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const params = idTaskParamsSchema.safeParse(req.params);

    if (!params.success) {
      throw new AppError(
        400,
        "VALIDATION_ERROR",
        formatIssues(params.error.issues),
      );
    }

    const body = completeTaskSchema.safeParse(req.body);

    if (!body.success) {
      throw new AppError(
        400,
        "VALIDATION_ERROR",
        formatIssues(body.error.issues),
      );
    }

    const result = await taskService.completeTask(
      params.data.idTask,
      body.data.userId,
    );

    return res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

export const getTaskNotifications = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const params = idTaskParamsSchema.safeParse(req.params);

    if (!params.success) {
      throw new AppError(
        400,
        "VALIDATION_ERROR",
        formatIssues(params.error.issues),
      );
    }

    const notifications = await notificationService.getTaskNotifications(
      params.data.idTask,
    );

    return res.status(200).json(notifications);
  } catch (error) {
    next(error);
  }
};

export const getTaskAiPlan = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const params = idTaskParamsSchema.safeParse(req.params);

    if (!params.success) {
      throw new AppError(
        400,
        "VALIDATION_ERROR",
        formatIssues(params.error.issues),
      );
    }

    const task = await taskService.getTaskById(params.data.idTask);

    const plan = await generateTaskPlan(task.title, task.description ?? null);

    return res.status(200).json({
      taskId: task.id,
      title: task.title,
      plan,
    });
  } catch (error) {
    next(error);
  }
};
