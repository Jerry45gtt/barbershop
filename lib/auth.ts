import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { prisma } from "./prisma";

export const SESSION_COOKIE = "brava_session";
export const SESSION_SECONDS = 8 * 60 * 60;
export const tokenHash = (value: string) => createHash("sha256").update(value).digest("hex");
export const newSessionToken = () => randomBytes(32).toString("base64url");

export function authOrigin(): string | null {
  if (process.env.ADMIN_AUTH_ENABLED !== "true" || !process.env.APP_ORIGIN) return null;
  try {
    const url = new URL(process.env.APP_ORIGIN);
    if (url.username || url.password || url.pathname !== "/" || url.search || url.hash) return null;
    if (process.env.NODE_ENV === "production" && url.protocol !== "https:") return null;
    if (!["http:", "https:"].includes(url.protocol)) return null;
    return url.origin;
  } catch { return null; }
}

export async function currentAdmin() {
  if (!authOrigin()) return null;
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
  const session = await prisma.session.findUnique({ where: { tokenHash: tokenHash(token) }, select: { expiresAt: true, user: { select: { id: true, email: true, role: true } } } });
  return session && session.expiresAt > new Date() && session.user.role === "ADMIN" ? session.user : null;
}
