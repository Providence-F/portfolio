import { useState, useEffect, useRef } from 'react';

interface TypeWriterProps {
  text: string;
  speed?: number;
  showCursor?: boolean;
  onComplete?: () => void;
  className?: string;
  style?: React.CSSProperties;
}

export default function TypeWriter({
  text,
  speed = 55,
  showCursor = true,
  onComplete,
  className,
  style,
}: TypeWriterProps) {
  const [displayedCount, setDisplayedCount] = useState(0);
  const indexRef = useRef(0);

  useEffect(() => {
    indexRef.current = 0;
    setDisplayedCount(0);

    if (text.length === 0) {
      onComplete?.();
      return;
    }

    const interval = setInterval(() => {
      indexRef.current += 1;
      setDisplayedCount(indexRef.current);

      if (indexRef.current >= text.length) {
        clearInterval(interval);
        onComplete?.();
      }
    }, speed);

    return () => clearInterval(interval);
  }, [text, speed, onComplete]);

  return (
    <span className={className} style={style}>
      {text.slice(0, displayedCount)}
      {showCursor && (
        <span
          style={{
            animation: 'pulse 2s cubic-bezier(.4,0,.6,1) infinite',
            opacity: 0.7,
          }}
        >
          _
        </span>
      )}
    </span>
  );
}
