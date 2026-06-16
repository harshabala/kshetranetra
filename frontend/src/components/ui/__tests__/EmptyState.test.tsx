import { render, screen } from '@testing-library/react';
import { EmptyState } from '../EmptyState';

describe('EmptyState', () => {
  it('renders title and action link', () => {
    render(
      <EmptyState
        title="No wars on record yet"
        description="Start a theater from Play."
        actionLabel="Launch war"
        actionHref="/play"
      />
    );
    expect(screen.getByText('No wars on record yet')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Launch war' })).toHaveAttribute('href', '/play');
  });
});