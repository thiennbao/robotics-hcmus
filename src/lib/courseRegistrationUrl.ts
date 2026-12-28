const defaultRegistrationUrl = "https://docs.google.com/forms/d/e/1FAIpQLSejxQEsSpp52HE308tP7dV4GGPBElm6J8bV8289iT8xEu10_Q/viewform";

export function normalizeCourseRegistrationUrl(value: unknown): string | null | undefined {
  if (value === null) return null;
  if (typeof value !== "string") return undefined;
  const url = value.trim();
  if (!url) return null;
  if (url.length > 2048) return undefined;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:" ? url : undefined;
  } catch {
    return undefined;
  }
}

export function courseRegistrationUrl(url: string | null | undefined): string {
  return normalizeCourseRegistrationUrl(url) || defaultRegistrationUrl;
}
