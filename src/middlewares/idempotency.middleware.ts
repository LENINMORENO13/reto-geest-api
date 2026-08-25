import { Request, Response, NextFunction } from 'express';
import { createHash } from 'node:crypto';
import type { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';

export const idempotencyMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const key = req.get('idempotency-key');

  if (!key) {
    return next();
  }

  try {
    const record = await prisma.idempotencyRecord.findUnique({
      where: { key },
    });

    if (record) {
      return res.status(record.statusCode).json(record.responseBody);
    }

    const originalJson = res.json.bind(res);

    res.json = (body?: unknown) => {
      const requestBodyHash = createHash('sha256')
        .update(JSON.stringify(req.body ?? null))
        .digest('hex');

      void prisma.idempotencyRecord
        .create({
          data: {
            key,
            requestPath: req.originalUrl,
            requestBodyHash,
            statusCode: res.statusCode,
            responseBody: body as Prisma.InputJsonValue,
          },
        })
        .catch((error: any) => {
          console.error(
            `No se pudo guardar el registro de idempotencia para la key '${key}':`,
            error
          );
        });

      return originalJson(body);
    };

    return next();
  } catch (error) {
    next(error);
  }
};
