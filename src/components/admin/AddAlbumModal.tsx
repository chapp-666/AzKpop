import { useState, useEffect } from "react";
import { X, Upload, Plus, Music, Image as ImageIcon, Trash2 } from "lucide-react";
import { useAlbumStore } from "@/stores";
import type { Album, Track, Artist } from "@/types";
import { mockArtists } from "@/mocks";
import { isValidAudioFile, isValidImageFile } from "@/utils/fileStorage";
import albumFileManager from "@/utils/albumFileManager";

interface AddAlbumModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingAlbum?: Album | null;
}

interface TrackFormData {
  name: string;
  duration: string;
  audioUrl: string;
  audioFile: File | null;
  storedFileId: string | null;
}

// 图片格式白名单
const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
// 音频格式白名单
const ACCEPTED_AUDIO_TYPES = ["audio/mpeg", "audio/wav", "audio/flac", "audio/mp4", "audio/ogg"];

// 工具函数：从文件名提取歌曲名
function extractSongName(filename: string, artistName: string): string {
  // 移除文件扩展名
  let songName = filename.replace(/\.(mp3|wav|flac|m4a|ogg)$/i, '');
  
  // 移除常见的编号前缀（如 01-、1-、001- 等）
  songName = songName.replace(/^\d+[-\s]*/, '');
  
  // 移除括号中的内容（如 (Demo)、[Live] 等）
  songName = songName.replace(/\s*[\[【\(].*?[\]】\)]/g, '');
  
  // 移除常见分隔符
  songName = songName.replace(/[-–—_~]/g, ' ').trim();
  
  // 智能过滤：移除歌曲名中的歌手信息
  songName = filterArtistFromSongName(songName, artistName);
  
  // 清理多余空格
  songName = songName.replace(/\s+/g, ' ').trim();
  
  // 如果歌曲名为空，返回处理后的原名
  if (!songName) {
    songName = filename.replace(/\.(mp3|wav|flac|m4a|ogg)$/i, '').trim();
  }
  
  return songName;
}

// 智能过滤：移除歌曲名中的歌手信息
function filterArtistFromSongName(songName: string, artistName: string): string {
  if (!artistName || !songName) return songName;
  
  // 将歌手名拆分成单词
  const artistParts = artistName.split(/[\s\-_]+/).filter(Boolean);
  
  // 检查并移除歌曲名中的歌手部分
  artistParts.forEach(part => {
    // 创建正则匹配（不区分大小写）
    const regex = new RegExp(`^${part}\\s+|\\s+${part}\\s+|\\s+${part}$`, 'gi');
    songName = songName.replace(regex, ' ');
  });
  
  // 移除常见的中英文艺人标记
  const markers = [
    /\s*by\s+/gi,
    /\s*perform(ed)?\s+by\s+/gi,
    /\s*歌手\s*/gi,
    /\s*艺人\s*/gi,
    /^\s*\d+\s*\.?\s*/g, // 移除开头的数字
  ];
  
  markers.forEach(marker => {
    songName = songName.replace(marker, ' ');
  });
  
  return songName.trim();
}

