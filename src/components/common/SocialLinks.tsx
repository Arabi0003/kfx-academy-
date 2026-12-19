import { FaInstagram, FaTelegram, FaTiktok, FaWhatsapp, FaXTwitter } from 'react-icons/fa6';
import type { IconType } from 'react-icons';
import { SOCIAL } from '../../data/site';
import { WHATSAPP_ENABLED, whatsappLink } from '../../lib/whatsapp';

interface Item {
  key: string;
  label: string;
  href: string;
  Icon: IconType;
}

const ITEMS: Item[] = [
  { key: 'telegram', label: 'Telegram', href: SOCIAL.telegram, Icon: FaTelegram },
  { key: 'tiktok', label: 'TikTok', href: SOCIAL.tiktok, Icon: FaTiktok },
  { key: 'x', label: 'X', href: SOCIAL.x, Icon: FaXTwitter },
  { key: 'instagram', label: 'Instagram', href: SOCIAL.instagram, Icon: FaInstagram },
  ...(WHATSAPP_ENABLED ? [{ key: 'whatsapp', label: 'WhatsApp', href: whatsappLink(), Icon: FaWhatsapp }] : []),
];

interface Props {
  labels?: boolean;
  className?: string;
}

export default function SocialLinks({ labels = true, className = '' }: Props) {
  return (
    <ul className={`social ${labels ? '' : 'social--icons'} ${className}`.trim()}>
      {ITEMS.map(({ key, label, href, Icon }) => (
        <li key={key}>
          <a className={`social__link social__link--${key}`} href={href} target="_blank" rel="noopener noreferrer" aria-label={`${label} (opens in a new tab)`}>
            <Icon size={20} aria-hidden="true" />
            {labels ? <span>{label}</span> : null}
          </a>
        </li>
      ))}
    </ul>
  );
}
