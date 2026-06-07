import { render, screen } from '@/test/test-utils';
import { Input } from '@/components/ui/Input';

describe('Input', () => {
  it('renders labeled input with design token classes', () => {
    render(
      <Input
        id="email"
        label="Email"
        placeholder="agent@defense.gov"
        autoComplete="email"
      />
    );

    const input = screen.getByLabelText('Email');
    expect(input).toHaveAttribute('id', 'email');
    expect(input).toHaveAttribute('autoComplete', 'email');
    expect(input.className).toMatch(/bg-canvas-soft/);
    expect(input.className).toMatch(/border-hairline/);
  });

  it('associates error message with input', () => {
    render(
      <Input
        id="password"
        label="Password"
        error="Password is required"
      />
    );

    const input = screen.getByLabelText('Password');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAttribute('aria-describedby', 'password-error');
    expect(screen.getByText('Password is required')).toBeInTheDocument();
    expect(input.className).toMatch(/border-hostile\/50/);
  });

  it('passes through native input props', () => {
    render(
      <Input
        label="Email"
        type="email"
        required
        value="agent@test.mil"
        readOnly
      />
    );

    const input = screen.getByLabelText('Email');
    expect(input).toHaveAttribute('type', 'email');
    expect(input).toBeRequired();
    expect(input).toHaveValue('agent@test.mil');
  });
});