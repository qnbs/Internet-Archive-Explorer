import { useAtom } from 'jotai';
import { RefreshCw } from 'lucide-react';
import type React from 'react';
import { SECONDARY_ACTION } from '@/components/ui/formStyles';
import { Notice } from '@/components/ui/Notice';
import { useLanguage } from '@/hooks/useLanguage';
import { waitingWorkerAtom } from '@/store/pwa';
import { reloadPage } from '@/utils/leavePage';

/** The new version is already in charge, so loading the page again is all it needs. */
const UpdateNotification: React.FC = () => {
  const { t } = useLanguage();
  const [waitingWorker, setWaitingWorker] = useAtom(waitingWorkerAtom);
  if (!waitingWorker) return null;
  return (
    <Notice
      role="status"
      icon={<RefreshCw />}
      title={t('updateNotification:title')}
      text={t('updateNotification:message')}
      onDismiss={() => setWaitingWorker(null)}
    >
      <button type="button" onClick={reloadPage} className={SECONDARY_ACTION}>
        {t('updateNotification:refresh')}
      </button>
    </Notice>
  );
};

export default UpdateNotification;
