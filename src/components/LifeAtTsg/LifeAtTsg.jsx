import { useMemo } from 'react';
import { useContent } from '../../content/ContentContext.jsx';
import FramedSlider from './FramedSlider.jsx';

const MAX_FALLBACK = 12; // gallery photos used while no cards are set up
export const isVideoUrl = (u) => /\.(mp4|webm|m4v|mov)(\?|#|$)/i.test(u || '');

/** Home page "Life at TSG" section (Admin › Life at TSG). */
export default function LifeAtTsg() {
  const { life, gallery } = useContent();

  const items = useMemo(() => {
    const own = (life?.items || []).filter((it) => it.show !== false && it.photo);
    if (own.length) return own.map((it) => ({ key: it.id, photo: it.photo, caption: it.caption || '' }));
    return (gallery?.items || [])
      .filter((g) => g.src && !isVideoUrl(g.src))
      .slice(0, MAX_FALLBACK)
      .map((g) => ({ key: g.id, photo: g.src, caption: g.caption || '' }));
  }, [life, gallery]);

  if (!life || life.show === false || !items.length) return null;

  return (
    <FramedSlider
      id="life-title"
      title={life.title}
      subtitle={life.subtitle}
      items={items}
      settings={life}
      link={life.linkLabel ? { to: '/gallery', label: life.linkLabel } : null}
    />
  );
}
