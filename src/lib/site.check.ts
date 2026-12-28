import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as content from "../data/content.ts";
import { escapeXml, formatDate, SITE_URL } from "./site.ts";

assert.equal(escapeXml(`a&b<"'>`), "a&amp;b&lt;&quot;&apos;&gt;");
assert.equal(formatDate("2026-09-15"), "15 Sept 2026");
assert.equal(SITE_URL, "https://forinda.org");

const { builtOn, tools, teaching, clientWork } = content;
// The four big projects live in src/pages/work (listProjects()), not here.
assert.ok(!("frameworks" in content) && !("kickDb" in content), "frameworks moved to the project pages");
assert.equal(content.stats.repos, 210);
assert.equal(content.stats.since, 2019);
assert.equal(content.kickPackages, 22);
for (const p of [...builtOn, ...tools, ...teaching]) assert.ok(p.line && p.line.length <= 70, `${p.name}: one short line`);
assert.deepEqual(builtOn.map((p) => p.name), ["swala", "zui Studio", "kzig", "kick-rs", "clarusjs-vscode", "kickjs-zed", "inspo"]);
assert.deepEqual(tools.map((p) => p.name), ["formercial", "fordb", "fcms"]);
assert.deepEqual(teaching.map((p) => p.name), ["learn-zig-with-forinda", "framework-patterns-js", "tutme"]);

const source = readFileSync(new URL("../data/content.ts", import.meta.url), "utf8");
assert.ok(!source.includes("RTC SDK"), "RTC SDK is dropped");
assert.ok(!source.includes("react-router-map"), "react-router-map is dropped");

const hrefs = [
  ...[...builtOn, ...tools, ...teaching].flatMap((p) => p.links.map((l) => l.href)),
  ...clientWork.map((c) => c.href),
];
for (const href of hrefs) assert.match(href, /^https:\/\//, href);

console.log("site checks passed");
