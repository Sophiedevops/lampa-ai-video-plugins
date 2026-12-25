#!/usr/bin/env python3
"""Offline catalog builder for yt_aicinema2.js (Python stdlib only).

Fetches curated AI cinema videos from:
1. Public YouTube Atom RSS feeds for verified AI studio channels (0 API key).
2. Public Invidious search API across all 25 shelves (with live instance discovery).

Applies strict Precision-First filtering, >= 85% channel purity gate for
auto-discovered channels, full HTML/control-char sanitization, deduplication,
and atomic write (never overwrites an existing catalog with an empty result).
"""

from __future__ import annotations

import datetime as dt
import html as html_lib
import ipaddress
import json
import os
import re
import socket
import ssl
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from typing import Any

socket.setdefaulttimeout(15)

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.dirname(SCRIPT_DIR)
OUT_PATH = os.path.join(REPO_ROOT, "yt_aicinema_catalog.json")
MIN_TOTAL_VIDEOS = 50
MAX_PER_SHELF = 40
MAX_DESC_LEN = 180
MAX_TITLE_LEN = 140
MAX_CHANNEL_LEN = 64
MAX_CHANNELS = 120
PURITY_THRESHOLD = 0.85

YT_ID_RE = re.compile(r"^[A-Za-z0-9_-]{11}$")
UC_ID_RE = re.compile(r"^UC[A-Za-z0-9_-]{22}$")
PL_ID_RE = re.compile(r"^(?:PL|UU|UULF)[A-Za-z0-9_-]{10,64}$")
CONTROL_RE = re.compile(r"[\x00-\x1f\x7f-\x9f]+")
TAG_RE = re.compile(r"<[^>]+>")
WS_RE = re.compile(r"\s+")

INVIDIOUS_REGISTRY_URL = "https://api.invidious.io/instances.json?sort_by=api,health"
INVIDIOUS_SEEDS = ["https://yt.chocolatemoo53.com"]

# Curated verified AI cinema / studio / festival channels (checked via RSS).
SEED_CHANNELS: list[tuple[str, str]] = [
    ("UC9Ryt3XOGYBoAJVsBHNGDzA", "Theoretically Media"),
    ("UCUBqu_z5uP0AZhYtuyFZB3g", "Runway"),
    ("UCh13OyDSm-Kb8ij3yZArtFg", "Higgsfield AI"),
    ("UCqrWkLKwRKNZRbbJXVEvAjw", "Director Dave Clark"),
    ("UCyz7Jjh1SV4laYHc_uszsPQ", "Echos Surreal AI Art"),
    ("UCG0sRL6J1x62Y-FQTrJmP1w", "JOEY"),
    ("UCm-wxdWrQXjr_5MeYst0pHA", "TWO STRANGE EGGS"),
    ("UCHmOJ0CUH3RFBg8ByLT5i-w", "Alex Naghavi"),
]

# Known safe queries per shelf matching yt_aicinema2.js (all 25 shelves).
SHELVES: list[dict[str, Any]] = [
    {"id": "festivals", "queries": ["AI film festival", "Runway AI Film Festival", "Higgsfield Film Festival"]},
    {"id": "top_ai", "queries": ["best AI short film", "award winning AI film", "AI generated movie"]},
    {"id": "new", "queries": ["new AI short film 2026", "AI short film 2025", "latest AI movie"]},
    {"id": "shorts_films", "minSec": 270, "maxSec": 900, "queries": ["AI short film", "AI cinematic short"]},
    {"id": "full_movies", "minSec": 600, "queries": ["AI full movie", "AI feature film"]},
    {"id": "music_general", "isMusic": True, "minSec": 150, "excludeTechno": True, "queries": ["synthwave ai music video", "chillout ai generated music video", "cinematic orchestral ai music video"]},
    {"id": "music_electronic", "isMusic": True, "minSec": 150, "queries": ["deep house ai music video", "trance ai generated music video", "progressive house ai visualizer"]},
    {"id": "music_female_vocal_trance", "isMusic": True, "minSec": 150, "queries": ["female vocal trance ai music video", "vocal trance ai animated video"]},
    {"id": "scifi", "queries": ["AI sci-fi short film", "AI science fiction film"]},
    {"id": "steampunk", "queries": ["AI steampunk short film", "steampunk AI animation"]},
    {"id": "cyberpunk", "queries": ["cyberpunk AI short film", "cyberpunk AI animation"]},
    {"id": "fantasy", "queries": ["fantasy AI short film", "AI generated fantasy film"]},
    {"id": "animation", "queries": ["3d AI animation short film", "AI generated animation film"]},
    {"id": "anime", "queries": ["AI anime short film", "AI anime cinematic"]},
    {"id": "asmr_visual", "isMusic": True, "minSec": 150, "queries": ["asmr no talking ai visual", "ai asmr visual ambience"]},
    {"id": "horror", "queries": ["horror AI short film", "AI generated horror film"]},
    {"id": "thriller_noir", "queries": ["noir AI short film", "thriller AI short film"]},
    {"id": "drama", "queries": ["drama AI short film", "emotional AI film"]},
    {"id": "action", "queries": ["action AI short film", "AI generated action film"]},
    {"id": "historical", "queries": ["historical AI short film", "ancient history AI cinema"]},
    {"id": "space_doc", "queries": ["space AI documentary", "cosmos AI short film"]},
    {"id": "comedy", "queries": ["comedy AI short film", "funny AI animation"]},
    {"id": "postapoc", "queries": ["post apocalyptic AI short film", "wasteland AI film"]},
    {"id": "romance", "queries": ["romance AI short film", "romantic AI animation"]},
    {"id": "adventure_western", "queries": ["adventure AI short film", "western AI short film"]},
]

