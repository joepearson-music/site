import React, { useEffect, useRef, useState } from "react";

type ThumbnailQuality = "maxresdefault" | "hqdefault";

type YouTubePreviewProps = {
  videoId: string;
  title: string;
  featured?: boolean;
  thumbnailQuality?: ThumbnailQuality;
};

export default function YouTubePreview({
  videoId,
  title,
  featured = false,
  thumbnailQuality = "maxresdefault",
}: YouTubePreviewProps) {
  const [playing, setPlaying] = useState(false);
  const [thumbnail, setThumbnail] = useState<ThumbnailQuality | null>(thumbnailQuality);
  const player = useRef<HTMLIFrameElement>(null);
  const imagePath = `https://i.ytimg.com/vi/${videoId}`;

  useEffect(() => {
    if (playing) player.current?.focus({ preventScroll: true });
  }, [playing]);

  function trySmallerThumbnail() {
    setThumbnail((current) => current === "maxresdefault" ? "hqdefault" : null);
  }

  return (
    <div>
      <div className="portfolio-video">
        {playing ? (
          <iframe
            ref={player}
            src={`https://www.youtube.com/embed/${videoId}?autoplay=1`}
            title={title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          />
        ) : (
          <button
            type="button"
            className="portfolio-video-play"
            aria-label={`Play ${title}`}
            onClick={() => setPlaying(true)}
          >
            {thumbnail && (
              <img
                key={thumbnail}
                className={thumbnail === "hqdefault" ? "portfolio-video-poster-standard" : undefined}
                src={`${imagePath}/${thumbnail}.jpg`}
                loading={featured ? "eager" : "lazy"}
                decoding="async"
                alt=""
                onError={trySmallerThumbnail}
                onLoad={({ currentTarget }) => {
                  if (currentTarget.naturalWidth < 320) trySmallerThumbnail();
                }}
              />
            )}
            <span aria-hidden="true" />
          </button>
        )}
      </div>
      <a
        className="portfolio-video-source"
        href={`https://www.youtube.com/watch?v=${videoId}`}
        aria-label={`Watch ${title} on YouTube`}
        target="_blank"
        rel="noopener noreferrer"
      >
        Watch on YouTube
      </a>
    </div>
  );
}
