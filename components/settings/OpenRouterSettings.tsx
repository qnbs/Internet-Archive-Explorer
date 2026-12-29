import { useAtomValue, useSetAtom } from 'jotai';
import { Eye, EyeOff } from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { FIELD, PRIMARY_ACTION, SECONDARY_ACTION } from '@/components/ui/formStyles';
import { Modal } from '@/components/ui/Modal';
import { useAiOperation } from '@/hooks/useAiOperation';
import { useLanguage } from '@/hooks/useLanguage';
import {
  useOpenRouterAccess,
  useOpenRouterCatalog,
  useVerifyOpenRouter,
} from '@/hooks/useOpenRouter';
import { AiError } from '@/services/ai/errors';
import type { Model } from '@/services/ai/openrouter/catalog';
import {
  canSignInWithOpenRouter,
  discardOpenRouterAttempt,
  prepareOpenRouterSignIn,
} from '@/services/ai/openrouter/signIn';
import { setSettingAtom, settingsAtom } from '@/store/settings';
import { formatAiError } from '@/utils/aiErrorMessage';
import { leavePage } from '@/utils/leavePage';

function matches(
  model: Model,
  filters: { free: boolean; image: boolean; schema: boolean; search: string },
) {
  const tests = [
    !filters.free || model.price === 'free',
    !filters.image || model.images,
    !filters.schema || model.structured,
  ];
  if (tests.includes(false)) return false;
  return (model.id + ' ' + model.name).toLowerCase().includes(filters.search.trim().toLowerCase());
}
function ModelDescription({ model: m }: { model: Model }) {
  const { t, language } = useLanguage();
  return (
    <>
      {' '}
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
    </>
  );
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
            <ModelDescription model={m} />
          </button>
        </li>
      ))}
    </ul>
  );
}
function Filter({
  checked,
  change,
  children,
}: {
  checked: boolean;
  change: (value: boolean) => void;
  children: string;
}) {
  return (
    <label className="flex min-h-11 items-center gap-2">
      <input type="checkbox" checked={checked} onChange={(e) => change(e.target.checked)} />
      {children}
    </label>
  );
}

