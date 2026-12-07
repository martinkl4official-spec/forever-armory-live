export async function copyText(value: string): Promise<boolean> {
  if (typeof window === "undefined") return false;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch {
    /* fall through */
  }
  try {
    const area = document.createElement("textarea");
    area.value = value;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.left = "-9999px";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

export function characterLookupUrl(firstName: string, lastName: string, origin = ""): string {
  const first = encodeURIComponent(firstName.trim());
  const last = encodeURIComponent(lastName.trim());
  const base = origin || (typeof window !== "undefined" ? window.location.origin : "");
  return `${base}/lookup?first=${first}&last=${last}`;
}

export function downloadTextFile(filename: string, contents: string, mime = "text/plain") {
  if (typeof window === "undefined") return;
  const blob = new Blob([contents], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
