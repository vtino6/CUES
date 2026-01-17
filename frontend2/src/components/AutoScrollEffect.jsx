import { useEffect, useRef } from "react";

const AutoScrollEffect = ({ cursorRef, containerRef, allowManualScroll = false }) => {
  const rafRef = useRef(null);
  const isManualScrolling = useRef(false);
  const manualScrollTimeout = useRef(null);

  useEffect(() => {
    if (!cursorRef.current || !containerRef.current) return;

    // Detect manual scrolling
    const handleManualScroll = () => {
      if (allowManualScroll) {
        isManualScrolling.current = true;
        // Clear existing timeout
        if (manualScrollTimeout.current) {
          clearTimeout(manualScrollTimeout.current);
        }
        // Reset flag after scrolling stops
        manualScrollTimeout.current = setTimeout(() => {
          isManualScrolling.current = false;
        }, 150);
      }
    };

    // Listen for manual scroll events
    window.addEventListener('scroll', handleManualScroll, { passive: true });
    const container = containerRef.current;
    if (container) {
      container.addEventListener('scroll', handleManualScroll, { passive: true });
    }

    const scrollToFollowCursor = () => {
      // Don't auto-scroll if user is manually scrolling
      if (isManualScrolling.current && allowManualScroll) {
        return;
      }

      const cursor = cursorRef.current;
      const container = containerRef.current;
      if (!cursor || !container) return;

      // Get cursor's current position in the viewport
      const cursorRect = cursor.getBoundingClientRect();
      const cursorTop = cursorRect.top;
      
      // Calculate where we want the cursor to be (center of viewport)
      const viewportCenter = window.innerHeight / 2;
      const offset = cursorTop - viewportCenter;
      
      // Only scroll if cursor is significantly off-center (smooth continuous scrolling)
      if (Math.abs(offset) > 10) {
        const currentScrollY = window.scrollY;
        const targetScrollY = currentScrollY + offset * 0.1; // Smooth interpolation
        
        // Calculate maximum scroll position (document height - viewport height)
        const maxScrollY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
        
        // Clamp target scroll position to valid bounds (0 to maxScrollY)
        const clampedScrollY = Math.max(0, Math.min(targetScrollY, maxScrollY));
        
        window.scrollTo({
          top: clampedScrollY,
          behavior: 'auto' // Use 'auto' for smoother continuous scrolling
        });
      }
    };

    // Continuously scroll to follow the cursor (60fps)
    const animate = () => {
      scrollToFollowCursor();
      rafRef.current = requestAnimationFrame(animate);
    };

    rafRef.current = requestAnimationFrame(animate);

    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
      }
      if (manualScrollTimeout.current) {
        clearTimeout(manualScrollTimeout.current);
      }
      window.removeEventListener('scroll', handleManualScroll);
      if (container) {
        container.removeEventListener('scroll', handleManualScroll);
      }
    };
  }, [cursorRef, containerRef, allowManualScroll]);

  return null;
};

export default AutoScrollEffect;

