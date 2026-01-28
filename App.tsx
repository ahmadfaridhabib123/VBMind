import React, { useEffect, useMemo, useState, useCallback, useRef } from 'react';
import { HashRouter, Routes, Route, Link, useLocation } from 'react-router-dom';
import { usePersistence } from './hooks/usePersistence';
import { Note, Flashcard, UserStats, Grade, MonthlyProgress } from './types';
import { calculateNextReview, createInitialCard } from './utils/sm2';
import { parseEqualsSyntax } from './utils/clozeParser';
import { ToastProvider, useToast } from './components/Toast';
import 'katex/dist/katex.min.css';
import {
  PenLine,
  BrainCircuit,
  LayoutDashboard,
  Moon,
  Sun,
  Menu,
  X,
  Search as SearchIcon,
  Layers,
  Sparkles
} from 'lucide-react';
import Dashboard from './pages/Dashboard';
import Notes from './pages/Notes';
import StudyMode from './pages/StudyMode';
import Search from './pages/Search';
import CardLibrary from './pages/CardLibrary';
import AIImport from './pages/AIImport';
import Settings from './pages/Settings';
import { AppContext, useApp } from './AppContext';

// --- Main Component ---

const App: React.FC = () => {
  // Persistence
  const [notes, setNotes] = usePersistence<Note[]>('vbmind_notes', []);
  const [cards, setCards] = usePersistence<Flashcard[]>('vbmind_cards', []);
  const [stats, setStats] = usePersistence<UserStats>('vbmind_stats', {
    streak: 0,
    lastStudyDate: null,
    totalCardsLearned: 0
  });
  const [theme, setTheme] = usePersistence<'light' | 'dark'>('vbmind_theme', 'light');
  const [apiKey, setApiKey] = usePersistence<string>('vbmind_apikey', '');

  // Metadata Persistence
  const [availableCategories, setAvailableCategories] = usePersistence<string[]>('vbmind_categories', ['Personal', 'Work', 'Study']);
  const [availableTags, setAvailableTags] = usePersistence<string[]>('vbmind_tags', ['important', 'draft']);

  // Monthly Progress Persistence
  const now = new Date();
  const [monthlyProgress, setMonthlyProgress] = usePersistence<MonthlyProgress>('vbmind_monthly_progress', {
    currentMonth: now.getMonth(),
    currentYear: now.getFullYear(),
    dailyRecords: [],
    monthlyTotal: 0,
    dailyGoal: 50,
  });

  // Monthly Reset Logic - Check on app load
  useEffect(() => {
    const today = new Date();
    const currentMonth = today.getMonth();
    const currentYear = today.getFullYear();

    // If month or year changed, reset the monthly data
    if (monthlyProgress.currentMonth !== currentMonth || monthlyProgress.currentYear !== currentYear) {
      setMonthlyProgress({
        currentMonth,
        currentYear,
        dailyRecords: [],
        monthlyTotal: 0,
        dailyGoal: monthlyProgress.dailyGoal, // Keep the goal setting
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Theme effect
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  // Streak logic on load
  useEffect(() => {
    const today = new Date().toISOString().split('T')[0];
    if (stats.lastStudyDate !== today) {
      // Check if missed a day
      if (stats.lastStudyDate) {
        const last = new Date(stats.lastStudyDate);
        const now = new Date();
        const diffTime = Math.abs(now.getTime() - last.getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        if (diffDays > 2) { // Allow 1 day gap (yesterday), if > 2 days ago, reset
          setStats(s => ({ ...s, streak: 0 }));
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Actions
  const toggleTheme = () => setTheme(prev => prev === 'light' ? 'dark' : 'light');

  const addCategory = (cat: string) => {
    if (cat && !availableCategories.includes(cat)) {
      setAvailableCategories(prev => [...prev, cat].sort());
    }
  };

  const deleteCategory = (cat: string) => {
    setAvailableCategories(prev => prev.filter(c => c !== cat));
  };

  const addTag = (tag: string) => {
    if (tag && !availableTags.includes(tag)) {
      setAvailableTags(prev => [...prev, tag].sort());
    }
  };

  const deleteTag = (tag: string) => {
    setAvailableTags(prev => prev.filter(t => t !== tag));
  };

  // --- Note Management ---
  const addNote = () => {
    const newNote: Note = {
      id: crypto.randomUUID(),
      title: 'Judul',
      content: '',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      tags: []
    };
    setNotes(prev => [newNote, ...prev]);
    return newNote.id;
  };

  const updateNote = (id: string, updates: Partial<Note>) => {
    setNotes(prev => {
      const updated = prev.map(n => n.id === id ? { ...n, ...updates, updatedAt: Date.now() } : n);

      // Auto-delete empty notes only if BOTH title and content are empty/whitespace
      const targetNote = updated.find(n => n.id === id);
      if (targetNote) {
        const isTitleEmpty = !targetNote.title || targetNote.title.trim() === '';
        const isContentEmpty = !targetNote.content || targetNote.content.trim() === '';

        if (isTitleEmpty && isContentEmpty) {
          // Auto-delete the note only if completely empty (no title AND no content)
          return updated.filter(n => n.id !== id);
        }
      }

      return updated;
    });
  };

  const deleteNote = (id: string) => {
    setNotes(prev => prev.filter(n => n.id !== id));
    // Optional: Delete associated auto-generated cards
    setCards(prev => prev.filter(c => c.noteId !== id));
  };

  // --- Card Management ---
  const addCard = (front: string, back: string, noteId?: string, category?: string, tags?: string[], frontImage?: string, backImage?: string) => {
    const newCard = createInitialCard(front, back, noteId, category, tags, frontImage, backImage);
    setCards(prev => [...prev, newCard]);
  };

  const updateCard = (id: string, updates: Partial<Flashcard>) => {
    setCards(prev => prev.map(card =>
      card.id === id ? { ...card, ...updates, updatedAt: Date.now() } : card
    ));
  };

  const deleteCard = (id: string) => {
    setCards(prev => prev.filter(c => c.id !== id));
  };

  const importCards = (newCards: Flashcard[]) => {
    setCards(prev => [...prev, ...newCards]);
  };

  const extractClozeCards = (noteId: string, content: string) => {
    const note = notes.find(n => n.id === noteId);
    const existingCards = cards.filter(c => c.noteId === noteId);

    // 1. Extract [[cloze]] syntax cards
    const clozeRegex = /\[\[(.*?)\]\]/g;
    let match;
    while ((match = clozeRegex.exec(content)) !== null) {
      const answer = match[1];
      if (!answer.trim()) continue;

      const exists = existingCards.some(c => c.back === answer);
      if (!exists) {
        // Store full content for dynamic smart truncation in UI
        addCard(content, answer, noteId, note?.category, note?.tags);
      }
    }

    // 2. Extract ==answer. syntax cards (line by line)
    const lines = content.split('\n');
    for (const line of lines) {
      const trimmedLine = line.trim();
      if (!trimmedLine) continue;

      const equalsResult = parseEqualsSyntax(trimmedLine);
      if (equalsResult.isEqualsSyntax && equalsResult.answer) {
        const exists = existingCards.some(c =>
          c.back === equalsResult.answer && c.front === equalsResult.question
        );
        if (!exists) {
          addCard(equalsResult.question, equalsResult.answer, noteId, note?.category, note?.tags);
        }
      }
    }
  };

  const updateCardTags = (cardId: string, tags: string[]) => {
    setCards(prev => prev.map(card =>
      card.id === cardId ? { ...card, tags, updatedAt: Date.now() } : card
    ));
  };

  const processCardReview = (cardId: string, grade: Grade) => {
    const today = new Date().toISOString().split('T')[0];

    // Update Streak
    if (stats.lastStudyDate !== today) {
      setStats(prev => ({
        ...prev,
        lastStudyDate: today,
        streak: prev.streak + 1
      }));
    }

    setCards(prev => prev.map(card => {
      if (card.id === cardId) {
        return calculateNextReview(card, grade);
      }
      return card;
    }));

    setStats(prev => ({ ...prev, totalCardsLearned: prev.totalCardsLearned + 1 }));

    // Increment daily count
    incrementDailyCount();
  };

  // Increment daily study count
  const incrementDailyCount = useCallback(() => {
    const today = new Date().toISOString().split('T')[0];

    setMonthlyProgress(prev => {
      const existingRecordIndex = prev.dailyRecords.findIndex(r => r.date === today);

      if (existingRecordIndex >= 0) {
        // Update existing record
        const updatedRecords = [...prev.dailyRecords];
        updatedRecords[existingRecordIndex] = {
          ...updatedRecords[existingRecordIndex],
          count: updatedRecords[existingRecordIndex].count + 1,
        };
        return {
          ...prev,
          dailyRecords: updatedRecords,
          monthlyTotal: prev.monthlyTotal + 1,
        };
      } else {
        // Add new record for today
        return {
          ...prev,
          dailyRecords: [...prev.dailyRecords, { date: today, count: 1 }],
          monthlyTotal: prev.monthlyTotal + 1,
        };
      }
    });
  }, [setMonthlyProgress]);

  // Set custom daily goal
  const setDailyGoal = useCallback((goal: number) => {
    setMonthlyProgress(prev => ({
      ...prev,
      dailyGoal: Math.max(1, Math.min(500, goal)), // Clamp between 1 and 500
    }));
  }, [setMonthlyProgress]);

  // Soft Delete with Undo functionality
  const pendingDeletesRef = useRef<Map<string, { card: Flashcard; timeoutId: NodeJS.Timeout }>>(new Map());

  const softDeleteCard = useCallback((id: string, showToast: (toast: any) => string, hideToast: (id: string) => void) => {
    const card = cards.find(c => c.id === id);
    if (!card) return;

    // Remove from visible list immediately
    setCards(prev => prev.filter(c => c.id !== id));

    // Set up timeout for permanent deletion
    const timeoutId = setTimeout(() => {
      pendingDeletesRef.current.delete(id);
      // Card is already removed, nothing more to do
    }, 5000);

    // Store for potential undo
    pendingDeletesRef.current.set(id, { card, timeoutId });

    // Show toast with undo option
    const toastId = showToast({
      message: 'Card deleted',
      type: 'info',
      duration: 5000,
      action: {
        label: 'Undo',
        onClick: () => {
          const pending = pendingDeletesRef.current.get(id);
          if (pending) {
            clearTimeout(pending.timeoutId);
            setCards(prev => [...prev, pending.card]);
            pendingDeletesRef.current.delete(id);
          }
        },
      },
    });
  }, [cards, setCards]);

  const value = useMemo(() => ({
    notes, cards, stats, monthlyProgress, theme, apiKey,
    availableCategories, availableTags, addCategory, deleteCategory, addTag, deleteTag,
    setApiKey, toggleTheme, addNote, updateNote, deleteNote,
    addCard, updateCard, deleteCard, softDeleteCard, importCards,
    processCardReview, extractClozeCards, updateCardTags, incrementDailyCount, setDailyGoal
  }), [notes, cards, stats, monthlyProgress, theme, apiKey, availableCategories, availableTags, softDeleteCard, incrementDailyCount, setDailyGoal]);

  return (
    <AppContext.Provider value={value}>
      <ToastProvider>
        <HashRouter>
          <div className="flex h-screen bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100 overflow-hidden transition-colors duration-500">
            <Sidebar />
            <main className="flex-1 overflow-auto relative pb-20 md:pb-0">
              <div className="page-enter">
                <Routes>
                  <Route path="/" element={<Dashboard />} />
                  <Route path="/notes/*" element={<Notes />} />
                  <Route path="/library" element={<CardLibrary />} />
                  <Route path="/search" element={<Search />} />
                  <Route path="/study" element={<StudyMode />} />
                  <Route path="/ai-import" element={<AIImport />} />
                  <Route path="/settings" element={<Settings />} />
                </Routes>
              </div>
            </main>
            <BottomTabBar />
          </div>
        </HashRouter>
      </ToastProvider>
    </AppContext.Provider>
  );
};

const Sidebar = () => {
  const { theme, toggleTheme } = useApp();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navClass = (path: string) => `
    flex items-center gap-3 px-4 py-3 rounded-lg transition-colors
    ${location.pathname === path || location.pathname.startsWith(path + '/')
      ? 'bg-brand-100 text-brand-600 dark:bg-brand-900/30 dark:text-brand-500 font-medium'
      : 'hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-600 dark:text-gray-400'
    }
  `;

  return (
    <>
      {/* Desktop Sidebar - Hidden on Mobile */}
      <div className="hidden md:flex w-64 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex-col">
        <div className="flex flex-col h-full p-4">
          <div className="flex items-center gap-2 px-2 mb-8 mt-2">
            <div className="w-8 h-8 bg-brand-500 rounded-lg flex items-center justify-center text-white font-bold text-lg">V</div>
            <h1 className="text-xl font-bold tracking-tight">VBMind</h1>
          </div>

          <nav className="flex-1 space-y-2">
            <Link to="/" className={navClass('/')}>
              <LayoutDashboard size={20} />
              <span>Dashboard</span>
            </Link>
            <Link to="/search" className={navClass('/search')}>
              <SearchIcon size={20} />
              <span>Search</span>
            </Link>
            <Link to="/notes" className={navClass('/notes')}>
              <PenLine size={20} />
              <span>Notes</span>
            </Link>
            <Link to="/library" className={navClass('/library')}>
              <Layers size={20} />
              <span>Flashcards</span>
            </Link>
            <Link to="/study" className={navClass('/study')}>
              <BrainCircuit size={20} />
              <span>Study</span>
            </Link>
            <Link to="/ai-import" className={navClass('/ai-import')}>
              <Sparkles size={20} />
              <span>AI Import</span>
            </Link>
          </nav>

          <div className="pt-4 mt-4 border-t border-gray-200 dark:border-gray-700">
            <button
              onClick={toggleTheme}
              className="flex items-center gap-3 px-4 py-3 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg w-full transition-colors"
            >
              {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
              <span>{theme === 'light' ? 'Dark Mode' : 'Light Mode'}</span>
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

const BottomTabBar = () => {
  const { theme, toggleTheme } = useApp();
  const location = useLocation();
  const [isLandscape, setIsLandscape] = useState(false);

  // Detect orientation changes
  useEffect(() => {
    const checkOrientation = () => {
      setIsLandscape(window.innerWidth > window.innerHeight && window.innerWidth >= 600);
    };
    checkOrientation();
    window.addEventListener('resize', checkOrientation);
    return () => window.removeEventListener('resize', checkOrientation);
  }, []);

  const tabs = [
    { path: '/', icon: LayoutDashboard, label: 'Home' },
    { path: '/notes', icon: PenLine, label: 'Notes' },
    { path: '/library', icon: Layers, label: 'Cards' },
    { path: '/study', icon: BrainCircuit, label: 'Study' },
    { path: '/ai-import', icon: Sparkles, label: 'AI' },
  ];

  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  // Haptic feedback
  const triggerHaptic = () => {
    if (navigator.vibrate) navigator.vibrate(10);
  };

  return (
    <div
      className="md:hidden fixed bottom-0 left-0 right-0 z-[100]"
      style={{
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
      }}
    >
      {/* Full-width Glassmorphism Background */}
      <div
        className="w-full border-t border-white/20 dark:border-gray-700/50 shadow-2xl"
        style={{
          background: theme === 'dark'
            ? 'rgba(17, 24, 39, 0.95)'
            : 'rgba(255, 255, 255, 0.95)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          minHeight: '68px',
        }}
      >
        <nav className="flex items-center justify-evenly h-full py-2 px-1">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = isActive(tab.path);
            return (
              <Link
                key={tab.path}
                to={tab.path}
                onClick={triggerHaptic}
                className={`
                  relative flex items-center justify-center gpu-accelerated
                  ${isLandscape ? 'flex-row gap-2 px-5' : 'flex-col gap-0.5 px-3'}
                  py-2 rounded-2xl transition-all duration-300
                  min-w-[48px] min-h-[48px]
                  ${active
                    ? 'text-[#00CCFF]'
                    : 'text-gray-500 dark:text-gray-400 active:scale-95'
                  }
                `}
                style={{ WebkitTapHighlightColor: 'transparent' }}
              >
                {/* Active Pill Indicator with Glow */}
                {active && (
                  <div
                    className="absolute inset-0 rounded-2xl nav-indicator"
                    style={{
                      background: theme === 'dark'
                        ? 'rgba(0, 204, 255, 0.15)'
                        : 'rgba(0, 204, 255, 0.1)',
                      boxShadow: theme === 'dark'
                        ? '0 0 20px rgba(0, 204, 255, 0.4), inset 0 0 10px rgba(0, 204, 255, 0.1)'
                        : '0 0 15px rgba(0, 204, 255, 0.3), inset 0 0 8px rgba(0, 204, 255, 0.08)',
                    }}
                  />
                )}

                {/* Icon Container with bounce animation */}
                <div
                  className={`
                    relative z-10 flex items-center justify-center w-6 h-6
                    transition-transform duration-300
                    ${active ? 'nav-icon-active' : ''}
                  `}
                >
                  <Icon
                    size={24}
                    strokeWidth={active ? 2.5 : 1.8}
                    className="transition-all duration-200"
                    style={active ? { filter: 'drop-shadow(0 0 6px rgba(0, 204, 255, 0.6))' } : {}}
                  />
                </div>

                {/* Label with glow on active */}
                <span
                  className={`
                    relative z-10 font-medium transition-all duration-200
                    ${isLandscape ? 'text-sm' : 'text-[0.65rem]'}
                    ${active ? 'font-semibold text-glow' : ''}
                  `}
                >
                  {tab.label}
                </span>
              </Link>
            );
          })}

        </nav>
      </div>
    </div>
  );
};

export default App;