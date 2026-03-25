/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, SkipForward, SkipBack, Volume2, VolumeX, RefreshCw } from 'lucide-react';
import { motion } from 'motion/react';

// --- Types ---
type Point = { x: number; y: number };
type Track = { title: string; artist: string; url: string };

// --- Constants ---
const GRID_SIZE = 20;
const INITIAL_SNAKE: Point[] = [{ x: 10, y: 10 }, { x: 10, y: 11 }, { x: 10, y: 12 }];
const INITIAL_DIRECTION: Point = { x: 0, y: -1 };
const GAME_SPEED = 120;

const TRACKS: Track[] = [
  { title: "Neon Dreams", artist: "AI Synth", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3" },
  { title: "Cybernetic Pulse", artist: "AI Synth", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3" },
  { title: "Digital Horizon", artist: "AI Synth", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3" },
];

export default function App() {
  // --- Music Player State ---
  const [currentTrackIdx, setCurrentTrackIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.5);
  const [isMuted, setIsMuted] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  // --- Snake Game State ---
  const [snake, setSnake] = useState<Point[]>(INITIAL_SNAKE);
  const [direction, setDirection] = useState<Point>(INITIAL_DIRECTION);
  const [food, setFood] = useState<Point>({ x: 5, y: 5 });
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [isGamePaused, setIsGamePaused] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);

  const directionRef = useRef(direction);
  const lastMoveDirectionRef = useRef(direction);
  
  // --- Music Player Logic ---
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume;
    }
  }, [volume, isMuted]);

  useEffect(() => {
    if (isPlaying) {
      audioRef.current?.play().catch(e => console.error("Audio play failed:", e));
    } else {
      audioRef.current?.pause();
    }
  }, [isPlaying, currentTrackIdx]);

  const togglePlay = () => setIsPlaying(!isPlaying);
  
  const nextTrack = () => {
    setCurrentTrackIdx((prev) => (prev + 1) % TRACKS.length);
    setIsPlaying(true);
  };
  
  const prevTrack = () => {
    setCurrentTrackIdx((prev) => (prev - 1 + TRACKS.length) % TRACKS.length);
    setIsPlaying(true);
  };

  // --- Snake Game Logic ---
  const generateFood = (currentSnake: Point[]): Point => {
    let newFood: Point = { x: 0, y: 0 };
    let isOccupied = true;
    while (isOccupied) {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE),
      };
      // eslint-disable-next-line no-loop-func
      isOccupied = currentSnake.some(segment => segment.x === newFood.x && segment.y === newFood.y);
    }
    return newFood;
  };

  const resetGame = () => {
    setSnake(INITIAL_SNAKE);
    setDirection(INITIAL_DIRECTION);
    directionRef.current = INITIAL_DIRECTION;
    lastMoveDirectionRef.current = INITIAL_DIRECTION;
    setScore(0);
    setGameOver(false);
    setFood(generateFood(INITIAL_SNAKE));
    setHasStarted(true);
    setIsGamePaused(false);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Prevent default scrolling for arrow keys and space
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)) {
        e.preventDefault();
      }

      if (e.key === ' ' && hasStarted && !gameOver) {
        setIsGamePaused(p => !p);
        return;
      }

      if (!hasStarted || gameOver || isGamePaused) return;

      const { x, y } = lastMoveDirectionRef.current;
      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          if (y !== 1) directionRef.current = { x: 0, y: -1 };
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          if (y !== -1) directionRef.current = { x: 0, y: 1 };
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          if (x !== 1) directionRef.current = { x: -1, y: 0 };
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          if (x !== -1) directionRef.current = { x: 1, y: 0 };
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown, { passive: false });
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [hasStarted, gameOver, isGamePaused]);

  useEffect(() => {
    if (!hasStarted || gameOver || isGamePaused) return;

    const moveSnake = () => {
      setSnake(prevSnake => {
        const head = prevSnake[0];
        lastMoveDirectionRef.current = directionRef.current;
        const newHead = {
          x: head.x + directionRef.current.x,
          y: head.y + directionRef.current.y,
        };

        // Check wall collision
        if (
          newHead.x < 0 ||
          newHead.x >= GRID_SIZE ||
          newHead.y < 0 ||
          newHead.y >= GRID_SIZE
        ) {
          setGameOver(true);
          return prevSnake;
        }

        // Check self collision
        if (prevSnake.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
          setGameOver(true);
          return prevSnake;
        }

        const newSnake = [newHead, ...prevSnake];

        // Check food collision
        if (newHead.x === food.x && newHead.y === food.y) {
          setScore(s => s + 10);
          setFood(generateFood(newSnake));
        } else {
          newSnake.pop();
        }

        return newSnake;
      });
    };

    const gameLoop = setInterval(moveSnake, GAME_SPEED);
    return () => clearInterval(gameLoop);
  }, [hasStarted, gameOver, isGamePaused, food]);

  return (
    <div className="min-h-screen bg-[#050505] text-green-400 font-sans flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Background Neon Glows */}
      <div className="absolute top-[-20%] left-[-10%] w-[50vw] h-[50vw] bg-fuchsia-600/20 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[50vw] h-[50vw] bg-cyan-600/20 rounded-full blur-[120px] pointer-events-none" />

      <motion.header 
        initial={{ y: -50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="mb-8 text-center z-10"
      >
        <h1 className="text-5xl md:text-6xl font-black tracking-tighter uppercase italic mb-2 text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-emerald-500 drop-shadow-[0_0_15px_rgba(74,222,128,0.5)]">
          Neon Snake
        </h1>
        <p className="text-green-400/70 font-mono text-sm tracking-widest uppercase">Synthwave Edition</p>
      </motion.header>

      <div className="flex flex-col lg:flex-row gap-8 items-center lg:items-start z-10 w-full max-w-5xl justify-center">
        
        {/* Game Container */}
        <motion.div 
          initial={{ x: -50, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.2, ease: "easeOut" }}
          className="flex flex-col items-center"
        >
          <div className="flex justify-between w-full mb-4 font-mono">
            <div className="text-green-400 text-xl font-bold drop-shadow-[0_0_8px_rgba(74,222,128,0.8)]">
              SCORE: {score.toString().padStart(4, '0')}
            </div>
            <div className="text-green-400 text-sm flex items-center font-bold tracking-widest">
              {isGamePaused && !gameOver ? 'PAUSED' : ''}
            </div>
          </div>

          <div 
            className="relative bg-black/50 backdrop-blur-md border-2 border-cyan-500/50 rounded-lg p-1 shadow-[0_0_20px_rgba(6,182,212,0.3),inset_0_0_20px_rgba(6,182,212,0.1)]"
            style={{ width: 'min(90vw, 400px)', height: 'min(90vw, 400px)' }}
          >
            {/* Grid */}
            <div 
              className="w-full h-full grid"
              style={{ 
                gridTemplateColumns: `repeat(${GRID_SIZE}, 1fr)`,
                gridTemplateRows: `repeat(${GRID_SIZE}, 1fr)`
              }}
            >
              {Array.from({ length: GRID_SIZE * GRID_SIZE }).map((_, i) => {
                const x = i % GRID_SIZE;
                const y = Math.floor(i / GRID_SIZE);
                const isSnake = snake.some(s => s.x === x && s.y === y);
                const isHead = snake[0].x === x && snake[0].y === y;
                const isFood = food.x === x && food.y === y;

                return (
                  <div 
                    key={i} 
                    className={`
                      ${isHead ? 'bg-fuchsia-400 shadow-[0_0_12px_#e879f9] rounded-sm z-10' : 
                        isSnake ? 'bg-fuchsia-600/80 shadow-[0_0_6px_#c026d3] rounded-sm' : 
                        isFood ? 'bg-cyan-400 shadow-[0_0_12px_#22d3ee] rounded-full animate-pulse' : 
                        'border-[0.5px] border-cyan-900/20'}
                    `}
                  />
                );
              })}
            </div>

            {/* Overlays */}
            {!hasStarted && !gameOver && (
              <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center rounded-lg backdrop-blur-sm z-20">
                <button 
                  onClick={resetGame}
                  className="px-8 py-3 bg-transparent border-2 border-cyan-400 text-green-400 font-bold font-mono text-xl uppercase tracking-widest hover:bg-cyan-400 hover:text-black transition-all duration-300 shadow-[0_0_15px_rgba(34,211,238,0.5)] hover:shadow-[0_0_25px_rgba(34,211,238,0.8)] cursor-pointer"
                >
                  Start Game
                </button>
                <p className="mt-6 text-green-500/70 font-mono text-xs">Use Arrow Keys or WASD to move</p>
                <p className="text-green-500/70 font-mono text-xs mt-1">Spacebar to pause</p>
              </div>
            )}

            {gameOver && (
              <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center rounded-lg backdrop-blur-sm z-20">
                <h2 className="text-4xl font-black text-green-500 mb-2 drop-shadow-[0_0_15px_rgba(34,197,94,0.8)] uppercase italic">Game Over</h2>
                <p className="text-green-400 font-mono text-xl mb-8 drop-shadow-[0_0_8px_rgba(74,222,128,0.5)]">Final Score: {score}</p>
                <button 
                  onClick={resetGame}
                  className="flex items-center gap-2 px-6 py-3 bg-transparent border-2 border-fuchsia-500 text-green-400 font-bold font-mono uppercase tracking-widest hover:bg-fuchsia-500 hover:text-black transition-all duration-300 shadow-[0_0_15px_rgba(217,70,239,0.4)] hover:shadow-[0_0_25px_rgba(217,70,239,0.8)] cursor-pointer"
                >
                  <RefreshCw size={18} /> Play Again
                </button>
              </div>
            )}
          </div>
        </motion.div>

        {/* Music Player */}
        <motion.div 
          initial={{ x: 50, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.4, ease: "easeOut" }}
          className="w-full max-w-md bg-[#0a0a0f]/80 backdrop-blur-md border border-fuchsia-500/30 rounded-2xl p-6 shadow-[0_0_30px_rgba(217,70,239,0.15)] relative overflow-hidden"
        >
          {/* Decorative elements */}
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-cyan-500 via-fuchsia-500 to-cyan-500" />
          
          <div className="flex justify-between items-center mb-8">
            <h3 className="font-mono text-green-400 text-xs tracking-widest uppercase flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full bg-cyan-400 ${isPlaying ? 'animate-pulse shadow-[0_0_8px_#22d3ee]' : ''}`} />
              Now Playing
            </h3>
            <div className="flex gap-1 items-end h-4">
              {[1,2,3,4,5].map(i => (
                <div 
                  key={i} 
                  className={`w-1 bg-fuchsia-500 rounded-full transition-all duration-150 ${isPlaying ? 'animate-pulse' : 'h-1'}`}
                  style={{ 
                    height: isPlaying ? `${Math.random() * 100}%` : '20%', 
                    animationDelay: `${i * 0.1}s` 
                  }}
                />
              ))}
            </div>
          </div>

          <div className="text-center mb-10">
            <h2 className="text-2xl font-bold text-green-100 mb-2 drop-shadow-[0_0_8px_rgba(220,252,231,0.5)]">
              {TRACKS[currentTrackIdx].title}
            </h2>
            <p className="text-green-400/80 font-mono text-sm tracking-wide">{TRACKS[currentTrackIdx].artist}</p>
          </div>

          <div className="flex items-center justify-center gap-8 mb-10">
            <button 
              onClick={prevTrack}
              className="text-green-600 hover:text-green-400 transition-colors hover:drop-shadow-[0_0_8px_rgba(74,222,128,0.8)] cursor-pointer"
            >
              <SkipBack size={32} />
            </button>
            
            <button 
              onClick={togglePlay}
              className={`w-20 h-20 rounded-xl bg-gradient-to-br from-fuchsia-500 to-cyan-500 flex items-center justify-center text-green-100 shadow-[0_0_20px_rgba(217,70,239,0.4)] hover:shadow-[0_0_35px_rgba(34,211,238,0.6)] transition-all cursor-pointer ${isPlaying ? 'animate-shake' : 'hover:scale-105'}`}
            >
              {isPlaying ? <Pause size={32} fill="currentColor" /> : <Play size={32} fill="currentColor" className="ml-2" />}
            </button>
            
            <button 
              onClick={nextTrack}
              className="text-green-600 hover:text-green-400 transition-colors hover:drop-shadow-[0_0_8px_rgba(74,222,128,0.8)] cursor-pointer"
            >
              <SkipForward size={32} />
            </button>
          </div>

          <div className="flex items-center gap-4 text-green-600 bg-black/40 p-3 rounded-xl border border-white/5">
            <button onClick={() => setIsMuted(!isMuted)} className="hover:text-green-300 transition-colors cursor-pointer">
              {isMuted || volume === 0 ? <VolumeX size={20} /> : <Volume2 size={20} />}
            </button>
            <input 
              type="range" 
              min="0" 
              max="1" 
              step="0.01" 
              value={isMuted ? 0 : volume}
              onChange={(e) => {
                setVolume(parseFloat(e.target.value));
                if (isMuted) setIsMuted(false);
              }}
              className="w-full h-1.5 bg-gray-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
            />
          </div>

          <audio 
            ref={audioRef} 
            src={TRACKS[currentTrackIdx].url} 
            onEnded={nextTrack}
            loop={false}
          />
        </motion.div>
      </div>
    </div>
  );
}
