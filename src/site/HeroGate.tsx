import Hero from '../components/hero/Hero';
import CustomHero from './CustomHero';
import { useSiteRuntime } from './runtime';

/** Shows the hero built into the site, or the text managed in the control centre when it has been switched on. */
export default function HeroGate() {
  const rt = useSiteRuntime();
  if (rt && rt.settings.hero_text_enabled === true) return <CustomHero rt={rt} />;
  return <Hero />;
}
