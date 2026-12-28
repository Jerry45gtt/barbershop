import type { Role } from "@prisma/client";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { roleOrigin, SESSION_COOKIE, tokenHash } from "./auth";
import { prisma } from "./prisma";

export async function logoutForRole(request: Request, role: Role) {
  const origin = roleOrigin(role);
  if (!origin) return new Response("Авторизация пока не настроена.", { status: 503 });
  if (request.headers.get("origin") !== origin) return new Response("Недопустимый источник запроса.", { status: 403 });
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (token && /^[A-Za-z0-9_-]{43}$/.test(token)) {
    try { await prisma.session.deleteMany({ where: { tokenHash: tokenHash(token) } }); }
    catch { return new Response("Не удалось завершить сеанс. Попробуйте ещё раз.", { status: 503 }); }
  }
  const response = NextResponse.redirect(new URL(role === "ADMIN" ? "/admin" : "/barber", origin), 303);
  response.cookies.set(SESSION_COOKIE, "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 0 });
  return response;
}
