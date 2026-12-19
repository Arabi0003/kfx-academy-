import { Info } from 'lucide-react';

export interface NoticeState {
  kind: 'error' | 'success';
  text: string;
}

export function NotConnectedNotice() {
  return (
    <p className="notice notice--info">
      <Info size={18} aria-hidden="true" />
      <span>The account service is not connected yet. You can try the form, but nothing will be sent or saved until it is switched on.</span>
    </p>
  );
}

export default function AuthNotice({ notice }: { notice: NoticeState | null }) {
  if (!notice) return null;
  return (
    <p className={`notice notice--${notice.kind}`} role={notice.kind === 'error' ? 'alert' : 'status'}>
      {notice.text}
    </p>
  );
}
