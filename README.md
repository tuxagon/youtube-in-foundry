# YouTube in Foundry

A Foundry VTT module that syncs a YouTube playlist across the GM and players' clients.

## Install

In Foundry's module browser, paste the manifest URL:

```
https://github.com/tuxagon/youtube-in-foundry/releases/latest/download/module.json
```

## Use

- The GM opens the player from the **YouTube** button in the sounds row of the scene-controls toolbar, builds a library from YouTube URLs, and presses play.
- Play, pause, loop, stop, and video changes propagate to every connected client _(a heartbeat keeps drift under ~2 seconds)_.

## Develop

```sh
bun install
# Set FOUNDRY_DATA to your local install of Foundry's user data
FOUNDRY_DATA="$HOME/FoundryVTT" mise run dev
mise run watch
```
