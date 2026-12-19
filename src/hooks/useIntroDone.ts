import { useEffect, useState } from 'react';
import { INTRO_EVENT, introSeen } from '../utils/intro';

/** True once the signature preloader has finished (or was already seen this session). */
export function useIntroDone(): boolean {
  const [done, setDone] = useState(introSeen);
  useEffect(() => {
    if (done) return;
    const onDone = () => setDone(true);
    window.addEventListener(INTRO_EVENT, onDone);
    return () => window.removeEventListener(INTRO_EVENT, onDone);
  }, [done]);
  return done;
}
