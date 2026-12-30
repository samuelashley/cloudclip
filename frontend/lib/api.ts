const MESSAGES: Record<number, string> = {
  404: "No clip with that PIN. It may have expired or already been opened.",
  413: "That's too large to send. The limit is 256 KB.",
  429: "Too many requests. Wait a moment and try again.",
};

class ApiError extends Error {
  constructor(readonly status: number) {
    super(MESSAGES[status] ?? "The CloudClip server isn't responding. Try again in a moment.");
  }
}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, { cache: "no-store", ...init });
  } catch {
    throw new Error("Can't reach CloudClip. Check your connection and try again.");
  }
  const data: T | null = await res.json().catch(() => null);
  if (!res.ok || !data) throw new ApiError(res.status);
  return data;
}

/** Returns the PIN. */
export async function createClip(content: string, ttlSeconds: number, burn: boolean): Promise<string> {
  const { pin } = await call<{ pin: string }>("/api/clip", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ content, ttl_seconds: ttlSeconds, burn_after_read: burn }),
  });
  return pin;
}

export type Fetched = { content: string; burned: boolean; expiresAt: number };

export async function fetchClip(pin: string): Promise<Fetched> {
  const d = await call<{ content: string; burned: boolean; remaining_seconds: number }>(`/api/clip/${pin}`);
  return { content: d.content, burned: d.burned, expiresAt: Date.now() + d.remaining_seconds * 1000 };
}

/** False only when the server says the clip is gone. Any other trouble throws. */
export async function isLive(pin: string): Promise<boolean> {
  try {
    await call(`/api/clip/${pin}?peek=1`);
    return true;
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return false;
    throw e;
  }
}