# Filtering regexes (aligned with yt_aicinema2.js v2.0.3+)
SHORTS_TEXT_RE = re.compile(r"#shorts\b|\byoutube\s+shorts\b|\bshorts\b", re.I)
VERTICAL_RE = re.compile(r"\b9\s*[:x/]\s*16\b", re.I)
HIDDEN_MUSIC_RE = re.compile(r"\bminimal\b|minimal[\s\-_]?(techno|house|deep|tech|dub)|microhouse|минимал", re.I)
EXCLUDED_TECHNO_RE = re.compile(r"\b(techno|hard\s*techno|acid\s*techno|melodic\s*techno)\b|техно", re.I)
SLOP_RE = re.compile(
    r"\btutorials?\b|how\s+to\s+(?:make|create|use|generate|build|animate|film|direct|start)|"
    r"start\s+making\s+ai|beginner\s+friendly|how\s+i\s+made|step[\s\-]+by[\s\-]+step|"
    r"(?:full|complete|beginner'?s?|ultimate)\s+(?:guide|course|walkthrough)|"
    r"\bwalkthrough\b|\bmasterclass\b|\bcrash\s+course\b|\bbootcamp\b|\bworkshop\b|"
    r"\blessons?\b|\bexplained\b|\bbreakdown\b|\bbehind\s+the\s+scenes\b|\bmaking\s+of\b|"
    r"tips\s+(?:and|&)\s+tricks|prompt(?:s|ing)?\s+(?:guide|tips|tricks|tutorial|engineering)|"
    r"best\s+ai\s+(?:video\s+)?(?:tools?|generators?|models?)|free\s+ai\s+(?:video\s+)?(?:tool|generator)|"
    r"ai\s+video\s+generator|\breview\b|\bcomparison\b|\bbenchmark\b|\bworkflow\b|\bcomfyui\b|"
    r"\bvs\.?\s+(?:runway|sora|kling|pika|luma|veo|hailuo|vidu|seedance|midjourney|gen[\s\-]?[234])\b|"
    r"\b(?:cvpr|iccv|eccv|neurips|iclr|icml|aaai|arxiv|conference|symposium|colloquium|keynote|"
    r"lectures?|seminars?|webinars?|podcasts?|interviews?|panel\s+discussion|panel|was\s+a\s+disaster|"
    r"fireside\s+chat|q\s*&\s*a|livestream|live\s+stream|paper\s+(?:review|explained|summary|presentation)|"
    r"research\s+(?:paper|talk|presentation)|technical\s+paper|two\s+minute\s+papers)\b|"
    r"\breaction\b|\bprank\b|\bcompilation\b|\btiktok\b|топ\s*10|"
    r"урок|обучени[еяю]|обучающ|туториал|гайд|инструкци[яи]|пошагов|мастер[\s\-]?класс|вебинар|"
    r"как\s+(?:сделать|создать|сгенерировать|делать|снять|пользоваться|работать)|"
    r"конференци[яию]|лекци[яию]|симпозиум|семинар|подкаст|интервью|сравнени[ея]|бэкстейдж",
    re.I,
)
EDUCATIONAL_CH_RE = re.compile(
    r"\b(?:papers|tutorials?|academy|university|institute|conference|symposium|podcast|explained|reviews?)\b|"
    r"урок|обучен|конференц|лекци",
    re.I,
)
AI_GENERATOR_RE = re.compile(
    r"\b(?:sora|runway(?:\s*ml)?|gen[\-\s]?[234]|kling(?:\s*ai)?|veo\s*[23]?|luma(?:\s*ai)?|"
    r"dream\s*machine|pika(?:\s*labs)?|hailuo|minimax|vidu(?:\s*ai)?|pixverse|seedance|higgsfield|"
    r"midjourney|stable\s*diffusion|wan\s*2(?:\.\d)?|suno(?:\s*ai)?|udio|elevenlabs|hedra|genmo|"
    r"krea(?:\s*ai)?|kaiber|domoai|klingai|runwayapp)\b",
    re.I,
)
AI_CREATION_RE = re.compile(
    r"\b(?:ai[\-\s]+generated|generated\s+(?:by|with)\s+ai|made\s+(?:by|with|in|using)\s+ai|"
    r"created\s+(?:by|with|using)\s+ai|ai[\-\s]+(?:short(?:\s+film)?|film|movie|cinema|animation|"
    r"animated|music\s+video|visualizer|trailer|sci[\-\s]?fi|horror|fantasy|anime|cyberpunk|"
    r"steampunk|documentary|asmr)|(?:short|sci[\-\s]?fi|horror|fantasy|cyberpunk|steampunk|"
    r"animated)\s+ai\s+(?:film|movie|short|cinema|animation|video)|waiff|"
    r"higgsfield\s+(?:global\s+)?(?:film\s+)?festival|runway\s+ai\s+film\s+festival)\b|"
    r"сгенерирован[оаы]?\s+(?:ии|нейросет)|создан[оаы]?\s+(?:ии|нейросет)|"
    r"ии[\-\s]*(?:фильм|кино|анимац|клип|мульт|короткометраж)",
    re.I,
)
AI_CHANNEL_RE = re.compile(
    r"\b(?:ai\s+(?:film|films|cinema|movie|movies|studio|studios|art|animation|visuals?|music|"
    r"short|shorts|creator|labs?)|generative\s+ai|neural\s+cinema)\b|нейросет|ии[\-\s]*(?:кино|фильм|студи)",
    re.I,
)
AI_TECH_SIG_RE = re.compile(r"(?:^|[\s\n])(?:negative\s+)?prompt\s*:|(?:^|[\s\n])seed\s*:\s*\d+|generated\s+with\s*:|tools?\s+used\s*:", re.I)
ABOUT_AI_RE = re.compile(
    r"\b(?:short\s+film\s+about\s+ai|film\s+about\s+ai|movie\s+about\s+ai|documentary\s+about\s+ai|"
    r"about\s+artificial\s+intelligence|ai\s+that\s+runs\s+the\s+world|will\s+ai\s+replace|"
    r"future\s+of\s+ai|ai\s+news|ai\s+update|truth\s+about\s+ai)\b|"
    r"фильм\s+про\s+ии|фильм\s+об\s+ии|новости\s+ии|будущее\s+ии",
    re.I,
)

