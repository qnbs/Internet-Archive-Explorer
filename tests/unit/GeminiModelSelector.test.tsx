import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GeminiModelSelector } from '@/components/settings/GeminiModelSelector';

vi.mock('@/hooks/useLanguage', () => ({
  useLanguage: () => ({ t: (key: string) => key, language: 'en', isLoading: false }),
}));

const ariaProps = { 'aria-labelledby': 'label', 'aria-describedby': 'desc' };

const Harness = ({ onChange }: { onChange: (value: string) => void }) => {
  const [value, setValue] = useState('gemini-3.8-flash');
  return (
    <GeminiModelSelector
      value={value}
      onChange={(next) => {
        setValue(next);
        onChange(next);
      }}
      ariaProps={ariaProps}
    />
  );
};

const field = () => document.getElementById('gemini-model-select') as HTMLButtonElement;
const chooseCustom = async () => {
  await userEvent.click(field());
  await userEvent.click(screen.getByRole('button', { name: 'settings:ai.geminiModels.custom' }));
};

const applyCustom = async (id: string) => {
  const user = userEvent.setup();
  await chooseCustom();
  await user.type(screen.getByRole('textbox'), id);
  await user.click(screen.getByRole('button', { name: 'settings:ai.customModelSave' }));
};

describe('GeminiModelSelector', () => {
  afterEach(cleanup);

  it('announces an invalid model ID and ties it to the input', async () => {
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);
    await applyCustom('not valid!');

    const alert = screen.getByRole('alert');
    const input = screen.getByRole('textbox');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-describedby')).toBe(alert.id);
    expect(alert.id).not.toBe('');
    expect(onChange).not.toHaveBeenCalled();

    await userEvent.type(input, 'x');
    expect(screen.queryByRole('alert')).toBeNull();
    expect(input.getAttribute('aria-describedby')).toBeNull();
  });

  it('stores custom IDs in lower case', async () => {
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);
    await applyCustom('Gemini-9-Test');
    expect(onChange).toHaveBeenLastCalledWith('gemini-9-test');
  });

  it('shows the preset again when the typed ID is a preset', async () => {
    render(<Harness onChange={vi.fn()} />);
    await applyCustom('GEMINI-3.5-FLASH-LITE');
    expect(field().textContent).toContain('gemini-3.5-flash-lite');
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(document.activeElement).toBe(field());
  });

  it('gives the apply button a visible focus ring', async () => {
    render(<Harness onChange={vi.fn()} />);
    await chooseCustom();
    expect(screen.getByRole('button', { name: 'settings:ai.customModelSave' }).className).toContain(
      'focus-visible:outline',
    );
  });

  it.each([42, 'bad id'])(
    'shows the model that is really used for the stored value %j',
    (stored) => {
      render(
        <GeminiModelSelector
          value={stored as unknown as string}
          onChange={vi.fn()}
          ariaProps={ariaProps}
        />,
      );
      expect(field().textContent).toContain('gemini-3.8-flash');
    },
  );
});
