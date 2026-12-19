import { AnimatePresence, motion } from 'framer-motion';
import { FaWhatsapp } from 'react-icons/fa6';
import { useIntroDone } from '../../hooks/useIntroDone';
import { WHATSAPP_ENABLED, whatsappLink } from '../../lib/whatsapp';

/** Floating support button. Only rendered when a WhatsApp number is configured. */
export default function WhatsAppButton() {
  const ready = useIntroDone();
  if (!WHATSAPP_ENABLED) return null;
  return (
    <AnimatePresence>
      {ready ? (
        <motion.a
          key="wa"
          className="wa"
          href={whatsappLink()}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat with KFX Elite Trading Academy support on WhatsApp (opens in a new tab)"
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 1.2, type: 'spring', stiffness: 260, damping: 18 }}
        >
          <span className="wa__pulse" aria-hidden="true" />
          <FaWhatsapp size={30} aria-hidden="true" />
          <span className="wa__label">WhatsApp support</span>
        </motion.a>
      ) : null}
    </AnimatePresence>
  );
}
