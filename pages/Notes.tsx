import React, { useEffect, useState, useRef, useCallback, useMemo } from 'react';
import { Routes, Route, useNavigate, useParams } from 'react-router-dom';
import { useApp } from '../AppContext';
import { Plus, Trash2, Save, Sparkles, RefreshCw, X, FilePlus, CheckCircle, Layers, Bold, Italic, Brackets, Equal, Clock, Edit3, FileText, ChevronLeft } from 'lucide-react';
import { generateCardsFromText } from '../services/geminiService';
import LatexRenderer from '../components/LatexRenderer';
import SwipeableCardItem from '../components/SwipeableCardItem';
import { useToast } from '../components/Toast';

const Notes: React.FC = () => {
  const { notes, addNote, deleteNote } = useApp();
  const navigate = useNavigate();
  const { showToast, hideToast } = useToast();

  const handleCreate = () => {
    const id = addNote();
    navigate(`/notes/${id}`);
  };

  // Get recent notes sorted by updatedAt (max 10)
  const recentNotes = useMemo(() => {
    return [...notes]
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .slice(0, 10);
  }, [notes]);

  // Format date helper
  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Baru saja';
    if (diffMins < 60) return `${diffMins} menit lalu`;
    if (diffHours < 24) return `${diffHours} jam lalu`;
    if (diffDays < 7) return `${diffDays} hari lalu`;
    return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
  };

  // Handle delete with toast undo
  const handleDeleteNote = (noteId: string, noteTitle: string) => {
    deleteNote(noteId);
    showToast({
      message: `"${noteTitle || 'Untitled'}" telah dihapus`,
      type: 'info',
      duration: 3000,
    });
  };

  return (
    <div className="flex h-full w-full">
      {/* Note Sidebar List - Hidden on Mobile */}
      <div className="w-64 border-r border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 flex flex-col hidden md:flex shrink-0">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
          <h2 className="font-bold text-gray-700 dark:text-gray-200">My Notes</h2>
          <button onClick={handleCreate} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md text-brand-600" title="Create Note">
            <Plus size={20} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto">
          {notes.length === 0 && (
            <div className="p-4 text-center text-sm text-gray-400">No notes. Click + to create.</div>
          )}
          {notes.map(note => (
            <div
              key={note.id}
              onClick={() => navigate(`/notes/${note.id}`)}
              className="p-4 border-b border-gray-100 dark:border-gray-700 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700/50 group transition-colors"
            >
              <h3 className="font-medium text-sm truncate text-gray-900 dark:text-gray-100">{note.title || 'Judul'}</h3>
              <p className="text-xs text-gray-500 mt-1 truncate">{note.content || 'No content'}</p>
              <div className="mt-2 flex gap-1">
                {note.category && <span className="text-[10px] bg-gray-100 dark:bg-gray-700 text-gray-500 px-1 rounded">{note.category}</span>}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Note Editor Area */}
      <div className="flex-1 bg-white dark:bg-gray-900 w-full min-w-0 relative">
        <Routes>
          <Route path="/" element={
            <div className="h-full overflow-y-auto">
              {/* Header Section */}
              <div className="p-6 md:p-8 border-b border-gray-100 dark:border-gray-800">
                <div className="max-w-2xl mx-auto text-center">
                  <div className="w-16 h-16 mx-auto mb-4 bg-gradient-to-br from-brand-500 to-brand-600 rounded-2xl flex items-center justify-center shadow-lg">
                    <FileText size={32} className="text-white" />
                  </div>
                  <h1 className="text-2xl md:text-3xl font-bold text-gray-800 dark:text-gray-100 mb-2">
                    Catatan & Flashcard
                  </h1>
                  <p className="text-gray-500 dark:text-gray-400 mb-6">
                    Buat catatan dan otomatis generate flashcard dari materimu
                  </p>
                  <button
                    onClick={handleCreate}
                    className="px-8 py-4 bg-gradient-to-r from-brand-500 to-brand-600 text-white rounded-2xl flex items-center gap-3 hover:from-brand-600 hover:to-brand-700 transition-all shadow-lg hover:shadow-xl hover:-translate-y-1 mx-auto font-semibold text-lg"
                  >
                    <Plus size={24} />
                    Buat Catatan Baru
                  </button>

                </div>
              </div>

              {/* Recent Notes Section */}
              <div className="p-6 md:p-8">
                <div className="max-w-2xl mx-auto">
                  <div className="flex items-center gap-2 mb-6">
                    <Clock size={20} className="text-gray-400" />
                    <h2 className="text-lg font-bold text-gray-700 dark:text-gray-200">Catatan Terbaru</h2>
                    <span className="text-sm text-gray-400">({recentNotes.length})</span>
                  </div>

                  {recentNotes.length === 0 ? (
                    // Empty State
                    <div className="text-center py-16 px-4 border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-2xl bg-gray-50 dark:bg-gray-800/30">
                      <FileText className="mx-auto h-16 w-16 text-gray-300 dark:text-gray-600 mb-4" />
                      <p className="text-gray-600 dark:text-gray-400 font-medium text-lg mb-2">
                        Belum ada catatan
                      </p>
                      <p className="text-sm text-gray-400 dark:text-gray-500">
                        Mulai tulis materi pertamamu!
                      </p>
                    </div>
                  ) : (
                    // Recent Notes List
                    <div className="space-y-3">
                      {recentNotes.map((note, index) => (
                        <SwipeableCardItem
                          key={note.id}
                          onDelete={() => handleDeleteNote(note.id, note.title)}
                        >
                          <div
                            onClick={() => navigate(`/notes/${note.id}`)}
                            className="stagger-item bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm hover:shadow-md hover:border-brand-300 dark:hover:border-brand-700 transition-all cursor-pointer group"
                            style={{ animationDelay: `${Math.min(index * 50, 300)}ms` }}
                          >
                            <div className="flex items-start justify-between gap-4">
                              <div className="flex-1 min-w-0">
                                <h3 className="font-semibold text-gray-800 dark:text-gray-100 truncate group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">
                                  {note.title || 'Untitled'}
                                </h3>
                                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 line-clamp-2">
                                  {note.content?.slice(0, 100) || 'Tidak ada konten'}
                                  {note.content && note.content.length > 100 ? '...' : ''}
                                </p>
                                <div className="flex items-center gap-3 mt-3">
                                  <span className="text-xs text-gray-400 flex items-center gap-1">
                                    <Clock size={12} />
                                    {formatDate(note.updatedAt)}
                                  </span>
                                  {note.category && (
                                    <span className="text-xs bg-brand-50 dark:bg-brand-900/30 text-brand-600 dark:text-brand-400 px-2 py-0.5 rounded-full">
                                      {note.category}
                                    </span>
                                  )}
                                </div>
                              </div>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  navigate(`/notes/${note.id}`);
                                }}
                                className="p-2 text-gray-400 hover:text-brand-600 hover:bg-brand-50 dark:hover:bg-brand-900/30 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                                title="Edit"
                              >
                                <Edit3 size={18} />
                              </button>
                            </div>
                          </div>
                        </SwipeableCardItem>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          } />
          <Route path="/:id" element={<NoteEditor />} />
        </Routes>
      </div>
    </div>
  );
};

const NoteEditor: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const {
    notes, updateNote, deleteNote, extractClozeCards, apiKey,
    addCard, cards, availableCategories, addCategory, availableTags, addTag
  } = useApp();
  const navigate = useNavigate();

  const note = notes.find(n => n.id === id);
  const [isGenerating, setIsGenerating] = useState(false);

  // -- Auto-Save Logic --
  const [localTitle, setLocalTitle] = useState('');
  const [localContent, setLocalContent] = useState('');
  const [isDirty, setIsDirty] = useState(false);
  const [lastSaved, setLastSaved] = useState<number | null>(null);

  // Refs to access latest state in cleanup/intervals
  const titleRef = useRef('');
  const contentRef = useRef('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const isDirtyRef = useRef(false);
  const noteIdRef = useRef(id);

  // Sync with Global State when Note ID changes
  useEffect(() => {
    if (note) {
      setLocalTitle(note.title);
      setLocalContent(note.content);
      titleRef.current = note.title;
      contentRef.current = note.content;
      setLastSaved(note.updatedAt);
      setIsDirty(false);
      isDirtyRef.current = false;
      noteIdRef.current = id;
    }
  }, [id, note?.updatedAt]);

  const save = useCallback(() => {
    if (noteIdRef.current && isDirtyRef.current) {
      // Check if note is empty - don't save empty notes
      const isTitleEmpty = !titleRef.current || titleRef.current.trim() === '';
      const isContentEmpty = !contentRef.current || contentRef.current.trim() === '';

      if (isTitleEmpty && isContentEmpty) {
        // Don't save - let updateNote handle auto-deletion in AppContext
        // Still update to trigger deletion
        updateNote(noteIdRef.current, {
          title: titleRef.current,
          content: contentRef.current
        });
      } else if (!isTitleEmpty || !isContentEmpty) {
        // Save only if at least title or content has content
        updateNote(noteIdRef.current, {
          title: titleRef.current,
          content: contentRef.current
        });
        setIsDirty(false);
        isDirtyRef.current = false;
        setLastSaved(Date.now());
      }
    }
  }, [updateNote]);

  // Auto-save timer (30 seconds)
  useEffect(() => {
    const interval = setInterval(() => {
      if (isDirtyRef.current) {
        save();
      }
    }, 30000);

    return () => {
      clearInterval(interval);
      // Save on unmount or navigate away, and auto-delete empty notes
      if (isDirtyRef.current) {
        const isTitleEmpty = !titleRef.current || titleRef.current.trim() === '';
        const isContentEmpty = !contentRef.current || contentRef.current.trim() === '';

        // Always call updateNote - it will handle auto-deletion if empty
        updateNote(noteIdRef.current, {
          title: titleRef.current,
          content: contentRef.current
        });
      }
    };
  }, [save, updateNote]);

  // Input Handlers
  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setLocalTitle(val);
    titleRef.current = val;
    setIsDirty(true);
    isDirtyRef.current = true;
  };

  const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setLocalContent(val);
    contentRef.current = val;
    setIsDirty(true);
    isDirtyRef.current = true;
  };

  const insertSyntax = (startTag: string, endTag: string) => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = textarea.value;
    const beforeText = text.substring(0, start);
    const selectedText = text.substring(start, end);
    const afterText = text.substring(end);

    const newText = beforeText + startTag + selectedText + endTag + afterText;

    // Update State
    setLocalContent(newText);
    contentRef.current = newText;
    setIsDirty(true);
    isDirtyRef.current = true;

    // Restore focus and cursor position
    setTimeout(() => {
      textarea.focus();
      // If text was selected, keep selection inside tags
      if (start !== end) {
        textarea.setSelectionRange(start + startTag.length, end + startTag.length);
      } else {
        // Cursor in middle
        textarea.setSelectionRange(start + startTag.length, start + startTag.length);
      }
    }, 0);
  };

  // Insert ==. syntax with cursor before the period
  const insertEqualsSyntax = () => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const text = textarea.value;
    const beforeText = text.substring(0, start);
    const afterText = text.substring(start);

    // Insert ==. at cursor position
    const newText = beforeText + '==.' + afterText;

    setLocalContent(newText);
    contentRef.current = newText;
    setIsDirty(true);
    isDirtyRef.current = true;

    // Position cursor before the period (between == and .)
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + 2, start + 2);
    }, 0);
  };

  const handleManualSave = () => {
    save();
  };

  // -- UI Local State --
  const [tagInput, setTagInput] = useState('');
  const [newCatInput, setNewCatInput] = useState('');
  const [showManualCardForm, setShowManualCardForm] = useState(false);
  const [manualFront, setManualFront] = useState('');
  const [manualBack, setManualBack] = useState('');

  if (!note) return <div className="p-8 text-center">Note not found</div>;

  const handleGenerate = async () => {
    if (isDirtyRef.current) save();
    const textToProcess = contentRef.current || note.content;
    if (!textToProcess) return;
    setIsGenerating(true);
    try {
      const newCards = await generateCardsFromText(apiKey, textToProcess);
      newCards.forEach((c: any) => addCard(c.front, c.back, note.id, note.category, note.tags));
    } catch (e) {
      alert("Error generating cards. Check API Key.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleExtractCloze = () => {
    if (isDirtyRef.current) save();
    extractClozeCards(note.id, contentRef.current);
  };

  const handleDelete = () => {
    if (confirm("Delete this note and all its cards?")) {
      deleteNote(note.id);
      navigate('/notes');
    }
  };

  const handleTagKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && tagInput.trim()) {
      e.preventDefault();
      const newTag = tagInput.trim();
      addTag(newTag);
      if (!note.tags?.includes(newTag)) {
        updateNote(note.id, { tags: [...(note.tags || []), newTag] });
      }
      setTagInput('');
    }
  };

  const removeTag = (tagToRemove: string) => {
    updateNote(note.id, { tags: note.tags?.filter(t => t !== tagToRemove) });
  };

  const handleCategoryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    if (e.target.value !== '__NEW__') {
      updateNote(note.id, { category: e.target.value });
    }
  };

  const createCategory = () => {
    if (newCatInput.trim()) {
      addCategory(newCatInput.trim());
      updateNote(note.id, { category: newCatInput.trim() });
      setNewCatInput('');
    }
  };

  const handleAddManualCard = () => {
    if (manualFront.trim() && manualBack.trim()) {
      addCard(manualFront, manualBack, note.id, note.category, note.tags);
      setManualFront('');
      setManualBack('');
    }
  };

  // Handle back button with validation
  const handleBack = () => {
    const isTitleEmpty = !titleRef.current || titleRef.current.trim() === '';

    if (isTitleEmpty) {
      // Show warning alert if title is empty
      const confirmed = window.confirm('⚠️ Harap masukkan judul untuk catatan Anda sebelum keluar.\n\nApakah Anda tetap ingin keluar?');
      if (!confirmed) return;
    }

    navigate('/notes');
  };

  const linkedCards = cards.filter(c => c.noteId === note.id);

  return (
    <div className="flex flex-col h-full relative w-full overflow-hidden">
      {/* Toolbar - Responsive Layout */}
      <div className="flex items-center justify-between p-3 md:p-4 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 shrink-0 z-10 w-full">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <button
            onClick={handleBack}
            className="p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md transition-colors shrink-0"
            title="Back to Notes"
          >
            <ChevronLeft size={20} />
          </button>
          <input
            value={localTitle}
            onChange={handleTitleChange}
            placeholder="Note Title"
            className="text-lg md:text-xl font-bold bg-transparent border-none outline-none flex-1 mr-2 md:mr-4 min-w-0 text-gray-800 dark:text-gray-100"
          />
        </div>

        <div className="flex items-center gap-1 md:gap-2 overflow-x-auto no-scrollbar max-w-[50%] md:max-w-none pl-2">
          {/* Auto-save Indicator */}
          <div className="mr-2 text-[10px] md:text-xs text-gray-400 flex items-center gap-1 shrink-0">
            {isDirty ? (
              <span className="text-orange-400">Unsaved...</span>
            ) : (
              <span className="hidden md:flex items-center gap-1 text-green-500"><CheckCircle size={12} /> Saved</span>
            )}
          </div>

          <button
            onClick={handleManualSave}
            className={`p-2 rounded-md transition-colors shrink-0 ${isDirty ? 'text-brand-600 bg-brand-50 hover:bg-brand-100' : 'text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'}`}
            title="Save Now"
          >
            <Save size={20} />
          </button>

          <div className="w-px h-6 bg-gray-200 dark:bg-gray-700 mx-1 shrink-0 "></div>

          {apiKey && (
            <button
              onClick={handleGenerate}
              disabled={isGenerating}
              className="p-2 text-purple-600 hover:bg-purple-50 dark:hover:bg-purple-900/20 rounded-md disabled:opacity-50 shrink-0"
              title="Generate with AI"
            >
              <Sparkles size={200} className={isGenerating ? "animate-spin" : ""} />
            </button>
          )}
          <button
            onClick={handleExtractCloze}
            className="flex items-center gap-2 p-2 text-brand-600 hover:bg-brand-50 dark:hover:bg-brand-900/20 rounded-md shrink-0"
            title="Scan for Generate"
          >
            <RefreshCw size={20} />

          </button>
          <button
            onClick={handleDelete}
            className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-md shrink-0"
          >
            <Trash2 size={20} />
          </button>
        </div>
      </div>

      {/* Main Content Area - Single Scroll Container */}
      <div className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8 relative">

        {/* Editor Metadata */}
        <div className="mb-6 flex flex-col md:flex-row gap-4 items-start md:items-end bg-gray-50 dark:bg-gray-800/50 p-4 rounded-lg border border-gray-100 dark:border-gray-700">
          {/* Category */}
          <div className="w-full md:flex-1 md:min-w-[200px]">
            <label className="text-xs text-gray-500 font-semibold uppercase mb-1 block">Category</label>
            <div className="flex gap-2">
              <select
                value={note.category || ''}
                onChange={handleCategoryChange}
                className="flex-1 px-3 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md text-sm outline-none focus:border-brand-500"
              >
                <option value="">No Category</option>
                {availableCategories.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
              <div className="relative group shrink-0">
                <input
                  placeholder="New..."
                  value={newCatInput}
                  onChange={e => setNewCatInput(e.target.value)}
                  className="w-24 px-2 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-md outline-none focus:border-brand-500 bg-white dark:bg-gray-800"
                  onKeyDown={e => e.key === 'Enter' && createCategory()}
                />
                <button onClick={createCategory} className="absolute right-1 top-1.5 text-brand-500 hover:bg-gray-100 dark:hover:bg-gray-700 rounded p-0.5">
                  <Plus size={16} />
                </button>
              </div>
            </div>
          </div>

          {/* Tags */}
          <div className="w-full md:flex-[2] md:min-w-[300px]">
            <label className="text-xs text-gray-500 font-semibold uppercase mb-1 block">Tags</label>
            <div className="flex flex-wrap items-center gap-2 p-1.5 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md min-h-[38px] w-full">
              {note.tags?.map(tag => (
                <span key={tag} className="bg-brand-100 dark:bg-brand-900/30 text-brand-700 dark:text-brand-300 text-xs px-2 py-1 rounded-full flex items-center gap-1">
                  #{tag}
                  <button onClick={() => removeTag(tag)} className="hover:text-red-500"><X size={12} /></button>
                </span>
              ))}
              <input
                value={tagInput}
                onChange={e => setTagInput(e.target.value)}
                onKeyDown={handleTagKeyDown}
                placeholder="Type tag & Enter..."
                className="flex-1 bg-transparent text-sm outline-none min-w-[100px]"
              />
            </div>
          </div>
        </div>

        {/* Text Editor Container with relative positioning for toolbar */}
        <div className="relative">
          <textarea
            ref={textareaRef}
            value={localContent}
            onChange={handleContentChange}
            placeholder="EX: kalimat soal ==jawaban."
            className="w-full min-h-[50vh] resize-none outline-none bg-transparent text-base md:text-lg leading-relaxed font-sans text-gray-800 dark:text-gray-200 pb-4"
          />

          {/* Dynamic Theme Toolbar (KeyboardAccessoryView style) */}
          <div className="sticky bottom-0 left-0 right-0 w-full h-[60px] bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-800 flex items-center justify-center gap-2 px-4 z-20 shadow-[0_-2px_10px_rgba(0,0,0,0.05)]">

            {/* Tombol Full Width & Tanpa Ikon */}
            {/* Tombol Full Width dengan Efek Animasi Pop */}
            <button
              onClick={insertEqualsSyntax}
              className="flex-1 h-full flex items-center justify-center transition-all duration-75 active:scale-95 active:bg-gray-100 dark:active:bg-gray-800"
              title="Insert answer syntax: Question ==answer."
            >
              <span className="text-[#00CCFF] font-bold text-base tracking-wide select-none">
                Input Jawaban
              </span>
            </button>
          </div>
        </div>

        {/* Linked Flashcards Section - Flows vertically below */}
        <div className="border-t border-gray-200 dark:border-gray-700 pt-8 mt-8 pb-12">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg md:text-xl font-bold text-gray-800 dark:text-gray-100 flex items-center gap-2">
              <Layers size={24} className="text-brand-500" />
              <span className="hidden sm:inline">Linked Cards</span>
              <span className="sm:hidden">Cards</span>
              <span className="text-sm font-normal text-gray-400">({linkedCards.length})</span>
            </h3>
          </div>
          <div className="sticky bottom-0 left-0 right-0 w-full h-[60px] bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-800 flex items-center justify-center gap-2 px-4 z-20 shadow-[0_-2px_10px_rgba(0,0,0,0.05)]">
            <button
              onClick={handleExtractCloze}
              className="flex items-center gap-2 p-2 text-brand-600 hover:bg-brand-50 dark:hover:bg-brand-900/20 rounded-md shrink-0"
              title="Scan for Generate Flascards"
            >
              <RefreshCw size={20} />
              <span>Generate</span>
            </button>
            <button
              onClick={() => setShowManualCardForm(!showManualCardForm)}
              className={`flex items-center gap-1 px-3 py-2 md:px-4 rounded-lg transition font-medium text-xs md:text-sm ${showManualCardForm ? 'bg-brand-600 text-white shadow-lg' : 'bg-brand-100 dark:bg-brand-900/50 text-brand-600 hover:bg-brand-200'}`}
            >
              <FilePlus size={16} />
              {showManualCardForm ? 'Close' : 'Add Card'}
            </button>
          </div>

          {/* Manual Card Form */}
          {showManualCardForm && (
            <div className="bg-white dark:bg-gray-800 p-4 md:p-6 rounded-xl shadow-lg border-2 border-brand-200 dark:border-brand-700 mb-8 animate-in fade-in slide-in-from-top-2">
              <h4 className="text-xs font-bold uppercase text-brand-600 mb-4 tracking-wider">New Flashcard</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                <div>
                  <label className="text-xs text-gray-500 font-semibold uppercase mb-2 block">Front (Question)</label>
                  <input
                    placeholder="e.g. What is mitochondria?"
                    value={manualFront}
                    onChange={e => setManualFront(e.target.value)}
                    className="w-full p-3 text-sm border border-gray-200 rounded-lg bg-gray-50 dark:bg-gray-900 dark:border-gray-600 focus:ring-2 focus:ring-brand-500 outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs text-gray-500 font-semibold uppercase mb-2 block">Back (Answer)</label>
                  <textarea
                    placeholder="e.g. Powerhouse of the cell"
                    value={manualBack}
                    onChange={e => setManualBack(e.target.value)}
                    className="w-full p-3 text-sm border border-gray-200 rounded-lg bg-gray-50 dark:bg-gray-900 dark:border-gray-600 focus:ring-2 focus:ring-brand-500 outline-none resize-none h-24"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-3 mt-4 pt-4 border-t border-gray-100 dark:border-gray-700">
                <button onClick={() => setShowManualCardForm(false)} className="px-4 py-2 text-sm font-medium text-gray-500 hover:text-gray-700 dark:hover:text-gray-300">Cancel</button>
                <button onClick={handleAddManualCard} className="px-6 py-2 text-sm font-bold bg-brand-600 hover:bg-brand-700 text-white rounded-lg shadow-sm">Save Card</button>
              </div>
            </div>
          )}

          {/* Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {linkedCards.map(card => (
              <div key={card.id} className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm hover:shadow-md transition-shadow group">
                <div className="mb-3">
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wide block mb-1">Question</span>
                  <div className="font-medium text-gray-800 dark:text-gray-200 text-sm"><LatexRenderer content={card.front} /></div>
                </div>
                <div className="mb-4">
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wide block mb-1">Answer</span>
                  <div className="text-gray-600 dark:text-gray-400 text-sm line-clamp-3"><LatexRenderer content={card.back} /></div>
                </div>
                <div className="pt-3 border-t border-gray-100 dark:border-gray-700 flex justify-between items-center text-xs">
                  <div className="flex gap-2">
                    <span className={`font-semibold px-2 py-0.5 rounded-full bg-opacity-10 ${card.status === 'graduated' ? 'bg-green-500 text-green-600' :
                      card.status === 'learning' ? 'bg-blue-500 text-blue-600' :
                        'bg-gray-500 text-gray-600'
                      }`}>
                      {card.status}
                    </span>
                    <span className="text-gray-400 py-0.5">Iv: {card.interval}d</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {linkedCards.length === 0 && !showManualCardForm && (
            <div className="text-center py-12 px-4 border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-800/30">
              <Layers className="mx-auto h-12 w-12 text-gray-300 mb-4" />
              <p className="text-gray-500 font-medium mb-1">No flashcards linked to this note.</p>
              <p className="text-sm text-gray-400">
                Use <code>==Answer. or [[Answer]]</code> in your text to auto-generate cards, or click the "Add Card" button above.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Notes;