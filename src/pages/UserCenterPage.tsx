import { Link, useNavigate } from "react-router-dom";
import { Music, Disc, Users, Crown, LogOut, LogIn } from "lucide-react";
import { useState } from "react";
import { useUserStore, useAlbumStore } from "@/stores";

export function UserCenterPage() {
  const { user, logout } = useUserStore();
  const { tracks: allTracks, albums: allAlbums } = useAlbumStore();
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    await logout();
    setLoggingOut(false);
    navigate("/");
  };

  if (!user) {
    return (
      <div className="p-6 text-center max-w-md mx-auto pt-20">
        <div className="bg-white rounded-xl shadow-card p-8">
          <LogIn className="w-12 h-12 text-primary-400 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-surface-900 mb-2">请先登录</h2>
          <p className="text-surface-500 text-sm mb-6">
            登录后可查看收藏的歌曲、专辑和关注的艺人
          </p>
          <a
            href="/login"
            className="btn-primary inline-flex items-center gap-2"
          >
            <LogIn className="w-4 h-4" />
            前往登录
          </a>
        </div>
      </div>
    );
  }

  const favoriteTracks = allTracks.filter((t) =>
    user.favorites.tracks.includes(t.id)
  );
  const favoriteAlbums = allAlbums.filter((a) =>
    user.favorites.albums.includes(a.id)
  );

  return (
    <div className="p-6">
      <div className="bg-white rounded-xl shadow-card p-6 mb-8">
        <div className="flex items-start gap-6">
          <div className="w-24 h-24 rounded-full object-cover border-4 border-primary-200 bg-surface-100 flex items-center justify-center overflow-hidden flex-shrink-0">
            {user.avatar ? (
              <img
                src={user.avatar}
                alt={user.nickname}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-3xl font-bold text-primary-400">
                {user.nickname.charAt(0)}
              </span>
            )}
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-2xl font-bold text-surface-900">
                {user.nickname}
              </h1>
              {user.isMember && (
                <span className="px-2 py-1 text-xs bg-gradient-to-r from-yellow-400 to-orange-500 text-white rounded-full font-medium flex items-center gap-1">
                  <Crown className="w-3 h-3" />
                  {user.memberLevel === "premium" ? "高级会员" : "会员"}
                </span>
              )}
            </div>
            <p className="text-surface-500 text-sm mb-3">UID: {user.uid}</p>
            <div className="flex flex-wrap gap-2">
              {user.tags.map((tag) => (
                <span key={tag} className="tag-primary">
                  {tag}
                </span>
              ))}
            </div>
          </div>
          {/* 退出登录按钮 */}
          <button
            onClick={handleLogout}
            disabled={loggingOut}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-red-500 hover:bg-red-50 border border-red-200 transition-colors disabled:opacity-50"
          >
            <LogOut className="w-4 h-4" />
            {loggingOut ? "退出中..." : "退出登录"}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4 mb-8">
        <div className="bg-white rounded-xl shadow-card p-4 text-center">
          <Music className="w-8 h-8 text-primary-400 mx-auto mb-2" />
          <p className="text-2xl font-bold text-surface-900">
            {favoriteTracks.length}
          </p>
          <p className="text-sm text-surface-500">收藏歌曲</p>
        </div>
        <div className="bg-white rounded-xl shadow-card p-4 text-center">
          <Disc className="w-8 h-8 text-primary-400 mx-auto mb-2" />
          <p className="text-2xl font-bold text-surface-900">
            {favoriteAlbums.length}
          </p>
          <p className="text-sm text-surface-500">收藏专辑</p>
        </div>
        <div className="bg-white rounded-xl shadow-card p-4 text-center">
          <Users className="w-8 h-8 text-primary-400 mx-auto mb-2" />
          <p className="text-2xl font-bold text-surface-900">
            {user.favorites.artists.length}
          </p>
          <p className="text-sm text-surface-500">关注艺人</p>
        </div>
      </div>

      <section className="mb-8">
        <h2 className="text-xl font-bold text-surface-900 mb-4">收藏的歌曲</h2>
        {favoriteTracks.length === 0 ? (
          <div className="bg-white rounded-xl shadow-card p-8 text-center text-surface-500">
            暂无收藏的歌曲
          </div>
        ) : (
          <div className="bg-white rounded-xl shadow-card overflow-hidden">
            {favoriteTracks.map((track, index) => (
              <div
                key={track.id}
                className="flex items-center gap-4 p-4 border-b border-surface-100 last:border-0"
              >
                <span className="text-surface-400 w-6 text-right">
                  {index + 1}
                </span>
                <img
                  src={track.cover}
                  alt={track.name}
                  className="w-12 h-12 rounded object-cover"
                />
                <div className="flex-1">
                  <p className="font-medium text-surface-900">{track.name}</p>
                  <p className="text-sm text-surface-500">{track.artist}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="mb-8">
        <h2 className="text-xl font-bold text-surface-900 mb-4">收藏的专辑</h2>
        {favoriteAlbums.length === 0 ? (
          <div className="bg-white rounded-xl shadow-card p-8 text-center text-surface-500">
            暂无收藏的专辑
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {favoriteAlbums.map((album) => (
              <Link
                key={album.id}
                to={`/album/${album.id}`}
                className="group card-interactive p-3"
              >
                <div className="aspect-square rounded-lg overflow-hidden mb-3">
                  <img
                    src={album.cover}
                    alt={album.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                  />
                </div>
                <h3 className="font-medium text-sm text-surface-900 truncate">
                  {album.name}
                </h3>
                <p className="text-xs text-surface-500">{album.artist}</p>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
