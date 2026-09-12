import { Play, Shuffle, ChevronLeft, ChevronRight } from "lucide-react";
import { usePlayerStore, useAlbumStore } from "@/stores";
import type { Track } from "@/types";
import { useState, useEffect, useRef, useCallback } from "react";
import { useDeviceDetect } from "@/hooks/useDeviceDetect";

const STORAGE_KEY = "todayRecommendData";
const LAST_REFRESH_KEY = "todayRecommendLastRefresh";
const LAST_DATE_KEY = "todayRecommendLastDate";

// 每页展示的卡片数量
const PAGE_SIZE = 6;

function shouldRefreshRecommendations(): boolean {
  const lastDateStr = localStorage.getItem(LAST_DATE_KEY);
  const lastRefreshStr = localStorage.getItem(LAST_REFRESH_KEY);
  const now = new Date();
  const todayStr = now.toDateString();

  if (!lastDateStr || !lastRefreshStr) return true;
  if (lastDateStr !== todayStr) return true;

  const lastRefresh = new Date(lastRefreshStr);
  if (now.getHours() >= 4 && lastRefresh.getHours() < 4) return true;

  return false;
}

function getCachedRecommendations(): Track[] | null {
  const cached = localStorage.getItem(STORAGE_KEY);
  if (cached) {
    try {
      return JSON.parse(cached);
    } catch {
      return null;
    }
  }
  return null;
}

function cacheRecommendations(recommendations: Track[]) {
  const now = new Date();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(recommendations));
  localStorage.setItem(LAST_REFRESH_KEY, now.toISOString());
  localStorage.setItem(LAST_DATE_KEY, now.toDateString());
}

