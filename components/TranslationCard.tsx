
import React from 'react';
import Icon from './Icon';

interface TranslationCardProps {
  language: string;
  text: string | null;
  onSpeak: () => void;
  isLoading: boolean;
}

const TranslationCard: React.FC<TranslationCardProps> = ({ language, text, onSpeak, isLoading }) => {
  return (
    <div className="w-full bg-white/10 backdrop-blur-sm rounded-2xl shadow-lg p-6 text-white border border-white/20">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-xl font-bold text-white/90">{language}</h3>
        {text && (
          <button 
            onClick={onSpeak}
            className="p-2 rounded-full hover:bg-white/20 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-white/50"
            aria-label={`Speak ${language} translation`}
          >
            <Icon name="speaker" className="w-6 h-6" />
          </button>
        )}
      </div>
      <div className="min-h-[100px] text-lg text-white/90">
        {isLoading ? (
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-white/50 rounded-full animate-pulse"></div>
            <div className="w-3 h-3 bg-white/50 rounded-full animate-pulse" style={{ animationDelay: '0.2s' }}></div>
            <div className="w-3 h-3 bg-white/50 rounded-full animate-pulse" style={{ animationDelay: '0.4s' }}></div>
          </div>
        ) : (
          text || <span className="text-white/50">Translation will appear here...</span>
        )}
      </div>
    </div>
  );
};

export default TranslationCard;