function CatalogStatus({
  time,
  pending,
  refresh,
  failure,
}: Omit<ReturnType<typeof useOpenRouterCatalog>, 'list'>) {
  const { t, language } = useLanguage();
  return (
    <>
      {' '}
      <button type="button" className={SECONDARY_ACTION} onClick={refresh} disabled={pending}>
        {t(time ? 'settings:provider.reload' : 'settings:provider.load')}
      </button>
      {time > 0 && <p className="text-sm text-soft">{new Date(time).toLocaleString(language)}</p>}
      {failure != null && <p role="alert">{formatAiError(failure, t)}</p>}
    </>
  );
}
function Catalog({ selected, onClose }: { selected: string; onClose: () => void }) {
  const { t } = useLanguage();

  const [search, setSearch] = useState('');
  const [free, setFree] = useState(true);
  const [image, setImage] = useState(false);
  const [schema, setSchema] = useState(false);
  const { list, time, pending, failure, refresh } = useOpenRouterCatalog();
  const filtered = list.filter((m) => matches(m, { free, image, schema, search }));
  return (
    <Modal title={t('settings:provider.models')} onClose={onClose}>
      <div className="space-y-3">
        <CatalogStatus time={time} pending={pending} refresh={refresh} failure={failure} />
        <input
          type="search"
          className={FIELD}
          aria-label={t('settings:provider.search')}
          placeholder={t('settings:provider.search')}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="flex flex-wrap gap-x-4">
          <Filter checked={free} change={setFree}>
            {t('settings:provider.freeOnly')}
          </Filter>
          <Filter checked={image} change={setImage}>
            {t('settings:provider.images')}
          </Filter>
          <Filter checked={schema} change={setSchema}>
            JSON
          </Filter>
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
  const { method, limits } = useOpenRouterAccess();
  const amount = (value?: number | null) =>
    value === null ? t('settings:provider.unlimited') : value === undefined ? '—' : value + ' USD';
  return (
    <>
      {method === 'sign-in' && <p role="status">{t('settings:provider.signInConnected')}</p>}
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
function ForgetKey({ onClear }: { onClear?: () => void }) {
  const { t } = useLanguage();
  const { connected, forget } = useOpenRouterAccess();
  if (!connected) return null;
  function forgetHere() {
    onClear?.();
    forget();
  }
  return (
    <button type="button" className={SECONDARY_ACTION} onClick={forgetHere}>
      {t('settings:provider.disconnect')}
    </button>
  );
}

function KeyField({
  draft,
  change,
  descriptionId,
}: {
  draft: string;
  change: (value: string) => void;
  descriptionId: string;
}) {
  const { t } = useLanguage();
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!draft) setVisible(false);
  }, [draft]);

  return (
    <>
      {' '}
      <label className="block font-bold" htmlFor="openrouter-key">
        {t('settings:provider.key')}
      </label>
      <div className="flex gap-2">
        <input
          id="openrouter-key"
          aria-describedby={descriptionId}
          className={FIELD + ' min-w-0'}
          type={visible ? 'text' : 'password'}
          autoComplete="off"
          spellCheck={false}
          value={draft}
          onChange={(e) => {
            change(e.target.value);
          }}
        />
        <button
          type="button"
          className={SECONDARY_ACTION}
          aria-label={t(visible ? 'settings:apiKey.hideKey' : 'settings:apiKey.showKey')}
          disabled={!draft}
          onClick={() => setVisible(!visible)}
        >
          {visible ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
        </button>
      </div>
    </>
  );
}

function navigateToOpenRouter(url: URL) {
  const resetOnBack = (event: PageTransitionEvent) => {
    if (event.persisted) discardOpenRouterAttempt();
  };
  window.addEventListener('pageshow', resetOnBack, { once: true });
  try {
    leavePage(() => window.location.assign(url.href));
  } catch {
    window.removeEventListener('pageshow', resetOnBack);
    discardOpenRouterAttempt();
    throw new AiError('UNAVAILABLE');
  }
}

function SignInAction({
  disabled,
  signIn,
}: {
  disabled: boolean;
  signIn: ReturnType<typeof useAiOperation>;
}) {
  const { t } = useLanguage();
  const hintId = useId();
  if (!canSignInWithOpenRouter()) {
    return (
      <p className="max-w-prose text-sm text-soft">{t('settings:provider.signInUnavailable')}</p>
    );
  }
  return (
    <div className="space-y-2">
      <button
        type="button"
        className={SECONDARY_ACTION}
        disabled={disabled || signIn.pending}
        aria-describedby={hintId}
        onClick={() => void signIn.run(prepareOpenRouterSignIn, navigateToOpenRouter)}
      >
        {t(signIn.pending ? 'settings:provider.loading' : 'settings:provider.signInAction')}
      </button>
      <p id={hintId} className="max-w-prose text-sm text-soft">
        {t('settings:provider.signInHint')}
      </p>
      {signIn.failure != null && <p role="alert">{formatAiError(signIn.failure, t)}</p>}
    </div>
  );
}

function KeyForm() {
  const { t } = useLanguage();
  const [draft, setDraft] = useState('');
  const keyPrivacyId = useId();

  const { pending, verify, failure, cancel } = useVerifyOpenRouter();
  const signIn = useAiOperation();
  const clear = () => {
    setDraft('');
  };
  return (
    <div className="space-y-4 py-4">
      <SignInAction disabled={pending} signIn={signIn} />
      <p id={keyPrivacyId} className="max-w-prose text-sm text-soft">
        {t('settings:provider.keyPrivacy')}
      </p>
      <KeyField
        draft={draft}
        descriptionId={keyPrivacyId}
        change={(value) => {
          cancel();
          setDraft(value);
        }}
      />
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className={PRIMARY_ACTION}
          disabled={!draft.trim() || pending || signIn.pending}
          onClick={() => void verify(draft, clear)}
        >
          {t(pending ? 'settings:provider.loading' : 'settings:provider.connect')}
        </button>
        <ForgetKey
          onClear={() => {
            cancel();
            signIn.cancel();
            discardOpenRouterAttempt();
            clear();
          }}
        />
      </div>
      {failure != null && <p role="alert">{formatAiError(failure, t)}</p>}
      <Usage />
      <p className="max-w-prose text-sm text-soft">{t('settings:provider.privacy')}</p>
    </div>
  );
}
function ModelPicker({ selected }: { selected: string }) {
  const { t } = useLanguage();
  const [show, setShow] = useState(false);
  return (
    <>
      {' '}
      <p className="font-bold [overflow-wrap:anywhere]">
        {selected || t('settings:provider.none')}
      </p>
      {selected === 'openrouter/free' && <p>{t('settings:provider.router')}</p>}
      <button type="button" className={SECONDARY_ACTION} onClick={() => setShow(true)}>
        {t('settings:provider.models')}
      </button>
      {show && <Catalog selected={selected} onClose={() => setShow(false)} />}
    </>
  );
}
export function OpenRouterSettings() {
  const { t } = useLanguage();
  const { openRouterModel, enableAiFeatures } = useAtomValue(settingsAtom);
  const selected = typeof openRouterModel === 'string' ? openRouterModel : '';

  if (!enableAiFeatures)
    return (
      <div className="space-y-3">
        <p>{t('common:aiErrors.disabled')}</p>
        <ForgetKey />
      </div>
    );
  return (
    <div className="space-y-3">
      <KeyForm />
      <ModelPicker selected={selected} />
    </div>
  );
}
