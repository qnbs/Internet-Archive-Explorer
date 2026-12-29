import { X } from 'lucide-react';
import type React from 'react';
import { useLanguage } from '@/hooks/useLanguage';

interface NoticeProps extends React.HTMLAttributes<HTMLDivElement> {
  icon: React.ReactNode;
  title?: string;
  text: string;
  isError?: boolean;
  onDismiss: () => void;
  /** Buttons for what to do about it. */
  children?: React.ReactNode;
}

/** A short message that lies above the page and can be closed. */
export const Notice: React.FC<NoticeProps> = ({
  icon,
  title,
  text,
  isError = false,
  onDismiss,
  children,
  ...rest
}) => {
  const { t } = useLanguage();
  return (
    <div
      {...rest}
      className={`pointer-events-auto flex animate-fade-in items-start gap-3 rounded-[10px] border-l-[6px] bg-raised p-2 pl-3 text-ink shadow-dialog ring-1 ring-line motion-reduce:animate-none ${isError ? 'border-stripe' : 'border-board'}`}
    >
      <span
        aria-hidden="true"
        className="mt-1.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-label text-label-ink [&>svg]:h-5 [&>svg]:w-5"
      >
        {icon}
      </span>
      <div className="min-w-0 flex-1 py-2.5 [overflow-wrap:anywhere]">
        {title && <p className="font-bold">{title}</p>}
        <p>{text}</p>
        {children && <div className="mt-3 flex flex-wrap gap-2">{children}</div>}
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label={t('common:close')}
        className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md hover:bg-page focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-board"
      >
        <X className="h-5 w-5" aria-hidden="true" />
      </button>
    </div>
  );
};
