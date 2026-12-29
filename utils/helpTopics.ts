import type { IconName } from '@/components/icons/iconPaths';
import type { SettingsSection } from '@/store/settingsNavigation';
import type { View } from '@/types';
import { matchesWords } from '@/utils/sourceGuide';

/** Pages outside the app that explain more. Their names are in the help texts, under `links`. */
export const HELP_LINKS = {
  signUp: 'https://archive.org/account/signup',
  terms: 'https://archive.org/about/terms.php',
  uploadGuide: 'https://help.archive.org/help/uploading-a-basic-guide/',
  scannedBooks: 'https://help.archive.org/help/how-to-upload-scanned-images-to-make-a-book/',
  commandLine: 'https://archive.org/developers/internetarchive/index.html',
  accountGuide: 'https://help.archive.org/help/accounts-a-basic-guide/',
  archiveHelp: 'https://help.archive.org/',
  lendingGuide: 'https://help.archive.org/help/borrowing-from-the-lending-library/',
  loans: 'https://openlibrary.org/account/loans',
  sourceCode: 'https://github.com/qnbs/Internet-Archive-Explorer',
} as const;

export type HelpLink = keyof typeof HELP_LINKS;

export interface HelpQuestion {
  /**
   * The texts are `help:questions.<id>` and `help:answers.<id>`. `help:words.<id>` holds other words
   * that people may look for.
   */
  id: string;
  /** The area the answer is about. */
  view?: View;
  /** The part of the settings, if that is the area. */
  section?: SettingsSection;
  links?: readonly HelpLink[];
}

export interface HelpTopic {
  /** The name is `help:topics.<id>`. */
  id: string;
  icon: IconName;
  questions: readonly HelpQuestion[];
}

export const HELP_TOPICS: readonly HelpTopic[] = [
  {
    id: 'start',
    icon: 'home',
    questions: [
      { id: 'search' },
      { id: 'filters' },
      { id: 'areas' },
      { id: 'commands' },
      { id: 'install', view: 'settings', section: 'data' },
    ],
  },
  {
    id: 'finds',
    icon: 'search',
    questions: [
      { id: 'open' },
      { id: 'listen', view: 'audio' },
      { id: 'images', view: 'image' },
      { id: 'games', view: 'recroom' },
      { id: 'download' },
      { id: 'share' },
      { id: 'webPages', view: 'webArchive' },
    ],
  },
  {
    id: 'library',
    icon: 'crate',
    questions: [
      { id: 'save', view: 'library' },
      { id: 'collections', view: 'library' },
      { id: 'several', view: 'library' },
      { id: 'worksets', view: 'scriptorium' },
      { id: 'people', view: 'uploaderHub' },
      { id: 'myArchive', view: 'myArchive' },
    ],
  },
  {
    id: 'ai',
    icon: 'aiArchive',
    questions: [
      { id: 'aiSetup', view: 'settings', section: 'ai' },
      { id: 'aiSends' },
      { id: 'aiTasks' },
      { id: 'aiTrust', view: 'aiArchive' },
    ],
  },
  {
    id: 'trouble',
    icon: 'help',
    questions: [
      { id: 'notLoading' },
      { id: 'restricted' },
      { id: 'noFile' },
      { id: 'gameKeys' },
      { id: 'offline' },
      { id: 'stuck', view: 'settings', section: 'data' },
    ],
  },
  {
    id: 'lending',
    icon: 'books',
    questions: [
      { id: 'borrow', view: 'books', links: ['lendingGuide'] },
      { id: 'borrowOffline', links: ['lendingGuide'] },
      { id: 'return', links: ['loans', 'lendingGuide'] },
      { id: 'waitlist', links: ['lendingGuide'] },
    ],
  },
  {
    id: 'account',
    icon: 'people',
    questions: [
      { id: 'accountWhy', links: ['signUp'] },
      { id: 'accountNames', links: ['accountGuide'] },
      { id: 'accountEmail', links: ['accountGuide'] },
      { id: 'accountPicture', links: ['accountGuide'] },
      { id: 'accountLogin', links: ['archiveHelp'] },
    ],
  },
  {
    id: 'uploading',
    icon: 'box',
    questions: [
      { id: 'upload', links: ['uploadGuide', 'terms'] },
      { id: 'uploadDetails', links: ['uploadGuide'] },
      { id: 'uploadNames', links: ['uploadGuide'] },
      { id: 'uploadBook', links: ['scannedBooks'] },
      { id: 'uploadMany', links: ['commandLine'] },
    ],
  },
  {
    id: 'app',
    icon: 'settings',
    questions: [
      { id: 'adjust', view: 'settings' },
      { id: 'data', view: 'settings', section: 'data' },
      { id: 'official', links: ['sourceCode'] },
    ],
  },
];

/** All topics with the questions that fit the search. Topics without any are left out. */
export const findHelp = (query: string, t: (key: string) => string): HelpTopic[] =>
  HELP_TOPICS.map((topic) => ({
    ...topic,
    questions: topic.questions.filter(({ id }) =>
      matchesWords(query.trim(), [
        t(`help:topics.${topic.id}`),
        t(`help:questions.${id}`),
        t(`help:words.${id}`),
        t(`help:answers.${id}`),
      ]),
    ),
  })).filter(({ questions }) => questions.length > 0);
