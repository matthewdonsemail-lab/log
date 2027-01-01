---
name: log-discord-own-server
description: "Setting up the owner's own Discord server. A log play (docs/useCases/discord/ownServer.md), picked by log's router: getGuide({ ask }) loads it."
metadata:
  summary: "Setting up the owner's own Discord server"
---

# Setting up the owner's own Discord server

This is the log play `discord/ownServer`. The router picks plays: pass the owner's words to the log MCP tool `getGuide({ ask })`, or load this one by name with `getGuide({ useCase: "discord/ownServer" })`. The full page comes back from that call and becomes the session's play (rules 157, 158).
