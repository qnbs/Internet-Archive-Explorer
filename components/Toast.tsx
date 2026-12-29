import { Check, Info, TriangleAlert } from 'lucide-react';
import type React from 'react';
import { useEffect, useState } from 'react';
import { Notice } from '@/components/ui/Notice';
import { useToast } from '@/contexts/ToastContext';
import type { ToastMessage, ToastType } from '@/types';

const ICONS: Readonly<Record<ToastType, React.ReactNode>> = {
  success: <Check />,
  error: <TriangleAlert />,
  info: <Info />,
};

const Toast: React.FC<{ toast: ToastMessage; onDismiss: (id: string) => void }> = ({
  toast: { id, message, type, duration },
  onDismiss,
}) => {
  // Nobody loses a message while reading it or reaching for its button.
  const [isPointedAt, setIsPointedAt] = useState(false);
  const [hasFocus, setHasFocus] = useState(false);
  const isHeld = isPointedAt || hasFocus;
  useEffect(() => {
    if (!duration || isHeld) return;
    const timer = setTimeout(() => onDismiss(id), duration);
    return () => clearTimeout(timer);
  }, [id, duration, isHeld, onDismiss]);

  const isError = type === 'error';
  return (
    <Notice
      icon={ICONS[type]}
      text={message}
      isError={isError}
      role={isError ? 'alert' : 'status'}
      onDismiss={() => onDismiss(id)}
      onMouseEnter={() => setIsPointedAt(true)}
      onMouseLeave={() => setIsPointedAt(false)}
      onFocus={() => setHasFocus(true)}
      onBlur={() => setHasFocus(false)}
    />
  );
};

/** What just happened, the newest at the bottom. */
export const ToastList: React.FC = () => {
  const { toasts, removeToast } = useToast();
  return toasts.map((toast) => <Toast key={toast.id} toast={toast} onDismiss={removeToast} />);
};
