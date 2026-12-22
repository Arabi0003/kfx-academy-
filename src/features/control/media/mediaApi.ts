import { insert } from '../../../lib/db';
import type { Row } from '../../../lib/rows';
import { uploadFile } from '../../../lib/storage';

export const MEDIA_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/x-icon', 'image/vnd.microsoft.icon'];
export const MEDIA_MAX = 8 * 1024 * 1024;
const MARK = '/object/public/site-media/';

export function validateMedia(file: File): string | null {
  if (!MEDIA_TYPES.includes(file.type)) return `${file.name}: only JPEG, PNG, WebP, GIF and icon files are allowed.`;
  if (file.size > MEDIA_MAX) return `${file.name}: files must be 8 MB or smaller.`;
  return null;
}

export function pathOf(url: string): string {
  const i = url.indexOf(MARK);
  return i >= 0 ? url.slice(i + MARK.length) : '';
}

/** Uploads to the public site-media bucket and records the file in the media library. */
export async function uploadMedia(file: File, folder: string, userId: string, alt: string): Promise<Row> {
  const problem = validateMedia(file);
  if (problem) throw new Error(problem);
  const url = await uploadFile('site-media', file, folder, true);
  const rows = await insert('media_library', { name: file.name.slice(0, 120), folder, bucket: 'site-media', path: pathOf(url), url, alt_text: alt || null, mime_type: file.type, size_bytes: file.size, uploaded_by: userId });
  const row = rows[0];
  if (!row) throw new Error('The file was uploaded but could not be recorded.');
  return row;
}
