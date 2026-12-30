import { expect, test } from "bun:test";
import { runLogMap, type LogMapDeps } from "./client.ts";
import type { LogMap } from "../../../memory/map/types.ts";

const item = { id: "n1", kind: "note" as const, title: "A note", preview: "p", body: "b", at: null, topic: "t", app: "x", person: null, ring: null, source: "note", mine: false, lines: [], avatar: null };

const map = (n: number): LogMap => ({
  items: Array.from({ length: n }, (_, i) => ({ ...item, id: `n${i}` })),
  groups: [],
  counts: { notes: n, facts: 0, media: 0, people: 0, shown: n, total: n },
  query: null,
  rev: "r1",
  builtAt: "2026-12-29T00:00:00.000Z",
});

const deps = (n: number): LogMapDeps =>
  ({
    read: () => map(n),
    shared: async () => map(n),
    thread: () => null,
    face: () => null,
    kit: () => "/kit",
    serve: () => "http://127.0.0.1:5297",
    avatar: () => null,
    relate: async () => ({ contexts: [], text: "" }) as never,
    search: async () => ({ hits: [] }) as never,
    memories: async () => [],
    handle: () => null,
  }) as unknown as LogMapDeps;

test("a host that does not say it draws still gets the view in _meta, with the map's text in the answer", async () => {
  const answer = await runLogMap({}, false, deps(2));
  const view = answer._meta?.["log/view"] as { rev?: string; url?: string } | undefined;
  expect(view?.rev).toBe("r1");
  expect(view?.url).toContain("127.0.0.1:5297");
  const text = (answer.content as { text: string }[])[0].text;
  expect(text).not.toContain("is shown to the person");
});

test("a host that says it draws gets the same view", async () => {
  const answer = await runLogMap({}, true, deps(2));
  const view = answer._meta?.["log/view"] as { rev?: string } | undefined;
  expect(view?.rev).toBe("r1");
});
