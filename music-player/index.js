/**
 * Host half of the music player bundle.
 *
 * Registers one same-origin HTTP surface under `/music/api`:
 *   GET /music/api/sources                      – source capability list
 *   GET /music/api/search?source=&q=&limit=     – song search for one source
 *   GET /music/api/resolve?item=<json>          – resolve one item to an audio stream handle
 *   GET /music/api/stream?sid=<id>              – proxy the resolved audio (Range passthrough)
 *   GET /music/api/lyric?source=&id=            – plain lyric text where the source serves it
 *   GET /music/api/health                       – liveness probe
 *
 * The proxy only follows URLs the resolvers produced; the browser never supplies a target URL.
 * Everything is fetched from the platforms' public web endpoints with no credentials, so only
 * tracks those pages serve for free can be played.
 */

import { Readable } from 'node:stream'
import { randomBytes } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import * as nodeHttp from 'node:http'
import * as nodeHttps from 'node:https'

const API_PREFIX = '/music/api'
const REQUEST_TIMEOUT_MS = 12000
const SEARCH_TTL_MS = 3 * 60 * 1000
const STREAM_TTL_MS = 25 * 60 * 1000
const MAX_LIMIT = 30
const MAX_SEARCH_CACHE = 200
const MAX_STREAMS = 200

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36'

// ---------------------------------------------------------------- transport

async function request(url, { headers = {}, redirect = 'follow', method = 'GET', body } = {}) {
  const response = await fetch(url, {
    method,
    body,
    redirect,
    headers: {
      'user-agent': UA,
      accept: '*/*',
      'accept-language': 'zh-CN,zh;q=0.9,en;q=0.8',
      ...headers,
    },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  })
  const text = await response.text()
  return { response, text }
}

async function requestJson(url, options) {
  const { response, text } = await request(url, options)
  if (!text) throw new Error(`empty response (HTTP ${response.status})`)
  try {
    return JSON.parse(text)
  } catch {
    throw new Error(`unexpected response (HTTP ${response.status})`)
  }
}

function trimText(value, max = 200) {
  return typeof value === 'string' ? value.slice(0, max) : ''
}

function secondsOf(value) {
  const n = Number(value)
  if (!Number.isFinite(n) || n <= 0) return null
  return n > 1000 ? Math.round(n / 1000) : Math.round(n)
}

// Covers are proxied so they stay same-origin: canvas colour extraction needs a clean image,
// and a few of these CDNs refuse hotlinked requests without a matching referer.
const IMAGE_HOSTS = ['music.126.net', 'gtimg.cn', 'kugou.com', 'somafm.com', 'ccmixter.org', 'hdslb.com']
const ASSETS = { 'hero.webp': 'image/webp', 'play.png': 'image/png' }
const IMAGE_REFERERS = {
  'music.126.net': 'https://music.163.com/',
  'gtimg.cn': 'https://y.qq.com/',
  'kugou.com': 'https://www.kugou.com/',
  'somafm.com': 'https://somafm.com/',
  'hdslb.com': 'https://www.bilibili.com/',
}

function isAllowedImageHost(hostname) {
  const host = String(hostname || '').toLowerCase()
  return IMAGE_HOSTS.some((allowed) => host === allowed || host.endsWith('.' + allowed))
}

function refererForHost(hostname) {
  const host = String(hostname || '').toLowerCase()
  const match = Object.keys(IMAGE_REFERERS).find((allowed) => host === allowed || host.endsWith('.' + allowed))
  return match ? IMAGE_REFERERS[match] : ''
}

function coverUrl(url) {
  if (typeof url !== 'string' || !url) return null
  let parsed
  try {
    parsed = new URL(url)
  } catch {
    return null
  }
  if (!/^https?:$/.test(parsed.protocol) || !isAllowedImageHost(parsed.hostname)) return null
  // NetEase serves the original artwork by default; ask for a list-sized variant instead
  if (/(^|\.)music\.126\.net$/i.test(parsed.hostname) && !parsed.searchParams.has('param')) {
    parsed.searchParams.set('param', '200y200')
  }
  // Bilibili thumbnails accept a size suffix appended to the path
  if (/(^|\.)hdslb\.com$/i.test(parsed.hostname) && !parsed.pathname.includes('@')) {
    parsed.pathname = parsed.pathname + '@320w_180h_1c.webp'
  }
  return `/music/api/image?u=${encodeURIComponent(parsed.href)}`
}

