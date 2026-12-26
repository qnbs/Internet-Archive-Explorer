import { useAtomValue, useSetAtom } from 'jotai';
import { Eye, EyeOff } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { FIELD, PRIMARY_ACTION, SECONDARY_ACTION } from '@/components/ui/formStyles';
import { Modal } from '@/components/ui/Modal';
import { useLanguage } from '@/hooks/useLanguage';
import { fetchCatalog, type Model } from '@/services/ai/openrouter/catalog';
import { connect, disconnect, limitsAtom } from '@/services/ai/openrouter/connection';
import { setSettingAtom, settingsAtom } from '@/store/settings';
import { formatAiError } from '@/utils/aiErrorMessage';

function useOperation() {
  const current = useRef<AbortController | null>(null);
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<unknown>(null);
  useEffect(() => () => current.current?.abort(), []);
  function cancel() {
    current.current?.abort();
    current.current = null;
    setPending(false);
    setFailure(null);
  }
  async function run<T>(work: (signal: AbortSignal) => Promise<T>, done: (value: T) => void) {
    if (current.current) return;
    const controller = new AbortController();
    current.current = controller;
    setPending(true);
    setFailure(null);
    try {
      const value = await work(controller.signal);
      if (!controller.signal.aborted) done(value);
    } catch (error) {
      if (!controller.signal.aborted) setFailure(error);
    } finally {
      if (current.current === controller && !controller.signal.aborted) {
        current.current = null;
        setPending(false);
      }
    }
  }
  return { run, pending, failure, cancel };
}

function matches(
  model: Model,
  filters: { free: boolean; image: boolean; schema: boolean; search: string },
) {
  if (filters.free && model.price !== 'free') return false;
  if (filters.image && !model.images) return false;
  if (filters.schema && !model.structured) return false;
  return (model.id + ' ' + model.name).toLowerCase().includes(filters.search.trim().toLowerCase());
}
function Results({
  filtered,
  disabled,
  selected,
  onClose,
}: {
  filtered: Model[];
  disabled: boolean;
  selected: string;
  onClose: () => void;
}) {
  const { t, language } = useLanguage();
  const save = useSetAtom(setSettingAtom);
  return (
    <ul className="divide-y divide-line">
      {filtered.map((m) => (
        <li key={m.id}>
          <button
            type="button"
            aria-pressed={selected === m.id}
            disabled={disabled || m.price !== 'free'}
            className="block min-h-11 w-full rounded-md p-3 text-left hover:bg-raised focus-visible:outline focus-visible:outline-board aria-pressed:bg-label aria-pressed:text-label-ink disabled:cursor-not-allowed [overflow-wrap:anywhere]"
            onClick={() => {
              save({ key: 'openRouterModel', value: m.id });
              onClose();
            }}
          >
            <strong>{m.name}</strong>
            <span className="block">{m.id}</span>
            <span className="block text-sm">
              {[
                t('settings:provider.' + m.price),
                m.context.toLocaleString(language) + ' ' + t('settings:provider.tokens'),
                m.images && t('settings:provider.images'),
                m.structured && 'JSON',
                m.expires,
              ]
                .filter(Boolean)
                .join(' · ')}
            </span>
            {m.id === 'openrouter/free' && <span>{t('settings:provider.router')}</span>}
          </button>
        </li>
      ))}
    </ul>
  );
}
function Catalog({ selected, onClose }: { selected: string; onClose: () => void }) {
  const { t, language } = useLanguage();

  const [list, setList] = useState<Model[]>([]);
  const [time, setTime] = useState(0);
  const [search, setSearch] = useState('');
  const [free, setFree] = useState(true);
  const [image, setImage] = useState(false);
  const [schema, setSchema] = useState(false);
  const { run, pending, failure } = useOperation();
  function refresh() {
    void run(fetchCatalog, (models) => {
      setList(models);
      setTime(Date.now());
    });
  }
  const filtered = list.filter((m) => matches(m, { free, image, schema, search }));
  return (
    <Modal title={t('settings:provider.models')} onClose={onClose}>
      <div className="space-y-3">
        <button type="button" className={SECONDARY_ACTION} onClick={refresh} disabled={pending}>
          {t(time ? 'settings:provider.reload' : 'settings:provider.load')}
        </button>
        {time > 0 && <p className="text-sm text-soft">{new Date(time).toLocaleString(language)}</p>}
        {failure != null && <p role="alert">{formatAiError(failure, t)}</p>}
        <input
          type="search"
          className={FIELD}
          aria-label={t('settings:provider.search')}
          placeholder={t('settings:provider.search')}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="flex flex-wrap gap-x-4">
          <label className="flex min-h-11 items-center gap-2">
            <input type="checkbox" checked={free} onChange={(e) => setFree(e.target.checked)} />
            {t('settings:provider.freeOnly')}
          </label>
          <label className="flex min-h-11 items-center gap-2">
            <input type="checkbox" checked={image} onChange={(e) => setImage(e.target.checked)} />
            {t('settings:provider.images')}
          </label>
          <label className="flex min-h-11 items-center gap-2">
            <input type="checkbox" checked={schema} onChange={(e) => setSchema(e.target.checked)} />
            JSON
          </label>
        </div>
        <p role="status">
          {pending
            ? t('settings:provider.loading')
            : t('settings:provider.count', { count: filtered.length })}
        </p>
        <Results
          filtered={filtered}
          disabled={pending || !!failure}
          selected={selected}
          onClose={onClose}
        />
      </div>
    </Modal>
  );
}

