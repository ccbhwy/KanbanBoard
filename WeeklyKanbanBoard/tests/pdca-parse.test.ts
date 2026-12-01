import assert from "node:assert/strict";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { createJiti } from "jiti";
import { draftGaps, parsePdcaText } from "../src/lib/pdca-parse.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const jiti = createJiti(import.meta.url, {
  alias: { "@": path.join(root, "src") },
});
const { applyDrafts, baselineSnapshots, clearUserSnapshots, draftToRecord } =
  (await jiti.import(
    "../src/data/pdca-store.ts",
  )) as typeof import("../src/data/pdca-store.ts");

const USER_REGRESSION_TEXT = `报告日期：2026-11/30
Server GUI 运行case 280 , 通过:264,faill:16, 通过率 94.3%
Web GUI 运行case 161 , 通过:136,faill:25, 通过率 84.5%
报告日期：2026-12/1
Server GUI 运行case 280 , 通过:264,faill:16, 通过率 94.3%
Web GUI 运行case 161 , 通过:154,faill:7, 通过率 95.6%`;

test("parses the supplied daily Server/Web regression text", () => {
  const parsed = parsePdcaText(USER_REGRESSION_TEXT, "用户回归文本");

  assert.deepEqual(parsed.warnings, []);
  assert.deepEqual(parsed.drafts, [
    {
      end: "2026-11-30",
      server: 94.3,
      web: 84.5,
      serverCases: 280,
      webCases: 161,
    },
    {
      end: "2026-12-01",
      server: 94.3,
      web: 95.6,
      serverCases: 280,
      webCases: 161,
    },
  ]);
  assert.deepEqual(parsed.drafts.map(draftGaps), [[], []]);
});

test("computes pass rates from pass/fail counts and accepts fail/faill/失败", () => {
  const parsed = parsePdcaText(
    `报告日期：2026-12/2
Server GUI 运行case 10，通过:9，faill:1
Web GUI 用例 8，通过 6，失败 2
API 通过率 100%`,
    "通过数计算",
  );

  assert.deepEqual(parsed.warnings, []);
  assert.deepEqual(parsed.drafts, [
    {
      end: "2026-12-02",
      server: 90,
      web: 75,
      api: 100,
      serverCases: 10,
      webCases: 8,
    },
  ]);
  assert.deepEqual(draftGaps(parsed.drafts[0]), []);
});

test("keeps an explicit pass rate and warns when counts clearly disagree", () => {
  const parsed = parsePdcaText(
    `报告日期：2026-12-03
Server GUI 运行case 280，通过:264，faill:16，通过率 95.0%`,
    "通过率核对",
  );

  assert.equal(parsed.drafts[0].server, 95);
  assert.equal(parsed.drafts[0].serverCases, 280);
  assert.ok(parsed.warnings.some((warning) => warning.includes("不一致")));
});

test("still parses the existing cumulative and direct-percentage format", () => {
  const parsed = parsePdcaText(
    `报告期：2026-11-12
累计完成 266/266，完成率 100.0%
Server GUI 98.2%，Web GUI 91.0%，API 100%`,
    "旧格式",
  );

  assert.deepEqual(parsed.drafts, [
    {
      end: "2026-11-12",
      completed: 266,
      total: 266,
      completionPercent: 100,
      server: 98.2,
      web: 91,
      api: 100,
    },
  ]);
  assert.deepEqual(draftGaps(parsed.drafts[0]), []);
});

test("quality-only updates inherit the current task without resetting progress", () => {
  const previous = baselineSnapshots.find((snapshot) => snapshot.id === "2026-11-19");
  assert.ok(previous);

  const firstDraft = parsePdcaText(USER_REGRESSION_TEXT, "当前任务回归").drafts[0];
  const first = draftToRecord(firstDraft, previous, previous);
  assert.ok(first);
  assert.equal(first.track, "wave1");
  assert.equal(first.completed, 266);
  assert.equal(first.total, 266);
  assert.equal(first.wave1Completed, 9);
  assert.equal(first.wave1Total, 17);
  assert.equal(first.screenCompleted, 506);
  assert.equal(first.screenTotal, 1989);
  assert.equal(first.serverCases, 280);
  assert.equal(first.webCases, 161);
  assert.equal(first.serverDelta, -2.6);

  const secondDraft = parsePdcaText(USER_REGRESSION_TEXT, "当前任务回归").drafts[1];
  const second = draftToRecord(secondDraft, first, first);
  assert.ok(second);
  assert.equal(second.start, "2026-12-01");
  assert.equal(second.serverDelta, 0);
  assert.equal(second.wave1Completed, 9);
  assert.equal(second.screenCompleted, 506);
});

test("applies both daily quality periods to the current task end to end", () => {
  clearUserSnapshots();
  try {
    const parsed = parsePdcaText(USER_REGRESSION_TEXT, "当前任务回归");
    const { records, replacedIds } = applyDrafts(parsed.drafts);

    assert.deepEqual(replacedIds, []);
    assert.deepEqual(
      records.map((record) => ({
        id: record.id,
        track: record.track,
        server: record.server,
        web: record.web,
        serverCases: record.serverCases,
        webCases: record.webCases,
        serverDelta: record.serverDelta,
        wave1Completed: record.wave1Completed,
        screenCompleted: record.screenCompleted,
      })),
      [
        {
          id: "2026-11-30",
          track: "wave1",
          server: 94.3,
          web: 84.5,
          serverCases: 280,
          webCases: 161,
          serverDelta: -2.6,
          wave1Completed: 9,
          screenCompleted: 506,
        },
        {
          id: "2026-12-01",
          track: "wave1",
          server: 94.3,
          web: 95.6,
          serverCases: 280,
          webCases: 161,
          serverDelta: 0,
          wave1Completed: 9,
          screenCompleted: 506,
        },
      ],
    );
  } finally {
    clearUserSnapshots();
  }
});

test("quality-only updates before the task boundary stay on the migration track", () => {
  const previous = baselineSnapshots.find((snapshot) => snapshot.id === "2026-09-03");
  assert.ok(previous);

  const record = draftToRecord(
    { end: "2026-09-10", server: 98 },
    previous,
    previous,
  );

  assert.ok(record);
  assert.equal(record.track, "migration");
  assert.equal(record.completed, 211);
  assert.equal(record.total, 266);
});

test("a case count without any pass rate is not a usable quality update", () => {
  assert.deepEqual(draftGaps({ end: "2026-12-04", serverCases: 280 }), [
    "累计完成",
    "总量",
  ]);
});
