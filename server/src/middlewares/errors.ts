import type { ErrorRequestHandler, RequestHandler } from 'express';
import { ZodError } from 'zod';
import { CompetitionError } from '../services/competition/errors.js';

export const notFound: RequestHandler = (_request, response) => {
  response.status(404).json({ error: { code: 'NOT_FOUND', message: 'Ruta no encontrada.' } });
};

export const handleError: ErrorRequestHandler = (error: unknown, _request, response, next) => {
  if (response.headersSent) {
    next(error);
    return;
  }

  if (error instanceof CompetitionError) {
    response.status(error.status).json({ error: { code: error.code, message: error.message } });
    return;
  }
  if (error instanceof Error && 'status' in error && error.status === 413) {
    response.status(413).json({
      error: { code: 'PAYLOAD_TOO_LARGE', message: 'El archivo supera el tamaño permitido.' },
    });
    return;
  }
  if (
    error instanceof ZodError ||
    (error instanceof SyntaxError && 'status' in error && error.status === 400)
  ) {
    response
      .status(400)
      .json({ error: { code: 'INVALID_INPUT', message: 'Revisa los datos ingresados.' } });
    return;
  }
  if (error instanceof Error && 'code' in error && error.code === 'P2002') {
    response
      .status(409)
      .json({ error: { code: 'DUPLICATE', message: 'Ya existe un registro con esos datos.' } });
    return;
  }
  if (error instanceof Error && 'code' in error && error.code === 'P2025') {
    response.status(404).json({ error: { code: 'NOT_FOUND', message: 'Registro inexistente.' } });
    return;
  }
  console.error(error);
  response
    .status(500)
    .json({ error: { code: 'INTERNAL_ERROR', message: 'Ocurrió un error en el servidor.' } });
};
