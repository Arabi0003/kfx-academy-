import { useState } from 'react';
import type { UseFormRegisterReturn } from 'react-hook-form';
import { Eye, EyeOff } from 'lucide-react';

interface Props {
  id: string;
  registration: UseFormRegisterReturn;
  autoComplete: string;
  invalid: boolean;
}

export default function PasswordInput({ id, registration, autoComplete, invalid }: Props) {
  const [show, setShow] = useState(false);
  return (
    <div className="pw">
      <input id={id} className="input" type={show ? 'text' : 'password'} autoComplete={autoComplete} aria-invalid={invalid} {...registration} />
      <button type="button" className="pw__toggle" aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow((v) => !v)}>
        {show ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
}
