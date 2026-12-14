import { NextResponse, type NextRequest } from "next/server";

/** Send visitors without a session cookie to the login page. The backend still validates every request. */
export function middleware(request: NextRequest) {
  const hasSession = request.cookies.has("nc_session");
  const { pathname } = request.nextUrl;
  if (!hasSession && (pathname === "/" || pathname.startsWith("/chat"))) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  if (hasSession && pathname === "/") {
    return NextResponse.redirect(new URL("/chat", request.url));
  }
  return NextResponse.next();
}

export const config = { matcher: ["/", "/chat/:path*"] };
