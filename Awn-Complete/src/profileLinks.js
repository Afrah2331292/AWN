export const MAX_CV_LINK_LENGTH = 2048;

export function cvLink(value) {
  if (typeof value !== 'string' || value.length > MAX_CV_LINK_LENGTH) return null;

  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}
