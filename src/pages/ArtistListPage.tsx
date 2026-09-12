import { Link } from "react-router-dom";
import { Users } from "lucide-react";
import { mockArtists } from "@/mocks";
import { useAlbumStore } from "@/stores";

export function ArtistListPage() {
  const { getPublicAlbums } = useAlbumStore();

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <Users className="w-6 h-6 text-primary-500" />
        <h1 className="text-2xl font-bold text-surface-900">艺人</h1>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {mockArtists.map((artist) => {
          const albumCount = getPublicAlbums().filter(
            (a) => a.artistId === artist.id
          ).length;

          return (
            <Link
              key={artist.id}
              to={`/artist/${artist.id}`}
              className="group flex flex-col items-center p-4 bg-white rounded-xl shadow-card hover:shadow-lg transition-shadow"
            >
              <img
                src={artist.avatar}
                alt={artist.name}
                className="w-24 h-24 rounded-full object-cover mb-3 group-hover:scale-105 transition-transform"
              />
              <p className="font-medium text-sm text-surface-900">
                {artist.name}
              </p>
              <p className="text-xs text-surface-500 mt-0.5">
                {albumCount} 张专辑 · {artist.fans.toLocaleString()} 粉丝
              </p>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
