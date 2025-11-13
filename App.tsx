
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
              <MemoizedVisualizer analyserNode={analyserNode} type={visualizationType} />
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

          <div className="mt-6 grid grid-cols-1 md:grid-cols-3 items-center gap-4">
            <div className="flex justify-center md:justify-start">
              <FileUpload onFileChange={handleFileChange} disabled={isLoading} />
            </div>
            
            <div className="flex items-center justify-center gap-4">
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
                </div>
              </div>
            </div>

            <div className="text-center md:text-right">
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
