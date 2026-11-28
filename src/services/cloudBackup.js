const project = '6b07e0a3003a2119fc53';
const endpoint = 'https://sgp.cloud.appwrite.io/v1';
const rows = '/tablesdb/shop_tracker/tables/backups/rows';
const sessionKey = 'shop.cloud.cookies';

async function request(path, method = 'GET', body) {
  const headers = { 'X-Appwrite-Project': project, 'Content-Type': 'application/json' };
  const fallback = localStorage.getItem(sessionKey);
  if (fallback) headers['X-Fallback-Cookies'] = fallback;
  const response = await fetch(endpoint + path, {
    method, headers, credentials: 'include', cache: 'no-store',
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const cookie = response.headers.get('X-Fallback-Cookies');
  if (cookie) localStorage.setItem(sessionKey, cookie);
  const result = response.status === 204 ? null : await response.json();
  if (!response.ok) throw Object.assign(new Error(result?.message || 'Cloud request failed'), { status: response.status });
  return result;
}

export const currentAccount = () => request('/account');
export async function signIn(email, password, register) {
  if (register) await request('/account', 'POST', { userId: 'unique()', email, password });
  await request('/account/sessions/email', 'POST', { email, password });
  return currentAccount();
}
export async function signOut() {
  await request('/account/sessions/current', 'DELETE');
  localStorage.removeItem(sessionKey);
}
export async function uploadBackup(userId, payload) {
  const owner = 'user:' + userId;
  const row = await request(rows, 'POST', {
    rowId: 'unique()', data: {payload: JSON.stringify(payload)},
    permissions: ['read','delete'].map(permission => permission + '("' + owner + '")'),
  });
  const prefs = await request('/account/prefs');
  await request('/account/prefs', 'PATCH', {prefs:{...prefs,shopLatestBackup:row.$id}});
  return row;
}
export async function latestBackup() {
  const prefs = await request('/account/prefs');
  if (!prefs.shopLatestBackup) return null;
  return getBackup(prefs.shopLatestBackup);
}
export const getBackup = id => request(rows + '/' + encodeURIComponent(id));
