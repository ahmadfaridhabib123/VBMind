import React, { useState } from 'react';
import { X, ZoomIn } from 'lucide-react';

interface ImagePreviewProps {
    src: string;
    alt?: string;
    className?: string;
    enableZoom?: boolean;
}

const ImagePreview: React.FC<ImagePreviewProps> = ({
    src,
    alt = 'Image',
    className = '',
    enableZoom = true,
}) => {
    const [isZoomed, setIsZoomed] = useState(false);
    const [hasError, setHasError] = useState(false);

    if (hasError) {
        return (
            <div className={`bg-gray-100 dark:bg-gray-800 rounded-lg flex items-center justify-center text-gray-400 ${className}`}>
                <span className="text-xs">Image not available</span>
            </div>
        );
    }

    return (
        <>
            <div
                className={`relative group cursor-pointer ${className}`}
                onClick={() => enableZoom && setIsZoomed(true)}
            >
                <img
                    src={src}
                    alt={alt}
                    onError={() => setHasError(true)}
                    className="w-full h-full object-cover rounded-lg"
                    loading="lazy"
                />
                {enableZoom && (
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors rounded-lg flex items-center justify-center">
                        <ZoomIn
                            size={24}
                            className="text-white opacity-0 group-hover:opacity-100 transition-opacity drop-shadow-lg"
                        />
                    </div>
                )}
            </div>

            {/* Zoom Modal */}
            {isZoomed && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200"
                    onClick={() => setIsZoomed(false)}
                >
                    <button
                        className="absolute top-4 right-4 p-2 bg-white/10 hover:bg-white/20 rounded-full transition-colors"
                        onClick={() => setIsZoomed(false)}
                    >
                        <X size={24} className="text-white" />
                    </button>
                    <img
                        src={src}
                        alt={alt}
                        className="max-w-full max-h-full object-contain rounded-lg shadow-2xl animate-in zoom-in-95 duration-200"
                        onClick={(e) => e.stopPropagation()}
                    />
                </div>
            )}
        </>
    );
};

export default ImagePreview;
