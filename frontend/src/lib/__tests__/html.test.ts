import { escapeHtml, safeCssColor } from '@/lib/html';

describe('escapeHtml', () => {
  it('neutralises markup from LLM or player text', () => {
    expect(escapeHtml('<img src=x onerror="alert(1)">')).toBe(
      '&lt;img src=x onerror=&quot;alert(1)&quot;&gt;',
    );
    expect(escapeHtml("a & 'b'")).toBe('a &amp; &#039;b&#039;');
  });

  it('renders nullish values as empty strings', () => {
    expect(escapeHtml(undefined)).toBe('');
    expect(escapeHtml(null)).toBe('');
    expect(escapeHtml(42)).toBe('42');
  });
});

describe('safeCssColor', () => {
  it('accepts plain colour literals', () => {
    expect(safeCssColor('#00ff41')).toBe('#00ff41');
    expect(safeCssColor('red')).toBe('red');
    expect(safeCssColor('rgba(1, 2, 3, 0.5)')).toBe('rgba(1, 2, 3, 0.5)');
  });

  it('rejects attribute or style breakouts', () => {
    expect(safeCssColor('red" onmouseover="x')).toBe('#7d8187');
    expect(safeCssColor('red;background:url(x)')).toBe('#7d8187');
    expect(safeCssColor('"><script>', '#fff')).toBe('#fff');
  });
});
