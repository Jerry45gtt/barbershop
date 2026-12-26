import { IANAZone } from "luxon";

export type BarberInput = { name: string; slug: string; description: string; photoUrl: string | null; timezone: string; sortOrder: number; active: boolean; telegramId: string | null; userId: string | null };

export function parseBarberInput(form: FormData): BarberInput | null {
  const text = (key: string) => typeof form.get(key) === "string" ? String(form.get(key)).trim() : "";
  const name = text("name");
  const slug = text("slug").toLowerCase();
  const description = text("description");
  const photoUrl = text("photoUrl");
  const timezone = text("timezone");
  const sortText = text("sortOrder");
  const telegramId = text("telegramId");
  const userId = text("userId");
  if (!name || name.length > 100 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 100 || description.length > 2000 || !IANAZone.isValidZone(timezone) || !/^\d{1,10}$/.test(sortText) || Number(sortText) > 2147483647 || (telegramId && !/^[1-9]\d{0,19}$/.test(telegramId)) || (userId && !/^[A-Za-z0-9_-]{1,100}$/.test(userId))) return null;
  if (photoUrl) {
    try { const url = new URL(photoUrl); if (url.protocol !== "https:" || url.username || url.password || photoUrl.length > 2048) return null; }
    catch { return null; }
  }
  return { name, slug, description, photoUrl: photoUrl || null, timezone, sortOrder: Number(sortText), active: form.get("active") === "on", telegramId: telegramId || null, userId: userId || null };
}
