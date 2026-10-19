import { render, screen } from '@/test/test-utils';
import RefugeePage from '../page';

const mockUseApiData = jest.fn();

jest.mock('@/hooks/useApiData', () => ({
  useApiData: (...args: unknown[]) => mockUseApiData(...args),
}));

describe('RefugeePage', () => {
  it('renders the curated displacement figures without calling an unrelated API', () => {
    // If the page fetched /api/infrastructure it would get pipelines and ports.
    mockUseApiData.mockReturnValue({
      data: [{ name: 'Druzhba Pipeline', type: 'pipeline', region: 'Europe' }],
      loading: false,
      error: null,
      apiError: null,
      isDemoData: false,
    });
    render(<RefugeePage />);
    expect(mockUseApiData).not.toHaveBeenCalled();
    expect(screen.getByText('Ukraine Crisis')).toBeInTheDocument();
    expect(screen.queryByText(/NaN/)).not.toBeInTheDocument();
    expect(screen.getByText(/curated reference figures/i)).toBeInTheDocument();
  });
});
