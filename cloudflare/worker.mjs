// This is the only upstream. Requests cannot choose a different destination.
export const UPSTREAM_URL = 'https://deals-egypt-rituals.netlify.app';

const HOP_BY_HOP = [
  'connection',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'te',
  'trailer',
  'transfer-encoding',
  'upgrade',
];

function removeHopHeaders(headers) {
  // Connection can also name additional headers that must not be forwarded.
  for (const name of (headers.get('connection') || '').split(',')) {
    if (name.trim()) headers.delete(name.trim());
  }
  for (const name of HOP_BY_HOP) headers.delete(name);
}

function responseHeaders(source) {
  const headers = new Headers(source);
  // Keep cookies separate: Expires values contain commas and cannot be split.
  const cookies =
    typeof source.getSetCookie === 'function' ? source.getSetCookie() : source.getAll('set-cookie');
  headers.delete('set-cookie');
  for (const cookie of cookies) headers.append('set-cookie', cookie);
  removeHopHeaders(headers);
  return headers;
}

export async function proxy(request, fetchUpstream = fetch) {
  const incoming = new URL(request.url);
  if (incoming.protocol !== 'https:') {
    incoming.protocol = 'https:';
    return Response.redirect(incoming.toString(), 308);
  }
  const target = new URL(UPSTREAM_URL);
  // Assign fields instead of resolving a client path that starts with //.
  target.pathname = incoming.pathname;
  target.search = incoming.search;
  const outbound = new Request(target.toString(), request);
  const headers = new Headers(outbound.headers);
  removeHopHeaders(headers);
  headers.delete('host');
  headers.delete('forwarded');
  headers.delete('x-forwarded-for');
  // Let the upstream URL identify the Netlify site. A public Worker hostname
  // in forwarding headers can make the upstream route to an unknown site.
  headers.delete('x-forwarded-host');
  headers.delete('x-forwarded-proto');
  // Preserve Origin and Referer. The app checks Origin against its APP_URL.
  // In particular, an untrusted Origin must never become a trusted one here.
  try {
    const upstream = await fetchUpstream(outbound, {
      headers,
      redirect: 'manual', // Never forward cookies/auth to a redirect destination.
    });
    const resultHeaders = responseHeaders(upstream.headers);
    const location = resultHeaders.get('location');
    if (location) {
      const destination = new URL(location, target);
      if (destination.origin === target.origin) {
        destination.protocol = incoming.protocol;
        destination.host = incoming.host;
        resultHeaders.set('location', destination.toString());
      }
    }
    return new Response(upstream.body, {
      status: upstream.status,
      statusText: upstream.statusText,
      headers: resultHeaders,
    });
  } catch {
    return new Response('The store is temporarily unavailable. Please try again shortly.', {
      status: 502,
      headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' },
    });
  }
}

export default {
  fetch(request) {
    return proxy(request);
  },
};
