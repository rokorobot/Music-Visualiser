
import React from 'react';
import { PlayIcon } from './icons/PlayIcon';
import { PauseIcon } from './icons/PauseIcon';

interface PlayerControlsProps {
  isPlaying: boolean;
  onTogglePlayback: () => void;
  disabled: boolean;
}

export const PlayerControls: React.FC<PlayerControlsProps> = ({ isPlaying, onTogglePlayback, disabled }) => {
  return (
    <button
      onClick={onTogglePlayback}
      disabled={disabled}
      className="w-14 h-14 rounded-full bg-indigo-600 text-white flex items-center justify-center hover:bg-indigo-700 transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-indigo-300 disabled:bg-gray-500 disabled:cursor-not-allowed"
      aria-label={isPlaying ? 'Pause' : 'Play'}
    >
      {isPlaying ? <PauseIcon /> : <PlayIcon />}
    </button>
  );
};
