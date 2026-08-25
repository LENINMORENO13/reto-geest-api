// Extendemos la clase Error nativa de Node.js
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;

  constructor(statusCode: number, code: string, message: string) {
    super(message); // super() llama al constructor de la clase padre (Error) y asigna el mensaje
    this.statusCode = statusCode;
    this.code = code;
    
    // Esto asegura que la traza del error sea limpia y no incluya el constructor
    Error.captureStackTrace(this, this.constructor);
  }
}