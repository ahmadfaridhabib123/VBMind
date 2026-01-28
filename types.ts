export interface Note {
  id: string;
  title: string;
  content: string;
  createdAt: number;
  updatedAt: number;
  category?: string;
  tags?: string[];
}

export type FlashcardStatus = 'new' | 'learning' | 'review' | 'graduated';

export interface Flashcard {
  id: string;
  noteId?: string; // Optional linkage to source note
  front: string;
  back: string;

  // Image support
  frontImage?: string; // Base64 data URL or external URL
  backImage?: string;

  // Metadata
  createdAt: number;
  updatedAt: number;
  category?: string;
  tags?: string[];

  // SM-2 Algorithm specific fields
  interval: number; // Days until next review
  repetition: number; // Number of successful reviews in a row
  efactor: number; // Easiness factor (starts at 2.5)
  nextReviewDate: number; // Timestamp
  status: FlashcardStatus;
}

// Grades for SM-2
export enum Grade {
  AGAIN = 0, // Complete blackout
  HARD = 3,  // Correct but with difficulty
  GOOD = 4,  // Correct with some hesitation
  EASY = 5   // Perfect recall
}

export interface UserStats {
  streak: number;
  lastStudyDate: string | null;
  totalCardsLearned: number;
}

export interface DailyRecord {
  date: string; // ISO date string YYYY-MM-DD
  count: number;
}

export interface MonthlyProgress {
  currentMonth: number;
  currentYear: number;
  dailyRecords: DailyRecord[];
  monthlyTotal: number;
  dailyGoal: number;
}