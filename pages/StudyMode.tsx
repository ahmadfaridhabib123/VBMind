import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useApp } from '../AppContext';
import { Grade } from '../types';
import { parseClozeContent, getQuestionParts, getAnswerParts } from '../utils/clozeParser';
import LatexRenderer from '../components/LatexRenderer';
import { Check, ChevronLeft, ChevronRight, Keyboard, Eye, Send, XCircle, CheckCircle2, Infinity, Trophy, Flame, Sparkles, History } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';

type StudyMode = 'normal' | 'selected' | 'endless';

const StudyModeComponent: React.FC = () => {
    const { cards, processCardReview, stats } = useApp();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    // Determine study mode from URL params
    const studyMode: StudyMode = (searchParams.get('mode') as StudyMode) || 'normal';
    const selectedCardIds = searchParams.get('cards')?.split(',').filter(Boolean) || [];

    // Study Session State
    const [queue, setQueue] = useState<string[]>([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [sessionStats, setSessionStats] = useState({ reviewed: 0 });
    const [isInitialized, setIsInitialized] = useState(false);
    const [showEndlessTransition, setShowEndlessTransition] = useState(false);

    // Interaction State
    const [isFlipped, setIsFlipped] = useState(false);
    const [isTypingMode, setIsTypingMode] = useState(false);
    const [userAnswer, setUserAnswer] = useState('');
    const [validationStatus, setValidationStatus] = useState<'neutral' | 'correct' | 'incorrect'>('neutral');
    const [currentStudyMode, setCurrentStudyMode] = useState<StudyMode>(studyMode);

    // Refs for auto-focus
    const inputRef = useRef<HTMLInputElement>(null);

    // Review History for Swipe Back
    const [reviewHistory, setReviewHistory] = useState<string[]>([]);
    const [isViewingHistory, setIsViewingHistory] = useState(false);
    const [historyIndex, setHistoryIndex] = useState(-1);

    // Swipe gesture state
    const [touchStart, setTouchStart] = useState<number | null>(null);
    const [touchEnd, setTouchEnd] = useState<number | null>(null);
    const minSwipeDistance = 50;

    // Get endless mode cards (prioritize hard cards)
    const getEndlessCards = useMemo(() => {
        // Filter out cards already in current session
        const availableCards = cards.filter(c => !queue.includes(c.id));

        // Separate hard cards (leech) and normal cards
        const hardCards = availableCards.filter(c => c.efactor < 2.0);
        const normalCards = availableCards.filter(c => c.efactor >= 2.0);

        // Shuffle function
        const shuffle = (arr: typeof availableCards): typeof availableCards => {
            const shuffled = [...arr];
            for (let i = shuffled.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
            }
            return shuffled;
        };

        // Prioritize hard cards, then random normal cards
        const prioritized = [...shuffle(hardCards), ...shuffle(normalCards)];

        // Return batch of 10
        return prioritized.slice(0, 10).map(c => c.id);
    }, [cards, queue]);

    useEffect(() => {
        if (studyMode === 'selected' && selectedCardIds.length > 0) {
            // Selected cards mode - bypass SRS
            setQueue(selectedCardIds);
            setCurrentStudyMode('selected');
        } else if (studyMode === 'endless') {
            // Endless mode from start
            setQueue(getEndlessCards);
            setCurrentStudyMode('endless');
        } else {
            // Normal mode - due cards only
            const now = Date.now();
            const dueCards = cards.filter(c => c.nextReviewDate <= now);
            const sortedIds = dueCards.sort((a, b) => a.nextReviewDate - b.nextReviewDate).map(c => c.id);
            setQueue(sortedIds);
            setCurrentStudyMode('normal');
        }
        setIsInitialized(true);
    }, []); // Run once on mount

    useEffect(() => {
        // Auto-focus input when switching to typing mode or moving to next card
        if (isTypingMode && !isFlipped && inputRef.current) {
            setTimeout(() => inputRef.current?.focus(), 100);
        }
    }, [isTypingMode, currentIndex, isFlipped]);

    const currentCardId = queue[currentIndex];
    const currentCard = cards.find(c => c.id === currentCardId);
    const isFinished = isInitialized && currentIndex >= queue.length;

    // Parse cloze content for smart truncation display
    const clozeData = useMemo(() => {
        if (!currentCard) return null;

        // Check if this is a cloze card (front contains [[answer]])
        const isClozeCard = currentCard.front.includes(`[[${currentCard.back}]]`);

        if (isClozeCard) {
            const parsed = parseClozeContent(currentCard.front, currentCard.back);
            const questionParts = getQuestionParts(parsed);
            const answerParts = getAnswerParts(parsed);
            return { parsed, questionParts, answerParts, isClozeCard: true };
        }

        return { isClozeCard: false };
    }, [currentCard]);

    const handleRate = (grade: Grade) => {
        if (!currentCard) return;

        // Add current card to history before moving on
        setReviewHistory(prev => [currentCard.id, ...prev]);

        // Reset history viewing state
        setIsViewingHistory(false);
        setHistoryIndex(-1);

        processCardReview(currentCard.id, grade);
        setSessionStats(prev => ({ reviewed: prev.reviewed + 1 }));

        // Reset for next card
        setIsFlipped(false);
        setUserAnswer('');
        setValidationStatus('neutral');
        setCurrentIndex(prev => prev + 1);
    };

    const checkAnswer = () => {
        if (!currentCard) return;

        const normalizedUser = userAnswer.trim().toLowerCase();
        const normalizedCorrect = currentCard.back.trim().toLowerCase();

        // Case-insensitive comparison
        if (normalizedUser === normalizedCorrect) {
            setValidationStatus('correct');
        } else {
            setValidationStatus('incorrect');
        }

        setIsFlipped(true);
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            if (!isFlipped && userAnswer.trim()) {
                checkAnswer();
            }
        }
    };

    const handleFinish = () => {
        // Pass state to Dashboard to trigger Streak Popup
        navigate('/', { state: { sessionCompleted: true } });
    };

    const startEndlessMode = () => {
        // Haptic feedback
        if (navigator.vibrate) navigator.vibrate(30);

        // Get new batch of cards for endless mode
        const endlessCards = getEndlessCards;
        setQueue(endlessCards);
        setCurrentIndex(0);
        setCurrentStudyMode('endless');
        setShowEndlessTransition(false);
        setSessionStats({ reviewed: 0 });
    };

    // Swipe gesture handlers for history navigation
    const onTouchStart = (e: React.TouchEvent) => {
        setTouchEnd(null);
        setTouchStart(e.targetTouches[0].clientX);
    };

    const onTouchMove = (e: React.TouchEvent) => {
        setTouchEnd(e.targetTouches[0].clientX);
    };

    const onTouchEnd = () => {
        if (!touchStart || !touchEnd) return;

        const distance = touchStart - touchEnd;
        const isLeftSwipe = distance > minSwipeDistance;
        const isRightSwipe = distance < -minSwipeDistance;

        if (isRightSwipe && reviewHistory.length > 0) {
            // Swipe right - go to previous card in history
            if (isViewingHistory) {
                if (historyIndex < reviewHistory.length - 1) {
                    setHistoryIndex(prev => prev + 1);
                }
            } else {
                setIsViewingHistory(true);
                setHistoryIndex(0);
            }
            // Haptic feedback
            if (navigator.vibrate) navigator.vibrate(10);
        } else if (isLeftSwipe && isViewingHistory) {
            // Swipe left - go forward in history or back to current card
            if (historyIndex > 0) {
                setHistoryIndex(prev => prev - 1);
            } else {
                setIsViewingHistory(false);
                setHistoryIndex(-1);
            }
            if (navigator.vibrate) navigator.vibrate(10);
        }
    };

    // Get the card to display (current or from history)
    const displayedCard = useMemo(() => {
        if (isViewingHistory && historyIndex >= 0 && historyIndex < reviewHistory.length) {
            const historyCardId = reviewHistory[historyIndex];
            return cards.find(c => c.id === historyCardId) || currentCard;
        }
        return currentCard;
    }, [isViewingHistory, historyIndex, reviewHistory, cards, currentCard]);

    // Check if we should show endless transition (only for normal mode when finished)
    useEffect(() => {
        if (isFinished && currentStudyMode === 'normal' && queue.length > 0) {
            setShowEndlessTransition(true);
        }
    }, [isFinished, currentStudyMode, queue.length]);

    if (!isInitialized) return <div className="p-8 text-center text-gray-500">Loading study session...</div>;

    // No cards due at all (normal mode)
    if (queue.length === 0 && currentStudyMode === 'normal') {
        return (
            <div className="flex flex-col items-center justify-center h-full p-6 text-center animate-in fade-in duration-500">
                <div className="mb-6 text-green-500 bg-green-100 dark:bg-green-900/30 p-6 rounded-full shadow-inner">
                    <Check size={48} strokeWidth={3} />
                </div>
                <h2 className="text-2xl md:text-3xl font-bold mb-3 text-gray-800 dark:text-gray-100">All Caught Up!</h2>
                <p className="text-gray-500 dark:text-gray-400 mb-8 text-base md:text-lg max-w-md">
                    You have no cards due for review right now.
                </p>
                <div className="flex gap-4 flex-col md:flex-row">
                    <Link to="/" className="px-8 py-3 bg-brand-600 hover:bg-brand-700 text-white rounded-xl transition-all shadow-lg font-medium">
                        Back to Dashboard
                    </Link>
                    <button
                        onClick={startEndlessMode}
                        className="px-8 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-xl transition-all shadow-lg font-medium flex items-center gap-2 justify-center"
                    >
                        <Infinity size={20} />
                        Endless Mode
                    </button>
                </div>
            </div>
        );
    }

    // No selected cards (for selected mode)
    if (queue.length === 0 && currentStudyMode === 'selected') {
        return (
            <div className="flex flex-col items-center justify-center h-full p-6 text-center animate-in fade-in duration-500">
                <div className="mb-6 text-orange-500 bg-orange-100 dark:bg-orange-900/30 p-6 rounded-full shadow-inner">
                    <XCircle size={48} strokeWidth={2} />
                </div>
                <h2 className="text-2xl md:text-3xl font-bold mb-3 text-gray-800 dark:text-gray-100">No Cards Selected</h2>
                <p className="text-gray-500 dark:text-gray-400 mb-8 text-base md:text-lg max-w-md">
                    Go back to the library and select some cards to review.
                </p>
                <Link to="/library" className="px-8 py-3 bg-brand-600 hover:bg-brand-700 text-white rounded-xl transition-all shadow-lg font-medium">
                    Back to Library
                </Link>
            </div>
        );
    }

    // Endless Transition Modal (Daily Goal Cleared!)
    if (showEndlessTransition) {
        return (
            <div className="flex flex-col items-center justify-center h-full p-6 text-center animate-in zoom-in-95 fade-in duration-500">
                <div className="relative">
                    {/* Decorations */}
                    <div className="absolute -top-8 -left-8 text-yellow-400 animate-bounce"><Trophy size={32} /></div>
                    <div className="absolute -top-4 -right-6 text-orange-500 animate-pulse"><Flame size={28} /></div>
                    <div className="absolute -bottom-4 -right-8 text-purple-500 animate-bounce delay-100"><Sparkles size={24} /></div>

                    <div className="mb-8 text-yellow-500 bg-gradient-to-br from-yellow-100 to-orange-100 dark:from-yellow-900/30 dark:to-orange-900/30 p-8 rounded-3xl shadow-2xl">
                        <Trophy size={64} strokeWidth={2} />
                    </div>
                </div>

                <h2 className="text-2xl md:text-4xl font-bold mb-3 text-gray-800 dark:text-gray-100">
                    Daily Goal Cleared! 🏆
                </h2>
                <p className="text-gray-600 dark:text-gray-300 mb-2 text-lg md:text-xl max-w-md">
                    Semua kartu hari ini udah kelar.
                </p>
                <p className="text-gray-500 dark:text-gray-400 mb-8 text-base md:text-lg max-w-md">
                    Mau lanjut asah otak?
                </p>

                <div className="flex gap-4 flex-col w-full max-w-sm">
                    <button
                        onClick={startEndlessMode}
                        className="w-full px-8 py-4 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-2xl transition-all shadow-xl hover:shadow-purple-500/30 font-bold text-lg flex items-center justify-center gap-3 active:scale-95"
                    >
                        <Infinity size={24} />
                        Gas, Endless Mode! 🔥
                    </button>
                    <button
                        onClick={handleFinish}
                        className="w-full px-8 py-3 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-xl transition-all font-medium"
                    >
                        Cukup buat hari ini
                    </button>
                </div>

                <p className="text-sm text-gray-400 mt-6">
                    Kamu udah review <span className="font-bold text-brand-600">{sessionStats.reviewed}</span> kartu 🎉
                </p>
            </div>
        );
    }

    // Session complete for selected/endless mode
    if (isFinished) {
        return (
            <div className="flex flex-col items-center justify-center h-full p-6 text-center animate-in zoom-in-95 duration-300">
                <h2 className="text-2xl md:text-3xl font-bold mb-4">Session Complete!</h2>
                <p className="text-gray-500 mb-8 text-lg md:text-xl">You reviewed <span className="font-bold text-brand-600">{sessionStats.reviewed}</span> cards.</p>
                <div className="flex gap-4 flex-col md:flex-row w-full md:w-auto">
                    <button onClick={handleFinish} className="w-full md:w-auto px-6 py-3 bg-brand-600 hover:bg-brand-700 text-white rounded-xl shadow-lg transition font-medium">
                        Back to Dashboard
                    </button>
                    {currentStudyMode === 'endless' && (
                        <button onClick={startEndlessMode} className="w-full md:w-auto px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-xl shadow-lg transition font-medium flex items-center justify-center gap-2">
                            <Infinity size={20} />
                            Continue Endless
                        </button>
                    )}
                    {currentStudyMode !== 'endless' && (
                        <button onClick={() => window.location.reload()} className="w-full md:w-auto px-6 py-3 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-800 dark:text-gray-200 rounded-xl transition font-medium">
                            Study Again
                        </button>
                    )}
                </div>
            </div>
        );
    }

    if (!currentCard) return <div className="p-8 text-center">Card data missing</div>;

    // Mode badge label
    const modeBadge = currentStudyMode === 'endless'
        ? { label: '∞ Endless Mode', color: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400' }
        : currentStudyMode === 'selected'
            ? { label: 'Custom Session', color: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400' }
            : null;

    return (
        <div className="flex flex-col h-full w-full max-w-4xl mx-auto p-4 md:p-6 lg:p-8 overflow-y-auto">
            <header className="flex justify-between items-center mb-4 md:mb-6 shrink-0">
                <Link to={currentStudyMode === 'selected' ? '/library' : '/'} className="p-2 -ml-2 text-gray-500 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition">
                    <ChevronLeft size={24} />
                </Link>

                <div className="flex items-center gap-2">
                    {/* Mode Badge */}
                    {modeBadge && (
                        <span className={`px-3 py-1 rounded-full text-xs font-bold ${modeBadge.color}`}>
                            {modeBadge.label}
                        </span>
                    )}

                    <div className="px-4 py-1 bg-gray-100 dark:bg-gray-800 rounded-full text-xs md:text-sm font-medium text-gray-500">
                        Card {currentIndex + 1} / {queue.length}
                    </div>
                </div>

                {/* Mode Toggle */}
                <button
                    onClick={() => {
                        setIsTypingMode(!isTypingMode);
                        // Reset input state when switching modes
                        setUserAnswer('');
                        setValidationStatus('neutral');
                        setIsFlipped(false);
                    }}
                    className={`p-2 rounded-lg transition-colors ${isTypingMode ? 'bg-brand-100 text-brand-600 dark:bg-brand-900/30 dark:text-brand-400' : 'text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'}`}
                    title={isTypingMode ? "Switch to Flip Mode" : "Switch to Typing Mode"}
                >
                    {isTypingMode ? <Keyboard size={24} /> : <Eye size={24} />}
                </button>
            </header>

            <div className="flex-1 flex flex-col justify-center min-h-0 w-full">
                {/* History Navigation Indicator */}
                {isViewingHistory && (
                    <div className="flex items-center justify-center gap-2 mb-4 text-sm text-brand-600 dark:text-brand-400">
                        <History size={16} />
                        <span className="font-medium">Viewing previous card ({historyIndex + 1} of {reviewHistory.length})</span>
                        <button
                            onClick={() => { setIsViewingHistory(false); setHistoryIndex(-1); }}
                            className="ml-2 px-2 py-1 bg-brand-100 dark:bg-brand-900/30 rounded-md text-xs font-semibold hover:bg-brand-200 dark:hover:bg-brand-900/50 transition"
                        >
                            Back to current
                        </button>
                    </div>
                )}

                {/* Swipe hint on first card */}
                {reviewHistory.length > 0 && !isViewingHistory && currentIndex < queue.length && (
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-300 dark:text-gray-600 swipe-back-hint">
                        <ChevronRight size={24} />
                    </div>
                )}

                <div
                    key={isViewingHistory ? `history-${historyIndex}` : currentCardId}
                    className={`card-enter gpu-accelerated w-full bg-white dark:bg-gray-800 rounded-2xl md:rounded-3xl shadow-xl border border-gray-100 dark:border-gray-700 flex flex-col p-6 md:p-12 items-center text-center transition-colors duration-500 mb-6 flex-grow justify-center relative ${isViewingHistory ? 'ring-2 ring-brand-400' : ''}`}
                    onTouchStart={onTouchStart}
                    onTouchMove={onTouchMove}
                    onTouchEnd={onTouchEnd}
                >
                    {/* History overlay indicator */}
                    {isViewingHistory && <div className="history-card-overlay rounded-2xl md:rounded-3xl" />}

                    <div className="w-full max-w-2xl mx-auto">
                        <h3 className="text-[10px] md:text-xs uppercase tracking-[0.2em] text-gray-400 font-bold mb-4 md:mb-6">Question</h3>

                        {/* Smart Cloze Question Display */}
                        <div className={`font-medium leading-relaxed mb-8 text-gray-800 dark:text-gray-100 break-words ${currentCard.front.length > 100 ? 'text-lg md:text-xl' : 'text-xl md:text-3xl'}`}>
                            {clozeData?.isClozeCard ? (
                                <span className="inline">
                                    {clozeData.questionParts.map((part, idx) => {
                                        if (part.type === 'ellipsis') {
                                            return <span key={idx} className="text-gray-400">... </span>;
                                        }
                                        if (part.type === 'text') {
                                            return <LatexRenderer key={idx} content={part.content + ' '} />;
                                        }
                                        if (part.type === 'placeholder') {
                                            return (
                                                <span
                                                    key={idx}
                                                    className="inline-block min-w-[80px] mx-1 px-4 py-1 bg-gradient-to-r from-brand-100 to-brand-200 dark:from-brand-900/40 dark:to-brand-800/40 border-2 border-brand-300 dark:border-brand-700 rounded-lg text-brand-600 dark:text-brand-400 font-bold"
                                                >
                                                    &nbsp;?&nbsp;
                                                </span>
                                            );
                                        }
                                        return null;
                                    })}
                                </span>
                            ) : (
                                <LatexRenderer content={currentCard.front} />
                            )}
                        </div>

                        {/* Typing Input Area */}
                        {isTypingMode && !isFlipped && (
                            <div className="w-full max-w-md mx-auto animate-in fade-in duration-300">
                                <div className="relative">
                                    <input
                                        ref={inputRef}
                                        type="text"
                                        value={userAnswer}
                                        onChange={(e) => setUserAnswer(e.target.value)}
                                        onKeyDown={handleKeyDown}
                                        placeholder="Type answer here..."
                                        className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-900 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none transition-all text-center text-base md:text-lg"
                                    />
                                    <button
                                        onClick={checkAnswer}
                                        disabled={!userAnswer.trim()}
                                        className="absolute right-2 top-2 p-1.5 bg-brand-500 text-white rounded-lg disabled:opacity-50 hover:bg-brand-600 transition"
                                    >
                                        <Send size={18} />
                                    </button>
                                </div>
                            </div>
                        )}

                        {isFlipped && (
                            <div className="animate-in fade-in slide-in-from-bottom-4 duration-300 border-t-2 border-dashed border-gray-100 dark:border-gray-700 pt-8 mt-4 w-full">

                                {/* Validation Feedback */}
                                {isTypingMode && (
                                    <div className={`mb-6 p-3 rounded-lg flex flex-col md:flex-row items-center justify-center gap-2 ${validationStatus === 'correct'
                                        ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300'
                                        : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300'
                                        }`}>
                                        <div className="flex items-center gap-2">
                                            {validationStatus === 'correct' ? <CheckCircle2 size={20} /> : <XCircle size={20} />}
                                            <span className="font-bold">
                                                {validationStatus === 'correct' ? 'Correct!' : 'Incorrect'}
                                            </span>
                                        </div>
                                        {validationStatus === 'incorrect' && (
                                            <span className="text-sm opacity-80 block md:inline md:border-l border-current md:pl-2 md:ml-2 text-center md:text-left">
                                                You typed: {userAnswer}
                                            </span>
                                        )}
                                    </div>
                                )}

                                <h3 className="text-[10px] md:text-xs uppercase tracking-[0.2em] text-gray-400 font-bold mb-4 md:mb-6">Answer</h3>

                                {/* Strict Single-Sentence Focus: Same sentence, answer revealed or red placeholder */}
                                {clozeData?.isClozeCard ? (
                                    <div className={`text-gray-800 dark:text-gray-100 leading-relaxed break-words text-lg md:text-xl font-medium`}>
                                        {validationStatus === 'correct' || !isTypingMode ? (
                                            // CORRECT or Flip Mode: Show sentence with answer highlighted
                                            <>
                                                {clozeData.answerParts.map((part, idx) => {
                                                    if (part.type === 'ellipsis') {
                                                        return <span key={idx} className="text-gray-400">... </span>;
                                                    }
                                                    if (part.type === 'answer') {
                                                        return (
                                                            <span
                                                                key={idx}
                                                                className="inline-block px-3 py-1 mx-1 bg-gradient-to-r from-green-100 to-emerald-100 dark:from-green-900/40 dark:to-emerald-900/40 border-2 border-green-400 dark:border-green-600 rounded-lg text-green-700 dark:text-green-300 font-bold"
                                                            >
                                                                <LatexRenderer content={part.content || ''} />
                                                            </span>
                                                        );
                                                    }
                                                    return <LatexRenderer key={idx} content={part.content || ''} />;
                                                })}
                                            </>
                                        ) : (
                                            // INCORRECT: Show same sentence with RED placeholder (no answer leak)
                                            <>
                                                {clozeData.questionParts.map((part, idx) => {
                                                    if (part.type === 'ellipsis') {
                                                        return <span key={idx} className="text-gray-400">... </span>;
                                                    }
                                                    if (part.type === 'text') {
                                                        return <LatexRenderer key={idx} content={part.content || ''} />;
                                                    }
                                                    if (part.type === 'placeholder') {
                                                        return (
                                                            <span
                                                                key={idx}
                                                                className="inline-block min-w-[80px] mx-1 px-4 py-1 bg-gradient-to-r from-red-100 to-red-200 dark:from-red-900/40 dark:to-red-800/40 border-2 border-red-400 dark:border-red-600 rounded-lg text-red-600 dark:text-red-400 font-bold"
                                                            >
                                                                ✗
                                                            </span>
                                                        );
                                                    }
                                                    return null;
                                                })}
                                            </>
                                        )}
                                    </div>
                                ) : (
                                    <div className={`text-gray-600 dark:text-gray-300 leading-relaxed font-light break-words ${currentCard.back.length > 100 ? 'text-base md:text-lg' : 'text-lg md:text-2xl'}`}>
                                        <LatexRenderer content={currentCard.back} />
                                    </div>
                                )}

                                <div className="mt-8 flex gap-2 justify-center text-[10px] md:text-xs text-gray-300 dark:text-gray-600 flex-wrap">
                                    {currentCard.category && <span className="px-2 py-1 bg-gray-50 dark:bg-gray-900 rounded">{currentCard.category}</span>}
                                    {currentCard.tags?.map(t => <span key={t} className="px-2 py-1 bg-gray-50 dark:bg-gray-900 rounded">#{t}</span>)}
                                </div>
                            </div>
                        )}
                    </div>

                </div>
            </div>

            {/* Controls Area */}
            <div className="shrink-0 min-h-[80px] md:min-h-[100px] flex items-end pb-safe md:pb-2">
                {!isFlipped ? (
                    !isTypingMode && (
                        <button
                            onClick={() => setIsFlipped(true)}
                            className="w-full h-14 md:h-16 bg-brand-600 hover:bg-brand-700 text-white font-bold rounded-xl md:rounded-2xl shadow-lg hover:shadow-brand-500/25 transition-all transform hover:-translate-y-1 active:translate-y-0 text-base md:text-lg tracking-wide"
                        >
                            Show Answer
                        </button>
                    )
                ) : (
                    // Responsive Grid for Rating Buttons - 2x2 on Mobile, 4x1 on Tablet/Desktop
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 w-full h-auto md:h-20">
                        <RateButton grade={Grade.AGAIN} label="Again" color="bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300" hover="hover:bg-red-200 dark:hover:bg-red-900/60" onClick={() => handleRate(Grade.AGAIN)} />
                        <RateButton grade={Grade.HARD} label="Hard" color="bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300" hover="hover:bg-orange-200 dark:hover:bg-orange-900/60" onClick={() => handleRate(Grade.HARD)} />
                        <RateButton grade={Grade.GOOD} label="Good" color="bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300" hover="hover:bg-blue-200 dark:hover:bg-blue-900/60" onClick={() => handleRate(Grade.GOOD)} />
                        <RateButton grade={Grade.EASY} label="Easy" color="bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300" hover="hover:bg-green-200 dark:hover:bg-green-900/60" onClick={() => handleRate(Grade.EASY)} />
                    </div>
                )}
            </div>
        </div>
    );
};

interface RateButtonProps {
    grade: Grade;
    label: string;
    color: string;
    hover: string;
    onClick: () => void;
    disabled?: boolean;
}

const RateButton = ({ label, color, hover, onClick, disabled = false }: RateButtonProps) => (
    <button
        onClick={onClick}
        disabled={disabled}
        className={`flex flex-col items-center justify-center rounded-xl md:rounded-2xl transition-all transform hover:-translate-y-1 active:translate-y-0 shadow-sm py-3 md:py-0 ${color} ${hover} disabled:opacity-50`}
    >
        <span className="font-bold text-sm md:text-base">{label}</span>
    </button>
);

export default StudyModeComponent;