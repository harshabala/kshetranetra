import { formatUserFacingError, isChunkLoadError } from '@/lib/chunk-error';

describe('chunk-error', () => {
  it('detects CSS chunk load failures', () => {
    expect(
      isChunkLoadError(
        'Loading CSS chunk _app-pages-browser_src_components_TacticalMap_tsx failed.'
      )
    ).toBe(true);
  });

  it('formats chunk errors for users', () => {
    const message = formatUserFacingError('Loading chunk 123 failed');
    expect(message).toContain('Reload the page');
  });
});