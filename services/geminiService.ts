import { GoogleGenAI, Type } from "@google/genai";

// We only initialize this if the user provides a key or it's in env
const getAI = (apiKey: string) => new GoogleGenAI({ apiKey });

export const generateCardsFromText = async (apiKey: string, text: string) => {
  if (!apiKey) throw new Error("API Key required");

  const ai = getAI(apiKey);
  
  const prompt = `
    Analyze the following text and generate 3-5 high quality flashcards for studying.
    Focus on key concepts, definitions, and important facts.
    Return the result as a JSON array of objects with 'front' (question) and 'back' (answer) properties.
    
    Text:
    ${text.substring(0, 5000)}
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            front: { type: Type.STRING },
            back: { type: Type.STRING }
          },
          required: ['front', 'back']
        }
      }
    }
  });

  return JSON.parse(response.text || '[]');
};