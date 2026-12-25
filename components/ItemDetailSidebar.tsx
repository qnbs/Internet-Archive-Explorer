import { useSetAtom } from 'jotai';
import React from 'react';
import { useItemDetailContext } from '@/contexts/ItemDetailContext';
import { useLanguage } from '@/hooks/useLanguage';
import { modalAtom } from '@/store/app';
import type { ArchiveItemSummary } from '@/types';
import { formatIdentifierForDisplay } from '@/utils/formatter';
import { BookIcon, ExternalLinkIcon, InfoIcon, JoystickIcon } from './Icons';
import { ItemDetailCover } from './ItemDetailCover';

interface ItemDetailSidebarProps {
  onEmulate: (item: ArchiveItemSummary) => void;
  onCreatorSelect: (creator: string) => void;
  onUploaderSelect: (uploader: string) => void;
  /** Off where the image itself is already on screen. */
  showCover?: boolean;
}

const MetadataRow: React.FC<{ label: string; children: React.ReactNode; isButton?: boolean }> =
  React.memo(({ label, children, isButton }) => (
    <div className="flex justify-between items-start text-sm">
      <span className="font-semibold text-gray-500 dark:text-gray-400 flex-shrink-0 mr-2">
        {label}:
      </span>
      {isButton ? (
        <div className="min-w-0 text-right [overflow-wrap:anywhere]">{children}</div>
      ) : (
        <span
          className="text-gray-800 dark:text-gray-200 text-right truncate"
          title={typeof children === 'string' ? children : undefined}
        >
          {children}
        </span>
      )}
    </div>
  ));

export const ItemDetailSidebar: React.FC<ItemDetailSidebarProps> = ({
  onEmulate,
  onCreatorSelect,
  onUploaderSelect,
  showCover = true,
}) => {
  const { t, language } = useLanguage();
  const setModal = useSetAtom(modalAtom);
  const { item, metadata, playableMedia, mediaRef, mediaEventListeners } = useItemDetailContext();

  if (!metadata) return null; // Should be handled by parent layout

  const creators = Array.isArray(metadata.metadata.creator)
    ? metadata.metadata.creator
    : metadata.metadata.creator
      ? [metadata.metadata.creator]
      : [];
  const uploader = metadata.metadata.uploader;

  const handleCreatorClick = (creator: string) => onCreatorSelect(creator);
  const handleUploaderClick = (uploader: string) => onUploaderSelect(uploader);
  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleDateString(language, {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

  return (
    <div className="space-y-4">
      {showCover && <ItemDetailCover />}

      {playableMedia?.type === 'audio' && (
        <audio
          ref={mediaRef as React.RefObject<HTMLAudioElement>}
          src={playableMedia.url}
          onPlay={mediaEventListeners.onPlay}
          onPause={mediaEventListeners.onPause}
          onEnded={mediaEventListeners.onEnded}
          className="hidden"
        />
      )}

      {item.mediatype === 'software' && (
        <button
          onClick={() => onEmulate(item)}
          className="w-full flex items-center justify-center space-x-2 px-4 py-3 text-lg font-bold bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg transition-colors shadow-lg"
        >
          <JoystickIcon />
          <span>{t('recRoom:card.start')}</span>
        </button>
      )}

      {item.mediatype === 'texts' && (
        <button
          onClick={() => setModal({ type: 'bookReader', item })}
          className="w-full flex items-center justify-center space-x-2 px-4 py-3 text-lg font-bold bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg transition-colors shadow-lg"
        >
          <BookIcon />
          <span>{t('common:readNow')}</span>
        </button>
      )}

      {metadata.metadata['access-restricted-item'] === 'true' && (
        <div className="p-3 bg-yellow-500/10 text-yellow-300 rounded-lg border border-yellow-500/30 flex items-start space-x-2 text-sm">
          <InfoIcon className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <div>
            <span className="font-bold">{t('modals:details.restrictedAccess')}</span>:{' '}
            {t('modals:details.restrictedAccessDesc')}
          </div>
        </div>
      )}

      <div className="p-4 bg-gray-50 dark:bg-gray-900/50 rounded-lg border border-gray-200 dark:border-gray-700 space-y-2">
        <MetadataRow label={t('common:mediaType')}>
          <span className="capitalize">{item.mediatype}</span>
        </MetadataRow>
        {creators.length > 0 && (
          <MetadataRow label={t('common:creator')} isButton>
            <div className="flex flex-col items-end">
              {creators.map((c, i) => (
                <button
                  key={i}
                  onClick={() => handleCreatorClick(c)}
                  className="text-cyan-600 dark:text-cyan-400 hover:underline ml-1 truncate"
                  title={t('modals:details.searchByCreator', { creator: c })}
                >
                  {c}
                </button>
              ))}
            </div>
          </MetadataRow>
        )}
        {uploader && (
          <MetadataRow label={t('common:uploader')} isButton>
            <button
              onClick={() => handleUploaderClick(uploader)}
              className="text-cyan-600 dark:text-cyan-400 hover:underline truncate"
              title={t('modals:details.viewUploaderProfile', {
                uploader: formatIdentifierForDisplay(uploader),
              })}
            >
              {formatIdentifierForDisplay(uploader)}
            </button>
          </MetadataRow>
        )}
        <MetadataRow label={t('common:published')}>{formatDate(item.publicdate)}</MetadataRow>
        {metadata.metadata.licenseurl && (
          <MetadataRow label={t('common:license')}>
            <a
              href={metadata.metadata.licenseurl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-cyan-600 dark:text-cyan-400 hover:underline truncate"
            >
              {t('common:viewLicense')}
            </a>
          </MetadataRow>
        )}
        {typeof item.downloads === 'number' && (
          <MetadataRow label={t('common:downloadsTotal')}>
            {item.downloads.toLocaleString(language)}
          </MetadataRow>
        )}
        <MetadataRow label={t('common:archivePage')} isButton>
          <a
            href={`https://archive.org/details/${item.identifier}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center text-cyan-600 dark:text-cyan-400 hover:underline"
            title={t('common:viewOnArchive')}
          >
            <span>{t('common:viewOnArchive')}</span>
            <ExternalLinkIcon className="w-4 h-4 ml-1 flex-shrink-0" />
          </a>
        </MetadataRow>
      </div>
    </div>
  );
};
