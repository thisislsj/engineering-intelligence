export async function api<T>(
  path: string,
  method = "GET",
  body?: unknown,
): Promise<T> {
  const response = await fetch(path, {
    method,
    credentials: "include",
    headers: body ? { "Content-Type": "application/json" } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message ?? "Request failed");
  return data;
}
export function Notice({ error }: { error: unknown }) {
  return error ? (
    <div className="notice" role="alert">
      {error instanceof Error ? error.message : "Something went wrong"}
    </div>
  ) : null;
}
