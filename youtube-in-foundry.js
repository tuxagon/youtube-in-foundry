import { YoutubePlayerApp } from "./module/player/index.js";
import { registerSceneControls } from "./module/scene-controls.js";
import { registerSettings } from "./module/settings.js";
import { onModuleMessage, SOCKET_TYPES } from "./module/socket.js";
import { log, MODULE_ID } from "./module/utils.js";

function openYoutubePlayer() {
  YoutubePlayerApp.open();
}

function shouldAutoOpenPlayer(msg) {
  return (
    !game.user?.isGM &&
    !YoutubePlayerApp.instance &&
    msg?.type === SOCKET_TYPES.STATE &&
    msg.state?.videoId
  );
}

Hooks.once("init", () => {
  registerSettings();
  registerSceneControls();

  const api = {
    openYoutubePlayer,
    YoutubePlayerApp,
  };
  game.modules.get(MODULE_ID).api = api;
  globalThis.youtubeInFoundry = api;

  log(`Initializing version ${game.modules.get(MODULE_ID).version}`);
});

Hooks.once("ready", () => {
  onModuleMessage((msg) => {
    if (shouldAutoOpenPlayer(msg)) {
      // Boot applies the persisted state and requests a fresh snapshot;
      // feeding this message in too would force a second render that
      // detaches the just-mounted iframe.
      YoutubePlayerApp.open();
      return;
    }
    YoutubePlayerApp.instance?.applyRemoteMessage(msg);
  });
});
