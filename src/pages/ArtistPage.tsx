import { useParams, Link } from "react-router-dom";
import { Play, Heart, Users, Youtube } from "lucide-react";
import { mockArtists } from "@/mocks";
import { usePlayerStore, useUserStore, useAlbumStore } from "@/stores";

export function ArtistPage() {
  const { id } = useParams<{ id: string }>();
  const { playAll } = usePlayerStore();
  const { isArtistFavorite, addFavoriteArtist, removeFavoriteArtist } = useUserStore();
  const { albums, tracks } = useAlbumStore();

  // 先从 mockArtists 找基础信息
  const mockArtist = mockArtists.find((a) => a.id === id);
  
  // 然后从后台数据中找到这个艺人的专辑
  const artistAlbums = albums.filter(a => a.artistId === id);
  const artistTracks = tracks.filter(t => t.artistId === id);
  
  // 结合两者
  const artist = mockArtist ? {
    ...mockArtist,
    albums: artistAlbums.length > 0 ? artistAlbums : mockArtist.albums,
  } : null;

  if (!artist) {
    return (
      <div className="pt-24 pb-24 px-6 max-w-[1800px] mx-auto">
        <div className="text-center py-20">
          <h2 className="text-xl font-bold text-surface-900 mb-4">艺人未找到</h2>
          <Link to="/" className="text-primary-500 hover:underline">
            返回首页
          </Link>
        </div>
      </div>
    );
  }

  const isFavorite = isArtistFavorite(artist.id);
  // 用后台的 tracks，如果没有就用 mock 的
  const allTracks = artistTracks.length > 0 ? artistTracks : artist.albums.flatMap((a) => a.tracks);

  const formatFans = (count: number) => {
    if (count >= 1000000) {
      return `${(count / 1000000).toFixed(1)}M`;
    }
    if (count >= 1000) {
      return `${(count / 1000).toFixed(0)}K`;
    }
    return count.toString();
  };

  const handleToggleFavorite = () => {
    if (isFavorite) {
      removeFavoriteArtist(artist.id);
    } else {
      addFavoriteArtist(artist.id);
    }
  };

  return (
    <div className="pt-24 pb-24 px-6 max-w-[1800px] mx-auto">
      <div className="relative rounded-2xl overflow-hidden mb-8">
        <div className="absolute inset-0 bg-gradient-to-r from-primary-950/90 to-surface-950/80" />
        <div className="relative p-8 flex items-center gap-8">
          <img
            src={artist.avatar}
            alt={artist.name}
            className="w-40 h-40 rounded-full object-cover border-4 border-white/20 shadow-2xl"
          />
          <div className="text-white">
            <h1 className="text-4xl font-bold mb-2">{artist.name}</h1>
            <p className="text-white/70 mb-4 max-w-xl">{artist.bio}</p>
            <div className="flex items-center gap-6 mb-6">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-primary-300" />
                <span className="font-semibold">{formatFans(artist.fans)}</span>
                <span className="text-white/60">粉丝</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-semibold">{artist.albums.length}</span>
                <span className="text-white/60">专辑</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-semibold">{allTracks.length}</span>
                <span className="text-white/60">歌曲</span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => playAll(allTracks)}
                className="btn bg-white text-primary-950 hover:bg-primary-50 gap-2"
              >
                <Play className="w-4 h-4" />
                播放全部
              </button>
              <button
                onClick={handleToggleFavorite}
                className={`btn border-2 border-white/30 text-white hover:bg-white/10 gap-2 ${
                  isFavorite ? "border-red-400 text-red-300" : ""
                }`}
              >
                <Heart className={`w-4 h-4 ${isFavorite ? "fill-current" : ""}`} />
                {isFavorite ? "已关注" : "关注"}
              </button>
            </div>
          </div>
        </div>
      </div>

      <section className="mb-8">
        <h2 className="text-xl font-bold text-surface-900 mb-4">专辑</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {artist.albums.map((album) => (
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
                  <div className="p-3 rounded-full bg-primary-400 text-white shadow-lg">
                    <Play className="w-5 h-5" />
                  </div>
                </div>
              </div>
              <h3 className="font-medium text-sm text-surface-900 truncate">
                {album.name}
              </h3>
              <p className="text-xs text-surface-500 mt-0.5">{album.releaseDate}</p>
            </Link>
          ))}
        </div>
      </section>

      {artist.mvs.length > 0 && (
        <section>
          <h2 className="text-xl font-bold text-surface-900 mb-4">MV</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {artist.mvs.map((mv) => (
              <div key={mv.id} className="group card-interactive overflow-hidden">
                <div className="relative aspect-video">
                  <img
                    src={mv.cover}
                    alt={mv.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                    <div className="p-4 rounded-full bg-white/20 backdrop-blur-sm group-hover:bg-primary-400 transition-colors">
                      <Youtube className="w-8 h-8 text-white" />
                    </div>
                  </div>
                </div>
                <div className="p-3">
                  <h3 className="font-medium text-sm text-surface-900">
                    {mv.title}
                  </h3>
                  <p className="text-xs text-surface-500 mt-0.5">
                    {formatFans(mv.views)} 次播放
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
