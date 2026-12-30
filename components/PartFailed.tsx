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
    showToast({ type: 'error', i18nKey: 'common:hubError.description' });
    close.current();
  }, [showToast]);
  return null;
};