/** ccMixter's API answers with response headers above fetch's 16 KiB limit; node:https can raise it. */
function requestJsonLargeHeaders(url, maxHeaderSize = 192 * 1024) {
  return new Promise((resolve, reject) => {
    let target
    try {
      target = new URL(url)
    } catch (error) {
      reject(error)
      return
    }
    const carrier = target.protocol === 'http:' ? nodeHttp : nodeHttps
    const request = carrier.get(
      target,
      {
        maxHeaderSize,
        headers: {
          'user-agent': UA,
          accept: 'application/json',
          referer: 'https://ccmixter.org/',
        },
      },
      (response) => {
        const chunks = []
        response.on('data', (chunk) => chunks.push(chunk))
        response.on('end', () => {
          const body = Buffer.concat(chunks).toString('utf8')
          try {
            resolve(JSON.parse(body))
          } catch {
            reject(new Error(`unexpected response (HTTP ${response.statusCode})`))
          }
        })
      },
    )
    request.setTimeout(REQUEST_TIMEOUT_MS, () => request.destroy(new Error('timeout')))
    request.on('error', reject)
  })
}

// ---------------------------------------------------------------- sources

function neteaseItem(song) {
  // the old search API returns artists/album/duration, the v6 playlist API returns ar/al/dt
  const artists = Array.isArray(song.artists) ? song.artists : Array.isArray(song.ar) ? song.ar : []
  const album = song.album || song.al || {}
  return {
    source: 'netease',
    id: String(song.id),
    title: trimText(song.name, 120),
    artist: artists
      .map((artist) => trimText(artist.name, 60))
      .filter(Boolean)
      .join(' / '),
    album: trimText(album.name, 120),
    cover: coverUrl(album.picUrl),
    duration: secondsOf(song.duration || song.dt),
    pageUrl: `https://music.163.com/song?id=${song.id}`,
    vip: song.fee === 1 || song.fee === 4,
    extra: {},
  }
}

const netease = {
  key: 'netease',
  label: '网易云音乐',
  available: true,
  async search(query, limit) {
    const url =
      'https://music.163.com/api/search/get/web?csrf_token=&s=' +
      encodeURIComponent(query) +
      '&type=1&offset=0&total=true&limit=' +
      limit
    const data = await requestJson(url, { headers: { referer: 'https://music.163.com/' } })
    const songs = Array.isArray(data?.result?.songs) ? data.result.songs : []
    if (!songs.length) return []
    const items = songs.map(neteaseItem)
    await enrichNeteaseCovers(items)
    return items
  },
  async resolve(item) {
    const outer = `https://music.163.com/song/media/outer/url?id=${encodeURIComponent(item.id)}.mp3`
    const { response } = await request(outer, {
      headers: { referer: 'https://music.163.com/' },
      redirect: 'manual',
    })
    const location = response.headers.get('location') || ''
    if (response.status >= 300 && response.status < 400) {
      if (!location || /\/404(?:$|\?)/.test(location)) {
        return { ok: false, code: 'vip', reason: 'VIP 或无版权曲目，网易云不给免费音源' }
      }
      return {
        ok: true,
        url: location.startsWith('http') ? location : new URL(location, 'https://music.163.com/').href,
        referer: 'https://music.163.com/',
        contentType: 'audio/mpeg',
      }
    }
    if (response.status === 200) {
      return { ok: true, url: outer, referer: 'https://music.163.com/', contentType: 'audio/mpeg' }
    }
    return { ok: false, reason: `网易云返回 HTTP ${response.status}` }
  },
  async lyric(item) {
    const data = await requestJson(
      `https://music.163.com/api/song/lyric?os=pc&id=${encodeURIComponent(item.id)}&lv=-1&kv=-1&tv=-1`,
      { headers: { referer: 'https://music.163.com/' } },
    )
    return typeof data?.lrc?.lyric === 'string' ? data.lrc.lyric : ''
  },
}

async function enrichNeteaseCovers(items) {
  if (!items.length) return
  try {
    const ids = encodeURIComponent(JSON.stringify(items.map((item) => Number(item.id)).filter(Boolean)))
    const data = await requestJson(`https://music.163.com/api/song/detail?ids=${ids}`, {
      headers: { referer: 'https://music.163.com/' },
    })
    const byId = new Map()
    for (const song of data?.songs || []) byId.set(String(song.id), song)
    for (const item of items) {
      const song = byId.get(item.id)
      const cover = song?.album?.picUrl
      if (cover) item.cover = coverUrl(cover)
      if (!item.duration) item.duration = secondsOf(song?.duration)
      if (!item.album) item.album = trimText(song?.album?.name, 120)
    }
  } catch {
    /* covers are decoration; the track is still playable without one */
  }
}

