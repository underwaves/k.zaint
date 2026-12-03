import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { DEFAULT_SITE_CONFIG, type SiteConfig } from '../config/site.config';
import { extractYouTubeVideoId } from '../utils/youtube';

const MELODY_NOTES = [
  523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880.0, 698.46,
  523.25, 659.25, 783.99, 1046.5, 880.0, 783.99, 659.25, 587.33,
];

interface YTPlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  unMute: () => void;
  setVolume: (vol: number) => void;
  getPlayerState: () => number;
  destroy: () => void;
}

interface YTNamespace {
  Player: new (
    el: HTMLElement | string,
    opts: {
      width?: number;
      height?: number;
      videoId: string;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: (ev: { target: YTPlayerInstance }) => void;
        onStateChange?: (ev: { data: number; target: YTPlayerInstance }) => void;
        onError?: (ev: { data: number }) => void;
      };
    }
  ) => YTPlayerInstance;
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let ytApiPromise: Promise<YTNamespace> | null = null;

function loadYouTubeIframeAPI(): Promise<YTNamespace> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('no-window'));
  }
  if (window.YT?.Player) {
    return Promise.resolve(window.YT);
  }
  if (ytApiPromise) {
    return ytApiPromise;
  }

  ytApiPromise = new Promise<YTNamespace>((resolve, reject) => {
    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (prevReady) prevReady();
      if (window.YT?.Player) {
        resolve(window.YT);
      } else {
        reject(new Error('yt-api-unavailable'));
      }
    };

    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://www.youtube.com/iframe_api"]'
    );
    if (!existing) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.onerror = () => {
        ytApiPromise = null;
        reject(new Error('yt-script-failed'));
      };
      document.head.appendChild(script);
    }
  });

  return ytApiPromise;
}

interface SiteConfigContextValue {
  config: SiteConfig;
  loading: boolean;
  refreshConfig: () => Promise<void>;
  setConfigLocal: (next: SiteConfig) => void;
  toastMessage: string;
  toastVisible: boolean;
  showToast: (msg: string) => void;
  musicPlaying: boolean;
  toggleMusic: () => Promise<void>;
}

const SiteConfigContext = createContext<SiteConfigContextValue>({
  config: DEFAULT_SITE_CONFIG,
  loading: true,
  refreshConfig: async () => {},
  setConfigLocal: () => {},
  toastMessage: '',
  toastVisible: false,
  showToast: () => {},
  musicPlaying: false,
  toggleMusic: async () => {},
});

