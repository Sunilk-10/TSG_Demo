import { useMemo, useState } from 'react';
import FramedSlider from '../LifeAtTsg/FramedSlider.jsx';
import Lightbox from '../Gallery/Lightbox.jsx';
import { useContent } from '../../content/ContentContext.jsx';

/**
 * Sliding photo row for a page (Admin › Pages › "Photos on this page").
 * Uses the same framed "Life at TSG" design; clicking a photo opens the full-screen viewer.
 * Shows nothing when the page has no photos.
 */
export default function PagePhotos({ id, page, fallbackTitle, tone = 'soft' }) {
  const { life } = useContent();
  const [viewer, setViewer] = useState(null);

  const photos = useMemo(
    () =>
      (page?.photos || [])
        .filter((p) => p.photo && p.show !== false)
        .map((p, i) => ({ key: p.id || `p${i}`, photo: p.photo, caption: p.caption || '', alt: p.caption || page.title })),
    [page],
  );

  if (!photos.length) return null;

  return (
    <>
      <FramedSlider
        id={id}
        title={page.photosTitle || fallbackTitle || `${page.title} in pictures`}
        subtitle={life?.subtitle}
        items={photos}
        settings={life}
        tone={tone}
        onOpen={(start) => setViewer({ items: photos, start })}
      />
      {viewer && <Lightbox items={viewer.items} start={viewer.start} onClose={() => setViewer(null)} />}
    </>
  );
}
