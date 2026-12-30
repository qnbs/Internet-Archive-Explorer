import type { createStore } from 'jotai';
import { getItemMetadata } from '@/services/archiveService';
import {
  activeViewAtom,
  getDefaultView,
  isValidView,
  type ModalState,
  modalAtom,
  profileReturnViewAtom,
  selectedProfileAtom,
  sharedAddressAtom,
} from '@/store/app';
import {
  facetsAtom,
  isBrowsingAllAtom,
  searchNavigationPendingAtom,
  searchQueryAtom,
} from '@/store/search';
import {
  dialogName,
  isLinkable,
  isSimpleDialog,
  type Page,
  pageKey,
  readDialog,
  readPage,
  splitDialog,
  writeDialog,
  writePage,
} from '@/utils/appAddress';
import { toArchiveItemSummary } from '@/utils/archiveItemUtils';
import {
  firstStep,
  type Move,
  moveTo,
  nextStep,
  readStep,
  type Step,
  samePageStep,
  type Target,
  toState,
} from '@/utils/historySteps';
import { isLeavingPage } from '@/utils/leavePage';
import { keepScrollPlace, restoreScrollPlace } from '@/utils/scrollPlaces';
import { takeShare } from '@/utils/sharedLink';

/**
 * The one place that writes the address and the steps of the back button.
 *
 * - Going to another page (area, profile, search, filter) adds a step. Tidying up the address
 *   and typing on in the same search do not.
 * - An open dialog is a step of its own, so going back closes it first. Closing it by its button
 *   takes that step away again.
 * - Going back or forward brings the page, its search and its place on the screen back.
 *
 * `utils/historySteps.ts` decides which step follows, `utils/appAddress.ts` knows the address.
 */

type Store = ReturnType<typeof createStore>;

/** The browser answers `history.go()` later. If it never does, the app must not wait forever. */
const RETURN_LIMIT_MS = 1000;
/** After going back a dialog has this long to close. One that stays open gets its step back. */
const CLOSING_LIMIT_MS = 200;

interface OpenDialog {
  close: () => void;
  isClosing: boolean;
}

/** Dialogs that a view opened by itself. Those of `modalAtom` are known from the atom. */
const viewDialogs: OpenDialog[] = [];
const openViewDialogs = () => viewDialogs.filter(({ isClosing }) => !isClosing);
let onDialogsChange: () => void = () => undefined;

/** Lets the back button close a dialog. Returns the function that signs it off. */
export const addDialogStep = (close: () => void): (() => void) => {
  const dialog: OpenDialog = { close, isClosing: false };
  viewDialogs.push(dialog);
  onDialogsChange();
  return () => {
    viewDialogs.splice(viewDialogs.indexOf(dialog), 1);
    onDialogsChange();
  };
};

class AppHistory {
  private step = firstStep();
  /** Dialogs of earlier steps, to open them again without asking the archive. */
  private readonly dialogs = new Map<string, ModalState>();
  /** A dialog from the address whose find is still loading. */
  private loading: { dialog: string; page: string; abort: AbortController } | null = null;
  private returningTo: number | null = null;
  /** Differs from the page of the step if the browser refused to write that page. */
  private shownPage = '';
  private returnTimer: number | undefined;
  private closingTimer: number | undefined;
  private isScheduled = false;

  constructor(private readonly store: Store) {}

  start(): () => void {
    window.history.scrollRestoration = 'manual';
    this.readFirstAddress();
    const stop = this.listen();
    this.schedule();
    return () => {
      stop();
      window.clearTimeout(this.returnTimer);
      window.clearTimeout(this.closingTimer);
      this.loading?.abort.abort();
    };
  }

  private readFirstAddress() {
    const known = readStep();
    if (!known) this.readShare();
    const dialog = readDialog(new URLSearchParams(window.location.search));
    if (known) this.step = known;
    this.showPage(this.store.get(activeViewAtom));
    if (!known) {
      this.write(this.target(), { how: 'replace' });
      if (!dialog) return;
      // The page below a linked dialog is a step already, so that back closes the dialog.
      this.openDialog(dialog);
      this.write(this.target(), { how: 'push' });
      return;
    }
    if (dialog) this.openDialog(dialog);
    this.write({ ...this.target(), depth: known.below.length }, { how: 'replace' });
    restoreScrollPlace(known.key);
  }

