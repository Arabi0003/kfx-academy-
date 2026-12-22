import type { ReactNode } from 'react';
import { Link, Route, Routes } from 'react-router-dom';
import PortalProvider from '../../app/PortalProvider';
import { EmptyState } from '../../components/portal/ui';
import { usePortal } from '../../hooks/usePortal';
import { str } from '../../lib/rows';
import type { Area } from '../../types/portal';
import * as admin from '../admin/configs';
import StudentDetail from '../admin/students/StudentDetail';
import Reports from '../admin/analytics/Reports';
import AccountSettings from '../shared/AccountSettings';
import ResourceManager from '../shared/ResourceManager';
import type { ResourceConfig } from '../shared/resourceTypes';
import TicketThread from '../shared/TicketThread';
import RequireControl from './auth/RequireControl';
import ControlLogin from './auth/ControlLogin';
import ControlLayout from './ControlLayout';
import ControlDashboard from './dashboard/ControlDashboard';
import { AdminDetail, AdminsPage, PermissionsMatrix } from './administrators/AdminsPage';
import ContentEditor from './content/ContentEditor';
import { pagesConfig, sectionsConfig } from './content/contentConfigs';
import ThemeManager from './design/ThemeManager';
import HeroManager from './hero/HeroManager';
import MediaLibrary from './media/MediaLibrary';
import Inbox from './messages/Inbox';
import NotificationCentre from './notifications/NotificationCentre';
import SecurityCenter from './security/SecurityCenter';
import Deployments from './deployments/Deployments';
import SiteSettings from './settings/SiteSettings';
import '../../styles/control.css';

function Guard({ area, children }: { area: Area; children: ReactNode }) {
  const { can } = usePortal();
  if (!can(area)) return <EmptyState title="You do not have access to this area" text="Ask the owner if you need it." action={<Link className="pt-btn" to="/control">Back to the overview</Link>} />;
  return <>{children}</>;
}

function Manager({ config, area }: { config: ResourceConfig; area: Area }) {
  return (
    <Guard area={area}>
      <ResourceManager key={config.title} config={config} />
    </Guard>
  );
}

const relink = (cfg: ResourceConfig, to: (id: string) => string): ResourceConfig => ({
  ...cfg,
  rowActions: cfg.rowActions?.map((a) => (a.href ? { ...a, href: (r: Record<string, unknown>) => to(str(r, 'id')) } : a)),
});

const studentsCfg = relink(admin.studentsConfig, (id) => `/control/students/${id}`);
const ticketsCfg = relink(admin.ticketsConfig, (id) => `/control/support/${id}`);
const auditCfg: ResourceConfig = {
  ...admin.auditConfig,
  columns: [
    { key: 'created_at', label: 'When', format: 'datetime' },
    { key: 'actor.full_name', label: 'Actor' },
    { key: 'action', label: 'Action', format: 'badge' },
    { key: 'table_name', label: 'Resource' },
    { key: 'summary', label: 'Summary' },
    { key: 'status', label: 'Result', format: 'badge' },
  ],
  searchColumns: ['table_name', 'record_id', 'summary'],
};
const eventsCfg: ResourceConfig = {
  title: 'Security events',
  subtitle: 'Sign-ins, failed attempts, two-step verification, recovery codes and revoked sessions.',
  noun: 'event',
  table: 'security_events',
  select: '*,member:profiles(full_name)',
  columns: [
    { key: 'created_at', label: 'When', format: 'datetime' },
    { key: 'kind', label: 'Event', format: 'badge' },
    { key: 'email', label: 'Account' },
    { key: 'member.full_name', label: 'Name' },
    { key: 'ip', label: 'Address' },
  ],
  fields: [],
  searchColumns: ['email', 'ip'],
  filters: [{ name: 'kind', label: 'Event', options: ['login_success', 'login_failed', 'mfa_success', 'mfa_failed', 'mfa_enrolled', 'recovery_used', 'recovery_generated', 'session_revoked', 'suspicious', 'admin_created', 'mfa_reset', 'access_denied'].map((k) => ({ value: k, label: k.replace(/_/g, ' ') })) }],
  allowCreate: false,
  csvName: 'security-events',
  pageSize: 30,
};

export default function ControlPortal() {
  return (
    <PortalProvider>
      <Routes>
        <Route path="login" element={<ControlLogin />} />
        <Route element={<RequireControl><ControlLayout /></RequireControl>}>
          <Route index element={<ControlDashboard />} />
          <Route path="students" element={<Manager config={studentsCfg} area="students" />} />
          <Route path="students/:id" element={<Guard area="students"><StudentDetail basePath="/control" /></Guard>} />
          <Route path="applications" element={<Manager config={admin.applicationsConfig} area="students" />} />
          <Route path="enrolments" element={<Manager config={admin.enrollmentsConfig} area="students" />} />
          <Route path="administrators" element={<Guard area="admins"><AdminsPage /></Guard>} />
          <Route path="administrators/:userId" element={<Guard area="admins"><AdminDetail /></Guard>} />
          <Route path="permissions" element={<Guard area="roles"><PermissionsMatrix /></Guard>} />
          <Route path="pages" element={<Manager config={pagesConfig} area="content" />} />
          <Route path="sections" element={<Manager config={sectionsConfig} area="content" />} />
          <Route path="content/:entity/:id" element={<Guard area="content"><ContentEditor /></Guard>} />
          <Route path="hero" element={<Guard area="hero"><HeroManager /></Guard>} />
          <Route path="design" element={<Guard area="design"><ThemeManager /></Guard>} />
          <Route path="media" element={<Guard area="media"><MediaLibrary /></Guard>} />
          <Route path="site-settings" element={<Guard area="site_settings"><SiteSettings /></Guard>} />
          <Route path="messages" element={<Guard area="messages"><Inbox /></Guard>} />
          <Route path="notifications" element={<Guard area="notifications"><NotificationCentre /></Guard>} />
          <Route path="announcements" element={<Manager config={admin.announcementsConfig} area="community" />} />
          <Route path="support" element={<Manager config={ticketsCfg} area="support" />} />
          <Route path="support/:id" element={<Guard area="support"><TicketThread staff backTo="/control/support" /></Guard>} />
          <Route path="courses" element={<Manager config={admin.coursesConfig} area="courses" />} />
          <Route path="lessons" element={<Manager config={admin.lessonsConfig} area="courses" />} />
          <Route path="mentorship" element={<Manager config={admin.programmesConfig} area="mentorship" />} />
          <Route path="signals" element={<Manager config={admin.signalsConfig} area="signals" />} />
          <Route path="analysis" element={<Manager config={admin.analysesConfig} area="analysis" />} />
          <Route path="reports" element={<Guard area="reports"><Reports /></Guard>} />
          <Route path="security" element={<Guard area="security"><SecurityCenter /></Guard>} />
          <Route path="security/events" element={<Manager config={eventsCfg} area="security" />} />
          <Route path="audit" element={<Manager config={auditCfg} area="audit" />} />
          <Route path="deployments" element={<Guard area="deployments_view"><Deployments /></Guard>} />
          <Route path="account" element={<AccountSettings title="My account" />} />
          <Route path="*" element={<EmptyState title="Page not found" action={<Link className="pt-btn" to="/control">Back to the overview</Link>} />} />
        </Route>
      </Routes>
    </PortalProvider>
  );
}
