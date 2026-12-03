const YOUTUBE_ID_RE = /^[a-zA-Z0-9_-]{11}$/;

/**
 * แยก YouTube Video ID จากลิงก์ YouTube ทุกรูปแบบ
 * รองรับ youtube.com/watch?v=, youtu.be/, shorts/, embed/, music.youtube.com
 */
export function extractYouTubeVideoId(rawUrl: string | undefined | null): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  try {
    const u = new URL(trimmed);
    const host = u.hostname.replace(/^www\./, '').toLowerCase();

    if (host === 'youtu.be') {
      const id = u.pathname.replace(/^\/+/, '').split('/')[0] || '';
      return YOUTUBE_ID_RE.test(id) ? id : null;
    }

    if (
      host === 'youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'music.youtube.com' ||
      host === 'youtube-nocookie.com'
    ) {
      const vParam = u.searchParams.get('v');
      if (vParam && YOUTUBE_ID_RE.test(vParam)) {
        return vParam;
      }

      const parts = u.pathname.split('/').filter(Boolean);
      if (
        parts.length >= 2 &&
        (parts[0] === 'embed' || parts[0] === 'shorts' || parts[0] === 'live')
      ) {
        const id = parts[1];
        return YOUTUBE_ID_RE.test(id) ? id : null;
      }
    }
  } catch {
    return null;
  }

  return null;
}

export function buildYouTubeEmbedUrl(videoId: string): string {
  const safeId = encodeURIComponent(videoId);
  const originParam =
    typeof window !== 'undefined' && window.location?.origin
      ? `&origin=${encodeURIComponent(window.location.origin)}`
      : '';
  return `https://www.youtube.com/embed/${safeId}?autoplay=1&loop=1&playlist=${safeId}&controls=0&playsinline=1&rel=0&enablejsapi=1${originParam}`;
}
