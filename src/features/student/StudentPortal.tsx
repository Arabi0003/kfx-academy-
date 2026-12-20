import { Link, Route, Routes } from 'react-router-dom';
import PortalProvider from '../../app/PortalProvider';
import RequireRole from '../../app/RequireRole';
import { EmptyState } from '../../components/portal/ui';
import { ALL_ROLES } from '../../types/portal';
import AccountSettings from '../shared/AccountSettings';
import TicketThread from '../shared/TicketThread';
import CommunityPage from './CommunityPage';
import CourseView from './CourseView';
import Education, { AnalysisView } from './Education';
import LessonView from './LessonView';
import Mentorship from './Mentorship';
import MyLearning from './MyLearning';
import NotificationsPage from './NotificationsPage';
import Signals from './Signals';
import StudentDashboard from './StudentDashboard';
import StudentLayout from './StudentLayout';
import SupportPage from './SupportPage';

export default function StudentPortal() {
  return (
    <PortalProvider>
      <Routes>
        <Route
          element={
            <RequireRole roles={ALL_ROLES} loginPath="/login">
              <StudentLayout />
            </RequireRole>
          }
        >
          <Route index element={<StudentDashboard />} />
          <Route path="learning" element={<MyLearning />} />
          <Route path="learning/:courseId" element={<CourseView />} />
          <Route path="learning/:courseId/lesson/:lessonId" element={<LessonView />} />
          <Route path="education" element={<Education />} />
          <Route path="education/:id" element={<AnalysisView />} />
          <Route path="mentorship" element={<Mentorship />} />
          <Route path="signals" element={<Signals />} />
          <Route path="community" element={<CommunityPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="support" element={<SupportPage />} />
          <Route path="support/:id" element={<TicketThread staff={false} backTo="/student/support" />} />
          <Route path="profile" element={<AccountSettings title="My profile" />} />
          <Route path="*" element={<EmptyState title="Page not found" action={<Link className="pt-btn" to="/student">Back to my dashboard</Link>} />} />
        </Route>
      </Routes>
    </PortalProvider>
  );
}
