import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { ChoiceField, LanguageField } from '@/components/ui/ChoiceField';
import { Modal } from '@/components/ui/Modal';

vi.mock('@/hooks/useLanguage', () => ({
  useLanguage: () => ({ t: (key: string) => key, language: 'de' }),
}));
afterEach(cleanup);

it('opens without the keyboard, lets one stop represent the list and restores the trigger', async () => {
  const user = userEvent.setup();
  const pick = vi.fn();
  render(
    <>
      <label htmlFor="find">Sprache</label>
      <LanguageField id="find" onPick={pick} />
    </>,
  );
  const trigger = screen.getByLabelText('Sprache');
  await user.click(trigger);
  const dialog = screen.getByRole('dialog');
  const list = within(dialog).getByRole('group');
  await waitFor(() => expect(list.contains(document.activeElement)).toBe(true));
  expect(list.querySelectorAll('button[tabindex="0"]').length).toBe(1);
  await user.click(within(dialog).getByRole('searchbox'));
  await user.keyboard('ger{ArrowDown}{Enter}');
  expect(pick).toHaveBeenCalledWith('German');
  await waitFor(() => expect(document.activeElement).toBe(trigger));
});

it('cancels the inner menu alone and skips disabled values', async () => {
  const user = userEvent.setup();
  const close = vi.fn();
  const pick = vi.fn();
  render(
    <Modal title="Parent" onClose={close}>
      <ChoiceField
        aria-label="Sort"
        value="one"
        onPick={pick}
        options={[
          { value: 'one', label: 'One' },
          { value: 'two', label: 'Two', disabled: true },
          { value: 'three', label: 'Three' },
        ]}
      />
    </Modal>,
  );
  const trigger = screen.getByRole('button', { name: 'Sort' });
  await user.click(trigger);
  const [, innerDialog] = screen.getAllByRole('dialog');
  await waitFor(() => {
    expect(innerDialog.contains(document.activeElement)).toBe(true);
    expect(document.activeElement?.textContent).toBe('One');
  });
  await user.keyboard('{ArrowDown}');
  expect(document.activeElement?.textContent).toBe('Three');
  await user.keyboard('{Home}');
  expect(document.activeElement?.textContent).toBe('One');
  await user.keyboard('{End}');
  expect(document.activeElement?.textContent).toBe('Three');
  await user.keyboard('{Escape}');
  await waitFor(() => expect(document.activeElement).toBe(trigger));
  expect(screen.getAllByRole('dialog')).toHaveLength(1);
  expect(close).not.toHaveBeenCalled();
  expect(pick).not.toHaveBeenCalled();
});

it('supports Home/End navigation, custom archive values, and clearing the search input', async () => {
  const user = userEvent.setup();
  const pick = vi.fn();
  render(
    <>
      <label htmlFor="lang">Sprache</label>
      <LanguageField id="lang" onPick={pick} />
    </>,
  );
  await user.click(screen.getByLabelText('Sprache'));
  const dialog = screen.getByRole('dialog');
  const searchbox = within(dialog).getByRole('searchbox');

  await user.click(searchbox);
  await user.type(searchbox, 'qaa-custom');
  expect(within(dialog).getByText('searchPopover:picker.raw')).toBeTruthy();

  await user.click(within(dialog).getByRole('button', { name: 'searchPopover:picker.clear' }));
  expect((searchbox as HTMLInputElement).value).toBe('');
  expect(document.activeElement).toBe(searchbox);

  await user.type(searchbox, 'qaa-custom{Enter}');
  expect(pick).toHaveBeenCalledWith('qaa-custom');
});

it('does not confirm or close while IME composition is active', async () => {
  const user = userEvent.setup();
  const pick = vi.fn();
  render(
    <>
      <label htmlFor="ime">Sprache</label>
      <LanguageField id="ime" onPick={pick} />
    </>,
  );
  await user.click(screen.getByLabelText('Sprache'));
  const dialog = screen.getByRole('dialog');
  const searchbox = within(dialog).getByRole('searchbox');
  await user.click(searchbox);

  searchbox.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, isComposing: true }),
  );
  document.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, isComposing: true }),
  );
  expect(pick).not.toHaveBeenCalled();
  expect(screen.getByRole('dialog')).toBeTruthy();
});
