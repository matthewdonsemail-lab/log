---
name: log-discord-own-server
description: "Making or changing the owner's community. A log play (docs/useCases/discord/ownServer.md): The owner has written down how a server of their own should look: its channels, what each is for, which one is a forum, which are hidden. log turns that into a plan file, shows what it would make, then makes it. Changing the server later is the same work: change the plan, run it again, and only the differences are done."
when_to_use: "Use when the owner asks for this, in words like: \"make the first community from my list\", \"set up my own discord server from my plan\", \"customise my own community server\", \"add a channel to my community\", \"unhide the paid channel in my community\", \"one post a minute in that channel, and it has to be title, description, link\""
metadata:
  summary: "Making or changing the owner's community"
---

# Making or changing the owner's community

This is the log play `discord/ownServer`. Before anything else, call the log MCP tool `getGuide({ useCase: "discord/ownServer" })`: it returns this page and makes it the session's play, so every log tool's answer says which step you are on and a send with no play loaded is refused (rules 157, 158). Then follow the steps in order.

Draft every message from that person's own thread and the owner's real replies (`voice` with no text, `search`), never from memory, and never send two that read alike (`sameAsSent`).

The owner has written down how a server of their own should look: its channels, what each is for, which one is a forum, which are hidden. log turns that into a plan file, shows what it would make, then makes it. Changing the server later is the same work: change the plan, run it again, and only the differences are done.

How the owner asks for it: "make the first community from my list", "set up my own discord server from my plan", "customise my own community server", "add a channel to my community", "unhide the paid channel in my community", "one post a minute in that channel, and it has to be title, description, link"

## Run it from a fresh context

Say: **"go on docs/useCases/discord/ownServer.md for <account>, <plan file>"**. The agent reads this page and runs the steps.

## The steps


| # | Step | Tool | Done when |
| --- | --- | --- | --- |
| 1 | Write the plan file from the owner's own words, outside this repo | a YAML file with server and channels | every channel the owner named is in it, in their order, with the welcome message and each chat's rules under `pinned`, and nothing they didn't name |
| 2 | See what it would make or change | `discordCommunity` { account, plan } | the steps match what the owner asked for |
| 3 | Make it when the owner said to | `discordCommunityLive` { account, plan, approvedBy: "<owner>", overGate: true, confirmLive: true } | every step says done, pinned messages included |
| 4 | Check the server against the plan | `discordCommunity` { account, plan } | it says the server already matches the plan |
| 5 | Read a channel back and tell the owner what is there | `discordRead` { account, channel: "<channel id>" } | the owner knows what was made and what is still theirs to do |

## What to keep in mind

- **Only what the owner wrote.** No extra channels, roles, rules or icon because other servers have them.
- **The pinned messages are the owner's.** Their text as they gave it, or in their own way of writing when they asked for rules to be written. A part they still have to write, like their honest take on a tool, stays out until they write it.
- **`overGate: true` only when the owner said** their server's posts can go over the voice gate (rule 137). Without that, leave `pinned` out and give the owner the finished text to paste.
- **Deleting needs its own yes.** A channel taken out of the plan stays on the server, and one that changed kind is hidden as `<name>-old`. Say what would be deleted and that it can't be undone, then put it under `remove`. One with messages in it is deleted by the owner in the app.
- **A refusal stops it.** What was done stays done, the rest is listed as left, and nothing is retried (rule 94). The same plan run again later carries on from there.
- **No answer while the server is being made** means it may exist. Run `discordServers` { account } before running the plan again.
- **Inviting people is separate work.** This play never makes an invite or messages anyone.

## Related

- Up: [All use cases](https://github.com/matthewdonsemail-lab/log/blob/main/docs/useCases/README.md)
- [Replying in a Discord server channel](../log-discord-server-reply/SKILL.md)
- [Going through a Discord forum for posts worth answering](../log-discord-forum-posts/SKILL.md)
- [Connect your agent](https://github.com/matthewdonsemail-lab/log/blob/main/docs/mcp.md) · [Trust](https://github.com/matthewdonsemail-lab/log/blob/main/docs/trust.md)
