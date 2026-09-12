import { useState } from "react";
import { Modal } from "../common/Modal";
import { Upload } from "lucide-react";

interface UploadSongModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function UploadSongModal({ isOpen, onClose }: UploadSongModalProps) {
  const [formData, setFormData] = useState({
    songName: "",
    artist: "",
    album: "",
  });
  const [fileName, setFileName] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fileName) {
      alert("请选择音频文件");
      return;
    }
    console.log("上传歌曲:", { ...formData, fileName });
    alert("上传请求已提交，等待审核！");
    setFormData({ songName: "", artist: "", album: "" });
    setFileName("");
    onClose();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setFileName(file.name);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="上传歌曲">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-surface-700 mb-1">
            音频文件 <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <input
              type="file"
              accept="audio/*"
              onChange={handleFileChange}
              className="hidden"
              id="audio-file"
            />
            <label
              htmlFor="audio-file"
              className="flex items-center justify-center gap-2 w-full py-8 border-2 border-dashed border-surface-300 rounded-lg cursor-pointer hover:border-primary-300 hover:bg-primary-50 transition-colors"
            >
              <Upload className="w-6 h-6 text-surface-400" />
              <span className="text-sm text-surface-500">
                {fileName || "点击选择音频文件"}
              </span>
            </label>
          </div>
        </div>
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
          <Upload className="w-4 h-4" />
          提交上传
        </button>
      </form>
    </Modal>
  );
}
