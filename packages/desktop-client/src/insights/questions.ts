import type { AutopilotQuestion } from '@actual-app/core/shared/autopilot/types';

/**
 * The autopilot's questions, in two kinds. What it could not file is waiting
 * for a person, and is the only number the app ever shows as something to do;
 * what it filed by a guess is done, and is there to be put right if it was
 * wrong.
 */
export function sortQuestions(questions: readonly AutopilotQuestion[] = []): {
  open: AutopilotQuestion[];
  guessed: AutopilotQuestion[];
} {
  return {
    open: questions.filter(({ isApplied }) => !isApplied),
    guessed: questions.filter(({ isApplied }) => isApplied),
  };
}
