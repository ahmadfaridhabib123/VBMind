import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useApp } from '../AppContext';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import SwipeableCardItem from '../components/SwipeableCardItem';
import LatexRenderer from '../components/LatexRenderer';
import { useToast } from '../components/Toast';
import {
    Search,
    Layers,
    Play,
    Check,
    X,
    Tag,
    Clock,
    Zap,
    Sparkles,
    ChevronDown,
    Hash,
    Newspaper,
    Clock3,
    History,
    AlertCircle,
    Trophy,
} from 'lucide-react';

type FilterType = 'all' | 'today' | 'hard' | 'newest';

const CardLibrary: React.FC = () => {
    const { cards, availableTags, updateCardTags, softDeleteCard } = useApp();
    const navigate = useNavigate();
    const { showToast, hideToast } = useToast();

    // State
    const [searchQuery, setSearchQuery] = useState('');
    const [activeFilter, setActiveFilter] = useState<FilterType>('all');
    const [selectedCards, setSelectedCards] = useState<string[]>([]);
    const [isSelectionMode, setIsSelectionMode] = useState(false);
    const [editingTagsCardId, setEditingTagsCardId] = useState<string | null>(null);
    const [tagInput, setTagInput] = useState('');
    const [showTagSuggestions, setShowTagSuggestions] = useState(false);

    const searchInputRef = useRef<HTMLInputElement>(null);

    // Parse search query for #tags
    const { textQuery, searchTags } = useMemo(() => {
        const tagMatches = searchQuery.match(/#(\w+)/g) || [];
        const tags = tagMatches.map(t => t.slice(1).toLowerCase());
        const text = searchQuery.replace(/#\w+/g, '').trim().toLowerCase();
        return { textQuery: text, searchTags: tags };
    }, [searchQuery]);

    // Tag suggestions for autocomplete
    const tagSuggestions = useMemo(() => {
        if (!searchQuery.includes('#')) return [];
        const lastHashIndex = searchQuery.lastIndexOf('#');
        const partialTag = searchQuery.slice(lastHashIndex + 1).toLowerCase();
        if (!partialTag) return availableTags.slice(0, 5);
        return availableTags.filter(t =>
            t.toLowerCase().startsWith(partialTag) && !searchTags.includes(t.toLowerCase())
        ).slice(0, 5);
    }, [searchQuery, availableTags, searchTags]);

    // Filtered cards based on search and filter
    const filteredCards = useMemo(() => {
        const now = Date.now();

        return cards
            .filter(card => {
                // Text search
                if (textQuery && !card.front.toLowerCase().includes(textQuery) &&
                    !card.back.toLowerCase().includes(textQuery)) {
                    return false;
                }

                // Tag search
                if (searchTags.length > 0) {
                    const cardTags = card.tags?.map(t => t.toLowerCase()) || [];
                    if (!searchTags.every(st => cardTags.includes(st))) {
                        return false;
                    }
                }

                return true;
            })
            .filter(card => {
                switch (activeFilter) {
                    case 'today':
                        return card.nextReviewDate <= now;
                    case 'hard':
                        return card.efactor < 2.0;
                    case 'newest':
                        return true; // Will sort by date
                    default:
                        return true;
                }
            })
            .sort((a, b) => {
                if (activeFilter === 'newest') {
                    return b.createdAt - a.createdAt;
                }
                if (activeFilter === 'today') {
                    return a.nextReviewDate - b.nextReviewDate;
                }
                if (activeFilter === 'hard') {
                    return a.efactor - b.efactor;
                }
                return b.updatedAt - a.updatedAt;
            });
    }, [cards, textQuery, searchTags, activeFilter]);

    // Stats
    const dueCount = cards.filter(c => c.nextReviewDate <= Date.now()).length;
    const hardCount = cards.filter(c => c.efactor < 2.0).length;

    // Handlers
    const toggleCardSelection = (cardId: string) => {
        // Haptic feedback
        if (navigator.vibrate) navigator.vibrate(10);

        setSelectedCards(prev =>
            prev.includes(cardId)
                ? prev.filter(id => id !== cardId)
                : [...prev, cardId]
        );
    };

    const selectAllVisible = () => {
        if (navigator.vibrate) navigator.vibrate(20);
        setSelectedCards(filteredCards.map(c => c.id));
    };

    const clearSelection = () => {
        setSelectedCards([]);
        setIsSelectionMode(false);
    };

    const startSingleReview = (cardId: string) => {
        if (navigator.vibrate) navigator.vibrate(15);
        navigate(`/study?mode=selected&cards=${cardId}`);
    };

    const startBulkReview = () => {
        if (selectedCards.length === 0) return;
        if (navigator.vibrate) navigator.vibrate(25);
        navigate(`/study?mode=selected&cards=${selectedCards.join(',')}`);
    };

    const handleTagInput = (cardId: string, e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && tagInput.trim()) {
            const card = cards.find(c => c.id === cardId);
            const newTags = [...(card?.tags || []), tagInput.trim()];
            updateCardTags(cardId, newTags);
            setTagInput('');
        }
    };

    const removeTagFromCard = (cardId: string, tagToRemove: string) => {
        const card = cards.find(c => c.id === cardId);
        const newTags = card?.tags?.filter(t => t !== tagToRemove) || [];
        updateCardTags(cardId, newTags);
    };

    const insertTagSuggestion = (tag: string) => {
        const lastHashIndex = searchQuery.lastIndexOf('#');
        const newQuery = searchQuery.slice(0, lastHashIndex) + '#' + tag + ' ';
        setSearchQuery(newQuery);
        setShowTagSuggestions(false);
        searchInputRef.current?.focus();
    };

    const filterPills: { key: FilterType; label: string; count?: number; icon: React.ReactNode }[] = [
        { key: 'all', label: 'All', count: cards.length, icon: <Layers size={14} /> },
        { key: 'today', label: 'Finish It', count: dueCount, icon: <Trophy size={14} /> },
        { key: 'hard', label: 'Hard', count: hardCount, icon: <Zap size={14} /> },
        { key: 'newest', label: 'Newest', icon: <History size={14} /> },
    ];

    return (
        <div className="flex flex-col h-full w-full bg-gray-50 dark:bg-gray-900 relative">
            {/* Header */}
            <div className="p-4 md:p-6 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 shrink-0">
                <div className="max-w-6xl mx-auto">
                    <div className="flex items-center justify-between mb-4">
                        <h1 className="text-xl md:text-2xl font-bold text-gray-800 dark:text-gray-100 flex items-center gap-2">
                            <Layers className="text-brand-500" />
                            Flashcard Library
                        </h1>

                        {!isSelectionMode ? (
                            <button
                                onClick={() => setIsSelectionMode(true)}
                                className="px-4 py-2 text-sm font-medium text-brand-600 hover:bg-brand-50 dark:hover:bg-brand-900/20 rounded-lg transition"
                            >
                                Select
                            </button>
                        ) : (
                            <button
                                onClick={selectAllVisible}
                                className="px-4 py-2 text-sm font-medium text-brand-600 hover:bg-brand-50 dark:hover:bg-brand-900/20 rounded-lg transition"
                            >
                                Select All ({filteredCards.length})
                            </button>
                        )}
                    </div>

                    {/* Search Bar with Tag Autocomplete */}
                    <div className="relative mb-4">
                        <Search size={18} className="absolute left-3 top-3 text-gray-400" />
                        <input
                            ref={searchInputRef}
                            type="text"
                            placeholder="Search cards or use #tag to filter..."
                            value={searchQuery}
                            onChange={(e) => {
                                setSearchQuery(e.target.value);
                                setShowTagSuggestions(e.target.value.includes('#'));
                            }}
                            onFocus={() => searchQuery.includes('#') && setShowTagSuggestions(true)}
                            onBlur={() => setTimeout(() => setShowTagSuggestions(false), 200)}
                            className="w-full pl-10 pr-4 py-3 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none transition"
                        />

                        {/* Tag Autocomplete Dropdown */}
                        {showTagSuggestions && tagSuggestions.length > 0 && (
                            <div className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg z-20 overflow-hidden">
                                {tagSuggestions.map(tag => (
                                    <button
                                        key={tag}
                                        onClick={() => insertTagSuggestion(tag)}
                                        className="w-full px-4 py-2 text-left hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-2 text-sm"
                                    >
                                        <Hash size={14} className="text-brand-500" />
                                        {tag}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Filter Pills */}
                    <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                        {filterPills.map(pill => (
                            <button
                                key={pill.key}
                                onClick={() => setActiveFilter(pill.key)}
                                className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all ${activeFilter === pill.key
                                    ? 'bg-brand-500 text-white shadow-md'
                                    : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:border-brand-300'
                                    }`}
                            >
                                {pill.icon}
                                {pill.label}
                                {pill.count !== undefined && (
                                    <span className={`ml-1 px-1.5 py-0.5 rounded-full text-xs ${activeFilter === pill.key
                                        ? 'bg-white/20'
                                        : 'bg-gray-100 dark:bg-gray-700'
                                        }`}>
                                        {pill.count}
                                    </span>
                                )}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* Card Grid */}
            <div className="flex-1 overflow-y-auto p-4 md:p-6 pb-32">
                <div className="max-w-6xl mx-auto">
                    {filteredCards.length === 0 ? (
                        <div className="text-center py-16">
                            <Layers size={48} className="mx-auto text-gray-300 dark:text-gray-600 mb-4" />
                            <p className="text-gray-500 dark:text-gray-400 font-medium">No cards found</p>
                            <p className="text-sm text-gray-400 mt-1">Try adjusting your search or filters</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {filteredCards.map((card, index) => (
                                <SwipeableCardItem
                                    key={card.id}
                                    onDelete={() => softDeleteCard(card.id, showToast, hideToast)}
                                    disabled={isSelectionMode}
                                >
                                    <div
                                        className={`stagger-item group bg-white dark:bg-gray-800 rounded-xl border-2 transition-all shadow-sm hover:shadow-md ${selectedCards.includes(card.id)
                                            ? 'border-brand-500 ring-2 ring-brand-200 dark:ring-brand-800'
                                            : 'border-gray-100 dark:border-gray-700 hover:border-gray-200 dark:hover:border-gray-600'
                                            }`}
                                        style={{ animationDelay: `${Math.min(index * 50, 500)}ms` }}
                                    >
                                        {/* Card Header with Selection */}
                                        <div className="flex items-start gap-3 p-4 pb-2">
                                            {isSelectionMode && (
                                                <button
                                                    onClick={() => toggleCardSelection(card.id)}
                                                    className={`mt-1 w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 transition ${selectedCards.includes(card.id)
                                                        ? 'bg-brand-500 border-brand-500 text-white'
                                                        : 'border-gray-300 dark:border-gray-600 hover:border-brand-400'
                                                        }`}
                                                >
                                                    {selectedCards.includes(card.id) && <Check size={12} strokeWidth={3} />}
                                                </button>
                                            )}

                                            <div className="flex-1 min-w-0">
                                                <div className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-1">Question</div>
                                                <p className="text-sm font-medium text-gray-800 dark:text-gray-100 line-clamp-2">
                                                    <LatexRenderer content={card.front} />
                                                </p>
                                            </div>

                                            {/* Play Button */}
                                            <button
                                                onClick={() => startSingleReview(card.id)}
                                                className="p-2 text-brand-500 hover:bg-brand-50 dark:hover:bg-brand-900/20 rounded-lg opacity-0 group-hover:opacity-100 transition shrink-0"
                                                title="Review this card"
                                            >
                                                <Play size={18} fill="currentColor" />
                                            </button>
                                        </div>

                                        {/* Answer Preview */}
                                        <div className="px-4 pb-3">
                                            <div className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-1">Answer</div>
                                            <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2">
                                                <LatexRenderer content={card.back} />
                                            </p>
                                        </div>

                                        {/* Image Preview */}
                                        {(card.frontImage || card.backImage) && (
                                            <div className="px-4 pb-3 flex gap-2">
                                                {card.frontImage && (
                                                    <img
                                                        src={card.frontImage}
                                                        alt="Front"
                                                        className="w-16 h-16 object-cover rounded-lg border border-gray-200 dark:border-gray-600"
                                                    />
                                                )}
                                                {card.backImage && (
                                                    <img
                                                        src={card.backImage}
                                                        alt="Back"
                                                        className="w-16 h-16 object-cover rounded-lg border border-gray-200 dark:border-gray-600"
                                                    />
                                                )}
                                            </div>
                                        )}

                                        {/* Tags Section */}
                                        <div className="px-4 pb-3 border-t border-gray-50 dark:border-gray-700/50 pt-3">
                                            <div className="flex flex-wrap gap-1.5 items-center">
                                                {card.tags?.map(tag => (
                                                    <span
                                                        key={tag}
                                                        onClick={() => setSearchQuery(prev => prev + ` #${tag}`)}
                                                        className="inline-flex items-center gap-1 px-2 py-0.5 bg-brand-50 dark:bg-brand-900/30 text-brand-600 dark:text-brand-400 text-xs rounded-full cursor-pointer hover:bg-brand-100 dark:hover:bg-brand-900/50 transition"
                                                    >
                                                        #{tag}
                                                        {editingTagsCardId === card.id && (
                                                            <button
                                                                onClick={(e) => { e.stopPropagation(); removeTagFromCard(card.id, tag); }}
                                                                className="hover:text-red-500"
                                                            >
                                                                <X size={10} />
                                                            </button>
                                                        )}
                                                    </span>
                                                ))}

                                                {editingTagsCardId === card.id ? (
                                                    <input
                                                        type="text"
                                                        value={tagInput}
                                                        onChange={(e) => setTagInput(e.target.value)}
                                                        onKeyDown={(e) => handleTagInput(card.id, e)}
                                                        onBlur={() => { setEditingTagsCardId(null); setTagInput(''); }}
                                                        placeholder="Add tag..."
                                                        autoFocus
                                                        className="px-2 py-0.5 text-xs bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-600 rounded-full w-20 outline-none focus:ring-1 focus:ring-brand-500"
                                                    />
                                                ) : (
                                                    <button
                                                        onClick={() => setEditingTagsCardId(card.id)}
                                                        className="text-gray-400 hover:text-brand-500 transition"
                                                    >
                                                        <Tag size={14} />
                                                    </button>
                                                )}
                                            </div>
                                        </div>

                                        {/* Card Footer - Status */}
                                        <div className="px-4 py-2 bg-gray-50 dark:bg-gray-900/50 rounded-b-xl flex items-center justify-between text-xs">
                                            <span className={`font-semibold px-2 py-0.5 rounded-full ${card.status === 'graduated' ? 'bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400' :
                                                card.status === 'learning' ? 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400' :
                                                    card.status === 'review' ? 'bg-yellow-100 text-yellow-600 dark:bg-yellow-900/30 dark:text-yellow-400' :
                                                        'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400'
                                                }`}>
                                                {card.status}
                                            </span>
                                            <div className="flex gap-2 text-gray-400">
                                                <span>EF: {card.efactor.toFixed(1)}</span>
                                                <span>•</span>
                                                <span>Int: {card.interval}d</span>
                                            </div>
                                        </div>
                                    </div>
                                </SwipeableCardItem>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Floating Selection Toolbar - Glassmorphism */}
            {selectedCards.length > 0 && (
                <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 animate-in slide-in-from-bottom-4 fade-in duration-300">
                    <div className="flex items-center gap-3 px-6 py-4 rounded-2xl shadow-2xl border border-white/20 dark:border-gray-700/50"
                        style={{
                            background: 'rgba(255, 255, 255, 0.85)',
                            backdropFilter: 'blur(16px)',
                            WebkitBackdropFilter: 'blur(16px)',
                        }}>
                        <div className="dark:hidden">
                            <span className="text-sm font-bold text-gray-800">{selectedCards.length}</span>
                            <span className="text-sm text-gray-500 ml-1">cards selected</span>
                        </div>
                        <div className="hidden dark:block">
                            <span className="text-sm font-bold text-gray-100">{selectedCards.length}</span>
                            <span className="text-sm text-gray-400 ml-1">cards selected</span>
                        </div>

                        <div className="w-px h-6 bg-gray-200 dark:bg-gray-600" />

                        <button
                            onClick={startBulkReview}
                            className="flex items-center gap-2 px-5 py-2.5 bg-brand-500 hover:bg-brand-600 text-white font-semibold rounded-xl transition-all shadow-lg hover:shadow-brand-500/30 active:scale-95"
                        >
                            <Play size={16} fill="white" />
                            Study Selected
                        </button>

                        <button
                            onClick={clearSelection}
                            className="p-2.5 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition"
                        >
                            <X size={20} />
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default CardLibrary;
