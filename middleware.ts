import { NextRequest, NextResponse } from "next/server";

// Middleware roda no Edge runtime e não tem acesso ao Prisma/better-sqlite3 (módulo nativo Node).
// Aqui fazemos só uma checagem rápida de presença do cookie de sessão, para UX (redirect imediato).
// A validação real da sessão contra o banco acontece no layout do grupo (app) via getCurrentUser().
const PUBLIC_PATHS = ["/login", "/set-password"];

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const isPublic = PUBLIC_PATHS.some((p) => pathname.startsWith(p));
  const hasSession = req.cookies.has("session");

  if (!isPublic && !hasSession) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  if (isPublic && hasSession && pathname !== "/set-password") {
    const url = req.nextUrl.clone();
    url.pathname = "/dashboard";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api).*)"],
};
