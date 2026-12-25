import { useAtomValue } from 'jotai';
import { useEffect } from 'react';
import { isModalOpenAtom } from '@/store/app';

const isApple = /Mac|iPhone|iPad/.test(navigator.platform);

/** As printed on the keys of this computer. */
export const PALETTE_SHORTCUT = isApple ? '⌘ K' : 'Ctrl K';

/** Opens the command palette with Ctrl K or ⌘ K, unless another dialog is open. */
export const useCommandPaletteShortcut = (onOpen: () => void) => {
  const isModalOpen = useAtomValue(isModalOpenAtom);
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const hasModifier = event.ctrlKey !== event.metaKey && !event.altKey && !event.shiftKey;
      if (!hasModifier || event.key.toLowerCase() !== 'k') return;
      event.preventDefault();
      if (!isModalOpen) onOpen();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isModalOpen, onOpen]);
};
