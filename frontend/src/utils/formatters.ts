export function safeHttpUrl(raw?: string): string | undefined {
  if (!raw) return undefined;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "https:" || parsed.protocol === "http:"
      ? parsed.toString()
      : undefined;
  } catch {
    return undefined;
  }
}

export function formatHostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export function initialsOf(name: string, fallback = "S"): string {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || fallback
  );
}


/** WhatsApp needs a country code, so bare 10-digit numbers get India's. */
export function whatsappUrl(phone: string, message: string): string {
  const digits = phone.replace(/\D/g, "").replace(/^0+/, "");
  const number =
    digits.length === 10 && !phone.trim().startsWith("+")
      ? `91${digits}`
      : digits;
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}