import { useEffect, useRef, useState } from 'react';
import { Heart, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { RecoilTelemetryHud } from './RecoilTelemetryHud';

export function ReelCard({ reel, endorsed, canEndorse, onEndorse }) {
  const containerRef = useRef(null);
  const videoRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const { fps, verticalRecoilDeg, syncOffsetMs } = reel.telemetry;
  const tickerText = `${fps} FPS • Vertical Recoil: ${verticalRecoilDeg}° • Sync ${syncOffsetMs} ms • ${reel.stage} • #JusticeForHimassTanVuu •`;

  // Play when ≥ 75% visible, pause otherwise; play() is always guarded.
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        const video = videoRef.current;
        if (!video) return;
        if (entry.isIntersecting) {
          video.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
        } else {
          video.pause();
          setIsPlaying(false);
        }
      },
      { threshold: 0.75 }
    );
    if (containerRef.current) observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) video.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
    else {
      video.pause();
      setIsPlaying(false);
    }
  };

  return (
    <article ref={containerRef} className="reel-card" aria-label={reel.title}>
      <video ref={videoRef} className="reel-video" src={reel.videoUrl} muted={muted} loop playsInline preload="metadata" />

      <RecoilTelemetryHud telemetry={reel.telemetry} zone={reel.zone} />

      <div className="reel-overlay">
        <div className="reel-meta">
          <span className="evidence-tag">{reel.playerTag}</span> <span className="evidence-tag">{reel.stage}</span>
          <h2>{reel.title}</h2>
          <div className="ticker-viewport" aria-hidden="true">
            <div className="ticker-track">
              <span>{tickerText}</span>
              <span>{tickerText}</span>
            </div>
          </div>
        </div>

        <div className="reel-actions">
          <button type="button" className="touch-btn" aria-pressed={isPlaying} aria-label="Play or pause reel" onClick={togglePlay}>
            {isPlaying ? <Pause size={20} aria-hidden="true" /> : <Play size={20} aria-hidden="true" />}
          </button>
          <button type="button" className="touch-btn" aria-pressed={muted} aria-label="Mute" onClick={() => setMuted((m) => !m)}>
            {muted ? <VolumeX size={20} aria-hidden="true" /> : <Volume2 size={20} aria-hidden="true" />}
          </button>
          <button
            type="button"
            className="touch-btn"
            aria-pressed={endorsed}
            disabled={!canEndorse || endorsed}
            aria-label={`Endorse appeal for ${reel.title}, ${reel.endorsements} endorsements`}
            title={canEndorse ? undefined : 'Sign in to endorse'}
            onClick={() => onEndorse(reel._id)}
          >
            <Heart size={20} aria-hidden="true" fill={endorsed ? 'currentColor' : 'none'} /> {reel.endorsements}
          </button>
        </div>
      </div>
    </article>
  );
}