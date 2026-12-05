# Event types

Every type the workspace event journal (the `events` table in log.db) records, with the name and meaning the console's Events page shows.
Written by `bun run docs:build` from `EVENT_TYPES` in `src/inbox/eventTypes/types.ts`; `bun run check:docs` fails when a recorded type has no name or description. Not edited by hand.

A platform event log doesn't recognise yet is stored with its raw payload and shows on Events as "Not recognised yet", with its raw type, so it can be looked into and named here.

| Type | Name | Recorded from | What it means |
|---|---|---|---|
| `accountIdentified` | Account identified | log, from other events | The account number of one of your own accounts. |
| `attachmentsSeen` | Attachment observed | log, from other events | The files or pictures attached to a message. |
| `badge` | Unread counts changed | twitter | X's own unread counts for notifications and messages changed. |
| `closed` | Connection closed | discord | The live connection to Discord closed or dropped. |
| `conversationSeen` | Conversation observed | log, from other events | A chat was read, with its folder and who is in it. |
| `hello` | Connection confirmed | slack | Slack confirmed the live connection is up. |
| `identityLearned` | Identity observed | log, from other events | Which username and display name go with an account number. |
| `identityLinked` | Account linked to a person | log, from other events | An account was marked as belonging to a person. |
| `identityNotLinked` | Accounts marked as different people | log, from other events | Two accounts were marked as definitely not the same person. |
| `identityUnlinked` | Account unlinked from a person | log, from other events | An account was taken off a person. |
| `message` | Message received | twitter, discord, slack, instagram | A message someone sent to one of your accounts. |
| `messageEdited` | Message edited | log, from other events | A message's text changed since log last saved it. |
| `notification` | Notification | twitter | A new X notification arrived, such as a like, reply or follow. |
| `notificationsRefused` | Notifications refused | twitter | X refused to give the list of new notifications. |
| `open` | Connection opened | discord | The live connection to Discord opened. |
| `ownActivity` | Your account's activity | twitter | Something your own X account did, such as a post, reply or like. |
| `ownActivityRefused` | Activity check refused | twitter | X refused the check of your own account's recent activity. |
| `ownMessage` | Message sent | twitter, discord, slack, instagram | A message your account sent, from log or found when catching up on a chat. |
| `personDescribed` | Person described | log, from other events | A written description of a person was saved. |
| `personFactRecorded` | Fact recorded | log, from other events | A fact about a person was saved. |
| `personHated` | Added to the avoid list | log, from other events | A person was added to the avoid list, with a reason. |
| `personNamed` | Person named | log, from other events | A person was created or given a name. |
| `personUnhated` | Taken off the avoid list | log, from other events | A person was taken off the avoid list. |
| `pollRefused` | Unread check refused | twitter | X refused the regular check of its unread counts. |
| `profileSeen` | Profile observed | log, from other events | Someone's profile details, such as their bio or follower count. |
| `reconnect_url` | Reconnect address | slack | Slack handed over a fresh address to reconnect with later. |
| `relayJoined` | Session attached | log, internal | A session attached to the account's live feed; sent to that session only, never stored. |
| `socket` | Live connection changed | twitter | X's live DM connection changed state, for example it locked or dropped. |
| `unopened` | Encrypted DM not open yet | twitter | An encrypted X DM couldn't be read yet: it is waiting, was opened later, or was given up on. |
| `voiceCall` | Voice call | log, internal | A Discord call rang, ran or ended in a chat. |
| `voiceHeard` | Heard in voice room | log, internal | Someone spoke in the voice room: how long, and the saved recording. |
| `voiceRoom` | Voice room | log, internal | The account joined, left or changed state in a Discord voice room. |
| `voiceSaid` | Said in voice room | log, internal | The words someone said in the voice room, written out as text. |
| `watching` | Watching started | twitter, discord, slack, instagram | The live watcher started listening to this account. |

## Related

- Up: [How log works](howItWorks.md) · [log's README](../README.md)
- Across: [The live inbox](liveInbox.md) · [Pipeline labels: who and where](pipelineLabels.md)
