import { render, screen, waitFor } from '@/test/test-utils';
import userEvent from '@testing-library/user-event';
import TutorialOverlay, { TUTORIAL_STEPS } from '@/components/wargame/TutorialOverlay';
import {
  clearWargameTutorialDone,
  markWargameTutorialDone,
  WARGAME_TUTORIAL_STORAGE_KEY,
} from '@/lib/wargame-tutorial';

describe('TutorialOverlay', () => {
  const onDismiss = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    clearWargameTutorialDone();
    document.body.innerHTML = `
      <div data-tutorial="situation">Situation</div>
      <div data-tutorial="map">Map</div>
      <div data-tutorial="decisions">Decisions</div>
      <div data-tutorial="escalation">Escalation</div>
      <button data-tutorial="turn-log">Turn log</button>
    `;
    Element.prototype.getBoundingClientRect = jest.fn(() => ({
      x: 10,
      y: 20,
      width: 100,
      height: 80,
      top: 20,
      left: 10,
      right: 110,
      bottom: 100,
      toJSON: () => ({}),
    }));
  });

  it('renders the first tutorial step on turn 1', () => {
    render(
      <TutorialOverlay active turn={1} isResolving={false} onDismiss={onDismiss} />
    );

    expect(screen.getByTestId('tutorial-overlay')).toBeInTheDocument();
    expect(screen.getByText(TUTORIAL_STEPS[0].title)).toBeInTheDocument();
    expect(screen.getByText(/Step 1 of/)).toBeInTheDocument();
  });

  it('advances through early steps when Next is clicked', async () => {
    const user = userEvent.setup();

    render(
      <TutorialOverlay active turn={1} isResolving={false} onDismiss={onDismiss} />
    );

    expect(screen.getByText(TUTORIAL_STEPS[0].title)).toBeInTheDocument();

    await user.click(screen.getByTestId('tutorial-next'));
    expect(screen.getByText(TUTORIAL_STEPS[1].title)).toBeInTheDocument();

    await user.click(screen.getByTestId('tutorial-next'));
    expect(screen.getByText(TUTORIAL_STEPS[2].title)).toBeInTheDocument();
  });

  it('shows turn-log guidance once turn 2 begins', async () => {
    render(
      <TutorialOverlay active turn={2} isResolving={false} onDismiss={onDismiss} />
    );

    await waitFor(() => {
      expect(screen.getByText(TUTORIAL_STEPS[4].title)).toBeInTheDocument();
    });
    expect(screen.getByText(/Review the turn log/)).toBeInTheDocument();
  });

  it('persists completion when skipped with dont-show-again enabled', async () => {
    const user = userEvent.setup();

    render(
      <TutorialOverlay active turn={1} isResolving={false} onDismiss={onDismiss} />
    );

    expect(screen.getByLabelText("Don't show again")).toBeChecked();
    await user.click(screen.getByRole('button', { name: 'Skip tutorial' }));

    expect(window.localStorage.getItem(WARGAME_TUTORIAL_STORAGE_KEY)).toBe('1');
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('persists completion when finishing with dont-show-again checked', async () => {
    const user = userEvent.setup();
    markWargameTutorialDone();
    clearWargameTutorialDone();

    render(
      <TutorialOverlay active turn={3} isResolving={false} onDismiss={onDismiss} />
    );

    await user.click(screen.getByRole('button', { name: 'Finish' }));

    expect(window.localStorage.getItem(WARGAME_TUTORIAL_STORAGE_KEY)).toBe('1');
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('shows resolving guidance while orders execute', () => {
    render(
      <TutorialOverlay active turn={1} isResolving onDismiss={onDismiss} />
    );

    expect(screen.getByText('Orders resolving')).toBeInTheDocument();
    expect(screen.getByText(/adjudicates your order/i)).toBeInTheDocument();
  });
});