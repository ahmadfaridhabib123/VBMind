import React from 'react';
import { InlineMath } from 'react-katex';

interface LatexRendererProps {
    content: string;
    className?: string;
}

/**
 * Renders text containing LaTeX expressions wrapped in $...$
 * Uses react-katex InlineMath for proper rendering
 * Uses simple split regex: text.split(/(\$.*?\$)/g)
 */
const LatexRenderer: React.FC<LatexRendererProps> = ({
    content,
    className = '',
}) => {
    if (!content) {
        return <span className={className}></span>;
    }

    // Split by $...$ pattern, keeping the delimiters
    const parts = content.split(/(\$[^$]+\$)/g);

    // If no math found, return plain text
    if (parts.length === 1) {
        return <span className={className}>{content}</span>;
    }

    return (
        <span className={className}>
            {parts.map((part, idx) => {
                // Check if this part is wrapped in $...$
                if (part.startsWith('$') && part.endsWith('$') && part.length > 2) {
                    // Extract the math content (remove $ delimiters)
                    const mathContent = part.slice(1, -1);
                    try {
                        return (
                            <InlineMath
                                key={idx}
                                math={mathContent}
                            />
                        );
                    } catch (e) {
                        // If parsing fails, show raw text
                        return <span key={idx}>{part}</span>;
                    }
                }
                // Regular text
                return part ? <span key={idx}>{part}</span> : null;
            })}
        </span>
    );
};

/**
 * Helper function to render math text - can be used directly in JSX
 * Usage: {renderMathText("The formula is $E=mc^2$")}
 */
export const renderMathText = (text: string): React.ReactNode => {
    if (!text) return null;

    const parts = text.split(/(\$[^$]+\$)/g);

    if (parts.length === 1) {
        return text;
    }

    return (
        <>
            {parts.map((part, idx) => {
                if (part.startsWith('$') && part.endsWith('$') && part.length > 2) {
                    const mathContent = part.slice(1, -1);
                    try {
                        return <InlineMath key={idx} math={mathContent} />;
                    } catch (e) {
                        return <span key={idx}>{part}</span>;
                    }
                }
                return part ? <span key={idx}>{part}</span> : null;
            })}
        </>
    );
};

export default LatexRenderer;
