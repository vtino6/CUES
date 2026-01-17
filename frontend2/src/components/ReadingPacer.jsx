import React, { useState, useEffect, useRef } from "react";
import "./ReadingPacer.css";

const ReadingPacer = ({ 
  lines, 
  currentLineIndex, 
  onLineChange,
  isActive,
  onToggle,
  speed,
  onSpeedChange,
  initialPosition = 0,
  onPositionChange 
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const animationFrameRef = useRef(null);
  const startTimeRef = useRef(null);
  const startPositionRef = useRef(0);

  useEffect(() => {
    // Update start position when initialPosition changes (e.g., after manual scroll)
    startPositionRef.current = initialPosition || 0;
    // Reset start time so animation continues from new position
    if (isPlaying && isActive) {
      startTimeRef.current = Date.now();
    }
  }, [initialPosition, isPlaying, isActive]);

  useEffect(() => {
    if (isActive) {
      if (!isPlaying) {
        // Start playing
        setIsPlaying(true);
        startTimeRef.current = Date.now();
        startPositionRef.current = initialPosition || 0;
      }
    } else {
      // Stop playing
      if (isPlaying) {
        setIsPlaying(false);
        startTimeRef.current = null;
      }
    }
  }, [isActive, isPlaying, initialPosition]);

  useEffect(() => {
    if (isPlaying && isActive) {
      const animate = () => {
        if (!startTimeRef.current) {
          return;
        }
        
        const elapsed = (Date.now() - startTimeRef.current) / 1000; // Elapsed time in seconds
        // Calculate position in pixels: start position + (speed in px/s * elapsed time)
        const currentPosition = startPositionRef.current + (speed * elapsed);
        
        // Update position continuously for smooth cursor movement (60fps)
        if (onPositionChange) {
          onPositionChange(currentPosition, currentPosition);
        }
        
        // Continue animation for smooth movement (only if still playing and active)
        if (isPlaying && isActive) {
          animationFrameRef.current = requestAnimationFrame(animate);
        }
      };
      
      // Start animation loop
      animationFrameRef.current = requestAnimationFrame(animate);
    } else {
      // Stop animation
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }
    }

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }
    };
  }, [isPlaying, isActive, speed, onPositionChange]);

  const handlePlayPause = () => {
    const newState = !isPlaying;
    if (newState) {
      // Resume from current position
      startTimeRef.current = Date.now();
      startPositionRef.current = initialPosition || 0;
    }
    setIsPlaying(newState);
    if (onToggle) {
      onToggle(newState);
    }
  };

  const handleStop = () => {
    setIsPlaying(false);
    startTimeRef.current = null;
    startPositionRef.current = 0;
    if (onLineChange) {
      onLineChange(0);
    }
    if (onPositionChange) {
      onPositionChange(0, 0);
    }
    if (onToggle) {
      onToggle(false);
    }
  };

  const handleSpeedChange = (e) => {
    const newSpeed = Number(e.target.value);
    if (onSpeedChange) {
      onSpeedChange(newSpeed);
    }
  };

  if (!isActive) return null;

  // Speed is in pixels per second (can be decimal for micro pixels)

  return (
    <div className="reading-pacer">
      <div className="pacer-controls">
        <button
          className="pacer-btn play-pause-btn"
          onClick={handlePlayPause}
          title={isPlaying ? "Pause" : "Play"}
        >
          {isPlaying ? "⏸" : "▶"}
        </button>
        <button
          className="pacer-btn stop-btn"
          onClick={handleStop}
          title="Stop"
        >
          ⏹
        </button>
        <div className="pacer-speed-control">
          <label>Speed:</label>
          <input
            type="range"
            min="0.01"
            max="0.1"
            step="0.01"
            value={speed}
            onChange={handleSpeedChange}
            className="speed-slider"
          />
          <span className="speed-display">{speed.toFixed(2)} px/s</span>
        </div>
        <div className="pacer-progress">
          <span>
            {lines.length > 0 ? `Line ${currentLineIndex + 1} / ${lines.length}` : 'Ready'}
          </span>
        </div>
      </div>
    </div>
  );
};

export default ReadingPacer;

