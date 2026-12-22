import type { ReactNode } from 'react';
import { LOGO } from '../data/assets';
import { settingText, useSiteRuntime } from './runtime';

/**
 * When maintenance mode is on, visitors see a maintenance page instead of the public pages.
 * The dashboards (/control, /admin, /student) are outside this gate, so authorised staff can still work.
 * Note: this is a presentation gate on a static website, not a firewall.
 */
export default function MaintenanceGate({ children }: { children: ReactNode }) {
  const rt = useSiteRuntime();
  if (rt && rt.settings.maintenance_enabled === true) {
    return (
      <main className="maint">
        <img src={LOGO.small} alt={LOGO.alt} width={96} height={Math.round(96 / LOGO.aspect)} />
        <h1>We will be right back</h1>
        <p>{settingText(rt, 'maintenance_message') || 'We are making improvements and will be back shortly.'}</p>
      </main>
    );
  }
  return <>{children}</>;
}
