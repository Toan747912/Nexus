import "server-only";

export function logServerError(
  moduleName: string,
  action: string,
  userId: string,
  error: unknown
) {
  const detail = error instanceof Error ? `${error.name}: ${error.message}` : "Unknown error";
  console.error(`[${moduleName}] - [${action}] - [${userId}] - [${detail}]`);
}
