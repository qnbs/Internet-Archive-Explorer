/** If a voice has not begun by then, it will not begin at all. */
const PATIENCE_MS = 8000;

interface SpeakOptions {
  voice: SpeechSynthesisVoice;
  rate: number;
  /** The next piece to say. Nothing if the text is over. */
  next: () => string | undefined;
  onEnd: () => void;
  onFail: () => void;
  /** The page was left. The browser may bring it back later, silent. */
  onLeave: () => void;
}

/**
 * Lets a voice of the device say one piece after the other. Returns what ends that. Afterwards
 * nothing is reported any more, whatever the browser still sends.
 *
 * It has no pause: on Android `speechSynthesis.pause()` throws the text away. Whoever wants to go on
 * begins with the same piece again.
 */
export const speak = ({
  voice,
  rate,
  next,
  onEnd,
  onFail,
  onLeave,
}: SpeakOptions): (() => void) => {
  const synth = window.speechSynthesis;
  let isOver = false;
  let patience: ReturnType<typeof setTimeout> | undefined;

  const stop = () => {
    if (isOver) return;
    isOver = true;
    clearTimeout(patience);
    window.removeEventListener('pagehide', leave);
    synth.cancel();
  };
  const finish = (report: () => void) => {
    if (isOver) return;
    stop();
    report();
  };
  const leave = () => finish(onLeave);
  const sayNext = () => {
    if (isOver) return;
    const text = next();
    if (text === undefined) {
      finish(onEnd);
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.voice = voice;
    utterance.lang = voice.lang;
    utterance.rate = rate;
    let isSaid = false;
    utterance.onstart = () => {
      if (!isSaid) clearTimeout(patience);
    };
    utterance.onend = () => {
      if (isSaid) return;
      isSaid = true;
      clearTimeout(patience);
      sayNext();
    };
    utterance.onerror = () => {
      if (!isSaid) finish(onFail);
    };
    clearTimeout(patience);
    patience = setTimeout(() => finish(onFail), PATIENCE_MS);
    synth.speak(utterance);
  };

  // Some browsers go on talking after the page was left.
  window.addEventListener('pagehide', leave);
  synth.cancel();
  sayNext();
  return stop;
};
