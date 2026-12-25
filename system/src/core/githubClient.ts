/** A thin wrapper around GitHub's API. It knows nothing about records. */

export type FetchLike = (url: string, init?: RequestInit) => Promise<Response>;

export class GitHubError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = 'GitHubError';
    this.status = status;
  }
}

export interface GitHubClient {
  rest<T>(method: string, path: string, body?: unknown): Promise<T>;
  graphql<T>(query: string, variables: Record<string, unknown>): Promise<T>;
}

/** Turns a failed response into a sentence a non-engineer can act on. */
export function describeFailure(status: number, rateLimited: boolean, detail: string): string {
  if (status === 401) return 'GitHub did not accept this access key. Check it or create a new one.';
  if (status === 403 && rateLimited) {
    return "GitHub's hourly request limit is reached. Wait a few minutes and try again.";
  }
  if (status === 403) return 'This access key is not allowed to do that.';
  if (status === 404) return 'Not found, or this access key has no access to it.';
  if (status === 409 || status === 422) return detail || 'GitHub rejected the change.';
  if (status >= 500) return 'GitHub is having trouble right now. Try again shortly.';
  return detail || `GitHub answered with status ${status}.`;
}

async function readDetail(response: Response): Promise<string> {
  try {
    const body: unknown = await response.json();
    const message = (body as { message?: unknown }).message;
    return typeof message === 'string' ? message : '';
  } catch {
    return '';
  }
}

async function send(
  fetchImpl: FetchLike,
  token: string,
  url: string,
  method: string,
  body?: unknown,
): Promise<Response> {
  let response: Response;
  try {
    response = await fetchImpl(url, {
      method,
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token}`,
        'X-GitHub-Api-Version': '2022-11-28',
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: 'no-store',
    });
  } catch {
    throw new GitHubError(0, 'Could not reach GitHub. Check your internet connection.');
  }
  if (response.ok) return response;
  const rateLimited = response.headers.get('x-ratelimit-remaining') === '0';
  const detail = await readDetail(response);
  throw new GitHubError(response.status, describeFailure(response.status, rateLimited, detail));
}

export function createGitHubClient(
  token: string,
  fetchImpl: FetchLike = (url, init) => fetch(url, init),
  baseUrl = 'https://api.github.com',
): GitHubClient {
  return {
    async rest<T>(method: string, path: string, body?: unknown): Promise<T> {
      const response = await send(fetchImpl, token, `${baseUrl}${path}`, method, body);
      return (response.status === 204 ? undefined : await response.json()) as T;
    },

    async graphql<T>(query: string, variables: Record<string, unknown>): Promise<T> {
      const response = await send(fetchImpl, token, `${baseUrl}/graphql`, 'POST', {
        query,
        variables,
      });
      const payload = (await response.json()) as { data?: T; errors?: { message: string }[] };
      if (payload.errors?.length || payload.data === undefined) {
        const message = payload.errors?.[0]?.message ?? 'GitHub returned no data.';
        const missing = /could not resolve/i.test(message);
        throw new GitHubError(
          missing ? 404 : 400,
          describeFailure(missing ? 404 : 400, false, message),
        );
      }
      return payload.data;
    },
  };
}
