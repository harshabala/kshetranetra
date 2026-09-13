import { render, screen, waitFor } from '@/test/test-utils';
import userEvent from '@testing-library/user-event';
import { axe, toHaveNoViolations } from 'jest-axe';
import LearningCheck from '@/components/wargame/LearningCheck';
import * as api from '@/lib/api';
import type { LearningCheckPrompt, LearningCheckResponse } from '@/lib/wargame';

expect.extend(toHaveNoViolations);

jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  getWargameLearningCheck: jest.fn(),
  submitWargameLearningCheck: jest.fn(),
}));

const mockPrompt: LearningCheckPrompt = {
  available: true,
  question: 'Which response most directly reduces miscalculation?',
  answers: [
    {
      id: 'verify-and-communicate',
      label: 'Verify the launch and communicate through official channels.',
    },
    {
      id: 'public-threat',
      label: 'Issue a public threat before checking the facts.',
    },
  ],
  takeaway: null,
  submitted: false,
  selected_answer_id: null,
  correct: null,
  feedback: null,
  reflection: null,
};

const mockResponse: LearningCheckResponse = {
  submitted: true,
  selected_answer_id: 'verify-and-communicate',
  correct: true,
  feedback: 'Correct. Verification and communication reduce uncertainty.',
  takeaway: 'Credible communication can interrupt escalation driven by uncertainty.',
  reflection: 'Verified communication prevented escalation.',
};

