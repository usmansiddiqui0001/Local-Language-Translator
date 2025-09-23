import React, { useState, useEffect, useRef, useCallback } from 'react';
import { AppStatus, Language } from './types';
import { translateText } from './services/geminiService';
import RecordButton from './components/RecordButton';
import TranslationCard from './components/TranslationCard';
import { allLanguages } from './languages';

// FIX: Define an interface for the SpeechRecognition API to provide type safety
// and resolve "Cannot find name 'SpeechRecognition'" error.
interface ISpeechRecognition {
  continuous: boolean;
  lang: string;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  onresult: (event: { results: Array<Array<{ transcript: string }>> }) => void;
  onerror: (event: { error: string }) => void;
  onend: () => void;
}


// --- Component for Language Selection ---
interface LanguageSelectorProps {
  supportedLanguages: Language[];
  selectedLanguages: Language[];
  onChange: (language: Language) => void;
}

const LanguageSelector: React.FC<LanguageSelectorProps> = ({ supportedLanguages, selectedLanguages, onChange }) => {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredLanguages = supportedLanguages.filter(lang =>
    lang.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="w-full max-w-4xl bg-white/10 backdrop-blur-sm rounded-2xl shadow-lg p-6 mb-12 border border-white/20">
      <h2 className="text-xl font-bold text-white/90 mb-4 text-center">Select Target Languages to Translate To</h2>
      <div className="mb-4">
        <input
          type="text"
          placeholder="Search for a language..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full px-4 py-2 rounded-lg bg-black/20 text-white placeholder-white/50 border border-white/30 focus:outline-none focus:ring-2 focus:ring-blue-400"
        />
      </div>
      <div className="max-h-60 overflow-y-auto flex flex-wrap justify-center gap-3 p-2">
        {filteredLanguages.map((lang) => {
          const isSelected = selectedLanguages.some(selected => selected.code === lang.code);
          return (
            <button
              key={lang.code}
              onClick={() => onChange(lang)}
              className={`px-4 py-2 rounded-full text-sm font-semibold transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-blue-900 focus:ring-white
                ${isSelected ? 'bg-green-500 text-white shadow-lg shadow-green-500/30' : 'bg-white/20 text-white/80 hover:bg-white/30'}
              `}
              aria-pressed={isSelected}
            >
              {lang.name}
            </button>
          );
        })}
      </div>
    </div>
  );
};
// ------------------------------------

