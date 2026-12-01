// Browser-side helper for calling our own /api routes. Every write in the UI goes through
// the same JSON API the mobile app will use, then refreshes the server-rendered page.

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly status: number,
  ) {
    super(message);
  }
}

export async function callApi<T = unknown>(url: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      method: init.method ?? (init.body === undefined ? "GET" : "POST"),
      headers: init.body === undefined ? undefined : { "Content-Type": "application/json" },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    });
  } catch {
    throw new ApiError("Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.", "network", 0);
  }
  const data = (await res.json().catch(() => null)) as ({ error?: string; code?: string } & T) | null;
  if (!res.ok) {
    throw new ApiError(data?.error ?? "Có lỗi xảy ra. Thử lại sau.", data?.code ?? "unknown", res.status);
  }
  return data as T;
}
