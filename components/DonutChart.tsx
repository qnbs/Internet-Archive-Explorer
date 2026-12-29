import React from 'react';
import { useLanguage } from '@/hooks/useLanguage';

interface ChartData {
  label: string;
  value: number;
  color: string;
}

interface DonutChartProps {
  data: ChartData[];
  size?: number;
  strokeWidth?: number;
}

/** A few finds among thousands are not nothing. */
const percent = (share: number, language: string): string => {
  const isTiny = share < 0.005;
  const text = (isTiny ? 0.01 : share).toLocaleString(language, { style: 'percent' });
  return isTiny ? `< ${text}` : text;
};

export const DonutChart: React.FC<DonutChartProps> = ({ data, size = 150, strokeWidth = 15 }) => {
  const { t, language } = useLanguage();
  if (data.length === 0) {
    return <div className="text-center text-sm text-soft py-10">{t('common:noResultsFound')}</div>;
  }

  const halfsize = size / 2;
  const radius = halfsize - strokeWidth / 2;
  const circumference = 2 * Math.PI * radius;
  const total = data.reduce((acc, item) => acc + item.value, 0);

  let filled = 0;

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative">
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
          <circle
            cx={halfsize}
            cy={halfsize}
            r={radius}
            fill="none"
            stroke="rgb(var(--line))"
            strokeWidth={strokeWidth}
          />
          {data.map((item) => {
            const start = circumference * filled;
            const length = (circumference * item.value) / total;
            filled += item.value / total;

            return (
              <circle
                key={item.label}
                cx={halfsize}
                cy={halfsize}
                r={radius}
                fill="none"
                stroke={item.color}
                strokeWidth={strokeWidth}
                strokeDasharray={`${length} ${circumference - length}`}
                // Each part begins where the one before ends. Round ends would cover small parts.
                strokeDashoffset={-start}
                transform={`rotate(-90 ${halfsize} ${halfsize})`}
                className="transition-all duration-500 motion-reduce:transition-none"
              />
            );
          })}
        </svg>
      </div>
      <div className="flex flex-wrap sm:flex-col gap-2 justify-center">
        {data.map((item) => (
          <div key={item.label} className="flex items-center text-xs">
            <span
              style={{ backgroundColor: item.color }}
              className="w-3 h-3 rounded-sm mr-2 shrink-0"
            ></span>
            <span className="text-soft">{item.label}</span>
            <span className="font-semibold text-ink ml-2">
              {percent(item.value / total, language)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
