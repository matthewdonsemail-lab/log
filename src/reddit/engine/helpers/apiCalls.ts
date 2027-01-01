import { Session } from "wreq-js";
import type { RedditApiCall } from "../types.ts";

const MAX_BODY = 20000;
const REPLY_HEADERS = ["content-type", "retry-after", "x-ratelimit-remaining", "cf-mitigated"];

function sentOf(body: unknown): string | null {
  if (typeof body === "string") return body;
  return body instanceof URLSearchParams ? body.toString() : null;
}

export function traceRedditCalls(): { calls: RedditApiCall[]; stop: () => void } {
  const calls: RedditApiCall[] = [];
  const original = Session.prototype.fetch;
  Session.prototype.fetch = async function (this: Session, ...args: Parameters<Session["fetch"]>) {
    const [input, init] = args;
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    const startedAt = Date.now();
    const began = performance.now();
    const call: RedditApiCall = { url, method: init?.method ?? "GET", startedAt, ms: 0, sent: sentOf(init?.body), sentHeaders: [...new Headers(init?.headers as Record<string, string> | undefined).keys()], headers: {} };
    try {
      const response = await original.apply(this, args);
      call.ms = performance.now() - began;
      call.status = response.status;
      for (const name of REPLY_HEADERS) {
        const value = response.headers.get(name);
        if (value !== null) call.headers[name] = value;
      }
      if (response.status >= 400) {
        const body = await response.clone().text().catch(() => null);
        if (body !== null && body.length <= MAX_BODY) call.body = body;
      }
      return response;
    } catch (error) {
      call.ms = performance.now() - began;
      call.error = error instanceof Error ? error.name : "Error";
      throw error;
    } finally {
      calls.push(call);
    }
  };
  return { calls, stop: () => { Session.prototype.fetch = original; } };
}
