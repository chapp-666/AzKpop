import { Link } from "react-router-dom";
import { Play, Shuffle, ArrowRight } from "lucide-react";
import { mockArtists } from "@/mocks";
import { usePlayerStore, useAlbumStore } from "@/stores";

const featuredArtists = ["aespa"];

export function ArtistZones() {
  return (
    <section className="mt-8 space-y-8">
      <h2 className="text-xl font-bold text-surface-900">艺人专区</h2>

      {mockArtists
        .filter((artist) => featuredArtists.includes(artist.name))
        .map((artist) => (
          <ArtistZone key={artist.id} artist={artist} />
        ))}
    </section>
  );
}

interface ArtistZoneProps {
  artist: {
    id: string;
    name: string;
    avatar: string;
    albums: Array<{
      id: string;
      name: string;
      cover: string;
      artist: string;
    }>;
  };
}

function ArtistZone({ artist }: ArtistZoneProps) {
  const { playAll } = usePlayerStore();
  const { getPublicAlbums, tracks } = useAlbumStore();

  // 只获取公开的专辑
  const artistAlbums = getPublicAlbums().filter((a) => a.artistId === artist.id);
  
  // 需要重新构建专辑的tracks
  const albumsWithTracks = artistAlbums.map((album) => ({
    ...album,
    tracks: tracks.filter((t) => t.albumId === album.id),
  }));
  
  const allTracks = albumsWithTracks.flatMap((a) => a.tracks);

  const handleShufflePlay = () => {
    if (allTracks.length > 0) {
      const shuffled = [...allTracks].sort(() => Math.random() - 0.5);
      playAll(shuffled);
    }
  };

  return (
    <div className="bg-white rounded-xl p-6 shadow-card">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-4">
          <img
            src={artist.avatar}
            alt={artist.name}
            className="w-12 h-12 rounded-full object-cover border-2 border-primary-200"
          />
          <h3 className="text-lg font-bold text-surface-900">{artist.name}</h3>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleShufflePlay}
            className="btn-secondary gap-1.5 text-xs"
          >
            <Shuffle className="w-3.5 h-3.5" />
            随机播放
          </button>
          <Link
            to={`/artist/${artist.id}`}
            className="flex items-center gap-1 text-sm text-primary-500 hover:text-primary-600 font-medium"
          >
            查看全部
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-3 lg:grid-cols-6 gap-4">
        {artistAlbums.slice(0, 6).map((album) => (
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
    </div>
  );
}
