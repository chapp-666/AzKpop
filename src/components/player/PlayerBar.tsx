import { useRef, useState, useEffect } from "react";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  Download,
  ListMusic,
  Share2,
  Settings,
  Shuffle,
  Repeat,
  Repeat1,
} from "lucide-react";
import { usePlayerStore } from "@/stores";
import { PlaylistModal } from "./PlaylistModal";

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function PlayerBar() {
  const {
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    volume,
    isMuted,
    isShuffle,
    repeatMode,
    showPlaylist,
    isPlayerVisible,
    clickPosition,
    togglePlay,
    next,
    prev,
    seek,
    setVolume,
    toggleMute,
    toggleShuffle,
    toggleRepeat,
    toggleShowPlaylist,
  } = usePlayerStore();

  const progressRef = useRef<HTMLDivElement>(null);
  const [isAnimating, setIsAnimating] = useState(false);

  // 当播放器从隐藏变为显示时，执行动画
  useEffect(() => {
    if (isPlayerVisible && clickPosition) {
      setIsAnimating(true);
      // 300ms 后动画结束
      const timer = setTimeout(() => {
        setIsAnimating(false);
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [isPlayerVisible, clickPosition]);

  const handleProgressClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!progressRef.current || !duration) return;
    const rect = progressRef.current.getBoundingClientRect();
    const percent = (e.clientX - rect.left) / rect.width;
    seek(percent * duration);
  };

  const progress = duration ? (currentTime / duration) * 100 : 0;

  // 如果播放器不可见且没有正在播放的曲目，不渲染任何内容
  if (!isPlayerVisible || !currentTrack) {
    return <PlaylistModal isOpen={showPlaylist} onClose={toggleShowPlaylist} />;
  }

  // 动画样式
  const getAnimationStyles = () => {
    if (!isAnimating || !clickPosition) {
      return {
        transform: "translateY(0)",
        opacity: 1,
      };
    }

    // 从点击位置开始的动画
    const windowHeight = window.innerHeight;
    const startY = clickPosition.y;
    const endY = windowHeight - 100; // 播放器位置
    const startX = clickPosition.x;
    const endX = window.innerWidth / 2;

    return {
      transform: `translate(${endX - startX}px, ${endY - startY}px)`,
      opacity: 1,
      transition: "transform 0.3s ease-out, opacity 0.3s ease-out",
    };
  };

  return (
    <>
      <div
        className="fixed bottom-0 left-0 right-0 z-50 px-4 pb-3"
        style={getAnimationStyles()}
      >
        {/* 玻璃态容器 */}
        <div
          className="max-w-5xl mx-auto rounded-2xl shadow-2xl overflow-hidden relative"
          style={{
            background: "linear-gradient(135deg, rgba(255, 255, 255, 0.15) 0%, rgba(255, 255, 255, 0.05) 100%)",
            backdropFilter: "blur(40px) saturate(150%)",
            WebkitBackdropFilter: "blur(40px) saturate(150%)",
            border: "1px solid rgba(255, 255, 255, 0.25)",
            boxShadow: "0 8px 32px rgba(0, 0, 0, 0.06), 0 0 0 1px rgba(255, 255, 255, 0.15) inset, 0 1px 0 rgba(255, 255, 255, 0.2) inset",
          }}
        >
          {/* 玻璃高光效果 */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: "linear-gradient(135deg, rgba(255, 255, 255, 0.25) 0%, transparent 50%, transparent 100%)",
            }}
          />

          {/* 内容区域 */}
          <div className="relative z-10">
            <div className="px-6 py-3">
              <div className="flex items-center gap-5">
                {/* 歌曲信息和封面 */}
                <div className="flex items-center gap-4 min-w-0">
                  <div
                    className={`relative w-14 h-14 rounded-xl overflow-hidden shadow-lg flex-shrink-0 transition-all duration-300 ${
                      isPlaying ? "scale-110 shadow-xl" : ""
                    }`}
                  >
                    <img
                      src={currentTrack.cover}
                      alt={currentTrack.name}
                      className="w-full h-full object-cover"
                    />
                    <div
                      className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent"
                    />
                  </div>

                  <div className={`min-w-0 transition-all duration-300 ${
                    isPlaying ? "translate-x-2" : ""
                  }`}>
                    <h4 className="text-gray-800 font-medium text-sm truncate">
                      {currentTrack.name}
                    </h4>
                    <p className="text-gray-500 text-xs truncate mt-0.5">
                      {currentTrack.artist}
                    </p>
                  </div>
                </div>

                {/* 播放控制 */}
                <div className="flex-1 flex flex-col items-center gap-3">
                  <div className="flex items-center gap-4">
                    <button
                      onClick={toggleShuffle}
                      className={`p-1.5 rounded-full transition-all duration-200 hover:scale-105 ${
                        isShuffle
                          ? "text-blue-500 bg-blue-500/10"
                          : "text-gray-400 hover:text-gray-600 hover:bg-gray-100"
                      }`}
                    >
                      <Shuffle className="w-4 h-4" />
                    </button>
                    <button
                      onClick={prev}
                      className="p-2 rounded-full text-gray-600 hover:text-gray-800 hover:bg-gray-100 transition-all duration-200 hover:scale-110"
                    >
                      <SkipBack className="w-5 h-5" />
                    </button>
                    <button
                      onClick={togglePlay}
                      className="p-3 rounded-full bg-gray-800 text-white shadow-md hover:bg-gray-700 hover:scale-105 transition-all duration-200 active:scale-95"
                    >
                      {isPlaying ? (
                        <Pause className="w-5 h-5 fill-current" />
                      ) : (
                        <Play className="w-5 h-5 fill-current ml-0.5" />
                      )}
                    </button>
                    <button
                      onClick={next}
                      className="p-2 rounded-full text-gray-600 hover:text-gray-800 hover:bg-gray-100 transition-all duration-200 hover:scale-110"
                    >
                      <SkipForward className="w-5 h-5" />
                    </button>
                    <button
                      onClick={toggleRepeat}
                      className={`p-1.5 rounded-full transition-all duration-200 hover:scale-105 ${
                        repeatMode !== "off"
                          ? "text-blue-500 bg-blue-500/10"
                          : "text-gray-400 hover:text-gray-600 hover:bg-gray-100"
                      }`}
                    >
                      {repeatMode === "one" ? (
                        <Repeat1 className="w-4 h-4" />
                      ) : (
                        <Repeat className="w-4 h-4" />
                      )}
                    </button>
                  </div>

                  {/* 进度条 */}
                  <div className="w-full max-w-md">
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-gray-400 w-10">
                        {formatTime(currentTime)}
                      </span>
                      <div
                        ref={progressRef}
                        onClick={handleProgressClick}
                        className="flex-1 h-1.5 bg-gray-200 rounded-full cursor-pointer relative group/progress"
                      >
                        <div
                          className="absolute inset-y-0 left-0 bg-gray-800 rounded-full transition-all duration-75"
                          style={{ width: `${progress}%` }}
                        />
                        <div
                          className="absolute top-1/2 -translate-y-1/2 w-3 h-3 bg-gray-800 rounded-full shadow opacity-0 group-hover/progress:opacity-100 transition-opacity"
                          style={{ left: `calc(${progress}% - 6px)` }}
                        />
                      </div>
                      <span className="text-xs text-gray-400 w-10">
                        {formatTime(duration || 0)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* 底部控制 */}
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={toggleMute}
                        className="p-1.5 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-all duration-200"
                      >
                        {isMuted || volume === 0 ? (
                          <VolumeX className="w-4.5 h-4.5" />
                        ) : (
                          <Volume2 className="w-4.5 h-4.5" />
                        )}
                      </button>
                      <input
                        type="range"
                        min="0"
                        max="1"
                        step="0.01"
                        value={isMuted ? 0 : volume}
                        onChange={(e) => setVolume(parseFloat(e.target.value))}
                        className="w-20 h-1 bg-gray-200 rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:bg-gray-800 [&::-webkit-slider-thumb]:rounded-full"
                      />
                    </div>

                    <div className="h-6 w-px bg-gray-200" />

                    <div className="flex items-center gap-1">
                      <button className="p-1.5 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-all duration-200">
                        <Download className="w-4.5 h-4.5" />
                      </button>
                      <button
                        onClick={toggleShowPlaylist}
                        className="p-1.5 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-all duration-200"
                      >
                        <ListMusic className="w-4.5 h-4.5" />
                      </button>
                      <button className="p-1.5 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-all duration-200">
                        <Share2 className="w-4.5 h-4.5" />
                      </button>
                      <button className="p-1.5 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-all duration-200">
                        <Settings className="w-4.5 h-4.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <PlaylistModal isOpen={showPlaylist} onClose={toggleShowPlaylist} />
    </>
  );
}
