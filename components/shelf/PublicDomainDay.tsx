import { useQuery } from '@tanstack/react-query';
import type React from 'react';
import { LoadFailed } from '@/components/ui/LoadFailed';
import { useLanguage } from '@/hooks/useLanguage';
import { loadAreaTexts } from '@/store/i18n';
import { placeOfPublicDomainDay } from '@/utils/publicDomainPlace';

const loadShelf = async () => {
  const [{ default: Shelf }] = await Promise.all([
    import('./PublicDomainShelf'),
    loadAreaTexts('publicDomain'),
  ]);
  return { Shelf };
};

const LoadedDay: React.FC = () => {
  const { t } = useLanguage();
  const { data, error, refetch, isFetching } = useQuery({
    queryKey: ['publicDomainShelf'],
    queryFn: loadShelf,
    staleTime: Number.POSITIVE_INFINITY,
    retry: 0,
    // Without a connection it may still come from the offline cache, or else say that it failed.
    networkMode: 'always',
  });
  if (data) return <data.Shelf />;
  if (error) {
    return (
      <LoadFailed
        message={t('common:hubError.description')}
        isRetrying={isFetching}
        onRetry={() => void refetch()}
      />
    );
  }
  return <div className="min-h-[34rem]" aria-busy="true" />;
};

/** The shelf for Public Domain Day, if today is the time for it at this place. */
export const PublicDomainDay: React.FC<{ place: 'start' | 'books' }> = ({ place }) =>
  placeOfPublicDomainDay(new Date()) === place ? <LoadedDay /> : null;
