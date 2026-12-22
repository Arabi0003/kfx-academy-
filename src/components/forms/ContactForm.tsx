import { useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Copy, Send } from 'lucide-react';
import { FaWhatsapp } from 'react-icons/fa6';
import Button from '../buttons/Button';
import Field from './Field';
import AuthNotice from './AuthNotice';
import type { NoticeState } from './AuthNotice';
import { SOCIAL } from '../../data/site';
import { contactSchema, TOPICS } from '../../lib/validation';
import type { ContactValues } from '../../lib/validation';
import { WHATSAPP_ENABLED, whatsappLink } from '../../lib/whatsapp';

import { saveContactMessage } from '../../lib/contactApi';
/**
 * There is no mail server behind this site, so the form never pretends to "send".
 * It validates, builds the message, and lets the visitor deliver it through WhatsApp or Telegram.
 */
export default function ContactForm() {
  const openedAt = useRef(Date.now());
  const [notice, setNotice] = useState<NoticeState | null>(null);
  const [draft, setDraft] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ContactValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: { name: '', email: '', topic: 'General enquiry', message: '', website: '' },
  });

  const onSubmit = (v: ContactValues) => {
    if (Date.now() - openedAt.current < 2500) {
      setNotice({ kind: 'error', text: 'Please take a moment to check your message, then try again.' });
      return;
    }
    const text = ['Hello KFX Elite Trading Academy,', '', `Name: ${v.name}`, v.email ? `Email: ${v.email}` : '', `Topic: ${v.topic}`, '', v.message]
      .filter((line, i) => line !== '' || i === 1 || i === 5)
      .join('\n');
    setDraft(text);
    setNotice(null);
    void saveContactMessage({ name: v.name, email: v.email ?? '', topic: v.topic, message: v.message }).then((saved) => {
      if (saved) setNotice({ kind: 'success', text: 'Your message was received by the academy. For a faster reply you can also send it through WhatsApp or Telegram below.' });
    });
  };

  const copy = async () => {
    if (!draft) return;
    try {
      await navigator.clipboard.writeText(draft);
      setNotice({ kind: 'success', text: 'Message copied. Paste it into your chat with us.' });
    } catch {
      setNotice({ kind: 'error', text: 'Could not copy automatically. Please select the text above and copy it.' });
    }
  };

  return (
    <div className="contact-form">
      <form className="form" onSubmit={handleSubmit(onSubmit)} noValidate>
        <Field label="Your name" htmlFor="c-name" error={errors.name?.message}>
          <input id="c-name" className="input" type="text" autoComplete="name" aria-invalid={Boolean(errors.name)} {...register('name')} />
        </Field>
        <Field label="Email (optional)" htmlFor="c-email" error={errors.email?.message}>
          <input id="c-email" className="input" type="email" autoComplete="email" aria-invalid={Boolean(errors.email)} {...register('email')} />
        </Field>
        <Field label="Topic" htmlFor="c-topic" error={errors.topic?.message}>
          <select id="c-topic" className="input" {...register('topic')}>
            {TOPICS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Message" htmlFor="c-message" error={errors.message?.message}>
          <textarea id="c-message" className="input input--area" rows={5} aria-invalid={Boolean(errors.message)} {...register('message')} />
        </Field>
        <div className="hp" aria-hidden="true">
          <label htmlFor="c-website">Leave this field empty</label>
          <input id="c-website" type="text" tabIndex={-1} autoComplete="off" {...register('website')} />
        </div>
        <Button type="submit" size="lg" className="form__submit">
          Prepare my message
        </Button>
        <p className="fine">Nothing is sent until you choose where to deliver it in the next step.</p>
      </form>

      {draft ? (
        <div className="draft glass" role="region" aria-label="Your prepared message">
          <p className="eyebrow">Your message is ready</p>
          <pre className="draft__text">{draft}</pre>
          <div className="btn-row">
            {WHATSAPP_ENABLED ? (
              <Button href={whatsappLink(draft)} size="lg" icon={<FaWhatsapp size={18} />}>
                Send on WhatsApp
              </Button>
            ) : null}
            <Button href={SOCIAL.telegram} size="lg" variant={WHATSAPP_ENABLED ? 'secondary' : 'primary'} icon={<Send size={18} />}>
              Open Telegram
            </Button>
            <Button size="lg" variant="ghost" icon={<Copy size={18} />} onClick={() => void copy()}>
              Copy message
            </Button>
          </div>
        </div>
      ) : null}
      <AuthNotice notice={notice} />
    </div>
  );
}
