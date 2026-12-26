import type { Actor, CollectionDef } from './types';

/** Shared fixtures for tests. Not used by the running app. */

export const actor: Actor = { login: 'sample-user', name: 'Sample User' };
export const otherActor: Actor = { login: 'second-user', name: 'Second User' };

export const notesDef: CollectionDef = {
  name: 'notes',
  label: 'Notes',
  idPrefix: 'N',
  fields: [
    { key: 'title', label: 'Title', type: 'text', required: true, maxLength: 20 },
    { key: 'quantity', label: 'Quantity', type: 'number', min: 0 },
    { key: 'date', label: 'Date', type: 'date' },
    { key: 'details', label: 'Details', type: 'longtext' },
  ],
};

export const t0 = new Date('2026-12-25T10:00:00.000Z');
export const t1 = new Date('2026-12-25T11:00:00.000Z');

/** Builds a fake fetch that answers from a queue and records what was asked. */
export function fakeFetch(answers: { status?: number; body?: unknown; headers?: HeadersInit }[]) {
  const calls: { url: string; method: string; body: unknown; headers: Record<string, string> }[] =
    [];
  const queue = [...answers];
  const fetchImpl = async (url: string, init?: RequestInit): Promise<Response> => {
    calls.push({
      url,
      method: init?.method ?? 'GET',
      body: typeof init?.body === 'string' ? JSON.parse(init.body) : undefined,
      headers: (init?.headers ?? {}) as Record<string, string>,
    });
    const next = queue.shift();
    if (!next) throw new Error('fakeFetch: no answer queued');
    return new Response(next.body === undefined ? null : JSON.stringify(next.body), {
      status: next.status ?? 200,
      headers: next.headers,
    });
  };
  return { fetchImpl, calls };
}

/** Builds a fake fetch that answers by the end of the address, in any order. */
export function routedFetch(routes: Record<string, { status?: number; body?: unknown }>) {
  const calls: { url: string; method: string }[] = [];
  const fetchImpl = async (url: string, init?: RequestInit): Promise<Response> => {
    const method = init?.method ?? 'GET';
    calls.push({ url, method });
    const key = Object.keys(routes).find((end) => `${method} ${url}`.endsWith(end));
    const answer = key ? routes[key] : { status: 404, body: { message: 'Not Found' } };
    const status = answer.status ?? 200;
    const text = answer.body === undefined || status === 204 ? null : JSON.stringify(answer.body);
    return new Response(text, { status });
  };
  return { fetchImpl, calls };
}
