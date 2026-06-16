import { render, screen } from '@/test/test-utils';
import LLMDegradationBanner from '@/components/LLMDegradationBanner';

describe('LLMDegradationBanner', () => {
  it('renders nothing when degradation is absent or inactive', () => {
    const { container: noDegradation } = render(<LLMDegradationBanner degradation={null} />);
    expect(noDegradation).toBeEmptyDOMElement();

    const { container: notDegraded } = render(
      <LLMDegradationBanner degradation={{ degraded: false }} />
    );
    expect(notDegraded).toBeEmptyDOMElement();
  });

  it('shows failover message and active vs configured providers', () => {
    render(
      <LLMDegradationBanner
        degradation={{
          degraded: true,
          active_provider: 'groq',
          configured_provider: 'gemini',
          message:
            'Primary provider (gemini) is unavailable. Responses are using fallback provider (groq).',
        }}
      />
    );

    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.getByText(/fallback provider \(groq\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Active provider:/i)).toBeInTheDocument();
    expect(screen.getByText('groq')).toBeInTheDocument();
    expect(screen.getByText(/Configured provider:/i)).toBeInTheDocument();
    expect(screen.getByText('gemini')).toBeInTheDocument();
  });

  it('uses configuredProvider prop when configured_provider is omitted', () => {
    render(
      <LLMDegradationBanner
        configuredProvider="gemini"
        degradation={{
          degraded: true,
          active_provider: 'groq',
          message: 'Using fallback provider.',
        }}
      />
    );

    expect(screen.getByText('gemini')).toBeInTheDocument();
    expect(screen.getByText('groq')).toBeInTheDocument();
  });
});