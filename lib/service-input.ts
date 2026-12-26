export type ServiceInput = { name: string; category: string; durationMinutes: number; priceMinor: number; currency: string; active: boolean; barberIds: string[] };

export function parseServiceInput(form: FormData): ServiceInput | null {
  const string = (key: string) => typeof form.get(key) === "string" ? String(form.get(key)).trim() : "";
  const name = string("name");
  const category = string("category");
  const durationText = string("durationMinutes");
  const priceText = string("priceMinor");
  const currency = string("currency").toUpperCase();
  const barberIds = form.getAll("barberIds");
  if (!name || name.length > 100 || !category || category.length > 80 || !/^\d{1,4}$/.test(durationText) || !/^\d{1,10}$/.test(priceText) || !/^[A-Z]{3}$/.test(currency) || barberIds.length > 100 || barberIds.some((id) => typeof id !== "string" || !/^[A-Za-z0-9_-]{1,100}$/.test(id))) return null;
  const durationMinutes = Number(durationText);
  const priceMinor = Number(priceText);
  if (durationMinutes < 1 || durationMinutes > 1440 || priceMinor > 2147483647) return null;
  return { name, category, durationMinutes, priceMinor, currency, active: form.get("active") === "on", barberIds: [...new Set(barberIds as string[])] };
}
