import { render, screen } from '@/test/test-utils';
import CountryIndexPage from '../page';

const mockUseApiData = jest.fn();

jest.mock('@/hooks/useApiData', () => ({
  useApiData: (...args: unknown[]) => mockUseApiData(...args),
}));

jest.mock('@/components/CountryFlag', () => ({
  CountryFlag: () => null,
}));

describe('CountryIndexPage', () => {
  it('renders the live API shape: budget when seeded, a dash when not, no invented tier', () => {
    mockUseApiData.mockReturnValue({
      data: [
        { code: 'IND', name: 'India', region: 'South Asia', budget: '$75.0B' },
        { code: 'JPN', name: 'Japan', region: 'East Asia', budget: null },
      ],
      loading: false,
      error: null,
      apiError: null,
      isDemoData: false,
    });
    render(<CountryIndexPage />);
    expect(screen.getByText('$75.0B')).toBeInTheDocument();
    expect(screen.getByText('—')).toBeInTheDocument();
    expect(screen.queryByText(/capability tier/i)).not.toBeInTheDocument();
  });

  it('keeps the capability tier for demo data that has one', () => {
    mockUseApiData.mockReturnValue({
      data: [{ code: 'USA', name: 'United States', budget: '$886.0B', tier: 1 }],
      loading: false,
      error: null,
      apiError: null,
      isDemoData: true,
    });
    render(<CountryIndexPage />);
    expect(screen.getByText(/capability tier/i)).toBeInTheDocument();
  });
});
