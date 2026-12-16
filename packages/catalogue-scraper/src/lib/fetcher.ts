import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import robotsParser from "robots-parser";

export const USER_AGENT = "tt-setup-catalogue/0.1 (+https://github.com/KresimirJurkovic/tt-setup)";
/** At most one request every 2 s per host (D-029). */
export const MIN_INTERVAL_MS = 2000;

export interface FetchedPage {
  url: string;
  /** URL after redirects. */
  finalUrl: string;
  status: number;
  body: string;
  /** When the response was actually fetched from the site (a cache hit keeps the original time). */
  fetchedAt: string;
  fromCache: boolean;
}

export class RobotsDisallowedError extends Error {
  constructor(public readonly url: string) {
    super(`robots.txt disallows ${url}`);
  }
}

export class HttpError extends Error {
  constructor(
    public readonly url: string,
    public readonly status: number,
  ) {
    super(`HTTP ${status} for ${url}`);
  }
}

export type RawFetch = (url: string, init: { headers: Record<string, string>; method?: string; body?: string }) => Promise<{
  status: number;
  url: string;
  text(): Promise<string>;
}>;

export interface FetcherOptions {
  cacheDir: string;
  rawFetch: RawFetch;
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
  minIntervalMs?: number;
  /** Ignore cached responses (still writes the cache). */
  refresh?: boolean;
}

interface CacheEntry {
  url: string;
  finalUrl: string;
  status: number;
  fetchedAt: string;
  body: string;
}

/**
 * Polite HTTP client: checks robots.txt, keeps one request per host every 2 s,
 * and caches raw responses on disk so re-runs don't refetch.
 */
export class Fetcher {
  private readonly lastRequest = new Map<string, number>();
  private readonly robots = new Map<string, Promise<ReturnType<typeof robotsParser>>>();
  private readonly hostQueues = new Map<string, Promise<unknown>>();
  private readonly now: () => number;
  private readonly sleep: (ms: number) => Promise<void>;
  private readonly minInterval: number;
  public networkRequests = 0;

  constructor(private readonly opts: FetcherOptions) {
    this.now = opts.now ?? Date.now;
    this.sleep = opts.sleep ?? ((ms) => new Promise((r) => setTimeout(r, ms)));
    this.minInterval = opts.minIntervalMs ?? MIN_INTERVAL_MS;
  }

  /** GET a page. Throws RobotsDisallowedError or HttpError (status >= 400). */
  async get(url: string): Promise<FetchedPage> {
    return this.request(url);
  }

  /** POST with a body (used only for public JSON endpoints a page itself calls). */
  async post(url: string, body: string, contentType = "application/json"): Promise<FetchedPage> {
    return this.request(url, { method: "POST", body, contentType });
  }

  private async request(url: string, post?: { method: "POST"; body: string; contentType: string }): Promise<FetchedPage> {
    const cacheKey = post ? `${url}\n${post.body}` : url;
    const cached = this.opts.refresh ? null : await this.readCache(cacheKey);
    if (cached) return { ...cached, fromCache: true };

    if (!(await this.isAllowed(url))) throw new RobotsDisallowedError(url);

    const res = await this.throttled(new URL(url).host, () =>
      this.opts.rawFetch(url, {
        headers: {
          "user-agent": USER_AGENT,
          accept: post ? "application/json" : "text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8",
          "accept-language": "en,de;q=0.8",
          ...(post ? { "content-type": post.contentType } : {}),
        },
        ...(post ? { method: post.method, body: post.body } : {}),
      }),
    );
    const body = await res.text();
    const entry: CacheEntry = {
      url,
      finalUrl: res.url || url,
      status: res.status,
      fetchedAt: new Date(this.now()).toISOString(),
      body,
    };
    if (res.status >= 400) throw new HttpError(url, res.status);
    await this.writeCache(cacheKey, entry);
    return { ...entry, fromCache: false };
  }

  async isAllowed(url: string): Promise<boolean> {
    const u = new URL(url);
    if (u.pathname === "/robots.txt") return true;
    let p = this.robots.get(u.origin);
    if (!p) {
      p = this.loadRobots(u.origin);
      this.robots.set(u.origin, p);
    }
    const robots = await p;
    return robots.isAllowed(url, USER_AGENT) ?? true;
  }

  private async loadRobots(origin: string) {
    const robotsUrl = `${origin}/robots.txt`;
    let text = "";
    try {
      const page = await this.get(robotsUrl);
      text = page.status === 200 ? page.body : "";
    } catch (e) {
      // 4xx = no robots.txt = everything allowed. Anything else is a real failure.
      if (!(e instanceof HttpError && e.status >= 400 && e.status < 500)) throw e;
    }
    return robotsParser(robotsUrl, text);
  }

  /** Runs requests to one host one after another, at least minInterval apart. */
  private throttled<T>(host: string, fn: () => Promise<T>): Promise<T> {
    const prev = this.hostQueues.get(host) ?? Promise.resolve();
    const next = prev.then(async () => {
      const last = this.lastRequest.get(host);
      if (last !== undefined) {
        const wait = last + this.minInterval - this.now();
        if (wait > 0) await this.sleep(wait);
      }
      this.lastRequest.set(host, this.now());
      this.networkRequests++;
      return fn();
    });
    this.hostQueues.set(
      host,
      next.catch(() => undefined),
    );
    return next;
  }

  private cachePath(key: string) {
    const h = createHash("sha256").update(key).digest("hex");
    return join(this.opts.cacheDir, h.slice(0, 2), `${h}.json`);
  }

  private async readCache(key: string): Promise<CacheEntry | null> {
    try {
      return JSON.parse(await readFile(this.cachePath(key), "utf8")) as CacheEntry;
    } catch {
      return null;
    }
  }

  private async writeCache(key: string, entry: CacheEntry) {
    const p = this.cachePath(key);
    await mkdir(join(p, ".."), { recursive: true });
    await writeFile(p, JSON.stringify(entry));
  }
}
