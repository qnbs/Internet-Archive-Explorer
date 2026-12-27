import { getDefaultStore, useAtomValue } from 'jotai';
import { useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getItemMetadata } from '@/services/archiveService';
import { type ModalState, modalAtom } from '@/store/app';
import type { ArchiveItemSummary } from '@/types';
import { toArchiveItemSummary } from '@/utils/archiveItemUtils';
import { acknowledgeSearchParams, patchSearchParams } from '@/utils/urlParamsSync';

const MODAL_PARAM = 'modal';
const ID_PARAM = 'id';

const ITEM_MODAL_TYPES = new Set<string>(['itemDetail', 'imageDetail', 'emulator', 'bookReader']);
const SIMPLE_MODAL_TYPES = new Set<string>(['commandPalette', 'pwaInstall']);

function isSyncableModalType(
  type: string,
): type is
  | 'itemDetail'
  | 'imageDetail'
  | 'emulator'
  | 'bookReader'
  | 'commandPalette'
  | 'pwaInstall' {
  return ITEM_MODAL_TYPES.has(type) || SIMPLE_MODAL_TYPES.has(type);
}

function getModalParamsKey(searchParams: URLSearchParams): string {
  return `${searchParams.get(MODAL_PARAM) ?? ''}\0${searchParams.get(ID_PARAM) ?? ''}`;
}

function getItemFromModal(state: ModalState): ArchiveItemSummary | undefined {
  if ('item' in state) {
    return state.item;
  }
  return undefined;
}

function getIdentifierFromState(state: ModalState): string | undefined {
  if ('id' in state && typeof state.id === 'string') {
    return state.id;
  }
  return getItemFromModal(state)?.identifier;
}

function isSameModalState(a: ModalState, b: ModalState): boolean {
  if (a.type !== b.type) return false;
  if (a.type === 'none' && b.type === 'none') return true;
  const aId = getIdentifierFromState(a);
  const bId = getIdentifierFromState(b);
  return aId === bId;
}

function getTargetModalParams(
  searchParams: URLSearchParams,
  modal: ModalState,
): { modal: string | null; id: string | null } | null {
  const { type } = modal;

  if (type === 'none') {
    if (!searchParams.has(MODAL_PARAM) && !searchParams.has(ID_PARAM)) return null;
    return { modal: null, id: null };
  }

  if (!isSyncableModalType(type)) return null;

  const item = getItemFromModal(modal);
  const nextId = item?.identifier ?? null;
  const currentModal = searchParams.get(MODAL_PARAM);
  const currentId = searchParams.get(ID_PARAM);

  if (currentModal === type && currentId === nextId) return null;

  return { modal: type, id: nextId };
}

function buildModalFromUrl(searchParams: URLSearchParams): ModalState | null {
  const type = searchParams.get(MODAL_PARAM);
  if (!type || !isSyncableModalType(type)) return null;

  if (SIMPLE_MODAL_TYPES.has(type)) {
    return { type } as ModalState;
  }

  const id = searchParams.get(ID_PARAM);
  if (!id) return null;

  return { type, id } as ModalState;
}

/**
 * Keeps the currently open modal in sync with `?modal=` and `?id=` query parameters.
 *
 * Supported modal types:
 * - Item modals: `?modal=itemDetail&id=<identifier>` (also imageDetail, emulator, bookReader)
 * - Simple modals: `?modal=commandPalette` or `?modal=pwaInstall`
 *
 * Closing a modal removes only the modal query parameters without clobbering
 * concurrent view or search updates.
 */
