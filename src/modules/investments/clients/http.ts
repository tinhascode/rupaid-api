export class ExternalApiError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = 'ExternalApiError';
  }
}

export async function fetchJson<T>(
  url: string,
  init: RequestInit & { timeoutMs?: number } = {},
): Promise<T> {
  const { timeoutMs = 10_000, ...requestInit } = init;
  const response = await fetch(url, {
    ...requestInit,
    signal: AbortSignal.timeout(timeoutMs),
  });

  if (!response.ok) {
    throw new ExternalApiError(
      `Request failed with status ${response.status}`,
      response.status,
    );
  }

  return (await response.json()) as T;
}

export async function fetchBuffer(
  url: string,
  init: RequestInit & { timeoutMs?: number } = {},
): Promise<Buffer> {
  const { timeoutMs = 30_000, ...requestInit } = init;
  const response = await fetch(url, {
    ...requestInit,
    signal: AbortSignal.timeout(timeoutMs),
  });

  if (!response.ok) {
    throw new ExternalApiError(
      `Request failed with status ${response.status}`,
      response.status,
    );
  }

  return Buffer.from(await response.arrayBuffer());
}
