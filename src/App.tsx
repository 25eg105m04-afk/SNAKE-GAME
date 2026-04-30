import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, SkipForward, SkipBack, Music2, Maximize2, RotateCcw } from 'lucide-react';

const TRACKS = [
  { id: 1, title: 'Synthetic Dreams (AI)', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3' },
  { id: 2, title: 'Neon Pulse (AI)', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3' },
  { id: 3, title: 'Cyber Circuit (AI)', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3' },
];

const GRID_SIZE = 20;
const CELL_SIZE = 20;
const INITIAL_SNAKE = [
  { x: 10, y: 10 },
  { x: 10, y: 11 },
  { x: 10, y: 12 },
];
const INITIAL_DIRECTION = { x: 0, y: -1 };

export default function App() {
  // Game State
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [gameStarted, setGameStarted] = useState(false);

  const snakeRef = useRef(INITIAL_SNAKE);
  const directionRef = useRef(INITIAL_DIRECTION);
  const nextDirectionRef = useRef(INITIAL_DIRECTION);
  const foodRef = useRef({ x: 15, y: 5 });
  const isGameOverRef = useRef(false);
  const scoreRef = useRef(0);
  const gameLoopRef = useRef<number>();
  const lastRenderTimeRef = useRef(0);

  // Audio State
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // --- Game Logic ---
  const getRandomFoodPosition = useCallback(() => {
    let newFoodPosition;
    while (
      newFoodPosition == null ||
      snakeRef.current.some((segment) => segment.x === newFoodPosition.x && segment.y === newFoodPosition.y)
    ) {
      newFoodPosition = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE),
      };
    }
    return newFoodPosition;
  }, []);

  const resetGame = () => {
    snakeRef.current = [...INITIAL_SNAKE];
    directionRef.current = INITIAL_DIRECTION;
    nextDirectionRef.current = INITIAL_DIRECTION;
    foodRef.current = getRandomFoodPosition();
    isGameOverRef.current = false;
    scoreRef.current = 0;
    setScore(0);
    setGameOver(false);
    setGameStarted(true);
    if (gameLoopRef.current) cancelAnimationFrame(gameLoopRef.current);
    gameLoopRef.current = requestAnimationFrame(mainLoop);
    
    // Auto start music if not playing when game starts
    if (!isPlaying && audioRef.current) {
        audioRef.current.play().then(() => setIsPlaying(true)).catch(e => console.log(e));
    }
  };

  const update = () => {
    directionRef.current = nextDirectionRef.current;
    const newHead = {
      x: snakeRef.current[0].x + directionRef.current.x,
      y: snakeRef.current[0].y + directionRef.current.y,
    };

    // Collision checks
    if (
      newHead.x < 0 ||
      newHead.x >= GRID_SIZE ||
      newHead.y < 0 ||
      newHead.y >= GRID_SIZE ||
      snakeRef.current.some((segment) => segment.x === newHead.x && segment.y === newHead.y)
    ) {
      isGameOverRef.current = true;
      setGameOver(true);
      return;
    }

    const newSnake = [newHead, ...snakeRef.current];

    if (newHead.x === foodRef.current.x && newHead.y === foodRef.current.y) {
      const newScore = scoreRef.current + 10;
      scoreRef.current = newScore;
      setScore(newScore);
      foodRef.current = getRandomFoodPosition();
    } else {
      newSnake.pop();
    }

    snakeRef.current = newSnake;
  };

  const draw = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.fillStyle = '#020617'; // slate-950 background
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Draw grid
    ctx.strokeStyle = '#0f172a'; // very subtle grid lines
    ctx.lineWidth = 1;
    for (let i = 0; i < canvas.width; i += CELL_SIZE) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, canvas.height);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(canvas.width, i);
        ctx.stroke();
    }

    // Draw food (Neon Pink)
    ctx.shadowBlur = 15;
    ctx.shadowColor = '#ec4899';
    ctx.fillStyle = '#f472b6';
    ctx.beginPath();
    ctx.roundRect(foodRef.current.x * CELL_SIZE + 2, foodRef.current.y * CELL_SIZE + 2, CELL_SIZE - 4, CELL_SIZE - 4, 4);
    ctx.fill();

    // Draw snake (Neon Cyan)
    snakeRef.current.forEach((segment, index) => {
      if (index === 0) {
        ctx.shadowBlur = 20;
        ctx.shadowColor = '#22d3ee';
        ctx.fillStyle = '#67e8f9'; // brighter head
      } else {
        ctx.shadowBlur = 10;
        ctx.shadowColor = '#06b6d4';
        ctx.fillStyle = '#06b6d4';
      }
      ctx.beginPath();
      ctx.roundRect(segment.x * CELL_SIZE + 1, segment.y * CELL_SIZE + 1, CELL_SIZE - 2, CELL_SIZE - 2, 4);
      ctx.fill();
    });
    
    // Reset shadow
    ctx.shadowBlur = 0;
  };

  const mainLoop = (currentTime: number) => {
    if (isGameOverRef.current) return;
    gameLoopRef.current = requestAnimationFrame(mainLoop);

    const secondsSinceLastRender = (currentTime - lastRenderTimeRef.current) / 1000;
    // Base speed + slightly faster as score increases
    const speed = 8 + Math.floor(scoreRef.current / 50); 
    if (secondsSinceLastRender < 1 / speed) return;

    lastRenderTimeRef.current = currentTime;
    update();
    draw();
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }

      switch (e.key) {
        case 'ArrowUp':
          if (directionRef.current.y === 0) nextDirectionRef.current = { x: 0, y: -1 };
          break;
        case 'ArrowDown':
          if (directionRef.current.y === 0) nextDirectionRef.current = { x: 0, y: 1 };
          break;
        case 'ArrowLeft':
          if (directionRef.current.x === 0) nextDirectionRef.current = { x: -1, y: 0 };
          break;
        case 'ArrowRight':
          if (directionRef.current.x === 0) nextDirectionRef.current = { x: 1, y: 0 };
          break;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (gameLoopRef.current) cancelAnimationFrame(gameLoopRef.current);
    };
  }, []);

  // Initial draw
  useEffect(() => {
    draw();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);


  // --- Audio Logic ---
  const handlePlayPause = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
      } else {
        audioRef.current.play().catch(e => console.error("Audio playback failed", e));
      }
      setIsPlaying(!isPlaying);
    }
  };

  const playNext = () => {
    setCurrentTrackIndex((prev) => (prev + 1) % TRACKS.length);
  };

  const playPrev = () => {
    setCurrentTrackIndex((prev) => (prev - 1 + TRACKS.length) % TRACKS.length);
  };

  useEffect(() => {
    if (audioRef.current) {
        audioRef.current.play().then(() => {
             setIsPlaying(true);
        }).catch(err => {
             // Autoplay usually prevented on initial load without interaction
             console.log("Autoplay prevented on track change", err);
             setIsPlaying(false);
        });
    }
  }, [currentTrackIndex]);


  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 font-mono flex flex-col items-center justify-center p-4 selection:bg-cyan-500/30">
      <audio
        ref={audioRef}
        src={TRACKS[currentTrackIndex].url}
        onEnded={playNext}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
      />

      {/* Header */}
      <div className="mb-8 text-center space-y-2">
        <h1 className="text-4xl md:text-5xl font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-pink-500 drop-shadow-[0_0_15px_rgba(34,211,238,0.5)]">
          NEON SERPENT
        </h1>
        <p className="text-slate-400 text-sm tracking-widest uppercase">Cybernetic Arcade</p>
      </div>

      <div className="flex flex-col md:flex-row gap-8 items-start w-full max-w-5xl justify-center">
        
        {/* Game Container */}
        <div className="relative group">
          <div className="absolute -inset-1 bg-gradient-to-r from-cyan-500 to-pink-500 rounded-xl blur opacity-25 group-hover:opacity-40 transition duration-1000 group-hover:duration-200"></div>
          <div className="relative bg-slate-900 border border-slate-800 p-6 rounded-xl shadow-2xl flex flex-col items-center">
            
            <div className="flex justify-between items-center w-full mb-4 px-2">
              <div className="flex items-center gap-2">
                <span className="text-cyan-400 font-bold uppercase tracking-wider text-sm">Score</span>
                <span className="text-2xl font-black text-white drop-shadow-[0_0_8px_rgba(255,255,255,0.5)]">{score}</span>
              </div>
              <div className="text-slate-500 text-xs uppercase tracking-widest">
                Lv {Math.floor(score / 50) + 1}
              </div>
            </div>

            <div className="rounded-lg overflow-hidden border border-slate-800 bg-slate-950 relative">
              <canvas
                ref={canvasRef}
                width={GRID_SIZE * CELL_SIZE}
                height={GRID_SIZE * CELL_SIZE}
                className="block"
              />
              
              {/* Overlays */}
              {!gameStarted && !gameOver && (
                <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center">
                    <Maximize2 className="w-12 h-12 text-cyan-400 mb-4 animate-pulse" />
                    <h2 className="text-xl font-bold text-white mb-2">System Ready</h2>
                    <p className="text-slate-400 text-sm mb-6 max-w-[200px]">Use arrow keys to navigate the grid. Collect neon packets.</p>
                    <button 
                      onClick={resetGame}
                      className="px-6 py-2 bg-gradient-to-r from-cyan-500 to-cyan-400 hover:from-cyan-400 hover:to-cyan-300 text-slate-950 font-bold rounded-full shadow-[0_0_15px_rgba(34,211,238,0.5)] transition-all transform hover:scale-105 active:scale-95"
                    >
                      INITIALIZE
                    </button>
                </div>
              )}

              {gameOver && (
                <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center animate-in fade-in duration-300">
                    <h2 className="text-3xl font-black text-pink-500 drop-shadow-[0_0_15px_rgba(236,72,153,0.6)] mb-2">CRITICAL FAILURE</h2>
                    <p className="text-slate-300 text-lg mb-1">Final Score: <span className="text-white font-bold">{score}</span></p>
                    <p className="text-slate-500 text-xs uppercase mb-8">Connection Terminated</p>
                    <button 
                      onClick={resetGame}
                      className="flex items-center gap-2 px-6 py-2 bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 rounded-full transition-all transform hover:scale-105 active:scale-95"
                    >
                      <RotateCcw className="w-4 h-4" /> REBOOT
                    </button>
                </div>
              )}
            </div>

          </div>
        </div>

        {/* Player Container */}
        <div className="w-full md:w-80 flex-shrink-0">
          <div className="relative group">
           <div className="absolute -inset-1 bg-gradient-to-br from-pink-500 to-purple-600 rounded-xl blur opacity-20 group-hover:opacity-30 transition duration-1000 group-hover:duration-200"></div>
           <div className="relative bg-slate-900 border border-slate-800 p-6 rounded-xl shadow-2xl flex flex-col">
              
              <div className="flex items-center gap-3 mb-6">
                <div className={`p-3 rounded-xl bg-slate-950 border border-slate-800 ${isPlaying ? 'shadow-[0_0_15px_rgba(168,85,247,0.4)] border-purple-500/50' : ''} transition-all duration-500`}>
                  <Music2 className={`w-6 h-6 ${isPlaying ? 'text-purple-400 animate-pulse' : 'text-slate-500'}`} />
                </div>
                <div>
                  <h3 className="text-xs uppercase tracking-widest text-slate-500 font-semibold mb-1">Now Playing</h3>
                  <div className="text-sm font-bold text-white truncate w-48">
                    {TRACKS[currentTrackIndex].title}
                  </div>
                </div>
              </div>

              {/* Progress generic visualizer mockup */}
              <div className="flex gap-1 h-8 items-end mb-6 opacity-80">
                {Array.from({ length: 24 }).map((_, i) => (
                  <div 
                    key={i} 
                    className="flex-1 bg-gradient-to-t from-purple-600 to-pink-400 rounded-t-sm"
                    style={{ 
                      height: isPlaying ? `${15 + Math.random() * 85}%` : '15%',
                      transition: 'height 0.1s ease-out'
                    }}
                  />
                ))}
              </div>

              {/* Controls */}
              <div className="flex items-center justify-center gap-6">
                <button 
                  onClick={playPrev}
                  className="text-slate-400 hover:text-white transition-colors p-2 hover:bg-slate-800 rounded-full"
                >
                  <SkipBack className="w-5 h-5 fill-current" />
                </button>
                
                <button 
                  onClick={handlePlayPause}
                  className="bg-white text-slate-950 p-4 rounded-full shadow-[0_0_20px_rgba(255,255,255,0.3)] hover:scale-105 transition-transform active:scale-95"
                >
                  {isPlaying ? (
                    <Pause className="w-6 h-6 fill-current" />
                  ) : (
                    <Play className="w-6 h-6 fill-current ml-1" />
                  )}
                </button>

                <button 
                  onClick={playNext}
                  className="text-slate-400 hover:text-white transition-colors p-2 hover:bg-slate-800 rounded-full"
                >
                  <SkipForward className="w-5 h-5 fill-current" />
                </button>
              </div>

              {/* Track list */}
              <div className="mt-8 space-y-2">
                {TRACKS.map((track, idx) => (
                  <button
                    key={track.id}
                    onClick={() => setCurrentTrackIndex(idx)}
                    className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors flex items-center gap-3 ${
                      idx === currentTrackIndex 
                        ? 'bg-slate-800/80 text-white border border-slate-700/50' 
                        : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200 border border-transparent'
                    }`}
                  >
                    <span className={`text-xs font-bold w-4 text-center ${idx === currentTrackIndex ? 'text-pink-400' : 'text-slate-600'}`}>
                      {idx + 1}
                    </span>
                    <span className="truncate">{track.title}</span>
                    {idx === currentTrackIndex && isPlaying && (
                      <span className="ml-auto w-1 h-1 rounded-full bg-pink-500 animate-ping"></span>
                    )}
                  </button>
                ))}
              </div>

           </div>
          </div>
        </div>

      </div>
    </div>
  );
}