const qq = {
  key: 'qq',
  label: 'QQ 音乐',
  available: true,
  async search(query, limit) {
    const url =
      'https://c.y.qq.com/splcloud/fcgi-bin/smartbox_new.fcg?key=' +
      encodeURIComponent(query) +
      '&g_tk=5381&format=json&inCharset=utf-8&outCharset=utf-8&platform=yqq&needNewCode=0'
    const data = await requestJson(url, { headers: { referer: 'https://y.qq.com/' } })
    const songs = Array.isArray(data?.data?.song?.itemlist) ? data.data.song.itemlist : []
    return songs.slice(0, limit).map((song) => ({
      source: 'qq',
      id: String(song.mid),
      title: trimText(song.name, 120),
      artist: trimText(song.singer, 120),
      album: '',
      cover: null,
      duration: null,
      pageUrl: `https://y.qq.com/n/ryqq/songDetail/${song.mid}`,
      extra: { mid: String(song.mid) },
    }))
  },
  async resolve(item) {
    const mid = String(item.extra?.mid || item.id)
    await enrichQqTrack(item, mid)
    const payload = {
      req_0: {
        module: 'vkey.GetVkeyServer',
        method: 'CgiGetVkey',
        param: { guid: '3982823393', songmid: [mid], songtype: [0], uin: '0', loginflag: 1, platform: '20' },
      },
      comm: { uin: 0, format: 'json', ct: 24, cv: 0 },
    }
    const data = await requestJson(
      'https://u.y.qq.com/cgi-bin/musicu.fcg?format=json&data=' + encodeURIComponent(JSON.stringify(payload)),
      { headers: { referer: 'https://y.qq.com/' } },
    )
    const info = data?.req_0?.data
    const purl = info?.midurlinfo?.[0]?.purl
    const sip = Array.isArray(info?.sip) ? info.sip[0] : ''
    if (!purl) return { ok: false, code: 'vip', reason: '版权限制或需要 QQ 音乐会员，官方接口不给免费音源' }
    return {
      ok: true,
      url: String(sip || 'http://aqqmusic.tc.qq.com/') + purl,
      referer: 'https://y.qq.com/',
      contentType: 'audio/mp4',
    }
  },
}

async function enrichQqTrack(item, mid) {
  try {
    const data = await requestJson(
      `https://c.y.qq.com/v8/fcg-bin/fcg_play_single_song.fcg?songmid=${encodeURIComponent(mid)}&platform=yqq&format=json`,
      { headers: { referer: 'https://y.qq.com/' } },
    )
    const song = data?.data?.[0]
    if (!song) return
    const albumMid = song.album?.mid
    if (albumMid) {
      item.cover = coverUrl(`https://y.gtimg.cn/music/photo_new/T002R300x300M000${albumMid}.jpg`)
      if (!item.album) item.album = trimText(song.album?.name, 120)
    }
    if (!item.duration) item.duration = secondsOf(song.interval)
  } catch {
    /* enrichment only */
  }
}

const kugou = {
  key: 'kugou',
  label: '酷狗音乐',
  available: true,
  async search(query, limit) {
    const url =
      'https://songsearch.kugou.com/song_search_v2?keyword=' +
      encodeURIComponent(query) +
      `&page=1&pagesize=${limit}&platform=WebFilter&userid=0&clientver=2000&iscorrection=1&privilege_filter=0`
    const data = await requestJson(url, { headers: { referer: 'https://www.kugou.com/' } })
    const list = Array.isArray(data?.data?.lists) ? data.data.lists : []
    return list.map((song) => {
      const cover = song.Image || song.AlbumImage || null
      return {
        source: 'kugou',
        id: String(song.FileHash || song.HQFileHash || ''),
        title: trimText(song.SongName, 120),
        artist: trimText(song.SingerName, 120),
        album: trimText(song.AlbumName, 120),
        cover: coverUrl(cover),
        duration: secondsOf(song.Duration),
        pageUrl: `https://www.kugou.com/song/#hash=${song.FileHash}`,
        vip: Number(song.PayType) > 0 || Number(song.Privilege) === 10,
        extra: {
          hash: String(song.FileHash || ''),
          hqHash: String(song.HQFileHash || ''),
          albumId: String(song.AlbumID || ''),
        },
      }
    })
  },
  async resolve(item) {
    const candidates = [item.extra?.hash, item.extra?.hqHash, item.id]
      .map((value) => String(value || ''))
      .filter((value, index, list) => value && value !== '0' && list.indexOf(value) === index)
    if (!candidates.length) return { ok: false, reason: '缺少酷狗文件哈希' }
    let lastError = ''
    for (const hash of candidates) {
      try {
        const data = await requestJson(
          `https://m.kugou.com/app/i/getSongInfo.php?cmd=playInfo&hash=${encodeURIComponent(hash)}`,
          { headers: { referer: 'https://m.kugou.com/', cookie: 'kg_mid=music-player' } },
        )
        const url = data?.url || data?.play_url
        if (!url) {
          lastError = data?.errcode ? `酷狗 errcode ${data.errcode}` : '酷狗未返回可用音源（可能需要会员）'
          continue
        }
        if (!item.cover && data?.imgUrl) item.cover = coverUrl(String(data.imgUrl))
        return {
          ok: true,
          url: String(url),
          referer: 'https://m.kugou.com/',
          contentType: data?.extName === 'flac' ? 'audio/flac' : 'audio/mpeg',
        }
      } catch (error) {
        lastError = trimText(error?.message || String(error), 160)
      }
    }
    return { ok: false, code: 'vip', reason: lastError || '酷狗未返回可用音源（可能需要会员）' }
  },
}

