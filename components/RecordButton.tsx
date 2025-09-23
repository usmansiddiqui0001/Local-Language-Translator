import React from 'react';
import { AppStatus } from '../types';
import Icon from './Icon';
import Spinner from './Spinner';

interface RecordButtonProps {
  status: AppStatus;
  onClick: () => void;
  disabled?: boolean;
}

const RecordButton: React.FC<RecordButtonProps> = ({ status, onClick, disabled: externallyDisabled = false }) => {
  const isRecording = status === AppStatus.LISTENING;
  const isLoading = status === AppStatus.PROCESSING;
  const isDisabled = isLoading || externallyDisabled;

  const getButtonText = () => {
    if (externallyDisabled) {
      return 'Configure API Key';
    }
    switch (status) {
      case AppStatus.LISTENING:
        return 'Listening...';
      case AppStatus.PROCESSING:
        return 'Translating...';
      case AppStatus.SUCCESS:
        return 'Tap to Speak Again';
      case AppStatus.ERROR:
        return 'Try Again';
      default:
        return 'Tap to Speak';
    }
  };

  const buttonClass = `
    flex flex-col items-center justify-center 
    w-48 h-48 rounded-full 
    transition-all duration-300 ease-in-out 
    focus:outline-none focus:ring-4 focus:ring-opacity-50
    disabled:opacity-50 disabled:cursor-not-allowed
    text-white shadow-lg
    ${isRecording ? 'bg-red-500 animate-pulse shadow-red-400/50 focus:ring-red-400' : ''}
    ${isLoading || externallyDisabled ? 'bg-gray-500 shadow-gray-400/50 focus:ring-gray-400' : ''}
    ${!isRecording && !isLoading && !externallyDisabled ? 'bg-blue-600 hover:bg-blue-700 shadow-blue-500/50 focus:ring-blue-400' : ''}
  `;

  return (
    <button onClick={onClick} className={buttonClass} disabled={isDisabled}>
      <div className="w-16 h-16 mb-2">
        {isLoading ? <Spinner className="w-16 h-16" /> : 
         isRecording ? <Icon name="stop" className="w-16 h-16" /> :
         <Icon name="microphone" className="w-16 h-16" />}
      </div>
      <span className="text-lg font-semibold">{getButtonText()}</span>
    </button>
  );
};

export default RecordButton;