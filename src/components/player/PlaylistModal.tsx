import { X, Play, Trash2 } from "lucide-react";
import { usePlayerStore } from "@/stores";

interface PlaylistModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function PlaylistModal({ isOpen, onClose }: PlaylistModalProps) {
  const { playlist, currentTrack, play, removeFromPlaylist, clearPlaylist } =
    usePlayerStore();

  if (!isOpen) return null;

  return (
    <div
      className="fixed bottom-24 right-4 z-50 w-80 rounded-2xl shadow-2xl overflow-hidden animate-slide-up"
      style={{
        background: "linear-gradient(135deg, rgba(255, 255, 255, 0.15) 0%, rgba(255, 255, 255, 0.05) 100%)",
        backdropFilter: "blur(40px) saturate(150%)",
        WebkitBackdropFilter: "blur(40px) saturate(150%)",
        border: "1px solid rgba(255, 255, 255, 0.25)",
        boxShadow: "0 8px 32px rgba(0, 0, 0, 0.06), 0 0 0 1px rgba(255, 255, 255, 0.15) inset, 0 1px 0 rgba(255, 255, 255, 0.2) inset",
      }}
    >
      <div className="flex items-center justify-between p-3 border-b border-white/20">
        <h3 className="text-gray-800 font-medium text-sm">
          播放列表 ({playlist.length})
        </h3>
        <div className="flex items-center gap-2">
          <button
            onClick={clearPlaylist}
            className="p-1 rounded text-gray-500 hover:text-gray-800 hover:bg-white/30 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
          <button
            onClick={onClose}
            className="p-1 rounded text-gray-500 hover:text-gray-800 hover:bg-white/30 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
      <div className="max-h-64 overflow-y-auto scrollbar-hide">
        {playlist.length === 0 ? (
          <div className="p-4 text-center text-gray-400 text-sm">
            播放列表为空
          </div>
        ) : (
          playlist.map((track, index) => (
            <div
              key={track.id}
              className={`flex items-center gap-3 p-2 px-3 hover:bg-white/20 cursor-pointer group ${
                currentTrack?.id === track.id ? "bg-primary-500/15" : ""
              }`}
              onClick={() => play(track)}
            >
              <span className="text-gray-400 text-xs w-4 text-right">
                {index + 1}
              </span>
              <img
                src={track.cover}
                alt={track.name}
                className="w-8 h-8 rounded object-cover"
              />
              <div className="flex-1 min-w-0">
                <p className="text-gray-800 text-xs truncate">{track.name}</p>
                <p className="text-gray-500 text-[10px] truncate">
                  {track.artist}
                </p>
              </div>
              {currentTrack?.id !== track.id && (
                <Play className="w-3 h-3 text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity" />
              )}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  removeFromPlaylist(track.id);
                }}
                className="p-1 rounded text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
