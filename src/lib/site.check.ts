import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as content from "../data/content.ts";
import { escapeXml, formatDate, SITE_URL } from "./site.ts";

assert.equal(escapeXml(`a&b<"'>`), "a&amp;b&lt;&quot;&apos;&gt;");
assert.equal(formatDate("2026-09-15"), "15 Sept 2026");
assert.equal(SITE_URL, "https://forindadev.netlify.app");

const { frameworks, builtOn, tools, teaching, clientWork } = content;
assert.deepEqual(frameworks.map((f) => f.name), ["clarusjs", "KickJS", "z-ui"]);
const [clarus, kick, zui] = frameworks;
assert.equal(clarus.npm, "clarusjs");
assert.equal(kick.npm, "@forinda/kickjs");
assert.equal(zui.early, true);
assert.equal(zui.npm, undefined);
assert.deepEqual(builtOn.map((p) => p.name), ["swala", "kzig", "kick-rs", "clarusjs-vscode", "kickjs-zed"]);
assert.deepEqual(tools.map((p) => p.name), ["formercial", "fordb", "fcms"]);
assert.deepEqual(teaching.map((p) => p.name), ["learn-zig-with-forinda", "framework-patterns-js"]);

const source = readFileSync(new URL("../data/content.ts", import.meta.url), "utf8");
assert.ok(!source.includes("RTC SDK"), "RTC SDK is dropped");
assert.ok(!source.includes("react-router-map"), "react-router-map is dropped");

const hrefs = [
  ...[...frameworks, ...builtOn, ...tools, ...teaching].flatMap((p) => p.links.map((l) => l.href)),
  ...clientWork.map((c) => c.href),
];
for (const href of hrefs) assert.match(href, /^https:\/\//, href);

console.log("site checks passed");
