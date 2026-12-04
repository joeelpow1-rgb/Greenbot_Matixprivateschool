import { getIdentityConfig } from '@netlify/identity';

export const ACCOUNT_HEADER = 'X-Mr-Green-Account';
export const isUuid = (value) => typeof value === 'string' && /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(value);

export function readCookie(request, name) {
  return request.headers.get('cookie')?.split(';').map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`))?.slice(name.length + 1);
}

export async function verifyAccount(request) {
  const expectedAccount = request.headers.get(ACCOUNT_HEADER);
  const token = readCookie(request, 'nf_jwt');
  if (!isUuid(expectedAccount) || !token || !/^[\w-]+\.[\w-]+\.[\w-]+$/.test(token)) return null;

  const identity = getIdentityConfig();
  if (!identity?.url) throw new Error('Identity service unavailable');
  const identityUrl = new URL(identity.url);
  if (identityUrl.protocol === 'http:') identityUrl.protocol = 'https:';
  if (identityUrl.protocol !== 'https:') throw new Error('Identity service unavailable');
  identityUrl.pathname = `${identityUrl.pathname.replace(/\/$/, '')}/user`;
  const response = await fetch(identityUrl.href, {
    headers: { Authorization: `Bearer ${token}` },
    redirect: 'error',
    signal: AbortSignal.timeout(5000),
  });
  if ([401, 403, 404].includes(response.status)) return null;
  if (!response.ok) throw new Error('Identity service unavailable');
  const user = await response.json();
  return user.id === expectedAccount ? user.id : null;
}
