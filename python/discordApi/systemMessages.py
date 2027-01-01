from __future__ import annotations

from typing import Any, Callable

Fields = dict[str, Any]

NOTICES: dict[int, str | Callable[[Fields], str | None]] = {
    1: lambda d: f"Added {first_named(d)} to the {place_of(d)}.",
    2: lambda d: f"Removed {first_named(d)} from the {place_of(d)}.",
    3: lambda d: "Call ended" if (d.get("call") or {}).get("ended_timestamp") else "Started a call.",
    4: "Changed the channel name to {content}.",
    5: "Changed the channel icon.",
    6: "Pinned a message to this channel.",
    7: "Joined the server.",
    8: lambda d: boosted(d),
    9: lambda d: boosted(d, 1),
    10: lambda d: boosted(d, 2),
    11: lambda d: boosted(d, 3),
    12: "Added {content} to this channel. Its most important updates will show up here.",
    14: "This server has been removed from Server Discovery because it no longer passes all the requirements.",
    15: "This server is eligible for Server Discovery again and has been automatically relisted!",
    16: "This server has failed Discovery activity requirements for 1 week.",
    17: "This server has failed Discovery activity requirements for 3 weeks in a row.",
    18: "Started a thread: {content}.",
    21: "Start of a thread",
    22: "Kind reminder to invite more people to this server.",
    25: lambda d: with_name("Subscribed to {}!", d, "role_subscription_data", "tier_name"),
    27: "Started {content}.",
    28: "Ended {content}.",
    29: "Is now a speaker.",
    30: "Requested to speak.",
    31: "Changed the Stage topic: {content}.",
    32: lambda d: f"Upgraded {(d.get('application') or {}).get('name') or 'a deleted application'} to premium for this server!",
    36: "Enabled security actions until {content}.",
    37: "Disabled security actions.",
    38: "Reported a raid.",
    39: "Reported a false alarm.",
    44: lambda d: with_name("Purchased {}!", d, "purchase_notification", "guild_product_purchase", "product_name"),
    51: lambda d: with_name("Messaged you from {}", d, "application", "name"),
    55: "Activated HD Streaming Mode",
}

AUTOMOD_LINES = (
    ("channel_id", "In channel: <#{}>"),
    ("block_profile_update_type", "Blocked profile update: {}"),
    ("quarantine_user", "Quarantine user reason: {}"),
    ("quarantine_user_action", "Quarantine type: {}"),
    ("application_name", "Application that triggered the rule: {}"),
)


def first_named(d: Fields) -> str:
    return str(((d.get("mentions") or [{}])[0] or {}).get("username") or "someone")


def place_of(d: Fields) -> str:
    return "thread" if "guild_id" in d else "group"


def boosted(d: Fields, level: int = 0) -> str:
    times = f"Just boosted the server {d['content']} times!" if d.get("content") else "Just boosted the server!"
    return f"{times}Server has achieved Level {level}!" if level else times


def with_name(words: str, d: Fields, *path: str) -> str | None:
    found: Any = d
    for key in path:
        found = found.get(key) if isinstance(found, dict) else None
    return words.format(found) if found else None


def quoted_lines(lines: list[str]) -> str:
    return "\n".join(f"> {line}" for line in lines)


def taken_out(embeds: list[Fields], kind: str) -> tuple[Fields | None, list[Fields]]:
    at = next((n for n, embed in enumerate(embeds) if embed.get("type") == kind), None)
    if at is None:
        return None, embeds
    values = {field.get("name"): field.get("value") for field in embeds[at].get("fields") or []}
    return values, embeds[:at] + embeds[at + 1:]


def automod(values: Fields) -> str:
    told = [words.format(values[name]) for name, words in AUTOMOD_LINES if name in values]
    return quoted_lines(["*AUTOMOD ALERT*", f"Rule {values.get('rule_name')} violation detected!", *told])


def poll_result(values: Fields) -> str:
    won, total = int(values.get("victor_answer_votes") or 0), int(values.get("total_votes") or 0)
    share = round(won / total * 100) if total else 0
    return quoted_lines([
        "*Poll has ended, results:*",
        values.get("poll_question_text", "???"),
        f"Winning answer: {values.get('victor_answer_text', '???')}, {share}%",
        f"Votes: {won} of total: {total}",
    ])


EMBEDDED: dict[int, tuple[str, Callable[[Fields], str]]] = {
    24: ("auto_moderation_message", automod),
    46: ("poll_result", poll_result),
}


def told_as_text(d: Fields, content: str, embeds: list[Fields]) -> tuple[str, list[Fields]]:
    sort = d.get("type") or 0
    if sort in EMBEDDED:
        kind, words = EMBEDDED[sort]
        values, left = taken_out(embeds, kind)
        return (content, embeds) if values is None else (words(values), left)
    if sort == 41:
        bought = embeds[0].get("url") if embeds else "url not found"
        return f"> *Bought a gift: {bought}*", embeds[1:]
    notice = NOTICES.get(sort)
    said = notice.replace("{content}", content) if isinstance(notice, str) else notice({**d, "content": content}) if notice else None
    return (f"> *{said}*" if said else content), embeds
