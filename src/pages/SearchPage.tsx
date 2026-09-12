import { useState, useMemo, useEffect } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { Search, Play, Music, Disc, User as UserIcon } from "lucide-react";
import { useAlbumStore, usePlayerStore } from "@/stores";
import { mockArtists } from "@/mocks";
import type { Track, Album, Artist } from "@/types";

type SearchResultType = "all" | "tracks" | "albums" | "artists";

interface SearchResult {
  tracks: Track[];
  albums: Album[];
  artists: Artist[];
}

export function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get("q") || "";
  const [inputValue, setInputValue] = useState(query);
  const [activeTab, setActiveTab] = useState<SearchResultType>("all");

  const { tracks, getPublicAlbums } = useAlbumStore();
  const { play } = usePlayerStore();

  useEffect(() => {
    setInputValue(query);
  }, [query]);

  const results: SearchResult = useMemo(() => {
    if (!query.trim()) return { tracks: [], albums: [], artists: [] };
    const q = query.toLowerCase();
    return {
      tracks: tracks.filter(
        (t) =>
          t.name.toLowerCase().includes(q) ||
          t.artist.toLowerCase().includes(q) ||
          t.albumName.toLowerCase().includes(q)
      ),
      albums: getPublicAlbums().filter(
        (a) =>
          a.name.toLowerCase().includes(q) ||
          a.artist.toLowerCase().includes(q)
      ),
      artists: mockArtists.filter(
        (a) =>
          a.name.toLowerCase().includes(q) ||
          (a.bio && a.bio.toLowerCase().includes(q))
      ),
    };
  }, [query, tracks, getPublicAlbums]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchParams(inputValue.trim() ? { q: inputValue.trim() } : {});
  };

  const totalResults =
    results.tracks.length + results.albums.length + results.artists.length;

  return (
    <div className="p-6 max-w-6xl mx-auto">
      {/* 搜索框 */}
      <form onSubmit={handleSearch} className="relative mb-6">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-surface-400" />
        <input
          type="text"
          placeholder="搜索歌曲、艺人、专辑..."
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          autoFocus
          className="w-full pl-12 pr-4 py-3 rounded-xl bg-white border border-surface-200 text-surface-900 placeholder:text-surface-400 focus:outline-none focus:ring-2 focus:ring-primary-300 focus:border-primary-300 transition-all shadow-sm"
        />
      </form>

      {query.trim() === "" ? (
        <div className="text-center py-20 text-surface-400">
          <Search className="w-16 h-16 mx-auto mb-4 text-surface-200" />
          <p className="text-lg">输入关键词搜索你喜欢的音乐</p>
        </div>
      ) : totalResults === 0 ? (
        <div className="text-center py-20 text-surface-400">
          <Search className="w-16 h-16 mx-auto mb-4 text-surface-200" />
          <p className="text-lg">
            未找到与"{query}"相关的结果
          </p>
          <p className="text-sm mt-2">试试其他关键词吧</p>
        </div>
      ) : (
        <>
          {/* 结果统计 */}
          <p className="text-sm text-surface-500 mb-4">
            找到 {totalResults} 个与"{query}"相关的结果
          </p>

          {/* 分类标签 */}
          <div className="flex gap-1 mb-6 bg-surface-100 p-1 rounded-lg w-fit">
            {([
              { key: "all", label: "全部", count: totalResults },
              { key: "tracks", label: "歌曲", count: results.tracks.length },
              { key: "albums", label: "专辑", count: results.albums.length },
              { key: "artists", label: "艺人", count: results.artists.length },
            ] as const).map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  activeTab === tab.key
                    ? "bg-white text-primary-500 shadow-sm"
                    : "text-surface-500 hover:text-surface-700"
                }`}
              >
                {tab.label} ({tab.count})
              </button>
            ))}
          </div>

          {/* 搜索结果 */}
          <div className="space-y-8">
            {/* 歌曲结果 */}
            {(activeTab === "all" || activeTab === "tracks") &&
              results.tracks.length > 0 && (
                <section>
                  <h2 className="text-lg font-bold text-surface-900 mb-4 flex items-center gap-2">
                    <Music className="w-5 h-5 text-primary-500" />
                    歌曲
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {results.tracks.map((track) => (
                      <div
                        key={track.id}
                        className="flex items-center gap-3 p-3 bg-white rounded-xl shadow-card hover:shadow-lg transition-shadow group"
                      >
                        <div className="relative w-12 h-12 rounded-lg overflow-hidden flex-shrink-0">
                          <img
                            src={track.cover}
                            alt={track.name}
                            className="w-full h-full object-cover"
                          />
                          <button
                            onClick={() => play(track)}
                            className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity"
                          >
                            <Play className="w-5 h-5 text-white fill-white" />
                          </button>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm text-surface-900 truncate">
                            {track.name}
                          </p>
                          <p className="text-xs text-surface-500 truncate">
                            {track.artist} - {track.albumName}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

            {/* 专辑结果 */}
            {(activeTab === "all" || activeTab === "albums") &&
              results.albums.length > 0 && (
                <section>
                  <h2 className="text-lg font-bold text-surface-900 mb-4 flex items-center gap-2">
                    <Disc className="w-5 h-5 text-primary-500" />
                    专辑
                  </h2>
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                    {results.albums.map((album) => (
                      <Link
                        key={album.id}
                        to={`/album/${album.id}`}
                        className="group card-interactive p-3"
                      >
                        <div className="relative aspect-square rounded-lg overflow-hidden mb-3">
                          <img
                            src={album.cover}
                            alt={album.name}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <div className="p-2.5 rounded-full bg-primary-400 text-white shadow-lg">
                              <Play className="w-5 h-5" />
                            </div>
                          </div>
                        </div>
                        <h4 className="font-medium text-sm text-surface-900 truncate">
                          {album.name}
                        </h4>
                        <p className="text-xs text-surface-500 truncate mt-0.5">
                          {album.artist}
                        </p>
                      </Link>
                    ))}
                  </div>
                </section>
              )}

            {/* 艺人结果 */}
            {(activeTab === "all" || activeTab === "artists") &&
              results.artists.length > 0 && (
                <section>
                  <h2 className="text-lg font-bold text-surface-900 mb-4 flex items-center gap-2">
                    <UserIcon className="w-5 h-5 text-primary-500" />
                    艺人
                  </h2>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {results.artists.map((artist) => (
                      <Link
                        key={artist.id}
                        to={`/artist/${artist.id}`}
                        className="group flex flex-col items-center p-4 bg-white rounded-xl shadow-card hover:shadow-lg transition-shadow"
                      >
                        <img
                          src={artist.avatar}
                          alt={artist.name}
                          className="w-20 h-20 rounded-full object-cover mb-3 group-hover:scale-105 transition-transform"
                        />
                        <p className="font-medium text-sm text-surface-900">
                          {artist.name}
                        </p>
                        <p className="text-xs text-surface-500 mt-0.5">
                          {artist.albums?.length || 0} 张专辑
                        </p>
                      </Link>
                    ))}
                  </div>
                </section>
              )}
          </div>
        </>
      )}
    </div>
  );
}