  /** Turns what another app shared into an address of this app. */
  private readShare() {
    const params = new URLSearchParams(window.location.search);
    const share = takeShare(params);
    if (!share) return;
    if (share.address) {
      this.store.set(sharedAddressAtom, share.address);
      params.set('view', 'webArchive');
    } else if (share.words) {
      params.set('view', 'explore');
      params.set('q', share.words);
    }
    window.history.replaceState(window.history.state, '', `?${params}`);
  }

  private listen(): () => void {
    const atoms = [
      activeViewAtom,
      selectedProfileAtom,
      searchQueryAtom,
      facetsAtom,
      isBrowsingAllAtom,
      searchNavigationPendingAtom,
      modalAtom,
    ];
    const stops = atoms.map((atom) => this.store.sub(atom, this.schedule));
    const leave = () => keepScrollPlace(this.step.key, true);
    onDialogsChange = this.schedule;
    window.addEventListener('popstate', this.handleReturn);
    window.addEventListener('pagehide', leave);
    return () => {
      for (const stop of stops) stop();
      onDialogsChange = () => undefined;
      window.removeEventListener('popstate', this.handleReturn);
      window.removeEventListener('pagehide', leave);
    };
  }

  /** Several changes at once, such as closing a dialog and going to a page, are one step. */
  private readonly schedule = () => {
    if (this.isScheduled) return;
    this.isScheduled = true;
    queueMicrotask(() => {
      this.isScheduled = false;
      this.update();
    });
  };

  private page(): Page {
    const { store } = this;
    const view = store.get(activeViewAtom);
    return {
      view,
      query: store.get(searchQueryAtom),
      facets: store.get(facetsAtom),
      isBrowsingAll: store.get(isBrowsingAllAtom),
      profile: view === 'uploaderDetail' ? store.get(selectedProfileAtom) : null,
    };
  }

  /** The dialog of `modalAtom` that is open or about to open. */
  private dialog(): string | null {
    return this.loading?.dialog ?? dialogName(this.store.get(modalAtom));
  }

  private target(): Target {
    const page = this.page();
    const dialog = this.dialog();
    const params = new URLSearchParams(window.location.search);
    writePage(params, page, getDefaultView());
    writeDialog(params, dialog);
    const query = params.toString();
    return {
      url: query && `?${query}`,
      page: pageKey(params, page),
      profile: page.profile && {
        profile: page.profile,
        returnView: this.store.get(profileReturnViewAtom),
      },
      dialog,
      depth: openViewDialogs().length + (dialog ? 1 : 0),
    };
  }

  /** Somebody opened something else or went to another page while a find was loading. */
  private dropOutdatedFind() {
    if (!this.loading) return;
    const isOutdated =
      this.store.get(modalAtom).type !== 'none' || this.target().page !== this.loading.page;
    if (isOutdated) this.stopLoading();
  }

  private stopLoading() {
    this.loading?.abort.abort();
    this.loading = null;
  }

  private update() {
    this.dropOutdatedFind();
    // The step of a closed dialog is being taken away. What changed meanwhile comes afterwards.
    if (this.returningTo !== null || isLeavingPage()) return;
    const isSent = this.store.get(searchNavigationPendingAtom);
    if (isSent) this.store.set(searchNavigationPendingAtom, false);
    const target = this.target();
    const move = moveTo(this.step, target, isSent);
    if (move?.how === 'return') this.returnTo(move.index);
    else if (move) this.write(target, move);
  }

  private write(target: Target, move: Move) {
    const { step, shownPage } = this;
    const isPush = move.how === 'push';
    if (isPush && shownPage === step.page) keepScrollPlace(step.key);
    this.keepDialog(target.dialog);
    const next = nextStep(step, target, move);
    // A step that does not exist must not be taken away later. The next change writes it.
    if (this.writeAddress(next, target.url, isPush)) this.step = next;
    this.shownPage = target.page;
    // The first address of a visit is no change of page.
    const isOtherPage = shownPage !== '' && shownPage !== target.page;
    const isTypingOn = next.isTyping && !isPush;
    if (isOtherPage && !isTypingOn) window.scrollTo(0, 0);
  }

  /** Safari allows only a limited number of changes in a short time and refuses the others. */
  private writeAddress(step: Step, url: string, isPush: boolean): boolean {
    const { pathname, hash } = window.location;
    const state = toState(step);
    try {
      if (isPush) window.history.pushState(state, '', pathname + url);
      else {
        const known = { ...window.history.state, ...state };
        window.history.replaceState(known, '', pathname + url + hash);
      }
      return true;
    } catch {
      return false;
    }
  }

