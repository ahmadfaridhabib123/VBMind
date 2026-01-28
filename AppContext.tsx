import { createContext, useContext } from 'react';
import { Note, Flashcard, UserStats, Grade, MonthlyProgress } from './types';

export interface AppContextType {
  notes: Note[];
  cards: Flashcard[];
  stats: UserStats;
  monthlyProgress: MonthlyProgress;
  theme: 'light' | 'dark';
  apiKey: string;

  // Metadata Management
  availableCategories: string[];
  availableTags: string[];
  addCategory: (cat: string) => void;
  deleteCategory: (cat: string) => void;
  addTag: (tag: string) => void;
  deleteTag: (tag: string) => void;

  setApiKey: (key: string) => void;
  toggleTheme: () => void;
  addNote: () => string;
  updateNote: (id: string, updates: Partial<Note>) => void;
  deleteNote: (id: string) => void;
  addCard: (front: string, back: string, noteId?: string, category?: string, tags?: string[], frontImage?: string, backImage?: string) => void;
  updateCard: (id: string, updates: Partial<Flashcard>) => void;
  deleteCard: (id: string) => void;
  softDeleteCard: (id: string, showToast: (toast: any) => string, hideToast: (id: string) => void) => void;
  importCards: (cards: Flashcard[]) => void;
  processCardReview: (cardId: string, grade: Grade) => void;
  extractClozeCards: (noteId: string, content: string) => void;
  updateCardTags: (cardId: string, tags: string[]) => void;
  incrementDailyCount: () => void;
  setDailyGoal: (goal: number) => void;
}

export const AppContext = createContext<AppContextType | null>(null);

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error("useApp must be used within AppProvider");
  return context;
};