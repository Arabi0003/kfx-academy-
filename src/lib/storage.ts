import { AUTH_BASE, AUTH_CONFIGURED, AUTH_KEY, getAccessToken } from './authApi';
import { DB_NOT_CONNECTED, DbError } from './db';

const MAX_BYTES = 50 * 1024 * 1024;

function safeName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(-80);
}

export function publicUrl(bucket: string, path: string): string {
  return `${AUTH_BASE}/storage/v1/object/public/${bucket}/${path}`;
}

/** Upload a file. Returns the public URL for public buckets, or the object path for private ones. */
export async function uploadFile(bucket: string, file: File, folder: string, isPublic: boolean): Promise<string> {
  if (!AUTH_CONFIGURED) throw new DbError(DB_NOT_CONNECTED, 0);
  if (file.size > MAX_BYTES) throw new DbError('That file is larger than 50 MB.', 413);
  const token = await getAccessToken();
  if (!token) throw new DbError('Your session has expired. Please log in again.', 401);
  const path = `${folder}/${Date.now()}-${safeName(file.name)}`;
  let res: Response;
  try {
    res = await fetch(`${AUTH_BASE}/storage/v1/object/${bucket}/${path}`, {
      method: 'POST',
      headers: { apikey: AUTH_KEY, Authorization: `Bearer ${token}`, 'Content-Type': file.type || 'application/octet-stream', 'x-upsert': 'false' },
      body: file,
    });
  } catch {
    throw new DbError('The upload failed. Check your connection and try again.', 0);
  }
  if (!res.ok) {
    if (res.status === 400 || res.status === 415) throw new DbError('That file type is not allowed.', res.status);
    if (res.status === 401 || res.status === 403) throw new DbError('You do not have permission to upload files here.', res.status);
    throw new DbError('The upload failed. Please try again.', res.status);
  }
  return isPublic ? publicUrl(bucket, path) : path;
}

/** Time-limited link for a file in a private bucket. Only works when storage policies allow the user to read it. */
export async function signedUrl(bucket: string, path: string, expiresIn = 3600): Promise<string> {
  if (!AUTH_CONFIGURED) throw new DbError(DB_NOT_CONNECTED, 0);
  const token = await getAccessToken();
  if (!token) throw new DbError('Your session has expired. Please log in again.', 401);
  const res = await fetch(`${AUTH_BASE}/storage/v1/object/sign/${bucket}/${path}`, {
    method: 'POST',
    headers: { apikey: AUTH_KEY, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ expiresIn }),
  });
  if (!res.ok) throw new DbError('You do not have access to this file.', res.status);
  const data = (await res.json()) as { signedURL?: string };
  if (!data.signedURL) throw new DbError('The file link could not be created.', 500);
  return `${AUTH_BASE}/storage/v1${data.signedURL}`;
}

export async function deleteObject(bucket: string, path: string): Promise<void> {
  if (!AUTH_CONFIGURED) throw new DbError(DB_NOT_CONNECTED, 0);
  const token = await getAccessToken();
  if (!token) throw new DbError('Your session has expired. Please log in again.', 401);
  const res = await fetch(`${AUTH_BASE}/storage/v1/object/${bucket}/${path}`, { method: 'DELETE', headers: { apikey: AUTH_KEY, Authorization: `Bearer ${token}` } });
  if (!res.ok && res.status !== 404) throw new DbError('The file could not be removed from storage.', res.status);
}
