import { crossedEscalationThreshold, isCelebrationOutcome } from '../wargame-ui';

test('crossedEscalationThreshold returns null when unchanged or decreasing', () => {
  expect(crossedEscalationThreshold(3, 3)).toBeNull();
  expect(crossedEscalationThreshold(5, 4)).toBeNull();
});

test('crossedEscalationThreshold detects crisis rung at 3', () => {
  expect(crossedEscalationThreshold(2, 3)).toBe(3);
});

test('crossedEscalationThreshold returns highest rung crossed', () => {
  expect(crossedEscalationThreshold(2, 8)).toBe(8);
  expect(crossedEscalationThreshold(6, 7)).toBe(7);
});

test('isCelebrationOutcome is true for victory and stalemate only', () => {
  expect(isCelebrationOutcome('victory')).toBe(true);
  expect(isCelebrationOutcome('stalemate')).toBe(true);
  expect(isCelebrationOutcome('defeat')).toBe(false);
  expect(isCelebrationOutcome('catastrophe')).toBe(false);
});