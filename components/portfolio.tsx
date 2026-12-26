"use client";

import { useState } from "react";

const photos = [
  { url: "https://images.unsplash.com/photo-1621605815971-fbc98d665033?auto=format&fit=crop&w=1200&q=80", label: "Демонстрационный пример стрижки" },
  { url: "https://images.unsplash.com/photo-1599351431202-1e0f0137899a?auto=format&fit=crop&w=1200&q=80", label: "Демонстрационное фото барбершопа" },
  { url: "https://images.unsplash.com/photo-1622286342621-4bd786c2447c?auto=format&fit=crop&w=1200&q=80", label: "Демонстрационное фото работы барбера" },
];

export function Portfolio() {
  const [current, setCurrent] = useState(0);
  const photo = photos[current];
  return <div className="portfolio"><div className="portfolio-image" role="img" aria-label={photo.label} style={{ backgroundImage: `url('${photo.url}')` }} /><div className="portfolio-controls"><span aria-live="polite">ПРИМЕР {String(current + 1).padStart(2, "0")} / 03</span><div><button type="button" aria-label="Предыдущее фото" onClick={() => setCurrent((current + photos.length - 1) % photos.length)}>←</button><button type="button" aria-label="Следующее фото" onClick={() => setCurrent((current + 1) % photos.length)}>→</button></div></div></div>;
}
