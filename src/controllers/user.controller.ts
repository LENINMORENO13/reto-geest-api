import { Request, Response, NextFunction } from "express";
import { AppError } from "../utils/appError.js";
import { createUserSchema } from "../schemas/user.schema.js";
import * as userService from "../services/user.service.js";

export const createUser = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const parsed = createUserSchema.safeParse(req.body);

    if (!parsed.success) {
      const details = parsed.error.issues
        .map((issue) =>
          issue.path.length > 0
            ? `${issue.path.join(".")}: ${issue.message}`
            : issue.message,
        )
        .join("; ");

      throw new AppError(400, "VALIDATION_ERROR", details);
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
