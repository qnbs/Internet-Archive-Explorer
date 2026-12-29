import { Bold, Italic, List, ListOrdered, Underline } from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import { sanitizeHtml } from '@/utils/sanitizer';

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  /** The name of the field for screen readers. */
  label: string;
  className?: string;
}

const ToolbarButton: React.FC<{
  onClick: (e: React.MouseEvent) => void;
  title: string;
  children: React.ReactNode;
}> = ({ onClick, title, children }) => (
  <button
    type="button"
    onMouseDown={(e) => e.preventDefault()}
    onClick={onClick}
    title={title}
    aria-label={title}
    className="flex h-11 w-11 items-center justify-center rounded-md text-ink hover:bg-raised focus-visible:outline focus-visible:outline-[3px] focus-visible:-outline-offset-[3px] focus-visible:outline-board"
  >
    {children}
  </button>
);

export const RichTextEditor: React.FC<RichTextEditorProps> = ({
  value,
  onChange,
  placeholder,
  label,
  className,
}) => {
  const { t } = useLanguage();
  const editorRef = useRef<HTMLDivElement>(null);
  const sanitizedValue = useMemo(() => sanitizeHtml(value), [value]);

  const handleCommand = (e: React.MouseEvent, command: string) => {
    e.preventDefault();
    document.execCommand(command, false);
    if (editorRef.current) {
      onChange(sanitizeHtml(editorRef.current.innerHTML));
      editorRef.current.focus();
    }
  };

  const handleInput = useCallback(
    (e: React.FormEvent<HTMLDivElement>) => {
      onChange(sanitizeHtml(e.currentTarget.innerHTML));
    },
    [onChange],
  );

  // This is a workaround to sync the div content if the value is updated externally (e.g. switching items)
  useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== sanitizedValue) {
      editorRef.current.innerHTML = sanitizedValue;
    }
  }, [sanitizedValue]);

  return (
    <div
      className={`flex h-full flex-col rounded-md border-2 border-edge bg-field focus-within:border-board focus-within:ring-2 focus-within:ring-board ${className || ''}`}
    >
      <div className="flex-shrink-0 flex items-center border-b-2 border-line">
        <ToolbarButton onClick={(e) => handleCommand(e, 'bold')} title={t('common:richText.bold')}>
          <Bold className="h-5 w-5" aria-hidden="true" />
        </ToolbarButton>
        <ToolbarButton
          onClick={(e) => handleCommand(e, 'italic')}
          title={t('common:richText.italic')}
        >
          <Italic className="h-5 w-5" aria-hidden="true" />
        </ToolbarButton>
        <ToolbarButton
          onClick={(e) => handleCommand(e, 'underline')}
          title={t('common:richText.underline')}
        >
          <Underline className="h-5 w-5" aria-hidden="true" />
        </ToolbarButton>
        <div className="w-px h-6 bg-line mx-1"></div>
        <ToolbarButton
          onClick={(e) => handleCommand(e, 'insertUnorderedList')}
          title={t('common:richText.unorderedList')}
        >
          <List className="h-5 w-5" aria-hidden="true" />
        </ToolbarButton>
        <ToolbarButton
          onClick={(e) => handleCommand(e, 'insertOrderedList')}
          title={t('common:richText.orderedList')}
        >
          <ListOrdered className="h-5 w-5" aria-hidden="true" />
        </ToolbarButton>
      </div>
      <div
        ref={editorRef}
        contentEditable
        role="textbox"
        aria-multiline="true"
        aria-label={label}
        tabIndex={0}
        onInput={handleInput}
        dangerouslySetInnerHTML={{ __html: sanitizedValue }}
        className="prose-editor w-full flex-grow bg-transparent p-3 text-ink overflow-y-auto resize-none focus:outline-none prose prose-sm dark:prose-invert max-w-none"
        data-placeholder={placeholder}
      />
    </div>
  );
};
