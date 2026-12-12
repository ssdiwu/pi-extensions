#!/usr/bin/env node
/**
 * Cross-repo documentation consistency gate.
 *
 * Catches the failure mode found by the 2026-12-04 reframe pass: user-facing
 * docs drift from code, and nothing notices until a reader hits the gap.
 *
 * Scope is deliberately narrow — only checks that a released package can be
 * described consistently with what it contains:
 *
 *   1. version    — hardcoded BUILD/VERSION constants must equal package.json
 *   2. links      — live docs must not point at files that do not exist
 *   3. changelog  — the published version must appear in both changelogs
 *
 * Historical material (doc/references/, doc/决策档案/, PROGRESS.md) is excluded:
 * it records what was true then, so a stale path there is not a defect.
 *
 * Usage:
 *   node scripts/check-docs-consistency.mjs            # all repos
 *   node scripts/check-docs-consistency.mjs pi-daily   # one repo
 *   node scripts/check-docs-consistency.mjs --json
 */

import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/** Docs a user or contributor reads as current truth. */
const LIVE_DOCS = [
  "README.md",
  "README-zh.md",
  "README-ja.md",
  "README-ko.md",
  "AGENTS.md",
  "doc/README.md",
  "skills/pdf-watermark/SKILL.md",
  "skills/tinyfish/SKILL.md",
];

const args = process.argv.slice(2);
const asJson = args.includes("--json");
const only = args.filter((a) => !a.startsWith("--"));

function listRepos() {
  return readdirSync(root)
    .filter((name) => name.startsWith("pi-") && statSync(join(root, name)).isDirectory())
    .filter((name) => existsSync(join(root, name, "package.json")) && existsSync(join(root, name, ".git")))
    .filter((name) => only.length === 0 || only.includes(name))
    .sort();
}

/** Markdown inline links and reference definitions, skipping external targets. */
function extractLinks(markdown) {
  const links = [];
  const inline = /\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
  let m;
  while ((m = inline.exec(markdown)) !== null) {
    const target = m[1];
    if (/^(https?:|mailto:|#|\/\/|www\.)/.test(target)) continue;
    if (!target.includes("/") && !target.includes(".")) continue;
    links.push({ target: target.split("#")[0], raw: m[1] });
  }
  // Reference-style definitions: [id]: path/to/file.md
  const ref = /^\s*\[[^\]]+\]:\s*(\S+)\s*$/gm;
  while ((m = ref.exec(markdown)) !== null) {
    const target = m[1];
    if (/^(https?:|mailto:|#|\/\/|www\.)/.test(target)) continue;
    if (!target.includes("/") && !target.includes(".")) continue;
    links.push({ target: target.split("#")[0], raw: m[1] });
  }
  return links;
}

function checkLinks(repoDir, relPath) {
  const abs = join(repoDir, relPath);
  if (!existsSync(abs)) return [];
  const text = readFileSync(abs, "utf8");
  const problems = [];
  for (const { target, raw } of extractLinks(text)) {
    if (!target) continue;
    let decoded = target;
    try { decoded = decodeURIComponent(target); } catch { /* keep raw on malformed escapes */ }
    const resolved = resolve(dirname(abs), decoded);
    if (!existsSync(resolved)) {
      problems.push({ check: "link", file: relPath, detail: `-> ${raw}`, target });
    }
  }
  return problems;
}

function checkVersion(repoDir, pkg) {
  const problems = [];
  const expected = pkg.version;
  const candidates = ["index.ts", "src/index.ts", "extensions/index.ts"];
  for (const file of candidates) {
    const abs = join(repoDir, file);
    if (!existsSync(abs)) continue;
    const text = readFileSync(abs, "utf8");
    const re = /\b(?:PI_[A-Z0-9_]*)?(?:BUILD|VERSION)\s*[:=]\s*["'](\d+\.\d+\.\d+)["']/g;
    let m;
    while ((m = re.exec(text)) !== null) {
      if (m[1] !== expected) {
        problems.push({ check: "version", file, detail: `constant ${m[1]} != package.json ${expected}`, target: m[1] });
      }
    }
  }
  return problems;
}

function releasedTags(repoDir) {
  try {
    return execFileSync("git", ["-C", repoDir, "tag", "--list"], { encoding: "utf8" })
      .split("\n")
      .map((t) => t.trim())
      .filter(Boolean);
  } catch {
    return [];
  }
}

function checkChangelogs(repoDir, pkg) {
  const problems = [];
  const version = pkg.version;
  const tags = releasedTags(repoDir);
  // A version is published once its tag exists; until then Unreleased carries it.
  const published = tags.includes(version) || tags.includes(`v${version}`);
  for (const file of ["CHANGELOG.md", "CHANGELOG-zh.md"]) {
    const abs = join(repoDir, file);
    if (!existsSync(abs)) {
      problems.push({ check: "changelog", file, detail: "missing", target: file });
      continue;
    }
    const text = readFileSync(abs, "utf8");
    const unreleased = text.split(/^## \[Unreleased\]/m)[1]?.split(/^## \[/m)[0] ?? "";
    const hasSection = text.includes(`## [${version}]`);
    // Either the version has its own section, or Unreleased carries the work in
    // progress. Neither means this file was not updated for the current version.
    // A tag is extra evidence: once tagged, the section must exist.
    if (published && !hasSection) {
      problems.push({ check: "changelog", file, detail: `${version} is tagged but has no section`, target: version });
    } else if (!hasSection && unreleased.trim().length === 0) {
      problems.push({ check: "changelog", file, detail: `no section for ${version} and Unreleased is empty`, target: version });
    }
  }
  return problems;
}

const repos = listRepos();
if (repos.length === 0) {
  console.error(only.length > 0 ? `no repository matched: ${only.join(", ")}` : "no repositories found");
  process.exit(2);
}
const results = [];

for (const repo of repos) {
  const repoDir = join(root, repo);
  let pkg;
  try {
    pkg = JSON.parse(readFileSync(join(repoDir, "package.json"), "utf8"));
  } catch (error) {
    results.push({ repo, problems: [{ check: "package.json", file: "package.json", detail: String(error) }] });
    continue;
  }
  const problems = [
    ...checkVersion(repoDir, pkg),
    ...LIVE_DOCS.flatMap((doc) => checkLinks(repoDir, doc)),
    ...checkChangelogs(repoDir, pkg),
  ];
  results.push({ repo, version: pkg.version, problems });
}

if (asJson) {
  const total = results.reduce((n, r) => n + r.problems.length, 0);
  console.log(JSON.stringify({ repos: results.length, problems: total, results }, null, 2));
  if (total > 0) process.exitCode = 1;
} else {
  let total = 0;
  for (const { repo, version, problems } of results) {
    if (problems.length === 0) {
      console.log(`ok    ${repo} @ ${version}`);
      continue;
    }
    total += problems.length;
    console.log(`FAIL  ${repo} @ ${version}`);
    for (const p of problems) {
      console.log(`        [${p.check}] ${p.file}: ${p.detail}`);
    }
  }
  console.log(`\n${results.length} repos, ${total} problem(s)`);
  if (total > 0) process.exitCode = 1;
}

