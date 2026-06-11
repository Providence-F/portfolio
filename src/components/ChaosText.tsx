import { useState, useEffect, useRef, useCallback } from 'react';

const CHARSET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz!@#$%^&*()_+';

interface ChaosTextProps {
  text: string;
  speed?: number;
  maxIterations?: number;
  sequential?: boolean;
  triggerOnMount?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

interface CharState {
  current: string;
  resolved: boolean;
  iteration: number;
  targetChar: string;
  delay: number; // sequential delay offset in ms
}

function randomChar(): string {
  return CHARSET[Math.floor(Math.random() * CHARSET.length)];
}

export default function ChaosText({
  text,
  speed = 50,
  maxIterations = 12,
  sequential = true,
  triggerOnMount = true,
  className,
  style,
}: ChaosTextProps) {
  const [chars, setChars] = useState<CharState[]>(() =>
    text.split('').map((ch) => ({
      current: randomChar(),
      resolved: false,
      iteration: 0,
      targetChar: ch,
      delay: 0,
    }))
  );

  const [started, setStarted] = useState(false);
  const containerRef = useRef<HTMLSpanElement>(null);
  const animFrameRef = useRef<number>(0);
  const lastTickRef = useRef<number>(0);
  const charsRef = useRef<CharState[]>(chars);
  charsRef.current = chars;

  // Assign sequential delays
  useEffect(() => {
    setChars((prev) =>
      prev.map((c, i) => ({
        ...c,
        delay: sequential ? i * speed : 0,
      }))
    );
  }, [text, sequential, speed]);

  // IntersectionObserver trigger
  useEffect(() => {
    if (triggerOnMount) {
      setStarted(true);
      return;
    }

    const el = containerRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setStarted(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [triggerOnMount]);

  const tick = useCallback(
    (timestamp: number) => {
      if (!lastTickRef.current) lastTickRef.current = timestamp;

      const elapsed = timestamp - lastTickRef.current;
      let allResolved = true;

      const next = charsRef.current.map((c) => {
        if (c.resolved) return c;

        // Check if enough time has passed for this char's delay + iteration
        const totalElapsed = elapsed - c.delay;
        const expectedIteration = Math.floor(totalElapsed / speed);

        if (expectedIteration < 0) {
          allResolved = false;
          return c;
        }

        if (expectedIteration >= c.iteration) {
          // Advance to the next iteration
          const newIteration = Math.min(expectedIteration, c.iteration + 1);

          if (newIteration >= maxIterations) {
            return { ...c, current: c.targetChar, resolved: true, iteration: newIteration };
          }

          allResolved = false;
          return { ...c, current: randomChar(), iteration: newIteration };
        }

        allResolved = false;
        return c;
      });

      if (!allResolved) {
        setChars(next);
        animFrameRef.current = requestAnimationFrame(tick);
      } else {
        // Ensure final state is correct
        setChars((prev) =>
          prev.map((c) => ({ ...c, current: c.targetChar, resolved: true }))
        );
      }
    },
    [speed, maxIterations]
  );

  useEffect(() => {
    if (!started) return;

    lastTickRef.current = 0;
    animFrameRef.current = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(animFrameRef.current);
  }, [started, tick]);

  return (
    <span ref={containerRef} className={className} style={style}>
      {chars.map((c, i) => (
        <span key={i} aria-hidden="true">
          {c.current}
        </span>
      ))}
      <span className="sr-only">{text}</span>
    </span>
  );
}
