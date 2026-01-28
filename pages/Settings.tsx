import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../AppContext';
import {
    ArrowLeft,
    Cloud,
    CloudOff,
    LogIn,
    LogOut,
    RefreshCw,
    Download,
    Upload,
    Check,
    AlertCircle,
    User,
    Loader2,
    FileJson,
    Copy
} from 'lucide-react';
import {
    signInWithGoogle,
    signOut,
    onAuthChange,
    syncToCloud,
    syncFromCloud,
    isFirebaseConfigured,
    SyncData
} from '../services/firebase';
import { User as FirebaseUser } from 'firebase/auth';

type SyncStatus = 'idle' | 'syncing' | 'success' | 'error';

const Settings: React.FC = () => {
    const navigate = useNavigate();
    const {
        notes, cards, stats, monthlyProgress,
        availableCategories, availableTags,
        importCards
    } = useApp();

    const [user, setUser] = useState<FirebaseUser | null>(null);
    const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
    const [lastSync, setLastSync] = useState<Date | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [showExport, setShowExport] = useState(false);
    const firebaseReady = isFirebaseConfigured();

    // Listen for auth state changes
    useEffect(() => {
        if (!firebaseReady) return;

        const unsubscribe = onAuthChange((firebaseUser) => {
            setUser(firebaseUser);
        });
        return () => unsubscribe();
    }, [firebaseReady]);

    const handleSignIn = async () => {
        try {
            setError(null);
            await signInWithGoogle();
        } catch (err) {
            setError('Gagal login. Coba lagi.');
        }
    };

    const handleSignOut = async () => {
        try {
            await signOut();
            setLastSync(null);
        } catch (err) {
            setError('Gagal logout.');
        }
    };

    const handleSyncToCloud = async () => {
        if (!user) return;

        setSyncStatus('syncing');
        setError(null);

        try {
            const data: SyncData = {
                notes,
                cards,
                stats,
                monthlyProgress,
                categories: availableCategories,
                tags: availableTags,
                lastSyncAt: Date.now(),
            };

            await syncToCloud(user.uid, data);
            setLastSync(new Date());
            setSyncStatus('success');
            setTimeout(() => setSyncStatus('idle'), 2000);
        } catch (err) {
            console.error('Sync error:', err);
            setError('Gagal sync ke cloud.');
            setSyncStatus('error');
        }
    };

    const handleSyncFromCloud = async () => {
        if (!user) return;

        setSyncStatus('syncing');
        setError(null);

        try {
            const data = await syncFromCloud(user.uid);

            if (data) {
                // Reload page with new data (simplified approach)
                // In production, you'd update the context directly
                localStorage.setItem('vbmind_notes', JSON.stringify(data.notes));
                localStorage.setItem('vbmind_cards', JSON.stringify(data.cards));
                localStorage.setItem('vbmind_stats', JSON.stringify(data.stats));
                localStorage.setItem('vbmind_monthly_progress', JSON.stringify(data.monthlyProgress));
                localStorage.setItem('vbmind_categories', JSON.stringify(data.categories));
                localStorage.setItem('vbmind_tags', JSON.stringify(data.tags));

                setLastSync(new Date(data.lastSyncAt));
                setSyncStatus('success');

                // Reload to apply changes
                setTimeout(() => window.location.reload(), 1000);
            } else {
                setError('Tidak ada data di cloud.');
                setSyncStatus('error');
            }
        } catch (err) {
            console.error('Sync error:', err);
            setError('Gagal mengambil data dari cloud.');
            setSyncStatus('error');
        }
    };

    // Export to JSON file
    const handleExport = () => {
        const data: SyncData = {
            notes,
            cards,
            stats,
            monthlyProgress,
            categories: availableCategories,
            tags: availableTags,
            lastSyncAt: Date.now(),
        };

        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `vbmind-backup-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    // Import from JSON file
    const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const data = JSON.parse(event.target?.result as string) as SyncData;

                // Validate structure
                if (!data.cards || !Array.isArray(data.cards)) {
                    setError('Format file tidak valid.');
                    return;
                }

                // Apply data to localStorage
                if (data.notes) localStorage.setItem('vbmind_notes', JSON.stringify(data.notes));
                if (data.cards) localStorage.setItem('vbmind_cards', JSON.stringify(data.cards));
                if (data.stats) localStorage.setItem('vbmind_stats', JSON.stringify(data.stats));
                if (data.monthlyProgress) localStorage.setItem('vbmind_monthly_progress', JSON.stringify(data.monthlyProgress));
                if (data.categories) localStorage.setItem('vbmind_categories', JSON.stringify(data.categories));
                if (data.tags) localStorage.setItem('vbmind_tags', JSON.stringify(data.tags));

                // Reload to apply
                window.location.reload();
            } catch (err) {
                setError('Gagal membaca file backup.');
            }
        };
        reader.readAsText(file);
    };

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
            {/* Header */}
            <div className="sticky top-0 z-10 bg-white/80 dark:bg-gray-800/80 backdrop-blur-lg border-b border-gray-200 dark:border-gray-700">
                <div className="max-w-2xl mx-auto px-4 py-4 flex items-center gap-4">
                    <button
                        onClick={() => navigate(-1)}
                        className="p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                    >
                        <ArrowLeft size={20} />
                    </button>
                    <h1 className="text-xl font-bold">Settings</h1>
                </div>
            </div>

            <div className="max-w-2xl mx-auto px-4 py-6 space-y-6 pb-24">
                {/* Cloud Sync Section */}
                <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700 shadow-sm">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="p-3 bg-blue-100 dark:bg-blue-900/30 rounded-xl">
                            <Cloud size={24} className="text-blue-500" />
                        </div>
                        <div>
                            <h2 className="font-bold text-lg">Cloud Sync</h2>
                            <p className="text-sm text-gray-500 dark:text-gray-400">
                                Backup data ke Firebase
                            </p>
                        </div>
                    </div>

                    {!firebaseReady ? (
                        <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-xl border border-yellow-200 dark:border-yellow-800">
                            <div className="flex items-start gap-3">
                                <AlertCircle size={20} className="text-yellow-600 dark:text-yellow-400 mt-0.5" />
                                <div>
                                    <p className="font-medium text-yellow-800 dark:text-yellow-200">Firebase belum dikonfigurasi</p>
                                    <p className="text-sm text-yellow-700 dark:text-yellow-300 mt-1">
                                        Tambahkan environment variables Firebase di file <code className="bg-yellow-100 dark:bg-yellow-900/50 px-1 rounded">.env.local</code>
                                    </p>
                                    <pre className="mt-2 text-xs bg-yellow-100 dark:bg-yellow-900/30 p-2 rounded overflow-x-auto">
                                        {`VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...`}
                                    </pre>
                                </div>
                            </div>
                        </div>
                    ) : !user ? (
                        <button
                            onClick={handleSignIn}
                            className="w-full flex items-center justify-center gap-3 px-6 py-4 bg-white dark:bg-gray-700 border-2 border-gray-200 dark:border-gray-600 hover:border-blue-500 rounded-xl font-medium transition-all"
                        >
                            <img src="https://www.google.com/favicon.ico" alt="Google" className="w-5 h-5" />
                            Login dengan Google
                        </button>
                    ) : (
                        <div className="space-y-4">
                            {/* User info */}
                            <div className="flex items-center gap-3 p-4 bg-gray-50 dark:bg-gray-900/50 rounded-xl">
                                {user.photoURL ? (
                                    <img src={user.photoURL} alt="" className="w-10 h-10 rounded-full" />
                                ) : (
                                    <div className="w-10 h-10 bg-brand-500 rounded-full flex items-center justify-center text-white">
                                        <User size={20} />
                                    </div>
                                )}
                                <div>
                                    <p className="font-medium">{user.displayName}</p>
                                    <p className="text-sm text-gray-500">{user.email}</p>
                                </div>
                                <button
                                    onClick={handleSignOut}
                                    className="ml-auto p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-colors"
                                >
                                    <LogOut size={18} />
                                </button>
                            </div>

                            {/* Last sync */}
                            {lastSync && (
                                <p className="text-sm text-gray-500 text-center">
                                    Last sync: {lastSync.toLocaleString('id-ID')}
                                </p>
                            )}

                            {/* Sync buttons */}
                            <div className="grid grid-cols-2 gap-3">
                                <button
                                    onClick={handleSyncToCloud}
                                    disabled={syncStatus === 'syncing'}
                                    className="flex items-center justify-center gap-2 px-4 py-3 bg-brand-500 hover:bg-brand-600 disabled:bg-gray-300 text-white font-medium rounded-xl transition-all"
                                >
                                    {syncStatus === 'syncing' ? (
                                        <Loader2 size={18} className="animate-spin" />
                                    ) : syncStatus === 'success' ? (
                                        <Check size={18} />
                                    ) : (
                                        <Upload size={18} />
                                    )}
                                    Upload
                                </button>
                                <button
                                    onClick={handleSyncFromCloud}
                                    disabled={syncStatus === 'syncing'}
                                    className="flex items-center justify-center gap-2 px-4 py-3 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 font-medium rounded-xl transition-all"
                                >
                                    {syncStatus === 'syncing' ? (
                                        <Loader2 size={18} className="animate-spin" />
                                    ) : (
                                        <Download size={18} />
                                    )}
                                    Download
                                </button>
                            </div>
                        </div>
                    )}

                    {error && (
                        <div className="mt-4 p-3 bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-300 rounded-lg text-sm flex items-center gap-2">
                            <AlertCircle size={16} />
                            {error}
                        </div>
                    )}
                </div>

                {/* Local Backup Section */}
                <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700 shadow-sm">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="p-3 bg-green-100 dark:bg-green-900/30 rounded-xl">
                            <FileJson size={24} className="text-green-500" />
                        </div>
                        <div>
                            <h2 className="font-bold text-lg">Local Backup</h2>
                            <p className="text-sm text-gray-500 dark:text-gray-400">
                                Export/Import file JSON
                            </p>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <button
                            onClick={handleExport}
                            className="flex items-center justify-center gap-2 px-4 py-3 bg-green-500 hover:bg-green-600 text-white font-medium rounded-xl transition-all"
                        >
                            <Download size={18} />
                            Export
                        </button>
                        <label className="flex items-center justify-center gap-2 px-4 py-3 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 font-medium rounded-xl transition-all cursor-pointer">
                            <Upload size={18} />
                            Import
                            <input
                                type="file"
                                accept=".json"
                                onChange={handleImport}
                                className="hidden"
                            />
                        </label>
                    </div>
                </div>

                {/* Stats */}
                <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700 shadow-sm">
                    <h2 className="font-bold text-lg mb-4">Data Summary</h2>
                    <div className="grid grid-cols-2 gap-4 text-center">
                        <div className="p-3 bg-gray-50 dark:bg-gray-900/50 rounded-xl">
                            <p className="text-2xl font-bold text-brand-500">{notes.length}</p>
                            <p className="text-xs text-gray-500 uppercase">Notes</p>
                        </div>
                        <div className="p-3 bg-gray-50 dark:bg-gray-900/50 rounded-xl">
                            <p className="text-2xl font-bold text-green-500">{cards.length}</p>
                            <p className="text-xs text-gray-500 uppercase">Cards</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Settings;
