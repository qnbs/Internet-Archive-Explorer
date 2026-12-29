import type React from 'react';
import { useEffect, useRef, useState } from 'react';

/** Whether something has come close to the screen. Until then nothing should be requested. */
export const useIsNear = () => {
  const ref = useRef<HTMLDivElement>(null);
  const [isNear, setIsNear] = useState(typeof IntersectionObserver === 'undefined');

  useEffect(() => {
    if (isNear || !ref.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setIsNear(true);
      },
      { rootMargin: '300px' },
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [isNear]);

  return { ref, isNear };
};

/** Shows its content only when it comes close to the screen. */
export const WhenNear: React.FC<{ placeholder: React.ReactNode; children: React.ReactNode }> = ({
  placeholder,
  children,
}) => {
  const { ref, isNear } = useIsNear();
  return isNear ? children : <div ref={ref}>{placeholder}</div>;
};