describe('LearningCheck component', () => {
  const getMock = api.getWargameLearningCheck as jest.Mock;
  const submitMock = api.submitWargameLearningCheck as jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('shows a visible loading state while the prompt request is pending', async () => {
    let resolvePrompt!: (prompt: LearningCheckPrompt) => void;
    const pendingPrompt = new Promise<LearningCheckPrompt>((resolve) => {
      resolvePrompt = resolve;
    });
    getMock.mockReturnValueOnce(pendingPrompt);

    render(<LearningCheck sessionId="test-session-123" isTutorial={true} />);

    expect(await screen.findByRole('status')).toHaveTextContent(/loading your learning check/i);
    expect(screen.getByLabelText('Tutorial learning check')).toHaveAttribute(
      'aria-busy',
      'true'
    );

    resolvePrompt(mockPrompt);
    await waitFor(() => {
      expect(screen.getByText(mockPrompt.question)).toBeInTheDocument();
    });
  });

  it('shows a visible prompt-load error and retries successfully', async () => {
    const user = userEvent.setup();
    getMock.mockRejectedValueOnce(new Error('Network connection failed'));
    getMock.mockResolvedValueOnce(mockPrompt);

    render(<LearningCheck sessionId="test-session-123" isTutorial={true} />);

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(/learning check unavailable/i);
    expect(alert).toHaveTextContent(/network connection failed/i);

    await user.click(screen.getByRole('button', { name: /retry learning check/i }));

    await waitFor(() => {
      expect(getMock).toHaveBeenCalledTimes(2);
      expect(screen.getByText(mockPrompt.question)).toBeInTheDocument();
    });
  });

  it('renders fieldset, legend, radio choices, labelled textarea, and disabled submit button', async () => {
    getMock.mockResolvedValueOnce(mockPrompt);

    render(<LearningCheck sessionId="test-session-123" isTutorial={true} />);

    await waitFor(() => {
      expect(screen.getByRole('group', { name: mockPrompt.question })).toBeInTheDocument();
    });

    const radios = screen.getAllByRole('radio');
    expect(radios).toHaveLength(2);
    expect(radios[0]).not.toBeChecked();
    expect(radios[1]).not.toBeChecked();

    const textarea = screen.getByLabelText(/reflection/i);
    expect(textarea).toBeInTheDocument();
    expect(textarea).toHaveAttribute('maxlength', '2000');

    const submitBtn = screen.getByRole('button', { name: /check my understanding/i });
    expect(submitBtn).toBeDisabled();
  });

  it('submits selected answer and reflection, displaying feedback and takeaway with aria-live', async () => {
    const user = userEvent.setup();
    getMock.mockResolvedValueOnce(mockPrompt);
    submitMock.mockResolvedValueOnce(mockResponse);

    render(<LearningCheck sessionId="test-session-123" isTutorial={true} />);

    await waitFor(() => {
      expect(screen.getByText(mockPrompt.question)).toBeInTheDocument();
    });

    const firstChoice = screen.getByRole('radio', {
      name: /verify the launch and communicate/i,
    });
    await user.click(firstChoice);
    expect(firstChoice).toBeChecked();

    const textarea = screen.getByLabelText(/reflection/i);
    await user.type(textarea, 'Verified communication prevented escalation.');

    const submitBtn = screen.getByRole('button', { name: /check my understanding/i });
    expect(submitBtn).toBeEnabled();

    await user.click(submitBtn);

    expect(submitMock).toHaveBeenCalledWith('test-session-123', {
      answer_id: 'verify-and-communicate',
      reflection: 'Verified communication prevented escalation.',
    });

    await waitFor(() => {
      expect(screen.getByText(/Status: Correct/i)).toBeInTheDocument();
      expect(screen.getByText(mockResponse.feedback)).toBeInTheDocument();
      expect(screen.getByText(mockResponse.takeaway)).toBeInTheDocument();
    });

    const liveRegion = screen.getByText(mockResponse.feedback).closest('[aria-live="polite"]');
    expect(liveRegion).toBeInTheDocument();
  });

  it('preserves answer and reflection state on submission failure and offers retry', async () => {
    const user = userEvent.setup();
    getMock.mockResolvedValueOnce(mockPrompt);
    submitMock.mockRejectedValueOnce(new Error('Network error on submission'));

    render(<LearningCheck sessionId="test-session-123" isTutorial={true} />);

    await waitFor(() => {
      expect(screen.getByText(mockPrompt.question)).toBeInTheDocument();
    });

    const firstChoice = screen.getByRole('radio', {
      name: /verify the launch and communicate/i,
    });
    await user.click(firstChoice);

    const textarea = screen.getByLabelText(/reflection/i);
    await user.type(textarea, 'Important insight.');

    const submitBtn = screen.getByRole('button', { name: /check my understanding/i });
    await user.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText(/network error on submission/i)).toBeInTheDocument();
    });

    // Verify answer and reflection preserved
    expect(firstChoice).toBeChecked();
    expect(textarea).toHaveValue('Important insight.');

    // Verify retry button exists
    const retryBtn = screen.getByRole('button', { name: /retry learning check/i });
    expect(retryBtn).toBeInTheDocument();

    // Successful retry
    submitMock.mockResolvedValueOnce(mockResponse);
    await user.click(retryBtn);

    await waitFor(() => {
      expect(screen.getByText(/Status: Correct/i)).toBeInTheDocument();
      expect(screen.getByText(mockResponse.feedback)).toBeInTheDocument();
    });
  });

  it('submits the selected answer without reflection when the learner skips it', async () => {
    const user = userEvent.setup();
    getMock.mockResolvedValueOnce(mockPrompt);
    submitMock.mockResolvedValueOnce({ ...mockResponse, reflection: null });

    render(<LearningCheck sessionId="test-session-123" isTutorial={true} />);

    await waitFor(() => {
      expect(screen.getByText(mockPrompt.question)).toBeInTheDocument();
    });

    await user.click(
      screen.getByRole('radio', { name: /verify the launch and communicate/i })
    );
    await user.type(screen.getByLabelText(/reflection/i), 'This note will be skipped.');

    const skipButton = screen.getByRole('button', { name: /skip reflection/i });
    expect(skipButton).toBeEnabled();
    await user.click(skipButton);

    expect(submitMock).toHaveBeenCalledWith('test-session-123', {
      answer_id: 'verify-and-communicate',
      reflection: null,
    });

    await waitFor(() => {
      expect(screen.getByText(/Status: Correct/i)).toBeInTheDocument();
      expect(screen.getByText(mockResponse.takeaway)).toBeInTheDocument();
    });
    expect(screen.queryByText('This note will be skipped.')).not.toBeInTheDocument();
  });

  it('does not render when isTutorial is false or prompt is unavailable', async () => {
    const { container: containerNonTutorial } = render(
      <LearningCheck sessionId="test-session-123" isTutorial={false} />
    );
    expect(getMock).not.toHaveBeenCalled();
    expect(containerNonTutorial.firstChild).toBeNull();

    getMock.mockResolvedValueOnce({ ...mockPrompt, available: false });
    const { container: containerUnavailable } = render(
      <LearningCheck sessionId="test-session-123" isTutorial={true} />
    );
    await waitFor(() => {
      expect(getMock).toHaveBeenCalled();
    });
    await waitFor(() => {
      expect(containerUnavailable.firstChild).toBeNull();
    });
  });

  it('renders already submitted state directly if prompt is marked submitted', async () => {
    getMock.mockResolvedValueOnce({
      ...mockPrompt,
      submitted: true,
      correct: true,
      selected_answer_id: 'verify-and-communicate',
      feedback: 'Correct. Verification and communication reduce uncertainty.',
      takeaway: 'Credible communication can interrupt escalation driven by uncertainty.',
      reflection: 'Pre-existing reflection.',
    });

    render(<LearningCheck sessionId="test-session-123" isTutorial={true} />);

    await waitFor(() => {
      expect(screen.getByText(/Status: Correct/i)).toBeInTheDocument();
      expect(
        screen.getByText('Correct. Verification and communication reduce uncertainty.')
      ).toBeInTheDocument();
      expect(screen.getByText('Pre-existing reflection.')).toBeInTheDocument();
    });

  });

  it('passes axe accessibility checks', async () => {
    getMock.mockResolvedValueOnce(mockPrompt);

    const { container } = render(
      <LearningCheck sessionId="test-session-123" isTutorial={true} />
    );

    await waitFor(() => {
      expect(screen.getByText(mockPrompt.question)).toBeInTheDocument();
    });

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it('automatically reconciles and transitions to completed state on 409 conflict', async () => {
    const user = userEvent.setup();
    getMock.mockResolvedValueOnce(mockPrompt);
    submitMock.mockRejectedValueOnce(
      Object.assign(new Error('A learning check has already been submitted for this session.'), {
        status: 409,
      })
    );
    getMock.mockResolvedValueOnce({
      ...mockPrompt,
      submitted: true,
      selected_answer_id: 'verify-and-communicate',
      correct: true,
      feedback: 'Correct. Verification and communication reduce uncertainty.',
      takeaway: 'Credible communication can interrupt escalation driven by uncertainty.',
      reflection: 'Recovered reflection text.',
    });

    render(<LearningCheck sessionId="test-session-123" isTutorial={true} />);

    await waitFor(() => {
      expect(screen.getByText(mockPrompt.question)).toBeInTheDocument();
    });

    const firstChoice = screen.getByRole('radio', {
      name: /verify the launch and communicate/i,
    });
    await user.click(firstChoice);

    const submitBtn = screen.getByRole('button', { name: /check my understanding/i });
    await user.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText(/Status: Correct/i)).toBeInTheDocument();
      expect(screen.getByText('Recovered reflection text.')).toBeInTheDocument();
    });

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
