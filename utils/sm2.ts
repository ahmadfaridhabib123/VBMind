import { Flashcard, Grade } from '../types';

/**
 * Implementation of the SM-2 Algorithm
 * Reference: https://www.supermemo.com/en/archives1990-2015/english/ol/sm2
 */

export const calculateNextReview = (card: Flashcard, grade: Grade): Flashcard => {
  let { interval, repetition, efactor } = card;

  // 1. Update Repetition & Interval
  if (grade >= 3) {
    if (repetition === 0) {
      interval = 1;
    } else if (repetition === 1) {
      interval = 6;
    } else {
      interval = Math.round(interval * efactor);
    }
    repetition += 1;
  } else {
    // If we forgot, reset repetitions and start over (interval 1 day)
    repetition = 0;
    interval = 1;
  }

  // 2. Update E-Factor
  // EF' = EF + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))
  // q = grade
  const q = grade;
  efactor = efactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));

  // EF cannot go below 1.3
  if (efactor < 1.3) efactor = 1.3;

  // 3. Calculate Date
  const nextReviewDate = new Date();
  nextReviewDate.setDate(nextReviewDate.getDate() + interval);
  // Normalize to midnight to avoid time drift issues
  nextReviewDate.setHours(0, 0, 0, 0);

  return {
    ...card,
    interval,
    repetition,
    efactor,
    nextReviewDate: nextReviewDate.getTime(),
    status: grade >= 3 ? (repetition > 3 ? 'graduated' : 'review') : 'learning'
  };
};

export const createInitialCard = (
  front: string,
  back: string,
  noteId?: string,
  category?: string,
  tags?: string[],
  frontImage?: string,
  backImage?: string
): Flashcard => ({
  id: crypto.randomUUID(),
  noteId,
  front,
  back,
  frontImage,
  backImage,
  createdAt: Date.now(),
  updatedAt: Date.now(),
  category,
  tags: tags || [],
  interval: 0,
  repetition: 0,
  efactor: 2.5,
  nextReviewDate: Date.now(), // Due immediately
  status: 'new'
});