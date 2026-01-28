import React, { useState, useMemo } from 'react';
import { useApp } from '../AppContext';
import { Search as SearchIcon, Filter, Calendar, Tag, FileText, Layers, X } from 'lucide-react';
import { Link } from 'react-router-dom';

const Search: React.FC = () => {
  const { notes, cards, availableCategories, availableTags, deleteCategory, deleteTag } = useApp();

  // Filter State
  const [query, setQuery] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);

  // Filtering Logic
  const filteredData = useMemo(() => {
    const start = startDate ? new Date(startDate).getTime() : 0;
    const end = endDate ? new Date(endDate).getTime() + 86400000 : Infinity; // End of day

    const matchesQuery = (text: string) => text.toLowerCase().includes(query.toLowerCase());
    const matchesDates = (date: number) => date >= start && date <= end;
    const matchesCats = (itemCat?: string) => selectedCategories.length === 0 || (itemCat && selectedCategories.includes(itemCat));
    const matchesTags = (itemTags?: string[]) => selectedTags.length === 0 || selectedTags.some(t => itemTags?.includes(t));

    const filteredNotes = notes.filter(n =>
      (matchesQuery(n.title) || matchesQuery(n.content)) &&
      matchesDates(n.updatedAt) && // Using updatedAt for notes usually relevant
      matchesCats(n.category) &&
      matchesTags(n.tags)
    );

    const filteredCards = cards.filter(c =>
      (matchesQuery(c.front) || matchesQuery(c.back)) &&
      matchesDates(c.createdAt) &&
      matchesCats(c.category) &&
      matchesTags(c.tags)
    );

    return { filteredNotes, filteredCards };
  }, [notes, cards, query, startDate, endDate, selectedCategories, selectedTags]);

  const toggleCategory = (cat: string) => {
    setSelectedCategories(prev => prev.includes(cat) ? prev.filter(c => c !== cat) : [...prev, cat]);
  };

  const toggleTag = (tag: string) => {
    setSelectedTags(prev => prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]);
  };

  return (
    <div className="flex h-full flex-col md:flex-row">
      {/* Sidebar Filters */}
      <div className="w-full md:w-80 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 p-6 overflow-y-auto">
        <h2 className="text-lg font-bold mb-6 flex items-center gap-2">
          <Filter size={20} /> Filters
        </h2>

        {/* Search Input */}
        <div className="mb-6 relative">
          <input
            type="text"
            placeholder="Search keywords..."
            value={query}
            onChange={e => setQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none"
          />
          <SearchIcon size={18} className="absolute left-3 top-3 text-gray-400" />
        </div>

        {/* Date Range */}
        <div className="mb-6">
          <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">Date Range</h3>
          <div className="space-y-2">
            <div>
              <label className="text-xs text-gray-400 block mb-1">From</label>
              <input
                type="date"
                value={startDate}
                onChange={e => setStartDate(e.target.value)}
                className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-md text-sm"
              />
            </div>
            <div>
              <label className="text-xs text-gray-400 block mb-1">To</label>
              <input
                type="date"
                value={endDate}
                onChange={e => setEndDate(e.target.value)}
                className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-md text-sm"
              />
            </div>
          </div>
        </div>

        {/* Categories */}
        <div className="mb-6">
          <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">Categories</h3>
          <div className="space-y-2 max-h-40 overflow-y-auto">
            {availableCategories.map(cat => (
              <div key={cat} className="flex items-center justify-between group">
                <label className="flex items-center gap-2 cursor-pointer select-none text-sm text-gray-700 dark:text-gray-300">
                  <input
                    type="checkbox"
                    checked={selectedCategories.includes(cat)}
                    onChange={() => toggleCategory(cat)}
                    className="rounded text-brand-500 focus:ring-brand-500"
                  />
                  {cat}
                </label>
                <button
                  onClick={() => deleteCategory(cat)}
                  className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-red-500"
                  title="Delete Category"
                >
                  <X size={14} />
                </button>
              </div>
            ))}
            {availableCategories.length === 0 && <p className="text-xs text-gray-400">No categories created yet.</p>}
          </div>
        </div>

        {/* Tags */}
        <div className="mb-6">
          <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">Tags</h3>
          <div className="flex flex-wrap gap-2">
            {availableTags.map(tag => (
              <div key={tag} className="flex items-center bg-gray-100 dark:bg-gray-700 rounded-full pl-3 pr-2 py-1 text-xs">
                <span
                  onClick={() => toggleTag(tag)}
                  className={`cursor-pointer mr-1 ${selectedTags.includes(tag) ? 'text-brand-600 dark:text-brand-400 font-bold' : 'text-gray-600 dark:text-gray-300'}`}
                >
                  #{tag}
                </span>
                <button
                  onClick={() => deleteTag(tag)}
                  className="hover:text-red-500 text-gray-400"
                >
                  <X size={12} />
                </button>
              </div>
            ))}
            {availableTags.length === 0 && <p className="text-xs text-gray-400">No tags created yet.</p>}
          </div>
        </div>
      </div>

      {/* Results Area */}
      <div className="flex-1 p-6 md:p-8 overflow-y-auto bg-gray-50 dark:bg-gray-900">
        <h1 className="text-2xl font-bold mb-6">Search Results</h1>

        {/* Notes Results */}
        <section className="mb-8">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2 text-gray-700 dark:text-gray-200">
            <FileText size={20} /> Notes ({filteredData.filteredNotes.length})
          </h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredData.filteredNotes.map(note => (
              <Link to={`/notes/${note.id}`} key={note.id} className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700 hover:border-brand-500 dark:hover:border-brand-500 transition-colors shadow-sm">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-bold text-gray-900 dark:text-gray-100 truncate pr-2">{note.title}</h3>
                  {note.category && <span className="text-[10px] uppercase bg-gray-100 dark:bg-gray-700 text-gray-500 px-2 py-0.5 rounded">{note.category}</span>}
                </div>
                <p className="text-sm text-gray-500 dark:text-gray-400 line-clamp-3 mb-3">{note.content || 'Empty note...'}</p>
                <div className="flex flex-wrap gap-1 mt-auto">
                  {note.tags?.map(t => (
                    <span key={t} className="text-xs text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-900/20 px-1.5 py-0.5 rounded">#{t}</span>
                  ))}
                </div>
              </Link>
            ))}
            {filteredData.filteredNotes.length === 0 && <p className="text-gray-400 text-sm">No notes found.</p>}
          </div>
        </section>

        {/* Flashcards Results */}
        <section>
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2 text-gray-700 dark:text-gray-200">
            <Layers size={20} /> Flashcards ({filteredData.filteredCards.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredData.filteredCards.map(card => (
              <div key={card.id} className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm flex flex-col">
                <div className="mb-2">
                  <span className="text-xs font-bold text-gray-400 uppercase">Q</span>
                  <p className="text-sm font-medium line-clamp-2">{card.front}</p>
                </div>
                <div className="mb-3">
                  <span className="text-xs font-bold text-gray-400 uppercase">A</span>
                  <p className="text-sm text-gray-600 dark:text-gray-300 line-clamp-2">{card.back}</p>
                </div>
                <div className="mt-auto pt-2 border-t border-gray-100 dark:border-gray-700 flex justify-between items-center text-xs">
                  <span className="text-gray-400">{new Date(card.createdAt).toLocaleDateString()}</span>
                  <div className="flex gap-1">
                    {card.category && <span className="bg-gray-100 dark:bg-gray-700 px-1.5 py-0.5 rounded text-gray-500">{card.category}</span>}
                  </div>
                </div>
              </div>
            ))}
            {filteredData.filteredCards.length === 0 && <p className="text-gray-400 text-sm">No flashcards found.</p>}
          </div>
        </section>
      </div>
    </div>
  );
};

export default Search;