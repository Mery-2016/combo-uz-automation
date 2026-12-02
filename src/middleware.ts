import { jwtVerify } from 'jose';
import { NextResponse, type NextRequest } from 'next/server';
import { ADMIN_SESSION_COOKIE, getAdminRouteSlug } from '@/lib/auth-constants';

function getSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET || 'dev-fallback-jwt-secret-key-at-least-32-chars';
  return new TextEncoder().encode(secret);
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const adminSlug = getAdminRouteSlug();
  const adminPrefix = `/${adminSlug}`;

  const isHiddenAdminPath = pathname === adminPrefix || pathname.startsWith(`${adminPrefix}/`);
  const isAdminApiPath = pathname.startsWith('/api/admin/');

  if (isHiddenAdminPath) {
    const isLoginPage = pathname === `${adminPrefix}/login`;
    const token = req.cookies.get(ADMIN_SESSION_COOKIE)?.value;

    let isAuthenticated = false;
    if (token) {
      try {
        await jwtVerify(token, getSecret());
        isAuthenticated = true;
      } catch {
        isAuthenticated = false;
      }
    }

    if (!isLoginPage && !isAuthenticated) {
      const loginUrl = req.nextUrl.clone();
      loginUrl.pathname = `${adminPrefix}/login`;
      const res = NextResponse.redirect(loginUrl);
      res.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
      return res;
    }

    if (isLoginPage && isAuthenticated) {
      const dashboardUrl = req.nextUrl.clone();
      dashboardUrl.pathname = adminPrefix;
      const res = NextResponse.redirect(dashboardUrl);
      res.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
      return res;
    }

    const res = NextResponse.next();
    res.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
    return res;
  }

  if (isAdminApiPath) {
    const res = NextResponse.next();
    res.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
    return res;
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|images/).*)'],
};
