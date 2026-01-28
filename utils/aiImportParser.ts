import { Flashcard } from '../types';
import { createInitialCard } from './sm2';
import { parseEqualsSyntax } from './clozeParser';

export interface AIImportResult {
    success: boolean;
    cards: Flashcard[];
    error?: string;
    count: number;
}

interface RawClozeCard {
    content: string;
    tags?: string[];
}

/**
 * Sanitizes AI response by removing markdown code fences
 * Handles: ```json ... ```, ``` ... ```, extra whitespace
 */
export const sanitizeAIResponse = (raw: string): string => {
    let cleaned = raw.trim();

    // Remove markdown code fence with language specifier: ```json or ```
    cleaned = cleaned.replace(/^```(?:json)?\s*\n?/i, '');
    cleaned = cleaned.replace(/\n?```\s*$/i, '');

    return cleaned.trim();
};

/**
 * Sanitizes JSON string to fix LaTeX backslash issues
 * Converts single backslashes to double backslashes inside string values
 * Examples: \pi -> \\pi, \frac -> \\frac, etc.
 */
export const sanitizeJSON = (jsonString: string): string => {
    // Common LaTeX commands that might appear with single backslash
    const latexCommands = [
        'pi', 'alpha', 'beta', 'gamma', 'delta', 'epsilon', 'theta', 'lambda', 'mu', 'sigma', 'omega',
        'Pi', 'Alpha', 'Beta', 'Gamma', 'Delta', 'Epsilon', 'Theta', 'Lambda', 'Mu', 'Sigma', 'Omega',
        'frac', 'sqrt', 'sum', 'int', 'prod', 'lim', 'infty', 'partial', 'nabla',
        'sin', 'cos', 'tan', 'log', 'ln', 'exp',
        'cdot', 'times', 'div', 'pm', 'mp', 'leq', 'geq', 'neq', 'approx',
        'left', 'right', 'big', 'Big', 'bigg', 'Bigg',
        'text', 'mathrm', 'mathbf', 'mathit', 'mathbb', 'mathcal',
        'begin', 'end', 'array', 'matrix', 'pmatrix', 'bmatrix',
        'over', 'underline', 'overline', 'hat', 'bar', 'vec', 'dot',
        '^', '_', '{', '}', ' ', 'n', 't', 'r' // Also handle control chars that might be escaped
    ];

    // Replace single backslashes before LaTeX commands with double backslashes
    // But only inside string values (between quotes)
    let result = jsonString;

    // Process the string to find content inside quotes and escape backslashes there
    // This regex finds strings and fixes backslashes within them
    result = result.replace(/"(?:[^"\\]|\\.)*"/g, (match) => {
        // Inside the string, find single backslashes not followed by another backslash
        // and convert them to double backslashes
        let fixed = match;

        // Replace single backslash not already doubled
        // Pattern: backslash not preceded or followed by another backslash
        for (const cmd of latexCommands) {
            // Escape special regex chars in cmd
            const escapedCmd = cmd.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            // Match single backslash followed by the command (not already escaped as \\)
            const pattern = new RegExp(`(?<!\\\\)\\\\${escapedCmd}`, 'g');
            fixed = fixed.replace(pattern, `\\\\${cmd}`);
        }

        return fixed;
    });

    return result;
};

/**
 * Validates that an object has the required fields for a card using new == syntax
 */
const isValidCard = (obj: unknown): obj is RawClozeCard => {
    if (typeof obj !== 'object' || obj === null) return false;
    const card = obj as Record<string, unknown>;
    // Support both old [[]] syntax and new == syntax
    return typeof card.content === 'string' &&
        (card.content.includes('==') || card.content.includes('[['));
};

/**
 * Processes AI-generated JSON into Flashcard objects
 * Handles sanitization, validation, and SM-2 initialization
 * Supports both ==answer. syntax and [[answer]] syntax
 */
export const processAIJSON = (input: string): AIImportResult => {
    // Step 1: Sanitize markdown wrappers
    const sanitized = sanitizeAIResponse(input);

    // Step 2: Sanitize JSON to fix LaTeX backslashes
    const sanitizedJSON = sanitizeJSON(sanitized);

    // Step 3: Parse JSON
    let parsed: unknown;
    try {
        parsed = JSON.parse(sanitizedJSON);
    } catch (e) {
        return {
            success: false,
            cards: [],
            error: 'Format salah, pastikan menyalin seluruh kode JSON dari AI.',
            count: 0
        };
    }

    // Step 3: Validate array structure
    if (!Array.isArray(parsed)) {
        return {
            success: false,
            cards: [],
            error: 'Format salah, JSON harus berupa array.',
            count: 0
        };
    }

    if (parsed.length === 0) {
        return {
            success: false,
            cards: [],
            error: 'Array kosong, tidak ada kartu untuk diimport.',
            count: 0
        };
    }

    // Step 4: Validate and map each item
    const cards: Flashcard[] = [];
    const invalidIndices: number[] = [];

    for (let i = 0; i < parsed.length; i++) {
        const item = parsed[i];

        if (!isValidCard(item)) {
            invalidIndices.push(i + 1);
            continue;
        }

        // Extract tags (ensure it's a string array)
        const tags: string[] = Array.isArray(item.tags)
            ? item.tags.filter((t): t is string => typeof t === 'string')
            : [];

        let question = '';
        let answer = '';

        // Try new ==answer. syntax first
        const equalsResult = parseEqualsSyntax(item.content);
        if (equalsResult.isEqualsSyntax && equalsResult.answer) {
            question = equalsResult.question;
            answer = equalsResult.answer;
        } else {
            // Fallback to old [[answer]] syntax
            const clozeMatch = item.content.match(/\[\[(.+?)\]\]/);
            if (clozeMatch) {
                answer = clozeMatch[1];
                question = item.content; // Full content for cloze cards
            }
        }

        if (!answer) {
            invalidIndices.push(i + 1);
            continue;
        }

        // Create card using existing SM-2 utility
        const card = createInitialCard(question, answer, undefined, undefined, tags);
        cards.push(card);
    }

    // Step 5: Return result
    if (cards.length === 0) {
        return {
            success: false,
            cards: [],
            error: `Format kartu tidak valid. Pastikan setiap kartu memiliki field "content" dengan pattern ==jawaban. atau [[jawaban]].`,
            count: 0
        };
    }

    if (invalidIndices.length > 0) {
        return {
            success: true,
            cards,
            error: `${cards.length} kartu berhasil diimport. ${invalidIndices.length} item dilewati karena format tidak valid.`,
            count: cards.length
        };
    }

    return {
        success: true,
        cards,
        count: cards.length
    };
};

