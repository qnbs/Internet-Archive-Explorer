import { useAtomValue } from 'jotai';
import type React from 'react';
import { useEffect, useId, useRef } from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import { foundSettingAtom } from '@/store/settingsNavigation';
import { type SettingId, sectionOf } from '@/utils/settingsIndex';

export interface ControlLabels {
  'aria-labelledby': string;
  'aria-describedby': string;
}

interface SettingRowProps {
  id: SettingId;
  /** Beside the name instead of below it, for something as small as a switch. */
  isInline?: boolean;
  children: (labels: ControlLabels) => React.ReactNode;
}

const CONTROLS = 'button:not(:disabled), input:not(:disabled), select, a[href]';

/** A setting: name, explanation and control. */
export const SettingRow: React.FC<SettingRowProps> = ({ id, isInline = false, children }) => {
  const { t } = useLanguage();
  const baseId = useId();
  const rowRef = useRef<HTMLDivElement>(null);
  const isFound = useAtomValue(foundSettingAtom) === id;
  const section = sectionOf(id);
  const text = `settings:${section}.${id}`;
  // The data section has headings of its own above its rows.
  const Name = section === 'data' ? 'h4' : 'h3';

  useEffect(() => {
    const row = rowRef.current;
    if (!isFound || !row) return;
    row.scrollIntoView({ block: 'center' });
    row.querySelector<HTMLElement>(CONTROLS)?.focus({ preventScroll: true });
  }, [isFound]);

  return (
    <div
      ref={rowRef}
      data-setting={id}
      className={`flex gap-x-6 gap-y-3 border-b border-line py-4 last:border-b-0 ${
        isInline ? 'items-start justify-between' : 'flex-col lg:flex-row lg:justify-between'
      } ${isFound ? 'rounded-md outline outline-[3px] outline-offset-4 outline-board' : ''}`}
    >
      <div className="min-w-0 max-w-[60ch] flex-1">
        <Name id={`${baseId}-name`} className="font-sans font-semibold text-ink">
          {t(text)}
        </Name>
        <p id={`${baseId}-about`} className="mt-0.5 text-sm text-soft">
          {t(`${text}Desc`)}
        </p>
      </div>
      <div className={isInline ? 'shrink-0' : 'min-w-0 max-w-full lg:max-w-[66%]'}>
        {children({
          'aria-labelledby': `${baseId}-name`,
          'aria-describedby': `${baseId}-about`,
        })}
      </div>
    </div>
  );
};
