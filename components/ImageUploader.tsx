import React, { useRef, useState, useCallback } from 'react';
import { Upload, X, Image as ImageIcon, Loader2 } from 'lucide-react';

interface ImageUploaderProps {
    onImageSelected: (base64: string) => void;
    currentImage?: string;
    onRemove?: () => void;
    label?: string;
    maxSizeKB?: number;
}

const ImageUploader: React.FC<ImageUploaderProps> = ({
    onImageSelected,
    currentImage,
    onRemove,
    label = 'Add Image',
    maxSizeKB = 500,
}) => {
    const inputRef = useRef<HTMLInputElement>(null);
    const [isDragging, setIsDragging] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const compressImage = useCallback(async (file: File): Promise<string> => {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                const img = new window.Image();
                img.onload = () => {
                    const canvas = document.createElement('canvas');
                    let width = img.width;
                    let height = img.height;

                    // Max dimensions
                    const maxDim = 800;
                    if (width > maxDim || height > maxDim) {
                        if (width > height) {
                            height = (height / width) * maxDim;
                            width = maxDim;
                        } else {
                            width = (width / height) * maxDim;
                            height = maxDim;
                        }
                    }

                    canvas.width = width;
                    canvas.height = height;
                    const ctx = canvas.getContext('2d');
                    if (!ctx) {
                        reject(new Error('Canvas context not available'));
                        return;
                    }

                    ctx.drawImage(img, 0, 0, width, height);

                    // Try different quality levels to meet size limit
                    let quality = 0.8;
                    let result = canvas.toDataURL('image/jpeg', quality);

                    while (result.length > maxSizeKB * 1024 * 1.37 && quality > 0.1) {
                        quality -= 0.1;
                        result = canvas.toDataURL('image/jpeg', quality);
                    }

                    if (result.length > maxSizeKB * 1024 * 1.37) {
                        reject(new Error(`Image too large. Max ${maxSizeKB}KB.`));
                        return;
                    }

                    resolve(result);
                };
                img.onerror = () => reject(new Error('Failed to load image'));
                img.src = e.target?.result as string;
            };
            reader.onerror = () => reject(new Error('Failed to read file'));
            reader.readAsDataURL(file);
        });
    }, [maxSizeKB]);

    const handleFile = useCallback(async (file: File) => {
        if (!file.type.startsWith('image/')) {
            setError('Please select an image file');
            return;
        }

        setIsProcessing(true);
        setError(null);

        try {
            const base64 = await compressImage(file);
            onImageSelected(base64);
        } catch (err) {
            setError((err as Error).message);
        } finally {
            setIsProcessing(false);
        }
    }, [compressImage, onImageSelected]);

    const handleDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);

        const file = e.dataTransfer.files[0];
        if (file) {
            handleFile(file);
        }
    }, [handleFile]);

    const handlePaste = useCallback((e: React.ClipboardEvent) => {
        const items = e.clipboardData.items;
        for (const item of items) {
            if (item.type.startsWith('image/')) {
                const file = item.getAsFile();
                if (file) {
                    handleFile(file);
                    break;
                }
            }
        }
    }, [handleFile]);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            handleFile(file);
        }
    };

    if (currentImage) {
        return (
            <div className="relative group">
                <img
                    src={currentImage}
                    alt="Uploaded"
                    className="w-full h-32 object-cover rounded-xl border border-gray-200 dark:border-gray-600"
                />
                {onRemove && (
                    <button
                        onClick={onRemove}
                        className="absolute top-2 right-2 p-1.5 bg-red-500 text-white rounded-lg opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
                    >
                        <X size={16} />
                    </button>
                )}
            </div>
        );
    }

    return (
        <div>
            <div
                onClick={() => inputRef.current?.click()}
                onDrop={handleDrop}
                onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                onDragLeave={() => setIsDragging(false)}
                onPaste={handlePaste}
                tabIndex={0}
                className={`
          flex flex-col items-center justify-center gap-2 p-6 
          border-2 border-dashed rounded-xl cursor-pointer
          transition-all duration-200
          ${isDragging
                        ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/20'
                        : 'border-gray-300 dark:border-gray-600 hover:border-brand-400 hover:bg-gray-50 dark:hover:bg-gray-800'
                    }
          ${isProcessing ? 'pointer-events-none opacity-60' : ''}
        `}
            >
                <input
                    ref={inputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleInputChange}
                    className="hidden"
                />

                {isProcessing ? (
                    <Loader2 size={24} className="animate-spin text-brand-500" />
                ) : (
                    <div className="flex flex-col items-center gap-2">
                        <div className="p-3 bg-gray-100 dark:bg-gray-700 rounded-full">
                            <ImageIcon size={20} className="text-gray-500 dark:text-gray-400" />
                        </div>
                        <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                            {label}
                        </span>
                        <span className="text-xs text-gray-400">
                            Click, drag, or paste (max {maxSizeKB}KB)
                        </span>
                    </div>
                )}
            </div>

            {error && (
                <p className="mt-2 text-sm text-red-500">{error}</p>
            )}
        </div>
    );
};

export default ImageUploader;
