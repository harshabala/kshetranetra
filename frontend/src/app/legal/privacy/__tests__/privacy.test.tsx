import { render, screen } from '@/test/test-utils';
import PrivacyPolicyPage from '../page';

jest.mock('next/link', () => {
  return function MockLink({ href, children }: { href: string; children: React.ReactNode }) {
    return <a href={href}>{children}</a>;
  };
});

jest.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({
    isGuest: false,
    devGuestMode: true,
    isAuthenticated: false,
    loading: false,
    error: null,
    user: null,
  }),
}));

describe('Privacy Policy page', () => {
  it('renders the privacy policy heading and key sections', () => {
    render(<PrivacyPolicyPage />);

    expect(screen.getByRole('heading', { name: 'Privacy Policy' })).toBeInTheDocument();
    expect(screen.getByText('What we collect, why, and how your data is handled')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '2. Information We Collect' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '5. Third-Party Service Providers' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '6. Cookies and Similar Technologies' })).toBeInTheDocument();
    expect(screen.getByText(/kshetra_token/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Terms of Service' })).toHaveAttribute('href', '/legal/terms');
    expect(screen.getByRole('link', { name: 'support@kshetranetra.com' })).toHaveAttribute(
      'href',
      'mailto:support@kshetranetra.com'
    );
  });
});