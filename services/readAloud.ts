/** If a voice has not begun by then, it will not begin at all. */
const PATIENCE_MS = 8000;
const LOOK_EVERY_MS = 2000;
/** One look alone can fall between two events. */
const LOOKS_IN_SILENCE = 2;

/**
 * Some voices fall silent and never say so. How long a sentence takes says nothing about that, but
 * the browser knows whether it is still speaking. Returns what ends the watch.
 */
const watchForSilence = (synth: SpeechSynthesis, onSilent: () => void): (() => void) => {
  let looks = 0;
  const timer = setInterval(() => {
    looks = synth.speaking || synth.pending ? 0 : looks + 1;
    if (looks === LOOKS_IN_SILENCE) onSilent();
  }, LOOK_EVERY_MS);
  return () => clearInterval(timer);
};

interface SpeakOptions {
  voice: SpeechSynthesisVoice;
  rate: number;
  /** Asked before every piece. Without it, that piece is the first after a pause. */
  mayGoOn: () => boolean;
  /** The next piece to say. Nothing if the text is over. */
  next: () => string | undefined;
  onEnd: () => void;
  onFail: () => void;
  /** It may not go on, or the page was left. The browser may bring that back later, silent. */
  onRest: () => void;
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
  mayGoOn,
  next,
  onEnd,
  onFail,
  onRest,
}: SpeakOptions): (() => void) => {
  const synth = window.speechSynthesis;
  let isOver = false;
  /** Ends the wait for the current piece: first for its beginning, then for its end. */
  let endWait = (): void => undefined;
  const waitForStart = () => {
    const timer = setTimeout(() => finish(onFail), PATIENCE_MS);
    endWait = () => clearTimeout(timer);
  };

  const stop = () => {
    if (isOver) return;
    isOver = true;
    endWait();
    window.removeEventListener('pagehide', leave);
    synth.cancel();
  };
  const finish = (report: () => void) => {
    if (isOver) return;
    stop();
    report();
  };
  const leave = () => finish(onRest);
  const say = (text: string) => {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.voice = voice;
    utterance.lang = voice.lang;
    utterance.rate = rate;
    let isSaid = false;
    utterance.onstart = () => {
      if (isSaid || isOver) return;
      endWait();
      endWait = watchForSilence(synth, () => finish(onFail));
    };
    utterance.onend = () => {
      if (isSaid) return;
      isSaid = true;
      sayNext();
    };
    utterance.onerror = () => {
      if (!isSaid) finish(onFail);
    };
    waitForStart();
    synth.speak(utterance);
  };
  const sayNext = () => {
    if (isOver) return;
    endWait();
    if (!mayGoOn()) {
      finish(onRest);
      return;
    }
    const text = next();
    if (text === undefined) {
      finish(onEnd);
      return;
    }
    try {
      say(text);
    } catch {
      // Some browsers refuse at once instead of reporting it.
      finish(onFail);
    }
  };

  // Some browsers go on talking after the page was left.
  window.addEventListener('pagehide', leave);
  synth.cancel();
  sayNext();
  return stop;
};
