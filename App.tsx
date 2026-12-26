import React, { useState, useEffect, useRef, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Play, RotateCcw, Volume2, VolumeX, Settings, X, Trophy, AlertTriangle, 
  Home, Sparkles, Crown, Pause, Clock, Flame, ShieldAlert, Award, 
  ChevronRight, HelpCircle, Monitor, Smartphone, Tablet, Hand, Bomb, Snowflake,
  Maximize2, Minimize2, Hourglass, Timer, Gamepad2
} from "lucide-react";
import { BlockShape, GameState, ScorePopup } from "./types";
import { getThreeRandomShapes, canFitAt, anyShapeCanFit } from "./utils/shapes";
import { audio, PraiseType } from "./utils/audio";
import ParticleCanvas from "./components/ParticleCanvas";
import BlockTile from "./components/BlockTile";
import LineExplosionOverlay, { ExplodingLineData } from "./components/LineExplosionOverlay";
import { PUZZLE_LEVELS } from "./utils/levels";

export const GAME_TIPS = [
  {
    title: "Geniş Bloklar İçin Boşluk Tut",
    desc: "Tahtada her zaman geniş açık bir alan bırak. Büyük bloklar geldiğinde oyunun aniden bitmesini engellersin.",
  },
  {
    title: "Çoklu Hat Patlat (Multi-Clear)",
    desc: "Aynı anda 2 veya 3 satırı/sütunu birden patlatmak, tek tek patlatmaya göre 4 kata kadar daha fazla bonus puan verir.",
  },
  {
    title: "Kombo Serisini Devam Ettir",
    desc: "Her hamlede en az bir hat temizlemeye çalış. Kombo serisi x2, x3 ve x4 çarpanıyla puanını katlar.",
  },
  {
    title: "3 Bloğu Önceden Planla",
    desc: "Aşağıda bekleyen 3 bloğu tahtaya koymadan önce sırasını zihninde canlandır. Rastgele yerleşim yapma.",
  },
  {
    title: "Tahtanın Merkezini Açık Bırak",
    desc: "Blokları merkezde rastgele yığmak yerine kenarlara doğru inşa et. Açık bir merkez geniş hareket alanı sağlar.",
  },
  {
    title: "Uzun Çubuklar İçin Koridor Hazırla",
    desc: "4'lü ve 5'li düz çubuk bloklar geldiğinde hemen temizlenebilmesi için 1 hücre genişliğinde düz koridorlar oluştur.",
  },
  {
    title: "Tahta Yüzeyini Düz Tut",
    desc: "Tek hücrelik derin çukurlar ve yüksek çıkıntılar oluşturmaktan kaçın. Düz yüzeylere blok koymak çok daha kolaydır.",
  },
  {
    title: "Köşelerden Başlayarak Kur",
    desc: "Yerleşimi köşelerden içeriye doğru inşa etmek, tahtanın bölünmesini ve çıkmaz sokaklara girmesini engeller.",
  },
  {
    title: "Kriz Anında Temizliğe Odaklan",
    desc: "Tahta dolmaya başladığında yüksek puan hedeflemeyi bırak, sadece alanı ferahlatacak temizlik hamlelerine yönel.",
  },
  {
    title: "L ve T Blokları Kenarlara Kilitle",
    desc: "L ve T biçimli blokları dış kenarlara oturtarak iç bölgelerde boş alan kaybı yaşanmasını önle.",
  },
  {
    title: "Çapraz Adalar Oluşturma",
    desc: "Blokları çapraz ayrık koymak tahtayı böler. Her zaman birbirine bitişik ve düzenli blok grupları oluştur.",
  },
  {
    title: "Tek Hücrelik Boşlukları Doldur",
    desc: "1x1 veya küçük parçalar geldiğinde derin boşlukları doldurarak tahtayı düzleştir ve büyük bloklara hazırla.",
  },
  {
    title: "Satır ve Sütun Dengesini Koru",
    desc: "Sadece yatay satırlara odaklanma; dikey sütunları da takip ederek çift yönlü temizlik fırsatları yakala.",
  },
  {
    title: "Büyük Parçaları İlk Hamlede Kullan",
    desc: "Geniş veya 3'lü şekilleri tahta sakinken ilk hamlede yerleştir, küçük esnek parçaları sona sakla.",
  },
  {
    title: "Gereksiz Yüksekliklerden Kaçın",
    desc: "Bir sütunu diğerlerinden çok yüksek inşa etmek blok yerleştirmeyi zorlaştırır; dengeli bir seviye koru.",
  },
  {
    title: "Gelecek Tur İçin Alan Tasarla",
    desc: "Mevcut 3 bloğu yerleştirirken bir sonraki turda gelebilecek zorlu şekilleri mutlaka hesaba kat.",
  },
  {
    title: "Riskli Blokları Erken Temizle",
    desc: "Tahtanın kritik bir noktasını tıkayan taşları sonraki turlara bırakmadan en hızlı şekilde patlat.",
  },
  {
    title: "Acele Etme ve Sakin Düşün",
    desc: "Hamle yapmadan önce tahtadaki tüm alternatif noktaları tara ve en risksiz konuma karar ver.",
  },
];

// Her maç farklı ve taze bir öneri getiren dinamik usta öneri seçici
export function selectNextTip(
  board: (string | null)[][],
  tray: (BlockShape | null)[],
  maxCombo: number,
  multiClearsCount: number,
  movesCount: number,
  lastIndex: number
): number {
  const activeShapes = tray.filter((b): b is BlockShape => b !== null);
  const candidates: number[] = [];

  // Koşullara göre aday ipuçları topla
  const hasLargeBlock = activeShapes.some(s => s.matrix.length * s.matrix[0].length >= 6);
  if (hasLargeBlock) candidates.push(0);

  const hasLongBar = activeShapes.some(s => 
    (s.matrix.length === 1 && s.matrix[0].length >= 4) || 
    (s.matrix.length >= 4 && s.matrix[0].length === 1)
  );
  if (hasLongBar) candidates.push(5);

  let filledCount = 0;
  let centerFilledCount = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c] !== null) {
        filledCount++;
        if (r >= 2 && r <= 5 && c >= 2 && c <= 5) centerFilledCount++;
      }
    }
  }

  if (filledCount >= 42) candidates.push(8, 13, 16);
  if (centerFilledCount >= 10) candidates.push(4, 9);
  if (maxCombo <= 1 && movesCount > 6) candidates.push(2);
  if (multiClearsCount === 0 && movesCount > 8) candidates.push(1);
  if (movesCount < 8) candidates.push(3, 17);

  // Genel kaliteli strateji havuzunu da ekle
  const generalPool = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17];
  candidates.push(...generalPool);

  // Bir önceki maçla aynı olmaması için filtrele
  const filtered = candidates.filter(idx => idx !== lastIndex && idx < GAME_TIPS.length);
  if (filtered.length > 0) {
    const chosen = filtered[Math.floor(Math.random() * filtered.length)];
    return chosen;
  }

  return (lastIndex + 1) % GAME_TIPS.length;
}

