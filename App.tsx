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

const App: React.FC = () => {
  const [status, setStatus] = useState<AppStatus>(AppStatus.IDLE);
  const [originalText, setOriginalText] = useState<string | null>(null);
  const [translations, setTranslations] = useState<{ [key: string]: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const initialEnglish = allLanguages.find(lang => lang.name === 'English');
  const initialHindi = allLanguages.find(lang => lang.name === 'Hindi');
  const initialSelection = [initialEnglish, initialHindi].filter((l): l is Language => l !== undefined);

  const [targetLanguages, setTargetLanguages] = useState<Language[]>(initialSelection);

  const recognitionRef = useRef<ISpeechRecognition | null>(null);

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
    try {
        const languageNames = targetLanguages.map(lang => lang.name);
        const result = await translateText(originalText, languageNames);
        setTranslations(result);
        setStatus(AppStatus.SUCCESS);
    } catch (err) {
        setError(err instanceof Error ? err.message : "An unknown error occurred.");
        setStatus(AppStatus.ERROR);
    }
  }, [originalText, targetLanguages]);

  useEffect(() => {
    if (status === AppStatus.PROCESSING) {
      processTranslation();
    }
  }, [status, processTranslation]);


  const handleRecordClick = () => {
    if (!recognitionRef.current) return;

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

        <div className="mb-12">
          <RecordButton status={status} onClick={handleRecordClick} />
        </div>

        <LanguageSelector 
          supportedLanguages={allLanguages}
          selectedLanguages={targetLanguages}
          onChange={handleLanguageChange}
        />

        {error && <p className="text-red-400 bg-red-900/50 p-3 rounded-lg mb-8 text-center">{error}</p>}
        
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
