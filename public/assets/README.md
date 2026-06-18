# AZKPOP 音乐资源文件夹结构

## 目录结构

```
public/assets/
├── albums/                          # 专辑文件夹
│   ├── armageddon/                  # Armageddon 专辑 (aespa)
│   │   ├── cover.jpg                # 专辑封面
│   │   ├── 01-supernova.mp3         # Supernova
│   │   ├── 02-armageddon.mp3        # Armageddon
│   │   └── ...                      # 其他歌曲
│   │
│   ├── drama/                       # Drama 专辑 (aespa)
│   │   ├── cover.jpg                # 专辑封面
│   │   ├── 01-drama.mp3             # Drama
│   │   └── ...                      # 其他歌曲
│   │
│   ├── super-real-me/               # SUPER REAL ME 专辑 (ILLIT)
│   │   ├── cover.jpg                # 专辑封面
│   │   ├── 01-magnetic.mp3          # Magnetic
│   │   ├── 02-cherish-my-love.mp3   # Cherish My Love
│   │   └── ...                      # 其他歌曲
│   │
│   ├── antifragile/                 # ANTIFRAGILE 专辑 (LE SSERAFIM)
│   │   ├── cover.jpg                # 专辑封面
│   │   ├── 01-antifragile.mp3      # Antifragile
│   │   └── ...                      # 其他歌曲
│   │
│   ├── fearless/                    # FEARLESS 专辑 (LE SSERAFIM)
│   │   ├── cover.jpg                # 专辑封面
│   │   ├── 01-fearless.mp3         # Fearless
│   │   └── ...                      # 其他歌曲
│   │
│   └── my-world/                    # MY WORLD 专辑 (aespa)
│       ├── cover.jpg                # 专辑封面
│       ├── 01-spicy.mp3             # Spicy
│       └── ...                      # 其他歌曲
│
└── artists/                         # 艺人文件夹
    ├── aespa/                        # aespa 艺人
    │   └── avatar.jpg               # 艺人头像
    │
    ├── illit/                        # ILLIT 艺人
    │   └── avatar.jpg               # 艺人头像
    │
    └── le-sserafim/                  # LE SSERAFIM 艺人
        └── avatar.jpg               # 艺人头像
```

## 文件命名规范

### 歌曲文件
- 格式：`{序号}-{歌曲名称}.mp3`
- 示例：`01-supernova.mp3`、`02-armageddon.mp3`
- 支持格式：`.mp3`、`.wav`、`.flac`、`.m4a`

### 图片文件
- 专辑封面：`cover.jpg` 或 `cover.png`
- 艺人头像：`avatar.jpg` 或 `avatar.png`
- 推荐尺寸：至少 500x500 像素
- 推荐格式：`.jpg`、`.png`、`.webp`

## 使用说明

1. 将您的音乐文件复制到对应的专辑文件夹中
2. 将封面图片命名为 `cover.jpg` 或 `cover.png`
3. 将艺人头像复制到 `artists/{艺人名称}/` 文件夹中
4. 重启开发服务器，图片将自动加载

## 注意事项

- 文件夹名称使用小写字母和连字符，便于 URL 访问
- 歌曲文件名将自动映射到数据库中的歌曲记录
- 如果文件命名与预期不符，请检查 `src/mocks/index.ts` 中的配置