function Usage() {
  const { t } = useLanguage();
  const limits = useAtomValue(limitsAtom);
  const amount = (value?: number | null) =>
    value === null ? t('settings:provider.unlimited') : value === undefined ? '—' : value + ' USD';
  return (
    <>
      {' '}
      {limits && (
        <p role="status">
          {t('settings:provider.checked', {
            used: amount(limits.usage),
            limit: amount(limits.limit),
            remaining: amount(limits.limit_remaining),
          })}
        </p>
      )}
    </>
  );
}
function KeyForm() {
  const { t } = useLanguage();
  const limits = useAtomValue(limitsAtom);
  const [draft, setDraft] = useState('');
  const [visible, setVisible] = useState(false);
  const { pending, run, failure, cancel } = useOperation();
  const clear = () => {
    setDraft('');
    setVisible(false);
  };
  return (
    <div className="space-y-4 py-4">
      <p className="max-w-prose text-soft">{t('settings:provider.privacy')}</p>
      <label className="block font-bold" htmlFor="openrouter-key">
        {t('settings:provider.key')}
      </label>
      <div className="flex gap-2">
        <input
          id="openrouter-key"
          className={FIELD + ' min-w-0'}
          type={visible ? 'text' : 'password'}
          autoComplete="off"
          spellCheck={false}
          value={draft}
          onChange={(e) => {
            cancel();
            setDraft(e.target.value);
          }}
        />
        <button
          type="button"
          className={SECONDARY_ACTION}
          aria-label={t(visible ? 'settings:apiKey.hideKey' : 'settings:apiKey.showKey')}
          onClick={() => setVisible(!visible)}
        >
          {visible ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
        </button>
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className={PRIMARY_ACTION}
          disabled={!draft.trim() || pending}
          onClick={() => void run((signal) => connect(draft, signal), clear)}
        >
          {t(pending ? 'settings:provider.loading' : 'settings:provider.connect')}
        </button>
        {limits && (
          <button
            type="button"
            className={SECONDARY_ACTION}
            onClick={() => {
              cancel();
              disconnect();
              clear();
            }}
          >
            {t('settings:provider.disconnect')}
          </button>
        )}
      </div>
      {failure != null && <p role="alert">{formatAiError(failure, t)}</p>}
      <Usage />
    </div>
  );
}
export function OpenRouterSettings() {
  const { t } = useLanguage();
  const { openRouterModel, enableAiFeatures } = useAtomValue(settingsAtom);
  const selected = typeof openRouterModel === 'string' ? openRouterModel : '';
  const [show, setShow] = useState(false);
  if (!enableAiFeatures) return <p>{t('common:aiErrors.disabled')}</p>;
  return (
    <div className="space-y-3">
      <KeyForm />
      <p className="font-bold [overflow-wrap:anywhere]">
        {selected || t('settings:provider.none')}
      </p>
      {selected === 'openrouter/free' && <p>{t('settings:provider.router')}</p>}
      <button type="button" className={SECONDARY_ACTION} onClick={() => setShow(true)}>
        {t('settings:provider.models')}
      </button>
      {show && <Catalog selected={selected} onClose={() => setShow(false)} />}
    </div>
  );
}
