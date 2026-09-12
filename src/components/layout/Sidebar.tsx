import { Link } from "react-router-dom";
import { Crown, Upload, Music, Settings, LogOut, User, Mail, CreditCard, Heart } from "lucide-react";
import { useUserStore } from "@/stores";
import { useState, useRef, useEffect } from "react";
import { RequestSongModal } from "../modals/RequestSongModal";
import { UploadSongModal } from "../modals/UploadSongModal";

export function Sidebar() {
  const { user } = useUserStore();
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const avatarBtnRef = useRef<HTMLButtonElement>(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  // 处理点击外部关闭下拉菜单
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // 全局鼠标位置追踪
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setMousePos({ x: e.clientX, y: e.clientY });
    };
    document.addEventListener("mousemove", handleMouseMove);
    return () => document.removeEventListener("mousemove", handleMouseMove);
  }, []);

  // 判断鼠标是否在头像按钮内
  const isOverAvatar = avatarBtnRef.current &&
    mousePos.x >= avatarBtnRef.current.getBoundingClientRect().left &&
    mousePos.x <= avatarBtnRef.current.getBoundingClientRect().right &&
    mousePos.y >= avatarBtnRef.current.getBoundingClientRect().top &&
    mousePos.y <= avatarBtnRef.current.getBoundingClientRect().bottom;

  // 判断鼠标是否在下拉菜单内
  const isOverDropdown = dropdownRef.current &&
    mousePos.x >= dropdownRef.current.getBoundingClientRect().left &&
    mousePos.x <= dropdownRef.current.getBoundingClientRect().right &&
    mousePos.y >= dropdownRef.current.getBoundingClientRect().top &&
    mousePos.y <= dropdownRef.current.getBoundingClientRect().bottom;

  // 鼠标离开头像和弹窗任一区域时自动关闭
  useEffect(() => {
    if (!isOverAvatar && !isOverDropdown && showDropdown) {
      setShowDropdown(false);
    }
  }, [isOverAvatar, isOverDropdown, showDropdown]);

  if (!user) {
    return null;
  }

  const memberDaysLeft = user.memberExpiry
    ? Math.max(
        0,
        Math.ceil(
          (new Date(user.memberExpiry).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
        )
      )
    : 0;

  const getMemberLevelText = () => {
    switch (user.memberLevel) {
      case "standard":
        return "普通会员";
      case "premium":
        return "高级会员";
      case "ultimate":
        return "至尊会员";
      default:
        return "普通会员";
    }
  };

  return (
    <>
      {/* 右下角固定悬浮按钮 */}
      <div className="fixed right-6 bottom-24 flex flex-col gap-2 z-40">
        <button
          onClick={() => {
            setShowRequestModal(true);
          }}
          className="group flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary-500 text-white font-medium text-sm shadow-lg shadow-primary-200/30 hover:bg-primary-600 transition-all duration-200 active:scale-95 animate-in fade-in slide-in-from-bottom-4 duration-300"
        >
          <Music className="w-4.5 h-4.5" />
          <span>求歌曲</span>
        </button>
        <button
          onClick={() => {
            setShowUploadModal(true);
          }}
          className="group flex items-center gap-2 px-4 py-2.5 rounded-xl bg-surface-700 text-white font-medium text-sm shadow-lg shadow-surface-800/30 hover:bg-surface-800 transition-all duration-200 active:scale-95"
        >
          <Upload className="w-4.5 h-4.5" />
          <span>上传歌曲</span>
        </button>
      </div>

      <div className="relative" ref={dropdownRef}>

        {showDropdown && (
          <div className="absolute top-full right-0 mt-2 w-80 sm:w-80 max-w-[90vw] bg-white rounded-2xl shadow-xl border border-surface-200 z-50 animate-in fade-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-surface-100">
              <div className="flex items-center gap-4">
                <div className="relative flex-shrink-0">
                  <img
                    src={user.avatar}
                    alt={user.nickname}
                    className="w-16 h-16 rounded-full object-cover border-4 border-primary-100 shadow-md"
                  />
                  {user.isMember && (
                    <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full flex items-center justify-center shadow">
                      <Crown className="w-3 h-3 text-white" />
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-xl font-bold text-surface-900 truncate">{user.nickname}</h3>
                    {user.isMember && (
                      <span className="px-2 py-0.5 text-xs bg-gradient-to-r from-yellow-400 to-orange-500 text-white rounded-full font-medium flex-shrink-0">
                        VIP
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 mt-1.5 text-sm text-surface-500">
                    <User className="w-3.5 h-3.5" />
                    <span>UID: {user.uid}</span>
                  </div>

                  <div className="flex items-center gap-2 mt-1 text-sm text-surface-500">
                    <Mail className="w-3.5 h-3.5" />
                    <span>user@example.com</span>
                  </div>

                  <div className="flex flex-wrap gap-1.5 mt-3">
                    {user.tags.map((tag) => (
                      <span
                        key={tag}
                        className="px-2 py-0.5 text-xs rounded-full bg-primary-50 text-primary-600 font-medium"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* 优化后的会员模块：紧凑布局 */}
            {user.isMember && (
              <div className="p-3 border-b border-surface-100">
                <div className="bg-gradient-to-r from-primary-50 to-primary-100 rounded-xl p-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <CreditCard className="w-4 h-4 text-primary-500" />
                      <span className="text-xs text-primary-600 font-medium">{getMemberLevelText()}</span>
                    </div>
                    <div className="text-right">
                      <p className="text-base font-bold text-primary-700">{memberDaysLeft}天</p>
                      <p className="text-[10px] text-primary-500">剩余有效期</p>
                    </div>
                  </div>
                  <Link
                    to="/user/member"
                    className="mt-2 block text-center text-xs text-primary-600 hover:text-primary-700 underline underline-offset-2"
                  >
                    续费会员 →
                  </Link>
                </div>
              </div>
            )}

            <div className="border-t border-surface-100 pt-2">
              <Link
                to="/user"
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-surface-700 hover:bg-surface-50 transition-colors"
                onClick={() => setShowDropdown(false)}
              >
                <Settings className="w-4.5 h-4.5" />
                <span className="text-sm font-medium">个人设置</span>
              </Link>
              <button className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-red-600 hover:bg-red-50 transition-colors">
                <LogOut className="w-4.5 h-4.5" />
                <span className="text-sm font-medium">退出登录</span>
              </button>
            </div>
          </div>
        )}
      </div>

      <RequestSongModal
        isOpen={showRequestModal}
        onClose={() => setShowRequestModal(false)}
      />
      <UploadSongModal
        isOpen={showUploadModal}
        onClose={() => setShowUploadModal(false)}
      />
    </>
  );
}
