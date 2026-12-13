import { useState } from 'react';
import type { Story } from '../types/post';

// Strict props contract for the strip (Sprint 1: typed StoryProps).
export interface StoryProps {
  story: Story;
  active: boolean;
  onOpen: (id: string) => void;
}

interface StoriesStripProps {
  stories: Story[];
}

// One story bubble: a real <button> with a descriptive aria-label (WCAG 2.2 AA).
function StoryBubble({ story, active, onOpen }: StoryProps) {
  const state = story.seen ? 'seen' : 'new';
  return (
    <li>
      <button
        type="button"
        className={`story-bubble story-bubble--${state}`}
        aria-pressed={active}
        aria-label={`${story.player}: ${story.label} (${state})`}
        onClick={() => onOpen(story.id)}
      >
        <span className="story-avatar" aria-hidden="true">
          {story.player.charAt(0)}
        </span>
        <span className="story-name">{story.player}</span>
      </button>
    </li>
  );
}

export function StoriesStrip({ stories }: StoriesStripProps) {
  // Local UI state only: which story is open and which ids were viewed.
  const [activeId, setActiveId] = useState<string | null>(null);
  const [seenIds, setSeenIds] = useState<ReadonlySet<string>>(() => new Set());

  function open(id: string) {
    setActiveId((current) => (current === id ? null : id));
    setSeenIds((prev) => (prev.has(id) ? prev : new Set(prev).add(id)));
  }

  // "seen" is derived during render (no effect copying props into state).
  const view = stories.map((s) => ({ ...s, seen: s.seen || seenIds.has(s.id) }));
  const active = view.find((s) => s.id === activeId) ?? null;

  return (
    <section className="stories" aria-labelledby="stories-title">
      <h2 id="stories-title" className="section-title">
        Incident stories
      </h2>

      <ul className="stories-list">
        {view.map((story) => (
          <StoryBubble key={story.id} story={story} active={story.id === activeId} onOpen={open} />
        ))}
      </ul>

      {/* Polite live region: screen readers announce the opened story. */}
      <p className="story-detail" aria-live="polite">
        {active ? `${active.player} — ${active.label}` : ''}
      </p>
    </section>
  );
}