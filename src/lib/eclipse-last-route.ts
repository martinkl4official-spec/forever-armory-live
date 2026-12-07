const KEY = "fa-eclipse-last-route";

export function rememberEclipseRoute(pathname: string) {
  if (typeof window === "undefined") return;
  if (!pathname.startsWith("/app") && pathname !== "/lookup") return;
  try {
    window.localStorage.setItem(KEY, pathname);
  } catch {
    /* private mode */
  }
}

export function loadLastEclipseRoute(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const v = window.localStorage.getItem(KEY);
    return v && (v.startsWith("/app") || v === "/lookup") ? v : null;
  } catch {
    return null;
  }
}
