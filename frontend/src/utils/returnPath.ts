/** Where to go next. Only pages inside the app are allowed. */
export function safePath(value: unknown): string | null {
  return typeof value === "string" &&
    value.startsWith("/") &&
    !value.startsWith("//")
    ? value
    : null;
}
