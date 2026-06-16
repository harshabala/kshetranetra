import { render, screen } from '@/test/test-utils';
import { PageSkeleton } from '../PageSkeleton';

describe('PageSkeleton', () => {
  it('exposes loading status for assistive tech', () => {
    render(<PageSkeleton rows={2} label="Loading wars" />);
    expect(screen.getByRole('status', { name: 'Loading wars' })).toBeInTheDocument();
    expect(screen.getByText('Loading wars…')).toBeInTheDocument();
  });
});