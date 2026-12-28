const idPattern = /^[A-Za-z0-9_-]{1,100}$/;
const utcInstant = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

export function parseBookingInstant(value: unknown) {
  if (typeof value !== "string" || !utcInstant.test(value)) return null;
  const time = new Date(value);
  return Number.isFinite(time.getTime()) && time.toISOString() === value ? time : null;
}

export function parseBookingSlot(value: unknown) {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  const { barberId, serviceId, startsAt } = value as Record<string, unknown>;
  if (typeof barberId !== "string" || !idPattern.test(barberId)) return null;
  if (typeof serviceId !== "string" || !idPattern.test(serviceId)) return null;
  const time = parseBookingInstant(startsAt);
  return time ? { barberId, serviceId, startsAt: time } : null;
}

export function parseBookingRequest(value: unknown) {
  const slot = parseBookingSlot(value);
  if (!slot) return null;
  const { name, phone } = value as Record<string, unknown>;
  if (typeof name !== "string" || typeof phone !== "string") return null;
  const cleanName = name.trim();
  const cleanPhone = phone.replace(/[\s()-]/g, "");
  if (cleanName.length === 0 || cleanName.length > 100 || /[\x00-\x1f\x7f]/.test(cleanName)) return null;
  if (phone.length > 40 || !/^\+?\d{7,15}$/.test(cleanPhone)) return null;

  return { ...slot, contact: { name: cleanName, phone: cleanPhone } };
}