export function TodayRecommend() {
  const { play, playAll, currentTrack, isPlaying } = usePlayerStore();
  const { tracks } = useAlbumStore();
  const device = useDeviceDetect();

  const [recommendations, setRecommendations] = useState<Track[]>([]);
  const [currentPage, setCurrentPage] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const animTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const loadRecommendations = () => {
      // 优先使用管理员手动选择的推荐歌曲
      const adminIds = localStorage.getItem("adminRecommendTrackIds");
      if (adminIds) {
        try {
          const ids: string[] = JSON.parse(adminIds);
          const adminTracks = tracks.filter((t) => ids.includes(t.id));
          if (adminTracks.length > 0) {
            setRecommendations(adminTracks);
            return;
          }
        } catch {
          // 解析失败，回退到自动推荐
        }
      }
      // 自动推荐
      const newRecommendations = generateRecommendations(tracks);
      setRecommendations(newRecommendations);
      if (shouldRefreshRecommendations()) {
        cacheRecommendations(newRecommendations);
      }
    };
    loadRecommendations();
  }, [tracks]);

  const generateRecommendations = (allTracks: Track[]): Track[] => {
    if (allTracks.length === 0) return [];
    if (allTracks.length <= 12) return [...allTracks];
    const shuffled = [...allTracks].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, 12);
  };

  // 分页
  const pages: Track[][] = [];
  for (let i = 0; i < recommendations.length; i += PAGE_SIZE) {
    pages.push(recommendations.slice(i, i + PAGE_SIZE));
  }
  const totalPages = pages.length;

  // 循环切换：左移
  const goPrev = useCallback(() => {
    if (totalPages <= 1 || isAnimating) return;
    setIsAnimating(true);
    setCurrentPage((prev) => (prev === 0 ? totalPages - 1 : prev - 1));
    if (animTimeout.current) clearTimeout(animTimeout.current);
    animTimeout.current = setTimeout(() => setIsAnimating(false), 350);
  }, [totalPages, isAnimating]);

  // 循环切换：右移
  const goNext = useCallback(() => {
    if (totalPages <= 1 || isAnimating) return;
    setIsAnimating(true);
    setCurrentPage((prev) => (prev === totalPages - 1 ? 0 : prev + 1));
    if (animTimeout.current) clearTimeout(animTimeout.current);
    animTimeout.current = setTimeout(() => setIsAnimating(false), 350);
  }, [totalPages, isAnimating]);

  // 键盘左右切换
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") goPrev();
      if (e.key === "ArrowRight") goNext();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [goPrev, goNext]);

  // 触摸滑动支持
  const touchStartX = useRef(0);
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };
  const handleTouchEnd = (e: React.TouchEvent) => {
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    if (Math.abs(dx) > 50) {
      if (dx > 0) goPrev();
      else goNext();
    }
  };

  const handlePlayAll = () => {
    if (recommendations.length > 0) playAll(recommendations);
  };

  const handleShufflePlay = () => {
    if (recommendations.length > 0) {
      playAll([...recommendations].sort(() => Math.random() - 0.5));
    }
  };

  if (recommendations.length === 0) {
    return (
      <section className="mt-8">
        <div className="text-center py-12 text-surface-500">
          <p>暂无推荐歌曲</p>
        </div>
      </section>
    );
  }

  // 响应式网格列数
  const gridCols =
    device === "mobile" ? "grid-cols-2" : "grid-cols-3 lg:grid-cols-6";

  // 图标尺寸根据设备缩放
  const iconSize = device === "mobile" ? "w-3 h-3" : "w-3.5 h-3.5";
  const playIconSize = device === "mobile" ? "w-4 h-4" : "w-5 h-5";
  const navIconSize = device === "mobile" ? "w-4 h-4" : "w-5 h-5";

  return (
    <section className="mt-8">
      {/* 标题栏 */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <h2 className="text-xl font-bold text-surface-900">今日推荐</h2>
          <span className="text-xs text-surface-500">根据你的喜好为你精选</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handlePlayAll}
            className="btn-secondary gap-1.5 text-xs"
          >
            <Play className={iconSize} />
            播放全部
          </button>
          <button
            onClick={handleShufflePlay}
            className="btn-primary gap-1.5 text-xs"
          >
            <Shuffle className={iconSize} />
            随机播放
          </button>
        </div>
      </div>

      {/* 分页切换区域 */}
      <div className="relative">
        {/* 左切换按钮 */}
        {totalPages > 1 && (
          <button
            onClick={goPrev}
            disabled={isAnimating}
            className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-1/2 z-10 p-2 rounded-full bg-white/80 backdrop-blur-sm shadow-lg hover:bg-white hover:scale-110 transition-all duration-200 disabled:opacity-50"
            aria-label="上一页"
          >
            <ChevronLeft className={navIconSize} />
          </button>
        )}

        {/* 页面内容 - 带滑动动画 */}
        <div
          className="overflow-hidden"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <div
            className="flex transition-transform duration-300 ease-out"
            style={{
              transform: `translateX(-${currentPage * 100}%)`,
            }}
          >
            {pages.map((pageTracks, pageIndex) => (
              <div
                key={pageIndex}
                className="w-full flex-shrink-0"
                style={{ width: "100%" }}
              >
                <div className={`grid ${gridCols} gap-4`}>
                  {pageTracks.map((track) => (
                    <TrackCard
                      key={track.id}
                      track={track}
                      isPlaying={currentTrack?.id === track.id && isPlaying}
                      onPlay={() => play(track)}
                      playIconSize={playIconSize}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 右切换按钮 */}
        {totalPages > 1 && (
          <button
            onClick={goNext}
            disabled={isAnimating}
            className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2 z-10 p-2 rounded-full bg-white/80 backdrop-blur-sm shadow-lg hover:bg-white hover:scale-110 transition-all duration-200 disabled:opacity-50"
            aria-label="下一页"
          >
            <ChevronRight className={navIconSize} />
          </button>
        )}
      </div>

      {/* 分页指示器 */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-1.5 mt-4">
          {pages.map((_, i) => (
            <button
              key={i}
              onClick={() => {
                if (!isAnimating) {
                  setIsAnimating(true);
                  setCurrentPage(i);
                  if (animTimeout.current) clearTimeout(animTimeout.current);
                  animTimeout.current = setTimeout(
                    () => setIsAnimating(false),
                    350
                  );
                }
              }}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                i === currentPage
                  ? "w-5 bg-primary-500"
                  : "w-1.5 bg-surface-300 hover:bg-surface-400"
              }`}
              aria-label={`第 ${i + 1} 页`}
            />
          ))}
        </div>
      )}
    </section>
  );
}

interface TrackCardProps {
  track: Track;
  isPlaying: boolean;
  onPlay: () => void;
  playIconSize: string;
}

function TrackCard({
  track,
  isPlaying,
  onPlay,
  playIconSize,
}: TrackCardProps) {
  return (
    <div className="group card-interactive p-3">
      <div className="relative aspect-square rounded-lg overflow-hidden mb-3">
        <img
          src={track.cover}
          alt={track.name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
          <button
            onClick={onPlay}
            className={`p-2.5 rounded-full bg-primary-400 text-white shadow-lg hover:scale-110 transition-transform ${
              isPlaying ? "animate-pulse" : ""
            }`}
          >
            <Play className={playIconSize} />
          </button>
        </div>
      </div>
      <h3 className="font-medium text-sm text-surface-900 truncate">
        {track.name}
      </h3>
      <p className="text-xs text-surface-500 truncate mt-0.5">
        {track.artist}
      </p>
    </div>
  );
}
