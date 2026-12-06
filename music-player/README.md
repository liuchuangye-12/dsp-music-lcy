# 鲸鱼娘音乐播放器（DeepSeek Harness 插件）

一个可拖动的鲸鱼女仆主题悬浮播放器，装在 DeepSeek Harness 的 Web 界面右上角。形象图由使用者提供（随包分发的 520×693 WebP），点封面或歌名可以打开全屏歌词页。

- **免费音乐**：网易云 / QQ 音乐 / 酷狗的免费试听曲、CC 授权音乐（ccMixter）、SomaFM 电台
- **八个榜单**：热歌、新歌、飙升、经典老歌、抖音热歌、怀旧金曲、粤语经典、网络热歌
- **边听边看**：B 站音乐视频，用**官方嵌入播放器**播；可「看视频 / 只听音频 / 桌面小窗」三种模式
- **本地文件**：把你自己的音频拖进面板就能播
- 歌词、队列、收藏、播放模式、封面取色、上滑切歌、拖动 + 边缘吸附

> 插件不会绕过会员或付费墙：会员曲只能跳原站听。它聚合的是**本来就免费**的内容。

## 安装

1. 解压得到的 `music-player` 文件夹要**完整保留**（`index.js`、`client.js`、`cordis.patch.yml`、`locale/`、`docs/`、`icon.svg` 缺一不可）。
2. 打开 DeepSeek Harness → **设置（Settings）→ 插件（Plugins）→ 添加插件（Add plugin）**，选择这个 `music-player` 文件夹。
3. 插件默认启用，**刷新页面**（Ctrl/Cmd+R）即可在右上角看到「音乐」胶囊。
4. 如果列表里没出现，重启一次 DSH。

> 需要 DSH 0.2 及以上的 Web / Desktop 版。插件没有第三方依赖，不需要 `npm install`，也不需要构建。

## 第一次用

- 点右上角胶囊展开面板，输入歌名或歌手回车。
- 面板顶部工具栏：波浪图标 = 动效开关，定位图标 = 回到右上角；按住鲸鱼区域拖动可移动，双击复位。
- 播放时顶部是沉浸式封面（会取封面主色做轻微染色），在封面上**上滑 / 下滑**切上下首。
- 搜到 B 站视频时，标题条上的「桌面模式」可以让视频浮成右下角小窗，面板收起也不中断。

## 已知限制

- 汽水音乐接不了：它的网页接口要 `X-Bogus` 之类签名，只保留入口并说明原因。
- 会员曲 / 无版权曲只能跳原站；QQ 音乐无法提前判断会员曲，播放失败后该行会标「不可播」。
- 歌词只有网易云有；CC 音乐与电台是英文曲库/频道。
- 本地文件只在本次会话有效（刷新后需重新选）。
- 视频用 B 站官方 iframe，插件的音量/进度对视频不生效；视频播完不会自动下一首；桌面小窗是页面内浮层，不是系统级置顶。
- 所有数据都在本机：队列/收藏/位置存在浏览器 localStorage，Host 端只做临时缓存（搜索 3 分钟、音源 25 分钟）。

## 它会访问哪些域名

`music.163.com`、`c.y.qq.com` / `u.y.qq.com` / `y.qq.com`（QQ 音乐）、`songsearch.kugou.com` / `m.kugou.com`（酷狗）、`ccmixter.org`、`somafm.com`、`api.bilibili.com` / `player.bilibili.com`，以及对应图床（`music.126.net`、`gtimg.cn`、`hdslg` 系列、`somafm.com`）。

## 目录结构

```
music-player/
├── index.js            # Host 半：/music/api 路由（搜索、取流、音频代理、歌词、榜单、封面代理）
├── client.js           # Client 半：悬浮播放器界面（React.createElement，无构建）
├── cordis.patch.yml    # 插件补丁：插入 music-player 这一行
├── package.json        # dsh.bundle / dsh.client 声明
├── locale/{zh,en}.json # 插件管理页的标题、描述、详情页
├── docs/DETAIL.md      # 详情页正文（来源、限制、实现说明）
├── icon.svg            # 插件图标
├── README.md           # 本文件
└── LICENSE             # MIT（只覆盖代码与自绘素材）
```

## 卸载

设置 → 插件 → 找到「鲸鱼娘音乐播放器」→ 停用或移除，然后刷新页面。

## 许可

代码与自绘素材（鲸鱼娘、图标、界面）采用 MIT。音乐与视频属于各平台及原作者，按各平台条款与其自身授权使用。
