import { YoutubePlayerApp } from "./player/index.js";

export function registerSceneControls() {
  Hooks.on("getSceneControlButtons", (controls) => {
    controls.sounds.tools["youtube-in-foundry-open"] = {
      name: "youtube-in-foundry-open",
      title: "Open YouTube Player",
      icon: "fa-brands fa-youtube",
      button: true,
      onChange: () => YoutubePlayerApp.open(),
    };
  });
}
