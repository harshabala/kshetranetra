'use client';

import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui';
import { getWargameLearningCheck, submitWargameLearningCheck } from '@/lib/api';
import type { LearningCheckPrompt, LearningCheckResponse } from '@/lib/wargame';

interface LearningCheckProps {
  sessionId: string;
  isTutorial?: boolean;
  className?: string;
  onCompleted?: (result: LearningCheckResponse) => void;
}

export default function LearningCheck({
  sessionId,
  isTutorial = false,
  className = '',
  onCompleted,
}: LearningCheckProps) {
  const [prompt, setPrompt] = useState<LearningCheckPrompt | null>(null);
  const [promptLoading, setPromptLoading] = useState(false);
  const [promptLoadError, setPromptLoadError] = useState<string | null>(null);
  const [promptRetryKey, setPromptRetryKey] = useState(0);
  const [selectedAnswerId, setSelectedAnswerId] = useState<string | null>(null);
  const [reflection, setReflection] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submissionResult, setSubmissionResult] = useState<LearningCheckResponse | null>(null);
  const [skipReflectionOnRetry, setSkipReflectionOnRetry] = useState(false);
  const resultHeadingRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setPrompt(null);
    setPromptLoadError(null);
    setPromptLoading(false);
    setSelectedAnswerId(null);
    setReflection('');
    setSubmitError(null);
    setSubmissionResult(null);
    setSkipReflectionOnRetry(false);

    if (!isTutorial || !sessionId) {
      return;
    }

    let cancelled = false;
    setPromptLoading(true);
    getWargameLearningCheck(sessionId)
      .then((data) => {
        if (cancelled) return;

        if (data && data.available) {
          setPrompt(data);
          if (data.submitted && data.selected_answer_id) {
            setSelectedAnswerId(data.selected_answer_id);
            setReflection(data.reflection || '');
            setSubmissionResult({
              submitted: true,
              selected_answer_id: data.selected_answer_id,
              correct: Boolean(data.correct),
              feedback: data.feedback || '',
              takeaway: data.takeaway || '',
              reflection: data.reflection,
            });
          }
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setPromptLoadError(
            err instanceof Error && err.message
              ? err.message
              : 'We could not load the learning check. Please try again.'
          );
        }
      })
      .finally(() => {
        if (!cancelled) setPromptLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [sessionId, isTutorial, promptRetryKey]);

  if (!isTutorial) {
    return null;
  }

  if (promptLoading) {
    return (
      <section
        className={`mt-6 rounded-sm border border-accent-sunset/30 bg-canvas-soft p-4 sm:p-5 ${className}`}
        aria-label="Tutorial learning check"
        aria-busy="true"
      >
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-3 font-mono text-xs uppercase tracking-caption-mono-sm text-body-mid"
        >
          <span
            aria-hidden="true"
            className="h-1.5 w-1.5 rounded-full bg-accent-sunset loading-dot-pulse"
          />
          Loading your learning check…
        </div>
      </section>
    );
  }

  if (promptLoadError) {
    return (
      <section
        className={`mt-6 rounded-sm border border-hostile/40 bg-canvas-soft p-4 sm:p-5 ${className}`}
        aria-label="Tutorial learning check"
      >
        <div role="alert" aria-live="assertive" className="space-y-3 text-hostile">
          <div>
            <p className="font-mono text-xs uppercase tracking-caption-mono-sm">
              Learning check unavailable
            </p>
            <p className="mt-1 text-sm leading-relaxed">{promptLoadError}</p>
          </div>
          <Button
            variant="outline-sm"
            type="button"
            onClick={() => setPromptRetryKey((attempt) => attempt + 1)}
            className="border-hostile/40 text-hostile hover:border-hostile"
          >
            Retry learning check
          </Button>
        </div>
      </section>
    );
  }

  if (!prompt || !prompt.available) {
    return null;
  }

  const handleSubmit = async (withoutReflection = false) => {
    if (!selectedAnswerId || submitting) return;
    setSubmitting(true);
    setSubmitError(null);
    setSkipReflectionOnRetry(withoutReflection);

    try {
      const response = await submitWargameLearningCheck(sessionId, {
        answer_id: selectedAnswerId,
        reflection: withoutReflection ? null : reflection.trim() || null,
      });
      setSelectedAnswerId(response.selected_answer_id);
      setSubmissionResult(response);
      onCompleted?.(response);
      setTimeout(() => resultHeadingRef.current?.focus(), 50);
    } catch (err) {
      const isConflict =
        (err as { status?: number })?.status === 409 ||
        (err instanceof Error && err.message.toLowerCase().includes('already been submitted'));

      if (isConflict) {
        try {
          const fresh = await getWargameLearningCheck(sessionId);
          if (fresh && fresh.submitted && fresh.selected_answer_id) {
            setSelectedAnswerId(fresh.selected_answer_id);
            setReflection(fresh.reflection || '');
            const recovered: LearningCheckResponse = {
              submitted: true,
              selected_answer_id: fresh.selected_answer_id,
              correct: Boolean(fresh.correct),
              feedback: fresh.feedback || '',
              takeaway: fresh.takeaway || '',
              reflection: fresh.reflection,
            };
            setSubmissionResult(recovered);
            onCompleted?.(recovered);
            setTimeout(() => resultHeadingRef.current?.focus(), 50);
            return;
          }
        } catch {
          // Fall through to error below if recovery fetch fails
        }
      }

      setSubmitError(
        err instanceof Error ? err.message : 'Submission failed. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const isCompleted = Boolean(submissionResult || prompt.submitted);

  return (
    <section
      className={`mt-6 rounded-sm border border-accent-sunset/30 bg-canvas-soft p-4 sm:p-5 ${className}`}
      aria-label="Tutorial learning check"
    >
      <div className="flex items-center justify-between border-b border-hairline pb-2 mb-4">
        <p className="font-mono text-[10px] uppercase tracking-caption-mono-sm text-accent-sunset">
          Tutorial Learning Check
        </p>
      </div>

      <fieldset>
        <legend className="text-sm font-medium text-ink leading-snug">
          {prompt.question}
        </legend>

        <div className="mt-3 space-y-2">
          {prompt.answers.map((answer) => {
            const isSelected =
              selectedAnswerId === answer.id ||
              submissionResult?.selected_answer_id === answer.id;
            return (
              <label
                key={answer.id}
                htmlFor={`learning-check-${answer.id}`}
                className={`flex min-h-[44px] items-center gap-3 rounded-sm border p-3 cursor-pointer transition-colors ${
                  isSelected
                    ? 'border-accent-sunset bg-accent-sunset/10 text-ink'
                    : 'border-hairline bg-canvas hover:border-body-mid/40 text-body-mid'
                } ${isCompleted ? 'cursor-default' : ''}`}
              >
                <input
                  type="radio"
                  id={`learning-check-${answer.id}`}
                  name="learning-check-answer"
                  value={answer.id}
                  checked={isSelected}
                  disabled={submitting || isCompleted}
                  onChange={() => {
                    if (!isCompleted) {
                      setSelectedAnswerId(answer.id);
                      setSubmitError(null);
                    }
                  }}
                  className="h-4 w-4 accent-accent-sunset hud-focus-ring"
                />

                <span className="text-xs sm:text-sm font-sans leading-snug">
                  {answer.label}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {!isCompleted ? (
        <>
          <div className="mt-4">
            <label
              htmlFor="learning-check-reflection"
              className="block font-mono text-[10px] uppercase tracking-caption-mono-sm hud-text-readable mb-1.5"
            >
              Reflection (optional, 2,000 characters max)
            </label>
            <p
              id="learning-check-reflection-hint"
              className="mb-2 text-xs leading-relaxed text-body-mid"
            >
              Share what changed the crisis, or choose Skip reflection to continue without a
              note.
            </p>
            <textarea
              id="learning-check-reflection"
              aria-describedby="learning-check-reflection-hint"
              maxLength={2000}
              value={reflection}
              onChange={(e) => setReflection(e.target.value)}
              disabled={submitting}
              placeholder="What did this decision teach you about escalation and restraint?"
              rows={3}
              className="w-full rounded-sm border border-hairline bg-canvas p-2.5 font-sans text-xs text-ink placeholder:text-body-dim hud-focus-ring"
            />
          </div>

          {submitError ? (
            <div
              role="alert"
              aria-live="assertive"
              className="mt-3 rounded-sm border border-hostile/40 bg-hostile/10 p-3 text-hostile"
            >
              <p className="font-mono text-xs">{submitError}</p>
              <Button
                variant="outline-sm"
                type="button"
                onClick={() => handleSubmit(skipReflectionOnRetry)}
                disabled={submitting}
                className="mt-2 border-hostile/40 text-hostile hover:border-hostile"
              >
                {submitting ? 'Retrying…' : 'Retry learning check'}
              </Button>
            </div>
          ) : null}

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button
              variant="primary"
              type="button"
              onClick={() => handleSubmit()}
              disabled={!selectedAnswerId || submitting}
            >
              {submitting ? 'Checking…' : 'Check my understanding'}
            </Button>
            <Button
              variant="outline-sm"
              type="button"
              onClick={() => handleSubmit(true)}
              disabled={!selectedAnswerId || submitting}
            >
              {submitting && skipReflectionOnRetry ? 'Skipping…' : 'Skip reflection'}
            </Button>
          </div>
        </>
      ) : null}

      {isCompleted && submissionResult ? (
        <div
          ref={resultHeadingRef}
          tabIndex={-1}
          role="status"
          className="mt-4 rounded-sm border border-hairline bg-canvas p-4 outline-none"
          aria-live="polite"
          aria-atomic="true"
        >
          <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-caption-mono-sm">
            <span
              className={
                submissionResult.correct
                  ? 'font-bold text-accent-breeze'
                  : 'font-bold text-accent-sunset'
              }
            >
              {submissionResult.correct ? 'Status: Correct' : 'Status: Needs review'}
            </span>
          </div>

          <p className="mt-2 text-sm text-ink leading-relaxed">
            {submissionResult.feedback}
          </p>

          {submissionResult.takeaway ? (
            <div className="mt-3 border-t border-hairline pt-3">
              <p className="font-mono text-[10px] uppercase tracking-caption-mono-sm text-accent-sunset">
                Key Takeaway
              </p>
              <p className="mt-1 text-xs text-body-mid leading-relaxed">
                {submissionResult.takeaway}
              </p>
            </div>
          ) : null}

          {submissionResult.reflection ? (
            <div className="mt-3 border-t border-hairline pt-3">
              <p className="font-mono text-[10px] uppercase tracking-caption-mono-sm hud-text-readable">
                Your Reflection
              </p>
              <p className="mt-1 text-xs italic text-body-mid leading-relaxed">
                {submissionResult.reflection}
              </p>
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
