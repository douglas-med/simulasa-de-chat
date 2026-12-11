export async function functionErrorMessage(error: unknown, fallback: string) {
  const context = (error as { context?: unknown } | null)?.context;
  if (context instanceof Response) {
    try {
      const body = await context.clone().json();
      if (typeof body?.error === 'string' && body.error) return body.error;
    } catch {
      /* corpo não é JSON */
    }
  }
  const message = error instanceof Error ? error.message : '';
  return message && !/non-2xx/i.test(message) ? message : fallback;
}
