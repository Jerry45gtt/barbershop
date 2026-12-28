"use client";

import { useState } from "react";

export function Portfolio({ photos }: { photos: { id: string; url: string }[] }) {
  const [current, setCurrent] = useState(0);
  if (!photos.length) return <p>Фотографии работ пока не добавлены.</p>;
  const index = Math.min(current, photos.length - 1);
  return <div className="portfolio">
    <div className="portfolio-image"><img src={photos[index].url} alt={`Работа мастера, фото ${index + 1}`} /></div>
    <div className="portfolio-controls">
      <span aria-live="polite">ФОТО {index + 1} / {photos.length}</span>
      {photos.length > 1 && <div>
        <button type="button" aria-label="Предыдущее фото" onClick={() => setCurrent((index + photos.length - 1) % photos.length)}>←</button>
        <button type="button" aria-label="Следующее фото" onClick={() => setCurrent((index + 1) % photos.length)}>→</button>
      </div>}
    </div>
  </div>;
}