// --- Component for API Key Instructions ---
const ApiKeyBanner = () => (
    <div className="w-full max-w-4xl bg-yellow-100 border-l-4 border-yellow-500 text-yellow-800 p-6 rounded-lg shadow-lg mb-12" role="alert">
      <h2 className="font-bold text-xl mb-2">एक्शन आवश्यक: API Key कॉन्फ़िगर करें</h2>
      <p className="mt-2 text-yellow-900">
        ट्रांसलेशन सेवा ऑफ़लाइन है क्योंकि Google Gemini API Key नहीं मिली है। इसे ठीक करने के लिए, कृपया अपने Vercel प्रोजेक्ट सेटिंग्स में ये कदम उठाएँ:
      </p>
      <ol className="list-decimal list-inside mt-3 space-y-2 text-yellow-900">
        <li>अपने Vercel प्रोजेक्ट की <strong>Settings &gt; Environment Variables</strong> पर जाएँ।</li>
        <li>एक नया वेरिएबल बनाएँ।</li>
        <li>नाम (Name) को <code className="bg-yellow-200 text-yellow-900 font-mono px-2 py-1 rounded">VITE_API_KEY</code> पर सेट करें।</li>
        <li>मान (Value) में अपनी Google Gemini API key पेस्ट करें।</li>
        <li className="font-semibold"><strong>Save</strong> करें और अपने प्रोजेक्ट को <strong>Redeploy</strong> करें। यह सबसे ज़रूरी कदम है।</li>
      </ol>

      <div className="mt-6 border-t border-yellow-300 pt-4">
        <h3 className="font-bold text-lg mb-2 text-yellow-900">वेरिएबल बनाने का ऑप्शन कहाँ मिलेगा?</h3>
        <p className="text-sm text-yellow-900 mb-4">नीचे दी गई तस्वीर देखें। आपको Vercel में ऐसी ही स्क्रीन दिखेगी।</p>
        <div className="bg-white/80 p-4 rounded-lg border border-gray-300 shadow-inner">
            <div className="flex items-center mb-4">
                <div className="flex-1">
                    <p className="text-gray-600 text-sm">Project</p>
                    <p className="text-black font-bold text-lg">your-project-name</p>
                </div>
                <div className="flex space-x-2">
                    <span className="bg-gray-200 text-gray-700 text-sm px-3 py-1 rounded-md">Overview</span>
                    <span className="bg-blue-100 text-blue-800 text-sm font-semibold px-3 py-1 rounded-md border border-blue-300">Settings</span>
                </div>
            </div>

            <div className="flex flex-col md:flex-row">
                <div className="w-full md:w-1/4 pr-4 mb-4 md:mb-0 md:border-r md:border-gray-200">
                    <ul className="space-y-2 text-sm">
                        <li className="text-gray-500">General</li>
                        <li className="text-gray-500">Domains</li>
                        <li className="bg-blue-50 text-blue-700 font-semibold p-2 rounded-md -ml-2">Environment Variables</li>
                        <li className="text-gray-500">Integrations</li>
                    </ul>
                </div>

                <div className="w-full md:w-3/4 md:pl-4">
                    <h4 className="font-bold text-gray-800 mb-3">Environment Variables</h4>
                    <p className="text-sm text-gray-600 mb-4">ये वेरिएबल्स आपके डिप्लॉयमेंट में उपलब्ध होंगे।</p>
                    
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
                        <div className="col-span-3 md:col-span-1">
                            <label className="block text-sm font-medium text-gray-700">Name</label>
                            <div className="mt-1 relative rounded-md shadow-sm">
                                <input type="text" readOnly value="VITE_API_KEY" className="block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50 text-gray-900"/>
                                <div className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center font-bold text-sm">1</div>
                            </div>
                        </div>
                        <div className="col-span-3 md:col-span-1">
                            <label className="block text-sm font-medium text-gray-700">Value</label>
                             <div className="mt-1 relative rounded-md shadow-sm">
                                <input type="text" readOnly value="आपकी API Key यहाँ पेस्ट करें" className="block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50 text-gray-900" />
                                <div className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center font-bold text-sm">2</div>
                            </div>
                        </div>
                        <div className="col-span-3 md:col-span-1">
                             <div className="mt-1 relative">
                                <button className="w-full bg-black text-white px-4 py-2 rounded-md font-semibold">Save</button>
                                <div className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center font-bold text-sm">3</div>
                            </div>
                        </div>
                    </div>
                    <p className="text-xs text-gray-500 mt-2">
                        <span className="font-bold text-red-500">①</span> नाम में <code className="text-xs">VITE_API_KEY</code> डालें। <br/>
                        <span className="font-bold text-red-500">②</span> वैल्यू में अपनी Key पेस्ट करें। <br/>
                        <span className="font-bold text-red-500">③</span> 'Save' बटन पर क्लिक करें।
                    </p>
                </div>
            </div>
        </div>
      </div>
    </div>
);

const ApiKeyErrorBanner = () => (
    <div className="w-full max-w-4xl bg-red-100 border-l-4 border-red-500 text-red-800 p-6 rounded-lg shadow-lg mb-12" role="alert">
      <h2 className="font-bold text-xl mb-2">समस्या: API Key काम नहीं कर रही है</h2>
      <p className="mt-2 text-red-900">
        ऐसा लगता है कि आपने API Key सेट कर दी है, लेकिन यह अमान्य है या सर्वर द्वारा अस्वीकार कर दी गई है। कृपया इन समाधानों को आजमाएँ:
      </p>
      <ol className="list-decimal list-inside mt-3 space-y-2 text-red-900">
        <li><strong>Key की जाँच करें:</strong> सुनिश्चित करें कि आपने Google AI Studio से API Key को सही-सही कॉपी किया है, बिना किसी अतिरिक्त स्पेस के।</li>
        <li className="font-semibold"><strong>Vercel को Redeploy करें:</strong> Vercel में Key सेव करने के बाद, अपने प्रोजेक्ट को <strong>Redeploy</strong> करना <strong>अनिवार्य</strong> है। यह सबसे आम गलती है। Vercel में 'Deployments' टैब पर जाएँ और 'Redeploy' पर क्लिक करें।</li>
        <li><strong>नई Key बनाएँ:</strong> अगर समस्या बनी रहती है, तो Google AI Studio पर जाकर एक बिल्कुल नई API Key बनाएँ और उसे Vercel में अपडेट करें।</li>
      </ol>
    </div>
);
// ------------------------------------

