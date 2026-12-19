import { useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Play } from 'lucide-react';
import { INTRO_VIDEO } from '../../data/video';
import { EASE } from '../../utils/motion';

const video = INTRO_VIDEO as { kind: string; src: string };

function youTubeEmbed(src: string): string | null {
  try {
    const url = new URL(src);
    let id = '';
    if (url.hostname.includes('youtu.be')) {
      id = url.pathname.slice(1);
    } else if (url.hostname.includes('youtube.com') || url.hostname.includes('youtube-nocookie.com')) {
      if (url.pathname === '/watch') id = url.searchParams.get('v') ?? '';
      else if (url.pathname.startsWith('/embed/') || url.pathname.startsWith('/shorts/') || url.pathname.startsWith('/live/')) id = url.pathname.split('/')[2] ?? '';
    }
    return /^[a-zA-Z0-9_-]{11}$/.test(id) ? `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1` : null;
  } catch {
    return null;
  }
}

/**
 * "Read more about us": the introduction video is only added to the page after the visitor taps the button,
 * so it never slows down the first load.
 */
export default function IntroVideo() {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const embed = video.kind === 'youtube' ? youTubeEmbed(video.src) : null;
  const hasFile = video.kind === 'file' && video.src.trim().length > 0;

  return (
    <section className="section introvideo" aria-labelledby="introvideo-title">
      <div className="container">
        <div className="introvideo__card">
          <div className="introvideo__copy">
            <p className="eyebrow">About the academy</p>
            <h2 id="introvideo-title" className="h2">Get to know KFX Elite Trading Academy</h2>
            <p className="lede">A short introduction to who we are, how we teach and what you can expect as a student.</p>
            <div className="btn-row">
              <button
                type="button"
                className="btn btn--primary btn--lg"
                aria-expanded={open}
                aria-controls={panelId}
                onClick={() => setOpen((v) => !v)}
              >
                <span className="btn__label">{open ? 'Hide the video' : 'Read more about us'}</span>
                <span className="btn__icon" aria-hidden="true">
                  {open ? <ChevronDown size={18} /> : <Play size={18} />}
                </span>
                <span className="btn__sheen" aria-hidden="true" />
              </button>
              <Link to="/about" className="btn btn--ghost btn--lg">
                <span className="btn__label">Visit the About page</span>
                <span className="btn__sheen" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <AnimatePresence initial={false}>
            {open ? (
              <motion.div
                key="video"
                id={panelId}
                className="introvideo__panel"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.6, ease: EASE }}
              >
                <div className="introvideo__frame">
                  {embed ? (
                    <iframe
                      className="introvideo__media"
                      src={embed}
                      title="KFX Elite Trading Academy introduction"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      allowFullScreen
                      referrerPolicy="strict-origin-when-cross-origin"
                    />
                  ) : hasFile ? (
                    <video className="introvideo__media" src={video.src} controls autoPlay playsInline preload="auto" />
                  ) : (
                    <p className="introvideo__note">Our introduction video is coming soon. Please check back shortly.</p>
                  )}
                </div>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
