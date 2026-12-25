import { ChevronDown } from 'lucide-react';
import type React from 'react';
import { useState } from 'react';
import { Icon } from '@/components/icons/Icon';
import type { IconName } from '@/components/icons/iconPaths';
import { SECONDARY_ACTION } from '@/components/ui/formStyles';
import { Modal } from '@/components/ui/Modal';
import { useLanguage } from '@/hooks/useLanguage';

interface ShelfEntryProps {
  icon: IconName;
  label: string;
  count?: number;
  isActive: boolean;
  onClick: () => void;
}

/** One shelf in the list. The open one carries the label strip. */
export const ShelfEntry: React.FC<ShelfEntryProps> = ({
  icon,
  label,
  count,
  isActive,
  onClick,
}) => (
  <li>
    <button
      type="button"
      onClick={onClick}
      aria-current={isActive ? 'page' : undefined}
      className={`flex min-h-11 w-full items-center gap-3 rounded-md px-3 text-left font-semibold focus-visible:outline focus-visible:outline-[3px] focus-visible:-outline-offset-[3px] focus-visible:outline-board ${
        isActive
          ? 'bg-label text-label-ink shadow-[inset_0_-4px_0_rgb(var(--stripe))]'
          : 'text-ink hover:bg-raised'
      }`}
    >
      <Icon name={icon} className="h-5 w-5" />
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {count !== undefined && (
        <span className={`tabular-nums ${isActive ? '' : 'text-soft'}`}>{count}</span>
      )}
    </button>
  </li>
);

interface ShelfGroupProps {
  title: string;
  /** Stands beside the title, such as a button to add something. */
  action?: React.ReactNode;
  children: React.ReactNode;
}

export const ShelfGroup: React.FC<ShelfGroupProps> = ({ title, action, children }) => (
  <section aria-label={title}>
    <div className="flex min-h-11 items-center justify-between border-b-2 border-line pl-3">
      <h2 className="font-sans text-sm font-semibold text-soft">{title}</h2>
      {action}
    </div>
    <ul className="pt-1">{children}</ul>
  </section>
);

interface ShelfPickerProps {
  /** The name of the open shelf. */
  name: string;
  /** Gets a function that closes the dialog again. */
  children: (close: () => void) => React.ReactNode;
}

/** A phone has no room for the list of shelves, so it opens as a dialog. */
export const ShelfPicker: React.FC<ShelfPickerProps> = ({ name, children }) => {
  const { t } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const close = () => setIsOpen(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-haspopup="dialog"
        className={`w-full ${SECONDARY_ACTION} justify-between`}
      >
        <span className="min-w-0 truncate">{t('favorites:library.shelfNamed', { name })}</span>
        <ChevronDown className="h-5 w-5 shrink-0" aria-hidden />
      </button>
      {isOpen && (
        <Modal title={t('favorites:library.shelves')} onClose={close} size="sm">
          {children(close)}
        </Modal>
      )}
    </>
  );
};
