import type React from 'react';
import type { IconName } from '@/components/icons/iconPaths';

export type View =
  | 'explore'
  | 'forYou'
  | 'library'
  | 'myArchive'
  | 'uploaderHub'
  | 'uploaderDetail'
  | 'books'
  | 'scriptorium'
  | 'movies'
  | 'audio'
  | 'image'
  | 'recroom'
  | 'settings'
  | 'help'
  | 'storyteller'
  | 'aiArchive'
  | 'webArchive';

export type ToastType = 'success' | 'error' | 'info';

export interface ToastMessage {
  id: string;
  message: string;
  type: ToastType;
  duration?: number;
}

export interface ConfirmationOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  confirmClass?: string;
  onConfirm: () => void | Promise<void>;
  onCancel?: () => void;
}

export interface Command {
  id: string;
  section: string;
  label: string;
  description?: string;
  icon?: React.ReactNode;
  action: () => void;
  keywords?: string;
}

export type CommandTranslateFn = (
  key: string,
  replacements?: Record<string, string | number>,
) => string;

export type CommandIconComponent = React.ComponentType<{ className?: string }>;

export interface NavCommandSpec {
  id: string;
  labelKey: string;
  descKey: string;
  icon?: CommandIconComponent;
  areaIcon?: IconName;
  view?: View;
  externalUrl?: string;
  keywords: string;
}
