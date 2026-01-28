import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Sparkles,
    Copy,
    Check,
    Download,
    AlertCircle,
    CheckCircle2,
    ArrowLeft,
    X
} from 'lucide-react';
import { useApp } from '../AppContext';
import { processAIJSON } from '../utils/aiImportParser';

const INSTRUCTION_TEXT = "Ringkas materi menjadi flashcard Cloze Deletion. Wajib format JSON ARRAY: [{\"content\": \"Bagian soal [[jawaban]] bagian lanjutan.\", \"tags\": [\"AI\"]}]. ATURAN KETAT: 1. Jika jawaban berupa rumus matematika, simbol $ WAJIB berada di DALAM kurung [[ ]]. 2. Contoh Benar: 'Turunan $f(x)=x^2$ adalah [[$2x$]].'. 3. Contoh Salah: 'Turunan $f(x)=x^2$ adalah $[[2x]]$.'. 4. Gunakan DOUBLE BACKSLASH (\\\\) untuk simbol LaTeX (contoh: [[$\\\\frac{1}{2}$]]). 5. JANGAN berikan penjelasan apapun. MATERI: ";

interface Notification {
    type: 'success' | 'error' | null;
    message: string;
}

const AIImport: React.FC = () => {
    const navigate = useNavigate();
    const { importCards } = useApp();

    const [jsonInput, setJsonInput] = useState('');
    const [copied, setCopied] = useState(false);
    const [notification, setNotification] = useState<Notification | null>(null);
    const [isProcessing, setIsProcessing] = useState(false);

    const handleCopyInstruction = async () => {
        try {
            await navigator.clipboard.writeText(INSTRUCTION_TEXT);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch (err) {
            console.error('Failed to copy:', err);
            setNotification({
                type: 'error',
                message: 'Gagal menyalin ke clipboard.'
            });
        }
    };

    const handleImport = () => {
        if (!jsonInput.trim()) {
            setNotification({
                type: 'error',
                message: 'Masukkan JSON terlebih dahulu.'
            });
            return;
        }

        setIsProcessing(true);
        setNotification(null);

        // Small delay for UX
        setTimeout(() => {
            const result = processAIJSON(jsonInput);

            if (result.success && result.cards.length > 0) {
                importCards(result.cards);
                setJsonInput('');
                setNotification({
                    type: 'success',
                    message: result.error
                        ? result.error
                        : `${result.count} Kartu berhasil ditambahkan ke koleksi!`
                });
            } else {
                setNotification({
                    type: 'error',
                    message: result.error || 'Terjadi kesalahan saat memproses JSON.'
                });
            }

            setIsProcessing(false);
        }, 300);
    };

    const dismissNotification = () => setNotification(null);

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800">
            {/* Header */}
            <div className="sticky top-0 z-10 bg-white/80 dark:bg-gray-800/80 backdrop-blur-lg border-b border-gray-200 dark:border-gray-700">
                <div className="max-w-4xl mx-auto px-4 py-4 flex items-center gap-4">
                    <button
                        onClick={() => navigate(-1)}
                        className="p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                    >
                        <ArrowLeft size={20} />
                    </button>
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-500 rounded-xl flex items-center justify-center shadow-lg">
                            <Sparkles size={20} className="text-white" />
                        </div>
                        <div>
                            <h1 className="text-xl font-bold">AI Auto-Generator</h1>
                            <p className="text-sm text-gray-500 dark:text-gray-400">Import flashcards dari AI</p>
                        </div>
                    </div>
                </div>
            </div>

            <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
                {/* Notification Toast */}
                {notification && (
                    <div
                        className={`
              flex items-center gap-3 p-4 rounded-2xl shadow-lg border animate-in slide-in-from-top-2
              ${notification.type === 'success'
                                ? 'bg-emerald-50 dark:bg-emerald-900/30 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                                : 'bg-red-50 dark:bg-red-900/30 border-red-200 dark:border-red-800 text-red-800 dark:text-red-200'
                            }
            `}
                    >
                        {notification.type === 'success'
                            ? <CheckCircle2 size={20} className="flex-shrink-0" />
                            : <AlertCircle size={20} className="flex-shrink-0" />
                        }
                        <p className="flex-1 text-sm font-medium">{notification.message}</p>
                        <button
                            onClick={dismissNotification}
                            className="p-1 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 transition-colors"
                        >
                            <X size={16} />
                        </button>
                    </div>
                )}

                {/* Step 1: Copy Instruction */}
                <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-200 dark:border-gray-700">
                    <div className="flex items-start gap-4">
                        <div className="w-8 h-8 bg-brand-100 dark:bg-brand-900/50 rounded-full flex items-center justify-center text-brand-600 dark:text-brand-400 font-bold text-sm flex-shrink-0">
                            1
                        </div>
                        <div className="flex-1 space-y-3">
                            <h2 className="font-semibold text-lg">Salin Instruksi</h2>
                            <p className="text-gray-600 dark:text-gray-400 text-sm">
                                Klik tombol di bawah untuk menyalin prompt instruksi, lalu paste ke AI favorit kamu
                                (ChatGPT, Gemini, Claude, dll) beserta materi yang ingin dijadikan flashcard.
                            </p>
                            <button
                                onClick={handleCopyInstruction}
                                className={`
                  inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-medium transition-all
                  ${copied
                                        ? 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300'
                                        : 'bg-brand-100 dark:bg-brand-900/50 text-brand-700 dark:text-brand-300 hover:bg-brand-200 dark:hover:bg-brand-900/70'
                                    }
                `}
                            >
                                {copied ? <Check size={18} /> : <Copy size={18} />}
                                {copied ? 'Tersalin!' : 'Salin Instruksi AI'}
                            </button>
                        </div>
                    </div>
                </div>

                {/* Step 2: Paste JSON */}
                <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-200 dark:border-gray-700">
                    <div className="flex items-start gap-4">
                        <div className="w-8 h-8 bg-brand-100 dark:bg-brand-900/50 rounded-full flex items-center justify-center text-brand-600 dark:text-brand-400 font-bold text-sm flex-shrink-0">
                            2
                        </div>
                        <div className="flex-1 space-y-3">
                            <h2 className="font-semibold text-lg">Paste Hasil AI</h2>
                            <p className="text-gray-600 dark:text-gray-400 text-sm">
                                Setelah AI memberikan hasil dalam format JSON, salin dan paste di sini.
                            </p>
                            <textarea
                                value={jsonInput}
                                onChange={(e) => setJsonInput(e.target.value)}
                                placeholder="Paste hasil JSON dari AI di sini..."
                                className="w-full h-56 px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-600 
                  bg-gray-50 dark:bg-gray-900/50 
                  focus:ring-2 focus:ring-brand-500 focus:border-transparent 
                  placeholder:text-gray-400 dark:placeholder:text-gray-500
                  text-sm font-mono resize-none transition-all"
                            />
                        </div>
                    </div>
                </div>

                {/* Step 3: Import */}
                <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-200 dark:border-gray-700">
                    <div className="flex items-start gap-4">
                        <div className="w-8 h-8 bg-brand-100 dark:bg-brand-900/50 rounded-full flex items-center justify-center text-brand-600 dark:text-brand-400 font-bold text-sm flex-shrink-0">
                            3
                        </div>
                        <div className="flex-1 space-y-3">
                            <h2 className="font-semibold text-lg">Import Kartu</h2>
                            <p className="text-gray-600 dark:text-gray-400 text-sm">
                                Klik tombol di bawah untuk memproses dan menyimpan kartu ke koleksimu.
                            </p>
                            <button
                                onClick={handleImport}
                                disabled={isProcessing || !jsonInput.trim()}
                                className={`
                  inline-flex items-center gap-2 px-6 py-3 rounded-xl font-semibold transition-all shadow-lg
                  ${isProcessing || !jsonInput.trim()
                                        ? 'bg-gray-200 dark:bg-gray-700 text-gray-400 dark:text-gray-500 cursor-not-allowed'
                                        : 'bg-gradient-to-r from-purple-500 to-pink-500 text-white hover:from-purple-600 hover:to-pink-600 hover:shadow-xl hover:-translate-y-0.5'
                                    }
                `}
                            >
                                <Download size={18} />
                                {isProcessing ? 'Memproses...' : 'Import ke Koleksi'}
                            </button>
                        </div>
                    </div>
                </div>

                {/* Info Box */}
                <div className="bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 rounded-2xl p-5 border border-purple-100 dark:border-purple-800/50">
                    <div className="flex items-start gap-3">
                        <Sparkles size={18} className="text-purple-500 mt-0.5 flex-shrink-0" />
                        <div className="text-sm text-purple-700 dark:text-purple-300 space-y-1">
                            <p className="font-medium">Tips:</p>
                            <ul className="list-disc list-inside space-y-1 text-purple-600 dark:text-purple-400">
                                <li>Pastikan AI memberikan output dalam format JSON array</li>
                                <li>Setiap kartu harus memiliki <code className="bg-purple-200/50 dark:bg-purple-800/50 px-1 rounded">content</code> dengan pola <code className="bg-purple-200/50 dark:bg-purple-800/50 px-1 rounded">==jawaban.</code></li>
                                <li>Jika AI memberikan kode dengan markdown (```json), tidak masalah, akan dibersihkan otomatis</li>
                            </ul>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AIImport;
