/* Tiny helpers to remember scores on this device (the browser can refuse storage, so every call is wrapped). */
export function readJson<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(key)
    return v ? (JSON.parse(v) as T) : fallback
  } catch {
    return fallback
  }
}
export function writeJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* storage is blocked: the score just is not remembered */
  }
}