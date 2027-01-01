# Making or changing the owner's community

The owner has written down how a server of their own should look: its channels, what each is for, which one is a forum, which are hidden. log turns that into a plan file, shows what it would make, then makes it. Changing the server later is the same work: change the plan, run it again, and only the differences are done.

How the owner asks for it: "make the first community from my list", "set up my own discord server from my plan", "customise my own community server", "add a channel to my community", "unhide the paid channel in my community", "one post a minute in that channel, and it has to be title, description, link"

## Run it from a fresh context

Say: **"go on docs/useCases/discord/ownServer.md for <account>, <plan file>"**. The agent reads this page and runs the steps.

## The steps

<!-- stepsDiagram: written by `bun run docs:build` from the steps table below, not edited by hand -->
```mermaid
flowchart TD
  s0["1. Write the plan file from the owner's own words, outside this re…<br/><i>a YAML file with server and channels</i>"]
  s1["2. See what it would make or change<br/><i>discordCommunity</i>"]
  s2["3. Make it when the owner said to<br/><i>discordCommunityLive</i>"]
  s3["4. Check the server against the plan<br/><i>discordCommunity</i>"]
  s4["5. Read a channel back and tell the owner what is there<br/><i>discordRead</i>"]
  s0 --> s1
  s1 --> s2
  s2 --> s3
  s3 --> s4
```
<!-- /stepsDiagram -->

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

- Up: [All use cases](../README.md)
- [Replying in a Discord server channel](serverReply.md)
- [Going through a Discord forum for posts worth answering](forumPosts.md)
- [Connect your agent](../../mcp.md) · [Trust](../../trust.md)
