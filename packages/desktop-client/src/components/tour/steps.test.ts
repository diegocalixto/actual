import { describe, expect, it } from 'vitest';

import { getTourSteps } from './steps';

describe('getTourSteps', () => {
  const steps = getTourSteps('app-tour');

  it('starts with a centered welcome step', () => {
    expect(steps[0].id).toBe('welcome');
    expect(steps[0].placement).toBe('center');
  });

  it('gives every step a unique id, a target, and content', () => {
    const ids = steps.map(step => step.id);
    expect(new Set(ids).size).toBe(ids.length);

    for (const step of steps) {
      expect(step.id).toBeTruthy();
      expect(step.target).toBeTruthy();
      expect(step.content).toBeTruthy();
      expect(step.title).toBeTruthy();
    }
  });
});
