from __future__ import annotations

from datetime import datetime
from typing import Any

Fields = dict[str, Any]
Read = tuple[list[str], list[Fields]]

ROW, BUTTON, CHOICE, WORDS, GALLERY, FILE, LINE, ACTIVITY = 1, 2, 3, 10, 12, 13, 14, 16
HOLDERS = (9, 17)
LINK_BUTTON = 5
NOT_SHOWN = {4: "text_input", 5: "user_select", 6: "role_select", 7: "mentionable_select", 8: "channel_select"}
ACTIVITIES = ("Played Game", "Watched Media", "Top Game", "Listened Media", "Listened Session", "Top Artist", "Custom Status", "Launched Activity", "Leaderboard")
PLAYED_ON = ("Desktop", "Xbox", "Playstation", "IOS", "Android", "Nitendo", "Linux", "MacOS")


def unix_time(stamp: str) -> int:
    return int(datetime.fromisoformat(stamp).timestamp())


def button(c: Fields) -> str:
    style = int(c.get("style") or 0)
    if style == LINK_BUTTON:
        return f"*Button: {c.get('url')}*"
    if style > LINK_BUTTON:
        return "*Button: unknown_button_disabled*"
    return f"*Button:* `{c.get('label') or (c.get('emoji') or {}).get('name') or '???'}`"


def choice(c: Fields) -> str:
    picked = next((o for o in c.get("options") or [] if o.get("default")), {})
    named = picked.get("label") or (picked.get("emoji") or {}).get("name")
    return f"*String select:* `{named or c.get('placeholder', 'None selected')}`"


def linked(held: Fields) -> tuple[str, Fields]:
    kind = f"[{held['type']}]" if held.get("type") else ""
    return f"File: {kind} {held.get('url')}", {"type": held.get("content_type", "unknown"), "name": None, "url": held.get("url")}


def gallery(c: Fields) -> Read:
    lines, files = [], []
    for item in c.get("items") or []:
        line, file = linked(item.get("media") or {})
        lines += [line, f"*{item['description']}*"] if item.get("description") else [line]
        files.append(file)
    return lines, files


def at_index(names: tuple[str, ...], n: Any) -> str:
    return names[n] if isinstance(n, int) and 0 <= n < len(names) else "Unknown"


def activity(c: Fields) -> list[str]:
    entry = c.get("content_inventory_entry") or {}
    about = entry.get("extra") or {}
    lines = [at_index(ACTIVITIES, int(entry.get("content_type") or 0) - 1)]
    if about.get("game_name"):
        lines.append(f"Game: {about['game_name']}" + (f"({at_index(PLAYED_ON, about['platform'])})" if about.get("platform") else ""))
    if about.get("artist"):
        lines.append(f"Artist: {about['artist']['name'] if isinstance(about['artist'], dict) else about['artist']}")
    watched = str(about.get("media_title") or "") + (f"({about['media_subtitle']})" if about.get("media_subtitle") else "")
    watched += "".join(f" - {about[key]}" for key in ("media_assets_large_text", "media_assets_small_text") if about.get(key))
    times = "".join(f"{word}: <t:{unix_time(entry[key])}:R>" for word, key in (("Started", "started_at"), ("Expires", "expires_at"), ("Ended", "ended_at")) if entry.get(key))
    named = [f"{word}: {about[key]}" for word, key in (("Url", "url"), ("Activity", "activity_name")) if about.get(key)]
    return [*lines, *([watched] if watched else []), *named, *([times] if times else [])]


def read_one(c: Fields) -> Read:
    sort = c.get("type")
    if sort == ROW:
        lines, files = read_all(c.get("components"))
        return [" | ".join(lines)], files
    if sort in HOLDERS:
        lines, files = read_all(c.get("components"))
        return [f"  {line}" for line in lines], files
    if sort == GALLERY:
        return gallery(c)
    if sort == FILE:
        line, file = linked(c.get("file") or {})
        return [line], [file]
    if sort == ACTIVITY:
        return activity(c), []
    if sort in NOT_SHOWN:
        return [f"*Unimplemented component: {NOT_SHOWN[sort]}*"], []
    plain = {BUTTON: button, CHOICE: choice, WORDS: lambda w: str(w.get("content") or ""), LINE: lambda _: "------------"}.get(sort)
    return ([plain(c)] if plain else []), []


def read_all(components: Any) -> Read:
    lines: list[str] = []
    files: list[Fields] = []
    for c in components or []:
        more, held = read_one(c)
        lines += more
        files += held
    return lines, files
