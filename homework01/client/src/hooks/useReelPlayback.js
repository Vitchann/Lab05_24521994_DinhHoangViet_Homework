import { useEffect, useRef, useState } from 'react';

export function useReelPlayback(videoUrl) {
  const videoRef = useRef(null);
  const containerRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [error, setError] = useState('');
  const userPaused = useRef(false);
  const mounted = useRef(false);

  useEffect(() => {
    const video = videoRef.current;
    const container = containerRef.current;
    mounted.current = true;
    if (!video || !container || !videoUrl) return () => { mounted.current = false; };
    let active = true;
    let visible = false;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    function pause() { video.pause(); }
    function attemptAutoplay() {
      if (userPaused.current || motion.matches || document.hidden) return;
      video.play().then(() => {
        // A play promise may resolve after the card has left view or unmounted.
        if (!active || !visible || userPaused.current || motion.matches || document.hidden) video.pause();
      }).catch(() => {
        if (active) setError('Autoplay unavailable. Use the play button.');
      });
    }
    if (!('IntersectionObserver' in window)) {
      setError('Automatic playback unavailable. Use the play button.');
      return () => { active = false; mounted.current = false; video.pause(); };
    }
    const observer = new IntersectionObserver(entries => {
      if (!active) return;
      for (const entry of entries) {
        visible = entry.isIntersecting && entry.intersectionRatio >= 0.75;
        if (visible) attemptAutoplay();
        else pause();
      }
    }, { threshold: 0.75 });
    function onMotionChange() { if (motion.matches) pause(); }
    function onVisibilityChange() {
      if (document.hidden) pause();
      else if (visible) attemptAutoplay();
    }
    motion.addEventListener('change', onMotionChange);
    document.addEventListener('visibilitychange', onVisibilityChange);
    observer.observe(container);
    return () => {
      active = false;
      mounted.current = false;
      observer.disconnect();
      motion.removeEventListener('change', onMotionChange);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      video.pause();
    };
  }, [videoUrl]);

  function togglePlayback() {
    const video = videoRef.current;
    if (!video) return;
    if (!video.paused) { userPaused.current = true; video.pause(); return; }
    userPaused.current = false;
    setError('');
    video.play().then(() => {
      if (!mounted.current) video.pause();
    }).catch(() => {
      if (mounted.current) setError('Video could not play. Check the media source.');
    });
  }
  return {
    videoRef, containerRef, playing, muted, error, togglePlayback,
    toggleMuted: () => setMuted(value => !value),
    onPlay: () => { setPlaying(true); setError(''); },
    onPause: () => setPlaying(false),
    onError: () => { setPlaying(false); setError('Video source is unavailable.'); }
  };
}