export function SiteConfigProvider({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<SiteConfig>(DEFAULT_SITE_CONFIG);
  const [loading, setLoading] = useState<boolean>(true);

  // Toast state
  const [toastMessage, setToastMessage] = useState('');
  const [toastVisible, setToastVisible] = useState(false);
  const toastTimerRef = useRef<number | null>(null);

  // Persistent BGM state across route changes
  const [musicPlaying, setMusicPlaying] = useState(false);
  const userManuallyPausedRef = useRef(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const ytContainerRef = useRef<HTMLDivElement | null>(null);
  const ytPlayerRef = useRef<YTPlayerInstance | null>(null);
  const ytReadyRef = useRef(false);
  const synthTimerRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const youtubeVideoId = useMemo(
    () => extractYouTubeVideoId(config.store.bgmUrl),
    [config.store.bgmUrl]
  );

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setToastVisible(true);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastVisible(false);
    }, 3000);
  }, []);

  const stopSynth = useCallback(() => {
    if (synthTimerRef.current !== null) {
      window.clearInterval(synthTimerRef.current);
      synthTimerRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
  }, []);

  const destroyYouTubePlayer = useCallback(() => {
    ytReadyRef.current = false;
    if (ytPlayerRef.current) {
      try {
        ytPlayerRef.current.destroy();
      } catch {
        // ignore
      }
      ytPlayerRef.current = null;
    }
    if (ytContainerRef.current) {
      ytContainerRef.current.innerHTML = '';
    }
  }, []);

  const startSynth = useCallback((): boolean => {
    stopSynth();
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    audioCtxRef.current = ctx;
    let step = 0;

    const playTick = () => {
      if (!audioCtxRef.current || audioCtxRef.current.state !== 'running') return;
      const now = ctx.currentTime;
      const freq = MELODY_NOTES[step % MELODY_NOTES.length];
      step++;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.04, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.45);
    };

    if (ctx.state === 'running') {
      playTick();
    }
    synthTimerRef.current = window.setInterval(playTick, 460);
    return ctx.state === 'running';
  }, [stopSynth]);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      destroyYouTubePlayer();
      stopSynth();
    };
  }, [destroyYouTubePlayer, stopSynth]);

  // เล่นเพลงทันทีที่โหลด config เสร็จ (ใช้ YT.Player API จริงในกรอบ 220x124 เพื่อให้เสียงออกแน่นอน)
  useEffect(() => {
    if (loading) return;
    if (typeof window !== 'undefined' && window.location.pathname.startsWith('/admin')) {
      return;
    }

    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    destroyYouTubePlayer();
    stopSynth();

    let cancelled = false;
    let unlocked = false;

    const removeUnlockListeners = () => {
      window.removeEventListener('pointerdown', handleFirstInteraction);
      window.removeEventListener('touchstart', handleFirstInteraction);
      window.removeEventListener('click', handleFirstInteraction);
      window.removeEventListener('keydown', handleFirstInteraction);
    };

    const handleFirstInteraction = () => {
      if (cancelled || unlocked || userManuallyPausedRef.current) {
        removeUnlockListeners();
        return;
      }

      if (youtubeVideoId) {
        if (ytPlayerRef.current && ytReadyRef.current) {
          unlocked = true;
          removeUnlockListeners();
          try {
            ytPlayerRef.current.unMute();
            ytPlayerRef.current.setVolume(70);
            ytPlayerRef.current.playVideo();
            setMusicPlaying(true);
          } catch {
            // ignore
          }
        }
        return;
      }

      unlocked = true;
      removeUnlockListeners();

      if (config.store.bgmUrl && audioRef.current) {
        void audioRef.current
          .play()
          .then(() => setMusicPlaying(true))
          .catch(() => {});
        return;
      }

      if (audioCtxRef.current && audioCtxRef.current.state === 'suspended') {
        void audioCtxRef.current
          .resume()
          .then(() => setMusicPlaying(true))
          .catch(() => {});
      }
    };

    const attachUnlockListeners = () => {
      window.addEventListener('pointerdown', handleFirstInteraction, { passive: true });
      window.addEventListener('touchstart', handleFirstInteraction, { passive: true });
      window.addEventListener('click', handleFirstInteraction, { passive: true });
      window.addEventListener('keydown', handleFirstInteraction, { passive: true });
    };

    // กรณีที่ 1: ลิงก์ YouTube -> ใช้ YT.Player API (ขนาด 220x124 ใน viewport)
    if (youtubeVideoId) {
      attachUnlockListeners();

      void loadYouTubeIframeAPI()
        .then((YT) => {
          if (cancelled || !ytContainerRef.current) return;
          ytContainerRef.current.innerHTML = '';
          const mountNode = document.createElement('div');
          ytContainerRef.current.appendChild(mountNode);

          ytPlayerRef.current = new YT.Player(mountNode, {
            width: 220,
            height: 124,
            videoId: youtubeVideoId,
            playerVars: {
              autoplay: 1,
              loop: 1,
              playlist: youtubeVideoId,
              controls: 0,
              playsinline: 1,
              rel: 0,
              modestbranding: 1,
              origin: window.location.origin,
            },
            events: {
              onReady: (ev) => {
                if (cancelled) return;
                ytReadyRef.current = true;
                if (userManuallyPausedRef.current) return;
                try {
                  ev.target.unMute();
                  ev.target.setVolume(70);
                  ev.target.playVideo();
                } catch {
                  // ignore
                }
              },
              onStateChange: (ev) => {
                if (cancelled) return;
                if (ev.data === 1) {
                  // PLAYING
                  unlocked = true;
                  removeUnlockListeners();
                  setMusicPlaying(true);
                } else if (ev.data === 2) {
                  // PAUSED
                  setMusicPlaying(false);
                } else if (ev.data === 0 && !userManuallyPausedRef.current) {
                  // ENDED -> loop smoothly
                  ev.target.playVideo();
                }
              },
              onError: (ev) => {
                if (cancelled) return;
                setMusicPlaying(false);
                if (ev.data === 101 || ev.data === 150) {
                  showToast('คลิป YouTube นี้เจ้าของช่องปิดการฝังเสียง ลองเปลี่ยนคลิปอื่นหรืออัปโหลด MP3 นะคะ');
                }
              },
            },
          });
        })
        .catch(() => {
          // ignore load error
        });

      return () => {
        cancelled = true;
        removeUnlockListeners();
      };
    }

    // กรณีที่ 2: ไฟล์ MP3 / Audio URL
    if (config.store.bgmUrl) {
      const audio = new Audio(config.store.bgmUrl);
      audio.loop = true;
      audio.volume = 0.55;
      audioRef.current = audio;

      if (!userManuallyPausedRef.current) {
        void audio
          .play()
          .then(() => {
            unlocked = true;
            setMusicPlaying(true);
          })
          .catch(() => {
            setMusicPlaying(false);
            attachUnlockListeners();
          });
      }

      return () => {
        cancelled = true;
        removeUnlockListeners();
      };
    }

    // กรณีที่ 3: เสียงกล่องดนตรีพาสเทลเริ่มต้น
    if (!userManuallyPausedRef.current) {
      const startedNow = startSynth();
      if (startedNow) {
        unlocked = true;
        setMusicPlaying(true);
      } else {
        setMusicPlaying(false);
        attachUnlockListeners();
      }
    }

    return () => {
      cancelled = true;
      removeUnlockListeners();
    };
  }, [config.store.bgmUrl, destroyYouTubePlayer, loading, showToast, startSynth, stopSynth, youtubeVideoId]);

  const toggleMusic = useCallback(async () => {
    if (musicPlaying) {
      userManuallyPausedRef.current = true;
      if (ytPlayerRef.current && ytReadyRef.current) {
        try {
          ytPlayerRef.current.pauseVideo();
        } catch {
          // ignore
        }
      }
      if (audioRef.current) {
        audioRef.current.pause();
      }
      stopSynth();
      setMusicPlaying(false);
      showToast('หยุดเพลงประกอบแล้วค้าบ 🎵');
      return;
    }

    userManuallyPausedRef.current = false;

    // 1) ลิงก์ YouTube -> สั่ง unMute + playVideo บน YT.Player ทันที
    if (youtubeVideoId) {
      if (ytPlayerRef.current && ytReadyRef.current) {
        try {
          ytPlayerRef.current.unMute();
          ytPlayerRef.current.setVolume(70);
          ytPlayerRef.current.playVideo();
          setMusicPlaying(true);
          showToast('กำลังเล่นเพลงจาก YouTube ค้าบ 🎶');
          return;
        } catch {
          // ignore
        }
      }
      showToast('กำลังโหลดเพลงจาก YouTube สักครู่นะค้าบ 🎶');
      return;
    }

    // 2) ไฟล์ MP3 / URL เสียงโดยตรง
    if (config.store.bgmUrl) {
      try {
        if (!audioRef.current) {
          audioRef.current = new Audio(config.store.bgmUrl);
          audioRef.current.loop = true;
          audioRef.current.volume = 0.55;
        }
        await audioRef.current.play();
        setMusicPlaying(true);
        showToast('กำลังเล่นเพลงประกอบร้านค้าบ 🎶');
        return;
      } catch {
        // fallback to music box synth
      }
    }

    // 3) ค่าเริ่มต้น: เสียงกล่องดนตรีพาสเทล
    startSynth();
    if (audioCtxRef.current && audioCtxRef.current.state === 'suspended') {
      await audioCtxRef.current.resume().catch(() => {});
    }
    setMusicPlaying(true);
    showToast('เปิดเสียงกล่องดนตรีพาสเทลแล้วค้าบ 🎶');
  }, [config.store.bgmUrl, musicPlaying, showToast, startSynth, stopSynth, youtubeVideoId]);

  const refreshConfig = useCallback(async () => {
    try {
      const res = await fetch('/api/config', { cache: 'no-store' });
      if (!res.ok) return;
      const data = (await res.json()) as { config?: SiteConfig };
      if (data?.config) {
        setConfig(data.config);
      }
    } catch {
      // fallback to default config
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshConfig();
  }, [refreshConfig]);

  useEffect(() => {
    if (config.store.name) {
      document.title = `${config.store.name} ♡ รับกลางเดิมพัน`;
    }
  }, [config.store.name]);

  return (
    <SiteConfigContext.Provider
      value={{
        config,
        loading,
        refreshConfig,
        setConfigLocal: setConfig,
        toastMessage,
        toastVisible,
        showToast,
        musicPlaying,
        toggleMusic,
      }}
    >
      {children}

      {/* In-viewport 220x124 YouTube Player host (จำเป็นสำหรับนโยบายเล่นเสียงของ Chrome & YouTube) */}
      <div
        ref={ytContainerRef}
        aria-hidden="true"
        style={{
          position: 'fixed',
          right: '8px',
          bottom: '8px',
          width: '220px',
          height: '124px',
          opacity: 0.001,
          pointerEvents: 'none',
          zIndex: -1,
          overflow: 'hidden',
        }}
      />
    </SiteConfigContext.Provider>
  );
}

export function useSiteConfig() {
  return useContext(SiteConfigContext);
}
