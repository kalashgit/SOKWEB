import { useEffect, useRef, useState } from "react";
import "./HeroVideo.css";

export function HeroVideo() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [motionAllowed, setMotionAllowed] = useState(false);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncPreference = () => setMotionAllowed(!preference.matches);

    syncPreference();
    preference.addEventListener("change", syncPreference);
    return () => preference.removeEventListener("change", syncPreference);
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (motionAllowed) {
      void video.play().catch(() => undefined);
    } else {
      video.pause();
    }
  }, [motionAllowed]);

  return (
    <video
      ref={videoRef}
      className="hero-video"
      muted
      loop
      playsInline
      preload="metadata"
      aria-hidden="true"
      tabIndex={-1}
    >
      <source src="/videos/sok-grove.mp4" type="video/mp4" />
    </video>
  );
}
