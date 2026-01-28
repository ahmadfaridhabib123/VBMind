/**
 * Cloze Parser Utility - Strict Single-Sentence Focus
 * 
 * Only displays the active sentence containing [[answer]].
 * All other text is permanently hidden.
 */

export interface ClozeParseResult {
  // The isolated active sentence
  activeSentence: string;       // Sentence containing the cloze (cleaned)
  hasLeadTruncation: boolean;   // Whether there's text before this sentence

  // Display strings
  questionDisplay: string;      // Sentence with placeholder
  correctDisplay: string;       // Sentence with answer filled in
  answer: string;

  isClozeCard: boolean;
}

/**
 * Extracts only the sentence containing the cloze pattern.
 * Uses period (.), exclamation (!), question mark (?), or newline as boundaries.
 */
function extractActiveSentence(fullContent: string, answer: string): { sentence: string; hasLeadTruncation: boolean } {
  const clozePattern = `[[${answer}]]`;
  const clozeIndex = fullContent.indexOf(clozePattern);

  if (clozeIndex === -1) {
    return { sentence: fullContent, hasLeadTruncation: false };
  }

  // Find sentence start - look backwards for sentence boundaries
  let sentenceStart = 0;
  let hasLeadTruncation = false;

  for (let i = clozeIndex - 1; i >= 0; i--) {
    const char = fullContent[i];
    if (char === '.' || char === '!' || char === '?' || char === '\n') {
      sentenceStart = i + 1;
      // Skip whitespace
      while (sentenceStart < clozeIndex && /\s/.test(fullContent[sentenceStart])) {
        sentenceStart++;
      }
      hasLeadTruncation = true;
      break;
    }
  }

  // Find sentence end - look forwards for sentence boundaries
  const clozeEnd = clozeIndex + clozePattern.length;
  let sentenceEnd = fullContent.length;

  for (let i = clozeEnd; i < fullContent.length; i++) {
    const char = fullContent[i];
    if (char === '.' || char === '!' || char === '?' || char === '\n') {
      sentenceEnd = i + 1; // Include the punctuation
      break;
    }
  }

  return {
    sentence: fullContent.substring(sentenceStart, sentenceEnd).trim(),
    hasLeadTruncation
  };
}

/**
 * Parses cloze content for Strict Single-Sentence Focus mode.
 */
export function parseClozeContent(fullContent: string, answer: string): ClozeParseResult {
  const clozePattern = `[[${answer}]]`;
  const isClozeCard = fullContent.includes(clozePattern);

  if (!isClozeCard) {
    return {
      activeSentence: fullContent,
      hasLeadTruncation: false,
      questionDisplay: fullContent,
      correctDisplay: fullContent,
      answer,
      isClozeCard: false,
    };
  }

  // Extract only the active sentence
  const { sentence, hasLeadTruncation } = extractActiveSentence(fullContent, answer);

  // Question: sentence with placeholder
  const questionDisplay = sentence.replace(clozePattern, '___');

  // Correct: sentence with answer filled in
  const correctDisplay = sentence.replace(clozePattern, answer);

  return {
    activeSentence: sentence,
    hasLeadTruncation,
    questionDisplay,
    correctDisplay,
    answer,
    isClozeCard: true,
  };
}

export interface DisplayPart {
  type: 'ellipsis' | 'text' | 'placeholder' | 'answer';
  content?: string;
}

/**
 * Get parts for Question state display
 */
export function getQuestionParts(parseResult: ClozeParseResult): DisplayPart[] {
  if (!parseResult.isClozeCard) {
    return [{ type: 'text', content: parseResult.questionDisplay }];
  }

  const parts: DisplayPart[] = [];

  if (parseResult.hasLeadTruncation) {
    parts.push({ type: 'ellipsis' });
  }

  // Split by placeholder ___
  const segments = parseResult.questionDisplay.split('___');

  if (segments[0]) {
    parts.push({ type: 'text', content: segments[0] });
  }

  parts.push({ type: 'placeholder' });

  if (segments[1]) {
    parts.push({ type: 'text', content: segments[1] });
  }

  return parts;
}

/**
 * Get parts for Correct/Answer state display
 */