export function AddAlbumModal({ isOpen, onClose, editingAlbum }: AddAlbumModalProps) {
  const { 
    addAlbum, 
    addTrack, 
    updateAlbum, 
    isLoading, 
    error, 
    clearError,
    tracks: allTracks 
  } = useAlbumStore();

  const isEditMode = !!editingAlbum;

  // 新增自定义歌手的ID计数
  const [customArtistCounter, setCustomArtistCounter] = useState(4);
  
  const [formData, setFormData] = useState({
    name: "",
    artistId: "artist-1",
    customArtistName: "",
    releaseDate: new Date().toISOString().split("T")[0],
    type: "mini" as "full" | "mini" | "single",
    description: "",
    coverUrl: "",
    coverFile: null as File | null,
    coverPreview: "",
  });

  const [tracks, setTracks] = useState<TrackFormData[]>([
    { 
      name: "", 
      duration: "180", 
      audioUrl: "", 
      audioFile: null, 
      storedFileId: null 
    }
  ]);

  const [successMessage, setSuccessMessage] = useState("");
  const [validationErrors, setValidationErrors] = useState<
    Record<string, string>
  >({});
  const [uploadingFile, setUploadingFile] = useState<string | null>(null);

  // 当编辑专辑变化时初始化表单数据
  useEffect(() => {
    if (editingAlbum) {
      setFormData({
        name: editingAlbum.name,
        artistId: editingAlbum.artistId,
        customArtistName: "",
        releaseDate: editingAlbum.releaseDate,
        type: editingAlbum.type,
        description: editingAlbum.description || "",
        coverUrl: editingAlbum.cover,
        coverFile: null,
        coverPreview: editingAlbum.cover,
      });

      // 加载专辑的歌曲
      const albumTracks = allTracks.filter(t => t.albumId === editingAlbum.id);
      if (albumTracks.length > 0) {
        setTracks(albumTracks.map(t => ({
          name: t.name,
          duration: t.duration.toString(),
          audioUrl: t.audioUrl,
          audioFile: null,
          storedFileId: null
        })));
      } else {
        setTracks([{ 
          name: "", 
          duration: "180", 
          audioUrl: "", 
          audioFile: null, 
          storedFileId: null 
        }]);
      }
    } else {
      resetForm();
    }
  }, [editingAlbum, allTracks]);

  // 文件上传处理
  const handleCoverUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!isValidImageFile(file.type)) {
        setValidationErrors(prev => ({
          ...prev,
          coverUrl: "请上传 JPG/PNG/WebP/GIF 格式的图片"
        }));
        return;
      }
      
      // 创建预览
      const reader = new FileReader();
      reader.onload = (event) => {
        const preview = event.target?.result as string;
        setFormData(prev => ({
          ...prev,
          coverFile: file,
          coverPreview: preview,
          coverUrl: preview
        }));
        if (validationErrors.coverUrl) {
          setValidationErrors(prev => {
            const newErrors = { ...prev };
            delete newErrors.coverUrl;
            return newErrors;
          });
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // 获取当前歌手名称
  const getCurrentArtistName = (): string => {
    if (formData.artistId === "custom") {
      return formData.customArtistName;
    }
    const artist = mockArtists.find(a => a.id === formData.artistId);
    return artist?.name || "";
  };

  // 音频文件上传处理（增强版）
  const handleAudioUpload = (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!isValidAudioFile(file.type)) {
        alert("请上传 MP3/WAV/FLAC/M4A/OGG 格式的音频文件");
        return;
      }

      setUploadingFile(`track-${index}`);
      
      // 自动提取歌曲名
      const artistName = getCurrentArtistName();
      const extractedName = extractSongName(file.name, artistName);
      
      // 获取音频时长
      const audio = document.createElement('audio');
      audio.preload = 'metadata';
      
      audio.onloadedmetadata = () => {
        const duration = Math.round(audio.duration);
        setTracks(prev => {
          const newTracks = [...prev];
          newTracks[index] = {
            ...newTracks[index],
            name: extractedName,
            duration: duration.toString(),
            audioFile: file,
            audioUrl: URL.createObjectURL(file),
            storedFileId: null
          };
          return newTracks;
        });
        setUploadingFile(null);
      };
      
      audio.onerror = () => {
        alert("无法读取音频文件");
        setUploadingFile(null);
      };
      
      audio.src = URL.createObjectURL(file);
    }
  };

  // 重置表单
  const resetForm = () => {
    setFormData({
      name: "",
      artistId: "artist-1",
      customArtistName: "",
      releaseDate: new Date().toISOString().split("T")[0],
      type: "mini",
      description: "",
      coverUrl: "",
      coverFile: null,
      coverPreview: "",
    });
    setTracks([{ 
      name: "", 
      duration: "180", 
      audioUrl: "", 
      audioFile: null, 
      storedFileId: null 
    }]);
    setValidationErrors({});
    setSuccessMessage("");
    clearError();
  };

  // 表单验证
  const validateForm = () => {
    const errors: Record<string, string> = {};

    if (!formData.name.trim()) {
      errors.name = "专辑名称不能为空";
    }

    if (!formData.coverUrl.trim() && !formData.coverFile) {
      errors.coverUrl = "请添加专辑封面";
    }

    const validTracks = tracks.filter(
      (track) => track.name.trim() && track.duration
    );
    if (validTracks.length === 0) {
      errors.tracks = "请至少添加一首歌曲";
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // 提交表单
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    try {
      let albumId;
      let finalCoverUrl = "";

      if (isEditMode && editingAlbum) {
        albumId = editingAlbum.id;
        finalCoverUrl = editingAlbum.cover;
      } else {
        const albumResult = await albumFileManager.createAlbum();
        albumId = albumResult.albumId;
      }

      if (formData.coverFile) {
        const coverResult = await albumFileManager.uploadFile(albumId, formData.coverFile);
        finalCoverUrl = albumFileManager.getFileUrl(coverResult.fileUrl);
      }

      const storedTracks: Array<{
        name: string;
        duration: number;
        audioUrl: string;
      }> = [];

      const validTracks = tracks.filter((t) => t.name.trim());
      for (const track of validTracks) {
        let audioUrl = track.audioUrl;
        
        if (track.audioFile) {
          const audioResult = await albumFileManager.uploadFile(albumId, track.audioFile);
          audioUrl = albumFileManager.getFileUrl(audioResult.fileUrl);
        }

        storedTracks.push({
          name: track.name,
          duration: parseInt(track.duration) || 180,
          audioUrl,
        });
      }

      if (isEditMode && editingAlbum) {
        const updatedAlbum: Partial<Album> = {
          name: formData.name,
          artistId: formData.artistId,
          artist: getCurrentArtistName(),
          cover: finalCoverUrl,
          releaseDate: formData.releaseDate,
          type: formData.type,
          description: formData.description,
        };
        
        // 准备新歌曲列表
        const albumTracks: Track[] = [];
        
        for (const [index, track] of storedTracks.entries()) {
          const trackId = `track-${Date.now()}-${index}`;
          albumTracks.push({
            id: trackId,
            name: track.name,
            artist: getCurrentArtistName(),
            artistId: formData.artistId,
            albumId: editingAlbum.id,
            albumName: formData.name,
            duration: track.duration,
            audioUrl: track.audioUrl,
            cover: finalCoverUrl,
          });
        }
        
        updateAlbum(editingAlbum.id, updatedAlbum, albumTracks);
        setSuccessMessage("专辑更新成功！");
      } else {
        let selectedArtist: Artist;
        if (formData.artistId === "custom") {
          selectedArtist = {
            id: `artist-${customArtistCounter}`,
            name: formData.customArtistName,
            avatar: "",
            bio: "",
            fans: 0,
            albums: [],
            mvs: [],
          };
          setCustomArtistCounter(prev => prev + 1);
        } else {
          selectedArtist = mockArtists.find(
            (a) => a.id === formData.artistId
          ) as Artist;
        }

        const newAlbum: Album = {
          id: albumId,
          name: formData.name,
          artist: selectedArtist.name,
          artistId: selectedArtist.id,
          cover: finalCoverUrl,
          releaseDate: formData.releaseDate,
          type: formData.type,
          description: formData.description,
          tracks: [],
          isPublished: true,
          createdAt: new Date().toISOString(),
          popularity: 0,
        };

        await addAlbum(newAlbum, true);

        for (const [index, track] of storedTracks.entries()) {
          const trackId = `track-${Date.now()}-${index}`;
          const newTrack: Track = {
            id: trackId,
            name: track.name,
            artist: selectedArtist.name,
            artistId: selectedArtist.id,
            albumId,
            albumName: formData.name,
            duration: track.duration,
            audioUrl: track.audioUrl,
            cover: finalCoverUrl,
          };
          await addTrack(newTrack);
        }
        
        setSuccessMessage("专辑添加成功！");
      }

      setTimeout(() => {
        resetForm();
        onClose();
      }, 1500);
    } catch (err) {
      console.error(err);
      alert("上传失败，请确保后端服务器正在运行！");
    }
  };

  // 更新表单字段
  const updateFormField = (
    field: keyof typeof formData,
    value: string | "full" | "mini" | "single" | File | null
  ) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (validationErrors[field]) {
      setValidationErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  // 更新歌曲列表
  const updateTrack = (
    index: number,
    field: keyof TrackFormData,
    value: string | File | null | number
  ) => {
    setTracks((prev) => {
      const newTracks = [...prev];
      newTracks[index] = { ...newTracks[index], [field]: value };
      return newTracks;
    });
  };

  // 添加新歌曲
  const addNewTrack = () => {
    setTracks((prev) => [...prev, { 
      name: "", 
      duration: "180", 
      audioUrl: "", 
      audioFile: null, 
      storedFileId: null 
    }]);
  };

  // 删除歌曲
  const removeTrack = (index: number) => {
    if (tracks.length > 1) {
      setTracks((prev) => prev.filter((_, i) => i !== index));
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center">
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto mx-4 animate-slide-up">
        {/* 头部 */}
        <div className="flex items-center justify-between p-6 border-b border-surface-200 sticky top-0 bg-white z-10">
          <h2 className="text-xl font-bold text-surface-900">
            {isEditMode ? "编辑专辑" : "添加新专辑"}
          </h2>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-surface-400 hover:bg-surface-100 hover:text-surface-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* 成功/错误提示 */}
          {successMessage && (
            <div className="p-4 rounded-lg bg-green-50 text-green-700 border border-green-200">
              {successMessage}
            </div>
          )}
          {error && (
            <div className="p-4 rounded-lg bg-red-50 text-red-700 border border-red-200">
              {error}
            </div>
          )}

          {/* 基础信息 */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-surface-900">基础信息</h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-surface-700 mb-1">
                  专辑名称 <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => updateFormField("name", e.target.value)}
                  className={`w-full input ${
                    validationErrors.name ? "border-red-400 focus:ring-red-200" : ""
                  }`}
                  placeholder="请输入专辑名称"
                />
                {validationErrors.name && (
                  <p className="text-xs text-red-500 mt-1">{validationErrors.name}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-surface-700 mb-1">
                  歌手信息 <span className="text-red-500">*</span>
                </label>
                <div className="space-y-2">
                  <select
                    value={formData.artistId}
                    onChange={(e) => updateFormField("artistId", e.target.value)}
                    className="w-full input"
                  >
                    {mockArtists.map((artist) => (
                      <option key={artist.id} value={artist.id}>
                        {artist.name}
                      </option>
                    ))}
                    <option value="custom">+ 自定义歌手</option>
                  </select>
                  {formData.artistId === "custom" && (
                    <input
                      type="text"
                      value={formData.customArtistName}
                      onChange={(e) => updateFormField("customArtistName", e.target.value)}
                      className="w-full input"
                      placeholder="请输入歌手名称"
                    />
                  )}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-surface-700 mb-1">
                  发行日期
                </label>
                <input
                  type="date"
                  value={formData.releaseDate}
                  onChange={(e) => updateFormField("releaseDate", e.target.value)}
                  className="w-full input"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-surface-700 mb-1">
                  专辑类型
                </label>
                <select
                  value={formData.type}
                  onChange={(e) =>
                    updateFormField("type", e.target.value as "full" | "mini" | "single")
                  }
                  className="w-full input"
                >
                  <option value="full">正规专辑</option>
                  <option value="mini">迷你专辑</option>
                  <option value="single">单曲</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-surface-700 mb-1">
                专辑简介
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => updateFormField("description", e.target.value)}
                rows={3}
                className="w-full input resize-none"
                placeholder="请输入专辑简介（选填）"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-surface-700 mb-1">
                专辑封面 <span className="text-red-500">*</span>
              </label>
              <div className="space-y-3">
                <div className="flex gap-3 flex-wrap">
                  {/* URL输入 */}
                  <input
                    type="text"
                    value={formData.coverUrl}
                    onChange={(e) => updateFormField("coverUrl", e.target.value)}
                    className={`flex-1 input min-w-[200px] ${
                      validationErrors.coverUrl
                        ? "border-red-400 focus:ring-red-200"
                        : ""
                    }`}
                    placeholder="或输入封面图片链接"
                  />
                  
                  {/* 上传按钮 */}
                  <label className="btn flex items-center gap-2 cursor-pointer">
                    <ImageIcon className="w-4 h-4" />
                    选择图片
                    <input
                      type="file"
                      accept={ACCEPTED_IMAGE_TYPES.join(",")}
                      onChange={handleCoverUpload}
                      className="hidden"
                    />
                  </label>
                  
                  {/* 清除按钮 */}
                  {(formData.coverFile || (formData.coverUrl && isEditMode)) && (
                    <button
                      type="button"
                      onClick={() => {
                        if (editingAlbum) {
                          // 编辑模式下恢复原来的封面
                          updateFormField("coverFile", null);
                          updateFormField("coverPreview", editingAlbum.cover);
                          updateFormField("coverUrl", editingAlbum.cover);
                        } else {
                          updateFormField("coverFile", null);
                          updateFormField("coverPreview", "");
                          updateFormField("coverUrl", "");
                        }
                      }}
                      className="btn text-red-500"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
                
                {/* 格式提示 */}
                <p className="text-xs text-surface-500">
                  支持 JPG、PNG、WebP、GIF 格式，推荐尺寸 1000x1000px 以上
                </p>
                
                {validationErrors.coverUrl && (
                  <p className="text-xs text-red-500">
                    {validationErrors.coverUrl}
                  </p>
                )}
                
                {/* 图片预览 */}
                {(formData.coverPreview || formData.coverUrl) && (
                  <div className="mt-3">
                    <img
                      src={formData.coverPreview || formData.coverUrl}
                      alt="封面预览"
                      className="w-20 h-20 object-cover rounded-lg border border-surface-200 shadow-md"
                      onError={(e) => {
                        (e.target as HTMLImageElement).style.display = "none";
                      }}
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 歌曲列表 */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-surface-900">歌曲列表</h3>
                <p className="text-xs text-surface-500 mt-1">上传音频文件后，歌曲名将自动提取并过滤歌手信息</p>
              </div>
              <button
                type="button"
                onClick={addNewTrack}
                className="flex items-center gap-1 text-primary-500 hover:text-primary-600 text-sm font-medium"
              >
                <Plus className="w-4 h-4" />
                添加歌曲
              </button>
            </div>

            {validationErrors.tracks && (
              <p className="text-xs text-red-500">{validationErrors.tracks}</p>
            )}

            <div className="space-y-3">
              {tracks.map((track, index) => (
                <div
                  key={index}
                  className="p-4 bg-surface-50 rounded-lg border border-surface-200"
                >
                  <div className="flex items-start justify-between mb-3">
                    <h4 className="font-medium text-surface-900">
                      歌曲 {index + 1}
                    </h4>
                    {tracks.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeTrack(index)}
                        className="text-red-500 hover:text-red-600"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
                    <div>
                      <label className="block text-xs text-surface-600 mb-1">
                        歌曲名称 <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={track.name}
                        onChange={(e) =>
                          updateTrack(index, "name", e.target.value)
                        }
                        className="w-full input text-sm"
                        placeholder="上传音频后自动提取，或手动输入"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-surface-600 mb-1">
                        时长（秒）
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={track.duration}
                        onChange={(e) =>
                          updateTrack(index, "duration", e.target.value)
                        }
                        className="w-full input text-sm"
                        placeholder="180"
                      />
                    </div>
                  </div>
                  
                  {/* 音频上传 */}
                  <div className="space-y-2">
                    <label className="block text-xs text-surface-600 mb-1">
                      音频文件
                    </label>
                    <div className="flex gap-3 flex-wrap items-center">
                      <label className="btn-secondary flex items-center gap-2 cursor-pointer text-sm">
                        <Music className="w-4 h-4" />
                        {uploadingFile === `track-${index}` ? (
                          <span className="flex items-center gap-2">
                            <div className="w-3 h-3 border-2 border-primary-400/30 border-t-primary-400 rounded-full animate-spin" />
                            读取中...
                          </span>
                        ) : (track.audioFile || track.audioUrl) ? (
                          "重新选择"
                        ) : (
                          "选择音频文件"
                        )}
                        <input
                          type="file"
                          accept={ACCEPTED_AUDIO_TYPES.join(",")}
                          onChange={(e) => handleAudioUpload(index, e)}
                          className="hidden"
                        />
                      </label>
                      
                      {(track.audioFile || track.audioUrl) && (
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-surface-600">
                            {track.audioFile?.name || "已添加"}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              updateTrack(index, "audioFile", null);
                              // 如果是编辑模式，保留原有音频链接
                              if (!isEditMode) {
                                updateTrack(index, "audioUrl", "");
                              }
                            }}
                            className="text-red-500 hover:text-red-600"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>
                    <p className="text-xs text-surface-500">
                      支持 MP3、WAV、FLAC、M4A、OGG 格式
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 操作按钮 */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-surface-200">
            <button
              type="button"
              onClick={() => {
                resetForm();
                onClose();
              }}
              className="btn"
              disabled={isLoading}
            >
              取消
            </button>
            <button
              type="submit"
              className="btn-primary flex items-center gap-2"
              disabled={isLoading}
            >
              {isLoading ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <Upload className="w-4 h-4" />
              )}
              {isEditMode ? "保存修改" : "保存专辑"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
