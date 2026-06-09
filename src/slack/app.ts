import { App } from "@slack/bolt";

import config from "../config";

import { registerCommands } from "./commands";
import { registerEvents } from "./events";

export function createSlackApp(): App {
  const app = new App({
    token: config.slackBotToken, // xoxb-
    appToken: config.slackAppToken, // xapp-
    socketMode: true,
  });

  registerCommands(app);
  registerEvents(app);

  return app;
}
