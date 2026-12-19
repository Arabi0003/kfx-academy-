import { lazy } from 'react';
import { Route, Routes } from 'react-router-dom';
import MainLayout from '../layouts/MainLayout';
import RequireAuth from './RequireAuth';
import Home from '../pages/Home';

const AboutPage = lazy(() => import('../pages/AboutPage'));
const EducationPage = lazy(() => import('../pages/EducationPage'));
const MethodologyPage = lazy(() => import('../pages/MethodologyPage'));
const InsightsPage = lazy(() => import('../pages/InsightsPage'));
const SignalsPage = lazy(() => import('../pages/SignalsPage'));
const MentorshipPage = lazy(() => import('../pages/MentorshipPage'));
const CommunityPage = lazy(() => import('../pages/CommunityPage'));
const PartnershipsPage = lazy(() => import('../pages/PartnershipsPage'));
const GalleryPage = lazy(() => import('../pages/GalleryPage'));
const FounderPage = lazy(() => import('../pages/FounderPage'));
const FounderJourneyPage = lazy(() => import('../pages/FounderJourneyPage'));
const FounderExperiencePage = lazy(() => import('../pages/FounderExperiencePage'));
const FounderVisionPage = lazy(() => import('../pages/FounderVisionPage'));
const ContactPage = lazy(() => import('../pages/ContactPage'));
const LoginPage = lazy(() => import('../pages/LoginPage'));
const SignUpPage = lazy(() => import('../pages/SignUpPage'));
const ForgotPasswordPage = lazy(() => import('../pages/ForgotPasswordPage'));
const PrivacyPage = lazy(() => import('../pages/PrivacyPage'));
const TermsPage = lazy(() => import('../pages/TermsPage'));
const RiskPage = lazy(() => import('../pages/RiskPage'));
const AuthCallbackPage = lazy(() => import('../pages/AuthCallbackPage'));
const AccountPage = lazy(() => import('../pages/AccountPage'));
const NotFound = lazy(() => import('../pages/NotFound'));

export default function App() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route index element={<Home />} />
        <Route path="about" element={<AboutPage />} />
        <Route path="education" element={<EducationPage />} />
        <Route path="methodology" element={<MethodologyPage />} />
        <Route path="market-insights" element={<InsightsPage />} />
        <Route path="signals" element={<SignalsPage />} />
        <Route path="mentorship" element={<MentorshipPage />} />
        <Route path="community" element={<CommunityPage />} />
        <Route path="partnerships" element={<PartnershipsPage />} />
        <Route path="gallery" element={<GalleryPage />} />
        <Route path="founder" element={<FounderPage />} />
        <Route path="founder/journey" element={<FounderJourneyPage />} />
        <Route path="founder/experience" element={<FounderExperiencePage />} />
        <Route path="founder/vision" element={<FounderVisionPage />} />
        <Route path="contact" element={<ContactPage />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="sign-up" element={<SignUpPage />} />
        <Route path="forgot-password" element={<ForgotPasswordPage />} />
        <Route path="privacy" element={<PrivacyPage />} />
        <Route path="terms" element={<TermsPage />} />
        <Route path="risk-disclaimer" element={<RiskPage />} />
        <Route path="auth/callback" element={<AuthCallbackPage />} />
        <Route
          path="account"
          element={
            <RequireAuth>
              <AccountPage />
            </RequireAuth>
          }
        />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
