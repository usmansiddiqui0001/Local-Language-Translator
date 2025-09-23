import { GoogleGenAI, Type } from "@google/genai";

// Lazily initialize to let the app load even if the API key is missing.
let ai: GoogleGenAI | null = null;

const getAiClient = (): GoogleGenAI => {
  if (ai) {
    return ai;
  }
  // FIX: In client-side code on Vercel, environment variables must be prefixed
  // with VITE_ (or another framework-specific prefix like NEXT_PUBLIC_) to be exposed to the browser.
  const apiKey = process.env.VITE_API_KEY;

  if (!apiKey) {
    throw new Error("API_KEY environment variable is not set. Please configure VITE_API_KEY in your deployment settings.");
  }
  ai = new GoogleGenAI({ apiKey });
  return ai;
}

export const translateText = async (text: string, languages: string[]): Promise<{ [key: string]: string }> => {
  try {
    const gemini = getAiClient(); // Initialize and check key here

    const properties: { [key: string]: { type: Type; description: string } } = {};
    languages.forEach(lang => {
      properties[lang.toLowerCase()] = {
        type: Type.STRING,
        description: `The translated text in ${lang}.`,
      };
    });

    const translationSchema = {
      type: Type.OBJECT,
      properties,
      required: languages.map(lang => lang.toLowerCase()),
    };

    const prompt = `You are an expert translator specializing in world languages and particularly Indian dialects. A user will provide a text which could be in any local Indian language, dialect, or even Hinglish (a mix of Hindi and English). Your task is to accurately translate this text into the following languages: ${languages.join(', ')}. Provide the output as a JSON object where keys are the language names in lowercase (e.g., "english", "hindi"). Do not add any extra explanations or text outside of the JSON object. For example, if the input is 'kaisa hai?' and the target languages are English and French, the output should be {"english": "How are you?", "french": "Comment ça va ?"}. Now, translate the following text: "${text}"`;
    
    const response = await gemini.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: translationSchema,
      }
    });

    const jsonString = response.text.trim();
    const parsed = JSON.parse(jsonString);

    if (parsed && typeof parsed === 'object') {
        const missingLang = languages.find(lang => typeof parsed[lang.toLowerCase()] !== 'string');
        if (missingLang) {
            throw new Error(`API response missing translation for: ${missingLang}`);
        }
        return parsed;
    } else {
        throw new Error("Invalid translation format from API.");
    }
  } catch (error) {
    console.error("Error translating text:", error);
    if (error instanceof Error) {
        // Check for specific API key-related error messages from Google's API
        const lowerCaseError = error.message.toLowerCase();
        if (lowerCaseError.includes('api key not valid') || lowerCaseError.includes('permission denied') || lowerCaseError.includes('api_key_invalid')) {
             throw new Error("API_KEY_INVALID: The provided API key is not valid or has been rejected by the server.");
        }
        throw error;
    }
    throw new Error("Failed to get translation from the AI model.");
  }
};