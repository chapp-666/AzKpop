import { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useAlbumStore } from "@/stores";

export function AnnouncementBanner() {
  const { announcements, albums } = useAlbumStore();
  const [currentIndex, setCurrentIndex] = useState(0);

  // 过滤掉 albumId 不存在的轮播图（避免点击后"专辑未找到"）
  const validAnnouncements = useMemo(() => {
    return announcements.filter((ann) =>
      albums.some((a) => a.id === ann.albumId)
    );
  }, [announcements, albums]);

  // 当有效轮播图数量变化时，重置索引
  useEffect(() => {
    if (currentIndex >= validAnnouncements.length) {
      setCurrentIndex(0);
    }
  }, [validAnnouncements.length, currentIndex]);

  useEffect(() => {
    if (validAnnouncements.length === 0) return;

    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % validAnnouncements.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [validAnnouncements.length]);

  const goToPrev = () => {
    if (validAnnouncements.length === 0) return;
    setCurrentIndex(
      (prev) => (prev - 1 + validAnnouncements.length) % validAnnouncements.length
    );
  };

  const goToNext = () => {
    if (validAnnouncements.length === 0) return;
    setCurrentIndex((prev) => (prev + 1) % validAnnouncements.length);
  };

  if (validAnnouncements.length === 0) {
    return (
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-primary-950 to-surface-950 min-h-[200px] flex items-center justify-center">
        <div className="text-center text-white/60">
          <p className="text-lg">暂无专辑公告</p>
        </div>
      </section>
    );
  }

  const current = validAnnouncements[currentIndex];

  return (
    <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-primary-950 to-surface-950">
      <div className="absolute inset-0 opacity-20">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_50%,rgba(79,195,247,0.3),transparent_50%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_50%,rgba(41,182,246,0.2),transparent_50%)]" />
      </div>

      <div className="relative flex items-center min-h-[280px] p-8">
        <button
          onClick={goToPrev}
          className="absolute left-4 z-10 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>

        <div className="flex-1 flex items-center gap-8 px-12">
          <Link
            to={`/album/${current.albumId}`}
            className="flex-shrink-0 group"
          >
            <img
              src={current.cover}
              alt={current.albumName}
              className="w-48 h-48 rounded-xl object-cover shadow-2xl group-hover:scale-105 transition-transform duration-300"
            />
          </Link>

          <div className="flex-1 text-white">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary-400/20 text-primary-300 text-xs font-medium mb-4">
              <span className="w-2 h-2 rounded-full bg-primary-400 animate-pulse" />
              新专辑回归
            </div>
            <h2 className="text-3xl font-bold mb-2">{current.title}</h2>
            <p className="text-xl text-white/80 mb-1">{current.albumName}</p>
            <p className="text-white/60 mb-4">{current.artist}</p>
            <div className="flex items-center gap-4">
              <Link
                to={`/album/${current.albumId}`}
                className="btn bg-white text-primary-950 hover:bg-primary-50"
              >
                立即查看
              </Link>
              <span className="text-sm text-white/50">
                发布日期: {current.releaseDate}
              </span>
            </div>
          </div>
        </div>

        <button
          onClick={goToNext}
          className="absolute right-4 z-10 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
        >
          <ChevronRight className="w-6 h-6" />
        </button>
      </div>

      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2">
        {validAnnouncements.map((_, index) => (
          <button
            key={index}
            onClick={() => setCurrentIndex(index)}
            className={`w-2 h-2 rounded-full transition-all ${
              index === currentIndex
                ? "w-6 bg-primary-300"
                : "bg-white/30 hover:bg-white/50"
            }`}
          />
        ))}
      </div>
    </section>
  );
}