const qishui = {
  key: 'qishui',
  label: '汽水音乐',
  available: false,
  note: '汽水音乐的网页接口要求 X-Bogus 等签名参数，暂未接入，只保留入口。',
  async search() {
    return []
  },
  async resolve() {
    return { ok: false, code: 'unavailable', reason: '汽水音乐暂未接入（需要签名参数）' }
  },
}

const ccmixter = {
  key: 'ccmixter',
  label: 'CC 音乐',
  available: true,
  async search(query, limit) {
    const data = await requestJsonLargeHeaders(
      'https://ccmixter.org/api/query?f=json&limit=' + limit + '&search=' + encodeURIComponent(query),
    )
    const rows = Array.isArray(data) ? data : []
    const items = []
    for (const row of rows) {
      const files = Array.isArray(row.files) ? row.files : []
      const mp3 = files.find((file) => /\.mp3(?:$|\?)/i.test(file.download_url || file.file_url || ''))
      const audio = mp3 && (mp3.download_url || mp3.file_url)
      if (!audio) continue
      items.push({
        source: 'ccmixter',
        id: String(row.upload_id || audio),
        title: trimText(row.upload_name, 120),
        artist: trimText(row.user_real_name || row.user_name, 80),
        album: '',
        cover: null,
        duration: null,
        pageUrl: trimText(row.file_page_url, 200),
        vip: false,
        extra: { audio: String(audio), license: trimText(row.license_name, 60) },
      })
    }
    return items
  },
  async resolve(item) {
    const audio = String(item.extra?.audio || '')
    let parsed
    try {
      parsed = new URL(audio)
    } catch {
      return { ok: false, code: 'error', reason: '音频地址无效' }
    }
    if (!/^https?:$/.test(parsed.protocol) || !/(^|\.)ccmixter\.org$/i.test(parsed.hostname)) {
      return { ok: false, code: 'error', reason: '音频来源不在白名单内' }
    }
    return { ok: true, url: audio, referer: 'https://ccmixter.org/', contentType: 'audio/mpeg' }
  },
}

let somaChannelCache = null
let somaChannelLoading = null
const somaStreams = new Map()

function loadSomaChannels() {
  if (somaChannelCache) return Promise.resolve(somaChannelCache)
  if (!somaChannelLoading) {
    somaChannelLoading = requestJson('https://somafm.com/channels.json')
      .then((data) => {
        somaChannelCache = (data?.channels || []).map((channel) => ({
          key: String(channel.id || ''),
          title: trimText(channel.title, 80),
          genre: trimText(channel.genre, 60),
          description: trimText(channel.description, 220),
          image: typeof channel.image === 'string' ? channel.image : '',
          playlist: (channel.playlists || []).find((entry) => /mp3/i.test(entry.format || ''))?.url || '',
        }))
        return somaChannelCache
      })
      .catch((error) => {
        somaChannelLoading = null
        throw error
      })
  }
  return somaChannelLoading
}

