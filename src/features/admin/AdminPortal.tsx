import type { ReactNode } from 'react';
import { Link, Route, Routes } from 'react-router-dom';
import PortalProvider from '../../app/PortalProvider';
import RequireRole from '../../app/RequireRole';
import { EmptyState } from '../../components/portal/ui';
import { usePortal } from '../../hooks/usePortal';
import { STAFF_ROLES } from '../../types/portal';
import type { Area } from '../../types/portal';
import ResourceManager from '../shared/ResourceManager';
import type { ResourceConfig } from '../shared/resourceTypes';
import AccountSettings from '../shared/AccountSettings';
import TicketThread from '../shared/TicketThread';
import AdminLayout from './AdminLayout';
import AdminLoginPage from './AdminLoginPage';
import AdminDashboard from './dashboard/AdminDashboard';
import StudentDetail from './students/StudentDetail';
import WebsiteContent from './website/WebsiteContent';
import Reports from './analytics/Reports';
import * as c from './configs';

/** Hides a page the role may not use. The database enforces the same rule, this only gives a clear message. */
function Guard({ area, children }: { area: Area; children: ReactNode }) {
  const { can } = usePortal();
  if (!can(area)) return <EmptyState title="You do not have access to this area" text="Ask the Super Administrator if you need it." action={<Link className="pt-btn" to="/admin">Back to the dashboard</Link>} />;
  return <>{children}</>;
}

function Manager({ config, area }: { config: ResourceConfig; area: Area }) {
  return (
    <Guard area={area}>
      <ResourceManager key={config.title} config={config} />
    </Guard>
  );
}

export default function AdminPortal() {
  return (
    <PortalProvider>
      <Routes>
        <Route path="login" element={<AdminLoginPage />} />
        <Route
          element={
            <RequireRole roles={STAFF_ROLES} loginPath="/admin/login">
              <AdminLayout />
            </RequireRole>
          }
        >
          <Route index element={<AdminDashboard />} />
          <Route path="students" element={<Manager config={c.studentsConfig} area="students" />} />
          <Route path="students/:id" element={<Guard area="students"><StudentDetail /></Guard>} />
          <Route path="applications" element={<Manager config={c.applicationsConfig} area="students" />} />
          <Route path="enrolments" element={<Manager config={c.enrollmentsConfig} area="students" />} />
          <Route path="courses" element={<Manager config={c.coursesConfig} area="courses" />} />
          <Route path="categories" element={<Manager config={c.categoriesConfig} area="courses" />} />
          <Route path="modules" element={<Manager config={c.modulesConfig} area="courses" />} />
          <Route path="lessons" element={<Manager config={c.lessonsConfig} area="courses" />} />
          <Route path="materials" element={<Manager config={c.resourcesConfig} area="courses" />} />
          <Route path="paths" element={<Manager config={c.pathsConfig} area="courses" />} />
          <Route path="path-courses" element={<Manager config={c.pathCoursesConfig} area="courses" />} />
          <Route path="mentorship" element={<Manager config={c.programmesConfig} area="mentorship" />} />
          <Route path="mentorship-applications" element={<Manager config={c.mentorshipApplicationsConfig} area="mentorship" />} />
          <Route path="sessions" element={<Manager config={c.sessionsConfig} area="mentorship" />} />
          <Route path="attendance" element={<Manager config={c.attendanceConfig} area="mentorship" />} />
          <Route path="mentorship-resources" element={<Manager config={c.mentorshipResourcesConfig} area="mentorship" />} />
          <Route path="signals" element={<Manager config={c.signalsConfig} area="signals" />} />
          <Route path="analysis" element={<Manager config={c.analysesConfig} area="analysis" />} />
          <Route path="announcements" element={<Manager config={c.announcementsConfig} area="community" />} />
          <Route path="notifications" element={<Manager config={c.notificationsConfig} area="community" />} />
          <Route path="community" element={<Manager config={c.communityMembersConfig} area="community" />} />
          <Route path="support" element={<Manager config={c.ticketsConfig} area="support" />} />
          <Route path="support/:id" element={<Guard area="support"><TicketThread staff backTo="/admin/support" /></Guard>} />
          <Route path="website" element={<Guard area="website"><WebsiteContent /></Guard>} />
          <Route path="reports" element={<Guard area="reports"><Reports /></Guard>} />
          <Route path="settings" element={<AccountSettings title="My account" />} />
          <Route path="roles" element={<Manager config={c.rolesConfig} area="roles" />} />
          <Route path="system" element={<Manager config={c.systemConfig} area="settings" />} />
          <Route path="audit" element={<Manager config={c.auditConfig} area="audit" />} />
          <Route path="*" element={<EmptyState title="Page not found" action={<Link className="pt-btn" to="/admin">Back to the dashboard</Link>} />} />
        </Route>
      </Routes>
    </PortalProvider>
  );
}
