import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { useImageViewer } from '@/hooks/useImageViewer';

const Viewer = () => {
  const viewer = useImageViewer();
  return (
    <div data-testid="stage" ref={viewer.stageRef} {...viewer.pointerHandlers}>
      <output>{JSON.stringify([viewer.zoom, viewer.offset.x, viewer.offset.y])}</output>
      <button type="button" onClick={viewer.zoomIn}>
        in
      </button>
      <button type="button" onClick={viewer.reset}>
        reset
      </button>
    </div>
  );
};

const state = (): number[] => JSON.parse(screen.getByRole('status').textContent ?? '[]');
const point = (pointerId: number, clientX: number, clientY: number) => ({
  pointerId,
  clientX,
  clientY,
});

/** jsdom has no PointerEvent, so its coordinates would be missing. */
class PointerEventStub extends MouseEvent {
  readonly pointerId: number;
  constructor(type: string, init: PointerEventInit = {}) {
    super(type, init);
    this.pointerId = init.pointerId ?? 0;
  }
}

describe('useImageViewer', () => {
  beforeAll(() => {
    window.PointerEvent = PointerEventStub as unknown as typeof PointerEvent;
  });
  afterEach(cleanup);

  it('drags the image with a pointer and stops when it is released', () => {
    render(<Viewer />);
    const stage = screen.getByTestId('stage');
    fireEvent.pointerDown(stage, point(1, 10, 10));
    fireEvent.pointerMove(stage, point(1, 40, 25));
    fireEvent.pointerUp(stage, point(1, 40, 25));
    fireEvent.pointerMove(stage, point(1, 90, 90));
    expect(state()).toEqual([1, 30, 15]);
  });

  it('zooms with two fingers', () => {
    render(<Viewer />);
    const stage = screen.getByTestId('stage');
    fireEvent.pointerDown(stage, point(1, -50, 0));
    fireEvent.pointerDown(stage, point(2, 50, 0));
    fireEvent.pointerMove(stage, point(2, 150, 0));
    expect(state()[0]).toBeCloseTo(2);
  });

  it('zooms with the wheel within limits and resets', () => {
    render(<Viewer />);
    const stage = screen.getByTestId('stage');
    fireEvent.wheel(stage, { deltaY: -500 });
    expect(state()[0]).toBeCloseTo(1.5);
    fireEvent.wheel(stage, { deltaY: 5000 });
    expect(state()[0]).toBe(0.5);
    fireEvent.click(screen.getByRole('button', { name: 'reset' }));
    expect(state()).toEqual([1, 0, 0]);
  });

  it('does not start a drag on the toolbar buttons', () => {
    render(<Viewer />);
    const stage = screen.getByTestId('stage');
    fireEvent.pointerDown(screen.getByRole('button', { name: 'in' }), point(1, 0, 0));
    fireEvent.pointerMove(stage, point(1, 40, 40));
    expect(state()).toEqual([1, 0, 0]);
  });
});
