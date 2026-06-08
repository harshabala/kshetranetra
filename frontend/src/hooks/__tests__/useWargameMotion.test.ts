import { renderHook, act } from '@testing-library/react';
import { useMotionPresence, useTabMotion } from '@/hooks/useWargameMotion';

describe('useWargameMotion', () => {
  describe('useMotionPresence', () => {
    it('mounts when visible becomes true', () => {
      const { result, rerender } = renderHook(
        ({ visible }) => useMotionPresence(visible, 50),
        { initialProps: { visible: false } }
      );

      expect(result.current.mounted).toBe(false);

      rerender({ visible: true });
      expect(result.current.mounted).toBe(true);
      expect(result.current.phase).toBe('enter');
    });

    it('unmounts after exit duration when visible becomes false', async () => {
      jest.useFakeTimers();
      const { result, rerender } = renderHook(
        ({ visible }) => useMotionPresence(visible, 100),
        { initialProps: { visible: true } }
      );

      expect(result.current.mounted).toBe(true);

      rerender({ visible: false });
      expect(result.current.phase).toBe('exit');

      act(() => {
        jest.advanceTimersByTime(100);
      });

      expect(result.current.mounted).toBe(false);
      jest.useRealTimers();
    });
  });

  describe('useTabMotion', () => {
    it('returns visible on first render', () => {
      const { result } = renderHook(() => useTabMotion('forces'));
      expect(result.current).toBe('visible');
    });

    it('enters when tab id changes', () => {
      const { result, rerender } = renderHook(
        ({ tab }) => useTabMotion(tab),
        { initialProps: { tab: 'forces' } }
      );

      rerender({ tab: 'log' });
      expect(result.current).toBe('enter');
    });
  });
});