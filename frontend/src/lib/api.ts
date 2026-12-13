export type UserRole = "SCHOOL_ADMIN" | "TEACHER" | "STUDENT";

export const ROLE_COOKIE_KEY = "scl_active_role";

export function getStoredActiveRole(): UserRole | null {
  if (typeof window === "undefined") return null;
  const val = localStorage.getItem(ROLE_COOKIE_KEY);
  if (val === "SCHOOL_ADMIN" || val === "TEACHER" || val === "STUDENT") {
    return val;
  }
  return null;
}

export function setStoredActiveRole(role: UserRole): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(ROLE_COOKIE_KEY, role);
  document.cookie = `${ROLE_COOKIE_KEY}=${role}; path=/; max-age=${60 * 60 * 24 * 7}; SameSite=Lax`;
}

export function clearStoredActiveRole(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(ROLE_COOKIE_KEY);
  document.cookie = `${ROLE_COOKIE_KEY}=; path=/; max-age=0`;
}

export class ApiError extends Error {
  status: number;
  details?: unknown;

  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const activeRole = getStoredActiveRole();
  const headers = new Headers(options.headers);

  if (!headers.has("Content-Type") && options.body && typeof options.body === "string") {
    headers.set("Content-Type", "application/json");
  }
  if (activeRole && !headers.has("X-Active-Role")) {
    headers.set("X-Active-Role", activeRole);
  }

  const res = await fetch(`/api/proxy/v1${path}`, {
    ...options,
    headers,
  });

  const json = await res.json().catch(() => ({
    success: false,
    message: `Request failed with status ${res.status}`,
  }));

  if (!res.ok || json.success === false) {
    throw new ApiError(
      json.message || "Something went wrong",
      res.status,
      json.details
    );
  }

  return json.data as T;
}
