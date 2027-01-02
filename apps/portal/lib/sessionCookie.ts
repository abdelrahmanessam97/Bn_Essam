export const PORTAL_SESSION_COOKIE = "portal_session";

export function persistPortalSession(active: boolean) {
  if (typeof document === "undefined") return;
  if (active) {
    document.cookie = `${PORTAL_SESSION_COOKIE}=1;path=/;max-age=604800;samesite=lax`;
    return;
  }
  document.cookie = `${PORTAL_SESSION_COOKIE}=;path=/;max-age=0;samesite=lax`;
}
