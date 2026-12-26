import React from 'react';
import { Modal } from '@/components/ui/Modal';
import { useLanguage } from '@/hooks/useLanguage';
import { useSearchAndGo } from '@/hooks/useSearchAndGo';
import type { ExtractedEntities } from '@/types';
import { AILoadingIndicator } from '../AILoadingIndicator';

interface AnalysisPaneProps {
  analysis: { type: 'summary' | 'entities'; data: string | ExtractedEntities } | null;
  kind: 'summary' | 'entities';
  isAnalyzing: boolean;
  onClose: () => void;
}

const EntitySection: React.FC<{ title: string; items: string[] }> = ({ title, items }) => {
  const searchAndGo = useSearchAndGo();
  if (!items || items.length === 0) return null;
  return (
    <div>
      <h4 className="font-semibold text-ink mb-2">{title}</h4>
      <div className="flex flex-wrap gap-2">
        {items.map((e, i) => (
          <button
            key={`${title}-${i}`}
            onClick={() => searchAndGo(`"${e}"`)}
            className="min-h-11 bg-raised text-link text-sm font-medium px-3 py-2 rounded-md focus-visible:outline focus-visible:outline-board"
          >
            {e}
          </button>
        ))}
      </div>
    </div>
  );
};

export const AnalysisPane: React.FC<AnalysisPaneProps> = ({
  analysis,
  kind,
  isAnalyzing,
  onClose,
}) => {
  const { t } = useLanguage();

  const renderContent = () => {
    if (isAnalyzing) {
      return <AILoadingIndicator type={kind} />;
    }

    if (!analysis) return null;

    if (analysis.type === 'summary') {
      return <p className="text-ink text-sm leading-relaxed">{analysis.data as string}</p>;
    }

    if (analysis.type === 'entities') {
      const entities = analysis.data as ExtractedEntities;
      return (
        <div className="space-y-4">
          <EntitySection title={t('common:people')} items={entities.people} />
          <EntitySection title={t('common:places')} items={entities.places} />
          <EntitySection title={t('common:organizations')} items={entities.organizations} />
          <EntitySection title={t('common:dates')} items={entities.dates} />
        </div>
      );
    }
  };

  return (
    <Modal
      title={
        kind === 'entities' ? t('scriptorium:reader.entityAnalysis') : t('aiTools:summaryTitle')
      }
      onClose={onClose}
    >
      <div className="whitespace-pre-wrap [overflow-wrap:anywhere]">{renderContent()}</div>
    </Modal>
  );
};
