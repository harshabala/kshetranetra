import { renderHook, act } from '@testing-library/react';
import { useResolveOverlay } from '@/hooks/useResolveOverlay';

describe('useResolveOverlay', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('rotates phases while resolving', () => {
    const { result, rerender } = renderHook(
      ({ resolving, message }) => useResolveOverlay(resolving, message),
      { initialProps: { resolving: true, message: 'Executing orders: test' } }
    );

    expect(result.current.phaseLabel).toBe('Resolving your orders');
    expect(result.current.detail).toBe('test');

    act(() => {
      jest.advanceTimersByTime(2500);
    });
    rerender({ resolving: true, message: 'Executing orders: test' });
    expect(result.current.phaseLabel).toBe('Enemy counter-move');
  });
});