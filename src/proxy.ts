import { NextResponse, type NextRequest } from 'next/server';
import { ACCESS_COOKIE, ACCESS_KEY_PARAM, ACCESS_MAX_AGE, siteAccess } from '@/lib/site-lock';

/**
 * Hides the whole app behind the access link (see site-lock.ts): pages, /graphql, the manifest and the
 * offline page all answer 404 to a browser that has not opened `/?key=<POS_ACCESS_KEY>`. Search engines
 * are told never to list anything.
 */
export async function proxy(request: NextRequest) {
  const access = await siteAccess(
    { key: request.nextUrl.searchParams.get(ACCESS_KEY_PARAM), cookie: request.cookies.get(ACCESS_COOKIE)?.value },
    { accessKey: process.env.POS_ACCESS_KEY, production: process.env.NODE_ENV === 'production' },
  );

  let response: NextResponse;
  if (access.kind === 'notFound') {
    // A path no page uses: Next answers its plain 404 page, with status 404.
    response = NextResponse.rewrite(new URL('/__not-found', request.url));
    response.headers.set('Cache-Control', 'no-store');
  } else if (access.kind === 'unlock') {
    const url = request.nextUrl.clone();
    url.searchParams.delete(ACCESS_KEY_PARAM);
    response = NextResponse.redirect(url, 303);
    response.cookies.set(ACCESS_COOKIE, access.token, {
      httpOnly: true,
      secure: request.nextUrl.protocol === 'https:',
      sameSite: 'lax',
      path: '/',
      maxAge: ACCESS_MAX_AGE,
    });
    // The address with the key must not travel on to another site or sit in a cache.
    response.headers.set('Referrer-Policy', 'no-referrer');
    response.headers.set('Cache-Control', 'no-store');
  } else {
    response = NextResponse.next();
  }
  response.headers.set('X-Robots-Tag', 'noindex, nofollow');
  return response;
}

export const config = {
  // Everything except the built files, the icons, the service worker and robots.txt (none of them shows the app).
  matcher: ['/((?!_next/static|_next/image|sw\\.js$|robots\\.txt$|[\\w-]+\\.png$).*)'],
};
