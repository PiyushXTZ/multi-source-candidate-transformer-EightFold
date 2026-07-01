export function normalizePhoneE164(phone: string): string {
  const digits = phone.replace(/[^\d+]/g, "");
  if (digits.startsWith("+")) return digits;
  if (digits.length === 10) return `+1${digits}`;
  return `+${digits}`;
}

export function normalizeDateYYYYMM(dateStr: string): string {
  const clean = dateStr.trim();
  if (/^\d{4}-\d{2}$/.test(clean)) return clean;
  if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) return clean.slice(0, 7);

  const date = new Date(clean);
  if (!isNaN(date.getTime())) {
    const yyyy = date.getUTCFullYear();
    const mm = String(date.getUTCMonth() + 1).padStart(2, "0");
    return `${yyyy}-${mm}`;
  }
  return dateStr;
}

export function normalizeCountryISO2(country: string): string {
  const c = country.trim().toLowerCase();
  if (c === "united states" || c === "usa" || c === "us") return "US";
  if (c === "india" || c === "in") return "IN";
  if (c === "united kingdom" || c === "uk" || c === "gb") return "GB";
  if (c === "canada" || c === "ca") return "CA";
  return country.toUpperCase().slice(0, 2);
}

export function applyNormalization(value: unknown, normalize: string | undefined): unknown {
  if (!normalize) return value;

  if (normalize === "E164") {
    if (Array.isArray(value)) return value.map(v => typeof v === "string" ? normalizePhoneE164(v) : v);
    if (typeof value === "string") return normalizePhoneE164(value);
    return value;
  }

  if (normalize === "date") {
    if (Array.isArray(value)) return value.map(v => typeof v === "string" ? normalizeDateYYYYMM(v) : v);
    if (typeof value === "string") return normalizeDateYYYYMM(value);
    return value;
  }

  if (normalize === "ISO2") {
    if (Array.isArray(value)) return value.map(v => typeof v === "string" ? normalizeCountryISO2(v) : v);
    if (typeof value === "string") return normalizeCountryISO2(value);
    return value;
  }

  return value;
}
