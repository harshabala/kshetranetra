import { render, screen } from '@/test/test-utils';
import ForceBrowserPage from '../page';

const mockUseApiData = jest.fn();
const mockBrowser = jest.fn();

jest.mock('@/hooks/useApiData', () => ({
  useApiData: (...args: unknown[]) => mockUseApiData(...args),
}));

jest.mock('@/components/ForceInventoryBrowser', () => ({
  ForceInventoryBrowser: (props: unknown) => {
    mockBrowser(props);
    return null;
  },
}));

describe('ForceBrowserPage', () => {
  it('pivots the per-country /api/forces/summary rows into branch lists', () => {
    mockUseApiData.mockReturnValue({
      data: [
        { country_code: 'IND', air: { country_code: 'IND', total_aircraft: 1234 }, naval: null, army: { country_code: 'IND', active_personnel: 10, reserve_personnel: 5 } },
        { country_code: 'PAK', air: { country_code: 'PAK', total_aircraft: 400 }, naval: { country_code: 'PAK', total_vessels: 7 }, army: null },
      ],
      loading: false,
      error: null,
      apiError: null,
      isDemoData: false,
    });
    render(<ForceBrowserPage />);
    expect(mockUseApiData.mock.calls[0][0]).toBe('/api/forces/summary');
    const props = mockBrowser.mock.calls.at(-1)[0];
    expect(props.airForces.map((f: { country_code: string }) => f.country_code)).toEqual(['IND', 'PAK']);
    expect(props.navalForces).toHaveLength(1);
    expect(props.armyForces).toHaveLength(1);
    expect(screen.getByText((1634).toLocaleString())).toBeInTheDocument();
  });
});
