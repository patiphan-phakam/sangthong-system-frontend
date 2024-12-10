import React, { useEffect, useRef } from 'react';

interface AudioPlayerProps {
  src: string;
  playOnSuccess: boolean;
}

const AudioPlayer: React.FC<AudioPlayerProps> = ({ src, playOnSuccess }) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  useEffect(() => {
    if (playOnSuccess && audioRef.current) {
      audioRef.current.play().catch((error) => {
        console.error("Audio playback failed:", error);
      });
    }
  }, [playOnSuccess]);

  return (
    <div>
      <audio ref={audioRef} src={src}  />
    </div>
  );
};

export default AudioPlayer;