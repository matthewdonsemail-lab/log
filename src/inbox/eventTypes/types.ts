export interface EventTypeDoc {
  label: string;
  about: string;
}

export const UNRECOGNISED_LABEL = "Not recognised yet";

export const EVENT_TYPES: Readonly<Record<string, EventTypeDoc>> = {
  message: { label: "Message received", about: "A message someone sent to one of your accounts." },
  ownMessage: { label: "Message sent", about: "A message your account sent, from log or found when catching up on a chat." },
  watching: { label: "Watching started", about: "The live watcher started listening to this account." },
  socket: { label: "Live connection changed", about: "X's live DM connection changed state, for example it locked or dropped." },
  badge: { label: "Unread counts changed", about: "X's own unread counts for notifications and messages changed." },
  notification: { label: "Notification", about: "A new X notification arrived, such as a like, reply or follow." },
  pollRefused: { label: "Unread check refused", about: "X refused the regular check of its unread counts." },
  notificationsRefused: { label: "Notifications refused", about: "X refused to give the list of new notifications." },
  unopened: { label: "Encrypted DM not open yet", about: "An encrypted X DM couldn't be read yet: it is waiting, was opened later, or was given up on." },
  ownActivity: { label: "Your account's activity", about: "Something your own X account did, such as a post, reply or like." },
  ownActivityRefused: { label: "Activity check refused", about: "X refused the check of your own account's recent activity." },
  open: { label: "Connection opened", about: "The live connection to Discord opened." },
  closed: { label: "Connection closed", about: "The live connection to Discord closed or dropped." },
  hello: { label: "Connection confirmed", about: "Slack confirmed the live connection is up." },
  reconnect_url: { label: "Reconnect address", about: "Slack handed over a fresh address to reconnect with later." },
  relayJoined: { label: "Session attached", about: "A session attached to the account's live feed; sent to that session only, never stored." },
  voiceRoom: { label: "Voice room", about: "The account joined, left or changed state in a Discord voice room." },
  voiceHeard: { label: "Heard in voice room", about: "Someone spoke in the voice room: how long, and the saved recording." },
  voiceSaid: { label: "Said in voice room", about: "The words someone said in the voice room, written out as text." },
  voiceCall: { label: "Voice call", about: "A Discord call rang, ran or ended in a chat." },
  attachmentsSeen: { label: "Attachment observed", about: "The files or pictures attached to a message." },
  messageEdited: { label: "Message edited", about: "A message's text changed since log last saved it." },
  conversationSeen: { label: "Conversation observed", about: "A chat was read, with its folder and who is in it." },
  identityLearned: { label: "Identity observed", about: "Which username and display name go with an account number." },
  accountIdentified: { label: "Account identified", about: "The account number of one of your own accounts." },
  profileSeen: { label: "Profile observed", about: "Someone's profile details, such as their bio or follower count." },
  personNamed: { label: "Person named", about: "A person was created or given a name." },
  identityLinked: { label: "Account linked to a person", about: "An account was marked as belonging to a person." },
  identityUnlinked: { label: "Account unlinked from a person", about: "An account was taken off a person." },
  identityNotLinked: { label: "Accounts marked as different people", about: "Two accounts were marked as definitely not the same person." },
  personFactRecorded: { label: "Fact recorded", about: "A fact about a person was saved." },
  personDescribed: { label: "Person described", about: "A written description of a person was saved." },
  personHated: { label: "Added to the avoid list", about: "A person was added to the avoid list, with a reason." },
  personUnhated: { label: "Taken off the avoid list", about: "A person was taken off the avoid list." },
};