export function useModalUrlSync(): void {
  const modal = useAtomValue(modalAtom);
  const [searchParams, setSearchParams] = useSearchParams();
  const lastModalKeyRef = useRef(getModalParamsKey(searchParams));
  const searchParamsRef = useRef(searchParams);
  searchParamsRef.current = searchParams;
  const fetchingIdRef = useRef<string | null>(null);
  const restoreGenerationRef = useRef(0);
  const metadataAbortRef = useRef<AbortController | null>(null);
  const hasRestoredFromUrl = useRef(false);

  useEffect(() => {
    acknowledgeSearchParams(searchParams.toString());
    const currentModalKey = getModalParamsKey(searchParams);

    const clearModalParams = (paramsToPatch: URLSearchParams) => {
      lastModalKeyRef.current = '\0';
      patchSearchParams(
        paramsToPatch,
        setSearchParams,
        (params) => {
          params.delete(MODAL_PARAM);
          params.delete(ID_PARAM);
        },
        { replace: true },
      );
    };

    const restoreItemModal = (restored: ModalState, id: string) => {
      if (fetchingIdRef.current === id) return;

      metadataAbortRef.current?.abort();
      const generation = restoreGenerationRef.current + 1;
      restoreGenerationRef.current = generation;
      const controller = new AbortController();
      metadataAbortRef.current = controller;
      fetchingIdRef.current = id;

      getItemMetadata(id, { signal: controller.signal })
        .then((metadata) => {
          if (generation !== restoreGenerationRef.current) return;
          const urlModal = searchParamsRef.current.get(MODAL_PARAM);
          const urlId = searchParamsRef.current.get(ID_PARAM);
          if (urlModal !== restored.type || urlId !== id) {
            fetchingIdRef.current = null;
            return;
          }
          fetchingIdRef.current = null;
          const summary = toArchiveItemSummary(metadata);
          getDefaultStore().set(modalAtom, {
            type: restored.type,
            item: summary,
          } as ModalState);
        })
        .catch((error) => {
          if (error instanceof DOMException && error.name === 'AbortError') {
            return;
          }
          if (generation !== restoreGenerationRef.current) return;
          fetchingIdRef.current = null;
          clearModalParams(searchParamsRef.current);
        });
    };

    if (!hasRestoredFromUrl.current) {
      const restored = buildModalFromUrl(searchParams);
      if (!restored) {
        getDefaultStore().set(modalAtom, { type: 'none' });
        if (searchParams.has(MODAL_PARAM) || searchParams.has(ID_PARAM)) {
          clearModalParams(searchParams);
        } else {
          lastModalKeyRef.current = currentModalKey;
        }
      } else if (SIMPLE_MODAL_TYPES.has(restored.type)) {
        getDefaultStore().set(modalAtom, restored);
        lastModalKeyRef.current = currentModalKey;
      } else {
        const id = searchParams.get(ID_PARAM);
        if (id) {
          restoreItemModal(restored, id);
        }
        lastModalKeyRef.current = currentModalKey;
      }
      hasRestoredFromUrl.current = true;
      return;
    }

    if (lastModalKeyRef.current !== currentModalKey) {
      lastModalKeyRef.current = currentModalKey;
      const restored = buildModalFromUrl(searchParams);

      if (!restored) {
        metadataAbortRef.current?.abort();
        fetchingIdRef.current = null;
        if (modal.type !== 'none') {
          getDefaultStore().set(modalAtom, { type: 'none' });
        }
        if (searchParams.has(MODAL_PARAM) || searchParams.has(ID_PARAM)) {
          clearModalParams(searchParams);
        }
        return;
      }

      if (isSameModalState(modal, restored)) return;

      if (SIMPLE_MODAL_TYPES.has(restored.type)) {
        getDefaultStore().set(modalAtom, restored);
        return;
      }

      const id = searchParams.get(ID_PARAM);
      if (id) {
        restoreItemModal(restored, id);
      }
      return;
    }

    if (fetchingIdRef.current || getDefaultStore().get(modalAtom) !== modal) return;

    const target = getTargetModalParams(searchParams, modal);
    if (target) {
      lastModalKeyRef.current = `${target.modal ?? ''}\0${target.id ?? ''}`;
      patchSearchParams(
        searchParams,
        setSearchParams,
        (params) => {
          if (target.modal) {
            params.set(MODAL_PARAM, target.modal);
          } else {
            params.delete(MODAL_PARAM);
          }
          if (target.id) {
            params.set(ID_PARAM, target.id);
          } else {
            params.delete(ID_PARAM);
          }
        },
        { replace: true },
      );
    }
  }, [modal, searchParams, setSearchParams]);

  useEffect(
    () => () => {
      restoreGenerationRef.current += 1;
      metadataAbortRef.current?.abort();
      metadataAbortRef.current = null;
      fetchingIdRef.current = null;
      // Strict Mode restarts effects with the same refs after this cleanup.
      hasRestoredFromUrl.current = false;
    },
    [],
  );
}
