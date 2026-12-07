/*
MIT License
Copyright (c) 2026 Rogie King
License: https://github.com/rogie/figui3/blob/main/LICENSE
*/
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";

const root = new URL("../", import.meta.url);
const changelog = readFileSync(new URL("CHANGELOG.md", root), "utf8");
const candidates = [];
let release = null;
let section = "";
let entry = null;

// Record one candidate per top-level bullet. "Fixed" sections are authoritative
// sources for this inventory. Fix verbs elsewhere provide additional leads.
function recordEntry() {
  if (!entry || !release) return;
  if (/^(fixed|bug fixes)$/i.test(section) || /^(fixed|restored|corrected|prevented|resolved|repaired)\b/i.test(entry.text)) {
    const key = createHash("sha256").update(release + "\n" + entry.text).digest("hex").slice(0, 12);
    candidates.push({ id: `changelog:${key}`, release, section, ...entry });
  }
  entry = null;
}

for (const [index, line] of changelog.split(/\r?\n/).entries()) {
  const version = line.match(/^##\s+\[?([^\]\s]+)/);
  const heading = line.match(/^###\s+(.+?)\s*$/);
  const bullet = line.match(/^[-*]\s+(\S.*)$/);
  if (version || heading || bullet || !line.trim()) recordEntry();
  if (version) {
    release = version[1];
    section = "";
  } else if (heading) {
    section = heading[1];
  } else if (bullet) {
    entry = { line: index + 1, text: bullet[1] };
  } else if (entry && /^\s+\S/.test(line)) {
    entry.text += " " + line.trim();
  }
}
recordEntry();

const changeLogEvidence = [
  ["13.0.0", /^Aligned inline chips/, "partial", "tests/figui/regression-properties.spec.ts#chip-size", "Measures height and truncation. Baseline and accessory geometry are separate."],
  ["13.0.0", /^Matched the label end spacing/, "partial", "tests/figui/regression-properties.spec.ts#chip-size", "Covers the generated chevron and ghost remove button."],
  ["12.1.9", /^Restored native double-click/, "property-tested", "tests/figui/regression-properties.spec.ts#native-double-click"],
  ["12.1.8", /^Tabbing to a bound number/, "example-tested", "tests/figui/fig-input-number-binding.spec.ts"],
  ["12.1.5", /^Normalized eight-digit solid hex/, "property-tested", "tests/figui/regression-properties.spec.ts#every-hex-alpha-byte", "Checks every alpha byte. Explicit opacity, paste, and editor updates are also exercised in solid-alpha.spec.ts."],
  ["12.1.2", /^Kept inline chips sized/, "partial", "tests/figui/regression-properties.spec.ts#chip-size", "Covers accessory combinations and chip heights."],
  ["12.0.3", /^Prevented wrapped select tooltips/, "example-tested", "tests/figui/component-contracts.spec.ts"],
  ["11.10.0", /^Hardened async resource cleanup/, "partial", "tests/unit/runtime-properties.test.ts", "Resource and gesture traces with reentrant counterexamples. Overlay and registration behavior require separate tests."],
  ["6.12.0", /^Fixed parent `disabled` handling/, "property-tested", "tests/figui/regression-properties.spec.ts#parent-disabled"],
  ["6.12.0", /^Fixed `fig-input-color` hex text display/, "property-tested", "tests/figui/regression-properties.spec.ts#every-hex-alpha-byte"],
  ["6.9.6", /^Fixed `fig-media` generated controls/, "example-tested", "tests/figui/component-contracts.spec.ts"],
];

for (const candidate of candidates) {
  const evidence = changeLogEvidence.find(([release, pattern]) =>
    release === candidate.release && pattern.test(candidate.text)
  );
  candidate.status = evidence?.[2] ?? "unmapped";
  if (evidence) {
    candidate.test = evidence[3];
    if (evidence[4]) candidate.details = evidence[4];
  }
}

const commitEvidence = new Map([
  ["51c5f73", ["partial", "tests/figui/regression-properties.spec.ts#palette-add"]],
  ["2e96d3e", ["property-tested", "tests/figui/regression-properties.spec.ts#toolbelt"]],
  ["0e97aa6", ["partial", "tests/figui/regression-properties.spec.ts#chip-size"]],
  ["96c4775", ["property-tested", "tests/figui/regression-properties.spec.ts#native-double-click"]],
  ["05e2bec", ["property-tested", "tests/figui/regression-properties.spec.ts#binding-transitions"]],
  ["d08359f", ["partial", "tests/figui/regression-properties.spec.ts#every-hex-alpha-byte"]],
  ["fb30346", ["partial", "tests/unit/runtime-properties.test.ts"]],
  ["2c629cb", ["partial", "tests/figui/shared-lifecycle-contracts.spec.ts"]],
]);

function git(...args) {
  return execFileSync("git", args, { cwd: root, encoding: "utf8", maxBuffer: 16 * 1024 * 1024 });
}

const commits = new Map();
let commit = null;
for (const line of git("log", "--format=%H%x09%s", "--name-only").split("\n")) {
  const header = line.match(/^([\da-f]{40,64})\t(.*)$/);
  if (header) {
    const [, hash, subject] = header;
    commit = { hash, subject, testsChanged: [] };
    commits.set(hash, commit);
  } else if (commit && /^tests\/.+\.(?:spec|test)\.[cm]?[jt]sx?$/.test(line)) {
    commit.testsChanged.push(line);
  }
}

const candidatesByLine = new Map(candidates.map((candidate) => [candidate.line, candidate]));
const blame = git("blame", "--incremental", "--", "CHANGELOG.md");
for (const [, hash, start, length] of blame.matchAll(/^([\da-f]{40,64}) \d+ (\d+) (\d+)$/gm)) {
  const commit = commits.get(hash);
  if (!commit) continue;
  for (let line = Number(start); line < Number(start) + Number(length); line++) {
    const entry = candidatesByLine.get(line);
    if (!entry) continue;
    entry.changelogCommit = hash;
    if (commit.testsChanged.length) entry.testsChangedInSameCommit = commit.testsChanged;
  }
}

const fixWords = /\b(?:fix(?:es|ed)?|bug(?:s|fix(?:es)?)?|regressions?)\b/i;
const matchingCommits = [...commits.values()].flatMap(({ hash, subject, testsChanged }) => {
  const evidence = commitEvidence.get(hash.slice(0, 7));
  if (!evidence && !fixWords.test(subject)) return [];
  return [{
    id: `commit:${hash}`,
    subject,
    status: evidence?.[0] ?? "unmapped",
    ...(evidence ? { test: evidence[1] } : {}),
    ...(testsChanged.length ? { testsChangedInSameCommit: testsChanged } : {}),
  }];
});
const inventory = [...candidates, ...matchingCommits];
for (const entry of inventory) {
  if (entry.testsChangedInSameCommit) {
    entry.existingTestLeads = entry.testsChangedInSameCommit.filter((path) =>
      existsSync(new URL(path, root))
    );
  }
}
const byStatus = {};
for (const entry of inventory) byStatus[entry.status] = (byStatus[entry.status] ?? 0) + 1;
const summary = {
  commitsScanned: commits.size,
  changelogCandidates: candidates.length,
  commitCandidates: matchingCommits.length,
  candidatesWithExistingTestLeads: inventory.filter((entry) => entry.existingTestLeads?.length).length,
  byStatus,
};

if (process.argv.includes("--summary")) {
  console.log(JSON.stringify(summary, null, 2));
} else {
  const entries = process.argv.includes("--unmapped")
    ? inventory.filter((entry) => entry.status === "unmapped")
    : inventory;
  console.log(JSON.stringify({ summary, entries }, null, 2));
}