export function getAnswerParts(parseResult: ClozeParseResult): DisplayPart[] {
  if (!parseResult.isClozeCard) {
    return [{ type: 'text', content: parseResult.correctDisplay }];
  }

  const parts: DisplayPart[] = [];

  if (parseResult.hasLeadTruncation) {
    parts.push({ type: 'ellipsis' });
  }

  // Find answer position in correctDisplay
  const answerIndex = parseResult.correctDisplay.indexOf(parseResult.answer);

  if (answerIndex === -1) {
    return [{ type: 'text', content: parseResult.correctDisplay }];
  }

  const beforeAnswer = parseResult.correctDisplay.substring(0, answerIndex);
  const afterAnswer = parseResult.correctDisplay.substring(answerIndex + parseResult.answer.length);

  if (beforeAnswer) {
    parts.push({ type: 'text', content: beforeAnswer });
  }

  parts.push({ type: 'answer', content: parseResult.answer });

  if (afterAnswer) {
    parts.push({ type: 'text', content: afterAnswer });
  }

  return parts;
}

/**
 * ============================================
 * NEW SYNTAX: ==answer. PARSER
 * ============================================
 * Format: "Question text ==answer."
 * The text before == is the question, text after == until . is the answer
 */

export interface EqualsSyntaxResult {
  question: string;
  answer: string;
  isEqualsSyntax: boolean;
  fullContent: string;
}

/**
 * Parses the new ==answer. syntax
 * @param content - The full line/content containing ==answer.
 * @returns Parsed question and answer, or null if not valid syntax
 * 
 * Handles:
 * - "Question ==answer." (standard with period)
 * - "Question ==answer" (fallback without period)
 */
export function parseEqualsSyntax(content: string): EqualsSyntaxResult {
  // First try: Match pattern with period: anything==answer.
  const regexWithPeriod = /^(.+?)==([^.]+)\.(.*)$/;
  const matchWithPeriod = content.match(regexWithPeriod);

  if (matchWithPeriod) {
    const question = matchWithPeriod[1].trim();
    const answer = matchWithPeriod[2].trim();
    return {
      question,
      answer,
      isEqualsSyntax: true,
      fullContent: content,
    };
  }

  // Fallback: Match pattern without period - take everything after == as answer
  const regexNoPeriod = /^(.+?)==(.+)$/;
  const matchNoPeriod = content.match(regexNoPeriod);

  if (matchNoPeriod) {
    const question = matchNoPeriod[1].trim();
    // Remove trailing period if exists, otherwise take as-is
    let answer = matchNoPeriod[2].trim();
    if (answer.endsWith('.')) {
      answer = answer.slice(0, -1).trim();
    }
    return {
      question,
      answer,
      isEqualsSyntax: true,
      fullContent: content,
    };
  }

  // No match found
  return {
    question: content,
    answer: '',
    isEqualsSyntax: false,
    fullContent: content,
  };
}

/**
 * Detects which syntax type is used in content
 * @param content - Text to analyze
 * @returns 'cloze' for [[]], 'equals' for ==, or 'none'
 */
export function detectSyntaxType(content: string): 'cloze' | 'equals' | 'none' {
  // Check for [[...]] pattern
  if (/\[\[.+?\]\]/.test(content)) {
    return 'cloze';
  }

  // Check for ==...pattern
  if (/==.+?\./.test(content)) {
    return 'equals';
  }

  return 'none';
}

/**
 * Extracts all cards from content using both syntaxes
 * Returns an array of { front, back } pairs
 */
export function extractAllCards(content: string): { front: string; back: string }[] {
  const cards: { front: string; back: string }[] = [];

  // Split content into lines/sentences for equals syntax
  const lines = content.split('\n');

  for (const line of lines) {
    const trimmedLine = line.trim();
    if (!trimmedLine) continue;

    // Check for equals syntax first (==answer.)
    const equalsResult = parseEqualsSyntax(trimmedLine);
    if (equalsResult.isEqualsSyntax) {
      cards.push({
        front: equalsResult.question,
        back: equalsResult.answer,
      });
    }
  }

  // Also extract cloze syntax [[answer]] from entire content
  const clozeRegex = /\[\[(.+?)\]\]/g;
  let match;
  while ((match = clozeRegex.exec(content)) !== null) {
    const answer = match[1].trim();
    if (answer) {
      cards.push({
        front: content, // Full content for cloze cards
        back: answer,
      });
    }
  }

  return cards;
}