USER_AGENT = "Mozilla/5.0 (compatible; LampaAICinemaIndexer/1.0)"
SSL_CTX = ssl.create_default_context()


def clean_text(raw: Any, max_len: int) -> str:
    if raw is None:
        return ""
    s = html_lib.unescape(str(raw))
    s = TAG_RE.sub(" ", s)
    s = CONTROL_RE.sub(" ", s)
    s = WS_RE.sub(" ", s).strip()
    if len(s) > max_len:
        s = s[: max_len - 1].rstrip() + "…"
    return s


def _is_public_ip_str(ip_str: str) -> bool:
    try:
        ip = ipaddress.ip_address(ip_str)
    except ValueError:
        return False
    if ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_multicast or ip.is_reserved or ip.is_unspecified:
        return False
    if isinstance(ip, ipaddress.IPv6Address) and ip.ipv4_mapped is not None:
        return _is_public_ip_str(str(ip.ipv4_mapped))
    return True


def is_safe_https_origin(uri: Any) -> str:
    if not isinstance(uri, str):
        return ""
    s = uri.strip()
    m = re.match(r"^https://([^/?#]+)", s, re.I)
    if not m:
        return ""
    auth = m.group(1).lower()
    if "@" in auth or "[" in auth or "]" in auth:
        return ""
    host = auth.split(":", 1)[0]
    if not host or "." not in host or host == "localhost" or host.endswith(".localhost"):
        return ""
    if re.fullmatch(r"[\d.]+|0x[0-9a-f]+", host, re.I):
        if not _is_public_ip_str(host):
            return ""
    try:
        infos = socket.getaddrinfo(host, None)
        if not infos:
            return ""
        for info in infos:
            addr = info[4][0]
            if not _is_public_ip_str(addr):
                return ""
    except OSError:
        return ""
    return "https://" + auth


