async function request<T>(
  action: string,
  data?: Record<string, string>,
  signal?: AbortSignal,
) {
  const response = await fetch(
    "/api/auth/upgrade/" + action,
    data
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        }
      : { cache: "no-store", signal },
  );
  if (response.status === 401) return null;
  if (!response.ok)
    throw new Error(
      response.status >= 500
        ? "We couldn’t complete that request. Please try again."
        : response.status === 429
        ? "Please wait a minute before trying again."
        : response.status === 409
        ? "This email is unavailable. Try another address or contact support."
        : action === "confirm"
        ? "That code is incorrect. Enter the latest eight-digit code."
        : "Check your details and try again.",
    );
  return (await response.json()) as T;
}

export type UpgradeStatus = { email: string | null; sentAt: string | null };
export const getUpgradeStatus = (signal: AbortSignal) =>
  request<UpgradeStatus>("status", undefined, signal);
export const sendUpgradeCode = (email: string) =>
  request<{ email: string; sentAt: string }>("send", { email });
export const confirmUpgradeCode = (code: string) =>
  request<{ ok: true }>("confirm", { code });
