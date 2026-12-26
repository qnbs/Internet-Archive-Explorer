import { useEffect, useRef, useState } from 'react';

/** Single in-flight action per control. Synchronous guard covers events batched by React. */
export function useAiOperation() {
  const current = useRef<AbortController | null>(null);
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<unknown>(null);
  useEffect(() => () => current.current?.abort(), []);
  function cancel() {
    current.current?.abort();
    current.current = null;
    setPending(false);
    setFailure(null);
  }
  async function run<T>(
    work: (signal: AbortSignal) => Promise<T>,
    done: (value: T) => void,
    onError: (error: unknown) => void = setFailure,
  ) {
    if (current.current) return;
    const controller = new AbortController();
    current.current = controller;
    setPending(true);
    setFailure(null);
    try {
      const value = await work(controller.signal);
      if (!controller.signal.aborted) done(value);
    } catch (error) {
      if (!controller.signal.aborted) onError(error);
    } finally {
      if (!controller.signal.aborted) {
        current.current = null;
        setPending(false);
      }
    }
  }
  return { run, pending, failure, cancel };
}
