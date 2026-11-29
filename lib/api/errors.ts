/**
 * Formato de error de la API (spec 14.1):
 * { "error": { "code", "message", "message_zh", "details" } }
 */
export class ApiError extends Error {
  constructor(
    public code: string,
    message: string,
    public messageZh: string,
    public status: number,
    public details?: unknown
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export function errorResponse(err: unknown): Response {
  if (err instanceof ApiError) {
    return Response.json(
      {
        error: {
          code: err.code,
          message: err.message,
          message_zh: err.messageZh,
          details: err.details
        }
      },
      { status: err.status }
    );
  }
  console.error('[api] unhandled error', err);
  return Response.json(
    {
      error: {
        code: 'INTERNAL',
        message: 'Internal server error.',
        message_zh: '服务器内部错误。',
        details: undefined
      }
    },
    { status: 500 }
  );
}

export const Errors = {
  unauthorized: () =>
    new ApiError(
      'UNAUTHORIZED',
      'You are not authenticated.',
      '未登录。',
      401
    ),
  forbidden: (msg?: string, msgZh?: string) =>
    new ApiError(
      'FORBIDDEN',
      msg || 'You do not have permission for this action.',
      msgZh || '您没有权限执行此操作。',
      403
    ),
  notFound: (what = 'Resource') =>
    new ApiError('NOT_FOUND', `${what} not found.`, `${what} 未找到。`, 404),
  validation: (details?: unknown) =>
    new ApiError('VALIDATION', 'Invalid data.', '数据无效。', 400, details),
  rateLimited: (retryAfterMs: number) =>
    new ApiError(
      'RATE_LIMITED',
      'Too many requests. Try again later.',
      '请求过于频繁，请稍后再试。',
      429,
      { retryAfterMs }
    ),
  internal: () =>
    new ApiError('INTERNAL', 'Internal server error.', '服务器内部错误。', 500)
};
