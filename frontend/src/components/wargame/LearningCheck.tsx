'use client';

import { useEffect, useState } from 'react';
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
  const [selectedAnswerId, setSelectedAnswerId] = useState<string | null>(null);
  const [reflection, setReflection] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submissionResult, setSubmissionResult] = useState<LearningCheckResponse | null>(null);

  useEffect(() => {
    if (!isTutorial || !sessionId) {
      setPrompt(null);
      return;
    }

    let cancelled = false;
    getWargameLearningCheck(sessionId)
      .then((data) => {
        if (!cancelled && data && data.available) {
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
      .catch(() => {
        if (!cancelled) {
          setPrompt(null);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [sessionId, isTutorial]);

  if (!isTutorial || !prompt || !prompt.available) {
    return null;
  }

  const handleSubmit = async () => {
    if (!selectedAnswerId || submitting) return;
    setSubmitting(true);
    setSubmitError(null);

    try {
      const response = await submitWargameLearningCheck(sessionId, {
        answer_id: selectedAnswerId,
        reflection: reflection.trim() || null,
      });
      setSelectedAnswerId(response.selected_answer_id);
      setSubmissionResult(response);
      onCompleted?.(response);
    } catch (err) {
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
                    : 'border-hairline bg-canvas hover:border-hairline-strong text-body-mid'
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
            <textarea
              id="learning-check-reflection"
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
            <div className="mt-3 rounded-sm border border-accent-ember/40 bg-accent-ember/10 p-3 text-accent-ember">
              <p className="font-mono text-xs">{submitError}</p>
              <Button
                variant="outline-sm"
                type="button"
                onClick={handleSubmit}
                disabled={submitting}
                className="mt-2 border-accent-ember/40 text-accent-ember hover:border-accent-ember"
              >
                {submitting ? 'Retrying…' : 'Retry learning check'}
              </Button>
            </div>
          ) : null}

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button
              variant="primary"
              type="button"
              onClick={handleSubmit}
              disabled={!selectedAnswerId || submitting}
            >
              {submitting ? 'Checking…' : 'Check my understanding'}
            </Button>
          </div>
        </>
      ) : null}

      {isCompleted && submissionResult ? (
        <div
          role="status"
          className="mt-4 rounded-sm border border-hairline bg-canvas p-4"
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
