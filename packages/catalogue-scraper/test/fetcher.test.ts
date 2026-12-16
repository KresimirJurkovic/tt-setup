import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { Fetcher, HttpError, RobotsDisallowedError, USER_AGENT, type RawFetch } from "../src/lib/fetcher.ts";

function fakeSite(pages: Record<string, { status?: number; body: string }>) {
  const calls: { url: string; at: number; ua: string | undefined }[] = [];
  let clock = 0;
  const rawFetch: RawFetch = async (url, init) => {
    calls.push({ url, at: clock, ua: init.headers["user-agent"] });
    const p = pages[url];
    return { status: p ? (p.status ?? 200) : 404, url, text: async () => (p ? p.body : "not found") };
  };
  return {
    calls,
    rawFetch,
    now: () => clock,
    sleep: async (ms: number) => {
      clock += ms;
    },
  };
}

const tmp = () => mkdtemp(join(tmpdir(), "fetcher-"));

describe("Fetcher", () => {
  it("sends our User-Agent and refuses URLs that robots.txt disallows", async () => {
    const site = fakeSite({
      "https://a.test/robots.txt": { body: "User-agent: *\nDisallow: /private\n" },
      "https://a.test/ok": { body: "hello" },
    });
    const f = new Fetcher({ cacheDir: await tmp(), ...site });
    expect((await f.get("https://a.test/ok")).body).toBe("hello");
    await expect(f.get("https://a.test/private/x")).rejects.toBeInstanceOf(RobotsDisallowedError);
    expect(site.calls.every((c) => c.ua === USER_AGENT)).toBe(true);
    expect(site.calls.map((c) => c.url)).toEqual(["https://a.test/robots.txt", "https://a.test/ok"]);
  });

  it("treats a missing robots.txt as allow-all", async () => {
    const site = fakeSite({ "https://b.test/x": { body: "x" } });
    const f = new Fetcher({ cacheDir: await tmp(), ...site });
    expect((await f.get("https://b.test/x")).status).toBe(200);
  });

  it("waits at least 2 s between requests to the same host", async () => {
    const site = fakeSite({
      "https://c.test/robots.txt": { body: "" },
      "https://c.test/1": { body: "1" },
      "https://c.test/2": { body: "2" },
    });
    const f = new Fetcher({ cacheDir: await tmp(), ...site });
    await Promise.all([f.get("https://c.test/1"), f.get("https://c.test/2")]);
    const times = site.calls.map((c) => c.at);
    for (let i = 1; i < times.length; i++) expect(times[i]! - times[i - 1]!).toBeGreaterThanOrEqual(2000);
  });

  it("serves repeated requests from the disk cache, keeping the original fetch time", async () => {
    const dir = await tmp();
    const site = fakeSite({ "https://d.test/robots.txt": { body: "" }, "https://d.test/p": { body: "page" } });
    const first = await new Fetcher({ cacheDir: dir, ...site }).get("https://d.test/p");
    const second = await new Fetcher({ cacheDir: dir, ...site }).get("https://d.test/p");
    expect(second.fromCache).toBe(true);
    expect(second.fetchedAt).toBe(first.fetchedAt);
    expect(site.calls.filter((c) => c.url === "https://d.test/p")).toHaveLength(1);
  });

  it("throws HttpError for 4xx/5xx and does not cache it", async () => {
    const dir = await tmp();
    const site = fakeSite({ "https://e.test/robots.txt": { body: "" }, "https://e.test/gone": { status: 500, body: "" } });
    const f = new Fetcher({ cacheDir: dir, ...site });
    await expect(f.get("https://e.test/gone")).rejects.toBeInstanceOf(HttpError);
    await expect(f.get("https://e.test/gone")).rejects.toBeInstanceOf(HttpError);
    expect(site.calls.filter((c) => c.url === "https://e.test/gone")).toHaveLength(2);
  });
});
