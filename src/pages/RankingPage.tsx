import { useAlbumStore, usePlayerStore } from "@/stores";
import { Play, Pause, Music } from "lucide-react";
import { Track } from "@/types";

export function RankingPage() {
  const { tracks, albums } = useAlbumStore();
  const { play, currentTrack, isPlaying } = usePlayerStore();

  // 简单的排序，按专辑流行度或随机
  const sortedTracks = [...tracks].sort((a, b) => {
    const albumA = albums.find(al => al.id === a.albumId);
    const albumB = albums.find(al => al.id === b.albumId);
    return (albumB?.popularity || 0) - (albumA?.popularity || 0);
  }).slice(0, 50); // 显示前50首

  const handlePlayTrack = (track: Track) => {
    play(track);
  };

  return (
    <div className="pt-24 pb-24 px-6 max-w-[1800px] mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-surface-900 mb-2">排行榜</h1>
        <p className="text-surface-500">发现最热门的音乐</p>
      </div>

      {sortedTracks.length === 0 ? (
        <div className="text-center py-20">
          <div className="text-surface-300 mb-4">
            <div className="w-16 h-16 mx-auto rounded-full bg-surface-100 flex items-center justify-center mb-4">
              <Music className="w-8 h-8" />
            </div>
          </div>
          <p className="text-surface-500">暂无歌曲</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-surface-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-surface-50 border-b border-surface-200">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-medium text-surface-500 uppercase tracking-wider">
                    排名
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-surface-500 uppercase tracking-wider">
                    歌曲
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-surface-500 uppercase tracking-wider hidden md:table-cell">
                    专辑
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-surface-500 uppercase tracking-wider hidden sm:table-cell">
                    艺人
                  </th>
                  <th className="px-6 py-4 text-right text-xs font-medium text-surface-500 uppercase tracking-wider">
                    播放
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-surface-100">
                {sortedTracks.map((track, index) => {
                  const album = albums.find(al => al.id === track.albumId);
                  const isCurrentTrack = currentTrack?.id === track.id;
                  
                  return (
                    <tr
                      key={track.id}
                      className={`hover:bg-surface-50 transition-colors ${
                        isCurrentTrack ? "bg-primary-50" : ""
                      }`}
                    >
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`text-lg font-bold ${
                          index < 3 
                            ? index === 0 
                              ? "text-yellow-500" 
                              : index === 1 
                                ? "text-gray-400" 
                                : "text-amber-600" 
                            : "text-surface-400"
                        }`}>
                          {index + 1}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 rounded-lg overflow-hidden flex-shrink-0">
                            <img
                              src={track.cover}
                              alt={track.name}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="min-w-0">
                            <div className={`text-sm font-medium truncate ${
                              isCurrentTrack ? "text-primary-500" : "text-surface-900"
                            }`}>
                              {track.name}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-surface-500 hidden md:table-cell">
                        {album?.name || "-"}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-surface-500 hidden sm:table-cell">
                        {track.artist}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right">
                        <button
                          onClick={() => handlePlayTrack(track)}
                          className={`p-2 rounded-full transition-all ${
                            isCurrentTrack && isPlaying
                              ? "bg-primary-500 text-white"
                              : "text-surface-400 hover:bg-surface-100 hover:text-surface-600"
                          }`}
                        >
                          {isCurrentTrack && isPlaying ? (
                            <Pause className="w-4 h-4" />
                          ) : (
                            <Play className="w-4 h-4" />
                          )}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
