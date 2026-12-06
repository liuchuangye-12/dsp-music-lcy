/**
 * Client half of the music player bundle.
 *
 * One draggable whale-themed player in the frame-wide overlay layer. Everything it shows comes
 * from the package's own Host routes under /music/api/; audio is played from that same-origin proxy.
 */

window.__ModuleLoader__.load({
  id: 'dsp-music-lcy',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useState, useEffect, useRef, useMemo } = React

    const API_BASE = '/music/api/'
    const STORE_KEY = 'dsh-music-player.v3'
    const MAX_STORED_QUEUE = 100
    const PANEL_WIDTH = 392
    const MIN_PANEL_HEIGHT = 300
    const SOURCE_TEXT = {
      netease: 'srcNetease',
      qq: 'srcQq',
      kugou: 'srcKugou',
      bilibili: 'srcBilibili',
      ccmixter: 'srcCcmixter',
      somafm: 'srcSomafm',
      qishui: 'srcQishui',
      local: 'srcLocal',
    }

    // ------------------------------------------------------------ text

    const ZH = {
      brand: '音乐',
      open: '打开播放器',
      collapse: '收起',
      welcome: '鲸鱼播放器已就绪：点这里搜免费音乐',
      dragHint: '按住拖动可以换位置，双击回到右上角',
      swipeHint: '上滑切下一首，下滑切上一首',
      resetPos: '回到右上角',
      tabSearch: '搜索',
      tabCharts: '榜单',
      tabQueue: '队列',
      tabFavorites: '收藏',
      tabLyric: '歌词',
      searchPlaceholder: '搜歌曲、歌手或风格',
      search: '搜索',
      searching: '搜索中…',
      emptyTitle: '想听点什么？',
      emptyHint: '默认只显示能免费听的：三家平台的免费曲、CC 授权音乐、电台，以及你自己的本地文件。',
      noResults: '没有找到结果',
      noResultsHint: '试试「CC 音乐」「电台」，或者关掉「只看免费」看看会员曲目。',
      selectSource: '请至少选择一个来源',
      allVip: '这批结果都是会员曲目',
      allVipHint: '关掉「只看免费」可以看到它们，但通常只能在原站收听。',
      queueEmpty: '队列还是空的',
      queueHint: '点搜索结果里的歌曲会立即播放，并把这页结果换成队列。',
      queueReplaced: '已用这页结果替换队列',
      undo: '撤销',
      undoDone: '已恢复原来的队列',
      favEmpty: '还没有收藏',
      favHint: '点歌曲右边的 ♡ 收藏它，收藏会一直保留。',
      lyricEmpty: '暂无歌词',
      lyricLoading: '歌词加载中…',
      lyricUnsupported: '这个来源不提供歌词',
      lyricHint: '播放网易云的歌曲时会自动显示歌词。',
      play: '播放',
      pause: '暂停',
      next: '下一首',
      prev: '上一首',
      addQueue: '加入队列',
      remove: '移除',
      clear: '清空队列',
      queueCount: '{n} 首',
      favorite: '收藏',
      unfavorite: '取消收藏',
      volume: '音量',
      modeLoop: '列表循环',
      modeOne: '单曲循环',
      modeShuffle: '随机播放',
      openSource: '在原站打开',
      openDetail: '歌词页',
      unavailable: '暂不可用',
      loading: '加载中…',
      resolveFail: '这首歌暂时播放不了',
      vipBlocked: '会员或版权曲目，只能在原站收听',
      noSource: '暂时拿不到免费音源',
      playBlocked: '浏览器拦截了播放，请再点一次',
      networkError: '请求失败，请检查网络',
      apiDown: '播放器后端没有就绪',
      apiDownHint: 'Host 半的 /music/api 路由没有响应。重新加载页面，或禁用再启用插件后再试。',
      nothingPlaying: '还没有播放中的歌曲',
      pickSong: '从搜索结果里挑一首开始',
      added: '已加入队列',
      alreadyInQueue: '已经在队列里了',
      favorited: '已收藏',
      unfavorited: '已取消收藏',
      queueCleared: '队列已清空',
      retry: '重试',
      progress: '播放进度',
      muted: '静音',
      unmute: '恢复音量',
      vipBadge: '会员',
      vipHint: '会员曲目，通常只能在原站收听',
      unplayable: '不可播',
      sourcesReady: '{n} 个来源在线',
      freeOnly: '只看免费',
      hiddenVip: '已隐藏 {n} 首会员曲目',
      showAll: '显示全部',
      chartOfficial: '官方榜单',
      chartDerived: '非官方：来自网易云歌单「{name}」',
      chartDerivedShort: '非官方歌单聚合',
      chartFree: '{free}/{total} 首可免费试听',
      chartLoading: '榜单加载中…',
      chartEmpty: '这个榜单暂时拿不到',
      chartRetry: '重新获取',
      chartVipNote: '榜单含会员曲，标「会员」的只能打开原站',
      localPick: '选本地文件',
      localFile: '本地文件',
      localHint: '本地文件只在本次会话有效，刷新后要重新选择。',
      live: '直播',
      licenseLabel: '授权',
      srcNetease: '网易云',
      srcQq: 'QQ 音乐',
      srcKugou: '酷狗',
      srcBilibili: 'B 站视频',
      srcCcmixter: 'CC 音乐',
      srcSomafm: '电台',
      srcQishui: '汽水',
      srcLocal: '本地',
      videoTag: '视频',
      watchVideo: '看视频',
      listenOnly: '只听音频',
      backToList: '返回列表',
      videoHint: '视频由 B 站官方播放器提供，暂停和进度请用它的控件',
      videoSeekHint: '视频进度请在 B 站播放器里调整',
      listenBar: '正在听视频音频',
      floatMode: '桌面模式',
      dockBack: '收回面板',
      floatBar: '视频在桌面窗口中播放',
      motionOn: '开启动效',
      motionOff: '关闭动效',
    }

    const EN = {
      brand: 'Music',
      open: 'Open player',
      collapse: 'Collapse',
      welcome: 'Whale player is ready: click here for free music',
      dragHint: 'Drag to move, double-click to reset',
      swipeHint: 'Swipe up for next, down for previous',
      resetPos: 'Reset to top right',
      tabSearch: 'Search',
      tabCharts: 'Charts',
      tabQueue: 'Queue',
      tabFavorites: 'Favourites',
      tabLyric: 'Lyrics',
      searchPlaceholder: 'Search songs, artists or genres',
      search: 'Search',
      searching: 'Searching…',
      emptyTitle: 'What do you want to hear?',
      emptyHint: 'Only free-to-listen music shows by default: free tracks from the three platforms, CC-licensed music, radio, and your own files.',
      noResults: 'Nothing found',
      noResultsHint: 'Try "CC music" or "radio", or turn off Free only to see VIP tracks.',
      selectSource: 'Pick at least one source',
      allVip: 'All of these results are VIP tracks',
      allVipHint: 'Turn Free only off to see them; they usually only play on the source site.',
      queueEmpty: 'The queue is empty',
      queueHint: 'Playing a result makes this page of results your queue.',
      queueReplaced: 'Queue replaced with this page of results',
      undo: 'Undo',
      undoDone: 'Previous queue restored',
      favEmpty: 'No favourites yet',
      favHint: 'Tap ♡ on a song to keep it here.',
      lyricEmpty: 'No lyrics',
      lyricLoading: 'Loading lyrics…',
      lyricUnsupported: 'This source does not serve lyrics here',
      lyricHint: 'Lyrics appear automatically for NetEase tracks.',
      play: 'Play',
      pause: 'Pause',
      next: 'Next',
      prev: 'Previous',
      addQueue: 'Add to queue',
      remove: 'Remove',
      clear: 'Clear queue',
      queueCount: '{n} tracks',
      favorite: 'Favourite',
      unfavorite: 'Remove favourite',
      volume: 'Volume',
      modeLoop: 'Repeat all',
      modeOne: 'Repeat one',
      modeShuffle: 'Shuffle',
      openSource: 'Open on the source site',
      openDetail: 'Lyrics view',
      unavailable: 'Unavailable',
      loading: 'Loading…',
      resolveFail: 'This track cannot be played right now',
      vipBlocked: 'VIP or licensed track, playable on the source site only',
      noSource: 'No free stream available right now',
      playBlocked: 'The browser blocked playback, press play again',
      networkError: 'Request failed, check the network',
      apiDown: 'The player backend is not ready',
      apiDownHint: 'The Host-side /music/api routes did not answer. Reload the page, or toggle the plugin off and on.',
      nothingPlaying: 'Nothing playing',
      pickSong: 'Pick a song from the search results',
      added: 'Added to queue',
      alreadyInQueue: 'Already in the queue',
      favorited: 'Added to favourites',
      unfavorited: 'Removed from favourites',
      queueCleared: 'Queue cleared',
      retry: 'Retry',
      progress: 'Playback position',
      muted: 'Mute',
      unmute: 'Unmute',
      vipBadge: 'VIP',
      vipHint: 'VIP track, usually only playable on the source site',
      unplayable: 'Blocked',
      sourcesReady: '{n} sources online',
      freeOnly: 'Free only',
      hiddenVip: '{n} VIP tracks hidden',
      showAll: 'Show all',
      chartOfficial: 'Official chart',
      chartDerived: 'Unofficial: NetEase playlist "{name}"',
      chartDerivedShort: 'Unofficial playlist',
      chartFree: '{free}/{total} free to play',
      chartLoading: 'Loading chart…',
      chartEmpty: 'This chart is unavailable',
      chartRetry: 'Fetch again',
      chartVipNote: 'Charts include VIP tracks; those open on the source site only',
      localPick: 'Pick local files',
      localFile: 'Local file',
      localHint: 'Local files last for this session only; pick them again after a reload.',
      live: 'Live',
      licenseLabel: 'Licence',
      srcNetease: 'NetEase',
      srcQq: 'QQ Music',
      srcKugou: 'Kugou',
      srcBilibili: 'Bilibili',
      srcCcmixter: 'CC music',
      srcSomafm: 'Radio',
      srcQishui: 'Qishui',
      srcLocal: 'Local',
      videoTag: 'Video',
      watchVideo: 'Watch',
      listenOnly: 'Audio only',
      backToList: 'Back to list',
      videoHint: 'Video plays in Bilibili’s official player; pause and progress are controlled there',
      videoSeekHint: 'Adjust video progress in the Bilibili player',
      listenBar: 'Playing video audio',
      floatMode: 'Floating',
      dockBack: 'Back to panel',
      floatBar: 'Video is playing in a desktop window',
      motionOn: 'Enable motion',
      motionOff: 'Disable motion',
    }

    function translator(active) {
      const dict = /^zh/i.test(active || '') ? ZH : EN
      return (key, vars) => {
        let text = dict[key]
        if (text === undefined) text = EN[key]
        if (text === undefined) return key
        if (vars) {
          for (const name of Object.keys(vars)) {
            text = text.split('{' + name + '}').join(String(vars[name]))
          }
        }
        return text
      }
    }

    function useTranslator(locale) {
      const [snapshot, setSnapshot] = useState(() => {
        try {
          return locale && typeof locale.getSnapshot === 'function' ? locale.getSnapshot() : null
        } catch {
          return null
        }
      })
      useEffect(() => {
        if (!locale || typeof locale.subscribe !== 'function') return undefined
        return locale.subscribe(() => {
          try {
            setSnapshot(locale.getSnapshot())
          } catch {
            /* keep the previous snapshot */
          }
        })
      }, [locale])
      const active =
        snapshot && snapshot.active
          ? snapshot.active
          : typeof navigator !== 'undefined' && navigator.language
            ? navigator.language
            : 'zh'
      const t = useMemo(() => translator(active), [active])
      return { t, active }
    }

    // ------------------------------------------------------------ artwork

    const ICONS = {
      note: { fill: true, paths: ['M9.6 19.4a2.6 2.6 0 1 0 0-5.2 2.6 2.6 0 0 0 0 5.2z', 'M12.2 16.6V6.2l7.2-1.6v3.2l-5.2 1.2v7.6a2.6 2.6 0 1 1-2-2.5z'] },
      play: { fill: true, paths: ['M8.4 5.6v12.8L19 12z'] },
      pause: { fill: true, paths: ['M8 5.6h3v12.8H8z', 'M13.4 5.6h3v12.8h-3z'] },
      prev: { fill: true, paths: ['M7 5.6h2.2v12.8H7z', 'M19 6.4 10.6 12 19 17.6z'] },
      next: { fill: true, paths: ['M16.8 5.6H19v12.8h-2.2z', 'M5 6.4 13.4 12 5 17.6z'] },
      plus: { fill: true, paths: ['M11 4.8h2v6.2h6.2v2H13v6.2h-2v-6.2H4.8v-2H11z'] },
      heart: { fill: true, paths: ['M12 20.1 10.9 19C6.1 14.7 3.2 12 3.2 8.7 3.2 6.1 5.2 4.1 7.8 4.1c1.5 0 3 .7 4.2 2.1C13.2 4.8 14.7 4.1 16.2 4.1c2.6 0 4.6 2 4.6 4.6 0 3.3-2.9 6-7.7 10.3z'] },
      heartOutline: { paths: ['M12 19.5C7.3 15.2 4.6 12.6 4.6 9.6c0-2 1.5-3.5 3.4-3.5 1.3 0 2.5.7 3.6 2.1l.4.5.4-.5c1.1-1.4 2.3-2.1 3.6-2.1 1.9 0 3.4 1.5 3.4 3.5 0 3-2.7 5.6-7.4 9.9z'] },
      trash: { paths: ['M5.5 7.5h13', 'M10 7.5V5.4h4v2.1', 'M7.4 7.5 8.3 19h7.4l.9-11.5'] },
      chevronDown: { paths: ['M6.5 9.5 12 15l5.5-5.5'] },
      chevronUp: { paths: ['M6.5 14.5 12 9l5.5 5.5'] },
      volume: { fill: true, paths: ['M4 9.2h3.6L12.6 5v14L7.6 14.8H4z'] },
      mute: { fill: true, paths: ['M4 9.2h3.6L12.6 5v14L7.6 14.8H4z'] },
      loop: { paths: ['M4.8 12V9.4a3 3 0 0 1 3-3h9.4l-2.2-2.2', 'M19.2 12v2.6a3 3 0 0 1-3 3H6.8l2.2 2.2'] },
      repeatOne: { paths: ['M4.8 12V9.4a3 3 0 0 1 3-3h9.4l-2.2-2.2', 'M19.2 12v2.6a3 3 0 0 1-3 3H6.8l2.2 2.2', 'M12 9.6v4.8'] },
      shuffle: { paths: ['M3.6 7.6h3.2L15 17.4h3.4', 'M15 7.6h3.4L10.2 16.6 4.4 17.4', 'M16.6 4.9l2.4 2.7-2.4 2.7', 'M16.6 14.7l2.4 2.7-2.4 2.7'] },
      external: { paths: ['M14 5h5v5', 'M19 5l-7.6 7.6', 'M17.4 13.6V18a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V7.4a1 1 0 0 1 1-1h4.4'] },
      folder: { paths: ['M4 7.5a1.5 1.5 0 0 1 1.5-1.5h3.4l1.8 2h7.8A1.5 1.5 0 0 1 20 9.5v7.9a1.5 1.5 0 0 1-1.5 1.6h-13A1.5 1.5 0 0 1 4 17.4z'] },
      locate: { paths: ['M12 3v4', 'M12 17v4', 'M3 12h4', 'M17 12h4', 'M12 8.2a3.8 3.8 0 1 0 0 7.6 3.8 3.8 0 0 0 0-7.6z'] },
      monitor: { paths: ['M4 5.5h16v10H4z', 'M9 19h6', 'M12 15.5V19'] },
      headphones: { paths: ['M5 15v-3a7 7 0 0 1 14 0v3', 'M3.5 15h3v4.5h-3z', 'M17.5 15h3v4.5h-3z'] },
      motion: { paths: ['M3 9c3-3.5 6 3.5 9 0s6-3.5 9 0', 'M3 15c3-3.5 6 3.5 9 0s6-3.5 9 0'] },
      list: { paths: ['M4 7h11', 'M4 12h11', 'M4 17h7', 'M18 9.5l3 2.5-3 2.5'] },
    }

    function Icon({ name, size = 16, style }) {
      const def = ICONS[name] || ICONS.note
      return h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: def.fill ? 'currentColor' : 'none',
          stroke: def.fill ? 'none' : 'currentColor',
          strokeWidth: def.fill ? 0 : 1.7,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': 'true',
          focusable: 'false',
          style,
        },
        def.paths.map((d, i) => h('path', { key: i, d })),
        name === 'mute'
          ? h('path', { d: 'M15.2 9.4l4.6 5.2M19.8 9.4l-4.6 5.2', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round' })
          : null,
      )
    }

    /** The mascot: a small whale drawn once and reused at four sizes. */
    function Whale({ width = 120, style, className }) {
      return h(
        'svg',
        {
          viewBox: '0 0 120 78',
          width,
          height: Math.round(width * 0.65),
          className,
          style,
          'aria-hidden': 'true',
          focusable: 'false',
        },
        h('path', { d: 'M100 38c5-7 11-9 17-7-3 4-3 8 0 12-7 2-12-1-17-5z', fill: 'rgba(255,255,255,.5)' }),
        h('path', { d: 'M10 46c0-17 15-30 36-30 19 0 33 9 42 22l12 2c-2 5-7 8-13 8-7 13-22 20-40 20C21 68 10 58 10 46z', fill: '#d6e9ff' }),
        h('path', { d: 'M22 56c8 6 18 8 29 8 11 0 21-3 28-8-9 6-19 8-29 8s-20-2-28-8z', fill: '#9cc4ee' }),
        h('path', { d: 'M58 58c3 4 7 6 11 5-3 3-8 3-12 1z', fill: '#a8cdf0' }),
        h('circle', { cx: 38, cy: 41, r: 2.6, fill: '#0b223d' }),
        h('path', { d: 'M40 16c-2-5 0-9 4-12-2 4-2 7-1 10z', fill: '#ffffff', opacity: 0.85 }),
        h('circle', { cx: 46, cy: 6, r: 2.1, fill: '#ffffff', opacity: 0.55 }),
        h('circle', { cx: 52, cy: 2, r: 1.4, fill: '#ffffff', opacity: 0.35 }),
      )
    }

    /** Average colour of a cover, softened so it only ever acts as a wash. */
    function useCoverTint(cover) {
      const [tint, setTint] = useState(null)
      useEffect(() => {
        if (!cover) {
          setTint(null)
          return undefined
        }
        let cancelled = false
        const image = new Image()
        image.crossOrigin = 'anonymous'
        const finish = (value) => {
          if (!cancelled) setTint(value)
        }
        image.onload = () => {
          try {
            const size = 12
            const canvas = document.createElement('canvas')
            canvas.width = size
            canvas.height = size
            const context = canvas.getContext('2d')
            context.drawImage(image, 0, 0, size, size)
            const data = context.getImageData(0, 0, size, size).data
            let r = 0
            let g = 0
            let b = 0
            let count = 0
            for (let i = 0; i < data.length; i += 4) {
              if (data[i + 3] < 160) continue
              r += data[i]
              g += data[i + 1]
              b += data[i + 2]
              count += 1
            }
            if (!count) {
              finish(null)
              return
            }
            const soft = (value) => Math.round(value * 0.72 + 255 * 0.28)
            finish({
              r: soft(r / count),
              g: soft(g / count),
              b: soft(b / count),
            })
          } catch {
            finish(null)
          }
        }
        image.onerror = () => finish(null)
        image.src = cover
        return () => {
          cancelled = true
        }
      }, [cover])
      return tint
    }

    async function apiGet(path, params) {
      const search = new URLSearchParams()
      for (const key of Object.keys(params || {})) {
        const value = params[key]
        if (value !== undefined && value !== null) search.set(key, String(value))
      }
      const response = await fetch(API_BASE + path + '?' + search.toString(), {
        headers: { accept: 'application/json' },
        cache: 'no-store',
      })
      const text = await response.text()
      if (!text) throw new Error('HTTP ' + response.status)
      try {
        return JSON.parse(text)
      } catch {
        throw new Error('HTTP ' + response.status + ' (not JSON)')
      }
    }

    function loadStore() {
      try {
        const raw = window.localStorage.getItem(STORE_KEY)
        if (!raw) return {}
        const parsed = JSON.parse(raw)
        return parsed && typeof parsed === 'object' ? parsed : {}
      } catch {
        return {}
      }
    }

    function saveStore(value) {
      try {
        window.localStorage.setItem(STORE_KEY, JSON.stringify(value))
      } catch {
        /* storage may be unavailable */
      }
    }

    function trackKey(item) {
      return item && item.source && item.id ? item.source + '|' + item.id : ''
    }

    function sameTrack(a, b) {
      return !!a && !!b && a.source === b.source && String(a.id) === String(b.id)
    }

    function formatTime(seconds) {
      if (!Number.isFinite(seconds) || seconds < 0) return '0:00'
      const total = Math.floor(seconds)
      const mins = Math.floor(total / 60)
      const secs = total % 60
      return mins + ':' + (secs < 10 ? '0' : '') + secs
    }

    function parseLrc(text) {
      const lines = []
      const timeTag = /\[(\d{1,2}):(\d{1,2})(?:[.:](\d{1,3}))?\]/g
      for (const raw of String(text || '').split(/\r?\n/)) {
        const stamps = []
        let match
        timeTag.lastIndex = 0
        while ((match = timeTag.exec(raw)) !== null) {
          const minutes = Number(match[1])
          const seconds = Number(match[2])
          const fraction = match[3] ? Number('0.' + match[3]) : 0
          stamps.push(minutes * 60 + seconds + fraction)
        }
        if (!stamps.length) continue
        const content = raw.replace(timeTag, '').trim()
        if (!content) continue
        for (const at of stamps) lines.push({ at, text: content })
      }
      lines.sort((a, b) => a.at - b.at)
      return lines
    }

    const ASSET_HERO = '/music/api/asset?name=hero.webp'
    const ASSET_PLAY = '/music/api/asset?name=play.png'
    const FALLBACK_GRADIENT = 'linear-gradient(135deg,#1f2c55,#4a6bb5)'

    function artworkStyle(cover) {
      return cover ? { backgroundImage: 'url("' + String(cover).replace(/"/g, '%22') + '")' } : { backgroundImage: FALLBACK_GRADIENT }
    }

    function Art({ item, size }) {
      const style = { width: size, height: size, borderRadius: size >= 44 ? 12 : 9 }
      if (item && item.cover) {
        return h('span', { className: 'mp-art', style: Object.assign({}, style, artworkStyle(item.cover)) })
      }
      return h('span', { className: 'mp-art mp-art--empty', style }, h(Whale, { width: Math.round(size * 1.15) }))
    }

    const CSS = `
.mp-root{--mp-r-xl:18px;--mp-r-lg:14px;--mp-r-md:11px;--mp-r-sm:8px;--mp-shadow-1:0 1px 2px rgba(12,22,38,.06);--mp-shadow-2:0 10px 28px rgba(12,22,38,.12);--mp-shadow-3:0 8px 22px rgba(12,22,38,.14);--mp-fast:100ms;--mp-base:180ms;--mp-ease:cubic-bezier(.22,.61,.36,1);position:fixed;top:var(--mp-top,64px);right:var(--mp-right,20px);z-index:1;display:flex;flex-direction:column;align-items:flex-end;gap:8px;pointer-events:auto;font-size:14px;line-height:1.55;color:var(--dsw-alias-label-primary)}

.mp-root *{box-sizing:border-box}
.mp-panel{position:relative;display:flex;flex-direction:column;width:392px;max-width:calc(100vw - 40px);height:min(604px,calc(100dvh - var(--mp-top,64px) - 16px));min-height:300px;border-radius:var(--mp-r-xl);background:color-mix(in srgb,var(--dsw-alias-bg-layer-1) 70%,transparent);backdrop-filter:blur(22px) saturate(1.15);-webkit-backdrop-filter:blur(22px) saturate(1.15);border:1px solid var(--dsw-alias-border-l1);box-shadow:inset 0 2px 0 var(--mp-tint-line,transparent),var(--mp-shadow-2);overflow:hidden;transform-origin:top right;animation:mp-pop var(--mp-base) var(--mp-ease)}
@keyframes mp-pop{from{opacity:0;transform:translateY(-6px) scale(.985)}to{opacity:1;transform:none}}
.mp-panel-bg{position:absolute;inset:-30px;background-size:cover;background-position:50% 20%;filter:blur(30px) saturate(1.05);opacity:.5;transform:scale(1.12);pointer-events:none;z-index:0}
.mp-panel-scrim{position:absolute;inset:0;background:color-mix(in srgb,var(--dsw-alias-bg-layer-1) 58%,transparent);pointer-events:none;z-index:0}
.mp-hero--plain{background:transparent;color:var(--dsw-alias-label-primary)}
.mp-hero--plain .mp-hero-sub{color:var(--dsw-alias-label-secondary)}
.mp-hero--plain .mp-hero-lyric{color:var(--dsw-alias-label-tertiary)}
.mp-hero--plain .mp-iconbtn{color:var(--dsw-alias-label-secondary)}
.mp-hero--plain .mp-iconbtn:hover{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary)}
.mp-hero{position:relative;overflow:hidden;flex:none;color:#fff;z-index:1;background:linear-gradient(150deg,#0e1730 0%,#1b2c52 58%,#33558f 100%);cursor:grab;user-select:none;touch-action:none;min-height:74px}
.mp-hero:active{cursor:grabbing}
.mp-hero-bg{position:absolute;inset:-28px;background-size:cover;background-position:center;filter:blur(24px) saturate(1.25);opacity:.75;transform:scale(1.1);pointer-events:none}
.mp-hero-scrim{position:absolute;inset:0;background:linear-gradient(180deg,rgba(4,16,32,.18) 0%,rgba(4,16,32,.5) 55%,rgba(4,16,32,.8) 100%);pointer-events:none}
.mp-hero-body{position:relative;display:flex;align-items:center;gap:9px;padding:9px 42px 9px 10px;min-height:74px}
.mp-hero-art-wrap{flex:none;width:46px;height:46px;display:flex;align-items:center;justify-content:center;border-radius:12px;cursor:pointer;touch-action:none}
.mp-hero-art{display:block;width:46px;height:46px;border-radius:var(--mp-r-lg);background-size:cover;background-position:center;box-shadow:0 4px 10px rgba(0,0,0,.25)}
.mp-hero-text{min-width:0;flex:1;display:flex;flex-direction:column;gap:2px}
.mp-hero-title{font-size:14.5px;font-weight:700;letter-spacing:.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mp-hero-sub{font-size:12px;color:rgba(255,255,255,.75);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mp-hero-lyric{font-size:12px;color:rgba(255,255,255,.9);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mp-hero-actions{position:absolute;top:5px;right:5px;display:flex;gap:0;z-index:2}.mp-hero-avatar{width:46px;height:46px;border-radius:12px;object-fit:cover;object-position:50% 14%;display:block;background:#1f2c55}.mp-poster{display:block;width:132px;height:176px;margin:0 auto 8px;border-radius:16px;object-fit:cover;object-position:50% 10%;box-shadow:var(--mp-shadow-2)}
.mp-hero .mp-iconbtn{color:rgba(255,255,255,.88)}
.mp-hero .mp-iconbtn:hover{background:rgba(255,255,255,.16);color:#fff}



.mp-iconbtn{width:28px;height:28px;border:0;border-radius:var(--mp-r-sm);background:transparent;color:var(--dsw-alias-label-secondary);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;padding:0;text-decoration:none;transition:background-color var(--mp-fast) var(--mp-ease),color var(--mp-fast) var(--mp-ease),transform 90ms var(--mp-ease)}
.mp-iconbtn:hover{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);transform:translateY(-1px)}
.mp-iconbtn:active{transform:scale(.94)}.mp-iconbtn[disabled]{opacity:.4;cursor:default;transform:none}
.mp-iconbtn:focus-visible,.mp-row-hit:focus-visible,.mp-mini:focus-visible,.mp-tab:focus-visible,.mp-chip:focus-visible,.mp-primary:focus-visible,.mp-play:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}
.mp-tabs{position:relative;display:flex;gap:4px;padding:6px 10px;border-bottom:none;overflow-x:auto;scrollbar-width:none}
.mp-tab-slider{position:absolute;top:6px;bottom:6px;left:0;border-radius:999px;background:var(--mp-tint,var(--dsw-alias-bg-layer-2));transition:transform var(--mp-base) var(--mp-ease),width var(--mp-base) var(--mp-ease),opacity var(--mp-fast) linear;pointer-events:none;z-index:0}
.mp-tabs::-webkit-scrollbar{display:none}
.mp-tab{position:relative;z-index:1;border:0;background:transparent;color:var(--dsw-alias-label-secondary);font-size:13.5px;padding:5px 10px;cursor:pointer;border-radius:999px;white-space:nowrap;flex:none;transition:color var(--mp-fast) var(--mp-ease),transform 90ms var(--mp-ease)}
.mp-tab:hover{color:var(--dsw-alias-label-primary)}.mp-tab:active{transform:scale(.97)}
.mp-tab.is-active{background:transparent;color:var(--dsw-alias-label-primary);font-weight:600}
.mp-content{display:flex;flex-direction:column;flex:1;min-height:0;position:relative;z-index:1}
.mp-video-placeholder{width:100%;aspect-ratio:16/9;flex:none;background:#000;position:relative;z-index:1}
.mp-video-win{position:fixed;z-index:3;overflow:hidden;background:#000;border-radius:var(--mp-r-lg);box-shadow:var(--mp-shadow-3)}
.mp-video-win.is-docked{border-radius:0;box-shadow:none}
.mp-video-win.is-hidden{left:0;top:0;width:1px;height:1px;opacity:0;pointer-events:none;border-radius:0;box-shadow:none}
.mp-video-body{position:absolute;left:0;right:0;top:0;bottom:0}
.mp-video-win.is-float .mp-video-body{top:26px}
.mp-video-frame{position:absolute;inset:0;width:100%;height:100%;border:0;display:block}
.mp-float-bar{position:absolute;left:0;right:0;top:0;height:26px;z-index:2;display:flex;align-items:center;gap:4px;padding:0 6px;background:rgba(8,20,36,.94);color:#fff;font-size:10.5px;cursor:grab;user-select:none;touch-action:none}
.mp-float-bar:active{cursor:grabbing}
.mp-float-title{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mp-float-btn{width:20px;height:20px;border:0;border-radius:5px;background:rgba(255,255,255,.16);color:#fff;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;padding:0}
.mp-float-btn:hover{background:rgba(255,255,255,.28)}
.mp-video-bar{display:flex;align-items:center;gap:8px;padding:8px 10px;border-bottom:1px solid var(--dsw-alias-border-l1);flex:none;position:relative;z-index:1;color:var(--dsw-alias-label-secondary)}
.mp-video-bar-text{min-width:0;flex:1;display:flex;flex-direction:column;gap:1px}
.mp-video-bar-title{font-size:13px;font-weight:600;color:var(--dsw-alias-label-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mp-video-bar-sub{font-size:12px;color:var(--dsw-alias-label-caption);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mp-tag--video{color:var(--dsw-alias-brand-primary);border-color:var(--dsw-alias-brand-primary)}
.mp-badge{display:inline-block;margin-left:5px;font-size:11px;font-weight:600;color:var(--dsw-alias-label-caption)}
.mp-searchbar{display:flex;align-items:center;gap:6px;padding:8px 10px 6px}.mp-chart-refresh{margin-left:2px;flex:none}
.mp-input{flex:1;min-width:0;height:32px;border-radius:var(--mp-r-md);border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-base);color:inherit;font-size:14px;padding:0 10px;outline:none;transition:border-color var(--mp-fast) var(--mp-ease),box-shadow var(--mp-fast) var(--mp-ease)}
.mp-input::placeholder{color:var(--dsw-alias-label-caption)}
.mp-input:focus{border-color:var(--dsw-alias-brand-primary)}
.mp-primary{height:32px;padding:0 14px;border-radius:var(--mp-r-md);border:1px solid transparent;background:var(--dsw-alias-brand-primary);color:#fff;font-size:13px;font-weight:600;cursor:pointer;flex:none;transition:transform 90ms var(--mp-ease),opacity var(--mp-fast) linear}
.mp-primary:hover{transform:translateY(-1px)}.mp-primary:active{transform:scale(.97)}.mp-primary:disabled{opacity:.55;cursor:default;transform:none}
.mp-chips{display:flex;flex-wrap:wrap;gap:6px;padding:2px 12px 8px;align-items:center}
.mp-chips--scroll{flex-wrap:wrap;overflow:hidden;max-height:64px;padding-bottom:6px}
.mp-chips--scroll::-webkit-scrollbar{display:none}
.mp-chips--scroll .mp-chip{flex:none}
.mp-chip{border:1px solid var(--dsw-alias-border-l1);background:transparent;color:var(--dsw-alias-label-secondary);font-size:12px;padding:4px 10px;border-radius:999px;cursor:pointer;display:inline-flex;align-items:center;gap:4px;transition:background-color var(--mp-fast) var(--mp-ease),border-color var(--mp-fast) var(--mp-ease),color var(--mp-fast) var(--mp-ease),transform 90ms var(--mp-ease)}.mp-chip:active{transform:scale(.96)}
.mp-chip:hover{color:var(--dsw-alias-label-primary);border-color:var(--dsw-alias-border-l2)}
.mp-chip.is-on{color:var(--dsw-alias-label-primary);border-color:var(--dsw-alias-brand-primary);background:var(--dsw-alias-bg-layer-2)}
.mp-chip[aria-disabled="true"]{opacity:.5}
.mp-chip--action{border-style:dashed}
.mp-note{padding:6px 10px 10px;font-size:12px;color:var(--dsw-alias-label-caption)}
.mp-note--row{display:flex;align-items:center;gap:8px;padding:4px 10px 8px}
.mp-body{flex:1;min-height:0;overflow:auto;padding:2px 8px 8px;overscroll-behavior:contain}
.mp-body--lyric{display:flex;flex-direction:column;overflow:hidden;padding:0}
.mp-warn{margin:6px 6px 8px;padding:8px 10px;border-radius:10px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-secondary);font-size:11.5px;line-height:1.55}
.mp-warn-row{display:flex;align-items:center;gap:8px;margin-top:6px}
.mp-ghost{border:1px solid var(--dsw-alias-border-l2);background:transparent;color:var(--dsw-alias-label-primary);font-size:12px;border-radius:var(--mp-r-sm);padding:2px 9px;cursor:pointer;white-space:nowrap;text-decoration:none;display:inline-flex;align-items:center;transition:border-color var(--mp-fast) var(--mp-ease),background-color var(--mp-fast) var(--mp-ease),transform 90ms var(--mp-ease)}.mp-ghost:active{transform:scale(.96)}
.mp-ghost:hover{border-color:var(--dsw-alias-brand-primary)}
.mp-empty{padding:26px 18px;text-align:center;color:var(--dsw-alias-label-caption)}
.mp-empty-title{font-size:15px;font-weight:600;color:var(--dsw-alias-label-primary);margin-bottom:4px}
.mp-empty-hint{font-size:13px;line-height:1.6}
.mp-kw{display:flex;gap:6px;flex-wrap:wrap;justify-content:center;margin-top:10px}
.mp-row{display:flex;align-items:center;gap:2px;padding:4px 4px 4px 2px;border-radius:var(--mp-r-md);transition:background-color var(--mp-fast) var(--mp-ease)}
.mp-row:hover,.mp-row:focus-within{background:var(--dsw-alias-bg-layer-2)}
.mp-row.is-current{background:var(--dsw-alias-bg-layer-2)}
.mp-row-hit{display:flex;align-items:center;gap:9px;min-width:0;flex:1;padding:2px 4px;border-radius:8px;cursor:pointer;outline:none;background:transparent;border:0;text-align:left;color:inherit;font:inherit}
.mp-rank{width:16px;flex:none;text-align:right;font-size:10px;color:var(--dsw-alias-label-caption);font-variant-numeric:tabular-nums}
.mp-row.is-current .mp-name{color:var(--dsw-alias-brand-primary);font-weight:600}
.mp-art{display:inline-flex;align-items:center;justify-content:center;flex:none;background-size:cover;background-position:center;border-radius:var(--mp-r-md);overflow:hidden}
.mp-art--empty{background-image:linear-gradient(135deg,#1f2c55,#4a6bb5)}
.mp-row-meta{min-width:0;flex:1}
.mp-name{font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mp-byline{font-size:12px;color:var(--dsw-alias-label-caption);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:1px}
.mp-row-actions{display:flex;align-items:center;gap:1px;flex:none}
.mp-tag{font-size:11px;color:var(--dsw-alias-label-caption);border:1px solid var(--dsw-alias-border-l1);border-radius:6px;padding:0 5px;line-height:16px;white-space:nowrap;margin-left:2px}
.mp-tag--vip{color:var(--dsw-alias-state-warn-primary);border-color:var(--dsw-alias-state-warn-primary)}
.mp-tag--fail{color:var(--dsw-alias-state-error-primary);border-color:var(--dsw-alias-state-error-primary)}
.mp-tag--live{color:var(--dsw-alias-brand-primary);border-color:var(--dsw-alias-brand-primary)}
.mp-skeleton{height:44px;margin:4px 6px;border-radius:var(--mp-r-md);background:linear-gradient(90deg,var(--dsw-alias-bg-layer-1),var(--dsw-alias-bg-layer-2),var(--dsw-alias-bg-layer-1));background-size:200% 100%;animation:mp-shimmer 1.6s ease-in-out infinite;opacity:.85}
@keyframes mp-shimmer{from{background-position:200% 0}to{background-position:-200% 0}}
.mp-player{border-top:1px solid var(--mp-tint,var(--dsw-alias-border-l1));background:color-mix(in srgb,var(--dsw-alias-bg-base) 70%,transparent);position:relative;z-index:1;padding:8px 12px 10px;flex:none}
.mp-now{display:flex;align-items:center;gap:9px;min-width:0}.mp-bar-lyric{font-size:11px;color:var(--dsw-alias-label-caption);text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:3px;min-height:16px}
.mp-now-meta{min-width:0;flex:1}
.mp-now-name{font-size:14.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer}.mp-now-art-btn{display:inline-flex;flex:none;padding:0;border:0;background:transparent;cursor:pointer}.mp-detail{position:absolute;inset:0;z-index:5;display:flex;flex-direction:column;background:color-mix(in srgb,var(--dsw-alias-bg-layer-1) 88%,transparent);backdrop-filter:blur(8px);animation:mp-pop 160ms var(--mp-ease)}.mp-detail-head{display:flex;align-items:center;gap:8px;padding:8px 10px;border-bottom:1px solid var(--dsw-alias-border-l1);flex:none}.mp-detail-meta{min-width:0;flex:1}.mp-detail-name{font-size:15px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mp-detail-by{font-size:12px;color:var(--dsw-alias-label-caption);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mp-detail-art-wrap{display:flex;justify-content:center;padding:14px 0 6px;flex:none}.mp-detail-art{width:110px;height:110px;border-radius:16px;background-size:cover;background-position:center;box-shadow:var(--mp-shadow-2)}.mp-detail-lyrics{flex:1;min-height:0;overflow:auto;padding:8px 18px 12px;font-size:15.5px;line-height:2;color:var(--dsw-alias-label-caption);text-align:center;overscroll-behavior:contain}.mp-detail-line{padding:2px 0;cursor:pointer;transition:color var(--mp-fast) var(--mp-ease)}.mp-detail-line:hover{color:var(--dsw-alias-label-primary)}.mp-detail-line.is-active{color:var(--dsw-alias-label-primary);font-weight:600}.mp-detail-hint{padding:20px;text-align:center;font-size:13px;color:var(--dsw-alias-label-caption)}.mp-detail-foot{border-top:1px solid var(--dsw-alias-border-l1);padding:8px 12px 10px;flex:none}.mp-queue-list{text-align:left;padding:4px 8px 8px}.mp-queue-list .mp-row{background:transparent}.mp-detail-controls{display:flex;align-items:center;justify-content:center;gap:14px;margin-top:6px}
.mp-now-by{font-size:12px;color:var(--dsw-alias-label-caption);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mp-now-by.is-warn{color:var(--dsw-alias-state-error-primary)}
.mp-progress{display:flex;align-items:center;gap:8px;margin-top:6px;font-size:11.5px;color:var(--dsw-alias-label-caption);font-variant-numeric:tabular-nums}
.mp-seek{position:relative;flex:1;min-width:0;height:18px;display:flex;align-items:center;cursor:pointer;touch-action:none;border-radius:6px;outline:none}
.mp-seek:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}
.mp-seek-track{position:relative;width:100%;height:4px;border-radius:999px;background:var(--dsw-alias-border-l2);transition:height var(--mp-fast) var(--mp-ease)}
.mp-seek:hover .mp-seek-track,.mp-seek:focus-visible .mp-seek-track{height:6px}
.mp-seek-fill{position:absolute;left:0;top:0;bottom:0;border-radius:999px;background:var(--dsw-alias-brand-primary)}
.mp-seek-thumb{position:absolute;top:50%;width:12px;height:12px;margin-left:-6px;border-radius:50%;background:var(--dsw-alias-brand-primary);transform:translateY(-50%) scale(0);transition:transform var(--mp-fast) var(--mp-ease);box-shadow:0 1px 3px rgba(0,0,0,.25)}
.mp-seek:hover .mp-seek-thumb,.mp-seek:focus-visible .mp-seek-thumb{transform:translateY(-50%) scale(1)}
.mp-seek.is-disabled{opacity:.45;cursor:not-allowed}
.mp-vswitch{display:inline-flex;align-items:center;gap:2px;padding:2px;border-radius:12px;background:var(--dsw-alias-bg-layer-2)}
.mp-vswitch-btn{width:42px;height:36px;border:0;border-radius:10px;background:transparent;color:var(--dsw-alias-label-secondary);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;transition:background-color var(--mp-fast) var(--mp-ease),color var(--mp-fast) var(--mp-ease),transform 90ms var(--mp-ease)}
.mp-vswitch-btn:hover{color:var(--dsw-alias-label-primary)}
.mp-vswitch-btn:active{transform:scale(.94)}
.mp-vswitch-btn.is-on{background:var(--dsw-alias-bg-base);color:var(--dsw-alias-brand-primary);box-shadow:var(--mp-shadow-1)}
.mp-range{-webkit-appearance:none;appearance:none;flex:1;height:4px;border-radius:999px;background:linear-gradient(to right,var(--dsw-alias-brand-primary) var(--mp-fill,0%),var(--dsw-alias-border-l2) var(--mp-fill,0%));cursor:pointer;outline:none;min-width:0}
.mp-range::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:10px;height:10px;border-radius:50%;background:var(--dsw-alias-brand-primary);border:0}
.mp-range::-moz-range-thumb{width:10px;height:10px;border:0;border-radius:50%;background:var(--dsw-alias-brand-primary)}
.mp-controls{display:flex;align-items:center;gap:8px;margin-top:8px}
.mp-controls .mp-iconbtn{width:36px;height:36px}
.mp-ctl-side{display:flex;align-items:center;gap:2px;flex:1;min-width:0}.mp-ctl-side--right{justify-content:flex-end}.mp-ctl-center{display:flex;align-items:center;gap:10px;flex:none}.mp-ctl-queue{position:relative}.mp-queue-count{position:absolute;top:-2px;right:-4px;min-width:15px;height:15px;padding:0 3px;border-radius:999px;background:var(--dsw-alias-brand-primary);color:#fff;font-size:10px;line-height:15px;text-align:center}.mp-ctl-lg{width:36px;height:36px}
.mp-play{position:relative;width:56px;height:56px;padding:0;border:0;background:transparent;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;flex:none}.mp-play-img{width:56px;height:56px;display:block;filter:drop-shadow(0 6px 14px rgba(12,22,38,.3));transition:transform 100ms var(--mp-ease),filter 100ms var(--mp-ease)}.mp-play:hover .mp-play-img{transform:translateY(-1px) scale(1.03)}.mp-play:active .mp-play-img{transform:scale(.95)}.mp-play[disabled] .mp-play-img{opacity:.45;filter:none}.mp-play-state{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#fff;filter:drop-shadow(0 2px 6px rgba(0,20,60,.6));pointer-events:none}.mp-play-spinner{position:absolute;inset:12px;border-radius:50%;border:2px solid rgba(255,255,255,.5);border-top-color:#fff;animation:mp-turn 900ms linear infinite}@keyframes mp-turn{to{transform:rotate(360deg)}}
.mp-play[disabled]{opacity:.45;cursor:default}
.mp-vol-wrap{position:relative;display:inline-flex}.mp-vol-pop{position:absolute;bottom:calc(100% + 8px);right:0;display:flex;flex-direction:column;align-items:center;gap:8px;padding:10px 8px;border-radius:14px;background:var(--dsw-alias-bg-overlay);border:1px solid var(--dsw-alias-border-l1);box-shadow:var(--mp-shadow-3);z-index:6}.mp-vol-slider{width:30px;height:104px;display:flex;align-items:center;justify-content:center}.mp-vol-range{width:104px;height:4px;transform:rotate(-90deg)}


.mp-mini{display:flex;align-items:center;gap:8px;padding:5px 10px 5px 5px;border-radius:999px;background:var(--dsw-alias-bg-layer-1);background:color-mix(in srgb,var(--dsw-alias-bg-layer-1) 86%,transparent);backdrop-filter:blur(16px) saturate(1.1);-webkit-backdrop-filter:blur(16px) saturate(1.1);border:1px solid var(--mp-tint,var(--dsw-alias-border-l1));box-shadow:var(--mp-shadow-3);cursor:grab;max-width:320px;user-select:none;text-align:left;color:inherit;font:inherit;touch-action:none;transition:transform 120ms var(--mp-ease),box-shadow 120ms var(--mp-ease)}
.mp-mini:active{cursor:grabbing}
.mp-mini:hover{border-color:var(--dsw-alias-border-l2)}
.mp-mini-badge{width:32px;height:32px;border-radius:50%;display:flex;align-items:center;justify-content:center;flex:none;overflow:hidden;background:linear-gradient(135deg,#232f66,#4a6bb5);color:#fff}
.mp-mini-art{width:32px;height:32px;border-radius:50%;flex:none;background-size:cover;background-position:center;background-color:#1f2c55}.mp-mini-avatar{width:30px;height:30px;border-radius:50%;object-fit:cover;object-position:50% 12%;display:block}
.mp-mini-meta{min-width:0;display:flex;flex-direction:column}
.mp-mini-name{font-size:13.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:150px}
.mp-mini-by{font-size:11.5px;color:var(--dsw-alias-label-caption);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:150px}
.mp-mini-btn{width:26px;height:26px;border-radius:50%;border:0;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;flex:none;padding:0}
.mp-mini-btn:hover{background:var(--dsw-alias-border-l2)}
.mp-flash{position:absolute;top:calc(100% + 8px);right:0;display:flex;align-items:center;gap:8px;max-width:300px;background:var(--dsw-alias-bg-overlay);border:1px solid var(--dsw-alias-border-l1);color:var(--dsw-alias-label-primary);font-size:12px;padding:6px 10px;border-radius:var(--mp-r-sm);box-shadow:var(--mp-shadow-3);animation:mp-toast-in 160ms var(--mp-ease)}
@keyframes mp-toast-in{from{opacity:0;transform:translateY(-4px)}to{opacity:1;transform:none}}
.mp-flash-text{min-width:0}
.mp-flash-btn{border:0;background:transparent;color:var(--dsw-alias-brand-primary);font-size:11.5px;font-weight:600;cursor:pointer;padding:0 2px;white-space:nowrap}
.mp-lyric-head{font-size:11px;color:var(--dsw-alias-label-caption);text-align:center;padding:8px 12px 4px;border-bottom:1px solid var(--dsw-alias-border-l1);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mp-lyric{flex:1;min-height:0;height:auto;overflow:auto;padding:10px 14px 16px;font-size:15px;line-height:1.9;color:var(--dsw-alias-label-caption);text-align:center;overscroll-behavior:contain}
.mp-lyric-line{padding:1px 0;transition:color .15s}
.mp-lyric-line.is-active{color:var(--dsw-alias-label-primary);font-weight:600}
@media (prefers-reduced-motion:reduce){.mp-skeleton{animation:none}}
`

    // ------------------------------------------------------------ component

    function MusicPlayer({ t, active }) {
      const initial = useRef(null)
      if (initial.current === null) initial.current = loadStore()
      const stored = initial.current || {}
      const isZh = /^zh/i.test(active || '')

      const [expanded, setExpanded] = useState(false)
      const [sources, setSources] = useState(stored.sources && typeof stored.sources === 'object' ? stored.sources : {})
      const [freeOnly, setFreeOnly] = useState(stored.freeOnly !== false)
      const [catalog, setCatalog] = useState([])
      const [apiReady, setApiReady] = useState(null)
      const [apiBusy, setApiBusy] = useState(false)
      const [charts, setCharts] = useState([])
      const [chartKey, setChartKey] = useState('hot')
      const [chartData, setChartData] = useState({})
      const [chartBusy, setChartBusy] = useState(false)
      const [chartError, setChartError] = useState('')
      const [query, setQuery] = useState('')
      const [results, setResults] = useState([])
      const [searching, setSearching] = useState(false)
      const [searchActive, setSearchActive] = useState(false)
      const [errors, setErrors] = useState([])
      const [queue, setQueue] = useState(() => (Array.isArray(stored.queue) ? stored.queue : []))
      const [index, setIndex] = useState(() => {
        const savedQueue = Array.isArray(stored.queue) ? stored.queue : []
        const savedIndex = Number.isInteger(stored.index) ? stored.index : -1
        return savedIndex >= 0 && savedIndex < savedQueue.length ? savedIndex : -1
      })
      const [playing, setPlaying] = useState(false)
      const [loadingTrack, setLoadingTrack] = useState(false)
      const [time, setTime] = useState(0)
      const [duration, setDuration] = useState(0)
      const [volume, setVolume] = useState(() => (typeof stored.volume === 'number' ? stored.volume : 0.75))
      const [muted, setMuted] = useState(false)
      const [volumeOpen, setVolumeOpen] = useState(false)
      const [mode, setMode] = useState(() => (stored.mode === 'one' || stored.mode === 'shuffle' ? stored.mode : 'loop'))
      const [favorites, setFavorites] = useState(() => (Array.isArray(stored.favorites) ? stored.favorites : []))
      const [flashState, setFlashState] = useState(null)
      const [failures, setFailures] = useState({})
      const [streamFailed, setStreamFailed] = useState(false)
      const [lyric, setLyric] = useState({ lines: [], error: '', supported: true, loading: false })
      const [videoView, setVideoView] = useState(stored.videoView === 'listen' ? 'listen' : 'stage')
      const [detailOpen, setDetailOpen] = useState(false)
      const [queueOpen, setQueueOpen] = useState(false)
      const [floatVideo, setFloatVideo] = useState(Boolean(stored.floatVideo))
      const [floatPos, setFloatPos] = useState(() => {
        const saved = stored.floatPos
        if (!saved || !Number.isFinite(saved.right) || !Number.isFinite(saved.bottom)) {
          return { right: 24, bottom: 24 }
        }
        return { right: saved.right, bottom: saved.bottom }
      })
      const [stageRect, setStageRect] = useState(null)
      const [viewport, setViewport] = useState(() => ({
        w: typeof window !== 'undefined' ? window.innerWidth : 1280,
        h: typeof window !== 'undefined' ? window.innerHeight : 800,
      }))
      const [pos, setPos] = useState(() => {
        const saved = stored.pos
        if (!saved || !Number.isFinite(saved.top) || !Number.isFinite(saved.right)) return null
        return { top: saved.top, right: saved.right }
      })

      const audioRef = useRef(null)
      const seqRef = useRef(0)
      const searchSeq = useRef(0)
      const nextRef = useRef(null)
      const lyricBoxRef = useRef(null)
      const detailLyricRef = useRef(null)
      const flashTimerRef = useRef(null)
      const seekRef = useRef(false)
      const undoRef = useRef(null)
      const dragRef = useRef(null)
      const swipeRef = useRef(null)
      const stageRef = useRef(null)
      const rootRef = useRef(null)
      const floatDragRef = useRef(null)
      const suppressClickUntilRef = useRef(0)
      const localUrlsRef = useRef(new Set())
      const localInputRef = useRef(null)
      const seekBarRef = useRef(null)
      const detailSeekRef = useRef(null)
      const seekCommitRef = useRef(null)
      const volRef = useRef(null)
      const stateRef = useRef({})
      const volumeRef = useRef(volume)
      const mutedRef = useRef(muted)

      const current = index >= 0 && queue[index] ? queue[index] : null
      stateRef.current = { queue, index, mode, current }
      volumeRef.current = volume
      mutedRef.current = muted

      const tint = useCoverTint(current && current.cover)
      const isVideo = !!current && current.source === 'bilibili'
      const videoEmbed =
        isVideo && current
          ? 'https://player.bilibili.com/player.html?bvid=' +
            encodeURIComponent(current.id) +
            '&autoplay=1&danmaku=0&high_quality=1&as_wide=1'
          : ''
      // collapsing the panel while a video is docked hands it over to the floating window
      const floatActive = isVideo && videoView === 'stage' && (floatVideo || !expanded)
      const watchStage = isVideo && videoView === 'stage' && !floatActive
      const floatStage = floatActive
      const listenMode = isVideo && videoView === 'listen'
      const watching = watchStage || floatStage
      const stageOpen = watchStage

      const useIsoLayoutEffect = React.useLayoutEffect || React.useEffect
      useIsoLayoutEffect(() => {
        if (!watchStage) return undefined
        const element = stageRef.current
        if (!element) return undefined
        const update = () => {
          const rect = element.getBoundingClientRect()
          setStageRect({
            left: Math.round(rect.left),
            top: Math.round(rect.top),
            width: Math.round(rect.width),
            height: Math.round(rect.height),
          })
        }
        update()
        let observer = null
        if (typeof ResizeObserver !== 'undefined') {
          observer = new ResizeObserver(update)
          observer.observe(element)
        }
        window.addEventListener('resize', update)
        return () => {
          if (observer) observer.disconnect()
          window.removeEventListener('resize', update)
        }
      }, [watchStage, expanded, pos, viewport])

      // blank click closes the panel; Escape closes it from anywhere
      useEffect(() => {
        if (!expanded) return undefined
        const onPointerDown = (event) => {
          const element = rootRef.current
          if (!element) return
          if (element.contains(event.target)) return
          setExpanded(false)
        }
        const onKeyDown = (event) => {
          if (event.key === 'Escape') {
            if (queueOpen) setQueueOpen(false)
            else if (detailOpen) setDetailOpen(false)
            else setExpanded(false)
          }
        }
        document.addEventListener('pointerdown', onPointerDown, true)
        document.addEventListener('keydown', onKeyDown, true)
        return () => {
          document.removeEventListener('pointerdown', onPointerDown, true)
          document.removeEventListener('keydown', onKeyDown, true)
        }
      }, [expanded, detailOpen, queueOpen])

      // clicking outside the volume popover closes it
      useEffect(() => {
        if (!volumeOpen) return undefined
        const onPointerDown = (event) => {
          const wrap = volRef.current
          if (wrap && wrap.contains(event.target)) return
          setVolumeOpen(false)
        }
        document.addEventListener('pointerdown', onPointerDown, true)
        return () => document.removeEventListener('pointerdown', onPointerDown, true)
      }, [volumeOpen])

      const clamp = (value, low, high) => Math.min(Math.max(value, low), high)
      const maxTop = Math.max(8, viewport.h - MIN_PANEL_HEIGHT - 8)
      const maxRight = Math.max(8, viewport.w - PANEL_WIDTH - 8)
      const top = pos ? clamp(pos.top, 8, maxTop) : Math.min(64, maxTop)
      const right = pos ? clamp(pos.right, 8, maxRight) : Math.min(20, maxRight)
      const rootStyle = Object.assign(
        { '--mp-top': top + 'px', '--mp-right': right + 'px' },
        tint
          ? {
              '--mp-tint': `rgba(${tint.r}, ${tint.g}, ${tint.b}, .18)`,
              '--mp-tint-line': `rgba(${tint.r}, ${tint.g}, ${tint.b}, .5)`,
            }
          : null,
      )

      const flash = (text, action) => {
        setFlashState({ text, action: action || null })
        if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current)
        flashTimerRef.current = window.setTimeout(() => setFlashState(null), action ? 6500 : 4000)
      }

      const labelFor = (key) => {
        const dictKey = SOURCE_TEXT[key]
        if (dictKey && t(dictKey) !== dictKey) return t(dictKey)
        const found = catalog.find((source) => source.key === key)
        return found ? found.label : key
      }

      // audio element owns playback state; created once and torn down with the component
      useEffect(() => {
        const audio = new Audio()
        audio.preload = 'auto'
        audioRef.current = audio
        const onTime = () => {
          if (seekRef.current) return
          setTime(audio.currentTime || 0)
        }
        const onMeta = () => setDuration(Number.isFinite(audio.duration) ? audio.duration : 0)
        const onPlay = () => setPlaying(true)
        const onPause = () => setPlaying(false)
        const onEnded = () => {
          if (nextRef.current) nextRef.current(true)
        }
        const onError = () => {
          setPlaying(false)
          if (audio.getAttribute('src')) setStreamFailed(true)
        }
        audio.addEventListener('timeupdate', onTime)
        audio.addEventListener('loadedmetadata', onMeta)
        audio.addEventListener('durationchange', onMeta)
        audio.addEventListener('play', onPlay)
        audio.addEventListener('pause', onPause)
        audio.addEventListener('ended', onEnded)
        audio.addEventListener('error', onError)
        return () => {
          audio.pause()
          audio.removeEventListener('timeupdate', onTime)
          audio.removeEventListener('loadedmetadata', onMeta)
          audio.removeEventListener('durationchange', onMeta)
          audio.removeEventListener('play', onPlay)
          audio.removeEventListener('pause', onPause)
          audio.removeEventListener('ended', onEnded)
          audio.removeEventListener('error', onError)
          audio.removeAttribute('src')
          try {
            audio.load()
          } catch {
            /* ignore */
          }
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
      }, [])

      useEffect(() => {
        if (audioRef.current) audioRef.current.volume = muted ? 0 : volume
      }, [volume, muted])

      useEffect(() => {
        const onResize = () =>
          setViewport({ w: window.innerWidth, h: window.innerHeight })
        window.addEventListener('resize', onResize)
        return () => window.removeEventListener('resize', onResize)
      }, [])

      useEffect(() => {
        const dropped = Math.max(0, queue.length - MAX_STORED_QUEUE)
        const durable = queue.filter((item) => item.source !== 'local')
        const storedQueue = durable.slice(-MAX_STORED_QUEUE)
        const currentKey = index >= 0 && queue[index] ? trackKey(queue[index]) : ''
        let storedIndex = -1
        if (currentKey) storedIndex = storedQueue.findIndex((item) => trackKey(item) === currentKey)
        // a local track cannot survive a reload; keep the queue usable by selecting its first entry
        if (storedIndex === -1 && currentKey && storedQueue.length) storedIndex = 0
        saveStore({
          seen: true,
          sources,
          freeOnly,
          pos,
          videoView,
          floatVideo,
          floatPos,
          queue: storedQueue,
          index: storedIndex,
          volume,
          mode,
          favorites: favorites.filter((item) => item.source !== 'local').slice(-200),
        })
        void dropped
      }, [sources, freeOnly, pos, videoView, floatVideo, floatPos, queue, index, volume, mode, favorites])

      useEffect(() => {
        return () => {
          if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current)
          for (const url of localUrlsRef.current) {
            try {
              URL.revokeObjectURL(url)
            } catch {
              /* ignore */
            }
          }
          localUrlsRef.current.clear()
        }
      }, [])

      const fetchCatalog = async () => {
        setApiBusy(true)
        try {
          const data = await apiGet('sources')
          setCatalog(Array.isArray(data && data.sources) ? data.sources : [])
          setApiReady(true)
        } catch {
          setApiReady(false)
        } finally {
          setApiBusy(false)
        }
        apiGet('charts')
          .then((data) => setCharts(Array.isArray(data && data.charts) ? data.charts : []))
          .catch(() => {})
      }

      const loadChart = async (key, force) => {
        if (!key) return
        if (!force && chartData[key]) return
        setChartBusy(true)
        setChartError('')
        try {
          const data = await apiGet('chart', { key, limit: 60 })
          if (data && data.error) {
            setChartError(data.error)
            return
          }
          setChartData((prev) => Object.assign({}, prev, { [key]: data }))
        } catch (error) {
          setChartError(t('networkError'))
        } finally {
          setChartBusy(false)
        }
      }

      useEffect(() => {
        const timer = window.setTimeout(() => {
          fetchCatalog()
          if (!stored.seen) flash(t('welcome'), null)
        }, 300)
        return () => window.clearTimeout(timer)
        // eslint-disable-next-line react-hooks/exhaustive-deps
      }, [])

      useEffect(() => {
        if (!chartKey || chartData[chartKey]) return
        loadChart(chartKey)
        // eslint-disable-next-line react-hooks/exhaustive-deps
      }, [chartKey, chartData])

      const sourceOn = (key) => sources[key] !== false
      const enabledCount = catalog.filter((source) => source.available !== false && sourceOn(source.key)).length
      const toggleSource = (key) =>
        setSources((prev) => Object.assign({}, prev, { [key]: prev[key] === false ? true : false }))

      const visibleResults = freeOnly ? results.filter((item) => !item.vip) : results
      const hiddenVip = results.length - visibleResults.length

      // ---------------------------------------------------------- dragging

      function beginDrag(event) {
        if (event.button !== undefined && event.button !== 0) return
        const target = event.target
        if (target && typeof target.closest === 'function' && target.closest('button, a, input, textarea, select')) return
        const rect = event.currentTarget.getBoundingClientRect()
        dragRef.current = {
          startX: event.clientX,
          startY: event.clientY,
          right: window.innerWidth - rect.right,
          top: rect.top,
          moved: false,
        }
        try {
          event.currentTarget.setPointerCapture(event.pointerId)
        } catch {
          /* pointer capture is best effort */
        }
      }

      function moveDrag(event) {
        const drag = dragRef.current
        if (!drag) return
        const dx = event.clientX - drag.startX
        const dy = event.clientY - drag.startY
        if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 4) return
        drag.moved = true
        setPos({
          right: clamp(drag.right - dx, 8, Math.max(8, window.innerWidth - PANEL_WIDTH - 8)),
          top: clamp(drag.top + dy, 8, Math.max(8, window.innerHeight - MIN_PANEL_HEIGHT - 8)),
        })
      }

      function endDrag() {
        const drag = dragRef.current
        dragRef.current = null
        if (!drag || !drag.moved) return
        // a pointerup that ended a drag is followed by a synthetic click; ignore clicks briefly
        suppressClickUntilRef.current = Date.now() + 400
        snapToEdge()
      }

      function snapToEdge() {
        const element = rootRef.current
        if (!element) return
        const rect = element.getBoundingClientRect()
        const width = rect.width
        const height = rect.height
        setPos((prev) => {
          if (!prev) return prev
          let right = prev.right
          let top = prev.top
          if (right < 40) right = 12
          if (window.innerWidth - right - width < 40) {
            right = Math.max(12, window.innerWidth - width - 12)
          }
          if (top < 40) top = 12
          // keep the widget out of the composer band in the middle of the window
          const left = window.innerWidth - right - width
          const centerHalf = Math.min(380, window.innerWidth * 0.34)
          const middle = window.innerWidth / 2
          const overlapsCenter = left < middle + centerHalf && left + width > middle - centerHalf
          if (overlapsCenter && top + height > window.innerHeight - 132) {
            top = Math.max(8, window.innerHeight - 132 - height)
          }
          return { right, top }
        })
      }

      function clickSuppressed() {
        return Date.now() < suppressClickUntilRef.current
      }

      function beginFloatDrag(event) {
        if (event.button !== undefined && event.button !== 0) return
        const target = event.target
        if (target && typeof target.closest === 'function' && target.closest('button, a, input')) return
        const rect = event.currentTarget.getBoundingClientRect()
        floatDragRef.current = {
          startX: event.clientX,
          startY: event.clientY,
          right: window.innerWidth - rect.right,
          bottom: window.innerHeight - rect.bottom,
          moved: false,
        }
        try {
          event.currentTarget.setPointerCapture(event.pointerId)
        } catch {
          /* capture is best effort */
        }
      }

      function moveFloatDrag(event) {
        const drag = floatDragRef.current
        if (!drag) return
        const dx = event.clientX - drag.startX
        const dy = event.clientY - drag.startY
        if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 4) return
        drag.moved = true
        setFloatPos({
          right: clamp(drag.right - dx, 8, Math.max(8, window.innerWidth - 180)),
          bottom: clamp(drag.bottom - dy, 8, Math.max(8, window.innerHeight - 110)),
        })
      }

      function endFloatDrag() {
        floatDragRef.current = null
      }

      function resetPosition() {
        setPos(null)
        flash(t('dragHint'))
      }

      // Qishui-style vertical swipe on the cover: up = next, down = previous
      function onArtPointerDown(event) {
        event.stopPropagation()
        swipeRef.current = { y: event.clientY, x: event.clientX }
        try {
          event.currentTarget.setPointerCapture(event.pointerId)
        } catch {
          /* capture is best effort */
        }
      }

      function onArtPointerUp(event) {
        const swipe = swipeRef.current
        swipeRef.current = null
        if (!swipe) return
        const dy = event.clientY - swipe.y
        const dx = event.clientX - swipe.x
        if (Math.abs(dy) > 34 && Math.abs(dy) > Math.abs(dx) * 1.3) {
          suppressClickUntilRef.current = Date.now() + 350
          if (dy < 0) {
            if (nextRef.current) nextRef.current(false)
          } else {
            stepBack()
          }
        }
      }

      function openDetail() {
        if (clickSuppressed()) return
        if (!current) return
        if (isVideo && videoView === 'stage') setVideoView('listen')
        setDetailOpen(true)
      }

      // a capture loss or a release outside the element must still end the drag
      const endDragRef = useRef(null)
      endDragRef.current = endDrag
      useEffect(() => {
        const finish = () => {
          if (endDragRef.current) endDragRef.current()
        }
        window.addEventListener('pointerup', finish)
        window.addEventListener('pointercancel', finish)
        window.addEventListener('blur', finish)
        return () => {
          window.removeEventListener('pointerup', finish)
          window.removeEventListener('pointercancel', finish)
          window.removeEventListener('blur', finish)
        }
      }, [])

      // ---------------------------------------------------------- playback

      function stopAudio() {
        const audio = audioRef.current
        if (!audio) return
        audio.pause()
        audio.removeAttribute('src')
        try {
          audio.load()
        } catch {
          /* ignore */
        }
        setPlaying(false)
        setTime(0)
        setDuration(0)
        setStreamFailed(false)
      }

      async function loadLyricFor(item) {
        const key = trackKey(item)
        if (!item) return
        if (item.source !== 'netease') {
          setLyric({ lines: [], error: '', supported: false, loading: false })
          return
        }
        setLyric({ lines: [], error: '', supported: true, loading: true })
        try {
          const data = await apiGet('lyric', { source: item.source, id: item.id })
          if (trackKey(stateRef.current.current) !== key) return
          setLyric({
            lines: parseLrc(data && data.text),
            supported: !(data && data.supported === false),
            error: (data && data.error) || '',
            loading: false,
          })
        } catch (error) {
          if (trackKey(stateRef.current.current) !== key) return
          setLyric({ lines: [], supported: true, error: t('networkError'), loading: false })
        }
      }

      function failureText(data) {
        const code = data && data.code
        if (code === 'vip') return t('vipBlocked')
        if (code === 'unavailable') return t('noSource')
        return t('resolveFail')
      }

      async function playAt(target, listOverride, options) {
        const opts = options || {}
        const base = Array.isArray(listOverride) ? listOverride : stateRef.current.queue
        const item = base[target]
        if (!item) return
        const seq = ++seqRef.current
        setLoadingTrack(true)

        // Bilibili videos play in their official embed player, not through the audio proxy
        if (item.source === 'bilibili') {
          if (Array.isArray(listOverride)) {
            if (!opts.silent) undoRef.current = { queue: stateRef.current.queue, index: stateRef.current.index }
            setQueue(listOverride)
          }
          setIndex(target)
          setTime(0)
          setDuration(Number(item.duration) || 0)
          setStreamFailed(false)
          setLyric({ lines: [], error: '', supported: false, loading: false })
          stopAudio()
          setVideoView('stage')
          setPlaying(true)
          setLoadingTrack(false)
          return
        }

        // local files never touch the Host: play the blob URL directly
        if (item.source === 'local') {
          try {
            if (Array.isArray(listOverride)) {
              if (!opts.silent) undoRef.current = { queue: stateRef.current.queue, index: stateRef.current.index }
              setQueue(listOverride)
            }
            setIndex(target)
            setTime(0)
            setDuration(0)
            setStreamFailed(false)
            setLyric({ lines: [], error: '', supported: false, loading: false })
            const audio = audioRef.current
            if (!audio) return
            audio.src = item.localUrl
            audio.volume = mutedRef.current ? 0 : volumeRef.current
            try {
              await audio.play()
            } catch {
              flash(t('playBlocked'))
            }
            setLoadingTrack(false)
          } catch (error) {
            setLoadingTrack(false)
            flash(t('playBlocked'))
          }
          return
        }

        try {
          const data = await apiGet('resolve', { item: JSON.stringify(item) })
          if (seq !== seqRef.current) return
          if (!data || !data.playable) {
            setLoadingTrack(false)
            const key = trackKey(item)
            setFailures((prev) => Object.assign({}, prev, { [key]: (data && data.reason) || t('resolveFail') }))
            flash(failureText(data))
            return
          }

          const enriched = Object.assign({}, item, {
            cover: data.cover || item.cover,
            album: data.album || item.album,
            duration: data.duration || item.duration,
          })
          const key = trackKey(item)

          if (Array.isArray(listOverride)) {
            if (!opts.silent) undoRef.current = { queue: stateRef.current.queue, index: stateRef.current.index }
            setQueue(listOverride.map((entry, i) => (i === target ? enriched : entry)))
          } else {
            setQueue((prev) => prev.map((entry, i) => (i === target ? enriched : entry)))
          }
          setIndex(target)
          setFailures((prev) => {
            if (!prev[key]) return prev
            const next = Object.assign({}, prev)
            delete next[key]
            return next
          })
          setTime(0)
          setDuration(Number.isFinite(enriched.duration) ? enriched.duration : 0)
          setStreamFailed(false)

          const audio = audioRef.current
          if (!audio) return
          audio.src = data.streamUrl
          audio.volume = mutedRef.current ? 0 : volumeRef.current
          try {
            await audio.play()
          } catch {
            flash(t('playBlocked'))
          }
          if (seq !== seqRef.current) return
          setLoadingTrack(false)
          if (Array.isArray(listOverride) && !opts.silent) {
            flash(t('queueReplaced'), {
              label: t('undo'),
              run: () => {
                const snapshot = undoRef.current
                undoRef.current = null
                if (!snapshot) return
                stopAudio()
                setQueue(snapshot.queue)
                setIndex(snapshot.index)
                flash(t('undoDone'))
              },
            })
          }
          loadLyricFor(enriched)
        } catch (error) {
          if (seq !== seqRef.current) return
          setLoadingTrack(false)
          flash(t('networkError'))
        }
      }

      function playStandalone(item) {
        if (!item) return
        const existing = stateRef.current.queue.findIndex((entry) => sameTrack(entry, item))
        if (existing >= 0) {
          playAt(existing)
          return
        }
        const next = stateRef.current.queue.concat([item])
        playAt(next.length - 1, next, { silent: true })
      }

      function togglePlay() {
        const audio = audioRef.current
        if (!audio) return
        // the iframe player owns video playback, so the button switches between watching and listening
        if (isVideo) {
          if (!expanded) {
            setExpanded(true)
            setVideoView('stage')
            return
          }
          setVideoView((prev) => (prev === 'stage' ? 'listen' : 'stage'))
          return
        }
        if (!current) {
          if (queue.length) playAt(Math.max(index, 0))
          else if (visibleResults.length) playAt(0, visibleResults)
          return
        }
        if (!audio.paused) {
          audio.pause()
          return
        }
        if (!audio.getAttribute('src') || streamFailed) {
          playAt(index)
          return
        }
        audio.play().catch(() => flash(t('playBlocked')))
      }

      function replayCurrent() {
        const audio = audioRef.current
        if (index < 0) return
        if (!audio || !audio.getAttribute('src') || streamFailed) {
          playAt(index)
          return
        }
        audio.currentTime = 0
        audio.play().catch(() => {})
      }

      nextRef.current = (auto) => {
        const { queue: list, index: at, mode: currentMode } = stateRef.current
        if (!list.length) return
        if (currentMode === 'one' && auto) {
          replayCurrent()
          return
        }
        let target
        if (currentMode === 'shuffle' && list.length > 1) {
          let guard = 0
          do {
            target = Math.floor(Math.random() * list.length)
            guard += 1
          } while (target === at && guard < 12)
        } else {
          target = (at + 1) % list.length
        }
        playAt(target)
      }

      function stepBack() {
        const audio = audioRef.current
        if (audio && audio.currentTime > 3) {
          audio.currentTime = 0
          return
        }
        const { queue: list, index: at } = stateRef.current
        if (!list.length) return
        const from = at < 0 ? 0 : at
        playAt((from - 1 + list.length) % list.length)
      }

      function seekTo(ratio) {
        const audio = audioRef.current
        if (!audio) return
        const total =
          Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : duration
        if (!Number.isFinite(total) || total <= 0) return
        const target = Math.max(0, Math.min(total - 0.2, ratio * total))
        try {
          audio.currentTime = target
        } catch {
          return
        }
        setTime(target)
      }

      function seekRatioFromEvent(event, ref) {
        const element = (ref || seekBarRef).current
        if (!element) return 0
        const rect = element.getBoundingClientRect()
        if (!rect.width) return 0
        return Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width))
      }

      function onSeekDown(event, ref) {
        if (isVideo || !duration) return
        event.preventDefault()
        seekRef.current = true
        try {
          event.currentTarget.setPointerCapture(event.pointerId)
        } catch {
          /* capture is best effort */
        }
        const ratio = seekRatioFromEvent(event, ref)
        seekCommitRef.current = ratio
        setTime(ratio * duration)
      }

      function onSeekMove(event, ref) {
        if (!seekRef.current) return
        const ratio = seekRatioFromEvent(event, ref)
        seekCommitRef.current = ratio
        setTime(ratio * duration)
      }

      function onSeekUp() {
        if (!seekRef.current) return
        seekRef.current = false
        const ratio = seekCommitRef.current
        seekCommitRef.current = null
        if (ratio !== null && ratio !== undefined) seekTo(ratio)
      }

      function onSeekKey(event) {
        if (isVideo || !duration) return
        const step = event.shiftKey ? 0.1 : 0.02
        if (event.key === 'ArrowRight') {
          event.preventDefault()
          seekTo(Math.min(1, time / duration + step))
        } else if (event.key === 'ArrowLeft') {
          event.preventDefault()
          seekTo(Math.max(0, time / duration - step))
        } else if (event.key === 'Home') {
          event.preventDefault()
          seekTo(0)
        }
      }

      function addToQueue(item) {
        if (stateRef.current.queue.some((entry) => sameTrack(entry, item))) {
          flash(t('alreadyInQueue'))
          return
        }
        setQueue((prev) => prev.concat([item]))
        flash(t('added'))
      }

      function removeFromQueue(position) {
        const removed = stateRef.current.queue[position]
        const isCurrent = position === index
        releaseLocalUrl(removed)
        setQueue((prev) => prev.filter((_, i) => i !== position))
        if (isCurrent) {
          stopAudio()
          setIndex(-1)
          setLyric({ lines: [], error: '', supported: true, loading: false })
          return
        }
        setIndex((prev) => (position < prev ? prev - 1 : prev))
      }

      function clearQueue() {
        stopAudio()
        for (const item of stateRef.current.queue) releaseLocalUrl(item)
        setQueue([])
        setIndex(-1)
        setLyric({ lines: [], error: '', supported: true, loading: false })
        flash(t('queueCleared'))
      }

      function toggleFavorite(item) {
        const exists = favorites.some((entry) => sameTrack(entry, item))
        if (exists) {
          setFavorites((prev) => prev.filter((entry) => !sameTrack(entry, item)))
          flash(t('unfavorited'))
        } else {
          setFavorites((prev) => prev.concat([item]))
          flash(t('favorited'))
        }
      }

      const isFavorite = (item) => favorites.some((entry) => sameTrack(entry, item))

      function runSearch(keyword) {
        const term = (keyword === undefined ? query : keyword).trim()
        if (!term) return
        if (keyword !== undefined) setQuery(term)
        const enabled = catalog.filter((source) => source.available !== false && sourceOn(source.key))
        if (!enabled.length) {
          flash(t('selectSource'))
          return
        }
        const seq = ++searchSeq.current
        setSearchActive(true)
        setSearching(true)
        setResults([])
        setErrors([])
        let pending = enabled.length
        const settle = () => {
          if (seq !== searchSeq.current) return
          pending -= 1
          if (pending <= 0) setSearching(false)
        }
        for (const source of enabled) {
          apiGet('search', { source: source.key, q: term, limit: 20 })
            .then((data) => {
              if (seq !== searchSeq.current) return
              if (data && data.error) {
                setErrors((prev) => prev.concat([{ label: labelFor(source.key), message: data.error }]))
              }
              const items = data && Array.isArray(data.items) ? data.items : []
              if (items.length) setResults((prev) => prev.concat(items))
            })
            .catch(() => {
              if (seq !== searchSeq.current) return
              setErrors((prev) => prev.concat([{ label: labelFor(source.key), message: t('networkError') }]))
            })
            .finally(settle)
        }
      }

      // ---------------------------------------------------------- local files

      function ingestLocalFiles(fileList) {
        const files = Array.from(fileList || []).filter(
          (file) => /^audio\//.test(file.type) || /\.(mp3|m4a|flac|wav|ogg|aac|opus)$/i.test(file.name || ''),
        )
        if (!files.length) {
          flash(t('localHint'))
          return
        }
        const stamp = Date.now()
        const items = files.map((file, i) => {
          let localUrl = ''
          try {
            localUrl = URL.createObjectURL(file)
            localUrlsRef.current.add(localUrl)
          } catch {
            localUrl = ''
          }
          return {
            source: 'local',
            id: 'local-' + stamp + '-' + i,
            title: String(file.name || '').replace(/\.[^.]+$/, '') || t('localFile'),
            artist: t('localFile'),
            album: '',
            cover: null,
            duration: null,
            pageUrl: '',
            localUrl,
          }
        })
        const playable = items.filter((item) => item.localUrl)
        if (!playable.length) {
          flash(t('localHint'))
          return
        }
        // append to the queue instead of replacing it
        const base = stateRef.current.queue
        const next = base.concat(playable)
        playAt(base.length, next, { silent: true })
        flash(t('localHint'))
      }

      function releaseLocalUrl(item) {
        if (!item || item.source !== 'local' || !item.localUrl) return
        try {
          URL.revokeObjectURL(item.localUrl)
        } catch {
          /* already released */
        }
        localUrlsRef.current.delete(item.localUrl)
      }

      // ---------------------------------------------------------- render bits

      const renderRow = (item, options) => {
        const opts = options || {}
        const activeRow = sameTrack(item, current)
        const failure = failures[trackKey(item)]
        const play = opts.onPlay || (() => playAt(0, [item]))
        const byline = [item.artist, item.album].filter(Boolean).join(' · ')
        const live = item.extra && item.extra.live
        const license = item.extra && item.extra.license
        const video = item.extra && item.extra.kind === 'video'
        return h(
          'div',
          {
            key: (opts.keyPrefix || 'r') + item.source + '-' + item.id,
            className: 'mp-row' + (activeRow ? ' is-current' : ''),
          },
          h(
            'div',
            {
              className: 'mp-row-hit',
              role: 'button',
              tabIndex: 0,
              title: (item.title || '') + (item.artist ? ' — ' + item.artist : ''),
              onClick: play,
              onKeyDown: (event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  play()
                }
              },
            },
            opts.rank ? h('span', { className: 'mp-rank' }, String(opts.rank)) : null,
            h(Art, { item, size: 36 }),
            h(
              'div',
              { className: 'mp-row-meta' },
              h('div', { className: 'mp-name' }, item.title || item.artist || item.id),
              h('div', { className: 'mp-byline' }, byline || labelFor(item.source)),
            ),
          ),
          h(
            'div',
            { className: 'mp-row-actions' },
            failure ? h('span', { className: 'mp-tag mp-tag--fail', title: failure }, t('unplayable')) : null,
            live ? h('span', { className: 'mp-tag mp-tag--live' }, t('live')) : null,
            video ? h('span', { className: 'mp-tag mp-tag--video' }, t('videoTag')) : null,
            item.vip && !failure
              ? h('span', { className: 'mp-tag mp-tag--vip', title: t('vipHint') }, t('vipBadge'))
              : null,
            license ? h('span', { className: 'mp-tag', title: t('licenseLabel') + ': ' + license }, 'CC') : null,
            opts.onAdd
              ? h(
                  'button',
                  {
                    className: 'mp-iconbtn',
                    title: t('addQueue'),
                    'aria-label': t('addQueue'),
                    onClick: () => opts.onAdd(),
                  },
                  h(Icon, { name: 'plus', size: 14 }),
                )
              : null,

            opts.onRemove
              ? h(
                  'button',
                  {
                    className: 'mp-iconbtn',
                    title: t('remove'),
                    'aria-label': t('remove'),
                    onClick: () => opts.onRemove(),
                  },
                  h(Icon, { name: 'trash', size: 14 }),
                )
              : null,
            item.pageUrl
              ? h(
                  'a',
                  {
                    className: 'mp-iconbtn',
                    href: item.pageUrl,
                    target: '_blank',
                    rel: 'noreferrer',
                    title: t('openSource'),
                    'aria-label': t('openSource'),
                  },
                  h(Icon, { name: 'external', size: 14 }),
                )
              : null,
          ),
        )
      }

      const renderSearchControls = () => {
        const disabled = searching || !query.trim() || apiReady === false || enabledCount === 0
        return [
          h(
            'div',
            { className: 'mp-searchbar', key: 'bar' },
            h('input', {
              className: 'mp-input',
              value: query,
              placeholder: t('searchPlaceholder'),
              'aria-label': t('searchPlaceholder'),
              onChange: (event) => setQuery(event.target.value),
              onKeyDown: (event) => {
                if (event.key === 'Enter') runSearch()
              },
            }),
            h(
              'button',
              { className: 'mp-primary', onClick: () => runSearch(), disabled },
              searching ? t('searching') : t('search'),
            ),
          ),
          errors.length
            ? h(
                'div',
                { className: 'mp-warn', key: 'err' },
                errors.map((problem, i) =>
                  h('div', { key: i }, (problem.label ? problem.label + '：' : '') + problem.message),
                ),
                h(
                  'div',
                  { className: 'mp-warn-row' },
                  h('button', { className: 'mp-ghost', onClick: () => runSearch() }, t('retry')),
                ),
              )
            : null,
        ]
      }

      const renderListBody = () => {
        if (apiReady === false) {
          return h(
            'div',
            { className: 'mp-empty' },
            h('div', { className: 'mp-empty-title' }, t('apiDown')),
            h('div', { className: 'mp-empty-hint' }, t('apiDownHint')),
            h(
              'div',
              { className: 'mp-kw' },
              h(
                'button',
                { className: 'mp-ghost', onClick: () => !apiBusy && fetchCatalog(), disabled: apiBusy },
                apiBusy ? t('loading') : t('retry'),
              ),
            ),
          )
        }
        if (searching && !results.length) {
          return [0, 1, 2, 3].map((i) => h('div', { key: i, className: 'mp-skeleton' }))
        }
        if (results.length && !visibleResults.length) {
          return h(
            'div',
            { className: 'mp-empty' },
            h(
              'div',
              { className: 'mp-note--row', style: { justifyContent: 'center', display: 'flex' } },
              t('hiddenVip', { n: hiddenVip }),
            ),
            h('div', { className: 'mp-empty-title' }, t('allVip')),
            h('div', { className: 'mp-empty-hint' }, t('allVipHint')),
            h(
              'div',
              { className: 'mp-kw' },
              h('button', { className: 'mp-ghost', onClick: () => setFreeOnly(false) }, t('showAll')),
            ),
          )
        }
        if (!visibleResults.length) {
          if (query.trim()) {
            return h(
              'div',
              { className: 'mp-empty' },
              h('div', { className: 'mp-empty-title' }, t('noResults')),
              h('div', { className: 'mp-empty-hint' }, t('noResultsHint')),
            )
          }
          return h(
            'div',
            { className: 'mp-empty' },
            h('div', { className: 'mp-empty-title' }, t('emptyTitle')),
            h('div', { className: 'mp-empty-hint' }, t('emptyHint')),
            h(
              'div',
              { className: 'mp-kw' },
              ['周杰伦', isZh ? '海阔天空' : 'Coldplay', isZh ? '轻音乐' : 'chill', isZh ? 'jazz' : 'jazz'].map((keyword) =>
                h('button', { key: keyword, className: 'mp-ghost', onClick: () => runSearch(keyword) }, keyword),
              ),
            ),
          )
        }
        return [
          hiddenVip > 0
            ? h(
                'div',
                { key: 'hidden', className: 'mp-note--row' },
                h('span', { style: { flex: 1 } }, t('hiddenVip', { n: hiddenVip })),
                h('button', { className: 'mp-ghost', onClick: () => setFreeOnly(false) }, t('showAll')),
              )
            : null,
          ...visibleResults.map((item, position) =>
            renderRow(item, {
              keyPrefix: 's',
              onAdd: () => addToQueue(item),
              onPlay: () => playAt(position, visibleResults),
            }),
          ),
        ]
      }

      const searchView = searchActive && Boolean(query.trim())

      const clearSearch = () => {
        searchSeq.current += 1
        setQuery('')
        setResults([])
        setErrors([])
        setSearching(false)
        setSearchActive(false)
      }

      const renderSearchResults = () => {
        if (searching && !results.length) {
          return [0, 1, 2, 3].map((i) => h('div', { key: i, className: 'mp-skeleton' }))
        }
        if (!results.length) {
          return h(
            'div',
            { className: 'mp-empty' },
            h('div', { className: 'mp-empty-title' }, t('noResults')),
            h('div', { className: 'mp-empty-hint' }, t('noResultsHint')),
          )
        }
        return [
          errors.length
            ? h(
                'div',
                { className: 'mp-warn', key: 'err' },
                errors.map((problem, i) =>
                  h('div', { key: i }, (problem.label ? problem.label + '：' : '') + problem.message),
                ),
              )
            : null,
          ...results.map((item, position) =>
            renderRow(item, {
              keyPrefix: 's',
              onAdd: () => addToQueue(item),
              onPlay: () => playAt(position, results),
            }),
          ),
        ]
      }

      const renderChartControls = () => {
        const chips = charts.length
          ? charts
          : [
              { key: 'hot', title: isZh ? '热歌榜' : 'Hot', official: true },
              { key: 'new', title: isZh ? '新歌榜' : 'New', official: true },
              { key: 'soar', title: isZh ? '飙升榜' : 'Rising', official: true },
              { key: 'classic', title: isZh ? '经典老歌' : 'Classics', official: false },
              { key: 'douyin', title: isZh ? '抖音热歌榜' : 'Douyin hits', official: false },
            ]
        return h(
          'div',
          { className: 'mp-chips mp-chips--scroll', key: 'charts' },
          chips.map((chartDef) =>
            h(
              'button',
              {
                key: chartDef.key,
                className: 'mp-chip' + (chartDef.key === chartKey ? ' is-on' : ''),
                title: chartDef.official ? t('chartOfficial') : t('chartDerivedShort'),
                onClick: () => setChartKey(chartDef.key),
              },
              chartDef.title,
            ),
          ),
          h(
            'button',
            {
              key: 'refresh',
              className: 'mp-ghost mp-chart-refresh',
              onClick: () => loadChart(chartKey, true),
              disabled: chartBusy,
            },
            chartBusy ? t('loading') : t('chartRetry'),
          ),
        )
      }

      const renderChartList = () => {
        const chart = chartData[chartKey]
        if (chartBusy && !chart) {
          return [0, 1, 2, 3].map((i) => h('div', { key: i, className: 'mp-skeleton' }))
        }
        if (!chart && chartError) {
          return h(
            'div',
            { className: 'mp-empty' },
            h('div', { className: 'mp-empty-title' }, t('chartEmpty')),
            h('div', { className: 'mp-empty-hint' }, chartError),
            h(
              'div',
              { className: 'mp-kw' },
              h('button', { className: 'mp-ghost', onClick: () => loadChart(chartKey, true) }, t('chartRetry')),
            ),
          )
        }
        if (!chart) {
          return h(
            'div',
            { className: 'mp-empty' },
            h('div', { className: 'mp-empty-hint' }, t('chartLoading')),
          )
        }
        const items = chart.items || []
        if (!items.length) {
          return h(
            'div',
            { className: 'mp-empty' },
            h('div', { className: 'mp-empty-title' }, t('chartEmpty')),
          )
        }
        // charts are shown in full: filtering out VIP tracks would misrepresent the ranking
        return [
          items.some((item) => item.vip)
            ? h(
                'div',
                { key: 'vipnote', className: 'mp-note--row' },
                h('span', { style: { flex: 1 } }, t('chartVipNote')),
              )
            : null,
          ...items.map((item, position) =>
            renderRow(item, {
              keyPrefix: 'c' + chartKey,
              rank: position + 1,
              onAdd: () => addToQueue(item),
              onPlay: () => playAt(position, items),
            }),
          ),
        ]
      }

      const renderQueue = () => {
        if (!queue.length) {
          return h(
            'div',
            { className: 'mp-empty' },
            h('div', { className: 'mp-empty-title' }, t('queueEmpty')),
            h('div', { className: 'mp-empty-hint' }, t('queueHint')),
          )
        }
        return [
          h(
            'div',
            { key: 'head', className: 'mp-note--row' },
            h('span', { style: { flex: 1 } }, t('queueCount', { n: queue.length })),
            h(
              'button',
              {
                className: 'mp-ghost',
                onClick: () => {
                  if (localInputRef.current) localInputRef.current.click()
                },
              },
              t('localPick'),
            ),
            h('button', { className: 'mp-ghost', onClick: clearQueue }, t('clear')),
          ),
          ...queue.map((item, position) =>
            renderRow(item, {
              keyPrefix: 'q',
              onPlay: () => playAt(position),
              onRemove: () => removeFromQueue(position),
            }),
          ),
        ]
      }

      const renderFavorites = () => {
        if (!favorites.length) {
          return h(
            'div',
            { className: 'mp-empty' },
            h('div', { className: 'mp-empty-title' }, t('favEmpty')),
            h('div', { className: 'mp-empty-hint' }, t('favHint')),
          )
        }
        return favorites.map((item) =>
          renderRow(item, {
            keyPrefix: 'f',
            onPlay: () => playStandalone(item),
            onRemove: () => {
              setFavorites((prev) => prev.filter((entry) => !sameTrack(entry, item)))
            },
          }),
        )
      }

      const activeLine = useMemo(() => {
        if (!lyric.lines.length) return -1
        let found = -1
        for (let i = 0; i < lyric.lines.length; i += 1) {
          if (lyric.lines[i].at <= time + 0.25) found = i
          else break
        }
        return found
      }, [lyric.lines, time])

      useEffect(() => {
        if (activeLine < 0 || !lyricBoxRef.current) return
        const box = lyricBoxRef.current
        const line = box.querySelector('[data-lyric-index="' + activeLine + '"]')
        if (!line) return
        const target = line.offsetTop - box.clientHeight / 2 + line.clientHeight / 2
        box.scrollTop = Math.max(0, target)
      }, [activeLine])

      // keep the active line centred in the full-screen lyrics view
      useEffect(() => {
        if (!detailOpen || activeLine < 0 || !detailLyricRef.current) return
        const box = detailLyricRef.current
        const line = box.querySelector('[data-detail-line="' + activeLine + '"]')
        if (!line) return
        const target = line.offsetTop - box.clientHeight / 2 + line.clientHeight / 2
        box.scrollTop = Math.max(0, target)
      }, [detailOpen, activeLine])

      const renderLyricPanel = () => {
        if (!current) {
          return h(
            'div',
            { className: 'mp-body mp-body--lyric' },
            h(
              'div',
              { className: 'mp-empty' },
              h('div', { className: 'mp-empty-title' }, t('nothingPlaying')),
              h('div', { className: 'mp-empty-hint' }, t('pickSong')),
            ),
          )
        }
        const head = current.title + ' · ' + (current.artist || labelFor(current.source))
        let content
        if (lyric.loading) {
          content = h('div', { className: 'mp-empty' }, h('div', { className: 'mp-empty-hint' }, t('lyricLoading')))
        } else if (!lyric.supported) {
          content = h(
            'div',
            { className: 'mp-empty' },
            h('div', { className: 'mp-empty-title' }, t('lyricUnsupported')),
            h('div', { className: 'mp-empty-hint' }, t('lyricHint')),
          )
        } else if (!lyric.lines.length) {
          content = h(
            'div',
            { className: 'mp-empty' },
            h('div', { className: 'mp-empty-title' }, t('lyricEmpty')),
            h('div', { className: 'mp-empty-hint' }, lyric.error || t('lyricHint')),
          )
        } else {
          content = h(
            'div',
            { className: 'mp-lyric', ref: lyricBoxRef },
            lyric.lines.map((line, i) =>
              h(
                'div',
                {
                  key: i,
                  className: 'mp-lyric-line' + (i === activeLine ? ' is-active' : ''),
                  'data-lyric-index': i,
                },
                line.text,
              ),
            ),
          )
        }
        return h(
          'div',
          { className: 'mp-body mp-body--lyric' },
          h('div', { className: 'mp-lyric-head' }, head),
          content,
        )
      }

      const progress = duration > 0 ? Math.min(1, time / duration) : 0

      const renderPlayer = () => {
        const lyricNow =
          current && lyric.lines.length && activeLine >= 0 ? lyric.lines[activeLine].text : ''
        return h(
          'div',
          { className: 'mp-player', key: 'player' },
          h(
            'div',
            { className: 'mp-now' },
            h(
              'span',
              {
                className: 'mp-now-art-btn',
                role: 'button',
                tabIndex: 0,
                title: t('openDetail'),
                onClick: openDetail,
                onKeyDown: (event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault()
                    openDetail()
                  }
                },
              },
              h(Art, { item: current, size: 44 }),
            ),
            h(
              'div',
              { className: 'mp-now-meta' },
              h('div', { className: 'mp-now-name', onClick: openDetail, title: t('openDetail') }, current ? current.title : t('nothingPlaying')),
              h(
                'div',
                { className: 'mp-now-by' + (streamFailed ? ' is-warn' : '') },
                current
                  ? streamFailed
                    ? t('resolveFail')
                    : current.artist || labelFor(current.source)
                  : t('pickSong'),
              ),
            ),
            current && current.pageUrl
              ? h(
                  'a',
                  {
                    className: 'mp-iconbtn',
                    href: current.pageUrl,
                    target: '_blank',
                    rel: 'noreferrer',
                    title: t('openSource'),
                    'aria-label': t('openSource'),
                  },
                  h(Icon, { name: 'external', size: 16 }),
                )
              : null,
          ),
          h('div', { className: 'mp-bar-lyric' }, lyricNow || (current ? current.artist || '' : '')),
          h(
            'div',
            { className: 'mp-progress' },
            h('span', null, isVideo ? '—' : formatTime(time)),
            h(
              'div',
              {
                ref: seekBarRef,
                className: 'mp-seek' + (isVideo || !duration ? ' is-disabled' : ''),
                role: 'slider',
                tabIndex: isVideo || !duration ? -1 : 0,
                'aria-label': t('progress'),
                'aria-valuemin': 0,
                'aria-valuemax': 100,
                'aria-valuenow': Math.round(progress * 100),
                'aria-valuetext': isVideo
                  ? t('videoSeekHint')
                  : formatTime(time) + ' / ' + formatTime(duration),
                title: isVideo ? t('videoSeekHint') : undefined,
                onPointerDown: onSeekDown,
                onPointerMove: onSeekMove,
                onPointerUp: onSeekUp,
                onPointerCancel: onSeekUp,
                onKeyDown: onSeekKey,
              },
              h(
                'div',
                { className: 'mp-seek-track' },
                h('div', { className: 'mp-seek-fill', style: { width: progress * 100 + '%' } }),
                h('div', { className: 'mp-seek-thumb', style: { left: progress * 100 + '%' } }),
              ),
            ),
            h('span', null, formatTime(duration || (current && current.duration) || 0)),
          ),
          h(
            'div',
            { className: 'mp-controls' },
            h(
              'div',
              { className: 'mp-ctl-side mp-ctl-side--left' },
              h(
                'button',
                {
                  className: 'mp-iconbtn mp-ctl-queue',
                  title: t('tabQueue') + ' · ' + t('queueCount', { n: queue.length }),
                  'aria-label': t('tabQueue'),
                  onClick: () => setQueueOpen(true),
                },
                h(Icon, { name: 'list', size: 19 }),
                queue.length ? h('span', { className: 'mp-queue-count' }, String(queue.length)) : null,
              ),
            ),
            h(
              'div',
              { className: 'mp-ctl-center' },
              h(
                'button',
                {
                  className: 'mp-iconbtn mp-ctl-lg',
                  title: t('prev'),
                  'aria-label': t('prev'),
                  onClick: stepBack,
                  disabled: !queue.length,
                },
                h(Icon, { name: 'prev', size: 20 }),
              ),
              isVideo
                ? h(
                    'div',
                    { className: 'mp-vswitch', role: 'group', 'aria-label': t('videoTag') },
                    h(
                      'button',
                      {
                        className: 'mp-vswitch-btn' + (watching ? ' is-on' : ''),
                        title: t('watchVideo'),
                        'aria-label': t('watchVideo'),
                        onClick: () => {
                          setFloatVideo(false)
                          setVideoView('stage')
                        },
                      },
                      h(Icon, { name: 'monitor', size: 16 }),
                    ),
                    h(
                      'button',
                      {
                        className: 'mp-vswitch-btn' + (!watching ? ' is-on' : ''),
                        title: t('listenOnly'),
                        'aria-label': t('listenOnly'),
                        onClick: () => setVideoView('listen'),
                      },
                      h(Icon, { name: 'headphones', size: 16 }),
                    ),
                  )
                : h(
                    'button',
                    {
                      className: 'mp-play' + (loadingTrack ? ' is-loading' : ''),
                      title: playing ? t('pause') : t('play'),
                      'aria-label': playing ? t('pause') : t('play'),
                      onClick: togglePlay,
                      disabled: !queue.length && !visibleResults.length,
                    },
                    h('img', { className: 'mp-play-img', src: ASSET_PLAY, alt: '', draggable: 'false' }),
                    loadingTrack ? h('span', { className: 'mp-play-spinner' }) : null,
                    !loadingTrack && playing
                      ? h('span', { className: 'mp-play-state' }, h(Icon, { name: 'pause', size: 20 }))
                      : null,
                  ),
              h(
                'button',
                {
                  className: 'mp-iconbtn mp-ctl-lg',
                  title: t('next'),
                  'aria-label': t('next'),
                  onClick: () => nextRef.current(false),
                  disabled: !queue.length,
                },
                h(Icon, { name: 'next', size: 20 }),
              ),
            ),
            h(
              'div',
              { className: 'mp-ctl-side mp-ctl-side--right' },
              h(
                'button',
                {
                  className: 'mp-iconbtn',
                  title: mode === 'one' ? t('modeOne') : mode === 'shuffle' ? t('modeShuffle') : t('modeLoop'),
                  'aria-label': mode === 'one' ? t('modeOne') : mode === 'shuffle' ? t('modeShuffle') : t('modeLoop'),
                  onClick: () => setMode((prev) => (prev === 'loop' ? 'one' : prev === 'one' ? 'shuffle' : 'loop')),
                },
                h(Icon, { name: mode === 'one' ? 'repeatOne' : mode === 'shuffle' ? 'shuffle' : 'loop', size: 17 }),
              ),
              h(
                'div',
                { className: 'mp-vol-wrap', ref: volRef },
                h(
                  'button',
                  {
                    className: 'mp-iconbtn',
                    title: t('volume'),
                    'aria-label': t('volume'),
                    onClick: () => setVolumeOpen((prev) => !prev),
                  },
                  h(Icon, { name: muted ? 'mute' : 'volume', size: 17 }),
                ),
                volumeOpen
                  ? h(
                      'div',
                      { className: 'mp-vol-pop' },
                      h(
                        'button',
                        {
                          className: 'mp-iconbtn',
                          title: muted ? t('unmute') : t('muted'),
                          'aria-label': muted ? t('unmute') : t('muted'),
                          onClick: () => setMuted((prev) => !prev),
                        },
                        h(Icon, { name: muted ? 'mute' : 'volume', size: 15 }),
                      ),
                      h(
                        'div',
                        { className: 'mp-vol-slider' },
                        h('input', {
                          className: 'mp-range mp-vol-range',
                          type: 'range',
                          min: 0,
                          max: 100,
                          value: Math.round((muted ? 0 : volume) * 100),
                          'aria-label': t('volume'),
                          style: { '--mp-fill': (muted ? 0 : volume) * 100 + '%' },
                          onChange: (event) => {
                            setVolume(Number(event.target.value) / 100)
                            setMuted(false)
                          },
                        }),
                      ),
                    )
                  : null,
              ),
            ),
          ),
        )
      }

      const renderQueueDrawer = () =>
        h(
          'div',
          { className: 'mp-detail mp-queue-drawer', key: 'queue' },
          h(
            'div',
            { className: 'mp-detail-head' },
            h(
              'button',
              {
                className: 'mp-iconbtn',
                title: t('collapse'),
                'aria-label': t('collapse'),
                onClick: () => setQueueOpen(false),
              },
              h(Icon, { name: 'chevronDown', size: 18 }),
            ),
            h(
              'div',
              { className: 'mp-detail-meta' },
              h('div', { className: 'mp-detail-name' }, t('tabQueue')),
              h('div', { className: 'mp-detail-by' }, t('queueCount', { n: queue.length })),
            ),
            h(
              'button',
              {
                className: 'mp-iconbtn',
                title: t('localPick'),
                'aria-label': t('localPick'),
                onClick: () => {
                  if (localInputRef.current) localInputRef.current.click()
                },
              },
              h(Icon, { name: 'folder', size: 16 }),
            ),
          ),
          h(
            'div',
            { className: 'mp-detail-lyrics mp-queue-list' },
            queue.length
              ? queue.map((item, position) =>
                  renderRow(item, {
                    keyPrefix: 'q',
                    onPlay: () => {
                      playAt(position)
                      setQueueOpen(false)
                    },
                    onRemove: () => removeFromQueue(position),
                  }),
                )
              : h('div', { className: 'mp-detail-hint' }, t('queueEmpty')),
          ),
          h(
            'div',
            { className: 'mp-detail-foot', style: { display: 'flex', justifyContent: 'center', gap: 8 } },
            h('button', { className: 'mp-ghost', onClick: clearQueue, disabled: !queue.length }, t('clear')),
            h('button', { className: 'mp-ghost', onClick: () => setQueueOpen(false) }, t('collapse')),
          ),
        )

      const renderDetail = () => {
        const cover = current && current.cover
        const hasLyric = lyric.supported && lyric.lines.length
        return h(
          'div',
          { className: 'mp-detail', key: 'detail' },
          h(
            'div',
            { className: 'mp-detail-head' },
            h(
              'button',
              {
                className: 'mp-iconbtn',
                title: t('collapse'),
                'aria-label': t('collapse'),
                onClick: () => setDetailOpen(false),
              },
              h(Icon, { name: 'chevronDown', size: 18 }),
            ),
            h(
              'div',
              { className: 'mp-detail-meta' },
              h('div', { className: 'mp-detail-name' }, current ? current.title : ''),
              h('div', { className: 'mp-detail-by' }, current ? current.artist || labelFor(current.source) : ''),
            ),
            current && current.pageUrl
              ? h(
                  'a',
                  {
                    className: 'mp-iconbtn',
                    href: current.pageUrl,
                    target: '_blank',
                    rel: 'noreferrer',
                    title: t('openSource'),
                    'aria-label': t('openSource'),
                  },
                  h(Icon, { name: 'external', size: 16 }),
                )
              : h('span', { style: { width: 28 } }),
          ),
          h(
            'div',
            { className: 'mp-detail-art-wrap' },
            cover ? h('span', { className: 'mp-detail-art', style: artworkStyle(cover) }) : h(Art, { item: current, size: 96 }),
          ),
          h(
            'div',
            { className: 'mp-detail-lyrics', ref: detailLyricRef },
            lyric.loading
              ? h('div', { className: 'mp-detail-hint' }, t('lyricLoading'))
              : hasLyric
                ? lyric.lines.map((line, i) =>
                    h(
                      'div',
                      {
                        key: i,
                        className: 'mp-detail-line' + (i === activeLine ? ' is-active' : ''),
                        'data-detail-line': i,
                        onClick: () => {
                          if (!isVideo && duration > 0) seekTo(line.at / duration)
                        },
                      },
                      line.text,
                    ),
                  )
                : h(
                    'div',
                    { className: 'mp-detail-hint' },
                    isVideo ? t('videoSeekHint') : lyric.supported ? t('lyricEmpty') : t('lyricUnsupported'),
                  ),
          ),
          h(
            'div',
            { className: 'mp-detail-foot' },
            h(
              'div',
              { className: 'mp-progress' },
              h('span', null, isVideo ? '—' : formatTime(time)),
              h(
                'div',
                {
                  ref: detailSeekRef,
                  className: 'mp-seek' + (isVideo || !duration ? ' is-disabled' : ''),
                  role: 'slider',
                  tabIndex: isVideo || !duration ? -1 : 0,
                  'aria-label': t('progress'),
                  'aria-valuemin': 0,
                  'aria-valuemax': 100,
                  'aria-valuenow': Math.round(progress * 100),
                  'aria-valuetext': isVideo
                    ? t('videoSeekHint')
                    : formatTime(time) + ' / ' + formatTime(duration),
                  title: isVideo ? t('videoSeekHint') : undefined,
                  onPointerDown: (event) => onSeekDown(event, detailSeekRef),
                  onPointerMove: (event) => onSeekMove(event, detailSeekRef),
                  onPointerUp: onSeekUp,
                  onPointerCancel: onSeekUp,
                  onKeyDown: onSeekKey,
                },
                h(
                  'div',
                  { className: 'mp-seek-track' },
                  h('div', { className: 'mp-seek-fill', style: { width: progress * 100 + '%' } }),
                  h('div', { className: 'mp-seek-thumb', style: { left: progress * 100 + '%' } }),
                ),
              ),
              h('span', null, formatTime(duration || (current && current.duration) || 0)),
            ),
            h(
              'div',
              { className: 'mp-detail-controls' },
              h(
                'button',
                {
                  className: 'mp-iconbtn mp-ctl-lg',
                  title: t('prev'),
                  'aria-label': t('prev'),
                  onClick: stepBack,
                  disabled: !queue.length,
                },
                h(Icon, { name: 'prev', size: 20 }),
              ),
              h(
                'button',
                {
                  className: 'mp-play',
                  title: playing ? t('pause') : t('play'),
                  'aria-label': playing ? t('pause') : t('play'),
                  onClick: togglePlay,
                  disabled: !queue.length,
                },
                h('img', { className: 'mp-play-img', src: ASSET_PLAY, alt: '', draggable: 'false' }),
                playing ? h('span', { className: 'mp-play-state' }, h(Icon, { name: 'pause', size: 20 })) : null,
              ),
              h(
                'button',
                {
                  className: 'mp-iconbtn mp-ctl-lg',
                  title: t('next'),
                  'aria-label': t('next'),
                  onClick: () => nextRef.current(false),
                  disabled: !queue.length,
                },
                h(Icon, { name: 'next', size: 20 }),
              ),
            ),
          ),
        )
      }

      const renderHero = () => {
        const cover = current && current.cover
        const lyricLine = lyric.lines.length && activeLine >= 0 ? lyric.lines[activeLine].text : ''
        return h(
          'div',
          {
            className: 'mp-hero' + (cover ? ' mp-hero--art' : ' mp-hero--plain'),
            onPointerDown: beginDrag,
            onPointerMove: moveDrag,
            onPointerUp: endDrag,
            onPointerCancel: endDrag,
            onLostPointerCapture: endDrag,
            onDoubleClick: () => {
              if (!clickSuppressed()) resetPosition()
            },
            title: t('dragHint'),
          },
          cover
            ? h('div', {
                className: 'mp-hero-bg',
                style: { backgroundImage: 'url("' + String(cover).replace(/"/g, '%22') + '")' },
              })
            : null,
          cover ? h('div', { className: 'mp-hero-scrim' }) : null,
          h(
            'div',
            { className: 'mp-hero-body' },
            cover
              ? h(
                  'div',
                  {
                    className: 'mp-hero-art-wrap',
                    title: t('swipeHint'),
                    onPointerDown: onArtPointerDown,
                    onPointerUp: onArtPointerUp,
                    onClick: openDetail,
                    onPointerCancel: () => {
                      swipeRef.current = null
                    },
                  },
                  h('span', { className: 'mp-hero-art', style: artworkStyle(cover) }),
                )
              : null,
            h(
              'div',
              { className: 'mp-hero-text', onClick: openDetail, title: t('openDetail') },
              h('div', { className: 'mp-hero-title' }, cover ? current.title || '' : t('brand')),
              h(
                'div',
                { className: 'mp-hero-sub' },
                cover
                  ? current.artist || labelFor(current.source)
                  : apiReady === null
                    ? t('loading')
                    : apiReady === false
                      ? t('apiDown')
                      : t('sourcesReady', { n: catalog.filter((source) => source.available !== false).length }),
              ),
              lyricLine ? h('div', { className: 'mp-hero-lyric' }, lyricLine) : null,
            ),
          ),
          h(
            'div',
            { className: 'mp-hero-actions' },
            h(
              'button',
              {
                className: 'mp-iconbtn',
                title: t('resetPos'),
                'aria-label': t('resetPos'),
                onClick: resetPosition,
              },
              h(Icon, { name: 'locate', size: 15 }),
            ),
            h(
              'button',
              {
                className: 'mp-iconbtn',
                title: t('collapse'),
                'aria-label': t('collapse'),
                onClick: () => setExpanded(false),
              },
              h(Icon, { name: 'chevronUp', size: 16 }),
            ),
          ),
        )
      }

      const floatWidth = Math.min(380, Math.max(240, Math.round(viewport.w * 0.26)))
      const videoWindowStyle = watchStage
        ? stageRect
          ? {
              left: stageRect.left + 'px',
              top: stageRect.top + 'px',
              width: stageRect.width + 'px',
              height: stageRect.height + 'px',
            }
          : { display: 'none' }
        : floatStage
          ? {
              right: floatPos.right + 'px',
              bottom: floatPos.bottom + 'px',
              width: floatWidth + 'px',
              height: Math.round((floatWidth * 9) / 16) + 26 + 'px',
            }
          : undefined

      const renderVideoWindow = () =>
        h(
          'div',
          {
            className: 'mp-video-win ' + (watchStage ? 'is-docked' : floatStage ? 'is-float' : 'is-hidden'),
            style: videoWindowStyle,
          },
          floatStage
            ? h(
                'div',
                {
                  className: 'mp-float-bar',
                  title: t('dragHint'),
                  onPointerDown: beginFloatDrag,
                  onPointerMove: moveFloatDrag,
                  onPointerUp: endFloatDrag,
                  onPointerCancel: endFloatDrag,
                  onLostPointerCapture: endFloatDrag,
                },
                h('span', { className: 'mp-float-title' }, current.title || ''),
                h(
                  'button',
                  {
                    className: 'mp-float-btn',
                    title: t('dockBack'),
                    'aria-label': t('dockBack'),
                    onClick: () => setFloatVideo(false),
                  },
                  h(Icon, { name: 'chevronDown', size: 12 }),
                ),
                h(
                  'button',
                  {
                    className: 'mp-float-btn',
                    title: t('listenOnly'),
                    'aria-label': t('listenOnly'),
                    onClick: () => {
                      setFloatVideo(false)
                      setVideoView('listen')
                    },
                  },
                  h(Icon, { name: 'headphones', size: 12 }),
                ),
              )
            : null,
          h(
            'div',
            { className: 'mp-video-body' },
            h('iframe', {
              key: 'bili-' + current.id,
              className: 'mp-video-frame',
              src: videoEmbed,
              title: current.title || 'video',
              allow: 'autoplay; encrypted-media; fullscreen; picture-in-picture',
              allowFullScreen: true,
              referrerPolicy: 'no-referrer-when-downgrade',
            }),
          ),
        )

      const renderPanel = () =>
        h(
          'div',
          {
            className: 'mp-panel',
            role: 'region',
            'aria-label': t('brand'),
            style: rootStyle,
            onDragOver: (event) => event.preventDefault(),
            onDrop: (event) => {
              event.preventDefault()
              if (event.dataTransfer && event.dataTransfer.files) ingestLocalFiles(event.dataTransfer.files)
            },
            onKeyDown: (event) => {
              if (event.key === 'Escape') {
                event.stopPropagation()
                if (queueOpen) setQueueOpen(false)
                else if (detailOpen) setDetailOpen(false)
                else setExpanded(false)
              }
            },
          },
          h('div', { className: 'mp-panel-bg', key: 'bg', style: { backgroundImage: 'url("' + ASSET_HERO + '")' } }),
          h('div', { className: 'mp-panel-scrim', key: 'scrim' }),
          renderHero(),
          watchStage ? h('div', { className: 'mp-video-placeholder', ref: stageRef, key: 'stage' }) : null,
          watchStage
            ? h(
                'div',
                { className: 'mp-video-bar', key: 'stagebar' },
                h(
                  'div',
                  { className: 'mp-video-bar-text' },
                  h('div', { className: 'mp-video-bar-title' }, current.title || ''),
                  h(
                    'div',
                    { className: 'mp-video-bar-sub' },
                    (current.artist ? current.artist + ' · ' : '') + t('videoHint'),
                  ),
                ),
                h('button', { className: 'mp-ghost', onClick: () => setFloatVideo(true) }, t('floatMode')),
                h('button', { className: 'mp-ghost', onClick: () => setVideoView('listen') }, t('listenOnly')),
                current.pageUrl
                  ? h(
                      'a',
                      {
                        className: 'mp-ghost',
                        href: current.pageUrl,
                        target: '_blank',
                        rel: 'noreferrer',
                        title: t('openSource'),
                      },
                      t('openSource'),
                    )
                  : null,
              )
            : null,
          isVideo && !watchStage
            ? h(
                'div',
                { className: 'mp-video-bar', key: 'listenbar' },
                h(Icon, { name: floatStage ? 'monitor' : 'headphones', size: 14 }),
                h(
                  'div',
                  { className: 'mp-video-bar-text' },
                  h('div', { className: 'mp-video-bar-title' }, floatStage ? t('floatBar') : t('listenBar')),
                  h('div', { className: 'mp-video-bar-sub' }, current.title || ''),
                ),
                floatStage
                  ? h('button', { className: 'mp-ghost', onClick: () => setFloatVideo(false) }, t('dockBack'))
                  : h('button', { className: 'mp-ghost', onClick: () => setVideoView('stage') }, t('watchVideo')),
              )
            : null,
          watchStage
            ? null
            : h(
                'div',
                { className: 'mp-content', key: 'content' },
                h(
                  'div',
                  { className: 'mp-searchbar', key: 'search' },
                  h('input', {
                    className: 'mp-input',
                    value: query,
                    placeholder: t('searchPlaceholder'),
                    'aria-label': t('searchPlaceholder'),
                    onChange: (event) => setQuery(event.target.value),
                    onKeyDown: (event) => {
                      if (event.key === 'Enter') runSearch()
                    },
                  }),
                  query.trim()
                    ? h(
                        'button',
                        {
                          className: 'mp-iconbtn',
                          title: t('backToList'),
                          'aria-label': t('backToList'),
                          onClick: clearSearch,
                        },
                        h(Icon, { name: 'close', size: 15 }),
                      )
                    : null,
                  h(
                    'button',
                    {
                      className: 'mp-primary',
                      onClick: () => runSearch(),
                      disabled: searching || !query.trim() || apiReady === false,
                    },
                    searching ? t('searching') : t('search'),
                  ),
                ),
                searchView
                  ? h('div', { className: 'mp-body', key: 'results' }, renderSearchResults())
                  : renderChartControls(),
                searchView ? null : h('div', { className: 'mp-body', key: 'charts' }, renderChartList()),
              ),
          renderPlayer(),
          queueOpen ? renderQueueDrawer() : null,
          detailOpen && current ? renderDetail() : null,
          h('input', {
            key: 'files',
            ref: localInputRef,
            type: 'file',
            accept: 'audio/*',
            multiple: true,
            style: { display: 'none' },
            onChange: (event) => {
              ingestLocalFiles(event.target.files)
              event.target.value = ''
            },
          }),
        )

      const renderMini = () => {
        const miniProps = {
          className: 'mp-mini',
          style: rootStyle,
          onPointerDown: beginDrag,
          onPointerMove: moveDrag,
          onPointerUp: endDrag,
          onPointerCancel: endDrag,
          onLostPointerCapture: endDrag,
          onDoubleClick: () => {
            if (!clickSuppressed()) resetPosition()
          },
          title: t('dragHint'),
        }
        if (!current) {
          return h(
            'div',
            Object.assign({}, miniProps, {
              role: 'button',
              tabIndex: 0,
              'aria-label': t('open'),
              onClick: () => {
                if (clickSuppressed()) return
                setExpanded(true)
              },
              onKeyDown: (event) => {
                if (event.key === 'Enter' || event.key === ' ') setExpanded(true)
              },
            }),
            h('span', { className: 'mp-mini-badge' }, h('img', { className: 'mp-mini-avatar', src: ASSET_HERO, alt: '' })),
            h('span', { className: 'mp-mini-name', style: { paddingRight: 4 } }, t('brand')),
          )
        }
        return h(
          'div',
          Object.assign({}, miniProps, {
            role: 'button',
            tabIndex: 0,
            'aria-label': t('open'),
            onClick: () => {
              if (clickSuppressed()) return
              setExpanded(true)
            },
            onKeyDown: (event) => {
              if (event.key === 'Enter' || event.key === ' ') setExpanded(true)
            },
          }),
          current.cover
            ? h('span', { className: 'mp-mini-art', style: artworkStyle(current.cover) })
            : h(
                'span',
                { className: 'mp-mini-badge' },
                h('img', { className: 'mp-mini-avatar', src: ASSET_HERO, alt: '' }),
              ),
          h(
            'span',
            { className: 'mp-mini-meta' },
            h('span', { className: 'mp-mini-name' }, current.title || ''),
            h('span', { className: 'mp-mini-by' }, current.artist || labelFor(current.source)),
          ),
          h(
            'button',
            {
              className: 'mp-mini-btn',
              title: isVideo ? t('watchVideo') : playing ? t('pause') : t('play'),
              'aria-label': isVideo ? t('watchVideo') : playing ? t('pause') : t('play'),
              onClick: (event) => {
                event.stopPropagation()
                togglePlay()
              },
            },
            h(Icon, { name: isVideo ? 'monitor' : playing ? 'pause' : 'play', size: 13 }),
          ),
        )
      }

      return h(
        'div',
        { className: 'mp-root', style: rootStyle, ref: rootRef },
        h('style', { key: 'style' }, CSS),
        flashState
          ? h(
              'div',
              { className: 'mp-flash', key: 'flash', role: 'status', 'aria-live': 'polite' },
              h('span', { className: 'mp-flash-text' }, flashState.text),
              flashState.action
                ? h(
                    'button',
                    {
                      className: 'mp-flash-btn',
                      onClick: () => {
                        flashState.action.run()
                        setFlashState(null)
                      },
                    },
                    flashState.action.label,
                  )
                : null,
            )
          : null,
        expanded ? renderPanel() : renderMini(),
        isVideo ? renderVideoWindow() : null,
      )
    }

    // ------------------------------------------------------------ plugin

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        const locale = typeof ctx.get === 'function' ? ctx.get('locale') || ctx.locale : undefined

        function Root() {
          const { t, active } = useTranslator(locale)
          return h(MusicPlayer, { t, active })
        }

        ctx.slots.inject('shell.overlay', () =>
          ctx.slots.register({ name: 'shell.overlay', id: 'music-player', order: 20 }, Root),
        )
      },
    }
  },
})
