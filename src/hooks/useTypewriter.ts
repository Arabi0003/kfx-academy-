import { useEffect, useMemo, useState } from 'react';

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export interface TypewriterState {
  /** Number of characters visible in each line. */
  visible: number[];
  /** Index of the line currently being typed (last line once finished). */
  activeLine: number;
  done: boolean;
}

/** Types several lines one after another, with a short pause at the end of each line. */
export function useTypewriter(lines: string[], start: boolean, speed = 42): TypewriterState {
  const lengths = useMemo(() => lines.map((l) => l.length), [lines]);
  const total = useMemo(() => lengths.reduce((a, b) => a + b, 0), [lengths]);
  const boundaries = useMemo(() => {
    let acc = 0;
    return lengths.map((l) => (acc += l));
  }, [lengths]);
  const [n, setN] = useState(() => (prefersReducedMotion() ? total : 0));

  useEffect(() => {
    if (!start || n >= total) return;
    const pause = boundaries.includes(n) ? 320 : 0;
    const t = window.setTimeout(() => setN((v) => v + 1), speed + pause);
    return () => window.clearTimeout(t);
  }, [start, n, total, speed, boundaries]);

  let offset = 0;
  const visible = lengths.map((len) => {
    const shown = Math.max(0, Math.min(len, n - offset));
    offset += len;
    return shown;
  });
  const firstIncomplete = visible.findIndex((v, i) => v < lengths[i]);
  const activeLine = firstIncomplete === -1 ? lengths.length - 1 : firstIncomplete;
  return { visible, activeLine, done: n >= total };
}

/** Types a word, pauses, deletes it, then moves to the next word. */
export function useRotatingWords(words: readonly string[], active: boolean): string {
  const [text, setText] = useState(() => (prefersReducedMotion() ? words[0] : ''));
  const [index, setIndex] = useState(0);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!active || prefersReducedMotion()) return;
    const word = words[index % words.length];
    let delay = deleting ? 26 : 58;
    let step: () => void;
    if (!deleting && text === word) {
      delay = 1500;
      step = () => setDeleting(true);
    } else if (deleting && text === '') {
      delay = 320;
      step = () => {
        setDeleting(false);
        setIndex((v) => v + 1);
      };
    } else {
      step = () => setText(deleting ? word.slice(0, text.length - 1) : word.slice(0, text.length + 1));
    }
    const t = window.setTimeout(step, delay);
    return () => window.clearTimeout(t);
  }, [active, text, deleting, index, words]);

  return text;
}