const somafm = {
  key: 'somafm',
  label: '电台',
  available: true,
  async search(query, limit) {
    const channels = await loadSomaChannels()
    const words = String(query || '')
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean)
    const scored = channels
      .map((channel) => {
        const haystack = (channel.title + ' ' + channel.genre + ' ' + channel.description).toLowerCase()
        let hits = 0
        for (const word of words) if (haystack.includes(word)) hits += 1
        return { channel, hits }
      })
      .filter((entry) => entry.hits > 0)
      .sort((a, b) => b.hits - a.hits)
    return scored.slice(0, limit).map(({ channel }) => ({
      source: 'somafm',
      id: channel.key,
      title: channel.title,
      artist: channel.genre || 'SomaFM',
      album: '直播电台',
      cover: coverUrl(channel.image),
      duration: null,
      pageUrl: `https://somafm.com/${channel.key}/`,
      vip: false,
      extra: { live: true },
    }))
  },
  async resolve(item) {
    const channels = await loadSomaChannels()
    const channel = channels.find((entry) => entry.key === item.id)
    if (!channel) return { ok: false, code: 'error', reason: '找不到这个电台' }
    const cached = somaStreams.get(channel.key)
    if (cached) return { ok: true, url: cached, referer: 'https://somafm.com/', contentType: 'audio/mpeg' }
    if (!channel.playlist) return { ok: false, code: 'error', reason: '这个电台没有 mp3 播放列表' }
    const { text } = await request(channel.playlist, { headers: { referer: 'https://somafm.com/' } })
    const match = text.match(/File\d+=(https?:\/\/\S+)/)
    if (!match) return { ok: false, code: 'error', reason: '电台播放列表解析失败' }
    if (somaStreams.size > 80) somaStreams.clear()
    somaStreams.set(channel.key, match[1])
    return { ok: true, url: match[1], referer: 'https://somafm.com/', contentType: 'audio/mpeg' }
  },
}

const BILI_COOKIE = 'buvid3=6F1C2A44-9B7E-4C31-A8D2-0E5F7A1B3C9Dinfoc; b_nut=1700000000;'

