import { useParams, Link } from "react-router-dom";
import { Play, Pause, Heart, Download, Share2, Clock } from "lucide-react";
import { usePlayerStore, useUserStore, useAlbumStore } from "@/stores";

export function AlbumDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { play, playAll, currentTrack, isPlaying } = usePlayerStore();
  const { isAlbumFavorite, addFavoriteAlbum, removeFavoriteAlbum } = useUserStore();
  const { albums, tracks: allTracks } = useAlbumStore();

  const album = albums.find((a) => a.id === id);
  const albumTracks = allTracks.filter((t) => t.albumId === id);

  console.log("AlbumDetailPage:");
  console.log("Album ID:", id);
  console.log("Album:", album);
  console.log("All tracks:", allTracks);
  console.log("Album tracks:", albumTracks);

  if (!album) {
    return (
      <div className="p-6 text-center">
        <h2 className="text-xl font-bold text-surface-900">专辑未找到</h2>
        <Link to="/" className="text-primary-500 hover:underline mt-2 block">
          返回首页
        </Link>
      </div>
    );
  }

  const isFavorite = isAlbumFavorite(album.id);
  const totalDuration = albumTracks.reduce((acc, t) => acc + t.duration, 0);

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const handleToggleFavorite = () => {
    if (isFavorite) {
      removeFavoriteAlbum(album.id);
    } else {
      addFavoriteAlbum(album.id);
    }
  };

  return (
    <div className="p-6">
      <div className="flex gap-8 mb-8">
        <div className="flex-shrink-0">
          <img
            src={album.cover}
            alt={album.name}
            className="w-56 h-56 rounded-xl object-cover shadow-2xl"
          />
        </div>
        <div className="flex-1">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary-100 text-primary-600 text-xs font-medium mb-3">
            {album.type === "full" ? "正规专辑" : album.type === "mini" ? "迷你专辑" : "单曲"}
          </div>
          <h1 className="text-3xl font-bold text-surface-900 mb-2">{album.name}</h1>
          <Link
            to={`/artist/${album.artistId}`}
            className="text-lg text-primary-500 hover:underline"
          >
            {album.artist}
          </Link>
          <div className="flex items-center gap-4 mt-4 text-sm text-surface-500">
            <span>{albumTracks.length} 首歌曲</span>
            <span>•</span>
            <span>总时长 {formatDuration(totalDuration)}</span>
            <span>•</span>
            <span>发行日期 {album.releaseDate}</span>
          </div>
          {album.description && (
            <p className="mt-4 text-surface-600 text-sm leading-relaxed">
              {album.description}
            </p>
          )}
          <div className="flex items-center gap-3 mt-6">
            <button
              onClick={() => {
                console.log("Play all clicked, tracks:", albumTracks);
                playAll(albumTracks);
              }}
              className="btn-primary gap-2"
            >
              <Play className="w-4 h-4" />
              播放全部
            </button>
            <button
              onClick={handleToggleFavorite}
              className={`btn-secondary gap-2 ${isFavorite ? "text-red-500 border-red-300" : ""}`}
            >
              <Heart className={`w-4 h-4 ${isFavorite ? "fill-current" : ""}`} />
              {isFavorite ? "已收藏" : "收藏"}
            </button>
            <button className="btn-ghost gap-2">
              <Download className="w-4 h-4" />
              下载
            </button>
            <button className="btn-ghost gap-2">
              <Share2 className="w-4 h-4" />
              分享
            </button>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-card overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-surface-200">
              <th className="w-12 px-4 py-3 text-left text-xs font-medium text-surface-500">
                #
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-surface-500">
                歌曲
              </th>
              <th className="w-32 px-4 py-3 text-right text-xs font-medium text-surface-500">
                <Clock className="w-4 h-4 inline" />
              </th>
              <th className="w-32 px-4 py-3 text-center text-xs font-medium text-surface-500">
                操作
              </th>
            </tr>
          </thead>
          <tbody>
            {albumTracks.map((track, index) => (
              <tr
                key={track.id}
                className={`border-b border-surface-100 hover:bg-surface-50 transition-colors ${
                  currentTrack?.id === track.id ? "bg-primary-50" : ""
                }`}
              >
                <td className="px-4 py-3 text-sm text-surface-500">
                  {currentTrack?.id === track.id && isPlaying ? (
                    <Pause className="w-3.5 h-3.5 text-primary-500" />
                  ) : (
                    index + 1
                  )}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <img
                      src={track.cover}
                      alt={track.name}
                      className="w-10 h-10 rounded object-cover"
                    />
                    <div>
                      <p
                        className={`text-sm font-medium ${
                          currentTrack?.id === track.id
                            ? "text-primary-500"
                            : "text-surface-900"
                        }`}
                      >
                        {track.name}
                      </p>
                      <p className="text-xs text-surface-500">{track.artist}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-right text-sm text-surface-500">
                  {formatDuration(track.duration)}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-center gap-2">
                    <button
                      onClick={() => {
                        console.log("Play track clicked:", track);
                        play(track);
                      }}
                      className="p-1.5 rounded-lg text-surface-400 hover:text-primary-500 hover:bg-primary-50 transition-colors"
                    >
                      <Play className="w-4 h-4" />
                    </button>
                    <button className="p-1.5 rounded-lg text-surface-400 hover:text-red-500 hover:bg-red-50 transition-colors">
                      <Heart className="w-4 h-4" />
                    </button>
                    <button className="p-1.5 rounded-lg text-surface-400 hover:text-surface-600 hover:bg-surface-100 transition-colors">
                      <Download className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