const App: React.FC = () => {
  const [status, setStatus] = useState<AppStatus>(AppStatus.IDLE);
  const [originalText, setOriginalText] = useState<string | null>(null);
  const [translations, setTranslations] = useState<{ [key: string]: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [apiKeyError, setApiKeyError] = useState<boolean>(false);

  const initialEnglish = allLanguages.find(lang => lang.name === 'English');
  const initialHindi = allLanguages.find(lang => lang.name === 'Hindi');
  const initialSelection = [initialEnglish, initialHindi].filter((l): l is Language => l !== undefined);

  const [targetLanguages, setTargetLanguages] = useState<Language[]>(initialSelection);

  const recognitionRef = useRef<ISpeechRecognition | null>(null);
  const isApiKeySet = !!process.env.VITE_API_KEY;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    
    const SpeechRecognition: (new () => ISpeechRecognition) | undefined =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setError("Speech recognition not supported in this browser.");
      return;
    }
    
    const recognition: ISpeechRecognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setOriginalText(transcript);
      setStatus(AppStatus.PROCESSING);
    };

    recognition.onerror = (event) => {
      setError(`Speech recognition error: ${event.error}`);
      setStatus(AppStatus.ERROR);
    };
    
    recognition.onend = () => {
        if (status === AppStatus.LISTENING) {
            setStatus(AppStatus.IDLE);
        }
    };

    recognitionRef.current = recognition;
  }, [status]);
  
  const processTranslation = useCallback(async () => {
    if (!originalText || targetLanguages.length === 0) return;
    
    setError(null);
    setApiKeyError(false);
    try {
        const languageNames = targetLanguages.map(lang => lang.name);
        const result = await translateText(originalText, languageNames);
        setTranslations(result);
        setStatus(AppStatus.SUCCESS);
    } catch (err) {
        const errorMessage = err instanceof Error ? err.message : "An unknown error occurred.";
        if (errorMessage.startsWith("API_KEY_INVALID")) {
            setApiKeyError(true);
            setError("Your API Key is not working. Please check the instructions above.");
        } else {
            setError(errorMessage);
        }
        setStatus(AppStatus.ERROR);
    }
  }, [originalText, targetLanguages]);

  useEffect(() => {
    if (status === AppStatus.PROCESSING) {
      processTranslation();
    }
  }, [status, processTranslation]);


  const handleRecordClick = () => {
    if (!recognitionRef.current || !isApiKeySet) return;

    if (targetLanguages.length === 0) {
      setError("Please select at least one target language.");
      return;
    }
    
    if (status === AppStatus.LISTENING) {
      recognitionRef.current.stop();
      setStatus(AppStatus.IDLE);
    } else {
      setOriginalText(null);
      setTranslations(null);
      setError(null);
      setApiKeyError(false);
      setStatus(AppStatus.LISTENING);
      recognitionRef.current.start();
    }
  };

  const speakText = (text: string, lang: string) => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    window.speechSynthesis.speak(utterance);
  };

  const handleLanguageChange = (language: Language) => {
    setTargetLanguages(prev => {
        const isSelected = prev.some(l => l.code === language.code);
        if (isSelected) {
            return prev.filter(l => l.code !== language.code);
        } else {
            return [...prev, language];
        }
    });
  };

  const getGridColsClass = () => {
    const count = targetLanguages.length;
    if (count <= 1) return 'md:grid-cols-1';
    if (count === 2) return 'md:grid-cols-2';
    return 'md:grid-cols-3';
  };
  
  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-blue-900 via-purple-900 to-indigo-900 text-white font-sans">
      <main className="container mx-auto px-4 py-8 flex flex-col items-center justify-start min-h-screen">
        <header className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight">Local Language Translator</h1>
          <p className="mt-4 text-lg md:text-xl text-white/70 max-w-2xl">
            Speak in your dialect, and let us bridge the language gap.
          </p>
        </header>

        {!isApiKeySet && <ApiKeyBanner />}
        {isApiKeySet && apiKeyError && <ApiKeyErrorBanner />}

        <div className="mb-12">
          <RecordButton status={status} onClick={handleRecordClick} disabled={!isApiKeySet} />
        </div>

        <LanguageSelector 
          supportedLanguages={allLanguages}
          selectedLanguages={targetLanguages}
          onChange={handleLanguageChange}
        />

        {error && !apiKeyError && <p className="text-red-400 bg-red-900/50 p-3 rounded-lg mb-8 text-center">{error}</p>}
        
        {originalText && (
          <div className="w-full max-w-3xl mb-8 text-center">
            <h2 className="text-white/60 mb-2">You said:</h2>
            <p className="text-2xl italic">"{originalText}"</p>
          </div>
        )}

        <div className={`w-full max-w-6xl grid grid-cols-1 gap-8 ${getGridColsClass()}`}>
          {targetLanguages.map(lang => (
            <TranslationCard
              key={lang.code}
              language={lang.name === 'Hindi' ? 'Hindi (हिन्दी)' : lang.name}
              text={translations?.[lang.name.toLowerCase()] ?? null}
              isLoading={status === AppStatus.PROCESSING && !translations}
              onSpeak={() => translations && translations[lang.name.toLowerCase()] && speakText(translations[lang.name.toLowerCase()], lang.code)}
            />
          ))}
        </div>
        
        <footer className="text-center text-white/50 mt-12 pb-8">
            <p>Powered by Google Gemini & Web Speech API</p>
        </footer>
      </main>
    </div>
  );
};

export default App;