class _NoRedirectHandler(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


_SAFE_OPENER = urllib.request.build_opener(
    urllib.request.HTTPSHandler(context=SSL_CTX),
    _NoRedirectHandler(),
)


def http_get(url: str, timeout: int = 12, max_redirects: int = 2) -> str:
    cur = url
    for _ in range(max_redirects + 1):
        origin = is_safe_https_origin(cur)
        if not origin:
            raise ValueError(f"blocked unsafe URL: {cur[:80]}")
        req = urllib.request.Request(cur, headers={"User-Agent": USER_AGENT})
        try:
            with _SAFE_OPENER.open(req, timeout=timeout) as resp:
                return resp.read(2_000_000).decode("utf-8", "ignore")
        except urllib.error.HTTPError as err:
            if err.code in (301, 302, 303, 307, 308):
                loc = err.headers.get("Location")
                if not loc:
                    raise
                cur = urllib.parse.urljoin(cur, loc)
                continue
            raise
    raise ValueError("too many redirects")


def get_invidious_instances() -> list[str]:
    out: list[str] = []
    seen: set[str] = set()
    try:
        data = json.loads(http_get(INVIDIOUS_REGISTRY_URL, timeout=10))
        if isinstance(data, list):
            for entry in data:
                if len(out) >= 5:
                    break
                if isinstance(entry, list) and len(entry) > 1 and isinstance(entry[1], dict):
                    if entry[1].get("api") and entry[1].get("type") == "https":
                        origin = is_safe_https_origin(entry[1].get("uri"))
                        if origin and origin not in seen:
                            seen.add(origin)
                            out.append(origin)
    except Exception as exc:
        print(f"[warn] invidious registry fetch failed: {exc}", file=sys.stderr)
    for seed in INVIDIOUS_SEEDS:
        origin = is_safe_https_origin(seed)
        if origin and origin not in seen:
            seen.add(origin)
            out.append(origin)
    return out


def has_ai_provenance(title: str, desc: str, channel: str) -> bool:
    td = f"{title} {desc}"
    all_blob = f"{td} {channel}"
    return bool(
        AI_GENERATOR_RE.search(all_blob)
        or AI_CREATION_RE.search(td)
        or AI_TECH_SIG_RE.search(td)
        or AI_CHANNEL_RE.search(channel)
    )


def is_slop(title: str, desc: str, channel: str) -> bool:
    blob = f"{title} {desc}"
    if SLOP_RE.search(blob):
        return True
    if EDUCATIONAL_CH_RE.search(channel):
        return True
    if ABOUT_AI_RE.search(blob) and not AI_GENERATOR_RE.search(f"{blob} {channel}"):
        return True
    return False


def is_short_video(title: str, desc: str, length_sec: int) -> bool:
    if 0 < length_sec < 90:
        return True
    blob = f"{title} {desc}"
    return bool(SHORTS_TEXT_RE.search(blob) or VERTICAL_RE.search(blob))


def fetch_rss_channel(channel_id: str) -> list[dict[str, Any]]:
    if not UC_ID_RE.match(channel_id):
        return []
    url = f"https://www.youtube.com/feeds/videos.xml?channel_id={urllib.parse.quote(channel_id, safe='')}"
    try:
        xml_text = http_get(url, timeout=10)
    except Exception:
        return []

    # Guard against XML entity expansion (reject DOCTYPE / ENTITY)
    if "<!DOCTYPE" in xml_text.upper() or "<!ENTITY" in xml_text.upper():
        return []

    try:
        root = ET.fromstring(xml_text)
    except ET.ParseError:
        return []

    ns = {
        "atom": "http://www.w3.org/2005/Atom",
        "yt": "http://www.youtube.com/xml/schemas/2015",
        "media": "http://search.yahoo.com/mrss/",
    }
    items: list[dict[str, Any]] = []
    for entry in root.findall("atom:entry", ns)[:15]:
        vid_el = entry.find("yt:videoId", ns)
        title_el = entry.find("atom:title", ns)
        author_el = entry.find("atom:author/atom:name", ns)
        pub_el = entry.find("atom:published", ns)
        desc_el = entry.find("media:group/media:description", ns)

        vid = (vid_el.text or "").strip() if vid_el is not None else ""
        if not YT_ID_RE.match(vid):
            continue
        title = clean_text(title_el.text if title_el is not None else "", MAX_TITLE_LEN)
        channel = clean_text(author_el.text if author_el is not None else "", MAX_CHANNEL_LEN)
        desc = clean_text(desc_el.text if desc_el is not None else "", MAX_DESC_LEN)
        pub = clean_text(pub_el.text[:10] if (pub_el is not None and pub_el.text) else "", 16)
        items.append({
            "id": vid,
            "t": title or vid,
            "c": channel,
            "cid": channel_id,
            "d": desc,
            "l": 0,
            "v": 0,
            "p": pub,
            "hd": 0,
            "wl": 1,
            "m": 0,
        })
    return items


def invidious_search(instances: list[str], query: str, page: int = 1) -> list[dict[str, Any]]:
    q_enc = urllib.parse.quote(query, safe="")
    suffix = f"&page={page}" if page > 1 else ""
    for origin in instances:
        url = f"{origin}/api/v1/search?q={q_enc}&type=video{suffix}"
        try:
            data = json.loads(http_get(url, timeout=12))
            if isinstance(data, list) and data:
                return data
        except Exception:
            continue
    return []


def map_invidious_item(v: dict[str, Any], is_music: bool) -> dict[str, Any] | None:
    if not isinstance(v, dict):
        return None
    if v.get("type") and v.get("type") != "video":
        return None
    if v.get("liveNow") or v.get("isUpcoming"):
        return None

    vid = str(v.get("videoId") or "")
    if not YT_ID_RE.match(vid):
        return None

    title = clean_text(v.get("title") or vid, MAX_TITLE_LEN)
    channel = clean_text(v.get("author") or "", MAX_CHANNEL_LEN)
    cid = str(v.get("authorId") or "")
    if cid and not UC_ID_RE.match(cid):
        cid = ""
    desc = clean_text(v.get("description") or "", MAX_DESC_LEN)
    length_sec = int(v.get("lengthSeconds") or 0) if str(v.get("lengthSeconds") or "").isdigit() else 0
    views = int(v.get("viewCount") or 0) if str(v.get("viewCount") or "").isdigit() else 0
    pub = clean_text(v.get("publishedText") or "", 32)
    is_hd = 1 if (v.get("is4k") or v.get("is8k")) else 0

    return {
        "id": vid,
        "t": title or vid,
        "c": channel,
        "cid": cid,
        "d": desc,
        "l": length_sec,
        "v": views,
        "p": pub,
        "hd": is_hd,
        "wl": 0,
        "m": 1 if is_music else 0,
    }


def evaluate_channel_purity(items: list[dict[str, Any]]) -> bool:
    regular = [it for it in items if not is_short_video(it["t"], it["d"], it["l"])]
    if len(regular) < 3:
        return False
    slop_hits = sum(1 for it in regular if is_slop(it["t"], it["d"], it["c"]))
    if slop_hits > 0:
        return False
    ai_hits = sum(1 for it in regular if has_ai_provenance(it["t"], it["d"], it["c"]))
    return (ai_hits / len(regular)) >= PURITY_THRESHOLD


def build_catalog() -> dict[str, Any]:
    instances = get_invidious_instances()
    print(f"[info] Invidious instances: {instances}", file=sys.stderr)

    shelves_out: dict[str, list[dict[str, Any]]] = {}
    channel_stats: dict[str, dict[str, Any]] = {}
    total_unique_ids: set[str] = set()

    for shelf in SHELVES:
        sid = shelf["id"]
        is_music = bool(shelf.get("isMusic"))
        exclude_techno = bool(shelf.get("excludeTechno"))
        min_sec = int(shelf.get("minSec") or 0)
        max_sec = int(shelf.get("maxSec") or 0)

        seen_in_shelf: set[str] = set()
        kept: list[dict[str, Any]] = []

        for q in shelf["queries"][:2]:
            raw_list = invidious_search(instances, q, page=1)
            time.sleep(0.35)
            for raw in raw_list:
                item = map_invidious_item(raw, is_music)
                if not item:
                    continue
                vid = item["id"]
                if vid in seen_in_shelf:
                    continue
                if is_short_video(item["t"], item["d"], item["l"]):
                    continue
                if min_sec > 0 and item["l"] > 0 and item["l"] < min_sec:
                    continue
                if max_sec > 0 and item["l"] > max_sec:
                    continue
                if is_music and HIDDEN_MUSIC_RE.search(f"{item['t']} {item['c']} {item['d']}"):
                    continue
                if exclude_techno and EXCLUDED_TECHNO_RE.search(f"{item['t']} {item['c']} {item['d']}"):
                    continue
                if is_slop(item["t"], item["d"], item["c"]):
                    continue
                if not has_ai_provenance(item["t"], item["d"], item["c"]):
                    continue

                seen_in_shelf.add(vid)
                total_unique_ids.add(vid)
                kept.append(item)

                cid = item["cid"]
                if cid and UC_ID_RE.match(cid):
                    st = channel_stats.setdefault(cid, {"name": item["c"], "hits": 0})
                    st["hits"] += 1
                    if item["c"]:
                        st["name"] = item["c"]

            if len(kept) >= MAX_PER_SHELF:
                break

        kept.sort(key=lambda x: (x["hd"], x["v"]), reverse=True)
        shelves_out[sid] = kept[:MAX_PER_SHELF]
        print(f"[info] shelf {sid}: {len(shelves_out[sid])} videos", file=sys.stderr)

    # Validate candidate channels via YouTube Atom RSS purity gate (>= 85% AI + 0 slop)
    verified_channels: dict[str, str] = {}
    for cid, name in SEED_CHANNELS:
        if UC_ID_RE.match(cid):
            verified_channels[cid] = clean_text(name, MAX_CHANNEL_LEN)

    candidates = sorted(
        [(cid, info) for cid, info in channel_stats.items() if cid not in verified_channels],
        key=lambda kv: -kv[1]["hits"],
    )[:30]

    for cid, info in candidates:
        if len(verified_channels) >= MAX_CHANNELS:
            break
        rss_items = fetch_rss_channel(cid)
        time.sleep(0.2)
        if rss_items and evaluate_channel_purity(rss_items):
            verified_channels[cid] = clean_text(info["name"], MAX_CHANNEL_LEN)
            # Mark matching videos already in shelves as trusted (wl=1)
            for s_list in shelves_out.values():
                for it in s_list:
                    if it.get("cid") == cid:
                        it["wl"] = 1
            # Backfill fresh releases from RSS into "new" shelf
            new_list = shelves_out.setdefault("new", [])
            new_ids = {x["id"] for x in new_list}
            for ri in rss_items[:3]:
                if ri["id"] in new_ids:
                    continue
                if is_short_video(ri["t"], ri["d"], ri["l"]) or is_slop(ri["t"], ri["d"], ri["c"]):
                    continue
                new_ids.add(ri["id"])
                total_unique_ids.add(ri["id"])
                new_list.append(ri)
            if len(new_list) > MAX_PER_SHELF:
                shelves_out["new"] = new_list[:MAX_PER_SHELF]

    catalog = {
        "version": 1,
        "generated_at": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "channels": [{"id": cid, "name": name} for cid, name in sorted(verified_channels.items(), key=lambda kv: kv[1].lower())],
        "playlists": [],
        "shelves": shelves_out,
        "stats": {
            "total_unique": len(total_unique_ids),
            "verified_channels": len(verified_channels),
        },
    }
    return catalog


def main() -> int:
    catalog = build_catalog()
    total_unique = catalog["stats"]["total_unique"]
    print(f"[info] total unique videos: {total_unique}, verified channels: {catalog['stats']['verified_channels']}", file=sys.stderr)
    if total_unique < MIN_TOTAL_VIDEOS:
        print(f"[error] refusing to overwrite catalog: only {total_unique} videos (< {MIN_TOTAL_VIDEOS})", file=sys.stderr)
        return 1

    tmp_path = OUT_PATH + ".tmp"
    with open(tmp_path, "w", encoding="utf-8") as fh:
        json.dump(catalog, fh, ensure_ascii=False, separators=(",", ":"))
    os.replace(tmp_path, OUT_PATH)
    print(f"[ok] wrote {OUT_PATH} ({os.path.getsize(OUT_PATH)} bytes)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