export default function App() {
  // Game States
  const [gameState, setGameState] = useState<GameState>("MENU");
  const [isGameOverPending, setIsGameOverPending] = useState<boolean>(false);
  const [board, setBoard] = useState<(string | null)[][]>(
    Array(8).fill(null).map(() => Array(8).fill(null))
  );
  const boardRef = useRef<(string | null)[][]>(
    Array(8).fill(null).map(() => Array(8).fill(null))
  );
  const [trayBlocks, setTrayBlocks] = useState<(BlockShape | null)[]>([]);
  const [score, setScore] = useState<number>(0);
  const [highScore, setHighScore] = useState<number>(0);
  const [sessionStartHighScore, setSessionStartHighScore] = useState<number>(0);
  const [comboCount, setComboCount] = useState<number>(0);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isVoiceEnabled, setIsVoiceEnabled] = useState<boolean>(true);
  const [showSettings, setShowSettings] = useState<boolean>(false);
  const [showControlsGuide, setShowControlsGuide] = useState<boolean>(false);
  const [showGameModesGuide, setShowGameModesGuide] = useState<boolean>(false);
  const [isFirstVisit, setIsFirstVisit] = useState<boolean>(false);
  const [deviceType, setDeviceType] = useState<"PHONE" | "TABLET" | "PC" | null>(null);
  const [showDeviceSelection, setShowDeviceSelection] = useState<boolean>(false);
  const [currentTipIndex, setCurrentTipIndex] = useState<number>(0);
  const [gameMode, setGameMode] = useState<"CLASSIC" | "TIME_ATTACK" | "FROZEN" | "BOSS">("CLASSIC");
  const [timeLeft, setTimeLeft] = useState<number>(300); // 5 minutes for Time Attack
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [frozenCells, setFrozenCells] = useState<{[key: string]: number}>({}); // "r,c" -> ice level (1)
  const [fallingIceCells, setFallingIceCells] = useState<Record<string, boolean>>({}); // "r,c" -> animated falling drop
  const [frozenSpawns, setFrozenSpawns] = useState<number>(0);                 // count of spawn rounds (max 4)
  const [frozenCooldown, setFrozenCooldown] = useState<number>(0);               // seconds left until next spawn
  const [frozenSpawnTimerActive, setFrozenSpawnTimerActive] = useState<boolean>(false);
  const frozenCellsRef = useRef<Record<string, number>>({});
  const frozenSpawnsRef = useRef<number>(0);
  const frozenCooldownRef = useRef<number>(0);
  const [bossHealth, setBossHealth] = useState<number>(15);
  const [bossMaxHealth] = useState<number>(15);
  const [bossState, setBossState] = useState<"IDLE" | "HURT" | "DEFEATED">("IDLE");
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  // Dragging States
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [draggingIndex, setDraggingIndex] = useState<number>(-1);
  const [dragPosition, setDragPosition] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [dragOffset, setDragOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragPositionRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragOffsetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const rafIdRef = useRef<number | null>(null);
  
  // Hover Projection States
  const [hoveredRow, setHoveredRow] = useState<number | null>(null);
  const [hoveredCol, setHoveredCol] = useState<number | null>(null);
  const [isHoveredFit, setIsHoveredFit] = useState<boolean>(false);

  // Visual Effects States
  const [boardGlowFlash, setBoardGlowFlash] = useState<string | null>(null);
  const [explodingLines, setExplodingLines] = useState<ExplodingLineData | null>(null);
  const [scorePopups, setScorePopups] = useState<ScorePopup[]>([]);
  const [floatingText, setFloatingText] = useState<{
    id: string;
    text: string;
    subText?: string;
    color: string;
    glowColor?: string;
    badgeIcon?: string;
  } | null>(null);

  // Theme Settings
  const [theme, setTheme] = useState<"BLUE" | "GREEN" | "ORANGE" | "PURPLE" | "CYAN" | "CRIMSON">("BLUE");
  const [isLowPerfMode, setIsLowPerfMode] = useState<boolean>(false);

  const themeStyles = {
    BLUE: {
      viewportBg: "bg-[#090d16]",
      frameBg: "bg-[#090d16] border border-slate-800/60 shadow-[0_24px_60px_rgba(0,0,0,0.85)]",
      boardContainer: "bg-[#060a17] border-2 border-[#1c2754] shadow-[0_12px_32px_rgba(0,0,0,0.65)]",
      emptyCell: "bg-[#090e21] border border-[#172144] shadow-[inset_0_1px_2px_rgba(0,0,0,0.3)] rounded-none",
      primaryButton: "bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500",
      accentText: "text-indigo-400",
      textGradient: "bg-gradient-to-b from-white via-indigo-100 to-violet-300",
      panelBg: "bg-slate-900/40 border-slate-800/40",
    },
    GREEN: {
      viewportBg: "bg-[#04120b]",
      frameBg: "bg-[#04120b] border border-emerald-900/40 shadow-[0_24px_60px_rgba(0,10,2,0.85)]",
      boardContainer: "bg-emerald-950/90 border-2 border-emerald-800/60 shadow-[0_0_20px_rgba(16,185,129,0.15)]",
      emptyCell: "bg-emerald-950/40 border border-emerald-900/40 shadow-[inset_0_1.5px_3px_rgba(0,0,0,0.5)] rounded-none",
      primaryButton: "bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500",
      accentText: "text-emerald-400",
      textGradient: "bg-gradient-to-b from-white via-emerald-100 to-teal-300",
      panelBg: "bg-emerald-950/40 border-emerald-900/40",
    },
    ORANGE: {
      viewportBg: "bg-[#140b07]",
      frameBg: "bg-[#140b07] border border-orange-950/50 shadow-[0_24px_60px_rgba(15,3,0,0.85)]",
      boardContainer: "bg-amber-950/90 border-2 border-amber-800/60 shadow-[0_0_20px_rgba(245,158,11,0.15)]",
      emptyCell: "bg-amber-950/40 border border-amber-900/40 shadow-[inset_0_1.5px_3px_rgba(0,0,0,0.5)] rounded-none",
      primaryButton: "bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500",
      accentText: "text-amber-400",
      textGradient: "bg-gradient-to-b from-white via-amber-100 to-orange-300",
      panelBg: "bg-amber-950/40 border-orange-900/40",
    },
    PURPLE: {
      viewportBg: "bg-[#0d0718]",
      frameBg: "bg-[#0d0718] border border-purple-950/60 shadow-[0_24px_60px_rgba(15,2,25,0.85)]",
      boardContainer: "bg-purple-950/90 border-2 border-purple-800/70 shadow-[0_0_20px_rgba(168,85,247,0.18)]",
      emptyCell: "bg-purple-950/45 border border-purple-800/45 shadow-[inset_0_1.5px_3px_rgba(0,0,0,0.5)] rounded-none",
      primaryButton: "bg-gradient-to-r from-purple-600 to-fuchsia-600 hover:from-purple-500 hover:to-fuchsia-500",
      accentText: "text-purple-400",
      textGradient: "bg-gradient-to-b from-white via-purple-100 to-fuchsia-300",
      panelBg: "bg-purple-950/40 border-purple-900/40",
    },
    CYAN: {
      viewportBg: "bg-[#031118]",
      frameBg: "bg-[#031118] border border-cyan-950/60 shadow-[0_24px_60px_rgba(0,14,22,0.85)]",
      boardContainer: "bg-cyan-950/90 border-2 border-cyan-800/70 shadow-[0_0_20px_rgba(6,182,212,0.18)]",
      emptyCell: "bg-cyan-950/45 border border-cyan-800/45 shadow-[inset_0_1.5px_3px_rgba(0,0,0,0.5)] rounded-none",
      primaryButton: "bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500",
      accentText: "text-cyan-400",
      textGradient: "bg-gradient-to-b from-white via-cyan-100 to-teal-300",
      panelBg: "bg-cyan-950/40 border-cyan-900/40",
    },
    CRIMSON: {
      viewportBg: "bg-[#180407]",
      frameBg: "bg-[#180407] border border-rose-950/60 shadow-[0_24px_60px_rgba(25,2,7,0.85)]",
      boardContainer: "bg-rose-950/90 border-2 border-rose-800/70 shadow-[0_0_20px_rgba(244,63,94,0.18)]",
      emptyCell: "bg-rose-950/45 border border-rose-900/45 shadow-[inset_0_1.5px_3px_rgba(0,0,0,0.5)] rounded-none",
      primaryButton: "bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500",
      accentText: "text-rose-400",
      textGradient: "bg-gradient-to-b from-white via-rose-100 to-red-300",
      panelBg: "bg-rose-950/40 border-rose-900/40",
    },
  };

  const changeTheme = (newTheme: "BLUE" | "GREEN" | "ORANGE" | "PURPLE" | "CYAN" | "CRIMSON") => {
    setTheme(newTheme);
    localStorage.setItem("block_blast_theme", newTheme);
  };

  // Refs
  const frameRef = useRef<HTMLDivElement>(null);
  const boardRectRef = useRef<DOMRect | null>(null);
  const frameRectRef = useRef<DOMRect | null>(null);
  const isPlacingRef = useRef<boolean>(false);
  const praiseIndexRef = useRef<number>(0);
  const movesCountRef = useRef<number>(0);
  const maxComboRef = useRef<number>(0);
  const multiClearsRef = useRef<number>(0);
  const particleRef = useRef<{
    spawnBurst: (x: number, y: number, color: string, count?: number, isRainbow?: boolean) => void;
    spawnConfetti: (color: string) => void;
  } | null>(null);

  const getFrameOffset = () => {
    if (frameRectRef.current) {
      return { x: frameRectRef.current.left, y: frameRectRef.current.top };
    }
    if (frameRef.current) {
      const rect = frameRef.current.getBoundingClientRect();
      frameRectRef.current = rect;
      return { x: rect.left, y: rect.top };
    }
    return { x: 0, y: 0 };
  };

  // Helper to retrieve the high score key based on current game mode
  const getHighScoreKey = (mode: "CLASSIC" | "TIME_ATTACK" | "FROZEN" | "BOSS") => {
    if (mode === "CLASSIC") return "block_blast_highscore";
    return `block_blast_highscore_${mode}`;
  };

  // Load mode-specific High Score on mode switch and clear cached rects
  useEffect(() => {
    boardRectRef.current = null;
    frameRectRef.current = null;
    const key = getHighScoreKey(gameMode);
    const savedHighScore = localStorage.getItem(key);
    if (savedHighScore) {
      const scoreNum = parseInt(savedHighScore, 10);
      setHighScore(scoreNum);
      setSessionStartHighScore(scoreNum);
    } else {
      setHighScore(0);
      setSessionStartHighScore(0);
    }
  }, [gameMode]);

  // Initialize Sound and Preferences
  useEffect(() => {
    const savedMute = localStorage.getItem("block_blast_muted");
    if (savedMute) {
      const muted = savedMute === "true";
      setIsMuted(muted);
      audio.setMute(muted);
    }
    const savedVoice = localStorage.getItem("block_blast_voice");
    if (savedVoice !== null) {
      const voiceEnabled = savedVoice === "true";
      setIsVoiceEnabled(voiceEnabled);
      audio.setVoiceEnabled(voiceEnabled);
    }
    const savedTheme = localStorage.getItem("block_blast_theme");
    if (savedTheme === "BLUE" || savedTheme === "GREEN" || savedTheme === "ORANGE" || savedTheme === "PURPLE" || savedTheme === "CYAN" || savedTheme === "CRIMSON") {
      setTheme(savedTheme);
    }
    const savedLowPerf = localStorage.getItem("cube_puzzle_low_perf");
    if (savedLowPerf) {
      setIsLowPerfMode(savedLowPerf === "true");
    }

    // First visit check for controls guide
    const isFirst = localStorage.getItem("cube_puzzle_first_time") !== "done";
    if (isFirst) {
      setIsFirstVisit(true);
      setShowControlsGuide(true);
    }

    // Automatic Device Detection on launch (Phone / Tablet / PC)
    const savedDevice = localStorage.getItem("cube_puzzle_device_type");
    if (savedDevice === "PHONE" || savedDevice === "TABLET" || savedDevice === "PC") {
      setDeviceType(savedDevice as any);
    } else {
      const ua = navigator.userAgent || "";
      const isMobileUa = /Android|webOS|iPhone|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua);
      const isTabletUa = /iPad|Tablet/i.test(ua);
      const maxTouch = navigator.maxTouchPoints || 0;
      const width = window.innerWidth;
      let detected: "PHONE" | "TABLET" | "PC" = "PC";
      if (isMobileUa || (maxTouch > 0 && width < 640)) {
        detected = "PHONE";
      } else if (isTabletUa || (maxTouch > 0 && width >= 640 && width < 1024)) {
        detected = "TABLET";
      } else {
        detected = "PC";
      }
      setDeviceType(detected);
      localStorage.setItem("cube_puzzle_device_type", detected);
    }
    setShowDeviceSelection(false);

    // Warm up Web Audio context on first interaction to eliminate initial audio lag
    const handleWarmup = () => {
      audio.playClick();
      window.removeEventListener("pointerdown", handleWarmup);
      window.removeEventListener("touchstart", handleWarmup);
    };
    window.addEventListener("pointerdown", handleWarmup);
    window.addEventListener("touchstart", handleWarmup);

    return () => {
      window.removeEventListener("pointerdown", handleWarmup);
      window.removeEventListener("touchstart", handleWarmup);
    };
  }, []);

  // Fullscreen Change Listener
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    document.addEventListener("webkitfullscreenchange", handleFullscreenChange);
    document.addEventListener("mozfullscreenchange", handleFullscreenChange);
    document.addEventListener("MSFullscreenChange", handleFullscreenChange);

    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      document.removeEventListener("webkitfullscreenchange", handleFullscreenChange);
      document.removeEventListener("mozfullscreenchange", handleFullscreenChange);
      document.removeEventListener("MSFullscreenChange", handleFullscreenChange);
    };
  }, []);

  // Resize Event Listener to clear cached board/frame rects on window resize
  useEffect(() => {
    const handleResize = () => {
      boardRectRef.current = null;
      frameRectRef.current = null;
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Ultra-responsive fast touch and mouse click handler to eliminate mobile browser 300ms delays
  const handleFastClick = (action: () => void) => (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button === 0 || e.pointerType === "touch") {
      e.preventDefault();
      action();
    }
  };

  // Game over bottom-to-top sweep filling animation timers
  const gameOverTimersRef = useRef<NodeJS.Timeout[]>([]);

  const clearGameOverTimers = () => {
    gameOverTimersRef.current.forEach((t) => clearTimeout(t));
    gameOverTimersRef.current = [];
  };

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      clearGameOverTimers();
    };
  }, []);

  /**
   * Oyun Bitti Ekranı gelmeden önce:
   * Alttan yukarıya doğru (7. satırdan 0. satıra) yatay 8 blokluk alanların boş bölgeleri
   * oyunumuzun normal blokları ile dolacak, ardından oyun bitti ekranı açılacak.
   */
  const triggerGameOverAnimation = (
    currentBoard: (string | null)[][],
    finalScore: number,
    finalTray?: (BlockShape | null)[]
  ) => {
    setIsGameOverPending(true);
    clearGameOverTimers();

    // Akıllı Usta Önerisini hazırla
    const trayForTips = finalTray || trayBlocks;
    const activeTray = trayForTips.filter((b): b is BlockShape => b !== null);
    const tailoredIdx = selectNextTip(
      currentBoard,
      activeTray,
      maxComboRef.current,
      multiClearsRef.current,
      movesCountRef.current,
      currentTipIndex
    );
    setCurrentTipIndex(tailoredIdx);

    // Oyunumuzun normal blok renk paleti (Block Blast 3D blok tasarımıyla birebir uyumlu)
    const NORMAL_PALETTE = [
      "#ff8500", // Canlı Aydınlık Turuncu
      "#e8788e", // Ten Rengi Açık Pembe
      "#a855f7", // Canlı Aydınlık Mor
      "#2f7eff", // Canlı Aydınlık Mavi
      "#00c5d6", // Canlı Aydınlık Turkuaz (Turquoise)
      "#22c55e", // Canlı Aydınlık Yeşil
      "#ffc700", // Canlı Aydınlık Güneş Sarısı
      "#d13a40", // İstenen Kırmızı Blok (#d13a40)
    ];

    // Alttan yukarıya doğru yatay 8 blokluk satırlar (7, 6, 5, 4, 3, 2, 1, 0)
    const rowOrder = [7, 6, 5, 4, 3, 2, 1, 0];
    const rowIntervalMs = 90; // Her satır için akıcı ve ritmik dolum süresi

    rowOrder.forEach((r, stepIdx) => {
      const timer = setTimeout(() => {
        setBoard((prev) => {
          const next = prev.map((row) => [...row]);
          for (let c = 0; c < 8; c++) {
            // Boş bölgeleri oyunumuzun normal blok rengi ile doldur
            if (next[r][c] === null) {
              const color = NORMAL_PALETTE[(r * 3 + c) % NORMAL_PALETTE.length];
              next[r][c] = color;
            }
          }
          boardRef.current = next;
          return next;
        });

        // Alttan yukarıya doğru adım adım yükselen tık / melodi tonu
        audio.playGameOverRowFill(stepIdx);
      }, 70 + stepIdx * rowIntervalMs);

      gameOverTimersRef.current.push(timer);
    });

    // 8 satırın tamamı dolduktan sonra biraz bekle ve Oyun Bitti ekranını aç
    const totalFillDuration = 70 + rowOrder.length * rowIntervalMs + 520;
    const finishTimer = setTimeout(() => {
      setGameState("GAMEOVER");
      setIsGameOverPending(false);

      const isRec =
        finalScore > sessionStartHighScore ||
        (sessionStartHighScore === 0 && finalScore > 0);
      if (isRec) {
        audio.playNewRecordFanfare();
      } else {
        audio.playGameOver();
      }
    }, totalFillDuration);

    gameOverTimersRef.current.push(finishTimer);
  };

  // Time Attack Timer Effect
  useEffect(() => {
    let interval: any = null;
    if (gameState === "PLAYING" && gameMode === "TIME_ATTACK" && !isPaused && !isGameOverPending) {
      interval = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(interval);
            triggerGameOverAnimation(boardRef.current, score);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [gameState, gameMode, isPaused, isGameOverPending, score]);

  // Helper to pick the smartest & safest positions for ice blocks to land:
  // "buz blokları zorunlu kalmadıkça geldikleri satıra geldikleri gibi patlama yapamaz"
  // Rules:
  // 1. Strictly avoids rows or columns that are heavily occupied (5, 6, 7 blocks full) unless forced.
  // 2. Maximizes available empty space in both row and col (at least 4+ empty cells preferred).
  // 3. Ensures the 2 ice blocks don't land in the same row or column as each other (unless forced).
  const getSmartIceSpawnPositions = (
    currentBoard: (string | null)[][],
    count: number = 2
  ): { r: number; c: number }[] => {
    const selectedCoords: { r: number; c: number }[] = [];
    const simulatedBoard = currentBoard.map(row => [...row]);
    const simulatedFrozen: Record<string, boolean> = {};

    for (let step = 0; step < count; step++) {
      interface Candidate {
        r: number;
        c: number;
        emptyInRow: number;
        emptyInCol: number;
        minEmpty: number;
        totalEmpty: number;
        sharesRowOrColWithOtherSelected: boolean;
      }

      const allCandidates: Candidate[] = [];

      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const coordKey = `${r},${c}`;
          if (simulatedBoard[r][c] === null && !simulatedFrozen[coordKey]) {
            let emptyInRow = 0;
            for (let cc = 0; cc < 8; cc++) {
              if (simulatedBoard[r][cc] === null && !simulatedFrozen[`${r},${cc}`]) emptyInRow++;
            }
            let emptyInCol = 0;
            for (let rr = 0; rr < 8; rr++) {
              if (simulatedBoard[rr][c] === null && !simulatedFrozen[`${rr},${c}`]) emptyInCol++;
            }

            const shares = selectedCoords.some(coord => coord.r === r || coord.c === c);

            allCandidates.push({
              r,
              c,
              emptyInRow,
              emptyInCol,
              minEmpty: Math.min(emptyInRow, emptyInCol),
              totalEmpty: emptyInRow + emptyInCol,
              sharesRowOrColWithOtherSelected: shares,
            });
          }
        }
      }

      if (allCandidates.length === 0) break;

      // Group candidates into strict safety tiers:
      // Tier 1: Very safe (minEmpty >= 4, does not share row/col with other selected ice)
      // Tier 2: Safe (minEmpty >= 3, does not share row/col)
      // Tier 3: Acceptable (minEmpty >= 3)
      // Tier 4: Minimum safe (minEmpty >= 2)
      // Tier 5: Fallback (forced / zorunlu kalmadıkça)
      const tier1 = allCandidates.filter(c => c.minEmpty >= 4 && !c.sharesRowOrColWithOtherSelected);
      const tier2 = allCandidates.filter(c => c.minEmpty >= 3 && !c.sharesRowOrColWithOtherSelected);
      const tier3 = allCandidates.filter(c => c.minEmpty >= 3);
      const tier4 = allCandidates.filter(c => c.minEmpty >= 2);

      const chosenPool =
        tier1.length > 0 ? tier1 :
        tier2.length > 0 ? tier2 :
        tier3.length > 0 ? tier3 :
        tier4.length > 0 ? tier4 :
        allCandidates;

      // Pick randomly among the best candidates in the top tier
      const chosen = chosenPool[Math.floor(Math.random() * chosenPool.length)];
      selectedCoords.push({ r: chosen.r, c: chosen.c });
      simulatedBoard[chosen.r][chosen.c] = "#38bdf8";
      simulatedFrozen[`${chosen.r},${chosen.c}`] = true;
    }

    return selectedCoords;
  };

  // Spawns falling ice blocks dropping from the sky onto safe EMPTY grid positions only
  // GUARANTEE: Never spawns in a position that would accidentally fill/complete an entire row or column of 8!
  const spawnRandomFallingIceBlocks = (count: number = 2) => {
    const currentBoard = boardRef.current;
    const nextBoard = currentBoard.map((row) => [...row]);
    const newlyFalling: Record<string, boolean> = {};
    const newlyFrozen: Record<string, number> = {};

    const chosenPositions = getSmartIceSpawnPositions(currentBoard, count);
    if (chosenPositions.length === 0) return;

    for (const pos of chosenPositions) {
      const coordKey = `${pos.r},${pos.c}`;
      nextBoard[pos.r][pos.c] = "#38bdf8";
      newlyFrozen[coordKey] = 1;
      newlyFalling[coordKey] = true;
    }

    // Synchronously update both Ref and State
    boardRef.current = nextBoard;
    setBoard(nextBoard);

    // Update frozen blocks (guarantees exactly the new ice blocks)
    frozenCellsRef.current = newlyFrozen;
    setFrozenCells(newlyFrozen);
    setFallingIceCells(newlyFalling);

    audio.playGrab();
    triggerComboFloater("BUZ DÜŞTÜ! ❄️", "2 yeni buz bloğu indi! Satır veya sütununu patlatarak yok edin!", "#38bdf8", "#0284c7");

    setTimeout(() => {
      setFallingIceCells({});
    }, 700);
  };

  // Frozen Mode Spawning Countdown Timer (Only runs when 30s countdown is active and 0 ice remaining on board)
  useEffect(() => {
    let interval: any = null;
    if (gameState === "PLAYING" && gameMode === "FROZEN" && !isPaused && frozenSpawnTimerActive) {
      interval = setInterval(() => {
        // Strict guard: If there are ANY ice blocks on the board, NEVER count down or spawn new ice!
        if (Object.keys(frozenCellsRef.current).length > 0) {
          setFrozenSpawnTimerActive(false);
          setFrozenCooldown(0);
          frozenCooldownRef.current = 0;
          return;
        }

        if (frozenCooldownRef.current <= 1) {
          clearInterval(interval);
          setFrozenSpawnTimerActive(false);
          setFrozenCooldown(0);
          frozenCooldownRef.current = 0;

          if (frozenSpawnsRef.current < 4) {
            frozenSpawnsRef.current += 1;
            setFrozenSpawns(frozenSpawnsRef.current);
            spawnRandomFallingIceBlocks(2);
          }
          return;
        }

        frozenCooldownRef.current -= 1;
        setFrozenCooldown(frozenCooldownRef.current);
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [gameState, gameMode, isPaused, frozenSpawnTimerActive]);

  // Handle Mute Toggle
  const toggleMute = () => {
    const newVal = audio.toggleMute();
    setIsMuted(newVal);
    localStorage.setItem("block_blast_muted", newVal.toString());
    audio.playClick();
  };

  // Handle Voice Announcement Toggle (Harika, Mükemmel, vb.)
  const toggleVoice = () => {
    const nextVal = !isVoiceEnabled;
    setIsVoiceEnabled(nextVal);
    audio.setVoiceEnabled(nextVal);
    localStorage.setItem("block_blast_voice", nextVal.toString());
    audio.playClick();
  };

  // Toggle Pause/Play
  const togglePause = () => {
    audio.playClick();
    setIsPaused(prev => !prev);
  };

  // Toggle Fullscreen
  const toggleFullscreen = () => {
    audio.playClick();
    if (!document.fullscreenElement) {
      const element = document.documentElement;
      if (element.requestFullscreen) {
        element.requestFullscreen().catch((err) => {
          console.warn(`Fullscreen error: ${err.message}`);
        });
      } else if ((element as any).webkitRequestFullscreen) {
        (element as any).webkitRequestFullscreen();
      } else if ((element as any).msRequestFullscreen) {
        (element as any).msRequestFullscreen();
      }
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      } else if ((document as any).webkitExitFullscreen) {
        (document as any).webkitExitFullscreen();
      } else if ((document as any).msExitFullscreen) {
        (document as any).msExitFullscreen();
      }
    }
  };

  // Start a new game with selected mode
  const handleStartGame = () => {
    audio.playClick();
    setIsPaused(false);
    clearGameOverTimers();
    setIsGameOverPending(false);
    
    // Clear cached layout rects to force recalculating on new mode / game mount.
    // They will safely lazy-load on the first pointerdown dragging event.
    boardRectRef.current = null;
    frameRectRef.current = null;
    
    const initialBoard: (string | null)[][] = Array(8).fill(null).map(() => Array(8).fill(null));
    const initialFrozen: Record<string, number> = {};
    const initialFalling: Record<string, boolean> = {};
    
    if (gameMode === "FROZEN") {
      frozenSpawnsRef.current = 1;
      setFrozenSpawns(1);
      frozenCooldownRef.current = 0;
      setFrozenCooldown(0);
      setFrozenSpawnTimerActive(false);

      // Place 2 initial ice blocks using the smart positioning algorithm
      const initialPositions = getSmartIceSpawnPositions(initialBoard, 2);
      for (const pos of initialPositions) {
        const coordKey = `${pos.r},${pos.c}`;
        initialBoard[pos.r][pos.c] = "#38bdf8";
        initialFrozen[coordKey] = 1; // Starting durability: 1 (single line clear destroys it)
        initialFalling[coordKey] = true;
      }

      setTimeout(() => {
        setFallingIceCells({});
      }, 700);
    } else {
      frozenSpawnsRef.current = 0;
      setFrozenSpawns(0);
      setFrozenCooldown(0);
      setFrozenSpawnTimerActive(false);
    }

    boardRef.current = initialBoard;
    setBoard(initialBoard);
    setFrozenCells(initialFrozen);
    frozenCellsRef.current = initialFrozen;
    setFallingIceCells(initialFalling);

    if (gameMode === "TIME_ATTACK") {
      setTimeLeft(300); // 5 minutes
    }

    if (gameMode === "BOSS") {
      setBossHealth(15);
      setBossState("IDLE");
    }

    setTrayBlocks(getThreeRandomShapes());
    setScore(0);
    setSessionStartHighScore(highScore);
    setComboCount(0);
    movesCountRef.current = 0;
    maxComboRef.current = 0;
    multiClearsRef.current = 0;
    setHoveredRow(null);
    setHoveredCol(null);
    setIsHoveredFit(false);
    setDraggingId(null);
    setGameState("PLAYING");
    setIsGameOverPending(false);
  };

  // Return to Main Menu
  const handleGoToMenu = () => {
    audio.playClick();
    clearGameOverTimers();
    setIsGameOverPending(false);
    setGameState("MENU");
    setShowSettings(false);
    setIsPaused(false);
  };

  // Reset High Score
  const handleResetHighScore = () => {
    audio.playClick();
    setHighScore(0);
    localStorage.removeItem(getHighScoreKey(gameMode));
  };

  // Spawn visual floating messages for combos with rich graphics and glow
  const triggerComboFloater = (text: string, subText: string, color: string, glowColor?: string) => {
    const id = Math.random().toString();
    setFloatingText({ id, text, subText, color, glowColor: glowColor || color });
    
    // Auto-clear
    setTimeout(() => {
      setFloatingText(null);
    }, 1600);
  };

  // Check board columns/rows and fit criteria
  const placeBlock = (row: number, col: number, shape: BlockShape, trayIdx: number) => {
    if (isPlacingRef.current) return;
    isPlacingRef.current = true;

    const newBoard = board.map(r => [...r]);
    const shapeRows = shape.matrix.length;
    const shapeCols = shape.matrix[0].length;
    let cellsPlaced = 0;
    const placedCoords: { r: number; c: number }[] = [];

    // Apply block cells to grid
    for (let r = 0; r < shapeRows; r++) {
      for (let c = 0; c < shapeCols; c++) {
        if (shape.matrix[r][c] === 1) {
          newBoard[row + r][col + c] = shape.color;
          cellsPlaced++;
          placedCoords.push({ r: row + r, c: col + c });
        }
      }
    }

    // Play tactile wooden drop sound
    audio.playPlace();

    // Score from placing cells (10 pts per cell)
    let gainedPoints = cellsPlaced * 10;

    // Remove placed block from tray
    const newTray = [...trayBlocks];
    newTray[trayIdx] = null;

    // Check complete rows and columns
    const cellsToClear = new Set<string>(); // "r,c" format to avoid duplicates

    // Row check (Full completed rows of 8 cells)
    const completedRows: number[] = [];
    for (let r = 0; r < 8; r++) {
      if (newBoard[r].every(cell => cell !== null)) {
        completedRows.push(r);
      }
    }

    // Column check (Full completed columns of 8 cells)
    const completedCols: number[] = [];
    for (let c = 0; c < 8; c++) {
      let isColFull = true;
      for (let r = 0; r < 8; r++) {
        if (newBoard[r][c] === null) {
          isColFull = false;
          break;
        }
      }
      if (isColFull) {
        completedCols.push(c);
      }
    }

    // Add completed cells to clear
    completedRows.forEach(r => {
      for (let c = 0; c < 8; c++) {
        cellsToClear.add(`${r},${c}`);
      }
    });

    completedCols.forEach(c => {
      for (let r = 0; r < 8; r++) {
        cellsToClear.add(`${r},${c}`);
      }
    });

    const linesCleared = completedRows.length + completedCols.length;

    movesCountRef.current += 1;

    if (cellsToClear.size > 0) {
      if (linesCleared >= 2) {
        multiClearsRef.current += 1;
      }
      if (gameMode === "BOSS") {
        const damage = linesCleared;
        if (damage > 0) {
          setBossHealth(prev => {
            const nextHealth = Math.max(0, prev - damage);
            if (nextHealth <= 0) {
              setBossState("DEFEATED");
              setIsGameOverPending(true);
              setTimeout(() => {
                setGameState("VICTORY");
                audio.playVictory();
              }, 1200);
            } else {
              setBossState("HURT");
              setTimeout(() => setBossState("IDLE"), 800);
            }
            return nextHealth;
          });
          triggerComboFloater("BOSS HASAR ALDI!", `-${damage} CAN`, "#ef4444", "#dc2626");
        }
      }

      // Calculate combo multiplier
      const nextCombo = comboCount + 1;
      setComboCount(nextCombo);
      if (nextCombo > maxComboRef.current) {
        maxComboRef.current = nextCombo;
      }

      // HIGH SCORE PATLAMA SİSTEMİ (1000 - 1200 Arasında Rastgele Sayı Puanı):
      // Her patlayan hat için 1000 ile 1200 arasında rastgele puan verilir:
      const randomExplosionPointsPerLine = Math.floor(Math.random() * 201) + 1000; // 1000 - 1200
      const baseLinesScore = linesCleared * randomExplosionPointsPerLine;

      // Kombo Çarpanı:
      let clearScore = baseLinesScore;
      if (nextCombo === 2) {
        clearScore = Math.round(baseLinesScore * 1.5);
      } else if (nextCombo === 3) {
        clearScore = Math.round(baseLinesScore * 2.0);
      } else if (nextCombo >= 4) {
        clearScore = Math.round(baseLinesScore * 2.5);
      }
      gainedPoints += clearScore;

      // Çizgi Patlaması: Blok renginde 0.20s parlayan hat ekranı ve dışa kayan kristal kareler
      if (linesCleared > 0) {
        const explosionId = Math.random().toString();
        const explosionColor = shape.color || "#00e5ff";
        setExplodingLines({
          rows: [...completedRows],
          cols: [...completedCols],
          color: explosionColor,
          id: explosionId,
        });

        setTimeout(() => {
          setExplodingLines(prev => prev?.id === explosionId ? null : prev);
        }, 250);
      } else {
        setExplodingLines(null);
      }

      // Calculate average cleared cell position for floating score pill
      let sumRow = 0;
      let sumCol = 0;
      cellsToClear.forEach(coord => {
        const [r, c] = coord.split(",").map(Number);
        sumRow += r;
        sumCol += c;
      });
      const avgRow = sumRow / cellsToClear.size;
      const avgCol = sumCol / cellsToClear.size;
      const percentX = Math.round(((avgCol + 0.5) / 8) * 100);
      const percentY = Math.round(((avgRow + 0.5) / 8) * 100);

      // Reset cleared cells on board and burst crystal squares outward
      const currentFrozenMap = { ...frozenCellsRef.current };
      cellsToClear.forEach(coord => {
        const [r, c] = coord.split(",").map(Number);
        
        // Custom rule for Frozen Mode:
        if (gameMode === "FROZEN" && currentFrozenMap[coord] !== undefined) {
          spawnCellBurst(r, c, "#a5f3fc"); // icy burst
          newBoard[r][c] = null; // 1 pop destroys the ice block!
          return;
        }

        spawnCellBurst(r, c, board[r][c] || shape.color);
        newBoard[r][c] = null;
      });

      // Check if board is completely empty for PERFECT CLEAR bonus
      let isBoardCompletelyEmpty = true;
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          if (newBoard[r][c] !== null) {
            isBoardCompletelyEmpty = false;
            break;
          }
        }
        if (!isBoardCompletelyEmpty) break;
      }

      if (isBoardCompletelyEmpty) {
        const perfectBonus = 5000;
        gainedPoints += perfectBonus;
        
        setTimeout(() => {
          audio.playVictory();
          particleRef.current?.spawnConfetti("#fbbf24");
          particleRef.current?.spawnConfetti("#f43f5e");
          particleRef.current?.spawnConfetti("#10b981");
          particleRef.current?.spawnConfetti("#22d3ee");
          triggerComboFloater("MÜKEMMEL TEMİZLİK!", `Tahta Temizleme Bonusu! +${perfectBonus.toLocaleString("tr-TR")} Puan`, "#fbbf24", "#eab308");
        }, 300);
      }

      // Play chime audio with pitch scales matching combo counts
      audio.playClear(nextCombo);

      // SESLİ GERİ BİLDİRİM & SPİKER ANONS SİSTEMİ:
      // Hepsi eşit sayıda ve sırayla gelir (1:1:1:1:1 döngüsel sıra)
      const PRAISE_POOL: {
        category: PraiseType;
        title: string;
        color: string;
        glowColor: string;
      }[] = [
        { category: "COOL", title: "COOL!", color: "#10b981", glowColor: "#34d399" },
        { category: "GREAT", title: "UNBELIEVABLE!", color: "#0ea5e9", glowColor: "#38bdf8" },
        { category: "PERFECT", title: "PERFECT!", color: "#8b5cf6", glowColor: "#a78bfa" },
        { category: "COMBO", title: "COMBO!", color: "#ec4899", glowColor: "#f472b6" },
        { category: "LEGENDARY", title: "LEGENDARY!", color: "#f59e0b", glowColor: "#fbbf24" },
      ];

      const currentPraiseItem = PRAISE_POOL[praiseIndexRef.current % PRAISE_POOL.length];
      praiseIndexRef.current += 1;

      const praiseCategory: PraiseType = currentPraiseItem.category;
      const praiseTitle = currentPraiseItem.title;
      const praiseColor = currentPraiseItem.color;
      const praiseGlowColor = currentPraiseItem.glowColor;

      let praiseSub = `+${clearScore.toLocaleString("en-US")} PTS`;
      if (nextCombo > 1) {
        praiseSub = `x${nextCombo} Streak! +${clearScore.toLocaleString("en-US")} PTS`;
      }
      if (praiseCategory === "LEGENDARY") {
        praiseSub = `🏆 EFSANEVİ HAMLE! +${clearScore.toLocaleString("en-US")} PTS`;
      }

      // PATLAMADAN 0.50 SANİYE SONRA SESLİ GERİ BİLDİRİM VE ÖZEL KUTLAMA EFEKTLERİ:
      setTimeout(() => {
        // Trigger Audio Voice Announcement & Synthesizer Fanfare (0.50 sec after explosion)
        audio.playPraise(praiseCategory);

        // Trigger Visual Praise Banner
        triggerComboFloater(praiseTitle, praiseSub, praiseColor, praiseGlowColor);

        // Spawn In-Grid Floating Score Pill (+1,150)
        const popupId = Math.random().toString();
        const newScorePopup: ScorePopup = {
          id: popupId,
          score: clearScore,
          text: praiseTitle,
          x: Math.max(15, Math.min(85, percentX)),
          y: Math.max(15, Math.min(85, percentY)),
          color: praiseColor,
          isCombo: nextCombo > 1,
        };
        setScorePopups(prev => [...prev.slice(-4), newScorePopup]);
        setTimeout(() => {
          setScorePopups(prev => prev.filter(p => p.id !== popupId));
        }, 1300);

        // Glow Flash effect on board container
        setBoardGlowFlash(praiseColor);
        setTimeout(() => setBoardGlowFlash(null), praiseCategory === "LEGENDARY" ? 750 : 450);

        // Trigger extra confetti celebration for High Combo / Legendary
        if (praiseCategory === "LEGENDARY") {
          particleRef.current?.spawnConfetti("#fbbf24");
          particleRef.current?.spawnConfetti("#f97316");
          particleRef.current?.spawnConfetti("#e11d48");
          particleRef.current?.spawnConfetti("#ffffff");
        } else if (praiseCategory === "COMBO") {
          particleRef.current?.spawnConfetti("#f472b6");
          particleRef.current?.spawnConfetti("#c084fc");
        } else if (praiseCategory === "PERFECT") {
          particleRef.current?.spawnConfetti("#a855f7");
        }
      }, 1000);

    } else {
      // Reset combo chain
      setComboCount(0);
    }

    // Handle Frozen Mode State Progress
    if (gameMode === "FROZEN") {
      const updatedFrozen = { ...frozenCellsRef.current };
      let thawedAny = false;
      
      cellsToClear.forEach(coord => {
        if (updatedFrozen[coord] !== undefined) {
          // Single pop: completely destroyed and melted!
          delete updatedFrozen[coord];
          thawedAny = true;
        }
      });
      
      frozenCellsRef.current = updatedFrozen;
      setFrozenCells(updatedFrozen);
      
      if (thawedAny) {
        audio.playClear(2); // Play high pitch frosty sound
        
        // STRICT RULE: ONLY when ALL ice blocks on the board are completely destroyed (0 ice remaining):
        const remainingIceCount = Object.keys(updatedFrozen).length;
        if (remainingIceCount === 0) {
          if (frozenSpawnsRef.current < 4) {
            frozenCooldownRef.current = 30;
            setFrozenCooldown(30);
            setFrozenSpawnTimerActive(true);
            triggerComboFloater("BUZLAR ERİDİ! ❄️", "30 saniye sonra 2 yeni buz bloğu düşecek!", "#22d3ee");
          } else {
            // All 4 waves cleared! Trigger VICTORY!
            setGameState("VICTORY");
            audio.playNewRecordFanfare();
            particleRef.current?.spawnConfetti("#38bdf8");
            particleRef.current?.spawnConfetti("#fbbf24");
            particleRef.current?.spawnConfetti("#ffffff");
            triggerComboFloater("KAZANDIN! 🏆", "Tüm 4 dalga buz bloğunu erittiniz!", "#22d3ee");
          }
        }
      }
    }

    // Refresh layout states
    boardRef.current = newBoard;
    setBoard(newBoard);

    // Score update
    const finalScore = score + gainedPoints;
    setScore(finalScore);
    if (finalScore > highScore) {
      setHighScore(finalScore);
      localStorage.setItem(getHighScoreKey(gameMode), finalScore.toString());
    }

    // Generate 3 new shapes if all tray slots are empty
    let nextTray = [...newTray];
    const allEmpty = nextTray.every(item => item === null);
    if (allEmpty) {
      nextTray = getThreeRandomShapes();
    }
    setTrayBlocks(nextTray);

    // Reset Drag state parameters
    setDraggingId(null);
    setDraggingIndex(-1);
    setHoveredRow(null);
    setHoveredCol(null);
    setIsHoveredFit(false);
    isPlacingRef.current = false;

    // Immediately hide drag floating overlay so no lingering drag ghost appears
    const overlayEl = document.getElementById("drag-floating-overlay");
    if (overlayEl) {
      overlayEl.style.display = "none";
    }

    // Run game over checks
    const activeBlocks = nextTray.filter((b): b is BlockShape => b !== null);
    if (activeBlocks.length > 0) {
      const movesLeft = anyShapeCanFit(activeBlocks, newBoard);
      if (!movesLeft) {
        triggerGameOverAnimation(newBoard, finalScore, nextTray);
      }
    }
  };

  const spawnCellBurst = (r: number, c: number, color: string) => {
    let boardRect = boardRectRef.current;
    if (!boardRect) {
      const boardEl = document.getElementById("game-board");
      if (!boardEl) return;
      boardRect = boardEl.getBoundingClientRect();
      boardRectRef.current = boardRect;
    }
    const cellW = boardRect.width / 8;
    const cellH = boardRect.height / 8;
    const absX = boardRect.left + (c + 0.5) * cellW;
    const absY = boardRect.top + (r + 0.5) * cellH;
    // Multi-colored rainbow LED particles
    particleRef.current?.spawnBurst(absX, absY, color, 14, true);
  };

  // Helper calculation during drag positioning
  const calculateBoardHover = (
    clientX: number,
    clientY: number,
    shape: BlockShape,
    offsetX: number,
    offsetY: number
  ) => {
    // Use cached rect if available for 60fps lag-free rendering
    let boardRect = boardRectRef.current;
    if (!boardRect) {
      const boardEl = document.getElementById("game-board");
      if (boardEl) {
        boardRect = boardEl.getBoundingClientRect();
        boardRectRef.current = boardRect;
      }
    }
    if (!boardRect) return;

    const cellW = boardRect.width / 8;
    const cellH = boardRect.height / 8;

    // Projected top-left coordinates
    const shapeLeft = clientX - offsetX;
    const shapeTop = clientY - offsetY;

    // Find grid row and column index
    const col = Math.round((shapeLeft - boardRect.left) / cellW);
    const row = Math.round((shapeTop - boardRect.top) / cellH);

    const shapeRows = shape.matrix.length;
    const shapeCols = shape.matrix[0].length;

    if (row >= 0 && row <= 8 - shapeRows && col >= 0 && col <= 8 - shapeCols) {
      let fits = true;
      for (let r = 0; r < shapeRows; r++) {
        for (let c = 0; c < shapeCols; c++) {
          if (shape.matrix[r][c] === 1) {
            if (board[row + r][col + c] !== null) {
              fits = false;
              break;
            }
          }
        }
        if (!fits) break;
      }

      if (hoveredRow !== row || hoveredCol !== col || isHoveredFit !== fits) {
        setHoveredRow(row);
        setHoveredCol(col);
        setIsHoveredFit(fits);
      }
    } else {
      if (hoveredRow !== null || hoveredCol !== null || isHoveredFit !== false) {
        setHoveredRow(null);
        setHoveredCol(null);
        setIsHoveredFit(false);
      }
    }
  };

  // Restricts dragged items strictly inside the game frame (avoiding getting cut off due to frame overflow)
  const clampPosition = (clientX: number, clientY: number) => {
    let frameRect = frameRectRef.current;
    if (!frameRect && frameRef.current) {
      frameRect = frameRef.current.getBoundingClientRect();
      frameRectRef.current = frameRect;
    }
    const containerLeft = frameRect ? frameRect.left : 0;
    const containerWidth = frameRect ? frameRect.width : window.innerWidth;
    const containerTop = frameRect ? frameRect.top : 0;
    const containerHeight = frameRect ? frameRect.height : window.innerHeight;

    if (draggingIndex === -1 || !trayBlocks[draggingIndex]) {
      return {
        x: Math.max(containerLeft, Math.min(containerLeft + containerWidth, clientX)),
        y: Math.max(containerTop, Math.min(containerTop + containerHeight, clientY))
      };
    }
    const shape = trayBlocks[draggingIndex];
    if (!shape) {
      return {
        x: Math.max(containerLeft, Math.min(containerLeft + containerWidth, clientX)),
        y: Math.max(containerTop, Math.min(containerTop + containerHeight, clientY))
      };
    }
    const shapeCols = shape.matrix[0].length;
    const shapeRows = shape.matrix.length;
    let targetCellSize = 40;
    let boardRect = boardRectRef.current;
    if (!boardRect) {
      const boardEl = document.getElementById("game-board");
      if (boardEl) {
        boardRect = boardEl.getBoundingClientRect();
        boardRectRef.current = boardRect;
      }
    }
    if (boardRect) {
      targetCellSize = boardRect.width / 8;
    }
    const blockW = shapeCols * targetCellSize;
    const blockH = shapeRows * targetCellSize;

    // We want the block's visual bounds to stay completely within the game-frame
    // left_relative = x - containerLeft - dragOffsetRef.current.x >= padding
    // top_relative = y - containerTop - dragOffsetRef.current.y >= padding
    const padding = 4;
    const minX = containerLeft + dragOffsetRef.current.x + padding;
    const maxX = containerLeft + containerWidth - blockW + dragOffsetRef.current.x - padding;
    const topLimit = boardRect ? boardRect.top : containerTop;
    const minY = topLimit + dragOffsetRef.current.y + padding;
    const maxY = containerTop + containerHeight - blockH + dragOffsetRef.current.y - padding;

    const finalMinX = Math.min(minX, maxX);
    const finalMaxX = Math.max(minX, maxX);
    const finalMinY = Math.min(minY, maxY);
    const finalMaxY = Math.max(minY, maxY);

    return {
      x: Math.max(finalMinX, Math.min(finalMaxX, clientX)),
      y: Math.max(finalMinY, Math.min(finalMaxY, clientY))
    };
  };

  // Helper check if pointer is currently physically over the board boundaries
  const isPointerOverBoardAt = (x: number, y: number) => {
    const rect = boardRectRef.current;
    if (!rect) return false;
    return (
      x >= rect.left &&
      x <= rect.right &&
      y >= rect.top &&
      y <= rect.bottom
    );
  };

  // Legacy fallback check
  const isPointerOverBoard = () => {
    return isPointerOverBoardAt(dragPositionRef.current.x, dragPositionRef.current.y);
  };

  // Global Pointer Handlers for ultra-responsive dragging across the entire screen
  const handleGlobalPointerMove = (e: React.PointerEvent) => {
    if (gameState !== "PLAYING" || isGameOverPending) {
      if (draggingId !== null) {
        setDraggingId(null);
        setDraggingIndex(-1);
        setHoveredRow(null);
        setHoveredCol(null);
        setIsHoveredFit(false);
      }
      return;
    }
    if (draggingId === null || draggingIndex === -1) return;
    const activeBlock = trayBlocks[draggingIndex];
    if (!activeBlock) return;

    const clientX = e.clientX;
    const clientY = e.clientY;

    if (rafIdRef.current === null) {
      rafIdRef.current = requestAnimationFrame(() => {
        rafIdRef.current = null;
        
        const { x, y } = clampPosition(clientX, clientY);
        dragPositionRef.current = { x, y };

        // Update DOM element directly for butter-smooth lag-free dragging (bypass React re-render for 60+ FPS)
        const overlayEl = document.getElementById("drag-floating-overlay");
        if (overlayEl) {
          const offset = getFrameOffset();
          const tx = x - offset.x - dragOffsetRef.current.x;
          const ty = y - offset.y - dragOffsetRef.current.y;
          overlayEl.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
          overlayEl.style.opacity = "1";
        }

        calculateBoardHover(x, y, activeBlock, dragOffsetRef.current.x, dragOffsetRef.current.y);
      });
    }
  };

  const handleGlobalPointerUp = (e: React.PointerEvent) => {
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    const overlayEl = document.getElementById("drag-floating-overlay");
    if (overlayEl) {
      overlayEl.style.display = "none";
    }
    // Enable placing blocks on global pointer up if pointer/touch capture is lost (highly common on mobile)
    if (draggingId !== null && draggingIndex !== -1) {
      const shape = trayBlocks[draggingIndex];
      if (shape && hoveredRow !== null && hoveredCol !== null && isHoveredFit) {
        placeBlock(hoveredRow, hoveredCol, shape, draggingIndex);
      } else {
        setDraggingId(null);
        setDraggingIndex(-1);
        setHoveredRow(null);
        setHoveredCol(null);
        setIsHoveredFit(false);
      }
    }
  };

  // Pointer Grab Handlers (supports responsive drag offsets)
  const handleBlockPointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    shape: BlockShape,
    index: number
  ) => {
    if (gameState !== "PLAYING" || isPaused || isGameOverPending) return;
    isPlacingRef.current = false;

    // Grab handlers for mouse input (Left-click only on PC / mouse)
    if (e.pointerType === "mouse") {
      if (e.button !== 0) {
        return;
      }
    }
    e.preventDefault();
    const target = e.currentTarget;
    target.setPointerCapture(e.pointerId);

    audio.playGrab();

    // Cache the board and frame rectangles to prevent reflows during pointer move (lag fix)
    const boardEl = document.getElementById("game-board");
    if (boardEl) {
      boardRectRef.current = boardEl.getBoundingClientRect();
    }
    let fX = 0;
    let fY = 0;
    if (frameRef.current) {
      const rect = frameRef.current.getBoundingClientRect();
      frameRectRef.current = rect;
      fX = rect.left;
      fY = rect.top;
    }

    setDraggingId(shape.id);
    setDraggingIndex(index);
    setDragPosition({ x: e.clientX, y: e.clientY });
    dragPositionRef.current = { x: e.clientX, y: e.clientY };

    const shapeCols = shape.matrix[0].length;
    const shapeRows = shape.matrix.length;

    // Compute layout cell width
    let targetCellSize = 40;
    if (boardRectRef.current) {
      targetCellSize = boardRectRef.current.width / 8;
    }

    const blockW = shapeCols * targetCellSize;
    const blockH = shapeRows * targetCellSize;

    // Direct, ultra-responsive tactile dragging positioning
    // Compute dynamic finger offset based on selected device type for maximum readability and playability
    let upOffset = 0;
    if (deviceType === "PHONE") {
      upOffset = 75; // Float 75px above finger to prevent finger occlusion on mobile screens
    } else if (deviceType === "TABLET") {
      upOffset = 55; // Float 55px above finger for tablet screens
    } else {
      upOffset = 0; // Center directly on mouse cursor for PCs
    }

    const offsetVal = {
      x: blockW / 2,
      y: blockH / 2 + upOffset,
    };
    dragOffsetRef.current = offsetVal;
    setDragOffset(offsetVal);

    // Direct initial positioning to prevent floating overlay jumping on first frame
    const overlayEl = document.getElementById("drag-floating-overlay");
    if (overlayEl) {
      const tx = e.clientX - fX - offsetVal.x;
      const ty = e.clientY - fY - offsetVal.y;
      overlayEl.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
      overlayEl.style.opacity = "1";
    }

    // Initial hover assessment
    calculateBoardHover(e.clientX, e.clientY, shape, offsetVal.x, offsetVal.y);
  };

  const handleBlockPointerMove = (e: React.PointerEvent<HTMLDivElement>, shape: BlockShape) => {
    if (draggingId !== shape.id) return;
    e.preventDefault();
    e.stopPropagation(); // Avoid double execution from bubbling up to viewport!

    const clientX = e.clientX;
    const clientY = e.clientY;

    if (rafIdRef.current === null) {
      rafIdRef.current = requestAnimationFrame(() => {
        rafIdRef.current = null;
        
        const { x, y } = clampPosition(clientX, clientY);
        dragPositionRef.current = { x, y };

        // Update DOM element directly for butter-smooth lag-free dragging (bypass React re-render for 60+ FPS)
        const overlayEl = document.getElementById("drag-floating-overlay");
        if (overlayEl) {
          const offset = getFrameOffset();
          const tx = x - offset.x - dragOffsetRef.current.x;
          const ty = y - offset.y - dragOffsetRef.current.y;
          overlayEl.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
          overlayEl.style.opacity = "1";
        }

        calculateBoardHover(x, y, shape, dragOffsetRef.current.x, dragOffsetRef.current.y);
      });
    }
  };

  const handleBlockPointerUp = (e: React.PointerEvent<HTMLDivElement>, shape: BlockShape) => {
    if (draggingId !== shape.id) return;
    e.preventDefault();
    e.currentTarget.releasePointerCapture(e.pointerId);

    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }

    const overlayEl = document.getElementById("drag-floating-overlay");
    if (overlayEl) {
      overlayEl.style.display = "none";
    }

    if (hoveredRow !== null && hoveredCol !== null && isHoveredFit) {
      placeBlock(hoveredRow, hoveredCol, shape, draggingIndex);
    } else {
      // Snap block back smoothly
      setDraggingId(null);
      setDraggingIndex(-1);
      setHoveredRow(null);
      setHoveredCol(null);
      setIsHoveredFit(false);
      isPlacingRef.current = false;
    }
  };

  // Helper checks if a cell is being highlighted by a hover preview
  const isCellHoveredPreview = (r: number, c: number): { active: boolean; fit: boolean } => {
    if (draggingId === null || hoveredRow === null || hoveredCol === null) {
      return { active: false, fit: false };
    }

    const shape = trayBlocks[draggingIndex];
    if (!shape) return { active: false, fit: false };

    const relativeRow = r - hoveredRow;
    const relativeCol = c - hoveredCol;

    if (
      relativeRow >= 0 &&
      relativeRow < shape.matrix.length &&
      relativeCol >= 0 &&
      relativeCol < shape.matrix[0].length
    ) {
      if (shape.matrix[relativeRow][relativeCol] === 1) {
        return { active: true, fit: isHoveredFit };
      }
    }

    return { active: false, fit: false };
  };

  // Calculate which rows and columns will explode if currently dragged shape is placed at hoveredRow, hoveredCol
  const hoverClearingData = useMemo(() => {
    if (draggingIndex === -1 || hoveredRow === null || hoveredCol === null || !isHoveredFit) {
      return { rows: [] as number[], cols: [] as number[], cells: new Set<string>() };
    }
    const shape = trayBlocks[draggingIndex];
    if (!shape) return { rows: [] as number[], cols: [] as number[], cells: new Set<string>() };

    const shapeRows = shape.matrix.length;
    const shapeCols = shape.matrix[0].length;

    // Check if placement is strictly inside bounds and doesn't overlap existing blocks
    for (let r = 0; r < shapeRows; r++) {
      for (let c = 0; c < shapeCols; c++) {
        if (shape.matrix[r][c] === 1) {
          const targetR = hoveredRow + r;
          const targetC = hoveredCol + c;
          if (targetR < 0 || targetR >= 8 || targetC < 0 || targetC >= 8) {
            return { rows: [] as number[], cols: [] as number[], cells: new Set<string>() };
          }
          if (board[targetR][targetC] !== null) {
            return { rows: [] as number[], cols: [] as number[], cells: new Set<string>() };
          }
        }
      }
    }

    // Build hypothetical board
    const tempBoard = board.map(row => [...row]);
    for (let r = 0; r < shapeRows; r++) {
      for (let c = 0; c < shapeCols; c++) {
        if (shape.matrix[r][c] === 1) {
          tempBoard[hoveredRow + r][hoveredCol + c] = shape.color;
        }
      }
    }

    const completedRows: number[] = [];
    for (let r = 0; r < 8; r++) {
      if (tempBoard[r].every(cell => cell !== null)) {
        completedRows.push(r);
      }
    }

    const completedCols: number[] = [];
    for (let c = 0; c < 8; c++) {
      let isColFull = true;
      for (let r = 0; r < 8; r++) {
        if (tempBoard[r][c] === null) {
          isColFull = false;
          break;
        }
      }
      if (isColFull) {
        completedCols.push(c);
      }
    }

    const cells = new Set<string>();
    completedRows.forEach(r => {
      for (let c = 0; c < 8; c++) cells.add(`${r},${c}`);
    });
    completedCols.forEach(c => {
      for (let r = 0; r < 8; r++) cells.add(`${r},${c}`);
    });

    return { rows: completedRows, cols: completedCols, cells };
  }, [draggingIndex, hoveredRow, hoveredCol, isHoveredFit, trayBlocks, board]);

  // Hover Preview Clearing Rows & Cols
  const activeClearingRows = useMemo(() => {
    return hoverClearingData.rows;
  }, [hoverClearingData.rows]);

  const activeClearingCols = useMemo(() => {
    return hoverClearingData.cols;
  }, [hoverClearingData.cols]);

  return (
    <div
      id="game-viewport"
      onPointerMove={handleGlobalPointerMove}
      onPointerUp={handleGlobalPointerUp}
      className={`relative w-screen h-screen overflow-hidden ${themeStyles[theme].viewportBg} flex items-center justify-center font-sans transition-colors duration-500`}
    >
      {/* 60FPS Particles Canvas covering the device background */}
      <ParticleCanvas onRef={(ref) => (particleRef.current = ref)} isLowPerfMode={isLowPerfMode} />

      {/* Main Unified Frame wrapper - Full Screen on Mobile, Elegant centered card on PC */}
      <div 
        id="game-frame" 
        ref={frameRef} 
        className={`game-container w-full h-full ${
          deviceType === "PHONE" || isFullscreen
            ? "max-w-none max-h-none rounded-none" 
            : "sm:max-w-[450px] sm:w-[95%] sm:h-[95vh] sm:max-h-[820px] sm:rounded-3xl"
        } ${themeStyles[theme].frameBg} relative z-10 flex flex-col justify-between p-3.5 sm:p-5 overflow-hidden transition-all duration-200`}
      >
        
        {/* ==================================
            1. MAIN MENU SCREEN (MATCHED TO SCREENSHOT)
           ================================== */}
        <AnimatePresence>
          {gameState === "MENU" && (
            <motion.div
              id="menu-screen"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.35, ease: "easeOut" }}
              className="absolute inset-0 flex flex-col justify-between py-4 px-3 sm:py-8 sm:px-6 z-20 overflow-hidden bg-[#0a0718]"
            >
              {/* 3D Wireframe Square Cube Room (Kare Oda - Tavan, Zemin, Sol, Sağ ve Arka Duvar Kılavuz Çizgileri) */}
              <div className="absolute inset-0 pointer-events-none overflow-hidden z-0 select-none bg-[#090616]">
                {/* SVG 3D Perspective Cube Room Wireframe */}
                <svg
                  className="absolute inset-0 w-full h-full"
                  xmlns="http://www.w3.org/2000/svg"
                  preserveAspectRatio="none"
                  viewBox="0 0 400 800"
                >
                  <defs>
                    {/* Room Corner & Frame Glow Gradients */}
                    <linearGradient id="roomCornerGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#d8b4fe" stopOpacity="0.8" />
                      <stop offset="50%" stopColor="#c084fc" stopOpacity="0.55" />
                      <stop offset="100%" stopColor="#e9d5ff" stopOpacity="0.9" />
                    </linearGradient>

                    <linearGradient id="roomFrameGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#a855f7" stopOpacity="0.7" />
                      <stop offset="50%" stopColor="#c084fc" stopOpacity="0.4" />
                      <stop offset="100%" stopColor="#a855f7" stopOpacity="0.7" />
                    </linearGradient>

                    <linearGradient id="wallGridLineGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#9333ea" stopOpacity="0.3" />
                      <stop offset="50%" stopColor="#a855f7" stopOpacity="0.5" />
                      <stop offset="100%" stopColor="#c084fc" stopOpacity="0.65" />
                    </linearGradient>

                    {/* Ambient Room Glow */}
                    <radialGradient id="cubeRoomGlow" cx="50%" cy="35%" r="65%">
                      <stop offset="0%" stopColor="#581c87" stopOpacity="0.35" />
                      <stop offset="45%" stopColor="#2e1065" stopOpacity="0.15" />
                      <stop offset="100%" stopColor="#070412" stopOpacity="0" />
                    </radialGradient>

                    {/* Neon Glow Filter */}
                    <filter id="neonRoomGlow" x="-20%" y="-20%" width="140%" height="140%">
                      <feGaussianBlur stdDeviation="1.5" result="blur" />
                      <feMerge>
                        <feMergeNode in="blur" />
                        <feMergeNode in="SourceGraphic" />
                      </feMerge>
                    </filter>
                  </defs>

                  {/* Ambient Deep Space Violet Glow */}
                  <rect x="0" y="0" width="400" height="800" fill="url(#cubeRoomGlow)" />

                  {/* ========================================================
                      1. CONCENTRIC 3D SQUARE ROOM DEPTH FRAMES (Kare Oda Çerçeveleri)
                     ======================================================== */}
                  {/* Outer Viewport Edge Frame */}
                  <rect x="2" y="2" width="396" height="796" fill="none" stroke="#a855f7" strokeWidth="1.6" opacity="0.7" filter="url(#neonRoomGlow)" />
                  
                  {/* Depth Frame 1 */}
                  <rect x="30" y="40" width="340" height="720" fill="none" stroke="url(#roomFrameGrad)" strokeWidth="1.3" opacity="0.6" />
                  
                  {/* Depth Frame 2 */}
                  <rect x="65" y="85" width="270" height="630" fill="none" stroke="url(#roomFrameGrad)" strokeWidth="1.2" opacity="0.5" />
                  
                  {/* Depth Frame 3 */}
                  <rect x="105" y="140" width="190" height="520" fill="none" stroke="url(#roomFrameGrad)" strokeWidth="1.1" opacity="0.45" />
                  
                  {/* Depth Frame 4 - Back Wall Square (Arka Kare Duvar) */}
                  <rect x="145" y="195" width="110" height="410" fill="none" stroke="#c084fc" strokeWidth="1.3" opacity="0.6" filter="url(#neonRoomGlow)" />
                  
                  {/* Depth Frame 5 - Deepest Core */}
                  <rect x="175" y="240" width="50" height="320" fill="none" stroke="#9333ea" strokeWidth="1.0" opacity="0.4" />

                  {/* ========================================================
                      2. 4 MAIN CORNER STRUTS (Odanın 4 Ana Köşe Kirişi)
                     ======================================================== */}
                  {/* Top-Left Corner: from back wall corner (145, 195) to outer corner (0, 0) */}
                  <line x1="145" y1="195" x2="0" y2="0" stroke="url(#roomCornerGrad)" strokeWidth="1.8" filter="url(#neonRoomGlow)" />
                  {/* Top-Right Corner: from back wall corner (255, 195) to outer corner (400, 0) */}
                  <line x1="255" y1="195" x2="400" y2="0" stroke="url(#roomCornerGrad)" strokeWidth="1.8" filter="url(#neonRoomGlow)" />
                  {/* Bottom-Left Corner: from back wall corner (145, 605) to outer corner (0, 800) */}
                  <line x1="145" y1="605" x2="0" y2="800" stroke="url(#roomCornerGrad)" strokeWidth="1.8" filter="url(#neonRoomGlow)" />
                  {/* Bottom-Right Corner: from back wall corner (255, 605) to outer corner (400, 800) */}
                  <line x1="255" y1="605" x2="400" y2="800" stroke="url(#roomCornerGrad)" strokeWidth="1.8" filter="url(#neonRoomGlow)" />

                  {/* ========================================================
                      3. CEILING PERSPECTIVE GRID (Tavan Kareleri)
                     ======================================================== */}
                  <line x1="172" y1="195" x2="80" y2="0" stroke="url(#wallGridLineGrad)" strokeWidth="1.1" opacity="0.45" />
                  <line x1="200" y1="195" x2="200" y2="0" stroke="#c084fc" strokeWidth="1.3" opacity="0.6" />
                  <line x1="228" y1="195" x2="320" y2="0" stroke="url(#wallGridLineGrad)" strokeWidth="1.1" opacity="0.45" />

                  {/* ========================================================
                      4. FLOOR PERSPECTIVE GRID (Zemin Kareleri)
                     ======================================================== */}
                  <line x1="165" y1="605" x2="50" y2="800" stroke="url(#wallGridLineGrad)" strokeWidth="1.2" opacity="0.55" />
                  <line x1="185" y1="605" x2="125" y2="800" stroke="url(#wallGridLineGrad)" strokeWidth="1.2" opacity="0.55" />
                  <line x1="200" y1="605" x2="200" y2="800" stroke="#d8b4fe" strokeWidth="1.5" opacity="0.75" filter="url(#neonRoomGlow)" />
                  <line x1="215" y1="605" x2="275" y2="800" stroke="url(#wallGridLineGrad)" strokeWidth="1.2" opacity="0.55" />
                  <line x1="235" y1="605" x2="350" y2="800" stroke="url(#wallGridLineGrad)" strokeWidth="1.2" opacity="0.55" />

                  {/* ========================================================
                      5. LEFT WALL PERSPECTIVE GRID (Sol Duvar Kareleri)
                     ======================================================== */}
                  <line x1="145" y1="270" x2="0" y2="150" stroke="url(#wallGridLineGrad)" strokeWidth="1.1" opacity="0.45" />
                  <line x1="145" y1="370" x2="0" y2="350" stroke="url(#wallGridLineGrad)" strokeWidth="1.1" opacity="0.45" />
                  <line x1="145" y1="470" x2="0" y2="550" stroke="url(#wallGridLineGrad)" strokeWidth="1.1" opacity="0.5" />
                  <line x1="145" y1="540" x2="0" y2="690" stroke="url(#wallGridLineGrad)" strokeWidth="1.1" opacity="0.5" />

                  {/* ========================================================
                      6. RIGHT WALL PERSPECTIVE GRID (Sağ Duvar Kareleri)
                     ======================================================== */}
                  <line x1="255" y1="270" x2="400" y2="150" stroke="url(#wallGridLineGrad)" strokeWidth="1.1" opacity="0.45" />
                  <line x1="255" y1="370" x2="400" y2="350" stroke="url(#wallGridLineGrad)" strokeWidth="1.1" opacity="0.45" />
                  <line x1="255" y1="470" x2="400" y2="550" stroke="url(#wallGridLineGrad)" strokeWidth="1.1" opacity="0.5" />
                  <line x1="255" y1="540" x2="400" y2="690" stroke="url(#wallGridLineGrad)" strokeWidth="1.1" opacity="0.5" />

                  {/* ========================================================
                      7. BACK WALL INNER GRID (Arka Kare Duvar Izgarası)
                     ======================================================== */}
                  <line x1="145" y1="300" x2="255" y2="300" stroke="#9333ea" strokeWidth="0.9" opacity="0.35" />
                  <line x1="145" y1="400" x2="255" y2="400" stroke="#9333ea" strokeWidth="0.9" opacity="0.35" />
                  <line x1="145" y1="500" x2="255" y2="500" stroke="#9333ea" strokeWidth="0.9" opacity="0.35" />
                  <line x1="200" y1="195" x2="200" y2="605" stroke="#9333ea" strokeWidth="0.9" opacity="0.35" />
                </svg>

                {/* Right Edge Neon Violet Light Beam */}
                <div className="absolute right-0 inset-y-0 w-28 bg-gradient-to-l from-purple-600/30 via-purple-600/10 to-transparent blur-xl pointer-events-none" />
                <div className="absolute -top-10 inset-x-0 h-36 bg-gradient-to-b from-purple-700/25 to-transparent blur-2xl pointer-events-none" />
              </div>

              {/* Top: Premium Badge & Logo with subtle purple neon glow and floating motion */}
              <motion.div 
                animate={{ y: [0, -6, 0] }}
                transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
                className="flex flex-col items-center mt-1 sm:mt-3 z-10 select-none"
              >
                {/* Premium Badge */}
                <div className="flex items-center space-x-1.5 bg-[#170e2d]/90 border border-purple-500/40 rounded-full px-3 py-0.5 sm:py-1 mb-1.5 sm:mb-2 shadow-[0_0_14px_rgba(168,85,247,0.35)] backdrop-blur-md">
                  <Sparkles className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-purple-300 animate-pulse" />
                  <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-widest text-purple-200">
                    PREMIUM SÜRÜM
                  </span>
                </div>

                {/* Main Title - Mor Renkli & Mor Neon Işıltılı */}
                <h1 
                  className="text-3xl sm:text-4xl md:text-5xl font-black tracking-wider text-[#eed9ff] font-display uppercase drop-shadow-[0_0_15px_rgba(192,132,252,0.9)] drop-shadow-[0_0_30px_rgba(168,85,247,0.7)] drop-shadow-[0_0_50px_rgba(147,51,234,0.5)]"
                  style={{
                    textShadow: "0 0 10px rgba(216, 180, 254, 0.8), 0 0 20px rgba(168, 85, 247, 0.6), 0 0 35px rgba(147, 51, 234, 0.4)"
                  }}
                >
                  CUBE PUZZLE
                </h1>
                <p className="text-[11px] sm:text-xs text-slate-400 mt-0.5 tracking-wide text-center font-medium">
                  Bağımlılık Yapan Zeka Bulmacası
                </p>
              </motion.div>

              {/* High Score Panel (Card matches screenshot) */}
              <div
                id="menu-highscore-box"
                className="w-full bg-[#0d0e24]/90 border border-indigo-950/80 rounded-2xl p-2.5 sm:p-3.5 flex items-center justify-between shadow-[0_8px_20px_rgba(0,0,0,0.6)] my-1 sm:my-1.5 z-10 backdrop-blur-sm"
              >
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center shadow-[0_0_12px_rgba(245,158,11,0.2)]">
                    <Trophy className="w-5 h-5 text-amber-400" />
                  </div>
                  <div>
                    <p className="text-[9px] sm:text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      EN YÜKSEK SKOR
                    </p>
                    <p className="text-xl sm:text-2xl font-black font-mono text-white tracking-tight leading-tight">
                      {highScore > 0 ? highScore.toLocaleString("tr-TR") : "3.094"}
                    </p>
                  </div>
                </div>
                <div className="text-right pr-1">
                  <span className="text-[10px] sm:text-xs font-mono font-semibold text-slate-500 uppercase tracking-wider">
                    {gameMode === "CLASSIC" ? "KLASİK" : gameMode === "TIME_ATTACK" ? "ZAMAN" : gameMode === "FROZEN" ? "BUZ" : "BOSS"}
                  </span>
                </div>
              </div>

              {/* Game Modes Panel Container */}
              <div className="w-full bg-[#0b0c20]/90 border border-indigo-950/80 rounded-2xl p-2.5 sm:p-3 flex flex-col space-y-1.5 sm:space-y-2 my-0.5 sm:my-1 z-10 shadow-[0_8px_24px_rgba(0,0,0,0.5)] backdrop-blur-sm">
                {/* Header */}
                <div className="flex items-center space-x-1.5 text-indigo-400 px-1 pt-0.5">
                  <Flame className="w-3.5 h-3.5" />
                  <span className="text-[10px] sm:text-xs font-black uppercase tracking-wider">OYUN MODLARI</span>
                </div>
                
                {/* Modes List */}
                <div className="flex flex-col space-y-1.5 sm:space-y-2">
                  {[
                    { id: "CLASSIC", name: "KLASİK MOD", desc: "Sınırsız Süre & Rahatlatıcı Bulmaca", icon: Sparkles, iconBg: "bg-indigo-950/60 border-indigo-700/50 text-indigo-300" },
                    { id: "TIME_ATTACK", name: "ZAMANLA YARIŞ", desc: "5 dakika içinde en yüksek rekor", icon: Clock, iconBg: "bg-rose-950/50 border-rose-800/40 text-rose-400" },
                    { id: "FROZEN", name: "BUZ MODU", desc: "Buz kütlelerini eritin ve hayatta kalın", icon: Snowflake, iconBg: "bg-cyan-950/60 border-cyan-500/50 text-cyan-300 shadow-[0_0_10px_rgba(6,182,212,0.3)]" },
                    { id: "BOSS", name: "BOSS MODU", desc: "15 patlama yaparak Küp Kralı'nı yen!", icon: Crown, iconBg: "bg-amber-950/50 border-amber-800/40 text-amber-400" },
                  ].map(mode => {
                    const isSelected = gameMode === mode.id;
                    const IconComp = mode.icon;
                    return (
                      <button
                        key={mode.id}
                        onPointerDown={handleFastClick(() => {
                          audio.playClick();
                          setGameMode(mode.id as any);
                        })}
                        className={`flex items-center p-2 sm:p-2.5 rounded-xl border text-left transition-all relative overflow-hidden group ${
                          isSelected 
                            ? "bg-[#131435] border-indigo-500/90 shadow-[0_0_15px_rgba(99,102,241,0.3)]" 
                            : "bg-[#0d0e24]/70 border-slate-900 hover:border-slate-800 hover:bg-[#0f102c]"
                        }`}
                      >
                        <div className={`w-8 h-8 sm:w-9 sm:h-9 rounded-lg border flex items-center justify-center mr-2.5 shrink-0 ${mode.iconBg}`}>
                          {IconComp && <IconComp className="w-4 h-4 sm:w-4.5 sm:h-4.5" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <span className="text-[11px] sm:text-xs font-black text-white tracking-wide uppercase block truncate">
                            {mode.name}
                          </span>
                          <p className="text-[9px] sm:text-[10px] text-slate-400 leading-tight truncate mt-0.5">
                            {mode.desc}
                          </p>
                        </div>
                        
                        {/* Selected Indicator Pill on Top-Right Corner */}
                        {isSelected && (
                          <div className="absolute top-0 right-0 w-3 h-3 bg-indigo-500 rounded-bl-lg shadow-[0_0_8px_rgba(99,102,241,0.8)]" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Bottom Interactive Buttons */}
              <div className="flex flex-col space-y-2 sm:space-y-3 mt-1 sm:mt-2 mb-1 z-10">
                {/* Giant Vibrant OYNA Button with Geometric Mosaic Overlay */}
                <button
                  id="play-button"
                  onPointerDown={handleFastClick(handleStartGame)}
                  className="w-full py-3 sm:py-3.5 rounded-2xl bg-gradient-to-r from-violet-600 via-indigo-600 to-purple-600 hover:from-violet-500 hover:to-indigo-500 text-white font-black text-base sm:text-lg shadow-[0_8px_25px_rgba(124,58,237,0.5)] border border-violet-400/40 flex items-center justify-center space-x-2 active:scale-95 transition-all duration-150 relative overflow-hidden group"
                >
                  {/* Geometric Triangle Mosaic Texture Overlay on Right Side */}
                  <svg 
                    className="absolute right-0 top-0 bottom-0 w-1/3 h-full opacity-35 pointer-events-none"
                    viewBox="0 0 100 60" 
                    preserveAspectRatio="none"
                  >
                    <polygon points="0,0 40,0 20,30" fill="rgba(255,255,255,0.25)" />
                    <polygon points="40,0 80,0 60,30" fill="rgba(255,255,255,0.15)" />
                    <polygon points="80,0 100,0 100,30 90,30" fill="rgba(255,255,255,0.3)" />
                    <polygon points="20,30 60,30 40,60" fill="rgba(255,255,255,0.2)" />
                    <polygon points="60,30 90,30 75,60" fill="rgba(255,255,255,0.35)" />
                    <polygon points="90,30 100,30 100,60 75,60" fill="rgba(255,255,255,0.15)" />
                    <polygon points="0,0 20,30 0,60" fill="rgba(255,255,255,0.1)" />
                    <polygon points="20,30 40,60 0,60" fill="rgba(255,255,255,0.25)" />
                  </svg>

                  <Play className="w-5 h-5 fill-white text-white z-10" />
                  <span className="tracking-wider z-10 font-display">OYNA</span>
                </button>

                {/* 2 Crystal Gemstone Capsule Buttons: AYARLAR & SES (Faceted Gem Cut & Neon Glow) */}
                <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                  {/* AYARLAR Button */}
                  <button
                    id="menu-settings-btn"
                    onPointerDown={handleFastClick(() => {
                      audio.playClick();
                      setShowSettings(true);
                    })}
                    className="relative w-full h-11 sm:h-12 flex items-center justify-center active:scale-95 transition-all duration-150 group"
                  >
                    {/* SVG Faceted Crystal Gemstone Frame */}
                    <svg className="absolute inset-0 w-full h-full pointer-events-none" preserveAspectRatio="none" viewBox="0 0 160 48">
                      <defs>
                        <linearGradient id="crystalBorderAYARLAR" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
                          <stop offset="20%" stopColor="#c084fc" stopOpacity="0.85" />
                          <stop offset="50%" stopColor="#7c3aed" stopOpacity="0.6" />
                          <stop offset="80%" stopColor="#a855f7" stopOpacity="0.85" />
                          <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.9" />
                        </linearGradient>
                        <linearGradient id="facetTopAYARLAR" x1="0%" y1="0%" x2="0%" y2="100%">
                          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.75" />
                          <stop offset="100%" stopColor="#c084fc" stopOpacity="0.15" />
                        </linearGradient>
                        <linearGradient id="facetBottomAYARLAR" x1="0%" y1="100%" x2="0%" y2="0%">
                          <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.6" />
                          <stop offset="100%" stopColor="#7c3aed" stopOpacity="0.15" />
                        </linearGradient>
                      </defs>

                      {/* Outer Faceted Shape with Chamfered Corners */}
                      <path 
                        d="M 12,2 L 148,2 L 158,12 L 158,36 L 148,46 L 12,46 L 2,36 L 2,12 Z" 
                        fill="#150e2f" 
                        stroke="url(#crystalBorderAYARLAR)" 
                        strokeWidth="1.8"
                        filter="drop-shadow(0 0 10px rgba(168,85,247,0.5))"
                      />

                      {/* Inner Gem Core */}
                      <path 
                        d="M 18,7 L 142,7 L 153,16 L 153,32 L 142,41 L 18,41 L 7,32 L 7,16 Z" 
                        fill="#191138" 
                        stroke="rgba(192,132,252,0.4)" 
                        strokeWidth="1"
                      />

                      {/* Beveled Facet Surfaces */}
                      <polygon points="12,2 148,2 142,7 18,7" fill="url(#facetTopAYARLAR)" />
                      <polygon points="12,46 148,46 142,41 18,41" fill="url(#facetBottomAYARLAR)" />
                      <polygon points="2,12 12,2 18,7 7,16 7,32 18,41 12,46 2,36" fill="rgba(216,180,254,0.3)" />
                      <polygon points="158,12 148,2 142,7 153,16 153,32 142,41 148,46 158,36" fill="rgba(147,51,234,0.35)" />

                      {/* Prismatic Crystal Corner Highlights */}
                      <polygon points="2,12 12,2 18,7 7,16" fill="rgba(255,255,255,0.85)" />
                      <polygon points="148,2 158,12 153,16 142,7" fill="rgba(216,180,254,0.75)" />
                      <polygon points="2,36 12,46 18,41 7,32" fill="rgba(56,189,248,0.7)" />
                      <polygon points="158,36 148,46 142,41 153,32" fill="rgba(192,132,252,0.75)" />
                    </svg>

                    <div className="relative z-10 flex items-center justify-center space-x-1.5 sm:space-x-2">
                      <Settings className="w-4 h-4 text-purple-200 group-hover:rotate-45 transition-transform duration-300 drop-shadow-[0_0_6px_rgba(216,180,254,0.8)]" />
                      <span className="font-black text-xs sm:text-sm text-white tracking-wider uppercase font-display drop-shadow-[0_0_8px_rgba(255,255,255,0.6)]">
                        AYARLAR
                      </span>
                    </div>
                  </button>

                  {/* SES Button */}
                  <button
                    id="menu-mute-btn"
                    onPointerDown={handleFastClick(toggleMute)}
                    className="relative w-full h-11 sm:h-12 flex items-center justify-center active:scale-95 transition-all duration-150 group"
                  >
                    {/* SVG Faceted Crystal Gemstone Frame */}
                    <svg className="absolute inset-0 w-full h-full pointer-events-none" preserveAspectRatio="none" viewBox="0 0 160 48">
                      <defs>
                        <linearGradient id="crystalBorderSES" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
                          <stop offset="20%" stopColor="#c084fc" stopOpacity="0.85" />
                          <stop offset="50%" stopColor="#7c3aed" stopOpacity="0.6" />
                          <stop offset="80%" stopColor="#a855f7" stopOpacity="0.85" />
                          <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.9" />
                        </linearGradient>
                        <linearGradient id="facetTopSES" x1="0%" y1="0%" x2="0%" y2="100%">
                          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.75" />
                          <stop offset="100%" stopColor="#c084fc" stopOpacity="0.15" />
                        </linearGradient>
                        <linearGradient id="facetBottomSES" x1="0%" y1="100%" x2="0%" y2="0%">
                          <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.6" />
                          <stop offset="100%" stopColor="#7c3aed" stopOpacity="0.15" />
                        </linearGradient>
                      </defs>

                      {/* Outer Faceted Shape with Chamfered Corners */}
                      <path 
                        d="M 12,2 L 148,2 L 158,12 L 158,36 L 148,46 L 12,46 L 2,36 L 2,12 Z" 
                        fill="#150e2f" 
                        stroke="url(#crystalBorderSES)" 
                        strokeWidth="1.8"
                        filter="drop-shadow(0 0 10px rgba(168,85,247,0.5))"
                      />

                      {/* Inner Gem Core */}
                      <path 
                        d="M 18,7 L 142,7 L 153,16 L 153,32 L 142,41 L 18,41 L 7,32 L 7,16 Z" 
                        fill="#191138" 
                        stroke="rgba(192,132,252,0.4)" 
                        strokeWidth="1"
                      />

                      {/* Beveled Facet Surfaces */}
                      <polygon points="12,2 148,2 142,7 18,7" fill="url(#facetTopSES)" />
                      <polygon points="12,46 148,46 142,41 18,41" fill="url(#facetBottomSES)" />
                      <polygon points="2,12 12,2 18,7 7,16 7,32 18,41 12,46 2,36" fill="rgba(216,180,254,0.3)" />
                      <polygon points="158,12 148,2 142,7 153,16 153,32 142,41 148,46 158,36" fill="rgba(147,51,234,0.35)" />

                      {/* Prismatic Crystal Corner Highlights */}
                      <polygon points="2,12 12,2 18,7 7,16" fill="rgba(255,255,255,0.85)" />
                      <polygon points="148,2 158,12 153,16 142,7" fill="rgba(216,180,254,0.75)" />
                      <polygon points="2,36 12,46 18,41 7,32" fill="rgba(56,189,248,0.7)" />
                      <polygon points="158,36 148,46 142,41 153,32" fill="rgba(192,132,252,0.75)" />
                    </svg>

                    <div className="relative z-10 flex items-center justify-center space-x-1.5 sm:space-x-2">
                      {isMuted ? (
                        <>
                          <VolumeX className="w-4 h-4 text-rose-400 drop-shadow-[0_0_6px_rgba(251,113,133,0.8)]" />
                          <span className="font-black text-xs sm:text-sm text-slate-200 tracking-wider uppercase font-display">
                            SES: KAPALI
                          </span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="w-4 h-4 text-purple-200 drop-shadow-[0_0_6px_rgba(216,180,254,0.8)]" />
                          <span className="font-black text-xs sm:text-sm text-white tracking-wider uppercase font-display drop-shadow-[0_0_8px_rgba(255,255,255,0.6)]">
                            SES
                          </span>
                        </>
                      )}
                    </div>
                  </button>
                </div>

                {/* Bottom Right Sparkle Star (As seen in screenshot) */}
                <div className="flex justify-end items-center pr-8 sm:pr-10 pt-0.5">
                  <span className="text-purple-300 text-lg sm:text-xl select-none animate-pulse drop-shadow-[0_0_8px_rgba(216,180,254,0.8)]">
                    ✦
                  </span>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ==================================
            2. PLAYING GAMEPLAY SCREEN
           ================================== */}
        <AnimatePresence>
          {gameState === "PLAYING" && (
            <motion.div
              id="gameplay-screen"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 flex flex-col justify-between py-2.5 px-3 sm:py-4 sm:px-4 z-10"
            >
              {/* Gameplay Header */}
              <div id="game-header" className="flex items-center justify-between">
                {/* Score Indicators */}
                <div className="flex items-center space-x-1.5 sm:space-x-2.5">
                  <div className="relative flex items-center">
                    <div className="glass-panel px-2.5 py-1 sm:px-4 sm:py-2 rounded-xl sm:rounded-2xl flex flex-col shadow-sm">
                      <span className="text-[9px] sm:text-[10px] font-semibold text-indigo-300 uppercase tracking-wider">SKOR</span>
                      <span className="text-base sm:text-xl font-bold font-mono text-white leading-tight">{score}</span>
                    </div>

                    {/* Zaman Modu ve Buz Modunda Skorun Altındaki Kombo Göstergesi (Skoru kesinlikle kaydırmadan tam altına gelir) */}
                    {(gameMode === "TIME_ATTACK" || gameMode === "FROZEN") && comboCount > 0 && (
                      <motion.div
                        initial={{ scale: 0, opacity: 0, y: -4 }}
                        animate={{ scale: 1, opacity: 1, y: 0 }}
                        exit={{ scale: 0, opacity: 0 }}
                        className={`absolute top-[calc(100%+4px)] left-0 right-0 z-20 px-1 py-0.5 rounded-lg flex items-center justify-center space-x-1 border shadow-md pointer-events-none ${
                          comboCount >= 5
                            ? "bg-cyan-950/90 border-cyan-400/70 text-cyan-300 shadow-[0_0_8px_rgba(34,211,238,0.4)] backdrop-blur-sm"
                            : comboCount >= 3
                            ? "bg-rose-950/90 border-rose-400/70 text-rose-300 shadow-[0_0_8px_rgba(244,63,94,0.4)] backdrop-blur-sm"
                            : "bg-orange-950/90 border-orange-400/70 text-orange-300 shadow-[0_0_6px_rgba(249,115,22,0.3)] backdrop-blur-sm"
                        }`}
                      >
                        <Flame className="w-2.5 h-2.5 text-orange-400 fill-orange-400/40 animate-pulse shrink-0" />
                        <span className="text-[8px] sm:text-[9px] font-black font-mono tracking-tight whitespace-nowrap">KOMBO x{comboCount}</span>
                      </motion.div>
                    )}
                  </div>

                  <div className={`glass-panel px-2.5 py-1 sm:px-4 sm:py-2 rounded-xl sm:rounded-2xl flex flex-col shadow-sm transition-all duration-300 ${
                    score > sessionStartHighScore && score > 0
                      ? "bg-amber-500/20 border-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.7)] animate-pulse"
                      : ""
                  }`}>
                    <span className="text-[9px] sm:text-[10px] font-semibold text-amber-400 uppercase tracking-wider flex items-center space-x-1">
                      <Trophy className="w-2.5 h-2.5" />
                      <span>REKOR</span>
                    </span>
                    <span className={`text-base sm:text-xl font-bold font-mono leading-tight ${score > sessionStartHighScore && score > 0 ? "text-amber-300" : "text-amber-200"}`}>{highScore}</span>
                  </div>

                  {/* Klasik ve Boss Modunda Yan Taraf Flaming Combo Streak Indicator */}
                  {gameMode !== "TIME_ATTACK" && gameMode !== "FROZEN" && comboCount > 0 && (
                    <motion.div
                      initial={{ scale: 0, rotate: -15 }}
                      animate={{ scale: 1, rotate: 0 }}
                      className={`glass-panel px-2 py-0.5 sm:px-3 sm:py-1.5 rounded-xl sm:rounded-2xl flex flex-col items-center justify-center shadow-md border transition-all duration-300 ${
                        comboCount >= 5
                          ? "bg-cyan-500/10 border-cyan-400/50 shadow-[0_0_15px_rgba(34,211,238,0.4)]"
                          : comboCount >= 3
                          ? "bg-rose-500/10 border-rose-400/50 shadow-[0_0_12px_rgba(244,63,94,0.3)]"
                          : "bg-orange-500/10 border-orange-400/50 shadow-[0_0_8px_rgba(249,115,22,0.2)]"
                      }`}
                    >
                      <span className="text-[8px] sm:text-[9px] font-extrabold uppercase tracking-widest flex items-center gap-1 leading-none text-orange-400">
                        <Flame className={`w-3 h-3 ${
                          comboCount >= 5
                            ? "text-cyan-400 fill-cyan-400/30 animate-bounce"
                            : comboCount >= 3
                            ? "text-rose-400 fill-rose-400/30 animate-pulse"
                            : "text-orange-400 fill-orange-400/30 animate-pulse"
                        }`} />
                        <span className={`font-black ${
                          comboCount >= 5 ? "text-cyan-300" : comboCount >= 3 ? "text-rose-300" : "text-orange-300"
                        }`}>
                          KOMBO
                        </span>
                      </span>
                      <span className={`text-xs sm:text-sm font-black font-mono mt-0.5 leading-none ${
                        comboCount >= 5 ? "text-cyan-300 animate-pulse" : comboCount >= 3 ? "text-rose-300" : "text-orange-300"
                      }`}>
                        x{comboCount}
                      </span>
                    </motion.div>
                  )}

                  {gameMode === "TIME_ATTACK" && (
                    <div className="glass-panel px-2 py-0.5 sm:px-3 sm:py-1.5 rounded-xl flex flex-col shadow-sm border border-rose-500/30">
                      <span className="text-[8px] sm:text-[9px] font-semibold text-rose-400 uppercase tracking-wider flex items-center space-x-1">
                        <Clock className="w-2.5 h-2.5 animate-pulse" />
                        <span>SÜRE</span>
                      </span>
                      <span className={`text-sm sm:text-base font-bold font-mono leading-tight ${timeLeft < 30 ? "text-rose-400 animate-pulse font-extrabold" : "text-white"}`}>
                        {Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, "0")}
                      </span>
                    </div>
                  )}

                  {gameMode === "FROZEN" && (
                    <div className="glass-panel px-2 py-0.5 sm:px-3 sm:py-1.5 rounded-xl flex flex-col shadow-sm border border-cyan-500/40 bg-cyan-950/30">
                      <span className="text-[8px] sm:text-[9px] font-semibold text-cyan-300 uppercase tracking-wider flex items-center space-x-1">
                        <Snowflake className="w-2.5 h-2.5 text-cyan-400 animate-pulse" />
                        <span>BUZ HEDEFİ</span>
                      </span>
                      <span className="text-[11px] sm:text-xs font-bold font-mono leading-tight text-white flex items-center gap-1 mt-0.5">
                        {frozenSpawnTimerActive ? (
                          <span className="text-cyan-400 animate-pulse font-extrabold">
                            YENİ: {frozenCooldown}s
                          </span>
                        ) : frozenSpawns >= 4 && Object.keys(frozenCells).length === 0 ? (
                          <span className="text-emerald-300 font-bold">TAMAMLANDI ✓</span>
                        ) : (
                          <span className="text-cyan-200">{frozenSpawns}/4</span>
                        )}
                      </span>
                    </div>
                  )}
                </div>

                {/* Control Panel */}
                <div className="flex space-x-1 sm:space-x-1.5 shrink-0">
                  <button
                    id="game-pause-btn"
                    onPointerDown={handleFastClick(togglePause)}
                    className="w-7 h-7 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl glass-button flex items-center justify-center hover:text-white"
                  >
                    {isPaused ? <Play className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-400 fill-amber-400" /> : <Pause className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-indigo-400" />}
                  </button>
                  <button
                    id="game-mute-btn"
                    onPointerDown={handleFastClick(toggleMute)}
                    className="w-7 h-7 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl glass-button flex items-center justify-center hover:text-white"
                  >
                    {isMuted ? <VolumeX className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-400" />}
                  </button>
                  <button
                    id="game-settings-btn"
                    onPointerDown={handleFastClick(() => {
                      audio.playClick();
                      setShowSettings(true);
                    })}
                    className="w-7 h-7 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl glass-button flex items-center justify-center hover:text-white"
                  >
                    <Settings className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  </button>
                </div>
              </div>

              {/* Boss Mode HUD */}
              {gameMode === "BOSS" && (
                <div className={`w-full mt-0.5 sm:mt-1 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl bg-gradient-to-r from-red-950/40 to-slate-900/60 border border-red-500/20 flex flex-col justify-between gap-0.5 animate-fade-in shadow-lg transition-all duration-300 ${bossState === "HURT" ? "border-red-500 bg-red-950/80 scale-[1.02]" : ""}`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-1.5">
                      <Crown className={`w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-400 ${bossState === "HURT" ? "animate-bounce text-red-500" : ""}`} />
                      <span className="text-[11px] sm:text-xs font-extrabold text-white tracking-wide uppercase">
                        KÜP KRALI (BOSS)
                      </span>
                    </div>
                    {/* Boss Face Animation and status */}
                    <div className="flex items-center space-x-1 bg-black/40 px-1.5 py-0.5 rounded-lg border border-slate-800">
                      <span className="text-[10px] sm:text-xs font-mono font-bold tracking-widest text-slate-300">
                        {bossState === "IDLE" && "👑 [ ◉ ‿ ◉ ]"}
                        {bossState === "HURT" && "💥 [ ⊙ _ ⊙ ]"}
                        {bossState === "DEFEATED" && "💀 [ ╳ _ ╳ ]"}
                      </span>
                    </div>
                  </div>

                  {/* HP Progress bar */}
                  <div className="w-full">
                    <div className="flex justify-between items-center mb-0.5 text-[9px] sm:text-[10px] font-mono font-bold">
                      <span className="text-red-400">BOSS CANI</span>
                      <span className="text-slate-300">{bossHealth} / 15 PATLAMA KALAN</span>
                    </div>
                    <div className="w-full h-2 sm:h-2.5 bg-slate-950/80 rounded-full overflow-hidden p-0.5 border border-slate-800/80">
                      <motion.div
                        className="h-full rounded-full bg-gradient-to-r from-red-600 via-orange-500 to-amber-500 shadow-[0_0_12px_rgba(239,68,68,0.7)]"
                        initial={{ width: "100%" }}
                        animate={{ width: `${(bossHealth / bossMaxHealth) * 100}%` }}
                        transition={{ type: "spring", stiffness: 80, damping: 15 }}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Combo and Float Text Overlay Alerts (Harika, Mükemmel, Kombo, Çılgın, Güzel) */}
              <div id="alerts-stage" className="h-6 sm:h-8 flex items-center justify-center relative my-0.5">
                <AnimatePresence>
                  {floatingText && (
                    <motion.div
                      key={floatingText.id}
                      initial={{ scale: 0.4, opacity: 0, y: 10 }}
                      animate={{ scale: 1.02, opacity: 1, y: 0 }}
                      exit={{ scale: 0.85, opacity: 0, y: -15 }}
                      transition={{ type: "spring", stiffness: 350, damping: 20 }}
                      className="absolute text-center select-none z-30 flex flex-col items-center justify-center pointer-events-none"
                    >
                      <div
                        style={{
                          borderColor: floatingText.color,
                          boxShadow: floatingText.text.includes("LEGENDARY")
                            ? `0 0 35px #f59e0baa, 0 0 70px #fbbf2460, inset 0 0 15px #f59e0b60`
                            : `0 0 20px ${floatingText.glowColor || floatingText.color}90, inset 0 0 10px ${floatingText.color}40`,
                        }}
                        className={`px-4 py-1 rounded-xl bg-slate-950/95 border-2 backdrop-blur-md flex items-center gap-1.5 ${
                          floatingText.text.includes("LEGENDARY") ? "scale-110 shadow-amber-500/50 ring-2 ring-amber-400/40" : ""
                        }`}
                      >
                        {floatingText.text.includes("LEGENDARY") ? (
                          <span className="text-base animate-bounce">👑</span>
                        ) : (
                          <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4" style={{ color: floatingText.color }} />
                        )}
                        <h2
                          style={{ color: floatingText.color }}
                          className={`font-black tracking-wider uppercase font-display drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)] ${
                            floatingText.text.includes("LEGENDARY") ? "text-2xl sm:text-3xl text-amber-300" : "text-xl sm:text-2xl"
                          }`}
                        >
                          {floatingText.text}
                        </h2>
                        {floatingText.text.includes("LEGENDARY") ? (
                          <span className="text-base animate-bounce">👑</span>
                        ) : (
                          <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4" style={{ color: floatingText.color }} />
                        )}
                      </div>
                      {floatingText.subText && (
                        <p
                          className="text-[10px] sm:text-[11px] font-bold text-slate-200 mt-0.5 bg-slate-900/90 px-2.5 py-0.5 rounded-full border border-slate-700/60 shadow-md drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)]"
                        >
                          {floatingText.subText}
                        </p>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Main 8x8 Board Stage */}
              <div className="flex justify-center my-auto w-full px-1">
                <div
                  id="game-board-container"
                  style={{
                    boxShadow: boardGlowFlash 
                      ? `0 0 35px ${boardGlowFlash}aa, 0 12px 36px rgba(0,0,0,0.7)` 
                      : undefined
                  }}
                  className={`relative p-2 sm:p-3 w-full max-w-[410px] rounded-2xl sm:rounded-3xl ${themeStyles[theme].boardContainer} shadow-[0_12px_36px_rgba(0,0,0,0.6)] transition-all duration-200`}
                >
                  {/* Floating Score Popups (Patlamalarda +1000 - 1200 Puan Animasyonları) */}
                  <AnimatePresence>
                    {scorePopups.map((popup) => (
                      <motion.div
                        key={popup.id}
                        initial={{ opacity: 0, scale: 0.5, y: 0 }}
                        animate={{ opacity: 1, scale: 1.15, y: -30 }}
                        exit={{ opacity: 0, scale: 0.8, y: -50 }}
                        transition={{ duration: 1.0, ease: "easeOut" }}
                        style={{
                          left: `${popup.x}%`,
                          top: `${popup.y}%`,
                        }}
                        className="absolute -translate-x-1/2 -translate-y-1/2 z-40 pointer-events-none flex flex-col items-center select-none"
                      >
                        <div
                          style={{
                            boxShadow: `0 0 20px ${popup.color}aa, 0 4px 12px rgba(0,0,0,0.9)`,
                            borderColor: popup.color,
                          }}
                          className="bg-slate-950/95 border-2 px-3 py-1 rounded-full flex items-center gap-1.5 backdrop-blur-md shadow-2xl"
                        >
                          <Sparkles className="w-3.5 h-3.5" style={{ color: popup.color }} />
                          <span
                            style={{ color: popup.color }}
                            className="text-base sm:text-lg font-black tracking-tight font-mono drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]"
                          >
                            +{popup.score.toLocaleString("tr-TR")}
                          </span>
                        </div>
                        {popup.text && (
                          <span
                            style={{ color: popup.color }}
                            className="text-[9px] sm:text-[10px] font-black tracking-widest uppercase mt-0.5 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)] bg-slate-900/80 px-2 py-0.2 rounded-full"
                          >
                            {popup.text}
                          </span>
                        )}
                      </motion.div>
                    ))}
                  </AnimatePresence>

                  <div
                    id="game-board"
                    className="grid grid-cols-8 grid-rows-8 gap-[2px] w-full aspect-square relative"
                  >
                    {/* Diffuse Backlit Mirror Ambient Radiance with White Core and Pure Spectrum */}
                    <div className="absolute inset-0 pointer-events-none z-15 grid grid-cols-8 grid-rows-8 gap-[2px] overflow-visible">
                      {/* Unified Rows Backlit Radiance */}
                      {activeClearingRows.map(r => (
                        <div
                          key={`clearing-row-unified-${r}`}
                          style={{
                            gridRowStart: r + 1,
                            gridRowEnd: r + 2,
                            gridColumnStart: 1,
                            gridColumnEnd: 9,
                          }}
                          className="relative w-full h-full pointer-events-none overflow-visible"
                        >
                          {/* 1. Deep Widespread Ambient Background Radiance */}
                          <div className="backlit-mirror-ambient-glow" />
                          {/* 2. Pure Spectral Vivid Rainbow Halo */}
                          <div className="backlit-mirror-inner-halo backlit-row" />
                          {/* 3. Innermost Diffuse Brilliant White Core Light */}
                          <div className="backlit-mirror-white-core" />
                        </div>
                      ))}

                      {/* Unified Columns Backlit Radiance */}
                      {activeClearingCols.map(c => (
                        <div
                          key={`clearing-col-unified-${c}`}
                          style={{
                            gridColumnStart: c + 1,
                            gridColumnEnd: c + 2,
                            gridRowStart: 1,
                            gridRowEnd: 9,
                          }}
                          className="relative w-full h-full pointer-events-none overflow-visible"
                        >
                          {/* 1. Deep Widespread Ambient Background Radiance */}
                          <div className="backlit-mirror-ambient-glow" />
                          {/* 2. Pure Spectral Vivid Rainbow Halo */}
                          <div className="backlit-mirror-inner-halo backlit-col" />
                          {/* 3. Innermost Diffuse Brilliant White Core Light */}
                          <div className="backlit-mirror-white-core" />
                        </div>
                      ))}
                    </div>

                    {board.map((rowArr, rIdx) =>
                      rowArr.map((cellColor, cIdx) => {
                        const { active, fit } = isCellHoveredPreview(rIdx, cIdx);
                        const isFilled = cellColor !== null;
                        const shape = draggingIndex !== -1 ? trayBlocks[draggingIndex] : null;
                        const coordKey = `${rIdx},${cIdx}`;
                        const isClearingCell = hoverClearingData.cells.has(coordKey) || activeClearingRows.includes(rIdx) || activeClearingCols.includes(cIdx);
                        const clearingColor = shape?.color || (explodingLines?.color ?? cellColor);
                        const displayCellColor = isClearingCell && clearingColor ? clearingColor : cellColor;

                        return (
                          <div
                            key={`cell-${rIdx}-${cIdx}`}
                            id={`cell-${rIdx}-${cIdx}`}
                            className={`aspect-square w-full h-full rounded-none relative ${
                              isClearingCell || isFilled ? "overflow-visible z-30" : "overflow-hidden z-20"
                            } ${
                              isFilled
                                ? ""
                                : themeStyles[theme].emptyCell
                            }`}
                          >
                            {/* Render already placed cell blocks: strictly tam kare, no dragging halo/glow */}
                            {isFilled && (
                              <div
                                className={`absolute inset-0 aspect-square ${
                                  fallingIceCells[coordKey]
                                    ? "animate-ice-drop z-35"
                                    : ""
                                }`}
                              >
                                <BlockTile
                                  color={displayCellColor || cellColor}
                                  glow={false}
                                  isFrozen={gameMode === "FROZEN" && frozenCells[coordKey] !== undefined}
                                  frozenRemaining={frozenCells[coordKey] || 0}
                                />
                              </div>
                            )}

                            {/* Render Realistic Hover Preview with shape's normal block styling */}
                            {active && shape && fit && (
                              <div className="absolute inset-0 z-20 pointer-events-none aspect-square">
                                <div className="w-full h-full aspect-square">
                                  <BlockTile
                                    color={shape.color}
                                    isGhost={false}
                                    glow={false}
                                    className="opacity-100"
                                  />
                                </div>
                              </div>
                            )}

                            {/* Individual Uniform Clearing Cell Glow (for both edge and non-edge inner cells) */}
                            {isClearingCell && (
                              <div className="cell-clearing-radiant-glow" />
                            )}
                          </div>
                        );
                      })
                    )}

                    {/* Block-Colored Beam Explosion & Flowing Small Squares Effect */}
                    <LineExplosionOverlay data={explodingLines} />
                  </div>
                </div>
              </div>

              {/* Block Selection Tray area */}
              <div id="game-tray-panel" className="mt-1.5 sm:mt-4">
                <p className="text-[9px] sm:text-[10px] font-mono uppercase tracking-widest text-slate-500 text-center mb-1.5 sm:mb-3">
                  YERLEŞTİRİLECEK BLOKLAR
                </p>
                <div className="grid grid-cols-3 gap-2 sm:gap-2.5 h-24 sm:h-32 items-center justify-items-center bg-slate-950/40 border border-slate-900/50 rounded-xl sm:rounded-2xl p-1.5 sm:p-2">
                  {trayBlocks.map((block, idx) => (
                    <div
                      key={`tray-slot-${idx}`}
                      className="w-full h-full flex items-center justify-center relative rounded-xl bg-slate-900/10 border border-transparent"
                    >
                      {/* Visual tutorial pointer hand helper for Tablet and PC on first visit */}
                      {idx === 1 && block && (deviceType === "PC" || deviceType === "TABLET") && score === 0 && (
                        <div className="absolute -top-16 left-1/2 -translate-x-1/2 flex flex-col items-center pointer-events-none z-30 animate-bounce">
                          <div className="bg-gradient-to-r from-indigo-600 to-indigo-700 text-white text-[10px] font-black px-2.5 py-1.5 rounded-xl shadow-[0_4px_12px_rgba(99,102,241,0.5)] border border-indigo-400/50 whitespace-nowrap mb-1">
                            {deviceType === "PC" ? "Sol Tıkla Sürükle ve Yerleştir!" : "Sürükle ve Yerleştir!"}
                          </div>
                          <Hand className="w-6 h-6 text-indigo-400 rotate-12 drop-shadow-[0_4px_8px_rgba(99,102,241,0.5)] fill-indigo-500/20" />
                        </div>
                      )}
                      {block ? (
                        <div
                          id={`tray-block-${block.id}`}
                          onPointerDown={(e) => handleBlockPointerDown(e, block, idx)}
                          onPointerMove={(e) => handleBlockPointerMove(e, block)}
                          onPointerUp={(e) => handleBlockPointerUp(e, block)}
                          onPointerCancel={(e) => handleBlockPointerUp(e, block)}
                          className={`touch-none cursor-grab active:cursor-grabbing transition-opacity duration-150 tray-block-scale ${
                            draggingId === block.id ? "opacity-0" : "opacity-100"
                          }`}
                          style={{
                            transformOrigin: "center center",
                            position: "absolute",
                          }}
                        >
                          {/* Inner piece matrix layout */}
                          <div
                            className="grid gap-[2px] shrink-0"
                            style={{
                              gridTemplateColumns: `repeat(${block.matrix[0].length}, 38px)`,
                              gridTemplateRows: `repeat(${block.matrix.length}, 38px)`,
                              width: `${block.matrix[0].length * 38 + (block.matrix[0].length - 1) * 2}px`,
                              height: `${block.matrix.length * 38 + (block.matrix.length - 1) * 2}px`,
                            }}
                          >
                            {block.matrix.map((row, rIdx) =>
                              row.map((cell, cIdx) => (
                                <div
                                  key={`tray-cell-${rIdx}-${cIdx}`}
                                  style={{ width: "38px", height: "38px" }}
                                  className="rounded-none relative flex items-center justify-center aspect-square"
                                >
                                  {cell === 1 && (
                                    <div className="w-full h-full aspect-square">
                                      <BlockTile color={block.color} glow={false} />
                                    </div>
                                  )}
                                </div>
                              ))
                            )}
                          </div>
                        </div>
                      ) : (
                        <div className="text-slate-700/30 flex items-center justify-center">
                          <X className="w-6 h-6 stroke-[1.5]" />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ==================================
            3. DRAGGING FLOAT OVERLAY SCREEN
           ================================== */}
        {draggingId && trayBlocks[draggingIndex] && (
          <div
            id="drag-floating-overlay"
            className="absolute top-0 left-0 pointer-events-none z-50"
            style={{
              transform: `translate3d(${dragPositionRef.current.x - getFrameOffset().x - dragOffsetRef.current.x}px, ${dragPositionRef.current.y - getFrameOffset().y - dragOffsetRef.current.y}px, 0)`,
              transformOrigin: "center center",
              opacity: 1,
              willChange: "transform",
            }}
          >
            {(() => {
              let cellSize = 40;
              let boardRect = boardRectRef.current;
              if (!boardRect) {
                const boardEl = document.getElementById("game-board");
                if (boardEl) {
                  boardRect = boardEl.getBoundingClientRect();
                  boardRectRef.current = boardRect;
                }
              }
              if (boardRect) {
                cellSize = boardRect.width / 8;
              }
              const cols = trayBlocks[draggingIndex]!.matrix[0].length;
              const rows = trayBlocks[draggingIndex]!.matrix.length;
              return (
                <div
                  className="grid gap-[2px] shadow-2xl shrink-0 animate-block-pop"
                  style={{
                    gridTemplateColumns: `repeat(${cols}, ${cellSize}px)`,
                    gridTemplateRows: `repeat(${rows}, ${cellSize}px)`,
                    width: `${cols * cellSize + (cols - 1) * 2}px`,
                    height: `${rows * cellSize + (rows - 1) * 2}px`,
                  }}
                >
                  {trayBlocks[draggingIndex]!.matrix.map((row, r) =>
                    row.map((cell, c) => (
                      <div
                        key={`drag-cell-${r}-${c}`}
                        style={{
                          width: cellSize,
                          height: cellSize,
                        }}
                        className="relative rounded-none aspect-square"
                      >
                        {cell === 1 && (
                          <div className="w-full h-full aspect-square">
                            <BlockTile
                              color={trayBlocks[draggingIndex]!.color}
                              glow={false}
                            />
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              );
            })()}
          </div>
        )}

        {/* ==================================
            4. GAME OVER SCREEN (OVERLAY MODAL)
           ================================== */}
        <AnimatePresence>
          {/* ==================================
              4. GAME OVER / VICTORY / SÜRE DOLDU / YENİ REKOR SCREEN
             ================================== */}
          {(gameState === "GAMEOVER" || gameState === "VICTORY") && (
            <motion.div
              id="gameover-overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-950/95 backdrop-blur-md z-40 flex flex-col justify-center items-center p-6 text-center"
            >
              <motion.div
                initial={{ scale: 0.9, y: 15 }}
                animate={{ scale: 1, y: 0 }}
                transition={{ type: "spring", damping: 25 }}
                className="w-full max-w-sm glass-panel rounded-3xl p-5 sm:p-7 shadow-2xl flex flex-col items-center max-h-[92vh] overflow-y-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
              >
                {/* 
                  1. KAZANDIN (VICTORY): Şampiyonluk Tacı / Buz Zaferi
                  2. YENİ REKOR: Kırılmamış Muhteşem Kral Tacı (Zaman modu dahil tüm modlarda yeni rekor kırılınca)
                  3. ZAMAN MODU SÜRE BİTİMİ (Rekor Kırılmayınca): Zaman İşaretli "SÜRE DOLDU!" Ekranı
                  4. NORMAL OYUN BİTTİ (Rekor Kırılmayınca): Kırık olduğu son derece belirgin Kırık Kral Tacı
                */}
                {gameState === "VICTORY" ? (
                  /* 🏆 Buz Modu Zafer / Kazanıldı İkonu */
                  <div className="w-18 h-18 rounded-2xl bg-cyan-500/20 border border-cyan-400/60 flex items-center justify-center mb-3 shadow-[0_0_35px_rgba(34,211,238,0.5)] relative">
                    <Trophy className="w-11 h-11 text-cyan-300 drop-shadow-[0_2px_14px_rgba(34,211,238,0.8)]" />
                  </div>
                ) : score > sessionStartHighScore || (sessionStartHighScore === 0 && score > 0) ? (
                  /* 👑 Kırılmamış Muhteşem Kral Tacı (Yeni Rekor Ekranı) */
                  <div className="w-18 h-18 rounded-2xl bg-amber-500/20 border border-amber-400/60 flex items-center justify-center mb-3 shadow-[0_0_35px_rgba(245,158,11,0.5)] relative">
                    <svg viewBox="0 0 48 48" className="w-12 h-12 text-amber-400 drop-shadow-[0_2px_14px_rgba(245,158,11,0.7)]" fill="none">
                      {/* Base Band with Royal Jewels */}
                      <path d="M7 35h34v4H7z" fill="url(#crownGoldGrad)" stroke="#fbbf24" strokeWidth="1.5" strokeLinejoin="round" />
                      <circle cx="12" cy="37" r="1.5" fill="#fef08a" />
                      <circle cx="18" cy="37" r="1.5" fill="#f59e0b" />
                      <circle cx="24" cy="37" r="2" fill="#ffffff" stroke="#f59e0b" strokeWidth="0.8" />
                      <circle cx="30" cy="37" r="1.5" fill="#f59e0b" />
                      <circle cx="36" cy="37" r="1.5" fill="#fef08a" />

                      {/* Symmetrical Unbroken 5-Point Majestic Royal Crown */}
                      <path
                        d="M7 35 L10 18 L17 25 L24 11 L31 25 L38 18 L41 35 Z"
                        fill="url(#crownGoldGrad)"
                        stroke="#fbbf24"
                        strokeWidth="1.6"
                        strokeLinejoin="round"
                      />

                      {/* Majestic Crown Jewels on All 5 Peaks */}
                      <circle cx="10" cy="17" r="2.2" fill="#fef08a" stroke="#f59e0b" strokeWidth="1" />
                      <circle cx="17" cy="24" r="1.8" fill="#fbbf24" stroke="#d97706" strokeWidth="0.8" />
                      <circle cx="24" cy="10" r="3" fill="#ffffff" stroke="#fbbf24" strokeWidth="1.2" />
                      <circle cx="31" cy="24" r="1.8" fill="#fbbf24" stroke="#d97706" strokeWidth="0.8" />
                      <circle cx="38" cy="17" r="2.2" fill="#fef08a" stroke="#f59e0b" strokeWidth="1" />

                      {/* Center Gem Brilliance */}
                      <path d="M24 17 L26.5 22 L24 27 L21.5 22 Z" fill="#ffffff" fillOpacity="0.8" stroke="#fbbf24" strokeWidth="0.8" />

                      <defs>
                        <linearGradient id="crownGoldGrad" x1="24" y1="10" x2="24" y2="39" gradientUnits="userSpaceOnUse">
                          <stop stopColor="#fef08a" />
                          <stop offset="0.45" stopColor="#f59e0b" />
                          <stop offset="1" stopColor="#b45309" />
                        </linearGradient>
                      </defs>
                    </svg>
                  </div>
                ) : (gameMode === "TIME_ATTACK" && timeLeft <= 0) ? (
                  /* ⏳ Zaman Modu: Süre Doldu Ekranı (Zaman Simgesi İle) */
                  <div className="w-18 h-18 rounded-2xl bg-cyan-500/20 border border-cyan-400/60 flex items-center justify-center mb-3 shadow-[0_0_30px_rgba(6,182,212,0.45)] relative">
                    <div className="absolute inset-0 rounded-2xl border-2 border-cyan-400/30 animate-ping opacity-30 pointer-events-none" />
                    <Hourglass className="w-11 h-11 text-cyan-300 drop-shadow-[0_2px_12px_rgba(6,182,212,0.7)] animate-pulse" />
                  </div>
                ) : (
                  /* 💔 Kırık Olduğu Çok Net Belli Olan Kırık Kral Tacı (Normal Oyun Bitti) */
                  <div className="w-18 h-18 rounded-2xl bg-amber-500/10 border border-amber-500/35 flex items-center justify-center mb-3 shadow-[0_0_26px_rgba(245,158,11,0.25)] relative">
                    <svg viewBox="0 0 54 50" className="w-13 h-13 text-amber-400 drop-shadow-[0_2px_12px_rgba(245,158,11,0.5)]" fill="none">
                      <defs>
                        <linearGradient id="brokenGoldLeft" x1="10" y1="12" x2="22" y2="40" gradientUnits="userSpaceOnUse">
                          <stop stopColor="#fef08a" />
                          <stop offset="0.5" stopColor="#f59e0b" />
                          <stop offset="1" stopColor="#b45309" />
                        </linearGradient>
                        <linearGradient id="brokenGoldRight" x1="44" y1="12" x2="30" y2="40" gradientUnits="userSpaceOnUse">
                          <stop stopColor="#fef08a" />
                          <stop offset="0.5" stopColor="#f59e0b" />
                          <stop offset="1" stopColor="#b45309" />
                        </linearGradient>
                      </defs>

                      {/* 1. Sol Kırık Parça: Ayrılmış, sola doğru eğrilmiş (-7 derece) */}
                      <g transform="translate(-2, 1) rotate(-7, 14, 38)">
                        {/* Sol Taban Bandı */}
                        <path d="M6 37h15v4H6z" fill="#d97706" fillOpacity="0.5" stroke="#f59e0b" strokeWidth="1.5" strokeLinejoin="round" />
                        <circle cx="11" cy="39" r="1.4" fill="#fbbf24" />
                        <circle cx="17" cy="39" r="1.4" fill="#f59e0b" />

                        {/* Sol Gövde ve Sivri Uçlar (Merkezi Kırık Kenarlı) */}
                        <path
                          d="M6 37 L9 18 L16 25 L21 13 L23 22 L20 28 L23 37 Z"
                          fill="url(#brokenGoldLeft)"
                          stroke="#fbbf24"
                          strokeWidth="1.6"
                          strokeLinejoin="round"
                        />
                        {/* Sol Uç Mücevheri */}
                        <circle cx="9" cy="17" r="2.2" fill="#fbbf24" stroke="#f59e0b" strokeWidth="1" />
                        <circle cx="16" cy="24" r="1.6" fill="#fbbf24" stroke="#d97706" strokeWidth="0.8" />
                        {/* Kırık Çatlak Çizgileri */}
                        <path d="M12 28 L16 32 L14 36" stroke="#78350f" strokeWidth="1.2" strokeLinecap="round" />
                      </g>

                      {/* 2. Sağ Kırık Parça: Ayrılmış, sağa doğru eğrilmiş (+8 derece) ve aşağı düşmüş */}
                      <g transform="translate(3, 4) rotate(8, 38, 38)">
                        {/* Sağ Taban Bandı */}
                        <path d="M29 37h15v4H29z" fill="#d97706" fillOpacity="0.5" stroke="#f59e0b" strokeWidth="1.5" strokeLinejoin="round" />
                        <circle cx="35" cy="39" r="1.4" fill="#f59e0b" />
                        <circle cx="41" cy="39" r="1.4" fill="#fbbf24" />

                        {/* Sağ Gövde ve Sivri Uçlar (Merkezi Kırık Kenarlı) */}
                        <path
                          d="M44 37 L41 18 L34 25 L29 13 L27 22 L30 28 L27 37 Z"
                          fill="url(#brokenGoldRight)"
                          stroke="#fbbf24"
                          strokeWidth="1.6"
                          strokeLinejoin="round"
                        />
                        {/* Sağ Uç Mücevheri */}
                        <circle cx="41" cy="17" r="2.2" fill="#fbbf24" stroke="#f59e0b" strokeWidth="1" />
                        <circle cx="34" cy="24" r="1.6" fill="#fbbf24" stroke="#d97706" strokeWidth="0.8" />
                        {/* Kırık Çatlak Çizgileri */}
                        <path d="M38 28 L34 32 L36 36" stroke="#78350f" strokeWidth="1.2" strokeLinecap="round" />
                      </g>

                      {/* 3. İki Kırık Parça Arasında Havada Uçuşan Kırılmış Altın Kıymıkları ve Ayrık Çatlak */}
                      <polygon points="25,10 28,14 23,15" fill="#fde047" stroke="#f59e0b" strokeWidth="1" />
                      <polygon points="26,20 29,23 25,25" fill="#fbbf24" stroke="#d97706" strokeWidth="0.8" />
                      <circle cx="21" cy="8" r="1.3" fill="#fef08a" stroke="#d97706" strokeWidth="0.6" />
                      <circle cx="31" cy="9" r="1.2" fill="#fef08a" stroke="#d97706" strokeWidth="0.6" />
                      <polygon points="24,31 27,33 25,36" fill="#f59e0b" stroke="#92400e" strokeWidth="0.8" />
                    </svg>
                  </div>
                )}

                {/* Başlık ve Açıklama */}
                {gameState === "VICTORY" ? (
                  <>
                    <h2 className="text-2xl sm:text-3xl font-extrabold font-display bg-gradient-to-b from-cyan-200 via-sky-300 to-blue-500 bg-clip-text text-transparent drop-shadow-[0_2px_12px_rgba(34,211,238,0.6)]">
                      KAZANDIN!
                    </h2>
                    <p className="text-xs sm:text-sm text-cyan-200/90 mt-1.5 px-3 font-medium">
                      Harika! 3 dalgadaki tüm buz bloklarını başarıyla erittin ve oyunu kazandın!
                    </p>
                  </>
                ) : score > sessionStartHighScore || (sessionStartHighScore === 0 && score > 0) ? (
                  <>
                    <h2 className="text-2xl sm:text-3xl font-extrabold font-display bg-gradient-to-b from-yellow-200 via-amber-300 to-amber-500 bg-clip-text text-transparent drop-shadow-[0_2px_8px_rgba(245,158,11,0.5)]">
                      YENİ REKOR!
                    </h2>
                    <p className="text-xs sm:text-sm text-amber-200/90 mt-1.5 px-3">
                      Tebrikler! Muazzam bir performansla yeni zirveye ulaştın!
                    </p>
                  </>
                ) : (gameMode === "TIME_ATTACK" && timeLeft <= 0) ? (
                  <>
                    <h2 className="text-2xl sm:text-3xl font-extrabold font-display bg-gradient-to-b from-white via-cyan-200 to-sky-400 bg-clip-text text-transparent drop-shadow-[0_2px_8px_rgba(6,182,212,0.4)]">
                      SÜRE DOLDU!
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-300 mt-1.5 px-3">
                      5 dakikalık süre sona erdi! Topladığın puanla harika bir yarış çıkardın.
                    </p>
                  </>
                ) : (
                  <>
                    <h2 className="text-2xl sm:text-3xl font-extrabold font-display bg-gradient-to-b from-white to-slate-300 bg-clip-text text-transparent">
                      OYUN BİTTİ
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-400 mt-1.5 px-3">
                      Tahtada sığacak hamle kalmadı. Ama deneme harikaydı!
                    </p>
                  </>
                )}

                {/* Score Stats */}
                <div className="grid grid-cols-2 gap-3 w-full my-3.5">
                  <div className="bg-slate-900/60 rounded-2xl p-3 border border-slate-800/40">
                    <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">SKORUN</p>
                    <p className="text-2xl sm:text-3xl font-black font-mono text-white mt-0.5">{score}</p>
                  </div>
                  <div className="bg-slate-900/60 rounded-2xl p-3 border border-slate-800/40 flex flex-col justify-center">
                    <p className="text-[10px] font-semibold text-amber-500 uppercase tracking-wider flex items-center justify-center space-x-1">
                      <Trophy className="w-3 h-3" />
                      <span>EN YÜKSEK</span>
                    </p>
                    <p className="text-2xl sm:text-3xl font-black font-mono text-amber-300 mt-0.5">{highScore}</p>
                  </div>
                </div>

                {(score > sessionStartHighScore || (sessionStartHighScore === 0 && score > 0)) && (
                  <div className="flex flex-col items-center mb-3.5">
                    <motion.div
                      animate={{ rotate: [0, -5, 5, -5, 0], scale: [1, 1.05, 0.98, 1.05, 1] }}
                      transition={{ repeat: Infinity, duration: 2.5 }}
                      className="mb-1 drop-shadow-[0_0_15px_rgba(251,191,36,0.9)]"
                    >
                      <Crown className="w-9 h-9 text-amber-400 fill-amber-300" />
                    </motion.div>
                    
                    <span className="text-lg font-black text-yellow-300 tracking-widest uppercase drop-shadow-[0_0_12px_rgba(253,224,71,0.8)] animate-pulse">
                      ŞAMPİYON TAHTASI!
                    </span>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex flex-col space-y-2.5 w-full">
                  <button
                    id="restart-game-btn"
                    onPointerDown={handleFastClick(handleStartGame)}
                    className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-600 text-white font-bold text-sm shadow-lg flex items-center justify-center space-x-2 active:scale-95 transition-all duration-150"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>TEKRAR OYNA</span>
                  </button>

                  <button
                    id="main-menu-btn"
                    onPointerDown={handleFastClick(handleGoToMenu)}
                    className="w-full py-3 rounded-2xl glass-button text-slate-300 font-semibold text-xs sm:text-sm flex items-center justify-center space-x-2"
                  >
                    <Home className="w-4 h-4" />
                    <span>ANA MENÜ</span>
                  </button>
                </div>

                {/* Akıllı Kişiselleştirilmiş Usta Oyun Önerisi */}
                <div className="w-full mt-3.5 pt-3 border-t border-slate-800/80 flex flex-col text-left">
                  <div className="flex items-center space-x-1.5 mb-2">
                    <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                    <span className="text-[11px] font-bold text-amber-400 uppercase tracking-wider">USTA OYUN ÖNERİSİ</span>
                  </div>

                  {/* Oyuncunun bu oyunda yaptığı duruma göre belirlenen dinamik öneri kartı */}
                  <div className="p-3 bg-slate-900/80 border border-slate-800/80 rounded-2xl relative overflow-hidden shadow-inner">
                    <h4 className="text-xs font-bold text-white mb-1 flex items-center space-x-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400 inline-block" />
                      <span>{GAME_TIPS[currentTipIndex]?.title || GAME_TIPS[0].title}</span>
                    </h4>
                    <p className="text-[11px] text-slate-300 leading-relaxed">
                      {GAME_TIPS[currentTipIndex]?.desc || GAME_TIPS[0].desc}
                    </p>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ==================================
            4.5 VICTORY SCREEN (FROZEN & BOSS CUSTOM OVERLAYS)
           ================================== */}
        <AnimatePresence>
          {gameState === "VICTORY" && (
            <motion.div
              id="victory-overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-950/95 backdrop-blur-md z-40 flex flex-col justify-center items-center p-6 text-center"
            >
              {gameMode === "FROZEN" ? (
                /* ❄️ BUZ MODUNA ÖZEL ZAFER EKRANI */
                <motion.div
                  initial={{ scale: 0.9, y: 15 }}
                  animate={{ scale: 1, y: 0 }}
                  transition={{ type: "spring", damping: 25 }}
                  className="w-full max-w-sm glass-panel rounded-3xl p-6 sm:p-8 shadow-2xl flex flex-col items-center max-h-[90vh] overflow-y-auto border border-cyan-500/40 bg-gradient-to-b from-cyan-950/80 via-slate-900/90 to-slate-950/98"
                >
                  {/* Glowing Snowflake Icon */}
                  <div className="w-16 h-16 rounded-full bg-cyan-500/15 border border-cyan-400/50 flex items-center justify-center mb-4 relative shadow-[0_0_30px_rgba(6,182,212,0.45)]">
                    <Snowflake className="w-8 h-8 text-cyan-300 animate-pulse drop-shadow-[0_2px_10px_rgba(6,182,212,0.8)]" />
                    <Sparkles className="w-4 h-4 text-cyan-200 absolute -top-1 -right-1 animate-ping" />
                  </div>

                  <h2 className="text-2xl sm:text-3xl font-extrabold font-display bg-gradient-to-b from-white via-cyan-200 to-sky-400 bg-clip-text text-transparent uppercase tracking-wider drop-shadow-[0_2px_12px_rgba(6,182,212,0.5)]">
                    BUZLAR ERİDİ!
                  </h2>
                  <p className="text-xs sm:text-sm text-cyan-100/90 mt-2 px-3 leading-relaxed">
                    Tebrikler! <strong className="text-cyan-300 font-bold">4 dalgadaki</strong> tüm buz bloklarını başarıyla erittin ve tahtayı tamamen kurtardın!
                  </p>

                  {/* Score Stats */}
                  <div className="grid grid-cols-2 gap-3.5 w-full my-5">
                    <div className="bg-slate-900/70 rounded-2xl p-3.5 border border-cyan-500/30">
                      <p className="text-[10px] font-semibold text-cyan-300 uppercase tracking-wider">SKORUN</p>
                      <p className="text-2xl sm:text-3xl font-black font-mono text-white mt-1">{score}</p>
                    </div>
                    <div className="bg-slate-900/70 rounded-2xl p-3.5 border border-amber-500/30 flex flex-col justify-center">
                      <p className="text-[10px] font-semibold text-amber-400 uppercase tracking-wider flex items-center justify-center space-x-1">
                        <Trophy className="w-3 h-3" />
                        <span>EN YÜKSEK</span>
                      </p>
                      <p className="text-2xl sm:text-3xl font-black font-mono text-amber-300 mt-1">{highScore}</p>
                    </div>
                  </div>

                  {/* Ice Master Badge */}
                  <div className="flex flex-col items-center mb-5">
                    <span className="text-[11px] font-mono text-cyan-300 uppercase tracking-widest bg-cyan-500/15 border border-cyan-500/40 px-3.5 py-1.5 rounded-full flex items-center gap-1.5 shadow-[0_0_15px_rgba(6,182,212,0.2)]">
                      <Snowflake className="w-3.5 h-3.5 text-cyan-300" />
                      <span>4 DALGA TAMAMLANDI - BUZ USTASI!</span>
                    </span>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex flex-col space-y-2.5 w-full">
                    <button
                      id="frozen-victory-restart-btn"
                      onPointerDown={handleFastClick(handleStartGame)}
                      className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-bold text-sm shadow-lg flex items-center justify-center space-x-2 active:scale-95 transition-all duration-150"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>TEKRAR OYNA</span>
                    </button>

                    <button
                      id="frozen-victory-menu-btn"
                      onPointerDown={handleFastClick(handleGoToMenu)}
                      className="w-full py-3 rounded-2xl glass-button text-slate-300 font-semibold text-xs sm:text-sm flex items-center justify-center space-x-2 hover:text-white"
                    >
                      <Home className="w-4 h-4" />
                      <span>ANA MENÜYE DÖN</span>
                    </button>
                  </div>
                </motion.div>
              ) : (
                /* 👑 BOSS MODUNA ÖZEL ZAFER EKRANI */
                <motion.div
                  initial={{ scale: 0.9, y: 15 }}
                  animate={{ scale: 1, y: 0 }}
                  transition={{ type: "spring", damping: 25 }}
                  className="w-full max-w-sm glass-panel rounded-3xl p-6 sm:p-8 shadow-2xl flex flex-col items-center max-h-[90vh] overflow-y-auto border border-amber-500/30 bg-gradient-to-b from-amber-950/40 to-slate-950/95"
                >
                  <div className="w-16 h-16 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center mb-4 relative shadow-[0_0_30px_rgba(245,158,11,0.3)]">
                    <Crown className="w-8 h-8 text-amber-400 fill-amber-400/20 animate-bounce" />
                    <Sparkles className="w-4 h-4 text-yellow-300 absolute -top-1 -right-1 animate-pulse" />
                  </div>

                  <h2 className="text-3xl font-extrabold font-display bg-gradient-to-b from-amber-200 via-yellow-300 to-amber-500 bg-clip-text text-transparent uppercase tracking-wider">
                    ZAFER!
                  </h2>
                  <p className="text-sm text-slate-300 mt-2.5 px-4 leading-relaxed">
                    Küp Kralı'nı <strong className="text-amber-400">15 Muhteşem Patlama</strong> ile dize getirdin! Gerçek bir bulmaca efsanesisin!
                  </p>

                  {/* Score Stats */}
                  <div className="grid grid-cols-2 gap-4 w-full my-6">
                    <div className="bg-slate-900/60 rounded-2xl p-4 border border-slate-800/40">
                      <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">SKORUN</p>
                      <p className="text-3xl font-black font-mono text-white mt-1">{score}</p>
                    </div>
                    <div className="bg-slate-900/60 rounded-2xl p-4 border border-slate-800/40 flex flex-col justify-center">
                      <p className="text-xs font-semibold text-amber-500 uppercase tracking-wider flex items-center justify-center space-x-1">
                        <Trophy className="w-3 h-3" />
                        <span>EN YÜKSEK</span>
                      </p>
                      <p className="text-3xl font-black font-mono text-amber-300 mt-1">{highScore}</p>
                    </div>
                  </div>

                  {/* Glowing Crown and celebration */}
                  <div className="flex flex-col items-center mb-6">
                    <span className="text-xs font-mono text-amber-400 uppercase tracking-widest bg-amber-500/10 border border-amber-500/20 px-3 py-1 rounded-full">
                      KÜP KRALLIĞI KURTARILDI!
                    </span>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex flex-col space-y-3 w-full">
                    <button
                      id="victory-restart-btn"
                      onPointerDown={handleFastClick(handleStartGame)}
                      className="w-full py-4 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-white font-bold text-sm shadow-lg flex items-center justify-center space-x-2 active:scale-95 transition-all duration-150"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>TEKRAR MEYDAN OKU</span>
                    </button>

                    <button
                      id="victory-menu-btn"
                      onPointerDown={handleFastClick(handleGoToMenu)}
                      className="w-full py-3.5 rounded-2xl glass-button text-slate-300 font-semibold text-sm flex items-center justify-center space-x-2 hover:text-white"
                    >
                      <Home className="w-4 h-4" />
                      <span>ANA MENÜYE DÖN</span>
                    </button>
                  </div>
                </motion.div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* ==================================
            5. SETTINGS OVERLAY MODAL
           ================================== */}
        <AnimatePresence>
          {showSettings && (
            <motion.div
              id="settings-overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-950/90 backdrop-blur-md z-40 flex flex-col justify-center items-center p-6 text-center"
            >
              <motion.div
                initial={{ scale: 0.9 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0.9 }}
                className="w-full max-w-sm glass-panel rounded-3xl p-5 sm:p-6 shadow-2xl relative max-h-[90vh] overflow-y-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
              >
                {/* Close Button */}
                <button
                  id="close-settings-btn"
                  onPointerDown={handleFastClick(() => {
                    audio.playClick();
                    setShowSettings(false);
                  })}
                  className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>

                <h3 className="text-xl font-bold text-white uppercase tracking-wider mb-5">AYARLAR</h3>

                <div className="flex flex-col space-y-4">
                  {/* Music / Sounds controls */}
                  <div className="flex items-center justify-between p-3.5 bg-slate-900/60 border border-slate-800/40 rounded-2xl">
                    <div className="text-left">
                      <h4 className="text-sm font-semibold text-white">Ses Efektleri</h4>
                      <p className="text-xs text-slate-400 mt-0.5">Blok ve patlama seslerini kontrol et.</p>
                    </div>
                    <button
                      id="settings-mute-toggle"
                      onPointerDown={handleFastClick(toggleMute)}
                      className={`px-4 py-2 rounded-xl font-semibold text-xs transition-colors shrink-0 ${
                        isMuted
                          ? "bg-rose-500/10 border border-rose-500/20 text-rose-400"
                          : "bg-emerald-500/10 border border-emerald-500/20 text-emerald-400"
                      }`}
                    >
                      {isMuted ? "KAPALI" : "AÇIK"}
                    </button>
                  </div>

                  {/* Theme Selection Section */}
                  <div className="flex flex-col p-3.5 bg-slate-900/60 border border-slate-800/40 rounded-2xl">
                    <div className="mb-2.5 text-left">
                      <h4 className="text-sm font-semibold text-white">Tema Seçimi</h4>
                      <p className="text-xs text-slate-400 mt-0.5">Oyun tahtası ve arka plan stilini seç.</p>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      <button
                        onPointerDown={handleFastClick(() => {
                          audio.playClick();
                          changeTheme("BLUE");
                        })}
                        className={`py-2 px-2 rounded-xl font-bold text-xs border transition-all flex flex-col items-center justify-center gap-1.5 ${
                          theme === "BLUE"
                            ? "bg-indigo-600/20 border-indigo-500 text-indigo-300 shadow-[0_0_10px_rgba(99,102,241,0.3)]"
                            : "bg-slate-950/40 border-slate-800/60 text-slate-400 hover:text-slate-300"
                        }`}
                      >
                        <span className="w-4 h-4 rounded-full bg-[#090d16] border border-indigo-500/50 flex items-center justify-center">
                          {theme === "BLUE" && <span className="w-2 h-2 rounded-full bg-indigo-500" />}
                        </span>
                        Gece Mavisi
                      </button>
                      <button
                        onPointerDown={handleFastClick(() => {
                          audio.playClick();
                          changeTheme("GREEN");
                        })}
                        className={`py-2 px-2 rounded-xl font-bold text-xs border transition-all flex flex-col items-center justify-center gap-1.5 ${
                          theme === "GREEN"
                            ? "bg-emerald-600/20 border-emerald-500 text-emerald-300 shadow-[0_0_10px_rgba(16,185,129,0.3)]"
                            : "bg-slate-950/40 border-slate-800/60 text-slate-400 hover:text-slate-300"
                        }`}
                      >
                        <span className="w-4 h-4 rounded-full bg-[#04120b] border border-emerald-500/50 flex items-center justify-center">
                          {theme === "GREEN" && <span className="w-2 h-2 rounded-full bg-emerald-500" />}
                        </span>
                        Orman Yeşili
                      </button>
                      <button
                        onPointerDown={handleFastClick(() => {
                          audio.playClick();
                          changeTheme("ORANGE");
                        })}
                        className={`py-2 px-2 rounded-xl font-bold text-xs border transition-all flex flex-col items-center justify-center gap-1.5 ${
                          theme === "ORANGE"
                            ? "bg-amber-600/20 border-amber-500 text-amber-300 shadow-[0_0_10px_rgba(245,158,11,0.3)]"
                            : "bg-slate-950/40 border-slate-800/60 text-slate-400 hover:text-slate-300"
                        }`}
                      >
                        <span className="w-4 h-4 rounded-full bg-[#140b07] border border-amber-500/50 flex items-center justify-center">
                          {theme === "ORANGE" && <span className="w-2 h-2 rounded-full bg-amber-500" />}
                        </span>
                        Gün Batımı
                      </button>
                      <button
                        onPointerDown={handleFastClick(() => {
                          audio.playClick();
                          changeTheme("PURPLE");
                        })}
                        className={`py-2 px-2 rounded-xl font-bold text-xs border transition-all flex flex-col items-center justify-center gap-1.5 ${
                          theme === "PURPLE"
                            ? "bg-purple-600/20 border-purple-500 text-purple-300 shadow-[0_0_10px_rgba(168,85,247,0.3)]"
                            : "bg-slate-950/40 border-slate-800/60 text-slate-400 hover:text-slate-300"
                        }`}
                      >
                        <span className="w-4 h-4 rounded-full bg-[#0d0718] border border-purple-500/50 flex items-center justify-center">
                          {theme === "PURPLE" && <span className="w-2 h-2 rounded-full bg-purple-500" />}
                        </span>
                        Kozmik Ametist
                      </button>
                      <button
                        onPointerDown={handleFastClick(() => {
                          audio.playClick();
                          changeTheme("CYAN");
                        })}
                        className={`py-2 px-2 rounded-xl font-bold text-xs border transition-all flex flex-col items-center justify-center gap-1.5 ${
                          theme === "CYAN"
                            ? "bg-cyan-600/20 border-cyan-500 text-cyan-300 shadow-[0_0_10px_rgba(6,182,212,0.3)]"
                            : "bg-slate-950/40 border-slate-800/60 text-slate-400 hover:text-slate-300"
                        }`}
                      >
                        <span className="w-4 h-4 rounded-full bg-[#031118] border border-cyan-500/50 flex items-center justify-center">
                          {theme === "CYAN" && <span className="w-2 h-2 rounded-full bg-cyan-500" />}
                        </span>
                        Kuzey Işıkları
                      </button>
                      <button
                        onPointerDown={handleFastClick(() => {
                          audio.playClick();
                          changeTheme("CRIMSON");
                        })}
                        className={`py-2 px-2 rounded-xl font-bold text-xs border transition-all flex flex-col items-center justify-center gap-1.5 ${
                          theme === "CRIMSON"
                            ? "bg-rose-600/20 border-rose-500 text-rose-300 shadow-[0_0_10px_rgba(244,63,94,0.3)]"
                            : "bg-slate-950/40 border-slate-800/60 text-slate-400 hover:text-slate-300"
                        }`}
                      >
                        <span className="w-4 h-4 rounded-full bg-[#180407] border border-rose-500/50 flex items-center justify-center">
                          {theme === "CRIMSON" && <span className="w-2 h-2 rounded-full bg-rose-500" />}
                        </span>
                        Yakut Alev (Crimson)
                      </button>
                    </div>
                  </div>

                  {/* Controls section */}
                  <div className="flex items-center justify-between p-3.5 bg-indigo-950/40 border border-indigo-900/50 rounded-2xl">
                    <div className="text-left">
                      <h4 className="text-sm font-semibold text-white">Kontroller Rehberi</h4>
                      <p className="text-xs text-slate-400 mt-0.5">Sol tık ve dokunmatik rehberini gör.</p>
                    </div>
                    <button
                      id="view-controls-btn"
                      onPointerDown={handleFastClick(() => {
                        audio.playClick();
                        setShowControlsGuide(true);
                      })}
                      className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-xl font-bold text-xs text-white transition-all shadow-md active:scale-95 shrink-0"
                    >
                      KONTROLLER
                    </button>
                  </div>

                  {/* Game Modes Guide Section */}
                  <div className="flex items-center justify-between p-3.5 bg-cyan-950/30 border border-cyan-900/40 rounded-2xl">
                    <div className="text-left">
                      <h4 className="text-sm font-semibold text-white">Oyun Modları</h4>
                      <p className="text-xs text-slate-400 mt-0.5">Her modda yapılması gerekenleri öğren.</p>
                    </div>
                    <button
                      id="view-game-modes-btn"
                      onPointerDown={handleFastClick(() => {
                        audio.playClick();
                        setShowGameModesGuide(true);
                      })}
                      className="px-3.5 py-2 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 rounded-xl font-bold text-xs text-white transition-all shadow-md active:scale-95 shrink-0 flex items-center gap-1.5"
                    >
                      <Gamepad2 className="w-3.5 h-3.5" />
                      <span>OYUN MODLARI</span>
                    </button>
                  </div>

                  {/* Game Rules Panel */}
                  <div className="p-3.5 bg-indigo-950/20 border border-indigo-900/30 rounded-2xl text-left">
                    <h4 className="text-xs font-bold text-indigo-300 uppercase tracking-wider mb-1.5 flex items-center space-x-1">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>NASIL OYNANIR?</span>
                    </h4>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      Blokları tahtaya sürükle. Bir satırı veya sütunu tamamen doldurarak temizle. 
                      Arka arkaya kombolarla devasa puanlar topla!
                    </p>
                  </div>

                  {/* Close Confirmation */}
                  <button
                    id="settings-confirm-btn"
                    onPointerDown={handleFastClick(() => {
                      audio.playClick();
                      setShowSettings(false);
                    })}
                    className="w-full py-3.5 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 rounded-2xl text-white text-sm font-bold shadow-md active:scale-95 transition-all"
                  >
                    KAYDET VE KAPAT
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ==================================
            6. CONTROLS GUIDE OVERLAY MODAL
           ================================== */}
        <AnimatePresence>
          {showControlsGuide && (
            <motion.div
              id="controls-guide-overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-950/98 backdrop-blur-lg z-50 flex flex-col justify-between p-5 sm:p-6 overflow-y-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
            >
              {/* Header */}
              <div className="flex items-center justify-between border-b border-slate-800/60 pb-3">
                <div className="flex items-center space-x-2.5">
                  <Sparkles className="w-5 h-5 text-indigo-400" />
                  <h3 className="text-base sm:text-lg font-bold text-white tracking-wide">OYUN KONTROLLERİ</h3>
                </div>
                {!isFirstVisit && (
                  <button
                    id="close-controls-guide-btn"
                    onPointerDown={handleFastClick(() => {
                      audio.playClick();
                      setShowControlsGuide(false);
                    })}
                    className="w-8 h-8 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-400 hover:text-white transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Visual diagrams & instructions */}
              <div className="flex-1 my-4 space-y-4">
                {/* Visual Representation Graphic */}
                <div className="bg-slate-900/80 border border-slate-800/80 rounded-2xl p-4 flex flex-col items-center">
                  <p className="text-xs font-semibold text-indigo-300 uppercase tracking-wider mb-3">MOUSE VE TOUCH GÖRSEL REHBERİ</p>
                  
                  {/* Custom SVG diagram of mouse (Left Click) and touch gestures */}
                  <svg viewBox="0 0 400 180" className="w-full max-w-[280px] h-auto drop-shadow-xl select-none" fill="none" xmlns="http://www.w3.org/2000/svg">
                    {/* Background Grid */}
                    <rect width="400" height="180" rx="16" fill="#0b1329" />
                    <path d="M20 20 H380 V160 H20 Z" fill="#020617" opacity="0.4" />
                    
                    {/* Mouse Icon Graphic */}
                    <g transform="translate(60, 20)">
                      {/* Body */}
                      <rect x="15" y="10" width="50" height="90" rx="25" stroke="#4f46e5" strokeWidth="3" fill="#1e1b4b" />
                      {/* Middle Line */}
                      <line x1="40" y1="10" x2="40" y2="55" stroke="#4f46e5" strokeWidth="2" />
                      {/* Left Button highlighting (Active Left Click) */}
                      <path d="M40 10 V55 H15.5 C15.5 35, 25 15, 40 10 Z" fill="#10b981" fillOpacity="0.4" stroke="#10b981" strokeWidth="2" />
                      {/* Wheel Icon */}
                      <rect x="37" y="25" width="6" height="18" rx="3" fill="#64748b" />
                      {/* Pointer Hand Finger clicking Left Click */}
                      <circle cx="28" cy="30" r="8" fill="#10b981" fillOpacity="0.5" />
                      <circle cx="28" cy="30" r="4" fill="#34d399" />
                      <path d="M28 30 L20 50 L30 55 Z" fill="#cbd5e1" stroke="#94a3b8" strokeWidth="1" />
                      
                      <text x="-30" y="125" fill="#34d399" fontSize="11" fontWeight="bold" fontFamily="sans-serif">Sol Tık ile Sürükleme</text>
                    </g>

                    {/* Drag Line Indicator with Glow */}
                    <path d="M160 80 Q200 60 240 80" stroke="#10b981" strokeWidth="3" strokeDasharray="6 4" />
                    <polygon points="243,80 234,74 236,84" fill="#10b981" />

                    {/* Touch / Hand Finger Icon Graphic */}
                    <g transform="translate(260, 20)">
                      {/* Mobile Screen Mock */}
                      <rect x="15" y="10" width="55" height="90" rx="8" stroke="#4f46e5" strokeWidth="2.5" fill="#1e1b4b" />
                      {/* Inner target dot */}
                      <circle cx="42.5" cy="55" r="10" fill="#10b981" fillOpacity="0.2" />
                      <circle cx="42.5" cy="55" r="4" fill="#10b981" />
                      {/* Hand Finger pointer */}
                      <path d="M42.5 55 L35 75 L45 80 Z" fill="#cbd5e1" stroke="#94a3b8" strokeWidth="1.5" />
                      <text x="-15" y="125" fill="#94a3b8" fontSize="11" fontWeight="bold" fontFamily="sans-serif">Dokunmatik Sürükleme</text>
                    </g>
                  </svg>
                </div>

                {/* Bullet details */}
                <div className="space-y-2.5 text-left">
                  <div className="flex items-start space-x-3 bg-slate-900/40 p-3 rounded-xl border border-slate-800/40">
                    <div className="w-6 h-6 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0 font-mono text-xs font-bold">1</div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      <strong className="text-white">Sol Tık ile Sürükleme:</strong> Bilgisayarda blokları farenizin <strong className="text-emerald-400">Sol Tuşuna (Sol Tık)</strong> basılı tutarak sürükleyip tahtaya bırakabilirsiniz. Mobil ve tablette standart dokunmatik sürükleme geçerlidir.
                    </p>
                  </div>

                  <div className="flex items-start space-x-3 bg-slate-900/40 p-3 rounded-xl border border-slate-800/40">
                    <div className="w-6 h-6 rounded-lg bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400 shrink-0 font-mono text-xs font-bold">2</div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      <strong className="text-white">Güvenli Sınır Koruması:</strong> Bloklar hareket ettirilirken oyun çerçevesinin dışına kaçmaz. Blokları rahatça kontrol edebilirsiniz.
                    </p>
                  </div>

                  <div className="flex items-start space-x-3 bg-slate-900/40 p-3 rounded-xl border border-slate-800/40">
                    <div className="w-6 h-6 rounded-lg bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400 shrink-0 font-mono text-xs font-bold">3</div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      <strong className="text-white">Önizleme ve Gizlenme:</strong> Blok sürüklenirken alt paneldeki yuvasında gizlenir. Tahta üzerinde geçerli bir konuma geldiğinde hedef hücrelerde bloğun 3D yerleşim önizlemesi ve tamamlanacak satır/sütunların parlaması belirir.
                    </p>
                  </div>

                  <div className="flex items-start space-x-3 bg-emerald-500/10 p-3 rounded-xl border border-emerald-500/20">
                    <div className="w-6 h-6 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0 font-mono text-xs font-bold">4</div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      <strong className="text-emerald-400">Patlama Kuralları:</strong> Bir <strong className="text-emerald-400">satır</strong> veya <strong className="text-emerald-400">sütun</strong> tamamen dolduğunda patlama gerçekleşir ve puan kazanırsınız.
                    </p>
                  </div>
                </div>
              </div>

              {/* Action Button */}
              <button
                id="close-controls-guide-confirm"
                onPointerDown={handleFastClick(() => {
                  audio.playClick();
                  setShowControlsGuide(false);
                  if (isFirstVisit) {
                    localStorage.setItem("cube_puzzle_first_time", "done");
                    setIsFirstVisit(false);
                    handleStartGame();
                  }
                })}
                className="w-full py-3.5 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 rounded-2xl text-white text-sm font-bold shadow-md active:scale-95 transition-all"
              >
                DEVAM / ANLADIM
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ==================================
            6.5 GAME MODES GUIDE MODAL
           ================================== */}
        <AnimatePresence>
          {showGameModesGuide && (
            <motion.div
              id="game-modes-guide-overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-950/98 backdrop-blur-lg z-50 flex flex-col justify-between p-4 sm:p-6 overflow-y-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
            >
              {/* Header */}
              <div className="flex items-center justify-between border-b border-slate-800/60 pb-3">
                <div className="flex items-center space-x-2.5">
                  <div className="w-8 h-8 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
                    <Gamepad2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base sm:text-lg font-bold text-white tracking-wide">OYUN MODLARI & HEDEFLER</h3>
                    <p className="text-[11px] text-slate-400">Her oyun modunda yapılması gerekenler ve kurallar</p>
                  </div>
                </div>
                <button
                  id="close-game-modes-guide-btn"
                  onPointerDown={handleFastClick(() => {
                    audio.playClick();
                    setShowGameModesGuide(false);
                  })}
                  className="w-8 h-8 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-400 hover:text-white transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Modes List */}
              <div className="flex-1 my-3 space-y-3">
                {/* 1. KLASİK MOD */}
                <div className="bg-gradient-to-r from-indigo-950/40 to-slate-900/60 border border-indigo-500/30 rounded-2xl p-3.5 sm:p-4 text-left">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center space-x-2">
                      <div className="w-7 h-7 rounded-lg bg-indigo-500/20 border border-indigo-500/40 flex items-center justify-center text-indigo-300">
                        <Sparkles className="w-4 h-4" />
                      </div>
                      <h4 className="text-sm font-bold text-indigo-200">1. KLASİK MOD</h4>
                    </div>
                    <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                      Sonsuz Bulmaca
                    </span>
                  </div>
                  <div className="space-y-1.5 text-xs text-slate-300">
                    <p className="flex items-start gap-1.5">
                      <span className="text-indigo-400 font-bold">•</span>
                      <span><strong className="text-white">Amaç:</strong> Sınırsız süreyle hamlelerini planla ve ulaşabileceğin en yüksek rekor skoru elde et.</span>
                    </p>
                    <p className="flex items-start gap-1.5">
                      <span className="text-indigo-400 font-bold">•</span>
                      <span><strong className="text-white">Nasıl Oynanır:</strong> Blokları tahtaya yerleştirip satır veya sütunları doldurarak patlat. Arka arkaya temizlik yaparak kombo çarpanlarını katla. Yeni blok koyacak yer kalmadığında oyun sona erer.</span>
                    </p>
                  </div>
                </div>

                {/* 2. ZAMANLA YARIŞ */}
                <div className="bg-gradient-to-r from-rose-950/40 to-slate-900/60 border border-rose-500/30 rounded-2xl p-3.5 sm:p-4 text-left">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center space-x-2">
                      <div className="w-7 h-7 rounded-lg bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-300">
                        <Clock className="w-4 h-4" />
                      </div>
                      <h4 className="text-sm font-bold text-rose-200">2. ZAMANLA YARIŞ (5 DAKİKA)</h4>
                    </div>
                    <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-300 border border-rose-500/30">
                      300 Saniye
                    </span>
                  </div>
                  <div className="space-y-1.5 text-xs text-slate-300">
                    <p className="flex items-start gap-1.5">
                      <span className="text-rose-400 font-bold">•</span>
                      <span><strong className="text-white">Amaç:</strong> 5 dakikalık süre bitmeden önce maksimum puanı topla.</span>
                    </p>
                    <p className="flex items-start gap-1.5">
                      <span className="text-rose-400 font-bold">•</span>
                      <span><strong className="text-white">Nasıl Oynanır:</strong> Zaman hızla azalırken seri ve isabetli blok yerleşimleri yap. Çoklu hat patlatmaları ve kombolarla skoru hızla katla. Süre sıfırlandığında rekorun tescillenir.</span>
                    </p>
                  </div>
                </div>

                {/* 3. BUZ MODU */}
                <div className="bg-gradient-to-r from-cyan-950/40 to-slate-900/60 border border-cyan-500/30 rounded-2xl p-3.5 sm:p-4 text-left">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center space-x-2">
                      <div className="w-7 h-7 rounded-lg bg-cyan-500/20 border border-cyan-500/40 flex items-center justify-center text-cyan-300">
                        <Snowflake className="w-4 h-4" />
                      </div>
                      <h4 className="text-sm font-bold text-cyan-200">3. BUZ MODU (4 DALGA)</h4>
                    </div>
                    <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                      4 Dalga Görevi
                    </span>
                  </div>
                  <div className="space-y-1.5 text-xs text-slate-300">
                    <p className="flex items-start gap-1.5">
                      <span className="text-cyan-400 font-bold">•</span>
                      <span><strong className="text-white">Amaç:</strong> 4 dalga halinde gelen tüm buz bloklarını eriterek tahtayı temizle ve kazan.</span>
                    </p>
                    <p className="flex items-start gap-1.5">
                      <span className="text-cyan-400 font-bold">•</span>
                      <span><strong className="text-white">Nasıl Oynanır:</strong> Her dalgada tahtaya 2 adet buz bloğu (<strong className="text-cyan-300">1 can</strong>) düşer. Buzun bulunduğu satır veya sütunu <strong className="text-cyan-300">1 kez patlatarak</strong> buzu hemen erit.</span>
                    </p>
                    <p className="flex items-start gap-1.5">
                      <span className="text-cyan-400 font-bold">•</span>
                      <span><strong className="text-white">Dalga & Zafer:</strong> O dalgadaki 2 buz da tamamen eridiğinde <strong className="text-cyan-300">30 saniye</strong> geri sayım başlar ve yeni dalga gelir. Toplam 4 dalgayı da başarıyla tamamladığında doğrudan <strong className="text-emerald-400">ZAFER (VICTORY)</strong> kazanırsın!</span>
                    </p>
                  </div>
                </div>

                {/* 4. BOSS MODU */}
                <div className="bg-gradient-to-r from-amber-950/40 to-slate-900/60 border border-amber-500/30 rounded-2xl p-3.5 sm:p-4 text-left">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center space-x-2">
                      <div className="w-7 h-7 rounded-lg bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-300">
                        <Crown className="w-4 h-4" />
                      </div>
                      <h4 className="text-sm font-bold text-amber-200">4. BOSS MODU (KÜP KRALI)</h4>
                    </div>
                    <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
                      15 Can Barı
                    </span>
                  </div>
                  <div className="space-y-1.5 text-xs text-slate-300">
                    <p className="flex items-start gap-1.5">
                      <span className="text-amber-400 font-bold">•</span>
                      <span><strong className="text-white">Amaç:</strong> Küp Kralı'nın 15 canını tamamen sıfırlayarak patronu mağlup et.</span>
                    </p>
                    <p className="flex items-start gap-1.5">
                      <span className="text-amber-400 font-bold">•</span>
                      <span><strong className="text-white">Nasıl Oynanır:</strong> Tahtada patlattığın her 1 satır veya sütun Küp Kralı'na <strong className="text-amber-300">1 hasar</strong> verir. Toplam 15 hat patlatması yaparak Boss'un canını bitir ve zafer tacını kazan!</span>
                    </p>
                  </div>
                </div>
              </div>

              {/* Action Button */}
              <button
                id="close-game-modes-guide-confirm"
                onPointerDown={handleFastClick(() => {
                  audio.playClick();
                  setShowGameModesGuide(false);
                })}
                className="w-full py-3 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 rounded-2xl text-white text-sm font-bold shadow-md active:scale-95 transition-all mt-2"
              >
                ANLADIM / GERİ DÖN
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ==================================
            7. DEVICE SELECTION MODAL
           ================================== */}
        <AnimatePresence>
          {showDeviceSelection && (
            <motion.div
              id="device-selection-overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-950/95 backdrop-blur-md z-50 flex flex-col justify-center items-center p-6 text-center"
            >
              <motion.div
                initial={{ scale: 0.9, y: 15 }}
                animate={{ scale: 1, y: 0 }}
                className="w-full max-w-sm glass-panel rounded-3xl p-6 sm:p-8 shadow-2xl flex flex-col items-center max-h-[90vh] overflow-y-auto"
              >
                <div className="w-14 h-14 rounded-full bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center mb-4 animate-bounce">
                  <Smartphone className="w-7 h-7 text-indigo-400" />
                </div>

                <h2 className="text-2xl font-extrabold font-display bg-gradient-to-b from-white to-slate-300 bg-clip-text text-transparent uppercase tracking-wide">
                  Cihazınızı Seçin
                </h2>
                <p className="text-xs text-slate-400 mt-2 px-2 leading-relaxed">
                  Cihaz seçiminize göre oyunun dokunmatik sürükleme hassasiyeti ve kontrolleri otomatik olarak ayarlanacaktır.
                </p>

                <div className="flex flex-col space-y-3 w-full my-6">
                  {[
                    { id: "PHONE", label: "Telefon", desc: "Dokunmatik ekran için optimize edilmiş sürükleme.", icon: Smartphone },
                    { id: "TABLET", label: "Tablet", desc: "Dokunmatik hassasiyet & parmak rehberi.", icon: Tablet },
                    { id: "PC", label: "Bilgisayar (PC)", desc: "Sol Tık veya Orta Tekerlek sürükleme seçeneği.", icon: Monitor },
                  ].map(device => {
                    const IconComp = device.icon;
                    return (
                      <button
                        key={device.id}
                        onPointerDown={handleFastClick(() => {
                          audio.playClick();
                          setDeviceType(device.id as any);
                          localStorage.setItem("cube_puzzle_device_type", device.id);
                          setShowDeviceSelection(false);
                        })}
                        className="w-full p-4 rounded-2xl bg-slate-900/60 border border-slate-800/80 hover:border-indigo-500/60 hover:bg-slate-900 flex items-center space-x-3 text-left transition-all active:scale-[0.98] group"
                      >
                        <div className="w-10 h-10 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-center text-slate-400 group-hover:text-indigo-400 transition-colors">
                          <IconComp className="w-5 h-5" />
                        </div>
                        <div className="flex-1">
                          <h4 className="text-sm font-bold text-white leading-snug">{device.label}</h4>
                          <p className="text-[10px] text-slate-500 leading-tight group-hover:text-slate-400 mt-0.5">{device.desc}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ==================================
            8. GAME PAUSE OVERLAY MODAL
           ================================== */}
        <AnimatePresence>
          {isPaused && (
            <motion.div
              id="pause-overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-950/85 backdrop-blur-md z-30 flex flex-col justify-center items-center p-6 text-center animate-fade-in"
            >
              <motion.div
                initial={{ scale: 0.9 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0.9 }}
                className="w-full max-w-sm glass-panel rounded-3xl p-6 sm:p-8 shadow-2xl flex flex-col items-center max-h-[90vh] overflow-y-auto"
              >
                <div className="w-16 h-16 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center mb-4 animate-pulse">
                  <Pause className="w-8 h-8 text-amber-400 fill-amber-400" />
                </div>

                <h2 className="text-3xl font-extrabold font-display text-white">
                  OYUN DURAKLATILDI
                </h2>
                <p className="text-sm text-slate-400 mt-2 px-4">
                  Zor bir karar aşamasında mısın? Odaklan ve devam et!
                </p>

                <div className="flex flex-col space-y-3 w-full mt-8">
                  <button
                    onPointerDown={handleFastClick(togglePause)}
                    className="w-full py-4 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-bold text-sm shadow-lg flex items-center justify-center space-x-2 active:scale-95 transition-all duration-150"
                  >
                    <Play className="w-4 h-4 fill-white" />
                    <span>DEVAM ET</span>
                  </button>

                  <button
                    onPointerDown={handleFastClick(handleGoToMenu)}
                    className="w-full py-3.5 rounded-2xl glass-button text-slate-300 font-semibold text-sm flex items-center justify-center space-x-2"
                  >
                    <Home className="w-4 h-4" />
                    <span>ANA MENÜYE DÖN</span>
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

      </div>
    </div>
  );
}
