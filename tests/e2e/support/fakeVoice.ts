import type { BrowserContext, Page } from '@playwright/test';

/** Stands in for a voice of the device, which a test computer has not. It says nothing. */
export const installFakeVoice = (context: BrowserContext, lang = 'en-US') =>
  context.addInitScript((voiceLang) => {
    const said: string[] = [];
    let isSpeaking = false;
    let end = 0;
    const voice = { name: 'Test voice', voiceURI: 'test', lang: voiceLang, localService: true };
    const speech = Object.assign(new EventTarget(), {
      getVoices: () => [voice],
      speak: (utterance: SpeechSynthesisUtterance) => {
        said.push(utterance.text);
        isSpeaking = true;
        setTimeout(() => utterance.onstart?.({} as SpeechSynthesisEvent));
        end = window.setTimeout(() => {
          isSpeaking = false;
          utterance.onend?.({} as SpeechSynthesisEvent);
        }, 300);
      },
      cancel: () => {
        window.clearTimeout(end);
        isSpeaking = false;
      },
    });
    Object.defineProperty(speech, 'speaking', { get: () => isSpeaking });
    // The real one only takes voices of the browser.
    class Utterance {
      constructor(readonly text: string) {}
    }
    Object.defineProperty(window, 'speechSynthesis', { value: speech });
    Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: Utterance });
    Object.assign(window, { saidByTestVoice: said });
  }, lang);

/** What the voice was asked to say on this page, in order. */
export const saidOn = (page: Page) =>
  page.evaluate(() => (window as unknown as { saidByTestVoice: string[] }).saidByTestVoice);
