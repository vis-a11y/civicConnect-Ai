/**
 * Resolves uploaded media paths (e.g. "/uploads/file.jpg") against VITE_API_URL
 * in cross-origin production deployments while keeping relative paths working
 * under Vite dev proxy, Nginx reverse proxy, or monolithic static serving.
 */
export function getAssetUrl(assetPath) {
  if (!assetPath) return '';
  if (
    assetPath.startsWith('http://') ||
    assetPath.startsWith('https://') ||
    assetPath.startsWith('blob:') ||
    assetPath.startsWith('data:')
  ) {
    return assetPath;
  }

  const apiUrl = (import.meta.env.VITE_API_URL || '').trim();
  if (apiUrl.startsWith('http://') || apiUrl.startsWith('https://')) {
    const baseOrigin = apiUrl.replace(/\/api\/?$/, '').replace(/\/+$/, '');
    const normalizedPath = assetPath.startsWith('/') ? assetPath : `/${assetPath}`;
    return `${baseOrigin}${normalizedPath}`;
  }

  return assetPath;
}
