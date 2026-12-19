import { WHATSAPP_NUMBER } from '../data/contact';

export const WHATSAPP_ENABLED = WHATSAPP_NUMBER.length >= 8;
export const WHATSAPP_DISPLAY = '+234 706 899 4740';
export const WHATSAPP_DEFAULT_MESSAGE = 'Hello KFX ELITE TRADING ACADEMY, I visited your website and would like to make an enquiry. Please assist me.';

export function whatsappLink(text: string = WHATSAPP_DEFAULT_MESSAGE): string {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}
