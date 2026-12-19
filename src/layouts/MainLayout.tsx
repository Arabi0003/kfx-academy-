import { Suspense } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import Navbar from '../components/navigation/Navbar';
import ScrollProgress from '../components/navigation/ScrollProgress';
import ScrollManager from '../components/navigation/ScrollManager';
import Footer from '../components/footer/Footer';
import Preloader from '../components/preloader/Preloader';
import WhatsAppButton from '../components/floating/WhatsAppButton';
import { EASE } from '../utils/motion';

export default function MainLayout() {
  const { pathname } = useLocation();
  const reduce = useReducedMotion();
  return (
    <div className="app">
      <Preloader />
      <ScrollManager />
      <ScrollProgress />
      <a className="skip-link" href="#main">Skip to content</a>
      <Navbar />
      <main id="main" tabIndex={-1}>
        <motion.div
          key={pathname}
          initial={{ opacity: 0, y: reduce ? 0 : 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: EASE }}
        >
          <Suspense fallback={<div className="route-wait" role="status">Loading…</div>}>
            <Outlet />
          </Suspense>
        </motion.div>
      </main>
      <Footer />
      <WhatsAppButton />
    </div>
  );
}
