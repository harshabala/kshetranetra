import { render, screen } from '@/test/test-utils';
import EnvSetupWizard, { type EnvCheck } from '@/components/EnvSetupWizard';

const checks: EnvCheck[] = [
  { id: 'api', label: 'API reachable', ok: true, detail: 'OK' },
  { id: 'llm', label: 'LLM key', ok: false, detail: 'Missing', href: '/settings/llm' },
];

describe('EnvSetupWizard', () => {
  it('renders nothing when all checks pass', () => {
    const allOk: EnvCheck[] = [{ id: 'api', label: 'API', ok: true, detail: 'ok' }];
    const { container } = render(<EnvSetupWizard checks={allOk} />);
    expect(container.firstChild).toBeNull();
  });

  it('lists failed checks with fix links', () => {
    render(<EnvSetupWizard checks={checks} />);
    expect(screen.getByText(/ENVIRONMENT SETUP WIZARD/)).toBeInTheDocument();
    expect(screen.getByText(/LLM key/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Fix →' })).toHaveAttribute('href', '/settings/llm');
  });
});