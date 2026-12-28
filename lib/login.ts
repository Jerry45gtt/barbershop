import type { Role } from "@prisma/client";
import { compare } from "bcryptjs";
import { NextResponse } from "next/server";
import { roleOrigin, newSessionToken, SESSION_COOKIE, SESSION_SECONDS, tokenHash } from "./auth";
import { prisma } from "./prisma";

const dummyHash = "$2b$12$L7OY.o2JAomO4mjRyHBbdeztt6VzrQCSJDmaZZqgz4Q997FFU1CsW";

export async function loginForRole(request: Request, role: Role) {
  const origin = roleOrigin(role);
  const destination = role === "ADMIN" ? "/admin" : "/barber";
  if (!origin) return new Response("Авторизация пока не настроена.", { status: 503 });
  if (request.headers.get("origin") !== origin) return new Response("Недопустимый источник запроса.", { status: 403 });
  const length = Number(request.headers.get("content-length"));
  if (!Number.isSafeInteger(length) || length <= 0 || length > 4096 || !request.headers.get("content-type")?.startsWith("application/x-www-form-urlencoded")) return new Response("Некорректный запрос.", { status: 400 });
  const body = await request.text();
  if (Buffer.byteLength(body, "utf8") > 4096) return new Response("Некорректный запрос.", { status: 400 });
  const form = new URLSearchParams(body);
  const email = (form.get("email") ?? "").trim().toLowerCase();
  const password = form.get("password") ?? "";
  const redirect = (status: string) => NextResponse.redirect(new URL(`${destination}?status=${status}`, origin), 303);
  if (!email || email.length > 254 || !password || Buffer.byteLength(password, "utf8") > 72) return redirect("invalid");
  try {
    const key = tokenHash(email);
    const attempts = await prisma.$queryRaw<{ count: number }[]>`
      INSERT INTO "LoginAttempt" ("key", "count", "windowStartedAt") VALUES (${key}, 1, NOW())
      ON CONFLICT ("key") DO UPDATE SET
        "count" = CASE WHEN "LoginAttempt"."windowStartedAt" <= NOW() - INTERVAL '15 minutes' THEN 1 ELSE "LoginAttempt"."count" + 1 END,
        "windowStartedAt" = CASE WHEN "LoginAttempt"."windowStartedAt" <= NOW() - INTERVAL '15 minutes' THEN NOW() ELSE "LoginAttempt"."windowStartedAt" END
      RETURNING "count"`;
    if (attempts[0].count > 5) return redirect("limited");
    const user = await prisma.user.findUnique({ where: { email }, select: { id: true, role: true, passwordHash: true } });
    const valid = await compare(password, user?.passwordHash ?? dummyHash);
    if (!user || !user.passwordHash || user.role !== role || !valid) return redirect("invalid");
    const token = newSessionToken();
    const expiresAt = new Date(Date.now() + SESSION_SECONDS * 1000);
    await prisma.session.create({ data: { tokenHash: tokenHash(token), userId: user.id, expiresAt } });
    const response = NextResponse.redirect(new URL(destination, origin), 303);
    response.cookies.set(SESSION_COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: SESSION_SECONDS });
    return response;
  } catch (error) {
    console.error("Role login failed", error instanceof Error ? error.name : "unknown error");
    return redirect("unavailable");
  }
}
