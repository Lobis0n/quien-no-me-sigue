export type AppErrorCode =
  | 'INVALID_ZIP'
  | 'ENCRYPTED_ZIP'
  | 'UNSUPPORTED_COMPRESSION'
  | 'UNSUPPORTED_BROWSER'
  | 'INVALID_JSON'
  | 'MISSING_FOLLOWERS'
  | 'MISSING_FOLLOWING'
  | 'MISSING_BOTH';

/** Error con un mensaje pensado para mostrarle a la persona usuaria. */
export class AppError extends Error {
  constructor(
    readonly code: AppErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'AppError';
  }
}