function stripTags(text) {
  return String(text || '')
    .replace(/<[^>]*>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim()
}

function biliSeconds(text) {
  const parts = String(text || '').split(':').map((part) => Number(part))
  if (!parts.length || parts.some((value) => !Number.isFinite(value))) return null
  return parts.reduce((total, value) => total * 60 + value, 0)
}

const bilibili = {
  key: 'bilibili',
  label: 'B 站视频',
  available: true,
  async search(query, limit) {
    const url =
      'https://api.bilibili.com/x/web-interface/search/type?search_type=video&keyword=' +
      encodeURIComponent(query) +
      '&page=1&page_size=' +
      Math.min(Math.max(limit, 1), 20)
    const data = await requestJson(url, {
      headers: { referer: 'https://www.bilibili.com/', cookie: BILI_COOKIE },
    })
    if (!data || data.code !== 0) throw new Error(stripTags(data && data.message) || 'B 站搜索失败')
    const list = Array.isArray(data?.data?.result) ? data.data.result : []
    return list.map((video) => ({
      source: 'bilibili',
      id: String(video.bvid || ''),
      title: stripTags(video.title),
      artist: trimText(video.author, 80),
      album: 'B 站视频',
      cover: coverUrl('https:' + String(video.pic || '')),
      duration: biliSeconds(video.duration),
      pageUrl: 'https://www.bilibili.com/video/' + video.bvid,
      vip: false,
      extra: { kind: 'video' },
    }))
  },
  async resolve() {
    return { ok: false, code: 'error', reason: 'B 站视频由官方播放器播放，不走音频代理' }
  },
}

const SOURCES = new Map(
  [netease, qq, kugou, bilibili, ccmixter, somafm, qishui].map((source) => [source.key, source]),
)

function sourceList() {
  return [...SOURCES.values()].map((source) => ({
    key: source.key,
    label: source.label,
    available: source.available !== false,
    note: source.note || '',
    supportsLyric: typeof source.lyric === 'function',
  }))
}

// ---------------------------------------------------------------- charts

const CHART_DEFS = [
  { key: 'hot', title: '热歌榜', official: true, playlistId: '3778678' },
  { key: 'new', title: '新歌榜', official: true, playlistId: '3779629' },
  { key: 'soar', title: '飙升榜', official: true, playlistId: '19723756' },
  { key: 'classic', title: '经典老歌', official: false, query: '经典老歌' },
  { key: 'douyin', title: '抖音热歌榜', official: false, query: '抖音热歌榜' },
  { key: 'nostalgic', title: '怀旧金曲', official: false, query: '怀旧金曲' },
  { key: 'cantonese', title: '粤语经典', official: false, query: '粤语经典老歌' },
  { key: 'internet', title: '网络热歌', official: false, query: '网络热歌榜' },
]

const CHART_TTL_MS = 10 * 60 * 1000
const chartCache = new Map()

async function resolveChartPlaylist(def) {
  if (def.playlistId) return { id: def.playlistId, name: def.title }
  const data = await requestJson(
    'https://music.163.com/api/search/get/web?csrf_token=&s=' +
      encodeURIComponent(def.query) +
      '&type=1000&offset=0&total=true&limit=6',
    { headers: { referer: 'https://music.163.com/' } },
  )
  const lists = Array.isArray(data?.result?.playlists) ? data.result.playlists : []
  const best = lists.find((playlist) => Number(playlist.trackCount) >= 40)
  if (!best) throw new Error('没有找到可用的网易云歌单')
  return { id: String(best.id), name: trimText(best.name, 80) }
}

async function loadChart(def) {
  const cached = chartCache.get(def.key)
  if (cached && cached.expiresAt > Date.now()) return cached
  const info = await resolveChartPlaylist(def)
  const data = await requestJson(
    `https://music.163.com/api/v6/playlist/detail?id=${encodeURIComponent(info.id)}&n=1000&s=0`,
    { headers: { referer: 'https://music.163.com/' } },
  )
  const playlist = data?.playlist || {}
  let tracks = Array.isArray(playlist.tracks) ? playlist.tracks : []
  const trackIds = (Array.isArray(playlist.trackIds) ? playlist.trackIds : [])
    .map((entry) => entry.id)
    .filter(Boolean)
  // the playlist detail only previews a few tracks; trackIds holds the full order
  if (trackIds.length > tracks.length) {
    const ids = trackIds.slice(0, 80)
    const details = await requestJson(
      'https://music.163.com/api/song/detail?ids=' + encodeURIComponent(JSON.stringify(ids)),
      { headers: { referer: 'https://music.163.com/' } },
    )
    const songs = Array.isArray(details?.songs) ? details.songs : []
    if (songs.length) tracks = songs
  }
  if (!tracks.length) throw new Error('榜单没有返回曲目')
  const entry = {
    key: def.key,
    title: def.title,
    official: def.official,
    playlistId: info.id,
    playlistName: trimText(playlist.name, 80) || info.name,
    items: tracks.map(neteaseItem),
    expiresAt: Date.now() + CHART_TTL_MS,
  }
  chartCache.set(def.key, entry)
  return entry
}

async function handleAsset(res, url) {
  const name = String(url.searchParams.get('name') || '')
  const type = ASSETS[name]
  if (!type) return sendJson(res, 404, { error: 'unknown asset' })
  try {
    const buffer = await readFile(new URL('./assets/' + name, import.meta.url))
    res.writeHead(200, {
      'content-type': type,
      'cache-control': 'public, max-age=86400',
      'content-length': buffer.length,
    })
    res.end(buffer)
  } catch {
    sendJson(res, 500, { error: 'asset read failed' })
  }
}

async function handleImage(res, url) {
  const raw = String(url.searchParams.get('u') || '')
  let parsed
  try {
    parsed = new URL(raw)
  } catch {
    return sendJson(res, 400, { error: 'bad image url' })
  }
  if (!/^https?:$/.test(parsed.protocol) || !isAllowedImageHost(parsed.hostname)) {
    return sendJson(res, 403, { error: 'image host not allowed' })
  }
  try {
    const referer = refererForHost(parsed.hostname)
    const upstream = await fetch(parsed.href, {
      headers: referer ? { 'user-agent': UA, referer } : { 'user-agent': UA },
      signal: AbortSignal.timeout(12000),
    })
    if (!upstream.ok) return sendJson(res, 502, { error: 'image fetch failed' })
    const buffer = Buffer.from(await upstream.arrayBuffer())
    if (buffer.length > 4 * 1024 * 1024) return sendJson(res, 502, { error: 'image too large' })
    res.writeHead(200, {
      'content-type': upstream.headers.get('content-type') || 'image/jpeg',
      'cache-control': 'public, max-age=86400',
      'content-length': buffer.length,
    })
    res.end(buffer)
  } catch (error) {
    sendJson(res, 502, { error: trimText(error?.message || String(error), 200) })
  }
}

async function handleChart(url, res) {
  const key = String(url.searchParams.get('key') || '')
  const limit = Math.min(Math.max(Number(url.searchParams.get('limit')) || 60, 1), 200)
  const def = CHART_DEFS.find((entry) => entry.key === key)
  if (!def) return sendJson(res, 404, { error: `unknown chart: ${key}` })
  try {
    const chart = await loadChart(def)
    const items = chart.items.slice(0, limit)
    return sendJson(res, 200, {
      key: chart.key,
      title: chart.title,
      official: chart.official,
      playlistId: chart.playlistId,
      playlistName: chart.playlistName,
      total: chart.items.length,
      free: chart.items.filter((item) => !item.vip).length,
      items,
    })
  } catch (error) {
    return sendJson(res, 200, {
      key,
      title: def.title,
      official: def.official,
      items: [],
      error: trimText(error?.message || String(error), 200),
    })
  }
}

// ---------------------------------------------------------------- handlers

function sendJson(res, status, value) {
  const body = JSON.stringify(value)
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'content-length': Buffer.byteLength(body),
  })
  res.end(body)
}

