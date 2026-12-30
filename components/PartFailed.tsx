import { useSetAtom } from 'jotai';
import type React from 'react';
import { useEffect, useRef } from 'react';
import { toastAtom } from '@/store/toast';

/** In place of a dialog or panel that did not load. It says so and closes. */
export const PartFailed: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const showToast = useSetAtom(toastAtom);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const reason = navigator.onLine ? 'description' : 'offline';
    showToast({ type: 'error', i18nKey: `common:hubError.${reason}` });
    close.current();
  }, [showToast]);
  return null;
};
