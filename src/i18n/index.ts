import type { Messages } from "./load";

declare module "use-intl" {
  interface AppConfig {
    Messages: Messages;
  }
}
