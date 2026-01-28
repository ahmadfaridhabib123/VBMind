import React, { useState, useRef, useCallback } from 'react';
import { Trash2 } from 'lucide-react';

interface SwipeableCardItemProps {
  children: React.ReactNode;
  onDelete: () => void;
  disabled?: boolean;
}

const SWIPE_THRESHOLD = 80; // pixels to reveal delete button
const MIN_SWIPE_DISTANCE = 10; // minimum distance to be considered a swipe

const SwipeableCardItem: React.FC<SwipeableCardItemProps> = ({
  children,
  onDelete,
  disabled = false,
}) => {
  const [translateX, setTranslateX] = useState(0);
  const [isRevealed, setIsRevealed] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  
  const startXRef = useRef<number | null>(null);
  const currentXRef = useRef<number>(0);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleStart = useCallback((clientX: number) => {
    if (disabled) return;
    startXRef.current = clientX;
    currentXRef.current = translateX;
    setIsDragging(true);
  }, [disabled, translateX]);

  const handleMove = useCallback((clientX: number) => {
    if (startXRef.current === null || !isDragging) return;

    const diff = clientX - startXRef.current;
    let newTranslateX = currentXRef.current + diff;

    // Limit the swipe range
    newTranslateX = Math.max(-SWIPE_THRESHOLD, Math.min(0, newTranslateX));
    
    setTranslateX(newTranslateX);
  }, [isDragging]);

  const handleEnd = useCallback(() => {
    if (startXRef.current === null) return;

    setIsDragging(false);
    
    // If swiped more than half the threshold, reveal the button
    if (translateX < -SWIPE_THRESHOLD / 2) {
      setTranslateX(-SWIPE_THRESHOLD);
      setIsRevealed(true);
    } else {
      setTranslateX(0);
      setIsRevealed(false);
    }
    
    startXRef.current = null;
  }, [translateX]);

  // Touch handlers
  const handleTouchStart = (e: React.TouchEvent) => {
    handleStart(e.touches[0].clientX);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    handleMove(e.touches[0].clientX);
  };

  const handleTouchEnd = () => {
    handleEnd();
  };

  // Mouse handlers for desktop
  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    handleStart(e.clientX);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isDragging) {
      handleMove(e.clientX);
    }
  };

  const handleMouseUp = () => {
    handleEnd();
  };

  const handleMouseLeave = () => {
    if (isDragging) {
      handleEnd();
    }
  };

  const resetSwipe = useCallback(() => {
    setTranslateX(0);
    setIsRevealed(false);
  }, []);

  const handleDelete = () => {
    // Haptic feedback
    if (navigator.vibrate) navigator.vibrate(15);
    onDelete();
    resetSwipe();
  };

  // Click outside to reset
  const handleContentClick = () => {
    if (isRevealed) {
      resetSwipe();
    }
  };

  return (
    <div 
      ref={containerRef}
      className="swipe-container relative overflow-hidden rounded-xl"
    >
      {/* Delete Button Background */}
      <div 
        className="absolute right-0 top-0 bottom-0 w-20 bg-gradient-to-l from-red-500 to-red-600 flex items-center justify-center cursor-pointer transition-all duration-200 hover:from-red-600 hover:to-red-700 active:scale-95"
        onClick={handleDelete}
        style={{
          opacity: Math.min(1, Math.abs(translateX) / SWIPE_THRESHOLD),
        }}
      >
        <Trash2 className="text-white" size={24} />
      </div>

      {/* Swipeable Content */}
      <div
        className={`swipe-content relative bg-white dark:bg-gray-800 ${isDragging ? '' : 'transition-transform duration-200'}`}
        style={{
          transform: `translateX(${translateX}px)`,
        }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseLeave}
        onClick={handleContentClick}
      >
        {children}
      </div>
    </div>
  );
};

export default SwipeableCardItem;
