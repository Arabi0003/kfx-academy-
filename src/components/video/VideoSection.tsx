import { INTRO_VIDEO } from '../../data/video';

function getYouTubeEmbed(src: string): string | null {
  try {
    const url = new URL(src);
    let id = '';

    if (url.hostname.includes('youtu.be')) {
      id = url.pathname.slice(1);
    } else if (
      url.hostname.includes('youtube.com') ||
      url.hostname.includes('youtube-nocookie.com')
    ) {
      if (url.pathname === '/watch') {
        id = url.searchParams.get('v') ?? '';
      } else if (url.pathname.startsWith('/embed/')) {
        id = url.pathname.split('/')[2] ?? '';
      } else if (url.pathname.startsWith('/shorts/')) {
        id = url.pathname.split('/')[2] ?? '';
      }
    }

    return /^[a-zA-Z0-9_-]{11}$/.test(id)
      ? `https://www.youtube-nocookie.com/embed/${id}`
      : null;
  } catch {
    return null;
  }
}

export default function VideoSection() {
  if (INTRO_VIDEO.kind === 'none' || !INTRO_VIDEO.src.trim()) {
    return null;
  }

  const embedUrl =
    INTRO_VIDEO.kind === 'youtube'
      ? getYouTubeEmbed(INTRO_VIDEO.src)
      : null;

  if (INTRO_VIDEO.kind === 'youtube' && !embedUrl) {
    return null;
  }

  return (
    <section className="section video-section" aria-label="Academy introduction">
      <div className="container">
        <div
          style={{
            position: 'relative',
            width: '100%',
            aspectRatio: '16 / 9',
            overflow: 'hidden',
            borderRadius: '18px',
            background: '#080d18',
          }}
        >
          {INTRO_VIDEO.kind === 'youtube' && embedUrl ? (
            <iframe
              src={embedUrl}
              title="KFX Elite Trading Academy introduction"
              loading="lazy"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                border: 0,
              }}
            />
          ) : INTRO_VIDEO.kind === 'file' ? (
            <video
              src={INTRO_VIDEO.src}
              controls
              playsInline
              preload="metadata"
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                objectFit: 'contain',
              }}
            />
          ) : null}
        </div>
      </div>
    </section>
  );
}
