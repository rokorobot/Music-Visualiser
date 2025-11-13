
import React, { useState, useCallback } from 'react';
import { useAudioAnalyzer } from './hooks/useAudioAnalyzer';
import { Visualizer } from './components/Visualizer';
import { FileUpload } from './components/FileUpload';
import { PlayerControls } from './components/PlayerControls';
import type { VisualizationType } from './types';

const App: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [visualizationType, setVisualizationType] = useState<VisualizationType>('particles');
  const [sensitivity, setSensitivity] = useState(1.0);

  const {
    analyserNode,
    isPlaying,
    play,
    pause,
    loadAudio,
  } = useAudioAnalyzer();

  const handleFileChange = useCallback(async (selectedFile: File | null) => {
    if (selectedFile) {
      if (selectedFile.type !== 'audio/mpeg') {
        setError('Please upload a valid MP3 file.');
        return;
      }

      setError(null);
      setFile(selectedFile);
      setFileName(selectedFile.name);
      setIsLoading(true);

      try {
        const arrayBuffer = await selectedFile.arrayBuffer();
        await loadAudio(arrayBuffer);
      } catch (err) {
        console.error('Error processing audio file:', err);
        setError('Could not process the audio file. It might be corrupted.');
        setFile(null);
        setFileName('');
      } finally {
        setIsLoading(false);
      }
    }
  }, [loadAudio]);

  const togglePlayback = () => {
    if (isPlaying) {
      pause();
    } else {
      play();
    }
  };

  const SENSITIVITY_STEP = 0.1;
  const MIN_SENSITIVITY = 0.1;
  const MAX_SENSITIVITY = 3.0;

  const handleSensitivityChange = (direction: 'increase' | 'decrease') => {
      setSensitivity(prev => {
          let newValue = direction === 'increase' ? prev + SENSITIVITY_STEP : prev - SENSITIVITY_STEP;
          newValue = Math.max(MIN_SENSITIVITY, Math.min(MAX_SENSITIVITY, newValue));
          return parseFloat(newValue.toFixed(2));
      });
  };

  const MemoizedVisualizer = React.memo(Visualizer);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-900 to-indigo-900 flex flex-col items-center justify-center p-4 selection:bg-indigo-500 selection:text-white">
      <div className="w-full max-w-4xl mx-auto bg-gray-800/50 backdrop-blur-xl rounded-2xl shadow-2xl shadow-indigo-500/10 overflow-hidden ring-1 ring-white/10">
        <header className="p-6 border-b border-white/10">
          <h1 className="text-2xl md:text-3xl font-bold text-center text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-pink-500">
            Reflexive Music Visualizer
          </h1>
          <p className="text-center text-gray-400 mt-2">
            Upload an MP3 and watch your music come to life.
          </p>
        </header>
        
        <main className="p-6">
          <div className="aspect-video bg-black rounded-lg relative overflow-hidden ring-1 ring-white/10">
            {analyserNode ? (
              <MemoizedVisualizer analyserNode={analyserNode} type={visualizationType} sensitivity={sensitivity} />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center">
                <p className="text-gray-500">
                  {isLoading ? 'Processing Audio...' : 'Upload an MP3 file to begin'}
                </p>
              </div>
            )}
            {isLoading && (
              <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                <div className="w-12 h-12 border-4 border-indigo-400 border-t-transparent rounded-full animate-spin"></div>
              </div>
            )}
          </div>
          
          {error && (
            <div className="mt-4 text-center text-red-400 bg-red-900/50 p-3 rounded-md">
              {error}
            </div>
          )}

          <div className="mt-6 flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex-shrink-0">
              <FileUpload onFileChange={handleFileChange} disabled={isLoading} />
            </div>
            
            <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-4">
              {file && (
                <PlayerControls
                  isPlaying={isPlaying}
                  onTogglePlayback={togglePlayback}
                  disabled={!analyserNode || isLoading}
                />
              )}
              <div className="flex items-center gap-2">
                <span className="text-gray-400 text-sm">Style:</span>
                <div className="bg-gray-700/50 rounded-md p-1 flex gap-1">
                   <button
                      onClick={() => setVisualizationType('particles')}
                      className={`px-3 py-1 rounded text-sm transition-colors ${visualizationType === 'particles' ? 'bg-indigo-600 text-white' : 'hover:bg-gray-600/50 text-gray-300'}`}
                    >
                      Particles
                    </button>
                  <button
                    onClick={() => setVisualizationType('bars')}
                    className={`px-3 py-1 rounded text-sm transition-colors ${visualizationType === 'bars' ? 'bg-indigo-600 text-white' : 'hover:bg-gray-600/50 text-gray-300'}`}
                  >
                    Bars
                  </button>
                   <button
                    onClick={() => setVisualizationType('wave')}
                    className={`px-3 py-1 rounded text-sm transition-colors ${visualizationType === 'wave' ? 'bg-indigo-600 text-white' : 'hover:bg-gray-600/50 text-gray-300'}`}
                  >
                    Wave
                  </button>
                  <button
                    onClick={() => setVisualizationType('circular')}
                    className={`px-3 py-1 rounded text-sm transition-colors ${visualizationType === 'circular' ? 'bg-indigo-600 text-white' : 'hover:bg-gray-600/50 text-gray-300'}`}
                  >
                    Circle
                  </button>
                  <button
                    onClick={() => setVisualizationType('line')}
                    className={`px-3 py-1 rounded text-sm transition-colors ${visualizationType === 'line' ? 'bg-indigo-600 text-white' : 'hover:bg-gray-600/50 text-gray-300'}`}
                  >
                    Line
                  </button>
                  <button
                    onClick={() => setVisualizationType('geometric')}
                    className={`px-3 py-1 rounded text-sm transition-colors ${visualizationType === 'geometric' ? 'bg-indigo-600 text-white' : 'hover:bg-gray-600/50 text-gray-300'}`}
                  >
                    Geometric
                  </button>
                </div>
              </div>
              {analyserNode && (
                <div className="flex items-center gap-2">
                  <span className="text-gray-400 text-sm">Sensitivity:</span>
                   <div className="bg-gray-700/50 rounded-md p-1 flex items-center gap-1">
                      <button
                          onClick={() => handleSensitivityChange('decrease')}
                          disabled={sensitivity <= MIN_SENSITIVITY}
                          className="px-2 py-1 rounded text-sm font-bold transition-colors hover:bg-gray-600/50 text-gray-300 disabled:opacity-50 disabled:cursor-not-allowed"
                          aria-label="Decrease sensitivity"
                      >
                        -
                      </button>
                      <span className="text-sm font-mono w-8 text-center text-indigo-300">{sensitivity.toFixed(1)}</span>
                      <button
                          onClick={() => handleSensitivityChange('increase')}
                          disabled={sensitivity >= MAX_SENSITIVITY}
                          className="px-2 py-1 rounded text-sm font-bold transition-colors hover:bg-gray-600/50 text-gray-300 disabled:opacity-50 disabled:cursor-not-allowed"
                          aria-label="Increase sensitivity"
                      >
                        +
                      </button>
                   </div>
                </div>
              )}
            </div>

            <div className="flex-shrink-0 text-center md:text-right w-full md:w-auto md:max-w-xs">
              <p className="text-gray-400 truncate text-sm" title={fileName}>
                {fileName || 'No file selected'}
              </p>
            </div>
          </div>
        </main>
      </div>
      <footer className="text-center mt-8 text-gray-500 text-sm">
        <p>Powered by React, Tailwind CSS, and the Web Audio API.</p>
      </footer>
    </div>
  );
};

export default App;
