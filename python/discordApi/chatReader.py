from __future__ import annotations

import re
from pathlib import PurePosixPath
from typing import Any

from discordApi import messageComponents, systemMessages

Fields = dict[str, Any]

GIF_SITES = ("tenor.com/", "giphy.com/", "klipy.com/")
CDN_FILE = re.compile(r"https://(?:cdn|media)\.discord(?:app)?\.(?:com|net)/attachments/\d+/\d+/([^?\s)\]>]+)(?:\?.+)?")
CDN_STARTS = ("https://cdn.discordapp.com/attachments/", "https://media.discordapp.net/attachments")
THINKING_FLAG = 128


def quoted(text: Any) -> str:
    return "> " + str(text).replace("\n", "\n> ")


def from_gif_site(text: str) -> bool:
    return any(site in text for site in GIF_SITES)


def title_link(embed: Fields, said: str) -> str | None:
    url = embed.get("url") or ""
    if not url or from_gif_site(url):
        return None
    kind = embed.get("type", "unknown")
    repeated = url in said.replace("https://x.com", "https://twitter.com")
    return url if kind == "image" or not repeated or (kind != "rich" and ".discordapp." not in url) else None


def with_media(lines: list[str], embed: Fields, url: str) -> list[str]:
    kind = embed.get("type", "unknown")
    if url in lines:
        return lines
    if kind.startswith("gif") and "title" in embed:
        return [f"[{embed['title']}]({url})"]
    return [*lines, quoted(url) if kind == "rich" else url]


def embed_lines(embed: Fields, link: str | None) -> list[str]:
    lines: list[str] = []
    if "title" in embed:
        lines += [" ", quoted(f"[{embed['title']}]({link})")] if link else [quoted(embed["title"])]
    if "description" in embed and "youtube." not in (link or ""):
        lines.append(quoted(embed["description"]))
    for field in embed.get("fields") or []:
        lines += [quoted(field.get("name")), quoted(field.get("value"))]
    picture = (embed.get("image") or {}).get("url")
    video = (embed.get("video") or {}).get("url")
    if picture:
        lines = with_media(lines, embed, picture)
    if video and "youtube." not in video:
        lines = with_media(lines, embed, video)
    footer = (embed.get("footer") or {}).get("text")
    if footer is not None:
        lines.append(quoted(footer))
    author = (embed.get("author") or {}).get("name")
    if author is not None and not from_gif_site(embed.get("url") or "") and (not lines or lines[-1].startswith("> ")):
        lines.append(quoted(f"*— By: {author}*"))
    return lines


def only_a_link(said: str) -> bool:
    return said.startswith("https://") and " " not in said and "\n" not in said


def read_embeds(embeds: list[Fields], said: str) -> tuple[list[Fields], str]:
    read: list[Fields] = []
    for embed in embeds:
        link = title_link(embed, said)
        text = "\n".join(embed_lines(embed, link))
        previewed = any((embed.get(key) or {}).get("proxy_url") for key in ("thumbnail", "image", "video"))
        if not text and not previewed:
            continue
        text = text or " "
        video = None if link else (embed.get("video") or {}).get("url")
        main = video or (embed.get("image") or {}).get("url") or link
        if text == said or (only_a_link(said) and ((main and main in said) or from_gif_site(text))):
            said = ""
        read.append({"type": embed.get("type", "unknown"), "name": None, "url": text})
    return read, said


def read_file(attachment: Fields) -> Fields:
    name = str(attachment.get("filename") or "")
    titled = attachment["title"] + PurePosixPath(name).suffix if attachment.get("title") else name
    seconds = attachment.get("duration_secs")
    return {"type": attachment.get("content_type", "unknown"), "name": titled, "url": attachment.get("url"), **({"duration": round(seconds)} if seconds else {})}


def linked_files(said: str, held: list[Fields]) -> tuple[str, list[Fields]]:
    if not any(start in said for start in CDN_STARTS):
        return said, held
    out = list(held)
    for link in CDN_FILE.finditer(said):
        address = link.group(0).split("?")[0]
        if all(str(one["url"]).split("?")[0] != address for one in out):
            out.append({"type": "unknown", "url": link.group(0), "name": link.group(1)})
    return CDN_FILE.sub("", said), out


def source_of(d: Fields) -> tuple[str, list[Fields], list[Fields]]:
    passed = ((d.get("message_snapshots") or [{}])[0] or {}).get("message")
    held = passed or d
    said = f"[Forwarded]: {passed.get('content') or ''}" if passed else d.get("content") or ""
    return said, held.get("embeds") or [], held.get("attachments") or []


def person(user: Fields) -> Fields:
    return {"id": user.get("id"), "username": user.get("username"), "global_name": user.get("global_name")}


def read_reply(d: Fields) -> Fields | None:
    if "referenced_message" not in d:
        return None
    before = d["referenced_message"]
    if not before:
        return {"id": None, "content": "Deleted message"}
    author = person(before.get("author") or {})
    said, _ = linked_files(source_of(before)[0], [])
    return {"id": before.get("id"), "content": said, "user_id": author["id"], "username": author["username"], "global_name": author["global_name"]}


def read_poll(poll: Fields) -> Fields:
    counted = {one.get("id"): one for one in (poll.get("results") or {}).get("answer_counts") or []}
    options = []
    for answer in poll.get("answers") or []:
        votes = counted.get(answer.get("answer_id")) or {}
        options.append({"answer": (answer.get("poll_media") or {}).get("text"), "id": answer.get("answer_id"), "count": votes.get("count", 0), "me_voted": votes.get("me_voted", False)})
    return {"question": (poll.get("question") or {}).get("text", "???"), "multi": bool(poll.get("allow_multiselect")), "options": options, "expires": messageComponents.unix_time(poll["expiry"]) if poll.get("expiry") else 0}


def read_message(d: Fields) -> Fields:
    said, embeds, attachments = source_of(d)
    said, embeds = systemMessages.told_as_text(d, said, embeds)
    held, said = read_embeds(embeds, said)
    said, held = linked_files(said, held + [read_file(a) for a in attachments])
    if not said and d.get("interaction") and int(d.get("flags") or 0) & THINKING_FLAG:
        said = "Thinking..."
    lines, files = messageComponents.read_all(d.get("components"))
    author = d.get("author") or {}
    return {
        "id": d["id"],
        "channel_id": d.get("channel_id"),
        "timestamp": d["timestamp"],
        "content": said + systemMessages.quoted_lines(lines).strip("\n"),
        "mentions": [person(u) for u in d.get("mentions") or []],
        "user_id": author.get("id"),
        "username": author.get("username"),
        "global_name": author.get("global_name"),
        "referenced_message": read_reply(d),
        "embeds": held + files,
        "stickers": d.get("sticker_items") or [],
        "bot": bool(author.get("bot")),
        **({"poll": read_poll(d["poll"])} if d.get("poll") else {}),
    }


def read_messages(raw: Any) -> list[Fields]:
    return [read_message(d) for d in raw or []]
