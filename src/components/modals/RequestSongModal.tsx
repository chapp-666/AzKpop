import { useState } from "react";
import { Modal } from "../common/Modal";
import { Send } from "lucide-react";

interface RequestSongModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function RequestSongModal({ isOpen, onClose }: RequestSongModalProps) {
  const [formData, setFormData] = useState({
    songName: "",
    artist: "",
    album: "",
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log("求歌曲请求:", formData);
    alert("请求已提交，我们会尽快处理！");
    setFormData({ songName: "", artist: "", album: "" });
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="求歌曲">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-surface-700 mb-1">
            歌曲名称 <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            required
            value={formData.songName}
            onChange={(e) =>
              setFormData({ ...formData, songName: e.target.value })
            }
            className="input"
            placeholder="请输入歌曲名称"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-surface-700 mb-1">
            艺人名称 <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            required
            value={formData.artist}
            onChange={(e) => setFormData({ ...formData, artist: e.target.value })}
            className="input"
            placeholder="请输入艺人名称"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-surface-700 mb-1">
            专辑名称
          </label>
          <input
            type="text"
            value={formData.album}
            onChange={(e) => setFormData({ ...formData, album: e.target.value })}
            className="input"
            placeholder="请输入专辑名称（选填）"
          />
        </div>
        <button type="submit" className="w-full btn-primary gap-2">
          <Send className="w-4 h-4" />
          提交请求
        </button>
      </form>
    </Modal>
  );
}
