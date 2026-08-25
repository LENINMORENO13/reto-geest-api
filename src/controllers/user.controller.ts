import { Request, Response, NextFunction } from "express";
import { AppError } from "../utils/appError.js";
import { createUserSchema, idUserParamsSchema } from "../schemas/user.schema.js";
import * as userService from "../services/user.service.js";

const formatIssues = (
  issues: { path: PropertyKey[]; message: string }[],
) =>
  issues
    .map((issue) =>
      issue.path.length > 0
        ? `${issue.path.map(String).join(".")}: ${issue.message}`
        : issue.message,
    )
    .join("; ");

export const createUser = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const parsed = createUserSchema.safeParse(req.body);

    if (!parsed.success) {
      throw new AppError(400, "VALIDATION_ERROR", formatIssues(parsed.error.issues));
    }

    const user = await userService.createUser(parsed.data);

    return res.status(201).json(user);
  } catch (error) {
    next(error);
  }
};

export const getUsers = async (
  _req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const users = await userService.getUsers();

    return res.status(200).json(users);
  } catch (error) {
    next(error);
  }
};

export const getUserTasks = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const params = idUserParamsSchema.safeParse(req.params);

    if (!params.success) {
      throw new AppError(
        400,
        "VALIDATION_ERROR",
        formatIssues(params.error.issues),
      );
    }

    const assignments = await userService.getUserTasks(params.data.idUser);

    return res.status(200).json(assignments);
  } catch (error) {
    next(error);
  }
};