function prune(map, max) {
  const now = Date.now()
  for (const [key, entry] of map) {
    if (entry.expiresAt <= now) map.delete(key)
  }
  while (map.size > max) {
    const oldest = map.keys().next().value
    if (oldest === undefined) break
    map.delete(oldest)
  }
}

function decodeItem(raw) {
  if (!raw) throw new Error('missing item')
  const parsed = JSON.parse(raw)
  if (!parsed || typeof parsed !== 'object') throw new Error('bad item')
  const source = SOURCES.get(String(parsed.source))
  if (!source) throw new Error('unknown source')
  if (!parsed.id && !parsed.extra?.hash && !parsed.extra?.mid) throw new Error('missing id')
  return {
    source: source.key,
    id: String(parsed.id || ''),
    title: trimText(parsed.title, 120),
    artist: trimText(parsed.artist, 120),
    album: trimText(parsed.album, 120),
    cover:
      typeof parsed.cover === 'string' &&
      (/^https?:\/\//.test(parsed.cover) || /^\/music\/api\/image\?/.test(parsed.cover))
        ? parsed.cover
        : null,
    duration: Number.isFinite(parsed.duration) ? parsed.duration : null,
    pageUrl: typeof parsed.pageUrl === 'string' ? parsed.pageUrl : '',
    extra: parsed.extra && typeof parsed.extra === 'object' ? parsed.extra : {},
  }
}

async function handleSearch(state, url, res) {
  const sourceKey = String(url.searchParams.get('source') || '')
  const query = trimText(url.searchParams.get('q') || '', 100).trim()
  const limit = Math.min(Math.max(Number(url.searchParams.get('limit')) || 20, 1), MAX_LIMIT)
  const source = SOURCES.get(sourceKey)
  if (!source) return sendJson(res, 404, { error: `unknown source: ${sourceKey}` })
  if (!query) return sendJson(res, 200, { source: sourceKey, items: [], error: 'empty query' })
  if (source.available === false) {
    return sendJson(res, 200, { source: sourceKey, items: [], error: source.note || 'unavailable' })
  }

  const cacheKey = `${sourceKey}\u0000${query}\u0000${limit}`
  const cached = state.searches.get(cacheKey)
  if (cached && cached.expiresAt > Date.now()) {
    return sendJson(res, 200, { source: sourceKey, items: cached.items, cached: true })
  }

  try {
    const items = (await source.search(query, limit)).filter((item) => item && item.id)
    state.searches.set(cacheKey, { items, expiresAt: Date.now() + SEARCH_TTL_MS })
    prune(state.searches, MAX_SEARCH_CACHE)
    return sendJson(res, 200, { source: sourceKey, items })
  } catch (error) {
    const message = trimText(error?.message || String(error), 200)
    return sendJson(res, 200, { source: sourceKey, items: [], error: message })
  }
}

async function handleResolve(state, url, res) {
  let item
  try {
    item = decodeItem(url.searchParams.get('item'))
  } catch (error) {
    return sendJson(res, 400, { error: trimText(error?.message || String(error), 200) })
  }
  const source = SOURCES.get(item.source)
  try {
    const resolved = await source.resolve(item)
    if (!resolved.ok) {
      return sendJson(res, 200, {
        playable: false,
        code: resolved.code || 'error',
        reason: resolved.reason || 'no source',
      })
    }
    const sid = randomBytes(12).toString('hex')
    state.streams.set(sid, {
      url: resolved.url,
      referer: resolved.referer || '',
      contentType: resolved.contentType || '',
      expiresAt: Date.now() + STREAM_TTL_MS,
    })
    prune(state.streams, MAX_STREAMS)
    return sendJson(res, 200, {
      playable: true,
      sid,
      streamUrl: `${API_PREFIX}/stream?sid=${sid}`,
      contentType: resolved.contentType || '',
      cover: item.cover,
      album: item.album,
      duration: item.duration,
    })
  } catch (error) {
    return sendJson(res, 200, {
      playable: false,
      code: 'error',
      reason: trimText(error?.message || String(error), 200),
    })
  }
}

async function handleStream(state, req, res, url) {
  const sid = String(url.searchParams.get('sid') || '')
  const entry = state.streams.get(sid)
  if (!entry || entry.expiresAt <= Date.now()) {
    if (entry) state.streams.delete(sid)
    return sendJson(res, 404, { error: 'stream handle expired, resolve the track again' })
  }

  const range = req.headers.range
  const headers = { 'user-agent': UA, accept: '*/*' }
  if (entry.referer) headers.referer = entry.referer
  if (range) headers.range = String(range)

  const controller = new AbortController()
  const abort = () => controller.abort()
  req.on('close', abort)

  try {
    const upstream = await fetch(entry.url, { headers, redirect: 'follow', signal: controller.signal })
    if (!upstream.ok && upstream.status !== 206) {
      const body = await upstream.text().catch(() => '')
      if (!res.headersSent) {
        sendJson(res, upstream.status === 404 ? 404 : 502, {
          error: `upstream HTTP ${upstream.status}`,
          detail: trimText(body, 200),
        })
      }
      return
    }

    const out = {
      'content-type': upstream.headers.get('content-type') || entry.contentType || 'audio/mpeg',
      'accept-ranges': 'bytes',
      'cache-control': 'no-store',
    }
    const length = upstream.headers.get('content-length')
    const contentRange = upstream.headers.get('content-range')
    if (length) out['content-length'] = length
    if (contentRange) out['content-range'] = contentRange

    res.writeHead(upstream.status, out)
    if (req.method === 'HEAD' || !upstream.body) {
      res.end()
      return
    }
    const stream = Readable.fromWeb(upstream.body)
    stream.on('error', () => {
      if (!res.writableEnded) res.destroy()
    })
    stream.pipe(res)
  } catch (error) {
    if (!res.headersSent) {
      sendJson(res, 502, { error: trimText(error?.message || String(error), 200) })
    } else if (!res.writableEnded) {
      res.end()
    }
  } finally {
    req.off('close', abort)
  }
}

async function handleLyric(url, res) {
  const sourceKey = String(url.searchParams.get('source') || '')
  const id = trimText(url.searchParams.get('id') || '', 100)
  const source = SOURCES.get(sourceKey)
  if (!source) return sendJson(res, 404, { error: `unknown source: ${sourceKey}` })
  if (typeof source.lyric !== 'function') {
    return sendJson(res, 200, { text: '', supported: false })
  }
  if (!id) return sendJson(res, 200, { text: '' })
  try {
    const text = await source.lyric({ id, source: sourceKey })
    return sendJson(res, 200, { text: text || '', supported: true })
  } catch (error) {
    return sendJson(res, 200, { text: '', supported: true, error: trimText(error?.message || String(error), 200) })
  }
}

async function handleRoute(state, req, res) {
  let url
  try {
    url = new URL(req.url || '/', 'http://localhost')
  } catch {
    return sendJson(res, 400, { error: 'bad url' })
  }
  const path = url.pathname
  if (path === `${API_PREFIX}/sources`) return sendJson(res, 200, { sources: sourceList() })
  if (path === `${API_PREFIX}/charts`) {
    return sendJson(res, 200, {
      charts: CHART_DEFS.map(({ key, title, official }) => ({ key, title, official })),
    })
  }
  if (path === `${API_PREFIX}/chart`) return handleChart(url, res)
  if (path === `${API_PREFIX}/image`) return handleImage(res, url)
  if (path === `${API_PREFIX}/asset`) return handleAsset(res, url)
  if (path === `${API_PREFIX}/health`) return sendJson(res, 200, { ok: true, streams: state.streams.size })
  if (path === `${API_PREFIX}/search`) return handleSearch(state, url, res)
  if (path === `${API_PREFIX}/resolve`) return handleResolve(state, url, res)
  if (path === `${API_PREFIX}/stream`) return handleStream(state, req, res, url)
  if (path === `${API_PREFIX}/lyric`) return handleLyric(url, res)
  return sendJson(res, 404, { error: `no music route: ${path}` })
}

// ---------------------------------------------------------------- plugin

export const inject = ['webServer']

export function apply(ctx) {
  if (!ctx || !ctx.webServer) return
  const state = { searches: new Map(), streams: new Map() }

  ctx.effect(
    () =>
      ctx.webServer.register({
        kind: 'prefix',
        path: API_PREFIX,
        handler: (req, res) => {
          handleRoute(state, req, res).catch((error) => {
            if (!res.headersSent) {
              sendJson(res, 500, { error: trimText(error?.message || String(error), 300) })
            } else if (!res.writableEnded) {
              res.end()
            }
          })
        },
      }),
    'music-player routes',
  )
}
