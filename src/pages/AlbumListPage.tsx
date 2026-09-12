import { Link } from "react-router-dom";
import { useAlbumStore } from "@/stores";
import { Play, Calendar } from "lucide-react";

export function AlbumListPage() {
  const { albums, getSortedAlbums } = useAlbumStore();
  const sortedAlbums = getSortedAlbums();

  return (
    <div className="pt-24 pb-24 px-6 max-w-[1800px] mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-surface-900 mb-2">专辑库</h1>
        <p className="text-surface-500">发现所有精彩专辑</p>
      </div>

      {sortedAlbums.length === 0 ? (
        <div className="text-center py-20">
          <div className="text-surface-300 mb-4">
            <div className="w-16 h-16 mx-auto rounded-full bg-surface-100 flex items-center justify-center mb-4">
              <Calendar className="w-8 h-8" />
            </div>
          </div>
          <p className="text-surface-500">暂无专辑</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-6">
          {sortedAlbums.map((album) => (
            <Link
              key={album.id}
              to={`/album/${album.id}`}
              className="group"
            >
              <div className="relative aspect-square rounded-xl overflow-hidden mb-3 shadow-md group-hover:shadow-xl transition-shadow">
                <img
                  src={album.cover}
                  alt={album.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <div className="p-3 rounded-full bg-primary-400 text-white shadow-lg">
                    <Play className="w-5 h-5 fill-current ml-0.5" />
                  </div>
                </div>
              </div>
              <h3 className="font-medium text-surface-900 truncate group-hover:text-primary-500 transition-colors">
                {album.name}
              </h3>
              <p className="text-sm text-surface-500 truncate">{album.artist}</p>
              <p className="text-xs text-surface-400 mt-1">{album.releaseDate}</p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
