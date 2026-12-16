import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import type { StoriesStatus } from '../hooks/useStories';
import { timeLeft } from '../lib/time';
import type { IncidentStory } from '../types/story';
import '../styles/stories.css';

interface StoriesCarouselProps {
  stories: IncidentStory[];
  status: StoriesStatus;
  now: number;
}

// HW1 incident Stories carousel: scroll-snap track with Previous/Next buttons, every story is a
// real <button>, and a native <dialog> viewer (focus trap + Escape for free) with arrow-key paging.
export function StoriesCarousel({ stories, status, now }: StoriesCarouselProps) {
  const titleId = useId();
  const viewerTitleId = useId();
  const trackRef = useRef<HTMLUListElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const [seenIds, setSeenIds] = useState<ReadonlySet<string>>(() => new Set());

  // Derived: if the list changed (a story expired) the index may point past the end -> closed.
  const active = openIndex === null ? null : (stories[openIndex] ?? null);

  // Sync React state -> native dialog (showModal gives the backdrop, focus trap and Escape).
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (active && !dialog.open) dialog.showModal();
    if (!active && dialog.open) dialog.close();
  }, [active]);

  function open(index: number) {
    const story = stories[index];
    if (!story) return;
    setOpenIndex(index);
    setSeenIds((prev) => (prev.has(story._id) ? prev : new Set(prev).add(story._id)));
  }

  function step(delta: number) {
    if (openIndex === null) return;
    const next = openIndex + delta;
    if (next >= 0 && next < stories.length) open(next);
  }

  function scrollTrack(direction: 1 | -1) {
    const track = trackRef.current;
    if (!track) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    track.scrollBy({ left: direction * track.clientWidth * 0.8, behavior: reduce ? 'auto' : 'smooth' });
  }

  function handleViewerKey(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.key === 'ArrowRight') step(1);
    if (event.key === 'ArrowLeft') step(-1);
  }

  return (
    <section className="stories" aria-labelledby={titleId}>
      <div className="stories__head">
        <h2 id={titleId} className="section-title">
          Incident stories <span className="muted">(last 24 hours)</span>
        </h2>
        {stories.length > 1 && (
          <div className="stories__controls">
            <button type="button" className="ghost-button" aria-label="Scroll stories left" onClick={() => scrollTrack(-1)}>
              ‹
            </button>
            <button type="button" className="ghost-button" aria-label="Scroll stories right" onClick={() => scrollTrack(1)}>
              ›
            </button>
          </div>
        )}
      </div>

      {status === 'loading' && <p className="feed-note">Loading stories…</p>}
      {status === 'error' && (
        <p role="alert" className="feed-note feed-note--error">
          Could not load stories. Start the API server, then reload.
        </p>
      )}
      {status === 'ready' && stories.length === 0 && (
        <p className="feed-note">No active stories. Publish one from the form below.</p>
      )}

      <ul ref={trackRef} className="stories-track">
        {stories.map((story, index) => {
          const seen = seenIds.has(story._id);
          return (
            <li key={story._id}>
              <button
                type="button"
                className={`story-card${seen ? ' story-card--seen' : ''}`}
                aria-label={`Open story by ${story.username}: ${story.label} (${seen ? 'seen' : 'new'}, ${timeLeft(story.expiresAt, now)})`}
                onClick={() => open(index)}
              >
                <img className="story-card__thumb" src={story.mediaUrl} alt="" loading="lazy" decoding="async" />
                <span className="story-card__name">{story.username}</span>
                <span className="story-card__label">{story.label}</span>
              </button>
            </li>
          );
        })}
      </ul>

      <dialog
        ref={dialogRef}
        className="story-viewer"
        aria-labelledby={viewerTitleId}
        onClose={() => setOpenIndex(null)}
        onKeyDown={handleViewerKey}
      >
        {active && openIndex !== null && (
          <div className="story-viewer__body">
            <header className="story-viewer__header">
              <h3 id={viewerTitleId}>{active.username}</h3>
              <p className="muted">
                {active.label} · {timeLeft(active.expiresAt, now)}
              </p>
            </header>
            <img
              className="story-viewer__media"
              src={active.mediaUrl}
              alt={`Story by ${active.username}: ${active.label}`}
            />
            <div className="story-viewer__nav">
              <button type="button" onClick={() => step(-1)} disabled={openIndex === 0}>
                ‹ Previous
              </button>
              <span aria-live="polite">
                {openIndex + 1} / {stories.length}
              </span>
              <button type="button" onClick={() => step(1)} disabled={openIndex === stories.length - 1}>
                Next ›
              </button>
              <button type="button" className="ghost-button" onClick={() => dialogRef.current?.close()}>
                Close
              </button>
            </div>
          </div>
        )}
      </dialog>
    </section>
  );
}