import { useAtomValue } from 'jotai';
import type React from 'react';
import { useMemo, useState } from 'react';
import {
  AudioIcon,
  BookIcon,
  CollectionIcon,
  CompassIcon,
  HelpIcon,
  ImageIcon,
  InfoIcon,
  JoystickIcon,
  MovieIcon,
  SettingsIcon,
  SparklesIcon,
  StarIcon,
  UploadIcon,
  UsersIcon,
  WebIcon,
} from '@/components/Icons';
import { loadableTranslationsAtom } from '@/store/i18n';
import type { HelpTranslationNamespace } from '@/types';
import { logger } from '@/utils/logger';
import { useLanguage } from './useLanguage';

export interface HelpQuestion {
  q: string;
  a: string;
}

export interface HelpTopic {
  id: string;
  title: string;
  icon: string;
  questions: HelpQuestion[];
}

export const useHelpView = () => {
  const { t } = useLanguage();
  const loadableTranslations = useAtomValue(loadableTranslationsAtom);

  const [chosenId, setChosenId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const allTopics = useMemo<HelpTopic[]>(() => {
    if (loadableTranslations.state !== 'hasData') return [];
    const rootData = loadableTranslations.data as Record<string, unknown>;
    const topics = (rootData.help as HelpTranslationNamespace | undefined)?.topics;
    if (!Array.isArray(topics)) {
      logger.error('Help topics data is not an array:', topics);
      return [];
    }
    return topics.map((topic) => ({
      ...topic,
      title: t(`help:${topic.id}.title`),
      questions: topic.questions.map((qa) => ({ q: t(`help:${qa.q}`), a: t(`help:${qa.a}`) })),
    }));
  }, [loadableTranslations, t]);

  const filteredSidebarTopics = useMemo(() => {
    if (!searchQuery.trim()) {
      return allTopics;
    }
    const lowerQuery = searchQuery.toLowerCase();
    return allTopics.filter(
      (topic) =>
        topic.title.toLowerCase().includes(lowerQuery) ||
        topic.questions.some(
          (qa) =>
            qa.q.toLowerCase().includes(lowerQuery) || qa.a.toLowerCase().includes(lowerQuery),
        ),
    );
  }, [allTopics, searchQuery]);

  // Kept by its id, so that the open topic changes its language too.
  const activeTopic =
    filteredSidebarTopics.find(({ id }) => id === chosenId) ?? filteredSidebarTopics[0] ?? null;

  type IconComponent = React.ComponentType<{ className?: string }>;
  const iconMap: Record<string, IconComponent> = useMemo(
    () => ({
      HelpIcon,
      UsersIcon,
      BookIcon,
      MovieIcon,
      AudioIcon,
      ImageIcon,
      JoystickIcon,
      WebIcon,
      StarIcon,
      SettingsIcon,
      InfoIcon,
      CompassIcon,
      CollectionIcon,
      SparklesIcon,
      UploadIcon,
    }),
    [],
  );

  return {
    t,
    activeTopic,
    selectTopic: setChosenId,
    searchQuery,
    setSearchQuery,
    filteredSidebarTopics,
    iconMap,
  };
};

export type HelpViewContextType = ReturnType<typeof useHelpView>;
