import { safeNextPath } from '@/lib/redirect';

describe('safeNextPath', () => {
  it('returns default for empty or unsafe values', () => {
    expect(safeNextPath(null)).toBe('/war-room');
    expect(safeNextPath('')).toBe('/war-room');
    expect(safeNextPath('//evil.com')).toBe('/war-room');
    expect(safeNextPath('https://evil.com')).toBe('/war-room');
    expect(safeNextPath('/\\evil')).toBe('/war-room');
  });

  it('allows safe relative paths', () => {
    expect(safeNextPath('/scenarios')).toBe('/scenarios');
    expect(safeNextPath('/war-room')).toBe('/war-room');
  });
});