
import { useState, useRef, useCallback } from 'react';

export const useAudioAnalyzer = () => {
  const [isPlaying, setIsPlaying] = useState(false);
  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null);
  const analyserNodeRef = useRef<AnalyserNode | null>(null);
  const audioBufferRef = useRef<AudioBuffer | null>(null);

  const createAudioGraph = useCallback(() => {
    if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    const audioContext = audioContextRef.current;

    if (!analyserNodeRef.current) {
        analyserNodeRef.current = audioContext.createAnalyser();
        analyserNodeRef.current.fftSize = 256;
    }
    const analyserNode = analyserNodeRef.current;

    if (sourceNodeRef.current) {
      sourceNodeRef.current.disconnect();
    }
    
    const sourceNode = audioContext.createBufferSource();
    sourceNode.buffer = audioBufferRef.current;
    
    sourceNode.connect(analyserNode);
    analyserNode.connect(audioContext.destination);

    sourceNode.onended = () => {
        setIsPlaying(false);
    };

    sourceNodeRef.current = sourceNode;
  }, []);

  const loadAudio = useCallback(async (arrayBuffer: ArrayBuffer) => {
    if (isPlaying) {
        pause();
    }
    if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    const audioContext = audioContextRef.current;

    return new Promise<void>((resolve, reject) => {
      audioContext.decodeAudioData(arrayBuffer,
        (buffer) => {
          audioBufferRef.current = buffer;
          createAudioGraph();
          resolve();
        },
        (error) => {
          console.error("Error decoding audio data:", error);
          reject(error);
        }
      );
    });
  }, [createAudioGraph, isPlaying]);

  const play = useCallback(() => {
    if (audioBufferRef.current && audioContextRef.current) {
      if (audioContextRef.current.state === 'suspended') {
        audioContextRef.current.resume();
      }
      createAudioGraph(); // Re-create the source node to play again
      sourceNodeRef.current?.start(0);
      setIsPlaying(true);
    }
  }, [createAudioGraph]);

  const pause = useCallback(() => {
    if (sourceNodeRef.current && isPlaying) {
      sourceNodeRef.current.stop(); // stop() is permanent, a new source node will be needed to play again
      setIsPlaying(false);
    }
  }, [isPlaying]);

  return {
    analyserNode: analyserNodeRef.current,
    isPlaying,
    play,
    pause,
    loadAudio,
  };
};
