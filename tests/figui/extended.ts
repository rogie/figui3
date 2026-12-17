import { existsSync } from "node:fs";
import { test } from "@playwright/test";

// The public checkout installs only Core. Keep integration coverage available
// when a developer installs Extended locally alongside it.
export const hasExtended = existsSync("node_modules/@rogieking/figui3-extended/package.json");
export const extendedTest = hasExtended ? test : test.skip;
export const extendedDescribe = hasExtended ? test.describe : test.describe.skip;
