import { Request, Response, NextFunction } from "express";
import { AppError } from "../utils/appError.js";

// Un middleware de error en Express SIEMPRE debe tener 4 parámetros (err, req, res, next).
// Express usa la cantidad de parámetros para saber que esta función maneja errores.
export const errorHandler = (
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  // Si el error es una instancia de nuestra clase personalizada, lo formateamos como pide el reto
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
      },
    });
  }

  // Si es un error inesperado (ej. se cayó la base de datos, error de sintaxis, etc.)
  console.error("Error no controlado:", err);

  return res.status(500).json({
    error: {
      code: "INTERNAL_SERVER_ERROR",
      message: "Ocurrió un error inesperado en el servidor.",
    },
  });
};