  /** Going forward opens the dialog again without asking the archive. */
  private keepDialog(dialog: string | null) {
    if (this.loading) return;
    if (dialog && isLinkable(dialog)) this.dialogs.set(dialog, this.store.get(modalAtom));
  }

  private returnTo(index: number) {
    this.returningTo = index;
    this.returnTimer = window.setTimeout(() => {
      this.returningTo = null;
      this.update();
    }, RETURN_LIMIT_MS);
    window.history.go(index - this.step.index);
  }

  private readonly handleReturn = () => {
    const from = this.step;
    const expected = this.returningTo;
    this.returningTo = null;
    window.clearTimeout(this.returnTimer);

    const step = readStep();
    if (!step) {
      this.step = samePageStep(from);
      this.writeAddress(this.step, window.location.search, false);
      return;
    }
    this.step = step;
    this.shownPage = step.page;
    if (step.index !== expected) this.showStep(step, from);
    this.schedule();
  };

  /** Somebody went back or forward. */
  private showStep(step: Step, from: Step) {
    this.closeViewDialogs(step.below.length - (step.dialog ? 1 : 0));
    this.showDialog(step.dialog);
    if (step.page === from.page) return;
    keepScrollPlace(from.key);
    this.showPage('explore');
    restoreScrollPlace(step.key);
  }

  /** Takes the page over from the address. `unnamed` is the area if the address names none. */
  private showPage(unnamed: Page['view']) {
    const { store } = this;
    const page = readPage(new URLSearchParams(window.location.search));
    // A link names the profile only. The step also knows where it was opened from.
    const profile =
      this.step.profile ??
      (page.profile && { profile: page.profile, returnView: 'uploaderHub' as const });
    // A search belongs to Discover, whatever area somebody chose to start with.
    let view = page.hasSearch ? 'explore' : unnamed;
    if (page.named !== null) view = isValidView(page.named) ? page.named : 'explore';
    if (view === 'uploaderDetail') {
      if (!profile) view = 'explore';
      else {
        store.set(selectedProfileAtom, profile.profile);
        store.set(profileReturnViewAtom, profile.returnView);
      }
    }
    store.set(activeViewAtom, view);
    store.set(searchQueryAtom, page.query);
    store.set(facetsAtom, page.facets);
    store.set(isBrowsingAllAtom, page.isBrowsingAll);
  }

  /** Closes the dialogs of the view until so many are left. */
  private closeViewDialogs(left: number) {
    for (const dialog of openViewDialogs().slice(Math.max(left, 0)).reverse()) {
      dialog.isClosing = true;
      dialog.close();
    }
    window.clearTimeout(this.closingTimer);
    this.closingTimer = window.setTimeout(() => {
      for (const dialog of viewDialogs) dialog.isClosing = false;
      this.schedule();
    }, CLOSING_LIMIT_MS);
  }

  /** Shows the dialog of a step, or none. */
  private showDialog(dialog: string | null) {
    if (dialog === this.dialog()) return;
    this.stopLoading();
    const modal = this.store.get(modalAtom);
    if (modal.type === 'confirmation') modal.options.onCancel?.();
    if (dialog && isLinkable(dialog)) this.openDialog(dialog);
    else if (modal.type !== 'none') this.store.set(modalAtom, { type: 'none' });
  }

  private openDialog(dialog: string) {
    const kept = this.dialogs.get(dialog);
    const known = kept ?? (isSimpleDialog(dialog) ? ({ type: dialog } as ModalState) : null);
    this.store.set(modalAtom, known ?? { type: 'none' });
    if (!known) void this.loadDialog(dialog);
  }

  private async loadDialog(dialog: string) {
    const { type, id } = splitDialog(dialog);
    const loading = { dialog, page: this.step.page, abort: new AbortController() };
    this.loading = loading;
    const metadata = await getItemMetadata(id, { signal: loading.abort.signal }).catch(() => null);
    // Somebody went on in the meantime.
    if (this.loading !== loading) return;
    this.loading = null;
    if (metadata) {
      this.store.set(modalAtom, { type, item: toArchiveItemSummary(metadata) } as ModalState);
    }
    this.schedule();
  }
}

/** Reads the address and keeps it up to date from then on. Returns the function that stops it. */
export const startAppHistory = (store: Store): (() => void) => new AppHistory(store).start();
