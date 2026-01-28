import React, { useState, useEffect, useCallback, createContext, useContext } from 'react';
import { X, Undo2 } from 'lucide-react';

export interface ToastData {
    id: string;
    message: string;
    action?: { label: string; onClick: () => void };
    duration?: number; // Default 5000ms
    type?: 'info' | 'success' | 'warning' | 'error';
}

interface ToastContextType {
    showToast: (toast: Omit<ToastData, 'id'>) => string;
    hideToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextType | null>(null);

export const useToast = () => {
    const context = useContext(ToastContext);
    if (!context) throw new Error("useToast must be used within ToastProvider");
    return context;
};

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [toasts, setToasts] = useState<ToastData[]>([]);

    const showToast = useCallback((toast: Omit<ToastData, 'id'>) => {
        const id = crypto.randomUUID();
        setToasts(prev => [...prev, { ...toast, id }]);
        return id;
    }, []);

    const hideToast = useCallback((id: string) => {
        setToasts(prev => prev.filter(t => t.id !== id));
    }, []);

    return (
        <ToastContext.Provider value={{ showToast, hideToast }}>
            {children}
            <ToastContainer toasts={toasts} onDismiss={hideToast} />
        </ToastContext.Provider>
    );
};

interface ToastContainerProps {
    toasts: ToastData[];
    onDismiss: (id: string) => void;
}

const ToastContainer: React.FC<ToastContainerProps> = ({ toasts, onDismiss }) => {
    return (
        <div className="fixed bottom-20 md:bottom-6 left-4 right-4 md:left-auto md:right-6 md:w-96 z-[200] flex flex-col gap-2 pointer-events-none">
            {toasts.map(toast => (
                <ToastItem key={toast.id} toast={toast} onDismiss={onDismiss} />
            ))}
        </div>
    );
};

interface ToastItemProps {
    toast: ToastData;
    onDismiss: (id: string) => void;
}

const ToastItem: React.FC<ToastItemProps> = ({ toast, onDismiss }) => {
    const [isExiting, setIsExiting] = useState(false);
    const [progress, setProgress] = useState(100);
    const duration = toast.duration || 5000;

    useEffect(() => {
        const startTime = Date.now();

        const progressInterval = setInterval(() => {
            const elapsed = Date.now() - startTime;
            const remaining = Math.max(0, 100 - (elapsed / duration) * 100);
            setProgress(remaining);

            if (remaining <= 0) {
                clearInterval(progressInterval);
            }
        }, 50);

        const timeout = setTimeout(() => {
            setIsExiting(true);
            setTimeout(() => onDismiss(toast.id), 200);
        }, duration);

        return () => {
            clearInterval(progressInterval);
            clearTimeout(timeout);
        };
    }, [toast.id, duration, onDismiss]);

    const handleActionClick = () => {
        if (toast.action?.onClick) {
            toast.action.onClick();
        }
        setIsExiting(true);
        setTimeout(() => onDismiss(toast.id), 200);
    };

    const handleDismiss = () => {
        setIsExiting(true);
        setTimeout(() => onDismiss(toast.id), 200);
    };

    const bgColor = {
        info: 'bg-gray-800 dark:bg-gray-700',
        success: 'bg-green-600 dark:bg-green-700',
        warning: 'bg-orange-500 dark:bg-orange-600',
        error: 'bg-red-600 dark:bg-red-700',
    }[toast.type || 'info'];

    const progressColor = {
        info: 'bg-white/30',
        success: 'bg-white/30',
        warning: 'bg-white/30',
        error: 'bg-white/30',
    }[toast.type || 'info'];

    return (
        <div
            className={`
        pointer-events-auto rounded-xl shadow-2xl overflow-hidden
        ${bgColor}
        ${isExiting ? 'toast-exit' : 'toast-container'}
      `}
        >
            <div className="flex items-center gap-3 p-4">
                <span className="flex-1 text-white text-sm font-medium">
                    {toast.message}
                </span>

                {toast.action && (
                    <button
                        onClick={handleActionClick}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-white/20 hover:bg-white/30 rounded-lg text-white text-sm font-semibold transition-colors active:scale-95"
                    >
                        <Undo2 size={14} />
                        {toast.action.label}
                    </button>
                )}

                <button
                    onClick={handleDismiss}
                    className="p-1.5 hover:bg-white/20 rounded-lg text-white/70 hover:text-white transition-colors"
                >
                    <X size={16} />
                </button>
            </div>

            {/* Countdown Progress Bar */}
            <div className="h-1 bg-black/20">
                <div
                    className={`h-full ${progressColor} transition-all duration-100 ease-linear`}
                    style={{ width: `${progress}%` }}
                />
            </div>
        </div>
    );
};

export default ToastProvider;
