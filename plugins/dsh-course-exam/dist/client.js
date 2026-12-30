window.__ModuleLoader__.load({id:"@wtt/dsh-course-exam",factory:(require)=>{const module={exports:{}};const exports=module.exports;
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name2 in all)
    __defProp(target, name2, { get: all[name2], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/client.jsx
var client_exports = {};
__export(client_exports, {
  apply: () => apply,
  inject: () => inject,
  name: () => name
});
module.exports = __toCommonJS(client_exports);
var import_react8 = __toESM(require("react"), 1);

// src/controls.jsx
var import_dsh_client_ui_primitives = require("@deepseek-ai/dsh-client-ui-primitives");
var import_jsx_runtime = require("react/jsx-runtime");
var Btn = ({ children, primary = false, ...props }) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
  import_dsh_client_ui_primitives.Button,
  {
    type: "button",
    variant: primary ? "primary" : "outline",
    size: "sm",
    ...props,
    children
  }
);

// src/bank-panel.jsx
var import_react3 = require("react");

// src/exam.mjs
var types = {
  single: "\u5355\u9009",
  multi: "\u591A\u9009",
  judge: "\u5224\u65AD",
  essay: "\u8BAE\u8BBA"
};
var RETRY_SIZE = 5;
var RETRY_TITLE = "\u9519\u9898\u5C0F\u7EC3";
var MAX_PAPER_SIZE = 60;
var MODEL_BATCH_SIZE = 16;
function validCounts(counts) {
  if (!counts || typeof counts !== "object" || Object.keys(counts).length !== Object.keys(types).length) return false;
  const values = Object.keys(types).map((key) => counts[key]);
  const total = values.reduce((n, value) => n + value, 0);
  return values.every((n) => Number.isInteger(n) && n >= 0) && total >= 1 && total <= MAX_PAPER_SIZE;
}
var labels = {
  single: "\u5355\u9879\u9009\u62E9|\u5355\u9009",
  multi: "\u591A\u9879\u9009\u62E9|\u591A\u9009",
  judge: "\u5224\u65AD|\u662F\u975E",
  essay: "\u8BAE\u8BBA|\u8BBA\u8FF0|\u7B80\u7B54"
};
var isImageName = (name2) => /\.(?:png|jpe?g|webp|tiff?|bmp)$/i.test(name2);
var questionNumber = /^(?:第\s*\d+\s*题|\d+\s*[.、)])\s*/;
var answerLabel = /(?:【(?:参考答案|正确答案|答案)】\s*:?|(?:参考答案|正确答案|答案)\s*[:：])\s*/;
function unlabelledType(text) {
  const [stem, answer = ""] = text.split(answerLabel);
  if (/^(?:正确|错误|对|错|[√×✓✗])(?:[\s。.,，]|$)/.test(answer.trim())) return "judge";
  if (/(?:^|\s)A[.、):\s]+(?:正确|对)\s+(?:B[.、):\s]+)(?:错误|错)(?:\s|$)/i.test(stem)) return "judge";
  const letters3 = answer.trim().match(/^([A-J](?:[\s、,，和及]*[A-J])*)(?=[\s。.;；(（]|$)/i);
  if (letters3) return new Set(letters3[1].toUpperCase().match(/[A-J]/g)).size > 1 ? "multi" : "single";
  const options = [...stem.matchAll(/(?:^|\s)([A-J])(?:[.、):]\s*|\s+)/gim)];
  if (new Set(options.map((m) => m[1].toUpperCase())).size >= 2) {
    return /多选|哪些|哪几|选出所有/.test(stem.split(/(?:^|\s)A[.、):\s]/i)[0]) ? "multi" : "single";
  }
  if (/简述|论述|请说明|请解释|说明理由/.test(stem)) return "essay";
  return null;
}
function inferCounts(sample = "") {
  const defaults = { single: 3, multi: 2, judge: 0, essay: 0 };
  const counts = { single: 0, multi: 0, judge: 0, essay: 0 };
  const typeName = "(\u5355\u9879\u9009\u62E9|\u591A\u9879\u9009\u62E9|\u5355\u9009|\u591A\u9009|\u5224\u65AD|\u662F\u975E|\u8BAE\u8BBA|\u8BBA\u8FF0|\u7B80\u7B54)";
  const badge = new RegExp("^(?:\u7B2C\\s*)?\\d+[\\s\\p{P}]*?" + typeName + "\u9898?\\s*(?:\\d+\\s*/\\s*\\d+)?\\s*$", "u");
  const heading = new RegExp("^(?:[\u4E00\u4E8C\u4E09\u56DB\u4E94\u516D\u4E03\u516B\u4E5D\u53410-9]+[\u3001.\uFF09)]\\s*)?(?:\u3010|\\[)?" + typeName + "\u9898?(?=$|[\\s(\u3010:\uFF0C,\\]\u3011])");
  let section = null, declared = 0, seen = 0, lines = [];
  let badgeItem = false, answerOnNextLine = false;
  function finishQuestion() {
    if (!lines.length) return;
    if (section) seen++;
    else {
      const type = unlabelledType(lines.join("\n"));
      if (type) counts[type]++;
    }
    lines = [];
  }
  function finishSection() {
    finishQuestion();
    if (section) counts[section] += Math.max(declared, seen, 1);
    seen = declared = 0;
    section = null;
  }
  for (const raw of sample.normalize("NFKC").split(/\r?\n/)) {
    const line = raw.trim().replace(/^#+\s*|\*\*/g, "");
    if (!line) continue;
    const item = line.match(badge);
    if (item) {
      const type = Object.keys(labels).find((key) => new RegExp(labels[key]).test(item[1]));
      if (section !== type) finishSection();
      section = type;
      seen++;
      badgeItem = true;
      continue;
    }
    const match = line.match(heading);
    if (match) {
      answerOnNextLine = false;
      finishSection();
      badgeItem = false;
      section = Object.keys(labels).find((k) => new RegExp(labels[k]).test(match[1]));
      declared = Number(line.match(/(\d+)\s*(?:道|题)(?![号目])/)?.[1] ?? 0);
    } else if (!badgeItem) {
      if (questionNumber.test(line)) {
        finishQuestion();
        answerOnNextLine = false;
      }
      lines.push(line);
      if (!section && (answerOnNextLine || answerLabel.test(line))) {
        answerOnNextLine = !answerOnNextLine && !line.split(answerLabel)[1]?.trim();
        if (!answerOnNextLine) finishQuestion();
      }
    }
  }
  finishSection();
  return Object.values(counts).some(Boolean) ? counts : defaults;
}
function sections(markdown) {
  const out = [];
  let title = "\u6B63\u6587", lines = [];
  function flush() {
    const text = lines.join("\n").trim();
    if (text) out.push({ index: out.length + 1, title, text });
    lines = [];
  }
  for (const line of markdown.split("\n")) {
    if (/^#{1,6}\s+/.test(line)) {
      flush();
      title = line.replace(/^#{1,6}\s+/, "").trim();
    } else if (!line.trim() || lines.join("\n").length > 1200) flush();
    else lines.push(line);
  }
  flush();
  return out;
}
function roundScore(round, questions) {
  let earned = 0;
  let graded = 0;
  for (const id of round.ids) {
    const answer = round.answers[id];
    if (answer?.correct == null) continue;
    graded++;
    const checks = answer.checks;
    if (questions.get(id)?.type === "essay" && checks?.length) {
      earned += checks.filter(Boolean).length / checks.length;
    } else if (answer.correct) {
      earned++;
    }
  }
  const total = round.ids.length;
  return {
    points: total ? Math.round(1e3 * earned / total) / 10 : 0,
    graded,
    complete: total > 0 && graded === total
  };
}
function progress(questions, rounds) {
  const byId = new Map(questions.map((q) => [q.id, q]));
  const topics = /* @__PURE__ */ new Map(), mistakes = /* @__PURE__ */ new Map(), seen = /* @__PURE__ */ new Set();
  const responses = rounds.flatMap(
    (r) => Object.entries(r.answers).map(([id, a]) => ({ id, mode: r.mode, ...a }))
  ).sort((a, b) => a.seq - b.seq);
  for (const q of questions)
    if (!topics.has(q.topic))
      topics.set(q.topic, {
        topic: q.topic,
        first: 0,
        right: 0,
        retry: 0,
        corrected: 0
      });
  for (const { id, correct, mode, seq, hints } of responses) {
    const q = byId.get(id);
    if (!q || correct === null) continue;
    const t = topics.get(q.topic);
    if (q.type !== "essay") {
      if (!seen.has(id)) {
        t.first++;
        if (correct) t.right++;
      } else if (mode === "retry") {
        t.retry++;
        if (correct) t.corrected++;
      }
      seen.add(id);
    }
    if (!correct || mistakes.has(id)) {
      const prev = mistakes.get(id);
      mistakes.set(id, {
        id,
        topic: q.topic,
        errors: (prev?.errors || 0) + Number(!correct),
        pending: !correct || !!hints && !!prev?.pending,
        seq
      });
    }
  }
  return {
    topics: [...topics.values()].sort(
      (a, b) => (a.first ? a.right / a.first : 2) - (b.first ? b.right / b.first : 2)
    ),
    mistakes: [...mistakes.values()].sort(
      (a, b) => Number(b.pending) - Number(a.pending) || b.errors - a.errors || b.seq - a.seq
    )
  };
}

// src/bank.mjs
var defaultDraw = { single: 10, multi: 5, judge: 0, essay: 0 };
function inventory(questions) {
  const counts = { single: 0, multi: 0, judge: 0, essay: 0 };
  for (const q of questions) counts[q.type]++;
  return counts;
}
function validPattern(pattern2) {
  if (!pattern2 || Object.keys(pattern2).length !== Object.keys(types).length) return false;
  const weights = Object.keys(types).map((type) => pattern2[type]);
  return weights.every((n) => Number.isSafeInteger(n) && n >= 0) && Number.isSafeInteger(weights.reduce((a, b) => a + b, 0)) && weights.some((n) => n > 0);
}
function expansionPlan(questions, pattern2, amount) {
  const stock = inventory(questions);
  const added = inventory([]);
  if (!Number.isSafeInteger(amount) || amount <= 0 || !validPattern(pattern2)) return added;
  let eligible = Object.keys(types).filter((t) => pattern2[t] > 0);
  let places = amount + eligible.reduce((n, t) => n + stock[t], 0);
  while (eligible.length) {
    const weight = eligible.reduce((n, t) => n + pattern2[t], 0);
    const divisor = BigInt(weight);
    const shares = Object.fromEntries(eligible.map((t) => [t, BigInt(places) * BigInt(pattern2[t])]));
    const fixed = eligible.filter((t) => BigInt(stock[t]) * divisor > shares[t]);
    if (fixed.length) {
      places -= fixed.reduce((n, t) => n + stock[t], 0);
      eligible = eligible.filter((t) => !fixed.includes(t));
      continue;
    }
    for (const t of eligible) added[t] = Number(shares[t] / divisor) - stock[t];
    const extra = amount - Object.values(added).reduce((a, b) => a + b, 0);
    eligible.sort((a, b) => Number(shares[b] % divisor - shares[a] % divisor));
    for (const t of eligible.slice(0, extra)) added[t]++;
    break;
  }
  return added;
}
function expansionCounts(questions, pattern2, amount) {
  const current = inventory(questions);
  const added = inventory([]);
  const eligible = Object.keys(types).filter((k) => pattern2[k] > 0);
  const total = eligible.reduce((sum, k) => sum + pattern2[k], 0);
  for (let i = 1; i <= amount; i++) {
    const deficit = (k) => (questions.length + i) * pattern2[k] / total - current[k] - added[k];
    const type = eligible.reduce((best, k) => deficit(k) > deficit(best) ? k : best);
    added[type]++;
  }
  return added;
}

// src/study-desk.jsx
var import_jsx_runtime2 = require("react/jsx-runtime");
function Cover({ children, study = false }) {
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ex-cover", children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("svg", { className: "ex-workbook", "aria-hidden": "true", viewBox: "0 0 245 244", fill: "none", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("g", { stroke: "#92b8ff", opacity: ".38", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("circle", { cx: "140", cy: "130", r: "108", strokeDasharray: "3 6" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("circle", { cx: "140", cy: "130", r: "85" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("path", { d: "M13 153h16m-8-8v16M178 23h12m-6-6v12M199 202h18m-9-9v18", strokeWidth: "2" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("circle", { cx: "39", cy: "72", r: "4", fill: "#68dcdb" }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("path", { fill: "#ffcb72", d: "m60 24 3 9 9 3-9 3-3 9-3-9-9-3 9-3z" }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("g", { transform: "rotate(12 133 125)", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("rect", { x: "74", y: "53", width: "126", height: "161", rx: "11", fill: "#0d224c" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("rect", { x: "68", y: "46", width: "126", height: "161", rx: "10", fill: "#769dff" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("rect", { x: "68", y: "42", width: "122", height: "159", rx: "10", fill: "#c3d7ff" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("rect", { x: "64", y: "37", width: "124", height: "159", rx: "9", fill: "#f9fbff" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("path", { d: "M79 38v157", stroke: "#c4d5f6" }),
        [60, 85, 110, 135, 160, 180].map((y) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("g", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("circle", { cx: "71", cy: y, r: "4", fill: "#6f90ce" }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("path", { d: "M58 " + y + "h13", stroke: "#bcd9ff", strokeWidth: "4", strokeLinecap: "round" })
        ] }, y)),
        study ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("path", { d: "M91 65h53m-53 9h36", stroke: "#254da4", strokeWidth: "5", strokeLinecap: "round" }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("path", { d: "M155 37v33l9-7 9 7V37", fill: "#ffb645" }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("path", { d: "M92 160c-10-30 74-17 74-36 0-21-60 6-60-23", stroke: "#446bc3", strokeWidth: "2.5", strokeDasharray: "4 3" }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("circle", { cx: "92", cy: "160", r: "8", fill: "#43c5ac" }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("circle", { cx: "166", cy: "124", r: "6", fill: "#3866d3" }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("path", { d: "M106 106V83", stroke: "#19407e", strokeWidth: "2.5" }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("path", { d: "M106 83v14l22-8z", fill: "#ef8856" })
        ] }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("path", { d: "M95 59h68m-68 10h38", stroke: "#254da4", strokeWidth: "5", strokeLinecap: "round" }),
          [93, 121, 149].map((y, i) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("g", { transform: "translate(93 " + y + ")", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("rect", { width: "15", height: "15", rx: "4", stroke: "#8ca7d9", strokeWidth: "2" }),
            i < 2 && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("path", { d: "m3 6 5 5L19-3", stroke: "#15937e", strokeWidth: "3.3", strokeLinecap: "round", strokeLinejoin: "round" }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("path", { d: "M25 3h43m-43 9h31", stroke: "#aec5ed", strokeWidth: "4", strokeLinecap: "round" })
          ] }, y))
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("g", { transform: "translate(209 94) rotate(34)", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("rect", { width: "19", height: "103", rx: "5", fill: "#f9b349" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("path", { d: "M4 15v86", stroke: "#ffda82", strokeWidth: "6" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("path", { d: "M16 15v86", stroke: "#dd8029", strokeWidth: "5" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("path", { d: "M0 102h19l-9.5 24z", fill: "#ffe7c1" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("path", { d: "M6 117h7l-3.5 9z", fill: "#192d52" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("rect", { width: "19", height: "14", rx: "5", fill: "#ff937b" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("path", { d: "M0 13h19", stroke: "#f9fbff", strokeWidth: "6" })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "ex-cover-copy", children })
  ] });
}
function ReviewLinks({ state, go, due }) {
  const links = [
    ["\u5230\u671F\u590D\u4E60", state.dueIds.length, state.dueIds.length ? due : () => go("\u9519\u9898\u96C6"), "M12 7v5l3 2M4 5v5h5M4 10a8.5 8.5 0 1 1 1 7"],
    ["\u9519\u9898\u96C6", state.mistakes.filter((m) => m.pending).length, () => go("\u9519\u9898\u96C6"), "M6 3h12v18H6zM10 9l4 5m0-5-4 5"],
    ["\u6536\u85CF\u5939", state.bookmarks.length, () => go("\u6536\u85CF\u5939"), "M6 4h12v17l-6-4-6 4z"]
  ];
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("aside", { className: "ex-rail", children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ex-row", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("strong", { children: "\u590D\u4E60" }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { className: "ex-link", type: "button", onClick: () => go("\u77E5\u8BC6\u70B9\u8868\u73B0"), children: "\u77E5\u8BC6\u70B9\u8868\u73B0" })
    ] }),
    links.map(([name2, count, open, path]) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
      "button",
      {
        type: "button",
        className: "ex-rail-link",
        disabled: name2 === "\u5230\u671F\u590D\u4E60" && !count,
        onClick: open,
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("svg", { "aria-hidden": "true", viewBox: "0 0 24 24", width: "21", height: "21", stroke: "currentColor", strokeWidth: "1.7", strokeLinecap: "round", strokeLinejoin: "round", fill: "none", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("path", { d: path }) }),
          name2,
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { children: [
            count,
            " \u9898"
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("i", { "aria-hidden": "true", children: "\u203A" })
        ]
      },
      name2
    ))
  ] });
}
function Recent({ state, enter, scores, records, start }) {
  const rows = state.rounds.slice(0, 3);
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("section", { className: "ex-recent", children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ex-row", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h2", { children: rows.length ? "\u6700\u8FD1\u7EC3\u4E60" : "\u6211\u7684\u8BD5\u5377" }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", className: "ex-link", onClick: records, children: "\u8BD5\u5377\u4E0E\u8BB0\u5F55" })
    ] }),
    rows.length ? rows.map((r) => {
      const score = scores.get(r.id);
      return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ex-history", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("b", { children: r.title }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("small", { children: score.complete ? r.ids.length + " \u9898" : "\u5DF2\u5B8C\u6210 " + score.graded + " / " + r.ids.length + " \u9898" })
        ] }),
        score.complete && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("strong", { children: [
          score.points,
          " \u5206"
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Btn, { onClick: () => enter(r), children: score.complete ? "\u67E5\u770B\u7ED3\u679C" : "\u7EE7\u7EED\u7EC3\u4E60" })
      ] }, r.id);
    }) : state.papers.slice(0, 3).map((p) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ex-history", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("b", { children: p.title }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("small", { children: [
          p.ids.length,
          " \u9898"
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Btn, { onClick: () => start(p.id), children: "\u5F00\u59CB\u81EA\u6D4B" })
    ] }, p.id)),
    !rows.length && !state.papers.length && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("small", { children: "\u5F00\u8003\u540E\uFF0C\u8BD5\u5377\u4F1A\u81EA\u52A8\u4FDD\u5B58\u5728\u8FD9\u91CC\u3002" })
  ] });
}
function AnswerGrid({ round, qs, current, jump }) {
  const live = current != null;
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "ex-sheet", role: "group", "aria-label": live ? "\u56DE\u770B\u5DF2\u7B54\u9898" : "\u6309\u9898\u53F7\u56DE\u770B\u89E3\u6790", children: round.ids.map((id, i) => {
    const answer = round.answers[id];
    const number = "\u7B2C " + (i + 1) + " \u9898";
    if (i === current || answer?.correct == null) {
      return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
        "span",
        {
          "aria-current": i === current ? "step" : void 0,
          "aria-label": number + (i === current ? "\uFF0C\u5F53\u524D\u9898" : "\uFF0C\u672A\u7B54"),
          children: i + 1
        },
        id
      );
    }
    const [mark, label, icon] = !answer.correct ? ["miss", "\u5F85\u8BA2\u6B63", "\xD7"] : answer.hints ? ["help", "\u7528\u8FC7\u63D0\u793A", "\u63D0\u793A"] : ["right", "\u7B54\u5BF9", "\u2713"];
    return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
      "button",
      {
        type: "button",
        title: qs.get(id).stem,
        "aria-label": number + "\uFF0C" + label + "\uFF0C\u67E5\u770B\u89E3\u6790",
        "data-mark": mark,
        onClick: () => jump(i),
        children: [
          i + 1,
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { "aria-hidden": "true", children: icon })
        ]
      },
      id
    );
  }) });
}
function AnswerSheet({ round, qs, score, jump, children }) {
  const weak = round.ids.filter((id) => !round.answers[id].correct || round.answers[id].hints);
  const objective = round.ids.filter((id) => qs.get(id).type !== "essay");
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ex-result-columns", children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ex-stack", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ex-row", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("small", { children: round.title }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h2", { children: round.mode === "start" ? "\u6574\u5377\u5F97\u5206" : "\u672C\u8F6E\u5F97\u5206" }),
          !round.lesson && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("small", { children: [
            objective.length > 0 && "\u5BA2\u89C2\u9898\u7B54\u5BF9 " + objective.filter((id) => round.answers[id].correct).length + " / " + objective.length,
            objective.length < round.ids.length && "\u3000\u8BAE\u8BBA\u9898 " + (round.ids.length - objective.length) + " \u9053"
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ex-grade", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("b", { children: score.points }),
          " / 100 \u5206"
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ex-row", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("strong", { children: weak.length ? weak.length + " \u9898\u503C\u5F97\u56DE\u770B" : "\u5168\u90E8\u72EC\u7ACB\u7B54\u5BF9" }),
        weak.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Btn, { onClick: () => jump(round.ids.indexOf(weak[0])), children: "\u56DE\u770B\u8584\u5F31\u9898" })
      ] }),
      children
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("section", { className: "ex-card-pane", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h3", { children: "\u7B54\u9898\u5361" }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(AnswerGrid, { round, qs, jump })
    ] })
  ] });
}

// src/practice.jsx
var import_react2 = require("react");

// src/coaching.mjs
var week = 7 * 864e5;
var day = (time) => new Date(time).toDateString();
function outcomes(answers) {
  const totals = { independent: 0, assisted: 0, missed: 0 };
  for (const a of answers) {
    if (a.correct == null) continue;
    totals[!a.correct ? "missed" : a.hints ? "assisted" : "independent"]++;
  }
  return totals;
}
function coaching(state, now = Date.now()) {
  const due = new Set(state.dueIds);
  const byTopic = /* @__PURE__ */ new Map(), latest = /* @__PURE__ */ new Map(), errors = /* @__PURE__ */ new Map();
  const recent = [], examples = /* @__PURE__ */ new Set();
  for (const r of state.rounds) {
    if (r.lesson?.example) examples.add(r.lesson.example);
    for (const [id, a] of Object.entries(r.answers)) {
      if (a.correct == null) continue;
      if (!latest.has(id) || latest.get(id).seq < a.seq) latest.set(id, a);
      if (!a.correct) errors.set(id, (errors.get(id) || 0) + 1);
      if (a.at != null && a.at > now - week && a.at <= now) recent.push({ id, ...a });
    }
  }
  const misses = /* @__PURE__ */ new Map();
  for (const a of recent) if (!a.correct) misses.set(a.id, (misses.get(a.id) || 0) + 1);
  for (const q of state.questions) {
    if (!byTopic.has(q.topic)) byTopic.set(q.topic, {
      topic: q.topic,
      rows: [],
      practiced: 0,
      independent: 0,
      pending: 0,
      assisted: 0,
      missing: 0,
      extra: 0,
      recentErrors: 0,
      due: 0,
      unseen: 0,
      last: 0
    });
    const t = byTopic.get(q.topic);
    t.rows.push(q);
    const a = latest.get(q.id);
    if (!a) t.unseen += Number(!examples.has(q.id));
    else {
      t.last = Math.max(t.last, a.seq);
      if (q.type !== "essay") {
        t.practiced++;
        if (a.correct && !a.hints) t.independent++;
      }
      if (!a.correct) {
        t.pending += errors.get(q.id);
        if (q.type === "multi" && Array.isArray(a.value)) {
          if (q.answer.some((i) => !a.value.includes(i))) t.missing++;
          if (a.value.some((i) => !q.answer.includes(i))) t.extra++;
        }
      } else if (a.hints) t.assisted++;
    }
    t.recentErrors += misses.get(q.id) || 0;
    if (due.has(q.id)) t.due++;
  }
  const priority = (t) => t.pending ? 4 : t.assisted ? 3 : t.due ? 2 : t.unseen ? 1 : 0;
  const topics = [...byTopic.values()].sort((a, b) => priority(b) - priority(a) || b.pending - a.pending || b.assisted - a.assisted || a.last - b.last || b.rows.length - a.rows.length);
  const fresh = (q) => !latest.has(q.id) && !examples.has(q.id);
  function practiceOrder(q) {
    const a = latest.get(q.id);
    return fresh(q) ? 0 : a && !a.correct ? 1 : a?.hints ? 2 : due.has(q.id) ? 3 : 4;
  }
  for (const t of topics) t.rows.sort((a, b) => practiceOrder(a) - practiceOrder(b) || (latest.get(a.id)?.seq ?? 0) - (latest.get(b.id)?.seq ?? 0));
  function previous(mode) {
    const round = state.rounds.find((r) => r.mode === mode && r.lesson);
    if (!round) return;
    const complete = round.ids.every((id) => round.answers[id]?.correct != null);
    const time = Math.max(round.lesson.started, ...Object.values(round.answers).map((a) => a.at || 0));
    if (!complete || (mode === "daily" ? day(now) === day(time) : time > now - week))
      return { ...round.lesson, ids: round.ids, round: round.id, complete };
  }
  function dailyPlan(t) {
    if (!t) return;
    const detail = [t.missing && "\u6F0F\u9009 " + t.missing + " \u9898", t.extra && "\u8BEF\u9009 " + t.extra + " \u9898"].filter(Boolean);
    const reason = t.pending ? ["\u5F85\u5DE9\u56FA\u9898\u76EE\u7D2F\u8BA1\u7B54\u9519 " + t.pending + " \u6B21", ...detail].join(" \xB7 ") : t.assisted ? t.assisted + " \u9053\u9898\u66FE\u9760\u63D0\u793A\u7B54\u5BF9" : t.due ? t.due + " \u9053\u9898\u5230\u671F\u590D\u4E60" : t.unseen ? "\u8FD8\u6709 " + t.unseen + " \u9053\u65B0\u9898" : "\u95F4\u9694\u5DE9\u56FA";
    const problem = (q) => latest.get(q.id)?.correct === false || latest.get(q.id)?.hints;
    const example = t.rows.length >= 3 ? t.rows.find((q) => latest.get(q.id)?.correct === false && !examples.has(q.id)) || t.rows.find((q) => latest.has(q.id) && !problem(q)) || t.rows.find((q) => !problem(q)) || t.rows.at(-1) : null;
    const pool = t.rows.filter((q) => q !== example);
    const check = pool.shift();
    const retry = pool.find(problem);
    const rows = (retry ? [retry, ...pool.filter((q) => q !== retry)] : pool).slice(0, 2);
    rows.push(check);
    return { topic: t.topic, reason, example: example?.id, ids: rows.map((q) => q.id) };
  }
  const repeat = topics.filter((t) => t.recentErrors >= 2).sort((a, b) => b.recentErrors - a.recentErrors).slice(0, 5);
  const weekly = previous("weekly") || (repeat.length ? {
    topic: repeat.map((t) => t.topic).join("\u3001"),
    reason: "\u8FD1 7 \u5929\u540C\u4E00\u8003\u70B9\u7B54\u9519\u81F3\u5C11 2 \u6B21",
    ids: repeat.flatMap((t) => t.rows.slice(0, repeat.length > 2 ? 1 : 2).map((q) => q.id))
  } : null);
  return { daily: previous("daily") || dailyPlan(topics[0]), weekly, byTopic, topics, totals: outcomes(recent) };
}
function prompts(q) {
  const key = q.stem.match(/不属于|不正确|不包括|不符合|除外|首先|第一步|优先|最适合|最可能|至少|至多|只有|必须|无须|一定|哪些|分别|为什么|如何/);
  return [
    key ? "\u9898\u76EE\u91CC\u7684\u300C" + key[0] + "\u300D\u9650\u5B9A\u4E86\u4EC0\u4E48\uFF1F\u6362\u4E2A\u8BF4\u6CD5\u590D\u8FF0\u4E00\u904D\u3002" : "\u5148\u4E0D\u770B\u9009\u9879\u3002\u9898\u76EE\u7ED9\u4E86\u54EA\u4E9B\u6761\u4EF6\uFF0C\u6700\u540E\u8981\u6C42\u4F60\u5224\u65AD\u4EC0\u4E48\uFF1F",
    "\u56DE\u60F3\u300C" + q.topic + "\u300D\u7684\u89C4\u5219\u3002\u9898\u5E72\u4E2D\u7684\u54EA\u4E2A\u6761\u4EF6\u51B3\u5B9A\u4E86\u80FD\u5426\u5E94\u7528\u8FD9\u6761\u89C4\u5219\uFF1F",
    {
      multi: "\u9010\u9879\u72EC\u7ACB\u627E\u4F9D\u636E\u3002\u5269\u4E0B\u7684\u9009\u9879\u91CC\uFF0C\u8FD8\u6709\u54EA\u4E00\u9879\u4E5F\u6EE1\u8DB3\u6761\u4EF6\uFF1F",
      single: "\u6BD4\u8F83\u6700\u96BE\u533A\u5206\u7684\u4E24\u9879\u3002\u54EA\u4E00\u9879\u9700\u8981\u989D\u5916\u5047\u8BBE\u624D\u80FD\u6210\u7ACB\uFF1F",
      judge: "\u80FD\u4E0D\u80FD\u627E\u5230\u4E00\u4E2A\u6EE1\u8DB3\u5DF2\u77E5\u6761\u4EF6\u3001\u5374\u4E0D\u7B26\u5408\u8FD9\u53E5\u8BDD\u7684\u53CD\u4F8B\uFF1F",
      essay: "\u628A\u7ED3\u8BBA\u3001\u7406\u7531\u548C\u9898\u76EE\u4E2D\u7684\u4E8B\u5B9E\u8FDE\u8D77\u6765\u3002\u6BCF\u4E00\u6B65\u90FD\u80FD\u8BF4\u51FA\u4F9D\u636E\u5417\uFF1F"
    }[q.type]
  ];
}

// src/markdown.jsx
var import_dsh_client_ui_primitives2 = require("@deepseek-ai/dsh-client-ui-primitives");
var import_jsx_runtime3 = require("react/jsx-runtime");
var labels2 = {
  code: {
    copyLabel: "\u590D\u5236\u4EE3\u7801",
    copiedLabel: "\u5DF2\u590D\u5236",
    toolbarLabels: { codeLabel: "\u4EE3\u7801", wrapLabel: "\u81EA\u52A8\u6362\u884C", unwrapLabel: "\u53D6\u6D88\u6362\u884C" }
  },
  footnotes: "\u811A\u6CE8"
};
function CourseMarkdown({ text }) {
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "ex-markdown", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives2.MarkdownText, { text, labels: labels2 }) });
}

// src/learning-map.jsx
var import_react = require("react");
var import_jsx_runtime4 = require("react/jsx-runtime");
var TIERS = [
  ["primary", "\u5C0F\u5B66 / \u542F\u8499\uFF08\u6545\u4E8B\u4E0E\u62DF\u4EBA\uFF09"],
  ["secondary", "\u521D\u9AD8\u4E2D / \u5E94\u8BD5\uFF08\u7C7B\u6BD4\u4E0E\u53E3\u8BC0\uFF09"],
  ["adult", "\u5927\u5B66 / \u804C\u573A / \u8003\u8BC1\uFF08\u6848\u4F8B\u4E0E\u539F\u7406\uFF09"]
];
function ProfileBar({ profile, act, refresh }) {
  const [tier, setTier] = (0, import_react.useState)(profile?.tier || "adult");
  const [note, setNote] = (0, import_react.useState)(profile?.note || "");
  const [savedHint, setSavedHint] = (0, import_react.useState)(false);
  const dirty = tier !== (profile?.tier || "adult") || note.trim() !== (profile?.note || "");
  return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "ex-profile-bar", children: [
    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "ex-row", children: [
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("strong", { children: "\u5B66\u5458\u753B\u50CF\u4E0E\u8BB2\u89E3\u98CE\u683C" }),
      savedHint && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("small", { children: "\u5DF2\u4FDD\u5B58" })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "ex-profile-fields", children: [
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
        "select",
        {
          "aria-label": "\u5B66\u5458\u6863\u4F4D",
          value: tier,
          onChange: (e) => {
            setTier(e.target.value);
            setSavedHint(false);
          },
          children: TIERS.map(([key, label]) => /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("option", { value: key, children: label }, key))
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
        "input",
        {
          "aria-label": "\u81EA\u5B9A\u4E49\u9700\u6C42\u8865\u5145",
          placeholder: "\u9009\u586B\uFF1A\u5E74\u7EA7\u3001\u6559\u6750\u7248\u672C\u3001\u5E38\u9519\u70B9\u6216\u5B66\u4E60\u76EE\u6807",
          value: note,
          maxLength: 300,
          onChange: (e) => {
            setNote(e.target.value);
            setSavedHint(false);
          }
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
        Btn,
        {
          primary: dirty,
          disabled: !dirty,
          onClick: () => act.run(async () => {
            await act.call("saveProfile", { tier, note });
            await refresh();
            setSavedHint(true);
          }),
          children: "\u4FDD\u5B58\u753B\u50CF"
        }
      )
    ] })
  ] });
}
var styles = { primary: "\u8BB2\u6545\u4E8B", secondary: "\u6253\u6BD4\u65B9", adult: "\u4E3E\u6848\u4F8B" };
function VersionTools({ result, pending, load, cancel }) {
  const [expanded, show] = (0, import_react.useState)(false);
  const button = (0, import_react.useRef)(null);
  const versions = result?.versions ?? [];
  const current = versions.find((v) => v.id === result?.versionId);
  const generate = (inside) => /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
    "button",
    {
      type: "button",
      className: "ex-link ex-regenerate" + (inside ? " ex-inside" : ""),
      title: "\u4F7F\u7528\u5F53\u524D\u8D44\u6599\u548C\u8BB2\u6CD5\u751F\u6210\u65B0\u7248\uFF0C\u4FDD\u7559\u4E4B\u524D\u7684\u8BB2\u89E3",
      onClick: () => {
        show(false);
        load({ generate: true });
      },
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("svg", { "aria-hidden": "true", viewBox: "0 0 20 20", width: "16", height: "16", fill: "none", stroke: "currentColor", strokeWidth: "1.7", strokeLinecap: "round", strokeLinejoin: "round", children: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("path", { d: "M3 9a7 7 0 1 1 1 5M3 3v6h6" }) }),
        "\u91CD\u65B0\u751F\u6210"
      ]
    }
  );
  if (pending) return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "ex-actions", children: [
    /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { role: "status", children: pending.generate ? "AI \u751F\u6210\u4E2D\u2026" : "\u8BFB\u53D6\u4E2D\u2026" }),
    /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("button", { type: "button", className: "ex-link", onClick: cancel, children: "\u53D6\u6D88" })
  ] });
  if (!current) return null;
  return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "ex-version-tools", onBlur: (e) => {
    if (!e.currentTarget.contains(e.relatedTarget)) show(false);
  }, onKeyDown: (e) => {
    if (e.key === "Escape") {
      show(false);
      button.current?.focus();
    }
  }, children: [
    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
      "button",
      {
        ref: button,
        type: "button",
        onPointerDown: (e) => e.currentTarget.focus(),
        className: "ex-link ex-versions",
        "data-single": versions.length === 1,
        "aria-expanded": expanded,
        onClick: () => show(!expanded),
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("span", { children: [
            "\u7B2C ",
            current.number,
            " \u7248"
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { children: "\u66F4\u591A" }),
          " ",
          expanded ? "\u25B4" : "\u25BE"
        ]
      }
    ),
    generate(false),
    expanded && /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "ex-version-list", role: "group", "aria-label": "\u8BB2\u89E3\u5386\u53F2", children: [
      generate(true),
      versions.length > 1 && versions.map((v) => /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
        "button",
        {
          type: "button",
          className: "ex-link",
          "aria-current": v.id === current.id || void 0,
          onClick: () => {
            show(false);
            button.current?.focus();
            if (v.id !== current.id) load({ versionId: v.id });
          },
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("span", { children: [
              "\u7B2C ",
              v.number,
              " \u7248",
              v.id === current.id && " \u2713"
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("small", { children: v.createdAt ? new Date(v.createdAt).toLocaleString("zh-CN", { hour12: false }) : "\u5347\u7EA7\u524D\u4FDD\u5B58" }),
            /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("small", { children: v.summary })
          ]
        },
        v.id
      ))
    ] })
  ] });
}
function TopicExplainer({ topic, questionId, sourceKeys, profile, act, compact = false, practice, heading, children, canExplain = true, positionKey }) {
  const [open, setOpen] = (0, import_react.useState)(false);
  const [result, setResult] = (0, import_react.useState)(null);
  const [pending, setPending] = (0, import_react.useState)(null);
  const [failure, setFailure] = (0, import_react.useState)(null);
  const request = (0, import_react.useRef)(null);
  const lessonPanel = (0, import_react.useRef)(null);
  const original = (0, import_react.useRef)(null);
  const explanation = (0, import_react.useRef)(null);
  const tier = result?.tier ?? profile?.tier ?? "adult";
  const current = result?.versions.find((v) => v.id === result.versionId);
  (0, import_react.useEffect)(() => () => request.current?.abort(), []);
  (0, import_react.useLayoutEffect)(() => {
    if (positionKey && original.current)
      original.current.scrollTop = Number(sessionStorage.getItem(positionKey)) || 0;
  }, [positionKey]);
  (0, import_react.useLayoutEffect)(() => {
    if (explanation.current) explanation.current.scrollTop = 0;
  }, [result?.versionId]);
  (0, import_react.useLayoutEffect)(() => {
    if (compact && open) lessonPanel.current?.scrollIntoView({ block: "start" });
  }, [compact, open, result?.versionId]);
  async function load({ target = tier, generate = false, versionId } = {}) {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setPending({ generate });
    setFailure(null);
    const args = { topic, questionId, sourceKeys, tier: target };
    try {
      let data;
      if (!generate) {
        data = await act.call("explanationHistory", { ...args, versionId }, controller.signal);
        controller.signal.throwIfAborted();
      }
      if (!data?.content) {
        setPending({ generate: true });
        data = await act.call("explainTopic", { ...args, force: generate, includeHistory: true }, controller.signal);
      }
      if (!controller.signal.aborted) setResult(data);
    } catch (e) {
      if (!controller.signal.aborted)
        setFailure({ message: e.message, retry: { target, generate, versionId } });
    } finally {
      if (request.current === controller) {
        request.current = null;
        setPending(null);
      }
    }
  }
  function cancel() {
    request.current?.abort();
    request.current = null;
    setPending(null);
    if (!result) setOpen(false);
  }
  const toggle = canExplain && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Btn, { "aria-expanded": open, onClick: () => {
    if (open) cancel();
    else if (!result) load();
    setOpen(!open);
  }, children: compact ? open ? "\u6536\u8D77\u8BB2\u89E3" : "\u6362\u4E2A\u65B9\u5F0F\u8BB2" : open ? /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(import_jsx_runtime4.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: "ex-side-close", children: "\u6536\u8D77\u8BB2\u89E3" }),
    /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: "ex-show-source", children: "\u770B\u8BFE\u7A0B\u539F\u6587" })
  ] }) : "AI \u901A\u4FD7\u8BB2\u89E3" });
  const lesson = /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("section", { ref: lessonPanel, className: "ex-explainer-body", "aria-label": "AI \u8BB2\u89E3", hidden: !open, children: [
    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "ex-lesson-tools", children: [
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("strong", { children: "AI \u8BB2\u89E3" }),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(VersionTools, { result, pending, load, cancel }),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "ex-switch", role: "group", "aria-label": "\u672C\u6B21\u8BB2\u89E3\u98CE\u683C", children: TIERS.map(([key, label]) => /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
        "button",
        {
          type: "button",
          "aria-pressed": tier === key,
          disabled: !!pending,
          title: label,
          onClick: () => {
            if (tier !== key) load({ target: key });
          },
          children: styles[key]
        },
        key
      )) }),
      failure && /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "ex-explain-error", role: "alert", children: [
        /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("span", { children: [
          failure.message,
          result && " \xB7 \u5DF2\u4FDD\u7559\u539F\u8BB2\u89E3"
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("button", { type: "button", className: "ex-link", onClick: () => load(failure.retry), children: "\u91CD\u8BD5" })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "ex-lesson-text", ref: explanation, children: [
      (current?.sourceChanged || current?.noteChanged) && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("small", { className: "ex-old-version", children: [current.sourceChanged && "\u57FA\u4E8E\u65E7\u8D44\u6599", current.noteChanged && "\u8BB2\u89E3\u8981\u6C42\u5DF2\u53D8\u66F4"].filter(Boolean).join(" \xB7 ") }),
      result && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(CourseMarkdown, { text: result.content })
    ] })
  ] });
  if (compact) return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "ex-explainer", children: [
    toggle,
    open && lesson
  ] });
  return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(import_jsx_runtime4.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "ex-reading-head", children: [
      heading,
      /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "ex-actions", children: [
        toggle,
        practice
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "ex-panes", "data-compare": open, children: [
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
        "section",
        {
          className: "ex-original",
          "aria-label": "\u77E5\u8BC6\u70B9\u539F\u6587",
          ref: original,
          onScroll: (e) => sessionStorage.setItem(positionKey, String(e.currentTarget.scrollTop)),
          children
        }
      ),
      (open || result) && lesson
    ] })
  ] });
}
function mastery(stat) {
  if (!stat?.practiced) return { state: "idle", icon: "\u25CB", label: "\u672A\u7EC3\u5BA2\u89C2\u9898" };
  return stat.independent / stat.practiced >= 0.8 ? { state: "good", icon: "\u2713", label: "\u5DF2\u638C\u63E1" } : { state: "warn", icon: "\u25D0", label: "\u5F85\u5DE9\u56FA" };
}
function Reading({ docs, keys, quote }) {
  const sources = (0, import_react.useMemo)(() => {
    const pages = /* @__PURE__ */ new Map();
    return keys.flatMap((key) => {
      const [version, index] = key.split("#").map(Number);
      const doc = docs.find((d) => d.version === version && d.role === "course");
      if (!doc) return [];
      if (!pages.has(version)) pages.set(version, sections(doc.markdown));
      const section = pages.get(version)[index - 1];
      return section ? [{ ...section, name: doc.name, key }] : [];
    });
  }, [docs, keys]);
  if (!sources.length) return /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "ex-reading", children: quote ? /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(import_jsx_runtime4.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("h3", { children: "\u51FA\u9898\u4F9D\u636E" }),
    /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(CourseMarkdown, { text: quote })
  ] }) : /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("small", { children: "\u6CA1\u6709\u627E\u5230\u8FD9\u4E2A\u77E5\u8BC6\u70B9\u5BF9\u5E94\u7684\u539F\u6587\u6BB5\u843D\u3002" }) });
  return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "ex-reading", children: [
    /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("h3", { children: "\u8BFE\u7A0B\u539F\u6587" }),
    sources.map((s) => /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { children: [
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(CourseMarkdown, { text: s.text }),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("small", { children: [
        s.name,
        "\u3000\xA7",
        s.index,
        " ",
        s.title
      ] })
    ] }, s.key))
  ] });
}
function StudyBook({ units, state, course, act, practice, bank, mapped }) {
  const memory = "wtt-exam-point-" + course;
  const points = units.flatMap((u) => u.points);
  const [selected, select] = (0, import_react.useState)(() => localStorage.getItem(memory));
  const current = points.find((p) => p.key === selected) ?? points[0];
  const unit = units[current.unit];
  const [expanded, expand] = (0, import_react.useState)(current.unit);
  const [directory, showDirectory] = (0, import_react.useState)(false);
  const [folded, fold] = (0, import_react.useState)(false);
  const [search, setSearch] = (0, import_react.useState)("");
  const tree = (0, import_react.useRef)(null);
  const reader = (0, import_react.useRef)(null);
  const query = search.trim().toLowerCase();
  const position = points.indexOf(current);
  const mastered = units.reduce((n, u) => n + u.mastered, 0);
  const ratio = Math.round(100 * mastered / points.length);
  const { topic, stat, badge } = current;
  const unfinished = state.rounds.find((r) => r.mode === "topicPractice" && r.lesson?.topic === topic && r.ids.some((id) => r.answers[id]?.correct == null));
  const count = stat?.rows.length ?? 0;
  (0, import_react.useEffect)(() => {
    if (reader.current) reader.current.scrollTop = 0;
  }, [current.key]);
  (0, import_react.useEffect)(() => {
    const active = tree.current?.querySelector("[aria-current]");
    if (active) {
      const box = active.getBoundingClientRect(), panel2 = tree.current.getBoundingClientRect();
      if (box.top < panel2.top || box.bottom > panel2.bottom)
        tree.current.scrollTop += box.top - panel2.top - panel2.height / 3;
    }
  }, [current.key, directory, query, expanded]);
  function choose(point) {
    select(point.key);
    localStorage.setItem(memory, point.key);
    expand(point.unit);
    setSearch("");
    showDirectory(false);
    requestAnimationFrame(() => reader.current?.focus({ preventScroll: true }));
  }
  const exercise = count ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Btn, { primary: true, onClick: () => {
    localStorage.setItem(memory, current.key);
    practice(topic);
  }, children: unfinished ? "\u7EE7\u7EED\u5FAE\u7EC3" : "\u968F\u5802\u5FAE\u7EC3 \xB7 " + Math.min(count, 3) + " \u9898" }) : /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Btn, { onClick: bank, children: "\u53BB\u9898\u5E93\u8865\u9898" });
  const matches = units.map((u) => !query || u.title.toLowerCase().includes(query) ? u.points : u.points.filter((p) => p.topic.toLowerCase().includes(query)));
  const reading = /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Reading, { docs: state.docs, keys: current.sourceKeys, quote: stat?.rows[0]?.quote });
  return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "ex-atlas", "data-directory": directory, "data-folded": folded, children: [
    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("aside", { className: "ex-course-index", "aria-label": "\u77E5\u8BC6\u70B9\u76EE\u5F55", children: [
      /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "ex-index-head", children: [
        /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "ex-row", children: [
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("strong", { children: mapped ? "\u8BFE\u7A0B\u76EE\u5F55" : "\u9898\u5E93\u8003\u70B9" }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("button", { type: "button", className: "ex-link ex-mobile-directory", onClick: () => {
            showDirectory(false);
            requestAnimationFrame(() => reader.current?.focus({ preventScroll: true }));
          }, children: "\u8FD4\u56DE\u9605\u8BFB" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "ex-row", title: "\u5DF2\u7EC3\u5BA2\u89C2\u9898\u4E2D\u81F3\u5C11 80% \u6700\u8FD1\u4E00\u6B21\u72EC\u7ACB\u7B54\u5BF9\uFF0C\u8BB0\u4E3A\u5DF2\u638C\u63E1", children: [
          /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("small", { children: [
            "\u5DF2\u638C\u63E1 ",
            mastered,
            " / ",
            points.length
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("small", { children: [
            ratio,
            "%"
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "ex-progress-track", role: "progressbar", "aria-label": "\u8BFE\u7A0B\u638C\u63E1\u8FDB\u5EA6", "aria-valuenow": ratio, "aria-valuemin": 0, "aria-valuemax": 100, children: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "ex-progress-fill", style: { width: ratio + "%" } }) }),
        points.length > 5 && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
          "input",
          {
            type: "search",
            "aria-label": "\u641C\u7D22\u77E5\u8BC6\u70B9",
            placeholder: "\u641C\u7D22\u77E5\u8BC6\u70B9",
            value: search,
            onChange: (e) => setSearch(e.target.value)
          }
        )
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "ex-index-scroll", ref: tree, children: [
        units.map((u, i) => {
          if (!matches[i].length) return null;
          const open = !mapped || !!query || expanded === i;
          return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { children: [
            mapped && /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
              "button",
              {
                type: "button",
                className: "ex-chapter",
                title: u.summary,
                "aria-expanded": open,
                disabled: !!query,
                onClick: () => expand(open ? -1 : i),
                children: [
                  /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { "aria-hidden": "true", children: open ? "\u2304" : "\u203A" }),
                  u.title,
                  /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("small", { "aria-label": "\u5DF2\u638C\u63E1 " + u.mastered + " \u4E2A\uFF0C\u5171 " + u.points.length + " \u4E2A", children: [
                    u.mastered,
                    " / ",
                    u.points.length
                  ] })
                ]
              }
            ),
            open && matches[i].map((point) => /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
              "button",
              {
                type: "button",
                className: "ex-node",
                "aria-current": point === current ? "step" : void 0,
                onClick: () => choose(point),
                children: [
                  /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: "ex-node-dot", "data-level": point.badge.state, "aria-label": point.badge.label, children: point.badge.icon }),
                  point.topic
                ]
              },
              point.key
            ))
          ] }, i);
        }),
        !matches.some((rows) => rows.length) && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("small", { role: "status", children: "\u6CA1\u6709\u5339\u914D\u7684\u77E5\u8BC6\u70B9" })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("section", { className: "ex-reader", ref: reader, "aria-label": "\u77E5\u8BC6\u70B9\u9605\u8BFB", tabIndex: -1, children: [
      /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "ex-route", children: [
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("button", { type: "button", className: "ex-link ex-mobile-directory", onClick: () => {
          expand(current.unit);
          setSearch("");
          showDirectory(true);
          requestAnimationFrame(() => tree.current?.querySelector("[aria-current]")?.focus({ preventScroll: true }));
        }, children: "\u2630 \u76EE\u5F55" }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
          "button",
          {
            type: "button",
            className: "ex-link ex-directory-toggle",
            "aria-expanded": !folded,
            onClick: () => fold(!folded),
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("svg", { viewBox: "0 0 20 20", width: "17", height: "17", "aria-hidden": "true", stroke: "currentColor", strokeWidth: "1.6", fill: "none", children: [
                /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("rect", { x: "2", y: "3", width: "16", height: "14", rx: "2" }),
                /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("path", { d: "M7 3v14" })
              ] }),
              folded ? "\u5C55\u5F00\u76EE\u5F55" : "\u6536\u8D77\u76EE\u5F55"
            ]
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("small", { title: unit.summary, children: unit.title }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "ex-actions", children: [
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Btn, { disabled: !position, "aria-label": "\u4E0A\u4E00\u4E2A\u77E5\u8BC6\u70B9", onClick: () => choose(points[position - 1]), children: "\u2039" }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("small", { children: [
            position + 1,
            " / ",
            points.length
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Btn, { disabled: position + 1 === points.length, "aria-label": "\u4E0B\u4E00\u4E2A\u77E5\u8BC6\u70B9", onClick: () => choose(points[position + 1]), children: "\u203A" })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
        TopicExplainer,
        {
          positionKey: memory + current.key + JSON.stringify(current.sourceKeys),
          topic,
          sourceKeys: current.sourceKeys,
          profile: state.profile,
          canExplain: state.docs.some((d) => d.role === "course" && d.markdown.trim()),
          act,
          practice: exercise,
          heading: /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "ex-reading-title", "aria-live": "polite", children: [
            /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("h2", { children: topic }),
            /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("small", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("span", { "data-level": badge.state, children: [
                badge.icon,
                " ",
                badge.label
              ] }),
              !!stat?.practiced && /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("span", { children: [
                "\u72EC\u7ACB\u7B54\u5BF9 ",
                stat.independent,
                " / ",
                stat.practiced,
                " \u9053\u5BA2\u89C2\u9898"
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { children: count ? "\u9898\u5E93 " + count + " \u9898" : "\u6682\u65E0\u5BF9\u5E94\u9898\u76EE" })
            ] })
          ] }),
          children: [
            current.summary && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("p", { className: "ex-synopsis", children: current.summary }),
            reading
          ]
        },
        current.key
      )
    ] })
  ] });
}
function LearningMapPanel({ course, report, view, setView, state, act, model, refresh, onImport, practice, bank, children }) {
  const map = state.knowledgeMap;
  const hasCourse = state.docs.some((d) => d.role === "course" && d.markdown.trim());
  const [settings, toggle] = (0, import_react.useState)(false);
  const units = (0, import_react.useMemo)(() => {
    const data = map?.units ?? [{ title: "\u6309\u8584\u5F31\u7A0B\u5EA6\u6392\u5E8F", points: report.topics.map((t) => ({ topic: t.topic })) }];
    return data.map((u, i) => {
      const points = u.points.map((p, j) => {
        const stat = report.byTopic.get(p.topic);
        const keys = p.sourceKeys ?? [...new Set((stat?.rows || []).map((q) => q.source?.key).filter(Boolean))].slice(0, 4);
        const key = JSON.stringify([u.title, p.topic, ...map ? [i, j] : []]);
        return { ...p, unit: i, key, stat, badge: mastery(stat), sourceKeys: keys };
      });
      return { ...u, points, mastered: points.filter((p) => p.badge.state === "good").length };
    });
  }, [map, report]);
  const ready = !!units[0]?.points.length;
  const generate = /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Btn, { primary: !ready, onClick: () => act.run(async () => {
    await act.call("generateMap", { force: !!map });
    await refresh();
    toggle(false);
  }), children: map ? "\u91CD\u65B0\u751F\u6210\u5730\u56FE" : "AI \u751F\u6210\u5B66\u4E60\u5730\u56FE" });
  return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(import_jsx_runtime4.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "ex-study-top", children: [
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "ex-switch", role: "group", "aria-label": "\u5B66\u4E60\u65B9\u5F0F", children: ["\u5B66\u4E60\u5730\u56FE", "\u4ECA\u65E5\u4E13\u9879"].map((name2) => /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
        "button",
        {
          type: "button",
          "aria-pressed": view === name2,
          onClick: () => {
            setView(name2);
            toggle(false);
          },
          children: name2
        },
        name2
      )) }),
      hasCourse && ready && view === "\u5B66\u4E60\u5730\u56FE" && /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("button", { type: "button", className: "ex-link", "aria-expanded": settings, onClick: () => toggle(!settings), children: [
        settings ? "\u6536\u8D77\u8BBE\u7F6E" : map ? "\u5730\u56FE\u8BBE\u7F6E" : "\u751F\u6210\u5B66\u4E60\u5730\u56FE",
        " ",
        settings ? "\u2303" : "\u2304"
      ] })
    ] }),
    view === "\u4ECA\u65E5\u4E13\u9879" ? children : /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(import_jsx_runtime4.Fragment, { children: [
      settings && /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "ex-map-settings ex-actions", children: [
        model,
        generate
      ] }),
      ready ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
        StudyBook,
        {
          units,
          course,
          state,
          act,
          practice,
          bank,
          mapped: !!map
        },
        map ? "map" : "topics"
      ) : /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("section", { className: "ex-box ex-stack", children: [
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("h2", { children: hasCourse ? "\u6574\u7406\u8BFE\u7A0B\u77E5\u8BC6\u70B9" : "\u5148\u5BFC\u5165\u8BFE\u7A0B\u8D44\u6599" }),
        hasCourse ? /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "ex-actions", children: [
          model,
          generate
        ] }) : /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Btn, { primary: true, onClick: onImport, children: "\u53BB\u5BFC\u5165\u8BFE\u7A0B\u8D44\u6599" })
      ] })
    ] })
  ] });
}

// src/practice.jsx
var import_jsx_runtime5 = require("react/jsx-runtime");
function Source({ q, source = q?.source, act }) {
  const regionId = (0, import_react2.useId)();
  const [section, setSection] = (0, import_react2.useState)(null);
  const [open, setOpen] = (0, import_react2.useState)(false);
  function toggle() {
    if (section) {
      setOpen(!open);
      return;
    }
    act.run(async () => {
      const data = await act.call("source", { version: source.version, index: source.index });
      setSection(data.section ?? { title: source.title, text: q?.quote || "\u627E\u4E0D\u5230\u8BE5\u6BB5\u539F\u6587" });
      setOpen(true);
    });
  }
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "ex-source", children: [
    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("button", { className: "ex-source-toggle", type: "button", "aria-expanded": open, "aria-controls": regionId, onClick: toggle, children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { children: open ? "\u6536\u8D77\u4F9D\u636E" : "\u67E5\u770B\u8BFE\u7A0B\u4F9D\u636E" }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("span", { className: "ex-source-location", children: [
        source.name,
        " \xB7 \xA7",
        source.index
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { id: regionId, hidden: !open, children: open && /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "ex-source-reading", children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("h4", { children: section.title || source.title }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(CourseMarkdown, { text: section.text || q?.quote })
    ] }) })
  ] });
}
function FollowUp({ q, round, act }) {
  const id = (0, import_react2.useId)();
  const input = (0, import_react2.useRef)(null);
  const latest = (0, import_react2.useRef)(null);
  const [open, setOpen] = (0, import_react2.useState)(false);
  const [turns, setTurns] = (0, import_react2.useState)(null);
  const [draft, setDraft] = (0, import_react2.useState)("");
  const [pending, setPending] = (0, import_react2.useState)(false);
  const [error, setError] = (0, import_react2.useState)("");
  (0, import_react2.useEffect)(() => {
    if (!open || !turns || pending || error) return;
    if (turns.length) latest.current?.scrollIntoView({ block: "nearest" });
    else input.current?.focus();
  }, [open, turns, pending, error]);
  async function load() {
    setPending(true);
    setError("");
    try {
      setTurns(await act.call("dialogue", { q: q.id, round }));
    } catch (e) {
      setError(e.message);
    } finally {
      setPending(false);
    }
  }
  async function send(message = draft.trim()) {
    if (pending || !message || !turns) return;
    setPending(true);
    setError("");
    try {
      const answer = await act.call("followUp", {
        q: q.id,
        round,
        message,
        after: turns.at(-1)?.turn ?? 0
      });
      setTurns([...turns, answer]);
      if (message === draft.trim()) setDraft("");
    } catch (e) {
      setError(e.message);
    } finally {
      setPending(false);
    }
  }
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "ex-follow", children: [
    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Btn, { "aria-expanded": open, "aria-controls": id, onClick: () => {
      if (!open && !pending) load();
      setOpen(!open);
    }, children: open ? "\u6536\u8D77\u8FFD\u95EE" : "\u8FFD\u95EE AI" }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { id, hidden: !open, children: open && /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "ex-follow-body ex-stack", children: [
      turns?.map((item, index) => /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "ex-turn", ref: index === turns.length - 1 ? latest : null, children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "ex-prompt", children: item.message }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(CourseMarkdown, { text: item.content }),
        item.citations.map((source) => /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Source, { source, act }, source.version + "#" + source.index))
      ] }, item.turn)),
      error && /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { role: "alert", className: "ex-actions", children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { children: error }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Btn, { onClick: load, children: "\u5237\u65B0\u5BF9\u8BDD" })
      ] }),
      turns && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Btn, { disabled: pending, onClick: () => send("\u8BF7\u6309\u8BFB\u9898\u3001\u63D0\u53D6\u5DF2\u77E5\u6761\u4EF6\u3001\u9010\u6B65\u63A8\u7406\u3001\u68C0\u9A8C\u7ED3\u8BBA\u56DB\u6B65\u62C6\u89E3\u672C\u9898\u3002\u6307\u51FA\u6700\u5BB9\u6613\u8BEF\u8BFB\u7684\u9650\u5236\u8BCD\uFF0C\u7ED3\u5408\u6211\u7684\u4F5C\u7B54\u89E3\u91CA\u5361\u70B9\uFF0C\u6700\u540E\u7ED9\u4E00\u53E5\u4E0B\u6B21\u53EF\u7528\u7684\u81EA\u95EE\u3002"), children: "AI \u5206\u6B65\u62C6\u9898" }),
      turns && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
        "textarea",
        {
          ref: input,
          "aria-label": "\u8FFD\u95EE\u672C\u9898",
          placeholder: turns.length ? "\u7EE7\u7EED\u8FFD\u95EE\u2026" : "\u5BF9\u8FD9\u9053\u9898\u8FD8\u6709\u4EC0\u4E48\u7591\u95EE\uFF1F",
          rows: 2,
          maxLength: 1e3,
          value: draft,
          readOnly: pending,
          onChange: (e) => setDraft(e.target.value),
          onKeyDown: (e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && !e.nativeEvent.isComposing) {
              e.preventDefault();
              send();
            }
          }
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "ex-actions", role: "status", children: [
        pending && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("small", { children: turns && draft.trim() ? "\u6B63\u5728\u67E5\u9605\u8BFE\u7A0B\u5E76\u56DE\u7B54\u2026" : "\u6B63\u5728\u8BFB\u53D6\u5BF9\u8BDD\u2026" }),
        turns && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Btn, { primary: true, disabled: pending || !draft.trim(), onClick: () => send(), children: "\u53D1\u9001" })
      ] })
    ] }) })
  ] });
}
var letters = (items) => items.map((i) => String.fromCharCode(65 + i)).join("\u3001");
function LiveSheet({ round, qs, position }) {
  const [preview, setPreview] = (0, import_react2.useState)(null);
  const pane = (0, import_react2.useRef)(null);
  const lastPreview = (0, import_react2.useRef)(null);
  const question = preview == null ? null : qs.get(round.ids[preview]);
  (0, import_react2.useEffect)(() => {
    const el = pane.current;
    if (preview != null) {
      lastPreview.current = preview;
      el.scrollTop = 0;
      el.querySelector("button")?.focus({ preventScroll: true });
      return;
    }
    const grid = el.querySelector(".ex-sheet");
    const previous = lastPreview.current;
    if (previous != null) grid.children[previous]?.focus({ preventScroll: true });
    const resize = new ResizeObserver(() => {
      const target = grid.contains(document.activeElement) ? document.activeElement : grid.querySelector("[aria-current]");
      if (target && grid.clientHeight && grid.scrollHeight > grid.clientHeight) {
        const offset = target.getBoundingClientRect().top - grid.getBoundingClientRect().top;
        if (offset < 0 || offset + target.offsetHeight > grid.clientHeight)
          grid.scrollTop += offset - (grid.clientHeight - target.offsetHeight) / 2;
      }
    });
    resize.observe(grid);
    return () => resize.disconnect();
  }, [preview]);
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("aside", { ref: pane, className: "ex-live-sheet ex-card-pane", "aria-label": "\u672C\u8F6E\u7B54\u9898\u5361", children: question ? /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(import_jsx_runtime5.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "ex-desk-tools", children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("h3", { children: [
        "\u56DE\u770B\u7B2C ",
        preview + 1,
        " \u9898"
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", className: "ex-link", onClick: () => setPreview(null), children: "\u8FD4\u56DE\u7B54\u9898\u5361" })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("strong", { children: question.stem }),
    question.type === "essay" ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { children: question.reference }) : /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(import_jsx_runtime5.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("small", { children: [
        "\u4F60\u7684\u7B54\u6848\u3000",
        letters(round.answers[question.id].value)
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("p", { children: [
        "\u6B63\u786E\u7B54\u6848\u3000",
        question.answer.map((i) => String.fromCharCode(65 + i) + " \xB7 " + question.options[i]).join("\u3001")
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { children: question.explanation })
  ] }) : /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(import_jsx_runtime5.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "ex-desk-tools", children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("h3", { children: "\u7B54\u9898\u5361" }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("small", { children: [
        "\u5DF2\u5B8C\u6210 ",
        position,
        " / ",
        round.ids.length
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(AnswerGrid, { round, qs, current: position, jump: setPreview }),
    position > 0 && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("small", { children: "\u70B9\u51FB\u5DF2\u7B54\u9898\u53F7\u56DE\u770B\u89E3\u6790" })
  ] }) });
}
function Question({
  qs,
  round,
  help,
  hint,
  act,
  profile,
  bookmarked,
  onToggleBookmark,
  submit,
  self,
  next,
  position,
  points,
  reviewing
}) {
  const { ids, answers, mode } = round;
  const total = ids.length;
  const q = qs.get(ids[position]);
  const saved = answers[q.id];
  const [value, setValue] = (0, import_react2.useState)(q.type === "essay" ? "" : []), [checks, setChecks] = (0, import_react2.useState)(q.rubric.map(() => false));
  const selection = saved?.value ?? value;
  const guided = mode === "daily" && position < total - 1;
  const steps = help?.steps || 0;
  const manual = help?.manual || 0;
  const heading = (0, import_react2.useRef)(null);
  const feedback = (0, import_react2.useRef)(null);
  (0, import_react2.useEffect)(() => {
    heading.current?.focus({ preventScroll: true });
  }, []);
  (0, import_react2.useEffect)(() => {
    if (!saved || reviewing) return;
    const el = feedback.current;
    const panel2 = el?.closest(".wtt-exam");
    if (panel2 && el.getBoundingClientRect().top > panel2.getBoundingClientRect().bottom - 230)
      el.scrollIntoView({ block: "start" });
  }, [saved, reviewing]);
  const differences = [];
  if (saved && q.type === "multi" && !saved.correct) {
    const missing = q.answer.filter((i) => !selection.includes(i));
    const extra = selection.filter((i) => !q.answer.includes(i));
    if (missing.length) differences.push("\u6F0F\u9009 " + letters(missing));
    if (extra.length) differences.push("\u8BEF\u9009 " + letters(extra));
  }
  (0, import_react2.useEffect)(() => {
    function onKeyDown(e) {
      if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing || e.repeat || e.defaultPrevented) return;
      if (e.target?.closest?.(".ex-follow, [contenteditable]")) return;
      if (e.key === "Enter" && e.target?.closest?.("button, a, summary")) return;
      const tag = e.target?.tagName;
      if (tag === "INPUT" && e.target.name === "ex-answer" && e.key === "Enter" && !saved && value.length) {
        e.preventDefault();
        submit(value);
        return;
      }
      if (tag === "TEXTAREA" || tag === "INPUT" || tag === "SELECT") return;
      if (!saved && q.type !== "essay") {
        const key = e.key.toUpperCase();
        let idx = -1;
        if (/^[1-9]$/.test(key)) idx = Number(key) - 1;
        else if (/^[A-I]$/.test(key)) idx = key.charCodeAt(0) - 65;
        if (idx >= 0 && idx < q.options.length) {
          e.preventDefault();
          setValue(
            (prev) => q.type === "multi" ? prev.includes(idx) ? prev.filter((v) => v !== idx) : [...prev, idx] : [idx]
          );
          return;
        }
        if (e.key === "Enter" && value.length) {
          e.preventDefault();
          submit(value);
        }
      } else if (saved && saved.correct !== null && e.key === "Enter") {
        e.preventDefault();
        next();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [q, saved, value, submit, next]);
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("section", { className: "ex-box ex-question ex-solving", children: [
    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "ex-task", children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
        "div",
        {
          className: "ex-progress-track",
          role: "progressbar",
          "aria-label": "\u7B54\u9898\u8FDB\u5EA6",
          "aria-valuemin": 0,
          "aria-valuemax": total,
          "aria-valuenow": position + Number(saved?.correct != null),
          children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "ex-progress-fill", style: { width: (position + Number(saved?.correct != null)) * 100 / total + "%" } })
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "ex-row", children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "ex-actions", children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("b", { className: "ex-kicker", children: [
            types[q.type],
            "\u9898"
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("small", { children: [
            "\u7B2C ",
            position + 1,
            " / ",
            total,
            " \u9898",
            reviewing && "\u3000\u56DE\u770B"
          ] })
        ] }),
        onToggleBookmark && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Btn, { onClick: onToggleBookmark, children: bookmarked ? "\u2605 \u5DF2\u6536\u85CF" : "\u2606 \u6536\u85CF" })
      ] }),
      mode === "daily" && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("b", { className: "ex-kicker", children: guided ? "\u5F15\u5BFC\u7EC3\u4E60 \xB7 \u5171 8 \u5206\u949F" : "\u72EC\u7ACB\u68C0\u9A8C \xB7 4 \u5206\u949F" }),
      mode === "weekly" && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("b", { className: "ex-kicker", children: "\u6BCF\u5468\u5C0F\u6D4B \xB7 \u72EC\u7ACB\u4F5C\u7B54" }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("h2", { tabIndex: -1, ref: heading, children: q.stem }),
      q.type === "essay" ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
        "textarea",
        {
          "aria-label": "\u4F60\u7684\u4F5C\u7B54",
          value: selection,
          disabled: !!saved,
          onChange: (e) => setValue(e.target.value)
        }
      ) : q.options.map((o, i) => {
        const chosen = selection.includes(i), correct = q.answer.includes(i);
        const tag = saved ? chosen && !correct ? "\u8BEF\u9009" : !chosen && correct ? "\u6F0F\u9009" : correct ? "\u6B63\u786E\u9879" : "" : "";
        return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
          "label",
          {
            className: "ex-option " + (tag === "\u6B63\u786E\u9879" ? "ex-right" : tag ? "ex-wrong" : ""),
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
                "input",
                {
                  type: q.type === "multi" ? "checkbox" : "radio",
                  name: "ex-answer",
                  checked: chosen,
                  disabled: !!saved,
                  onChange: () => setValue(
                    q.type === "multi" ? chosen ? value.filter((v) => v !== i) : [...value, i] : [i]
                  )
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "ex-letter", children: String.fromCharCode(65 + i) }),
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { children: o }),
              tag && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("b", { children: tag })
            ]
          },
          i
        );
      }),
      !saved && mode === "daily" && /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "ex-coach-note", "aria-live": "polite", children: [
        prompts(q).slice(0, steps).map((text, i) => /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("p", { children: [
          i + 1,
          ". ",
          text
        ] }, i)),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "ex-actions", children: [
          guided && steps < prompts(q).length && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Btn, { onClick: () => hint(false), children: steps ? "\u4E0B\u4E00\u6761\u63D0\u793A" : "\u7ED9\u6211\u4E00\u70B9\u63D0\u793A" }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Btn, { onClick: () => hint(true), children: "\u8BB0\u5F55\u966A\u7EC3\u63D0\u793A +1" }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("small", { children: steps + manual ? "\u5DF2\u7528 " + (steps + manual) + " \u6B21\u63D0\u793A" : "\u4F7F\u7528\u63D0\u793A\u540E\u7B54\u5BF9\u4ECD\u9700\u72EC\u7ACB\u590D\u4E60" })
        ] })
      ] })
    ] }),
    saved && /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("aside", { ref: feedback, className: "ex-feedback", "aria-label": "\u672C\u9898\u89E3\u6790", "aria-live": "polite", children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("h3", { className: saved.correct === false && q.type !== "essay" ? "ex-incorrect" : "", children: q.type === "essay" ? "\u53C2\u8003\u7B54\u6848" : saved.correct ? saved.hints ? "\u63D0\u793A\u540E\u7B54\u5BF9" : mode === "daily" ? "\u72EC\u7ACB\u7B54\u5BF9" : "\u7B54\u5BF9\u4E86" : ["\u56DE\u7B54\u9519\u8BEF", ...differences].join(" \xB7 ") }),
      !!saved.hints && /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("p", { children: [
        "\u672C\u9898\u4F7F\u7528 ",
        saved.hints,
        " \u6B21\u63D0\u793A\uFF0C\u5DF2\u5B89\u6392\u72EC\u7ACB\u590D\u4E60\u3002"
      ] }),
      saved.correct === false && q.type !== "essay" && /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("small", { children: [
        "\u4F60\u7684\u7B54\u6848\u3000",
        letters(selection),
        "\u3000\xB7\u3000\u5DF2\u52A0\u5165\u9519\u9898\u96C6"
      ] }),
      q.type === "essay" ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { children: q.reference }) : /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("strong", { children: [
        "\u6B63\u786E\u7B54\u6848\u3000",
        letters(q.answer)
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { children: q.explanation }),
      q.type === "essay" && /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("h4", { children: "\u81EA\u8BC4\u5DF2\u8986\u76D6\u7684\u8981\u70B9" }),
        q.rubric.map((s, i) => /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("label", { className: "ex-check", children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
            "input",
            {
              type: "checkbox",
              disabled: saved.correct !== null,
              checked: (saved.checks ?? checks)[i],
              onChange: () => setChecks(checks.map((x, j) => i === j ? !x : x))
            }
          ),
          s
        ] }, i)),
        saved.correct !== null && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { children: saved.correct ? "\u8981\u70B9\u5DF2\u5168\u90E8\u8986\u76D6" : "\u672A\u8986\u76D6\u8981\u70B9\u5DF2\u5217\u5165\u590D\u4E60" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Source, { q, act }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "ex-help-tools", children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(FollowUp, { q, round: round.id, act }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
          TopicExplainer,
          {
            topic: q.topic || "\u672C\u9898\u77E5\u8BC6\u70B9",
            questionId: q.id,
            sourceKeys: q.source?.key ? [q.source.key] : [],
            profile,
            act,
            compact: true
          }
        )
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "ex-solve-bar", children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("small", { children: !saved && q.type === "multi" ? "\u5DF2\u9009 " + value.length + " \u9879\uFF0C\u5168\u90E8\u9009\u5BF9\u624D\u5F97\u5206" : saved?.correct === null ? "\u8BF7\u5BF9\u7167\u8981\u70B9\u81EA\u8BC4" : "\u5DF2\u5F97 " + points + " / 100 \u5206" }),
      !saved ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
        Btn,
        {
          primary: true,
          disabled: !value.length || typeof value === "string" && !value.trim(),
          onClick: () => submit(value),
          children: "\u63D0\u4EA4\u672C\u9898"
        }
      ) : saved.correct === null ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Btn, { primary: true, onClick: () => self(checks), children: "\u4FDD\u5B58\u81EA\u8BC4" }) : /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Btn, { primary: true, onClick: next, children: position + 1 === total ? "\u67E5\u770B\u7EC3\u4E60\u7ED3\u679C" : "\u4E0B\u4E00\u9898" })
    ] }),
    !saved && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(LiveSheet, { round, qs, position })
  ] });
}

// src/bank-panel.jsx
var import_jsx_runtime6 = require("react/jsx-runtime");
function pattern(sample) {
  return sample ? expansionCounts([], inferCounts(sample.markdown), 15) : { ...defaultDraw };
}
function CountFields({ counts, setCounts, stock }) {
  const id = (0, import_react3.useId)();
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "ex-counts", children: Object.entries(types).map(([t, label]) => /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("label", { children: [
    label,
    /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
      "input",
      {
        "aria-label": label,
        "aria-describedby": stock ? id + t : void 0,
        type: "number",
        min: "0",
        max: stock ? 60 : void 0,
        value: counts[t],
        onChange: (e) => setCounts({ ...counts, [t]: Number(e.target.value) })
      }
    ),
    stock && /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("small", { id: id + t, children: [
      "\u53EF\u7528 ",
      stock[t],
      " \u9898"
    ] })
  ] }, t)) });
}
function initialDraw(course, state, stock) {
  try {
    const saved = JSON.parse(localStorage.getItem("wtt-exam-draw-" + course));
    if (saved && validCounts(saved)) return saved;
  } catch {
  }
  const counts = pattern(state.docs.find((d) => d.role === "sample" && d.markdown.trim()));
  if (!state.questions.length) return counts;
  for (const t of Object.keys(types)) counts[t] = Math.min(stock[t], counts[t]);
  let remaining = Math.min(15, state.questions.length) - Object.values(counts).reduce((a, b) => a + b, 0);
  for (const t of Object.keys(types)) {
    const extra = Math.min(remaining, stock[t] - counts[t]);
    counts[t] += extra;
    remaining -= extra;
  }
  return counts;
}
function ExamStart({ course, state, act, enterRound, finish, setup, scores, enter, records, review, attempt }) {
  const stock = inventory(state.questions);
  const [counts, setCounts] = (0, import_react3.useState)(() => initialDraw(course, state, stock));
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const missing = Object.keys(types).filter((t) => counts[t] > stock[t]);
  const ready = validCounts(counts) && !missing.length;
  const [customize, setCustomize] = (0, import_react3.useState)(!ready);
  const draw = (startNow) => act.run(async () => {
    const result = await act.call("drawBank", { counts, startNow });
    localStorage.setItem("wtt-exam-draw-" + course, JSON.stringify(counts));
    if (startNow) await enterRound(result.round);
    else await finish(result.id);
  });
  const unfinished = state.rounds.find((r) => r.mode === "start" && !scores.get(r.id).complete);
  const resume = unfinished && !customize;
  const breakdown = Object.keys(types).filter((t) => counts[t] > 0).map((t) => types[t] + " " + counts[t]).join("\u3000");
  if (!state.questions.length) return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(Cover, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("h2", { children: "\u51C6\u5907\u7B2C\u4E00\u573A\u8003\u8BD5" }),
    /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Btn, { primary: true, onClick: setup, children: state.docs.some((d) => d.role === "course" && d.markdown.trim()) ? "\u53BB\u9898\u5E93\u751F\u6210\u9898\u76EE" : "\u53BB\u77E5\u8BC6\u5E93\u5BFC\u5165\u8BFE\u7A0B" }),
    /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("button", { type: "button", className: "ex-cover-link", onClick: records, children: "\u8BD5\u5377\u4E0E\u8BB0\u5F55" })
  ] });
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "ex-stack", children: [
    /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "ex-desk", children: [
      /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(Cover, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("small", { children: resume ? "\u4E0A\u6B21\u672A\u5B8C\u6210" : "\u62BD\u9898\u8003\u8BD5" }),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("h2", { children: resume ? unfinished.title : total + " \u9898\u81EA\u6D4B" }),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("p", { children: resume ? "\u5DF2\u5B8C\u6210 " + scores.get(unfinished.id).graded + " / " + unfinished.ids.length + " \u9898" : breakdown || "\u8BF7\u9009\u62E9\u9898\u578B\u548C\u6570\u91CF" }),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "ex-actions", children: [
          resume ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Btn, { primary: true, onClick: () => enter(unfinished), children: "\u7EE7\u7EED\u8003\u8BD5" }) : /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Btn, { primary: true, disabled: !ready, onClick: () => draw(true), children: "\u5F00\u59CB\u8003\u8BD5" }),
          /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("button", { type: "button", "aria-expanded": customize, className: "ex-cover-link", onClick: () => setCustomize(!customize), children: customize ? "\u6536\u8D77\u8BBE\u7F6E" : resume ? "\u53E6\u5F00\u4E00\u5377" : "\u81EA\u5B9A\u4E49\u7EC4\u5377" })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(ReviewLinks, { state, go: review, due: () => attempt("dueReview") })
    ] }),
    customize && /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("section", { className: "ex-box ex-stack", children: [
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(CountFields, { counts, setCounts, stock }),
      /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "ex-row", children: [
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("small", { "aria-live": "polite", children: !validCounts(counts) ? "\u6BCF\u5377\u9650 1\u201360 \u9898\uFF0C\u9898\u6570\u987B\u4E3A\u975E\u8D1F\u6574\u6570\u3002" : missing.length ? missing.map((t) => types[t] + "\u7F3A " + (counts[t] - stock[t]) + " \u9898").join(" \xB7 ") : "\u5171 " + total + " \u9898\uFF0C\u4F18\u5148\u62BD\u53D6\u8F83\u5C11\u7EC3\u8FC7\u7684\u9898\u76EE\u3002" }),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Btn, { disabled: !ready, onClick: () => draw(false), children: "\u53EA\u751F\u6210\u8BD5\u5377" })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Recent, { state, scores, enter, records, start: (id) => attempt("start", id) })
  ] });
}
function BankPanel({ state, act, model, refresh, library }) {
  const samples = state.docs.filter((d) => d.role === "sample" && d.markdown.trim());
  const courses = state.docs.filter((d) => d.role === "course" && d.markdown.trim());
  const [sampleVersion, setSample] = (0, import_react3.useState)(samples[0]?.version ?? "");
  const [mode, setMode] = (0, import_react3.useState)(samples.length ? "sample" : "choice");
  const [custom, setCustom] = (0, import_react3.useState)({ single: 2, multi: 1, judge: 0, essay: 0 });
  const selectedText = samples.find((d) => d.version === sampleVersion)?.markdown;
  const sampleCounts = (0, import_react3.useMemo)(() => inferCounts(selectedText), [selectedText]);
  const counts = mode === "custom" ? custom : mode === "sample" ? sampleCounts : { single: 2, multi: mode === "single" ? 0 : 1, judge: 0, essay: 0 };
  const [target, setTarget] = (0, import_react3.useState)(() => (Math.floor(state.questions.length / 100) + 1) * 100);
  const [search, setSearch] = (0, import_react3.useState)("");
  const [opened, setOpened] = (0, import_react3.useState)(null);
  const [variantType, setVariantType] = (0, import_react3.useState)("multi");
  const [expand, setExpand] = (0, import_react3.useState)(false);
  const [notice, setNotice] = (0, import_react3.useState)("");
  const { questions } = state;
  const amount = Number.isSafeInteger(target) ? Math.max(0, target - questions.length) : 0;
  const valid = validPattern(counts);
  const plan = expansionPlan(questions, counts, amount);
  const preview = Object.keys(types).filter((t) => plan[t]).map((t) => types[t] + " " + plan[t] + " \u9053").join("\u3001");
  const cited = new Set(questions.map((q) => q.source.version));
  const query = search.trim().toLocaleLowerCase();
  const visible = questions.filter((q) => [q.stem, q.topic, types[q.type]].some((s) => s.toLocaleLowerCase().includes(query)));
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("section", { className: "ex-box ex-stack", children: [
    /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "ex-row", children: [
      /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("h2", { children: "\u9879\u76EE\u9898\u5E93" }),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("small", { children: [
          questions.length,
          " \u9053\u9898 \xB7 \u5DF2\u8986\u76D6 ",
          courses.filter((d) => cited.has(d.version)).length,
          " / ",
          courses.length,
          " \u4EFD\u8BFE\u7A0B"
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Btn, { primary: true, "aria-expanded": expand, onClick: () => setExpand(!expand), children: expand ? "\u6536\u8D77\u6269\u5145\u8BBE\u7F6E" : "\u6269\u5145\u9898\u5E93" })
    ] }),
    expand && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "ex-inset ex-stack", children: courses.length ? /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(import_jsx_runtime6.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("label", { children: [
        "\u76EE\u6807\u603B\u9898\u6570",
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("input", { type: "number", min: "1", value: target, onChange: (e) => setTarget(Number(e.target.value)) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("label", { children: [
        "\u6574\u5E93\u9898\u578B\u6BD4\u4F8B",
        /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("select", { value: mode, onChange: (e) => {
          if (e.target.value === "custom") setCustom({ ...counts });
          setMode(e.target.value);
        }, children: [
          !!sampleVersion && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("option", { value: "sample", children: "\u6309\u6240\u9009\u6837\u9898" }),
          /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("option", { value: "choice", children: "\u5355\u9009\u548C\u591A\u9009\uFF082\u22361\uFF09" }),
          /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("option", { value: "single", children: "\u4EC5\u5355\u9009" }),
          /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("option", { value: "custom", children: "\u81EA\u5B9A\u4E49\u6BD4\u4F8B" })
        ] })
      ] }),
      mode === "custom" && /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(CountFields, { counts: custom, setCounts: setCustom }),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("small", { children: "\u586B\u76F8\u5BF9\u4EFD\u6570\uFF0C\u4F8B\u5982\u5355\u9009 4\u3001\u591A\u9009 2 \u8868\u793A 2\u22361\u3002\u586B 0 \u7684\u9898\u578B\u4E0D\u65B0\u589E\u3002" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("small", { "aria-live": "polite", children: !valid ? "\u5404\u9879\u586B\u5199\u975E\u8D1F\u6574\u6570\uFF0C\u81F3\u5C11\u4E00\u9879\u5927\u4E8E 0\u3002" : !amount ? "\u76EE\u6807\u603B\u9898\u6570\u987B\u4E3A\u5927\u4E8E\u73B0\u6709 " + questions.length + " \u7684\u6574\u6570\u3002" : "\u9884\u8BA1\u65B0\u589E " + amount + " \u9053\uFF1A" + preview }),
      /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("details", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("summary", { children: "\u547D\u9898\u8BBE\u7F6E" }),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "ex-stack", children: [
          !!samples.length && /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("label", { children: [
            "\u6837\u9898\u683C\u5F0F",
            /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("select", { value: sampleVersion, onChange: (e) => {
              const version = Number(e.target.value) || "";
              setSample(version);
              if (!version && mode === "sample") setMode("choice");
              if (version && !sampleVersion && mode === "choice") setMode("sample");
            }, children: [
              /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("option", { value: "", children: "\u5185\u7F6E\u9009\u62E9\u9898\u683C\u5F0F" }),
              samples.map((d) => /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("option", { value: d.version, children: d.name }, d.version))
            ] })
          ] }),
          model
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { children: /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(
        Btn,
        {
          primary: true,
          disabled: !valid || !amount,
          onClick: () => act.run(async () => {
            setNotice("");
            try {
              const result = await act.call("fillBank", { target, counts, sampleVersion: sampleVersion || null });
              setNotice("\u9898\u5E93\u5DF2\u6709 " + result.count + " \u9898");
              setExpand(false);
            } finally {
              await refresh();
            }
          }),
          children: [
            "\u751F\u6210\u5E76\u8865\u5165 ",
            amount,
            " \u9898"
          ]
        }
      ) })
    ] }) : /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Btn, { onClick: library, children: "\u53BB\u77E5\u8BC6\u5E93\u5BFC\u5165\u8BFE\u7A0B" }) }) }),
    notice && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("small", { role: "status", children: notice }),
    !!questions.length && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("input", { type: "search", "aria-label": "\u641C\u7D22\u9898\u76EE", placeholder: "\u641C\u7D22\u9898\u5E72\u3001\u77E5\u8BC6\u70B9\u6216\u9898\u578B", value: search, onChange: (e) => setSearch(e.target.value) }),
    /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { children: [
      visible.map((q) => /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "ex-file", children: [
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("button", { className: "ex-stem", "aria-expanded": opened === q.id, onClick: () => setOpened(opened === q.id ? null : q.id), children: q.stem }),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("small", { children: [
          types[q.type],
          " \xB7 ",
          q.topic,
          " \xB7 ",
          q.source.name
        ] }),
        opened === q.id && /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "ex-inset ex-stack", children: [
          q.options.map((o, i) => /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("span", { children: [
            String.fromCharCode(65 + i),
            ". ",
            o
          ] }, i)),
          /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("b", { children: [
            "\u53C2\u8003\u7B54\u6848\u3000",
            q.reference || q.answer.map((i) => String.fromCharCode(65 + i)).join("\u3001")
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("p", { children: q.explanation }),
          /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Source, { q, act }),
          /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(FollowUp, { q, act }),
          /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("details", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("summary", { children: "\u51FA\u540C\u8003\u70B9\u53D8\u5F0F" }),
            /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "ex-actions", children: [
              /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("label", { children: [
                "\u9898\u578B ",
                /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("select", { value: variantType, onChange: (e) => setVariantType(e.target.value), children: Object.entries(types).map(([t, label]) => /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("option", { value: t, children: label }, t)) })
              ] }),
              model,
              /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Btn, { onClick: () => act.run(async () => {
                await act.call("bankVariant", { q: q.id, type: variantType });
                await refresh();
                setNotice("\u5DF2\u65B0\u589E\u300C" + q.topic + "\u300D" + types[variantType] + "\u53D8\u5F0F");
              }), children: "\u751F\u6210\u53D8\u5F0F" })
            ] })
          ] })
        ] })
      ] }, q.id)),
      !visible.length && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("p", { children: query ? "\u6CA1\u6709\u5339\u914D\u7684\u9898\u76EE\u3002" : "\u6682\u65E0\u9898\u76EE\uFF0C\u53EF\u4ECE\u8BFE\u7A0B\u8D44\u6599\u6269\u5145\u9898\u5E93\u3002" })
    ] })
  ] });
}

// src/materials.jsx
var import_react4 = require("react");
var import_jsx_runtime7 = require("react/jsx-runtime");
function SamplePreview({ markdown }) {
  const [open, setOpen] = (0, import_react4.useState)(false);
  return /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("details", { onToggle: (event) => setOpen(event.currentTarget.open), children: [
    /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("summary", { children: "\u67E5\u770B\u6837\u9898\u539F\u6587" }),
    open && /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(CourseMarkdown, { text: markdown })
  ] });
}
function encode(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(",")[1]);
    reader.onerror = () => reject(Error("\u65E0\u6CD5\u8BFB\u53D6\u6587\u4EF6"));
    reader.readAsDataURL(file);
  });
}
function download({ base64, name: name2 }) {
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  const url = URL.createObjectURL(new Blob([bytes]));
  const a = document.createElement("a");
  a.href = url;
  a.download = name2;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1e4);
}
function Imports({ docs, role, act, refresh }) {
  const [text, setText] = (0, import_react4.useState)(""), [paste, setPaste] = (0, import_react4.useState)(false), [view, setView] = (0, import_react4.useState)(""), [draft, setDraft] = (0, import_react4.useState)("");
  const file = (0, import_react4.useRef)(null);
  const rows = docs.filter((d2) => d2.role === role), d = rows.find((d2) => d2.id === view);
  async function upload(files) {
    try {
      for (const f of files) {
        if (f.size > 12 * 1024 * 1024) throw Error(f.name + " \u8D85\u8FC7 12 MB");
        await act.call("import", {
          role,
          name: f.name,
          base64: await encode(f)
        });
      }
    } finally {
      await refresh();
    }
  }
  return /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("section", { className: "ex-library", "aria-label": role === "course" ? "\u8BFE\u7A0B\u8D44\u6599\u6587\u4EF6" : "\u6837\u9898\u6587\u4EF6", children: [
    /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "ex-actions", children: [
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Btn, { onClick: () => file.current.click(), children: "\u5BFC\u5165\u6587\u4EF6" }),
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Btn, { onClick: () => setPaste(!paste), children: "\u7C98\u8D34\u6587\u672C" })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
      "input",
      {
        type: "file",
        multiple: true,
        hidden: true,
        ref: file,
        onChange: (e) => {
          const files = [...e.target.files];
          e.target.value = "";
          act.run(() => upload(files));
        }
      }
    ),
    paste && /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "ex-stack", children: [
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
        "textarea",
        {
          "aria-label": role === "course" ? "\u8BFE\u7A0B\u6587\u672C" : "\u6837\u9898\u6587\u672C",
          value: text,
          onChange: (e) => setText(e.target.value),
          autoFocus: true
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
        Btn,
        {
          disabled: !text.trim(),
          onClick: () => act.run(async () => {
            await upload([
              new File(
                [text],
                role === "course" ? "\u8BFE\u7A0B\u6587\u672C.txt" : "\u6837\u9898\u6587\u672C.txt"
              )
            ]);
            setText("");
            setPaste(false);
          }),
          children: "\u4FDD\u5B58\u6587\u672C"
        }
      )
    ] }),
    !rows.length && !paste && /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("p", { children: role === "course" ? "\u5BFC\u5165\u8BFE\u7A0B\u6587\u4EF6\u6216\u7C98\u8D34\u6B63\u6587\uFF0C\u539F\u4EF6\u548C Markdown \u4F1A\u4E00\u5E76\u4FDD\u5B58\u3002" : "\u53EF\u5BFC\u5165\u65E7\u9898\u3001\u622A\u56FE\u6216\u7C98\u8D34\u9898\u76EE\u3002\u9996\u6B21\u4F7F\u7528\u8FD9\u4EFD\u6837\u9898\u51FA\u9898\u65F6\uFF0C\u6A21\u578B\u4F1A\u5206\u6790\u547D\u9898\u89C4\u5219\u5E76\u5B58\u5165\u5F53\u524D\u9879\u76EE\u3002" }),
    rows.map((item) => /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "ex-file", children: [
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
        "button",
        {
          type: "button",
          onClick: () => {
            setView(item.id === view ? "" : item.id);
            setDraft(item.markdown);
          },
          children: item.name
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("small", { children: item.warning || "Markdown \xB7 " + item.markdown.length + " \u5B57" }),
      d?.id === item.id && /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "ex-stack", children: [
        /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("label", { children: [
          "Markdown \u6B63\u6587",
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
            "textarea",
            {
              value: draft,
              onChange: (e) => setDraft(e.target.value)
            }
          )
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "ex-actions", children: [
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
            Btn,
            {
              onClick: () => act.run(
                async () => download(await act.call("original", { id: d.id }))
              ),
              children: "\u4E0B\u8F7D\u539F\u4EF6"
            }
          ),
          isImageName(d.name) && !d.markdown.trim() && !draft.trim() && /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Btn, { onClick: () => act.run(async () => {
            const result = await act.call("recognizeImage", { id: d.id, version: d.version });
            await refresh();
            setDraft(result.markdown);
          }), children: "\u8BC6\u522B\u56FE\u7247\u6587\u5B57" }),
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
            Btn,
            {
              disabled: !draft.trim() || draft === d.markdown,
              onClick: () => act.run(async () => {
                await act.call("revise", {
                  id: d.id,
                  version: d.version,
                  markdown: draft
                });
                await refresh();
              }),
              children: "\u4FDD\u5B58\u65B0\u7248\u672C"
            }
          )
        ] })
      ] })
    ] }, item.id))
  ] });
}
function Composer({ docs, act, finish, model, refresh }) {
  const readable = docs.filter((d) => d.markdown.trim());
  const [chosen, setChosen] = (0, import_react4.useState)(() => readable.map((d) => d.id)), [title, setTitle] = (0, import_react4.useState)("\u8BFE\u7A0B\u968F\u5802\u6D4B\u9A8C"), [omit, setOmit] = (0, import_react4.useState)([]);
  const picked = readable.filter((d) => chosen.includes(d.id));
  const sample = picked.filter((d) => d.role === "sample").map((d) => d.markdown).join("\n");
  const [counts, setCounts] = (0, import_react4.useState)(() => inferCounts(sample));
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  function toggle(d) {
    const next = chosen.includes(d.id) ? chosen.filter((i) => i !== d.id) : [...chosen, d.id];
    setChosen(next);
    if (d.role === "sample")
      setCounts(
        inferCounts(
          readable.filter((s) => s.role === "sample" && next.includes(s.id)).map((s) => s.markdown).join("\n")
        )
      );
  }
  const config = picked.map((d) => ({
    version: d.version,
    ...d.role === "course" ? {
      sections: sections(d.markdown).filter((s) => !omit.includes(d.id + "#" + s.index)).map((s) => s.index)
    } : {}
  }));
  return /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("section", { className: "ex-box ex-stack", children: [
    /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("h2", { children: "\u65B0\u5EFA\u8BD5\u5377" }),
    /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("label", { children: [
      "\u8BD5\u5377\u540D\u79F0",
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
        "input",
        {
          value: title,
          maxLength: 120,
          onChange: (e) => setTitle(e.target.value)
        }
      )
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("details", { children: [
      /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("summary", { children: [
        "\u8BFE\u7A0B\u4E0E\u6837\u9898\u8303\u56F4 \xB7 ",
        picked.filter((d) => d.role === "course").length,
        " \u4EFD\u8BFE\u7A0B \xB7 ",
        picked.filter((d) => d.role === "sample").length,
        " \u4EFD\u6837\u9898"
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { className: "ex-columns", children: ["course", "sample"].map((role) => /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("h3", { children: role === "course" ? "\u8BFE\u7A0B\u8303\u56F4" : "\u8003\u8BD5\u6837\u9898\uFF08\u9009\u586B\uFF09" }),
        role === "sample" && !sample && /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("small", { children: "\u4F7F\u7528\u5185\u7F6E\u9009\u62E9\u9898\u683C\u5F0F" }),
        role === "sample" && docs.filter((d) => d.role === role && !d.markdown.trim()).map((d) => /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "ex-file", children: [
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { children: d.name }),
          isImageName(d.name) ? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Btn, { onClick: () => act.run(async () => {
            const result = await act.call("recognizeImage", { id: d.id, version: d.version });
            await refresh();
            setChosen([...chosen, d.id]);
            setCounts(inferCounts([sample, result.markdown].filter(Boolean).join("\n")));
          }), children: "\u8BC6\u522B\u5E76\u9009\u7528" }) : /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("small", { children: "\u8BF7\u5728\u300C\u77E5\u8BC6\u5E93\u300D\u8865\u5F55 Markdown" })
        ] }, d.id)),
        readable.filter((d) => d.role === role).map((d) => /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("label", { className: "ex-check", children: [
            /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
              "input",
              {
                type: "checkbox",
                checked: chosen.includes(d.id),
                onChange: () => toggle(d)
              }
            ),
            d.name
          ] }),
          chosen.includes(d.id) && (role === "sample" ? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(SamplePreview, { markdown: d.markdown }) : /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("details", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("summary", { children: "\u9009\u62E9\u6BB5\u843D" }),
            /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { className: "ex-sections", children: sections(d.markdown).map((s) => {
              const id = d.id + "#" + s.index;
              return /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("label", { className: "ex-check", children: [
                /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
                  "input",
                  {
                    type: "checkbox",
                    checked: !omit.includes(id),
                    onChange: () => setOmit(
                      omit.includes(id) ? omit.filter((i) => i !== id) : [...omit, id]
                    )
                  }
                ),
                s.title,
                " \xB7 \xA7",
                s.index,
                "\u3000",
                s.text.slice(0, 48)
              ] }, id);
            }) })
          ] }))
        ] }, d.id))
      ] }, role)) })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { className: "ex-counts", children: Object.entries(types).map(([key, label]) => /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("label", { children: [
      label,
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
        "input",
        {
          "aria-label": label + "\u9898\u6570",
          type: "number",
          min: "0",
          max: MAX_PAPER_SIZE,
          value: counts[key],
          onChange: (e) => setCounts({ ...counts, [key]: Number(e.target.value) })
        }
      )
    ] }, key)) }),
    /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "ex-actions", children: [
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
        Btn,
        {
          primary: true,
          disabled: !title.trim() || !config.some((c) => c.sections?.length) || !validCounts(counts),
          onClick: () => act.run(
            async () => finish(
              (await act.call("generate", { config, counts, title })).id
            )
          ),
          children: "\u751F\u6210\u8BD5\u5377"
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("small", { children: [
        total,
        " / ",
        MAX_PAPER_SIZE,
        " \u9898"
      ] }),
      model
    ] })
  ] });
}

// src/worksheet.mjs
var esc = (value) => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
var letter = (i) => String.fromCharCode(65 + i);
var solution = (q) => q.reference || q.answer.map(letter).join("\u3001");
function worksheet(topic, rows, guide = false) {
  const title = guide ? "\u966A\u7EC3\u6307\u5357" : "\u5B66\u5458\u7EC3\u4E60";
  return `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>${title}</title>
<style>@page{size:A4;margin:17mm}body{font:11pt/1.65 system-ui;color:#182439;max-width:176mm;margin:auto;overflow-wrap:anywhere}header{border-bottom:2px solid #2759aa;padding-bottom:10px}h1{font-size:17pt;margin:0}section{break-inside:avoid;border-bottom:1px solid #bccada;padding:4mm 0}p{margin:4px 0;white-space:pre-wrap}b{color:#254f93}footer{margin-top:5mm;font-size:10pt}</style>
<header>WTT \u9898\u5E93\u3000/\u3000${title}<h1>${esc(topic)}</h1>${guide ? "\u5148\u8BA9\u5B66\u5458\u590D\u8FF0\u9898\u610F\uFF0C\u5361\u4F4F\u65F6\u6BCF\u6B21\u53EA\u95EE\u4E00\u53E5\u3002\u6700\u540E\u4E00\u9898\u7559\u7ED9\u5B66\u5458\u72EC\u7ACB\u5B8C\u6210\u3002" : "\u59D3\u540D __________\u3000\u65E5\u671F __________"}</header>
${rows.map((q, i) => `<section><strong>${i + 1}. [${types[q.type]}] ${esc(q.stem)}</strong>
${q.options.map((o, j) => `<p>${letter(j)}. ${esc(o)}</p>`).join("")}
${guide ? `<p><b>\u53C2\u8003\u7B54\u6848\u3000</b>${esc(solution(q))}</p><p>${esc(q.explanation)}</p>
${q.rubric.length ? "<p>\u81EA\u8BC4\u8981\u70B9\u3000" + esc(q.rubric.join("\u3001")) + "</p>" : ""}
<p><b>\u5F15\u5BFC\u63D0\u95EE\u3000</b>${esc(prompts(q).join(" "))}</p>
<p>\u63D0\u793A ____ \u6B21\u3000\u25A1 \u72EC\u7ACB\u7B54\u5BF9\u3000\u25A1 \u63D0\u793A\u540E\u7B54\u5BF9\u3000\u25A1 \u8FD8\u9700\u7EC3\u4E60</p>` : `<p style="height:${q.type === "essay" ? 38 : 13}mm">\u4F5C\u7B54\u3000________________</p>`}</section>`).join("")}
<footer>${guide ? "\u4E0B\u6B21\u7EC3\u4E60\u91CD\u70B9" : "\u6211\u8FD8\u60F3\u95EE"}\u3000__________________________________</footer></html>`;
}

// src/coaching.jsx
var import_jsx_runtime8 = require("react/jsx-runtime");
function download2(plan, qs, guide) {
  const html = worksheet(plan.topic, plan.ids.map((id) => qs.get(id)), guide);
  const url = URL.createObjectURL(new Blob([html], { type: "text/html;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = guide ? "WTT-\u966A\u7EC3\u6307\u5357.html" : "WTT-\u5B66\u5458\u7EC3\u4E60.html";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1e4);
}
function Summary({ totals }) {
  return /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("span", { children: [
    "\u72EC\u7ACB\u7B54\u5BF9 ",
    totals.independent,
    "\u3000\xB7\u3000\u63D0\u793A\u540E\u7B54\u5BF9 ",
    totals.assisted,
    "\u3000\xB7\u3000\u5F85\u5DE9\u56FA ",
    totals.missed
  ] });
}
function DailyPanel({ report, qs, state, attempt, act, refresh, bank }) {
  const { daily, weekly, totals } = report;
  if (!daily) return /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("section", { className: "ex-box ex-row", children: [
    /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("strong", { children: "\u5148\u5EFA\u9898\u5E93\uFF0C\u518D\u6309\u8584\u5F31\u70B9\u5B89\u6392\u6BCF\u65E5\u4E13\u9879" }),
    /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Btn, { onClick: bank, children: "\u53BB\u5EFA\u9898\u5E93" })
  ] });
  const count = daily.ids.length;
  const guided = count > 1;
  const base = qs.get(daily.ids.at(-1));
  const current = state.rounds.find((r) => r.id === daily.round);
  const steps = [
    ...daily.example ? [["\u62C6\u89E3\u4F8B\u9898", 3]] : [],
    ...guided ? [["\u5F15\u5BFC\u7EC3\u4E60", 8]] : [],
    ["\u72EC\u7ACB\u68C0\u9A8C", 4]
  ];
  const done = current ? Object.values(current.answers).filter((a) => a.correct != null).length : 0;
  const phase = daily.complete ? steps.length : done >= count - 1 ? steps.length - 1 : daily.example && !done && !current?.help && !Object.keys(current?.answers || {}).length ? 0 : steps.length - 2;
  const activity = totals.independent + totals.assisted + totals.missed;
  return /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "ex-stack", children: [
    /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("section", { className: "ex-desk", children: [
      /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)(Cover, { study: true, children: [
        /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("small", { children: [
          daily.complete ? "\u4ECA\u65E5\u5DF2\u5B8C\u6210" : daily.round ? "\u7EE7\u7EED\u4E0A\u6B21\u4E13\u9879" : "\u4ECA\u65E5\u4E13\u9879",
          "\u3000",
          daily.complete ? "" : "\u7EA6 " + steps.reduce((n, s) => n + s[1], 0) + " \u5206\u949F"
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("h2", { children: daily.topic }),
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("p", { children: current ? "\u5DF2\u5B8C\u6210 " + done + " / " + count + " \u9898" : daily.reason }),
        /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "ex-actions", children: [
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Btn, { primary: true, onClick: () => attempt("daily"), children: daily.complete ? "\u67E5\u770B\u4ECA\u65E5\u7ED3\u679C" : daily.round ? "\u7EE7\u7EED\u4E13\u9879" : "\u5F00\u59CB\u4E13\u9879" }),
          !current && !daily.example && /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("button", { type: "button", className: "ex-cover-link", onClick: () => act.run(async () => {
            await act.call("bankVariant", { q: base.id, type: base.type });
            await refresh();
          }), children: "AI \u8865\u4E00\u9053\u540C\u8003\u70B9\u9898" })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("aside", { className: "ex-rail", children: [
        /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "ex-row", children: [
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("strong", { children: "\u7EC3\u4E60\u5B89\u6392" }),
          /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("small", { children: [
            count,
            " \u9053\u7EC3\u4E60"
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("ol", { className: "ex-path", children: steps.map(([label, minutes], i) => /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("li", { "aria-current": phase === i ? "step" : void 0, className: i < phase ? "is-done" : "", children: [
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("i", { "aria-hidden": "true", children: i < phase ? "\u2713" : "" }),
          label,
          /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("small", { children: [
            minutes,
            " \u5206\u949F"
          ] })
        ] }, label)) }),
        !daily.example && /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("small", { children: "\u540C\u8003\u70B9\u9898\u91CF\u6709\u9650\uFF0C\u5DF2\u7F29\u77ED\u672C\u6B21\u7EC3\u4E60\u3002" })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "ex-desk-tools", children: [
      activity > 0 && /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "ex-actions ex-totals", children: [
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("b", { children: "\u8FD1 7 \u5929" }),
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Summary, { totals })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("details", { className: "ex-print", children: [
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("summary", { children: "\u5BFC\u51FA A4 \u7EC3\u4E60" }),
        /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "ex-actions", children: [
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Btn, { onClick: () => download2(daily, qs, false), children: "\u5B66\u5458\u5377" }),
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Btn, { onClick: () => download2(daily, qs, true), children: "\u966A\u7EC3\u6307\u5357" }),
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("small", { children: "\u4E0B\u8F7D\u540E\u7528\u6D4F\u89C8\u5668\u6253\u5F00\u5E76\u6253\u5370" })
        ] })
      ] })
    ] }),
    weekly && /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "ex-history ex-week", children: [
      /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("b", { children: weekly.topic }),
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("small", { children: weekly.reason })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Btn, { onClick: () => attempt("weekly"), children: weekly.complete ? "\u67E5\u770B\u6BCF\u5468\u5C0F\u6D4B" : weekly.round ? "\u7EE7\u7EED\u6BCF\u5468\u5C0F\u6D4B" : "\u6BCF\u5468\u5C0F\u6D4B \xB7 " + weekly.ids.length + " \u9898" })
    ] })
  ] });
}
function Example({ q, act, next }) {
  return /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("section", { className: "ex-box ex-question", children: [
    /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("strong", { className: "ex-kicker", children: "\u62C6\u89E3\u4F8B\u9898\u3000\xB7\u30003 \u5206\u949F\u3000\xB7\u3000\u4E0D\u8BA1\u5206" }),
    /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("h2", { children: q.stem }),
    /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("div", { children: q.options.map((o, i) => /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("p", { children: [
      String.fromCharCode(65 + i),
      ". ",
      o
    ] }, i)) }),
    /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "ex-coach-note", children: [
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("b", { children: "\u5148\u8BFB\u9898" }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("p", { children: prompts(q)[0] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("details", { className: "ex-example", children: [
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("summary", { children: "\u770B\u89E3\u9898\u601D\u8DEF" }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "ex-stack", children: [
        /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("b", { children: [
          "\u627E\u6761\u4EF6 \xB7 ",
          q.topic
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(CourseMarkdown, { text: q.quote }),
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("b", { children: "\u63A8\u5BFC\u7B54\u6848" }),
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(CourseMarkdown, { text: q.explanation }),
        /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("p", { children: [
          "\u6838\u5BF9\u7B54\u6848\u3000",
          solution(q)
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Source, { q, act }),
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(FollowUp, { q, act })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Btn, { primary: true, onClick: next, children: "\u5F00\u59CB\u5F15\u5BFC\u7EC3\u4E60" })
  ] });
}
function LessonResult({ round, qs, act, refresh, enter, back }) {
  const totals = outcomes(Object.values(round.answers));
  const weak = round.ids.filter((id) => !round.answers[id].correct || round.answers[id].hints);
  const target = qs.get(weak[0] || round.ids.at(-1));
  const answer = round.answers[target.id];
  const nextStep = target.type === "multi" && !answer.correct ? target.answer.some((i) => !answer.value.includes(i)) ? "\u9010\u9879\u6838\u5BF9\uFF0C\u9009\u5B8C\u540E\u518D\u68C0\u67E5\u6709\u6CA1\u6709\u6F0F\u9009\u3002" : "\u7ED9\u6BCF\u4E2A\u9009\u9879\u627E\u4F9D\u636E\uFF0C\u6392\u9664\u6CA1\u6709\u652F\u6301\u7684\u9009\u9879\u3002" : "\u8BD5\u7740\u4E0D\u770B\u63D0\u793A\u8BF4\u51FA\u7406\u7531\u3002";
  return /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "ex-stack", children: [
    /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Summary, { totals }),
    /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("div", { className: "ex-coach-note", children: weak.length ? "\u4E0B\u6B21\u91CD\u70B9\u7EC3\u300C" + target.topic + "\u300D\uFF0C" + nextStep : "\u672C\u8F6E\u5168\u90E8\u72EC\u7ACB\u7B54\u5BF9\uFF0C\u4E0B\u6B21\u5230\u671F\u518D\u590D\u4E60\u3002" }),
    /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "ex-actions", children: [
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Btn, { primary: true, onClick: back, children: "\u8FD4\u56DE\u5B66\u4E60" }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Btn, { onClick: () => act.run(async () => {
        const result = await act.call("practiceVariant", { q: target.id, type: target.type });
        const s = await refresh();
        enter(s.rounds.find((r) => r.id === result.round));
      }), children: "AI \u6362\u4E00\u9053\u540C\u8003\u70B9\u9898" })
    ] })
  ] });
}

// src/mistakes.jsx
var import_react5 = require("react");
var import_jsx_runtime9 = require("react/jsx-runtime");
var letters2 = (values) => values.map((i) => String.fromCharCode(65 + i)).join("\u3001");
function LastError({ q, rounds, act }) {
  let last;
  for (const r of rounds) {
    const answer = r.answers[q.id];
    if (answer?.correct === false && answer.seq > (last?.seq ?? -1))
      last = { ...answer, round: r.id };
  }
  if (!last) return null;
  const essay = q.type === "essay";
  return /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "ex-correction", children: [
    !essay && q.options.map((text, i) => /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { children: [
      letters2([i]),
      "\uFF0E",
      text
    ] }, i)),
    /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "ex-comparison", children: [
      /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("small", { children: "\u4E0A\u6B21\u9519\u7B54" }),
        essay ? last.value : letters2(last.value)
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("small", { children: essay ? "\u53C2\u8003\u7B54\u6848" : "\u6B63\u786E\u7B54\u6848" }),
        essay ? q.reference : letters2(q.answer)
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("p", { children: q.explanation }),
    /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Source, { q, act }),
    /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(FollowUp, { q, round: last.round, act })
  ] });
}
function Mistakes({ state, qs, act, start, enter, back }) {
  const all = state.mistakes;
  const pendingIds = new Set(all.filter((m) => m.pending).map((m) => m.id));
  const pending = pendingIds.size;
  const solved = all.length - pending;
  const [todo, setTodo] = (0, import_react5.useState)(pending > 0);
  const [search, setSearch] = (0, import_react5.useState)("");
  const [page, setPage] = (0, import_react5.useState)(0);
  const [open, setOpen] = (0, import_react5.useState)(null);
  const list = (0, import_react5.useRef)(null);
  const query = search.trim().toLowerCase();
  const matches = all.filter((m) => m.pending === todo && qs.has(m.id) && (!query || (qs.get(m.id).stem + " " + m.topic).toLowerCase().includes(query)));
  const pages = Math.ceil(matches.length / RETRY_SIZE);
  const offset = page * RETRY_SIZE;
  const group = state.rounds.find((r) => r.mode === "retry" && r.title === RETRY_TITLE && r.ids.some((id) => r.answers[id]?.correct == null) && r.ids.every((id) => r.answers[id]?.correct != null || pendingIds.has(id)));
  const remaining = group?.ids.filter((id) => group.answers[id]?.correct == null).length;
  function show(n) {
    setOpen(null);
    setPage(n);
  }
  function turn(n) {
    show(n);
    requestAnimationFrame(() => {
      list.current?.focus({ preventScroll: true });
      list.current?.scrollIntoView({ block: "start" });
    });
  }
  return /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("section", { className: "ex-mistakes", children: [
    /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "ex-retry-banner", children: [
      /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("svg", { viewBox: "0 0 112 96", fill: "none", "aria-hidden": "true", children: [
        /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("g", { transform: "rotate(-13 50 53)", children: [
          /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("rect", { x: "13", y: "15", width: "64", height: "69", rx: "8", fill: "#89b4ff" }),
          /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("path", { d: "M24 28l9 9m0-9-9 9", stroke: "#254da4", strokeWidth: "4", strokeLinecap: "round" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("g", { transform: "rotate(9 62 48)", children: [
          /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("rect", { x: "34", y: "11", width: "61", height: "75", rx: "7", fill: "#e5efff" }),
          /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("rect", { x: "34", y: "7", width: "61", height: "75", rx: "7", fill: "#fff" }),
          /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("path", { d: "M46 24h26", stroke: "#2455ca", strokeWidth: "5", strokeLinecap: "round" }),
          /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("path", { d: "M46 37h37M46 47h21M46 57h14", stroke: "#b6ccef", strokeWidth: "4", strokeLinecap: "round" }),
          /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("path", { d: "M78 7v21l5-4 5 4V7", fill: "#f7bc58" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("circle", { cx: "84", cy: "68", r: "21", fill: "#137965", stroke: "#d5ffef", strokeWidth: "3" }),
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("path", { d: "M74 68l7 7 13-15", stroke: "#fff", strokeWidth: "4", strokeLinecap: "round", strokeLinejoin: "round" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("h2", { children: group ? "\u7EE7\u7EED\u4E0A\u6B21\u7684\u9519\u9898\u7EC3\u4E60" : pending ? pending + " \u9053\u9519\u9898\u5F85\u8BA2\u6B63" : solved ? "\u9519\u9898\u5DF2\u5168\u90E8\u8BA2\u6B63" : "\u8FD8\u6CA1\u6709\u9519\u9898" }),
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("p", { children: group ? "\u5DF2\u5B8C\u6210 " + (group.ids.length - remaining) + " / " + group.ids.length + " \u9898" : pending > RETRY_SIZE ? "\u4F18\u5148\u7EC3\u4E60\u51FA\u9519\u6B21\u6570\u6700\u591A\u7684\u9898\u76EE" : pending ? "\u72EC\u7ACB\u7B54\u5BF9\u540E\u79FB\u5165\u300C\u5DF2\u8BA2\u6B63\u300D" : solved ? "\u53EF\u4EE5\u56DE\u770B\u4E0A\u6B21\u7684\u4F5C\u7B54\u548C\u89E3\u6790" : "\u7B54\u9519\u7684\u9898\u76EE\u4F1A\u81EA\u52A8\u6536\u5F55\u5230\u8FD9\u91CC" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Btn, { primary: true, onClick: () => group ? enter(group) : pending ? start(true) : back(), children: group ? "\u7EE7\u7EED\u7EC3\u4E60" : pending ? "\u91CD\u7EC3 " + Math.min(pending, RETRY_SIZE) + " \u9898" : "\u8FD4\u56DE\u8003\u8BD5\u9996\u9875" })
    ] }),
    !!all.length && /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { ref: list, tabIndex: -1, className: "ex-error-list", "aria-label": "\u9519\u9898\u5217\u8868", role: "region", children: [
      /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "ex-error-tools", children: [
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { role: "group", "aria-label": "\u8BA2\u6B63\u72B6\u6001", children: [true, false].map((v) => /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(
          "button",
          {
            type: "button",
            "aria-pressed": todo === v,
            onClick: () => {
              setTodo(v);
              setSearch("");
              show(0);
            },
            children: [
              v ? "\u5F85\u8BA2\u6B63" : "\u5DF2\u8BA2\u6B63",
              " ",
              /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { children: v ? pending : solved })
            ]
          },
          String(v)
        )) }),
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
          "input",
          {
            type: "search",
            "aria-label": "\u641C\u7D22\u9898\u5E72\u6216\u77E5\u8BC6\u70B9",
            placeholder: "\u641C\u7D22\u9898\u5E72\u6216\u77E5\u8BC6\u70B9",
            value: search,
            onChange: (e) => {
              setSearch(e.target.value);
              show(0);
            }
          }
        )
      ] }),
      !matches.length && /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("p", { role: "status", children: query ? "\u6CA1\u6709\u5339\u914D\u7684\u9898\u76EE" : todo ? "\u6682\u65E0\u5F85\u8BA2\u6B63\u7684\u9898\u76EE" : "\u8FD8\u6CA1\u6709\u5DF2\u8BA2\u6B63\u7684\u9898\u76EE" }),
      matches.slice(offset, offset + RETRY_SIZE).map((m) => {
        const q = qs.get(m.id);
        const expanded = m.id === open;
        return /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("article", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(
            "button",
            {
              type: "button",
              className: "ex-error-item",
              "aria-expanded": expanded,
              onClick: (e) => {
                setOpen(expanded ? null : m.id);
                const el = e.currentTarget;
                if (!expanded) requestAnimationFrame(() => {
                  const article = el.closest("article");
                  const panel2 = el.closest(".wtt-exam");
                  if (article && panel2 && article.getBoundingClientRect().bottom > panel2.getBoundingClientRect().bottom)
                    el.scrollIntoView({ block: "start" });
                  else el.scrollIntoView({ block: "nearest" });
                });
              },
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("span", { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("strong", { children: q.stem }),
                  /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("small", { children: [
                    types[q.type],
                    "\u9898",
                    /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { children: m.topic || "\u672A\u5206\u7C7B" }),
                    "\u9519 ",
                    m.errors,
                    " \u6B21"
                  ] })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { className: "ex-see-error", children: expanded ? "\u6536\u8D77" : "\u770B\u89E3\u6790" }),
                /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("svg", { "aria-hidden": "true", width: "20", height: "20", viewBox: "0 0 20 20", fill: "none", children: /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("path", { d: "M5 8l5 5 5-5", stroke: "currentColor", strokeWidth: "1.7", strokeLinecap: "round", strokeLinejoin: "round" }) })
              ]
            }
          ),
          expanded && /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(LastError, { q, rounds: state.rounds, act })
        ] }, m.id);
      }),
      pages > 1 && /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "ex-error-pager", children: [
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Btn, { disabled: !page, onClick: () => turn(page - 1), children: "\u4E0A\u4E00\u9875" }),
        /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("small", { role: "status", children: [
          "\u7B2C ",
          page + 1,
          " / ",
          pages,
          " \u9875"
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Btn, { disabled: page + 1 >= pages, onClick: () => turn(page + 1), children: "\u4E0B\u4E00\u9875" })
      ] }),
      todo && !query && pending > RETRY_SIZE && /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("button", { className: "ex-link ex-all-retry", type: "button", onClick: () => start(false), children: [
        "\u91CD\u7EC3\u5168\u90E8 ",
        pending,
        " \u9898"
      ] })
    ] })
  ] });
}

// src/projects.jsx
var import_react6 = require("react");
var import_jsx_runtime10 = require("react/jsx-runtime");
function Projects({ projects, deleted, current, onOpen, onRename, onCreate, onRemove, onRestore }) {
  const [query, setQuery] = (0, import_react6.useState)(""), [editing, setEditing] = (0, import_react6.useState)(""), [name2, setName] = (0, import_react6.useState)("");
  const [archived, showArchived] = (0, import_react6.useState)(false);
  const [removing, setRemoving] = (0, import_react6.useState)(null);
  const [purge, setPurge] = (0, import_react6.useState)(false);
  function confirmRemoval(project) {
    setEditing("");
    setRemoving(project);
    setPurge(archived);
  }
  const rows = (archived ? deleted : projects).filter(
    (p) => p.name.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())
  );
  return /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("section", { className: "ex-box ex-stack", children: [
    /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "ex-row", children: [
      /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("h2", { children: "\u8003\u8BD5\u9879\u76EE" }),
      /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Btn, { primary: true, onClick: onCreate, children: "\u65B0\u5EFA\u9879\u76EE" })
    ] }),
    !!(deleted.length || archived) && /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "ex-switch", role: "group", "aria-label": "\u9879\u76EE\u72B6\u6001", children: [[false, "\u4F7F\u7528\u4E2D"], [true, "\u5DF2\u5220\u9664\u9879\u76EE"]].map(([value, label]) => /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(
      "button",
      {
        "aria-pressed": archived === value,
        onClick: () => {
          showArchived(value);
          setRemoving(null);
          setEditing("");
          setQuery("");
        },
        children: [
          label,
          " \xB7 ",
          value ? deleted.length : projects.length
        ]
      },
      label
    )) }),
    /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
      "input",
      {
        type: "search",
        "aria-label": "\u641C\u7D22\u9879\u76EE",
        placeholder: "\u641C\u7D22\u9879\u76EE",
        value: query,
        onChange: (e) => setQuery(e.target.value)
      }
    ),
    rows.map((p) => /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "ex-row", children: [
      /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { children: [
        editing === p.id ? /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("label", { children: [
          "\u65B0\u9879\u76EE\u540D\u79F0",
          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
            "input",
            {
              maxLength: 120,
              autoFocus: true,
              value: name2,
              onChange: (e) => setName(e.target.value)
            }
          )
        ] }) : /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("b", { children: p.name }),
        /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("small", { children: [
          p.files,
          " \u4EFD\u6750\u6599 \xB7 ",
          p.papers,
          " \u5957\u8BD5\u5377",
          p.id === current ? " \xB7 \u5F53\u524D\u9879\u76EE" : ""
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "ex-actions", children: removing?.id === p.id ? null : archived ? /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(import_jsx_runtime10.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Btn, { onClick: () => onRestore(p.id), children: "\u6062\u590D\u9879\u76EE" }),
        /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Btn, { onClick: () => confirmRemoval(p), children: "\u5F7B\u5E95\u5220\u9664" })
      ] }) : editing === p.id ? /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(import_jsx_runtime10.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Btn, { onClick: () => setEditing(""), children: "\u53D6\u6D88" }),
        /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
          Btn,
          {
            primary: true,
            disabled: !name2.trim(),
            onClick: () => onRename(p.id, name2, () => setEditing("")),
            children: "\u4FDD\u5B58\u540D\u79F0"
          }
        )
      ] }) : /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(import_jsx_runtime10.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
          Btn,
          {
            onClick: () => {
              setEditing(p.id);
              setName(p.name);
            },
            children: "\u91CD\u547D\u540D"
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Btn, { onClick: () => onOpen(p.id), children: "\u6253\u5F00\u9879\u76EE" }),
        /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Btn, { onClick: () => confirmRemoval(p), children: "\u5220\u9664\u9879\u76EE" })
      ] }) }),
      removing?.id === p.id && /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("section", { className: "ex-inset ex-stack ex-delete", "aria-label": "\u786E\u8BA4\u5220\u9664\u9879\u76EE", children: [
        /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("h3", { children: [
          "\u5220\u9664\u300C",
          p.name,
          "\u300D\uFF1F"
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("small", { children: [
          p.files,
          " \u4EFD\u6750\u6599 \xB7 ",
          p.questions,
          " \u9053\u9898 \xB7 ",
          p.papers,
          " \u5957\u8BD5\u5377"
        ] }),
        !archived && /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("label", { className: "ex-check", children: [
          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
            "input",
            {
              type: "checkbox",
              checked: purge,
              onChange: (e) => setPurge(e.target.checked)
            }
          ),
          "\u540C\u65F6\u6C38\u4E45\u6E05\u7A7A\u63D2\u4EF6\u5185\u5168\u90E8\u6570\u636E"
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("p", { children: [
          purge ? "\u63D2\u4EF6\u5185\u7684\u539F\u4EF6\u526F\u672C\u3001\u5168\u90E8 Markdown \u7248\u672C\u3001\u9898\u5E93\u3001\u8BD5\u5377\u548C\u4F5C\u7B54\u8BB0\u5F55\u5C06\u6C38\u4E45\u5220\u9664\uFF0C\u65E0\u6CD5\u6062\u590D\u3002" : "\u9879\u76EE\u5C06\u79FB\u5165\u300C\u5DF2\u5220\u9664\u9879\u76EE\u300D\uFF0C\u53EF\u6062\u590D\u5168\u90E8\u5185\u5BB9\u3002",
          " \u78C1\u76D8\u4E0A\u7684\u6E90\u6587\u4EF6\u4FDD\u7559\u5728\u539F\u4F4D\u7F6E\u3002"
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "ex-actions", children: [
          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Btn, { autoFocus: true, onClick: () => setRemoving(null), children: "\u53D6\u6D88" }),
          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Btn, { className: purge ? "ex-danger" : void 0, onClick: () => onRemove({
            course: p.id,
            name: removing.name,
            archived,
            mode: purge ? "purge" : "keep"
          }, () => setRemoving(null)), children: purge ? "\u786E\u8BA4\u6C38\u4E45\u5220\u9664" : "\u79FB\u5165\u5DF2\u5220\u9664\u9879\u76EE" })
        ] })
      ] })
    ] }, p.id)),
    !rows.length && /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("p", { children: "\u6CA1\u6709\u5339\u914D\u7684\u9879\u76EE\u3002" })
  ] });
}
function CopyMaterials({ projects, current, act, onDone }) {
  const [from, setFrom] = (0, import_react6.useState)(""), [files, setFiles] = (0, import_react6.useState)([]), [selected, setSelected] = (0, import_react6.useState)([]);
  async function read(id) {
    setFrom(id);
    setFiles([]);
    setSelected([]);
    if (id) setFiles((await act.call("projectFiles", { from: id })).files);
  }
  return /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("section", { className: "ex-box ex-stack", children: [
    /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("h2", { children: "\u4ECE\u5176\u4ED6\u9879\u76EE\u590D\u7528\u6750\u6599" }),
    /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("label", { children: [
      "\u6765\u6E90\u9879\u76EE",
      /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(
        "select",
        {
          value: from,
          onChange: (e) => act.run(() => read(e.target.value)),
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("option", { value: "", children: "\u9009\u62E9\u9879\u76EE" }),
            projects.filter((p) => p.id !== current).map((p) => /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("option", { value: p.id, children: p.name }, p.id))
          ]
        }
      )
    ] }),
    from && !files.length && /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("small", { children: "\u8FD9\u4E2A\u9879\u76EE\u8FD8\u6CA1\u6709\u53EF\u590D\u5236\u7684\u6750\u6599\u3002" }),
    files.map((f) => /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("label", { className: "ex-check", children: [
      /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
        "input",
        {
          type: "checkbox",
          checked: selected.includes(f.version),
          onChange: (e) => setSelected(
            e.target.checked ? [...selected, f.version] : selected.filter((v) => v !== f.version)
          )
        }
      ),
      f.name,
      " \xB7 ",
      f.role === "course" ? "\u8BFE\u7A0B\u8D44\u6599" : "\u6837\u9898\u683C\u5F0F"
    ] }, f.version)),
    /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "ex-actions", children: [
      /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Btn, { onClick: () => onDone(false), children: "\u53D6\u6D88" }),
      /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
        Btn,
        {
          primary: true,
          disabled: !selected.length,
          onClick: () => act.run(async () => {
            await act.call("copyFiles", { from, versions: selected });
            await onDone(true);
          }),
          children: "\u590D\u5236\u5230\u5F53\u524D\u9879\u76EE"
        }
      )
    ] })
  ] });
}
function ReusePaper({ paper, questions, act, finish, cancel, model }) {
  const [mode, setMode] = (0, import_react6.useState)("existing"), [title, setTitle] = (0, import_react6.useState)(paper.title.slice(0, 110) + " \xB7 B\u5377"), [ids, setIds] = (0, import_react6.useState)(paper.ids);
  const [counts, setCounts] = (0, import_react6.useState)(
    () => Object.fromEntries(
      Object.keys(types).map((t) => [
        t,
        paper.ids.filter((id) => questions.get(id)?.type === t).length
      ])
    )
  );
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  return /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("section", { className: "ex-box ex-stack", children: [
    /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("h2", { children: "\u590D\u7528\u8BD5\u5377" }),
    /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("small", { children: [
      "\u6765\u6E90\u5377 \xB7 ",
      paper.title
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("label", { children: [
      "\u65B0\u5377\u540D\u79F0",
      /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
        "input",
        {
          value: title,
          maxLength: 120,
          onChange: (e) => setTitle(e.target.value)
        }
      )
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "ex-actions", children: [
      ["existing", "\u9009\u539F\u9898\u53E6\u5B58"],
      ["fresh", "\u540C\u6750\u6599\u51FA\u65B0\u9898"]
    ].map(([id, label]) => /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("label", { className: "ex-check", children: [
      /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
        "input",
        {
          type: "radio",
          name: "reuse-mode",
          checked: mode === id,
          onChange: () => setMode(id)
        }
      ),
      label
    ] }, id)) }),
    mode === "existing" ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { children: paper.ids.map((id, i) => /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("label", { className: "ex-check", children: [
      /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
        "input",
        {
          type: "checkbox",
          checked: ids.includes(id),
          onChange: (e) => setIds(
            e.target.checked ? [...ids, id] : ids.filter((x) => x !== id)
          )
        }
      ),
      i + 1,
      ". ",
      questions.get(id)?.stem
    ] }, id)) }) : /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(import_jsx_runtime10.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("small", { children: "\u6CBF\u7528\u539F\u5377\u9009\u7528\u7684\u6750\u6599\u7248\u672C\u4E0E\u6BB5\u843D\u3002" }),
      /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "ex-counts", children: Object.entries(types).map(([type, label]) => /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("label", { children: [
        label,
        /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
          "input",
          {
            type: "number",
            min: "0",
            max: MAX_PAPER_SIZE,
            "aria-label": label + "\u9898\u6570",
            value: counts[type],
            onChange: (e) => setCounts({ ...counts, [type]: Number(e.target.value) })
          }
        )
      ] }, type)) }),
      /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("small", { children: [
        total,
        " / ",
        MAX_PAPER_SIZE,
        " \u9898"
      ] }),
      model
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "ex-actions", children: [
      /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Btn, { onClick: cancel, children: "\u8FD4\u56DE\u8BD5\u5377" }),
      /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
        Btn,
        {
          primary: true,
          disabled: !title.trim() || (mode === "existing" ? !ids.length : !validCounts(counts)),
          onClick: () => act.run(
            async () => finish(
              (await act.call("reusePaper", {
                paper: paper.id,
                title,
                mode,
                ids,
                counts
              })).id
            )
          ),
          children: mode === "existing" ? "\u53E6\u5B58\u9009\u4E2D\u9898\u76EE" : "\u751F\u6210\u65B0\u5377"
        }
      )
    ] })
  ] });
}

// src/model-control.jsx
var import_react7 = __toESM(require("react"), 1);
var import_jsx_runtime11 = require("react/jsx-runtime");
var slot = "conversation.input.model";
var noop = () => () => {
};
var useDraftProjection = (_key, select) => select(void 0);
function ModelControl({ ctx, useMobile, useDocumentPortal, selection, defaultModel, choose, load }) {
  const Menu = (0, import_react7.useSyncExternalStore)(
    (fn) => ctx.slots.subscribe(slot, fn),
    () => ctx.slots.entriesOfSlot(slot)[0]?.component ?? null
  );
  (0, import_react7.useSyncExternalStore)(
    (fn) => ctx.locale.subscribe(fn),
    () => ctx.locale.getSnapshot()
  );
  const t = (0, import_react7.useMemo)(() => ctx.locale.bind("model"), [ctx]);
  const [catalog, setCatalog] = (0, import_react7.useState)(null), [error, setError] = (0, import_react7.useState)("");
  const reload = (0, import_react7.useCallback)(async () => {
    try {
      setCatalog(await load());
      setError("");
    } catch (e) {
      setError(e.message);
    }
  }, []);
  (0, import_react7.useEffect)(() => {
    reload();
  }, [reload]);
  const current = selection ?? catalog?.default ?? null;
  const directory = (0, import_react7.useMemo)(() => {
    const groups = catalog?.groups ?? [];
    const snap = {
      current,
      routable: catalog ? !!groups.find((g) => g.id === current?.provider)?.models.some((m) => m.id === current?.model) : null,
      groups,
      failures: catalog?.failures ?? [],
      status: error ? "error" : catalog ? "ready" : "loading",
      error: error || null,
      pending: null
    };
    return { subscribe: noop, getSnapshot: () => snap };
  }, [current, catalog, error]);
  return /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "ex-actions", children: [
    Menu ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
      Menu,
      {
        available: true,
        locked: false,
        directory,
        useProjection: useDraftProjection,
        useMobile,
        useDocumentPortal,
        load: reload,
        select: async (value) => {
          choose(value);
          return { ok: true };
        },
        t,
        resolveText: (x) => ctx.locale.resolveText(x),
        renderSlot: (_, __, opts) => opts?.fallback ?? null
      }
    ) : /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("small", { children: selection?.model || defaultModel || "\u9700\u914D\u7F6E DSH \u9ED8\u8BA4\u6587\u672C\u6A21\u578B" }),
    selection && /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("button", { type: "button", className: "ex-link", onClick: () => choose(null), children: "\u8DDF\u968F\u9ED8\u8BA4\u6A21\u578B" }),
    error && /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("small", { children: error })
  ] });
}

// package.json
var package_default = {
  name: "@wtt/dsh-course-exam",
  version: "0.14.0",
  private: true,
  description: "\u628A\u8BB2\u4E49\u548C\u53EF\u9009\u6837\u9898\u505A\u6210\u9898\u5E93\uFF0C\u6309\u9700\u62BD\u5377\u3001\u7EED\u8003\u3001\u590D\u4E60\u9519\u9898\u3002\u5BF9\u7167\u539F\u6587\u770B AI \u8BB2\u89E3\uFF0C\u5207\u6362\u8BB2\u6CD5\u3001\u56DE\u770B\u65E7\u7248\uFF0C\u4E5F\u80FD\u56F4\u7ED5\u5355\u9898\u7EE7\u7EED\u8FFD\u95EE\u3002",
  type: "module",
  engines: {
    node: ">=24",
    dsh: ">=0.2.1-rc.5"
  },
  exports: {
    ".": "./dist/host.mjs",
    "./client": "./dist/client.js",
    "./icon": "./src/wattter-agent.png",
    "./locale/*.json": "./locale/*.json"
  },
  files: [
    "dist",
    "cordis.patch.yml",
    "README.md",
    "src/wattter-agent.png",
    "locale",
    "examples/FDE",
    "docs/screenshots",
    "screenshots.json"
  ],
  dsh: {
    bundle: {
      patch: "./cordis.patch.yml"
    },
    client: {
      platform: "web",
      inject: [
        "@deepseek-ai/dsh-client-ui-layout",
        "@deepseek-ai/dsh-client-ui-sidebar"
      ]
    }
  },
  scripts: {
    build: "node scripts/build.mjs",
    test: "node --test test/*.test.mjs"
  },
  devDependencies: {
    esbuild: "0.25.12"
  },
  repository: {
    type: "git",
    url: "https://github.com/WaterDJiang/wtt-dsh-plugin.git",
    directory: "plugins/dsh-course-exam"
  },
  homepage: "https://github.com/WaterDJiang/wtt-dsh-plugin/tree/main/plugins/dsh-course-exam",
  keywords: [
    "dsh-plugin",
    "question-bank",
    "exam-prep",
    "courseware",
    "\u9898\u5E93",
    "\u7EC4\u5377",
    "\u9519\u9898\u96C6",
    "\u77E5\u8BC6\u70B9\u5F3A\u5316",
    "FDE"
  ]
};

// src/wattter-agent.png
var wattter_agent_default = "data:image/png;base64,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";

// src/client.jsx
var import_jsx_runtime12 = require("react/jsx-runtime");
var panel = "wtt-course-exam";
var displayName = "WTT \u9898\u5E93";
var tabs = ["\u5B66\u4E60", "\u8003\u8BD5", "\u9898\u5E93", "\u77E5\u8BC6\u5E93"];
var pct = (n, d) => d ? Math.round(100 * n / d) + "%\uFF08" + n + "/" + d + "\uFF09" : "\u5C1A\u672A\u7EC3\u4E60";
async function api(action, fields = {}, onProgress, signal) {
  const r = await fetch(new URL("api/wtt-course-exam", document.baseURI), {
    method: "POST",
    signal,
    headers: {
      "content-type": "application/json",
      "x-wtt-exam": "1",
      accept: onProgress ? "application/x-ndjson" : "application/json"
    },
    body: JSON.stringify({ ...fields, action })
  });
  if (onProgress && r.headers.get("content-type")?.includes("application/x-ndjson")) {
    const reader = r.body.pipeThrough(new TextDecoderStream()).getReader();
    let buffer = "";
    for (; ; ) {
      const { value, done } = await reader.read();
      if (done) throw Error("\u751F\u6210\u8FDE\u63A5\u4E2D\u65AD\uFF0C\u8BF7\u67E5\u770B\u8BD5\u5377\u5217\u8868\u540E\u91CD\u8BD5");
      const lines = (buffer + value).split("\n");
      buffer = lines.pop();
      for (const line of lines) {
        const event = JSON.parse(line);
        if (event.error) throw Error(event.error);
        if (event.result) return event.result;
        onProgress(`${action === "fillBank" ? "\u6B63\u5728\u6269\u5145\u9898\u5E93" : "\u6B63\u5728\u751F\u6210\u8BD5\u5377"}\u3000${event.completed} / ${event.total} \u9898`);
      }
    }
  }
  const data = await r.json();
  if (!r.ok) throw Error(data.error || "\u8BF7\u6C42\u5931\u8D25");
  return data;
}
function Brand() {
  return /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("img", { src: wattter_agent_default, width: 18, height: 18, alt: "", draggable: false });
}
function App({ ctx, useMobile, useDocumentPortal, botTarget }) {
  const [catalog, setCatalog] = (0, import_react8.useState)({ courses: [], deleted: [], model: "" }), [course, setCourse] = (0, import_react8.useState)(""), [state, S] = (0, import_react8.useState)(null), [tab, T] = (0, import_react8.useState)("\u8003\u8BD5"), [studyView, setStudyView] = (0, import_react8.useState)("\u5B66\u4E60\u5730\u56FE"), [examView, setExamView] = (0, import_react8.useState)("\u5F00\u59CB"), [reviewView, setReviewView] = (0, import_react8.useState)("\u9519\u9898\u96C6"), [materialRole, setMaterialRole] = (0, import_react8.useState)("course"), [page, P] = (0, import_react8.useState)("home"), [paperId, F] = (0, import_react8.useState)(""), [rid, R] = (0, import_react8.useState)(""), [pos, I] = (0, import_react8.useState)(0);
  const [error, E] = (0, import_react8.useState)(""), [busy, B] = (0, import_react8.useState)(false), [name2, N] = (0, import_react8.useState)(""), [creating, C] = (0, import_react8.useState)(false);
  const [generationStatus, setGenerationStatus] = (0, import_react8.useState)("");
  const [searchPaper, setSearchPaper] = (0, import_react8.useState)("");
  const [selection, chooseModel] = (0, import_react8.useState)(() => {
    try {
      return JSON.parse(localStorage.getItem("wtt-exam-model") || "null");
    } catch {
      return null;
    }
  });
  const lock = (0, import_react8.useRef)(false);
  const panelRef = (0, import_react8.useRef)(null);
  const focused = ["quiz", "example", "result"].includes(page);
  const [reviewing, setReviewing] = (0, import_react8.useState)(false);
  (0, import_react8.useEffect)(() => {
    panelRef.current?.scrollTo(0, 0);
  }, [page, tab, examView, studyView, reviewView, rid, pos, course]);
  const run = async (fn) => {
    if (lock.current) return;
    lock.current = true;
    B(true);
    E("");
    try {
      await fn();
    } catch (e) {
      E(e.message);
    } finally {
      lock.current = false;
      B(false);
      setGenerationStatus("");
    }
  };
  const call = (action, fields = {}, signal) => {
    const generating = ["generate", "fillBank", "bankVariant", "practiceVariant"].includes(action) || action === "reusePaper" && fields.mode === "fresh";
    if ((generating || ["explanationHistory", "explainTopic", "dialogue", "followUp", "daily", "weekly", "hint", "topicPractice"].includes(action) || action === "drawBank" && fields.startNow) && state?.hostVersion !== package_default.version)
      throw Error("\u684C\u9762\u51FA\u9898\u670D\u52A1\u4ECD\u5728\u8FD0\u884C\u65E7\u7248\u3002\u8BF7\u5B8C\u5168\u9000\u51FA DSH \u540E\u91CD\u65B0\u6253\u5F00\uFF0C\u518D\u751F\u6210\u8BD5\u5377\u3002");
    const large = generating && Object.values(fields.counts ?? {}).reduce((a, b) => a + b, 0) > MODEL_BATCH_SIZE;
    return api(action, { course, selection, ...fields }, large || action === "fillBank" ? setGenerationStatus : void 0, signal);
  };
  async function refresh(id = course) {
    const next = await api("state", { course: id });
    S(next);
    return next;
  }
  async function open(id) {
    await refresh(id);
    C(false);
    N("");
    setSearchPaper("");
    setStudyView("\u5B66\u4E60\u5730\u56FE");
    setExamView("\u5F00\u59CB");
    setReviewView("\u9519\u9898\u96C6");
    setMaterialRole("course");
    setCourse(id);
    localStorage.setItem("wtt-exam-last", id);
    T("\u8003\u8BD5");
    P("home");
    R("");
    F("");
  }
  async function load() {
    const data = await api("list");
    setCatalog(data);
    return data;
  }
  (0, import_react8.useEffect)(() => {
    run(async () => {
      const data = await load();
      const id = localStorage.getItem("wtt-exam-last");
      if (data.courses.length)
        await open(
          data.courses.find((c) => c.id === id)?.id ?? data.courses[0].id
        );
    });
  }, []);
  const visited = (0, import_react8.useRef)(null);
  (0, import_react8.useEffect)(() => {
    if (!botTarget?.paperId || lock.current || busy || botTarget.ticket === visited.current) return;
    visited.current = botTarget.ticket;
    if (creating || ["quiz", "example", "compose", "copyFiles", "reuse"].includes(page)) {
      E("\u8BF7\u5148\u5B8C\u6210\u5F53\u524D\u64CD\u4F5C\uFF0C\u518D\u4ECE\u5C0F\u74E6\u6253\u5F00\u8BD5\u5377\u3002");
      return;
    }
    run(async () => {
      const data = await load();
      const id = botTarget.courseId;
      if (!data.courses.some((c) => c.id === id)) throw Error("\u8003\u8BD5\u9879\u76EE\u5DF2\u79FB\u9664\u3002");
      const next = await api("state", { course: id });
      if (!next.papers.some((p) => p.id === botTarget.paperId)) throw Error("\u8BD5\u5377\u4E0D\u53EF\u7528\uFF0C\u8BF7\u6838\u5BF9\u9898\u5E93\u3002");
      S(next);
      setCourse(id);
      setSearchPaper("");
      T("\u8003\u8BD5");
      setExamView("\u8BD5\u5377\u4E0E\u8BB0\u5F55");
      F(botTarget.paperId);
      P("preview");
    });
  }, [botTarget, busy]);
  const act = { call, run };
  const hasCourse = state?.docs.some((d) => d.role === "course" && d.markdown.trim());
  const qs = new Map(state?.questions.map((q) => [q.id, q]));
  const round = state?.rounds.find((r) => r.id === rid), paper = state?.papers.find((p) => p.id === paperId);
  const sampleConfigs = paper?.config.filter((c) => (state.sampleVersions ?? []).includes(c.version));
  const sampleRules = state?.sampleRules?.[JSON.stringify(sampleConfigs?.map((c) => c.version))];
  const scores = /* @__PURE__ */ new Map();
  const lastPaperScore = /* @__PURE__ */ new Map();
  for (const r of state?.rounds ?? []) {
    const score = roundScore(r, qs);
    scores.set(r.id, score);
    if (r.mode === "start" && score.complete && !lastPaperScore.has(r.paper)) {
      lastPaperScore.set(r.paper, score.points);
    }
  }
  function nav(t) {
    T(t);
    P("home");
    E("");
  }
  const report = tab === "\u5B66\u4E60" && page === "home" && state ? coaching(state) : null;
  function jump(index) {
    setReviewing(true);
    I(index);
    P("quiz");
  }
  function enter(r) {
    setReviewing(false);
    T(r.lesson ? "\u5B66\u4E60" : "\u8003\u8BD5");
    if (r.mode === "daily" || r.mode === "weekly") setStudyView("\u4ECA\u65E5\u4E13\u9879");
    if (r.mode === "topicPractice") setStudyView("\u5B66\u4E60\u5730\u56FE");
    R(r.id);
    const idx = r.ids.findIndex(
      (id) => !r.answers[id] || r.answers[id].correct === null
    );
    I(Math.max(0, idx));
    const showExample = r.lesson?.example && !Object.keys(r.answers).length && !r.help;
    P(idx < 0 ? "result" : showExample ? "example" : "quiz");
  }
  async function start(action, fields) {
    const { id } = await call(action, fields);
    const s = await refresh();
    enter(s.rounds.find((r) => r.id === id));
  }
  const attempt = (action, paper2, topic) => run(() => start(action, { paper: paper2, topic }));
  const retry = (smallGroup) => run(() => start("retry", { smallGroup }));
  const mutation = (action, fields) => run(async () => {
    const { dueIds, ...answer } = await call(action, fields);
    S((prev) => {
      const rounds = prev.rounds.map(
        (r) => r.id === fields.round ? { ...r, answers: { ...r.answers, [fields.q]: answer } } : r
      );
      return { ...prev, dueIds: dueIds ?? prev.dueIds, rounds, ...progress(prev.questions, rounds) };
    });
  });
  const inMistakes = tab === "\u8003\u8BD5" && examView === "\u590D\u4E60" && reviewView === "\u9519\u9898\u96C6";
  const remaining = state?.mistakes.filter((m) => m.pending).length;
  const review = round?.mode === "retry" && round.title === RETRY_TITLE ? /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "ex-actions", children: [
    /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(Btn, { onClick: () => jump(0), children: "\u56DE\u770B\u672C\u8F6E" }),
    remaining ? /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)(Btn, { primary: true, onClick: () => retry(true), children: [
      "\u518D\u7EC3 ",
      Math.min(remaining, RETRY_SIZE),
      " \u9898"
    ] }) : /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(Btn, { primary: true, onClick: () => {
      setExamView("\u590D\u4E60");
      setReviewView("\u9519\u9898\u96C6");
      nav("\u8003\u8BD5");
    }, children: "\u67E5\u770B\u5DF2\u8BA2\u6B63\u9898\u76EE" })
  ] }) : round && !round.lesson && /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "ex-actions", children: [
    /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
      Btn,
      {
        onClick: () => jump(0),
        children: "\u56DE\u770B\u672C\u8F6E"
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
      Btn,
      {
        disabled: !state.mistakes.some((m) => m.pending),
        onClick: () => attempt("retry", round.paper),
        children: "\u91CD\u7EC3\u9519\u9898"
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(Btn, { primary: true, onClick: () => attempt("strengthen", round.paper), children: "\u5F3A\u5316\u8584\u5F31\u70B9" })
  ] });
  const modelControl = /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
    ModelControl,
    {
      ctx,
      useMobile,
      useDocumentPortal,
      selection,
      defaultModel: catalog.model,
      load: () => api("models"),
      choose: (s) => {
        chooseModel(s);
        localStorage.setItem("wtt-exam-model", JSON.stringify(s));
      }
    }
  );
  async function finishPaper(id) {
    T("\u8003\u8BD5");
    setExamView("\u8BD5\u5377\u4E0E\u8BB0\u5F55");
    await refresh();
    F(id);
    P("preview");
  }
  const visiblePapers = (state?.papers || []).filter(
    (p) => p.title.toLocaleLowerCase().includes(searchPaper.trim().toLocaleLowerCase())
  );
  return /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("main", { ref: panelRef, className: "wtt-exam" + (focused ? " ex-focus" : ""), children: [
    !focused && /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("header", { className: "ex-head", children: [
      /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "ex-brand", children: [
        /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(Brand, {}),
        /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("h1", { title: state && `\u754C\u9762 v${package_default.version} \xB7 \u51FA\u9898\u670D\u52A1 ${state.hostVersion || "\u65E7\u7248"}`, children: displayName })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "ex-actions", children: [
        catalog.courses.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
          "select",
          {
            "aria-label": "\u5F53\u524D\u8003\u8BD5\u9879\u76EE",
            disabled: busy,
            value: course,
            onChange: (e) => run(() => open(e.target.value)),
            children: catalog.courses.map((c) => /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("option", { value: c.id, children: c.name }, c.id))
          }
        ),
        (course || catalog.deleted?.length > 0) && /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
          Btn,
          {
            disabled: busy,
            onClick: () => run(async () => {
              await load();
              C(false);
              P("projects");
            }),
            children: "\u9879\u76EE\u7BA1\u7406"
          }
        )
      ] })
    ] }),
    error && /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "ex-error", role: "alert", children: [
      error,
      " ",
      /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
        Btn,
        {
          onClick: () => run(async () => {
            await load();
            if (course) await refresh();
          }),
          children: "\u5237\u65B0"
        }
      )
    ] }),
    busy && /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("div", { role: "status", className: "ex-busy", children: generationStatus || "\u6B63\u5728\u5904\u7406\u2026" }),
    /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("fieldset", { disabled: busy, className: "ex-body", children: [
      (creating || !course && !busy && page !== "projects") && /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("section", { className: "ex-box ex-stack", children: [
        /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("h2", { children: "\u65B0\u5EFA\u9879\u76EE" }),
        /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("label", { children: [
          "\u9879\u76EE\u540D\u79F0",
          /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
            "input",
            {
              value: name2,
              onChange: (e) => N(e.target.value),
              placeholder: "\u4F8B\u5982\uFF1AFDE \u8003\u8BD5",
              maxLength: 120
            }
          )
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "ex-actions", children: [
          /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
            Btn,
            {
              primary: true,
              disabled: !name2.trim(),
              onClick: () => run(async () => {
                const { id } = await api("create", { name: name2 });
                await load();
                await open(id);
                C(false);
                N("");
                nav("\u77E5\u8BC6\u5E93");
              }),
              children: "\u521B\u5EFA\u9879\u76EE"
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
            Btn,
            {
              onClick: () => run(async () => {
                const { id } = await api("demo");
                await load();
                await open(id);
                C(false);
              }),
              children: "\u8BD5\u505A\u5185\u7F6E\u793A\u4F8B"
            }
          ),
          (course || page === "projects") && /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(Btn, { onClick: () => C(false), children: "\u53D6\u6D88" })
        ] })
      ] }),
      page === "projects" && !creating && /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
        Projects,
        {
          projects: catalog.courses,
          deleted: catalog.deleted ?? [],
          current: course,
          onRestore: (id) => run(async () => {
            await api("restoreProject", { course: id });
            await load();
            await open(id);
          }),
          onRemove: (fields, done) => run(async () => {
            await api("deleteProject", fields);
            if (fields.mode === "purge") {
              localStorage.removeItem("wtt-exam-draw-" + fields.course);
              localStorage.removeItem("wtt-exam-point-" + fields.course);
            }
            const next = await load();
            if (!next.courses.some((p) => p.id === course)) {
              if (next.courses.length) await open(next.courses[0].id);
              else {
                localStorage.removeItem("wtt-exam-last");
                setCourse("");
                S(null);
                F("");
                R("");
              }
            }
            P("projects");
            done();
          }),
          onCreate: () => C(true),
          onOpen: (id) => run(() => open(id)),
          onRename: (id, name3, done) => run(async () => {
            await api("renameProject", { course: id, name: name3 });
            await load();
            done();
          })
        }
      ),
      state && !creating && page !== "projects" && /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)(import_jsx_runtime12.Fragment, { children: [
        page === "home" ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("nav", { "aria-label": "\u4E1A\u52A1\u6A21\u5757", children: tabs.map((t) => /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
          "button",
          {
            type: "button",
            "aria-current": tab === t ? "page" : void 0,
            onClick: () => {
              if (t === "\u8003\u8BD5") setExamView("\u5F00\u59CB");
              nav(t);
            },
            children: t
          },
          t
        )) }) : /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "ex-back", children: [
          /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("button", { type: "button", className: "ex-link", onClick: () => reviewing && page === "quiz" ? P("result") : nav(tab), children: [
            "\u2039 \u8FD4\u56DE",
            reviewing && page === "quiz" ? "\u7B54\u9898\u5361" : inMistakes && focused ? "\u9519\u9898\u96C6" : tab
          ] }),
          focused && /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("small", { children: catalog.courses.find((c) => c.id === course)?.name })
        ] }),
        tab === "\u8003\u8BD5" && page === "home" && examView === "\u8BD5\u5377\u4E0E\u8BB0\u5F55" && /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("div", { className: "ex-switch", role: "group", "aria-label": "\u8003\u8BD5\u529F\u80FD", children: ["\u5F00\u59CB", "\u8BD5\u5377\u4E0E\u8BB0\u5F55", "\u590D\u4E60"].map((v) => /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("button", { type: "button", "aria-pressed": examView === v, onClick: () => setExamView(v), children: v }, v)) }),
        tab === "\u8003\u8BD5" && examView === "\u590D\u4E60" && page === "home" && /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "ex-actions ex-review-links", children: [
          /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("button", { type: "button", className: "ex-link", onClick: () => setExamView("\u5F00\u59CB"), children: "\u2039 \u8FD4\u56DE\u8003\u8BD5" }),
          ["\u9519\u9898\u96C6", "\u6536\u85CF\u5939", "\u77E5\u8BC6\u70B9\u8868\u73B0"].map((v) => /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("button", { type: "button", className: "ex-link", "aria-pressed": reviewView === v, onClick: () => setReviewView(v), children: [
            v,
            v === "\u6536\u85CF\u5939" && state.bookmarks?.length ? ` \xB7 ${state.bookmarks.length}` : ""
          ] }, v))
        ] }),
        page === "reuse" && paper ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
          ReusePaper,
          {
            paper,
            questions: qs,
            model: modelControl,
            act,
            finish: finishPaper,
            cancel: () => P("home")
          },
          paper.id
        ) : page === "copyFiles" ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
          CopyMaterials,
          {
            current: course,
            projects: catalog.courses,
            act,
            onDone: async (changed) => {
              if (changed) await refresh();
              P("home");
            }
          },
          course
        ) : page === "compose" ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
          Composer,
          {
            refresh,
            docs: state.docs,
            act,
            model: modelControl,
            finish: finishPaper
          },
          course
        ) : page === "preview" && paper ? /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("section", { className: "ex-box", children: [
          /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "ex-row", children: [
            /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("h2", { children: paper.title }),
            /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "ex-actions", children: [
              /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(Btn, { onClick: () => P("reuse"), children: "\u590D\u7528\u8BD5\u5377" }),
              /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(Btn, { primary: true, onClick: () => attempt("start", paper.id), children: "\u5F00\u59CB\u81EA\u6D4B" })
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("small", { children: [
            "\u6EE1\u5206 100 \u5206\uFF0C\u6BCF\u9898\u7B49\u6743\u3002\u591A\u9009\u987B\u5168\u90E8\u9009\u5BF9\u3002",
            paper.ids.some((id) => qs.get(id)?.type === "essay") && "\u8BAE\u8BBA\u9898\u6309\u81EA\u8BC4\u8981\u70B9\u6BD4\u4F8B\u5F97\u5206\u3002"
          ] }),
          !!sampleConfigs.length && /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("details", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("summary", { children: "\u5BF9\u7167\u6837\u9898\u683C\u5F0F" }),
            sampleRules && /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("dl", { children: Object.entries({ skills: "\u8003\u67E5\u65B9\u5F0F", difficulty: "\u96BE\u5EA6", stemStyle: "\u8BBE\u95EE\u7ED3\u6784", distractors: "\u5E72\u6270\u9879\u8BBE\u8BA1" }).map(([key, label]) => /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)(import_react8.default.Fragment, { children: [
              /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("dt", { children: label }),
              /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("dd", { children: sampleRules[key] })
            ] }, key)) }),
            sampleConfigs.map((c) => /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(Sample, { version: c.version, act }, c.version))
          ] }),
          paper.ids.map((id, i) => {
            const q = qs.get(id);
            return /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("details", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("summary", { children: [
                i + 1,
                ". ",
                q.stem
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("p", { children: [
                types[q.type],
                " \xB7 ",
                q.topic
              ] }),
              q.options.map((o, j) => /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("p", { children: [
                String.fromCharCode(65 + j),
                ". ",
                o
              ] }, j)),
              /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("b", { children: q.reference || q.answer.map((j) => String.fromCharCode(65 + j)).join("\u3001") }),
              /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("p", { children: q.explanation }),
              /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(Source, { act, q }),
              /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
                Btn,
                {
                  onClick: () => run(async () => {
                    const replaced = await call("replace", {
                      paper: paper.id,
                      q: id
                    });
                    await refresh();
                    F(replaced.id);
                  }),
                  children: "\u91CD\u51FA\u672C\u9898"
                }
              )
            ] }, id);
          })
        ] }) : page === "example" && round ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(Example, { q: qs.get(round.lesson.example), act, next: () => P("quiz") }) : page === "quiz" && round ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
          Question,
          {
            round,
            qs,
            help: round.help?.[round.ids[pos]],
            hint: (manual) => run(async () => {
              const q = round.ids[pos];
              const help = await call("hint", { round: rid, q, manual });
              S((prev) => ({ ...prev, rounds: prev.rounds.map((r) => r.id === rid ? { ...r, help: { ...r.help, [q]: help } } : r) }));
            }),
            act,
            profile: state.profile,
            bookmarked: state.bookmarks?.includes(round.ids[pos]),
            onToggleBookmark: () => run(async () => {
              await call("toggleBookmark", { q: round.ids[pos] });
              await refresh();
            }),
            position: pos,
            points: scores.get(rid).points,
            reviewing,
            submit: (value) => mutation("submit", { round: rid, q: round.ids[pos], value }),
            self: (checks) => mutation("self", { round: rid, q: round.ids[pos], checks }),
            next: () => pos + 1 === round.ids.length ? P("result") : I(pos + 1)
          },
          rid + ":" + pos
        ) : page === "result" && round ? /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("section", { className: "ex-box ex-stack ex-result", children: [
          /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(AnswerSheet, { round, qs, score: scores.get(rid), jump, children: review }),
          round.lesson && /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(LessonResult, { round, qs, act, refresh, enter, back: () => nav("\u5B66\u4E60") })
        ] }) : report ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
          LearningMapPanel,
          {
            course,
            report,
            view: studyView,
            setView: setStudyView,
            state,
            act,
            model: modelControl,
            refresh,
            onImport: () => nav("\u77E5\u8BC6\u5E93"),
            bank: () => nav("\u9898\u5E93"),
            practice: (topic) => attempt("topicPractice", void 0, topic),
            children: /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
              DailyPanel,
              {
                report,
                qs,
                state,
                attempt,
                act,
                refresh,
                bank: () => nav("\u9898\u5E93")
              }
            )
          },
          course
        ) : tab === "\u9898\u5E93" ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
          BankPanel,
          {
            state,
            act,
            model: modelControl,
            refresh,
            library: () => nav("\u77E5\u8BC6\u5E93")
          },
          course
        ) : tab === "\u77E5\u8BC6\u5E93" ? /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("section", { className: "ex-box ex-stack", children: [
          /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "ex-row", children: [
            /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("h2", { children: "\u9879\u76EE\u77E5\u8BC6\u5E93" }),
            catalog.courses.length > 1 && /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(Btn, { onClick: () => P("copyFiles"), children: "\u590D\u7528\u5176\u4ED6\u9879\u76EE\u8D44\u6599" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(ProfileBar, { profile: state.profile, act, refresh }, course + ":" + state.profile?.tier + ":" + state.profile?.note),
          /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("div", { className: "ex-switch", role: "group", "aria-label": "\u8D44\u6599\u5206\u7C7B", children: [
            ["course", "\u8BFE\u7A0B\u8D44\u6599 \xB7 " + state.docs.filter((d) => d.role === "course").length],
            ["sample", "\u6837\u9898\u683C\u5F0F \xB7 " + state.docs.filter((d) => d.role === "sample").length]
          ].map(([role, label]) => /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
            "button",
            {
              "aria-pressed": materialRole === role,
              onClick: () => setMaterialRole(role),
              children: label
            },
            role
          )) }),
          /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(Imports, { docs: state.docs, role: materialRole, act, refresh }, course + materialRole)
        ] }) : examView === "\u5F00\u59CB" ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
          ExamStart,
          {
            state,
            course,
            act,
            finish: finishPaper,
            scores,
            enter,
            attempt,
            records: () => setExamView("\u8BD5\u5377\u4E0E\u8BB0\u5F55"),
            review: (view) => {
              setReviewView(view);
              setExamView("\u590D\u4E60");
            },
            setup: () => nav(hasCourse ? "\u9898\u5E93" : "\u77E5\u8BC6\u5E93"),
            enterRound: async (id) => {
              const updated = await refresh();
              enter(updated.rounds.find((r) => r.id === id));
            }
          },
          course
        ) : examView === "\u590D\u4E60" && reviewView === "\u9519\u9898\u96C6" ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
          Mistakes,
          {
            state,
            qs,
            act,
            enter,
            start: retry,
            back: () => setExamView("\u5F00\u59CB")
          },
          course
        ) : examView === "\u590D\u4E60" && reviewView === "\u6536\u85CF\u5939" ? /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("section", { className: "ex-box ex-stack", children: [
          /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "ex-row", children: [
            /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("h2", { children: "\u6536\u85CF\u5939" }),
            !!state.bookmarks?.length && /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(Btn, { primary: true, onClick: () => attempt("bookmarkRetry"), children: "\u91CD\u7EC3\u6536\u85CF\u9898" })
          ] }),
          !state.bookmarks?.length && /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("p", { children: "\u7B54\u9898\u65F6\u70B9\u51FB\u300C\u2606 \u6536\u85CF\u300D\uFF0C\u53EF\u628A\u8499\u5BF9\u6216\u7ECF\u5178\u7684\u9898\u76EE\u96C6\u4E2D\u5230\u8FD9\u91CC\u590D\u4E60\u3002" }),
          (state.bookmarks ?? []).map((id) => {
            const q = qs.get(id);
            if (!q) return null;
            return /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "ex-row", children: [
              /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { children: [
                /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("b", { children: q.stem }),
                /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("small", { children: [
                  q.topic || "\u672A\u5206\u7C7B",
                  " \xB7 ",
                  types[q.type],
                  "\u9898"
                ] })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(Btn, { onClick: () => run(async () => {
                await call("toggleBookmark", { q: id });
                await refresh();
              }), children: "\u53D6\u6D88\u6536\u85CF" })
            ] }, id);
          })
        ] }) : examView === "\u590D\u4E60" ? /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("section", { className: "ex-box", children: [
          /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("h2", { children: "\u77E5\u8BC6\u70B9\u8868\u73B0" }),
          !state.topics.length && /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("p", { children: "\u751F\u6210\u8BD5\u5377\u540E\uFF0C\u8FD9\u91CC\u4F1A\u5217\u51FA\u8BFE\u7A0B\u8003\u70B9\u3002" }),
          state.topics.map((t) => /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "ex-row", children: [
            /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("b", { children: t.topic }),
              /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("small", { children: [
                "\u65B0\u9898\u9996\u7B54\u3000",
                pct(t.right, t.first),
                "\u3000\xB7\u3000\u9519\u9898\u91CD\u7EC3",
                pct(t.corrected, t.retry)
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
              Btn,
              {
                onClick: () => attempt("strengthen", void 0, t.topic),
                children: "\u7EC3\u8FD9\u4E2A\u8003\u70B9"
              }
            )
          ] }, t.topic))
        ] }) : /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("section", { className: "ex-box", children: [
          /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "ex-row", children: [
            /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("h2", { children: "\u6211\u7684\u8BD5\u5377" }),
            /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(Btn, { onClick: () => hasCourse ? P("compose") : nav("\u77E5\u8BC6\u5E93"), children: hasCourse ? "\u6309\u6750\u6599\u547D\u5236\u8BD5\u5377" : "\u5BFC\u5165\u8BFE\u7A0B\u8D44\u6599" })
          ] }),
          !state.papers.length && !hasCourse && /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("p", { children: "\u5148\u5BFC\u5165\u8BFE\u7A0B\u8D44\u6599\uFF0C\u5373\u53EF\u751F\u6210\u8BD5\u5377\u3002" }),
          state.papers.length > 1 && /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
            "input",
            {
              "aria-label": "\u641C\u7D22\u8BD5\u5377",
              placeholder: "\u641C\u7D22\u8BD5\u5377\u540D\u79F0",
              type: "search",
              value: searchPaper,
              onChange: (e) => setSearchPaper(e.target.value)
            }
          ),
          !!state.papers.length && !visiblePapers.length && /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("p", { children: "\u6CA1\u6709\u5339\u914D\u7684\u8BD5\u5377\u3002" }),
          visiblePapers.map((p) => /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "ex-row", children: [
            /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("b", { children: p.title }),
              /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("small", { children: [
                p.ids.length,
                " \u9898 \xB7 \u6EE1\u5206 100 \u5206",
                lastPaperScore.has(p.id) && ` \xB7 \u4E0A\u6B21\u81EA\u6D4B ${lastPaperScore.get(p.id)} \u5206`,
                p.parent ? " \xB7 " + (p.reuseMode === "existing" ? "\u9009\u9898\u81EA" : "\u6CBF\u7528\u6750\u6599\u81EA") + "\u300A" + (state.papers.find(
                  (parent) => parent.id === p.parent
                )?.title ?? "\u539F\u5377") + "\u300B" : ""
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "ex-actions", children: [
              /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
                Btn,
                {
                  onClick: () => {
                    F(p.id);
                    P("preview");
                  },
                  children: "\u6838\u5BF9\u8BD5\u5377"
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(Btn, { onClick: () => attempt("start", p.id), children: "\u5F00\u59CB\u81EA\u6D4B" })
            ] })
          ] }, p.id)),
          !!state.rounds.length && /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)(import_jsx_runtime12.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("h3", { children: "\u7EC3\u4E60\u8BB0\u5F55" }),
            state.rounds.map((r) => /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "ex-row", children: [
              /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("span", { children: [
                r.title,
                " \xB7 ",
                scores.get(r.id).complete ? `\u5F97\u5206 ${scores.get(r.id).points} / 100 \u5206` : `\u5DF2\u8BC4 ${scores.get(r.id).graded}/${r.ids.length} \u9898 \xB7 \u5DF2\u5F97 ${scores.get(r.id).points} \u5206`
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(Btn, { onClick: () => enter(r), children: scores.get(r.id).complete ? "\u67E5\u770B\u7ED3\u679C" : "\u7EE7\u7EED\u7EC3\u4E60" })
            ] }, r.id))
          ] })
        ] })
      ] })
    ] })
  ] });
}
function Sample({ version, act }) {
  const [text, setText] = (0, import_react8.useState)("");
  return text ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(CourseMarkdown, { text }) : /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
    Btn,
    {
      onClick: () => act.run(
        async () => setText((await act.call("source", { version, full: true })).markdown)
      ),
      children: "\u67E5\u770B\u6837\u9898\u539F\u6587"
    }
  );
}
var name = "wtt-course-exam-client";
var inject = ["slots", "layout", "locale"];
function apply(ctx) {
  ctx.slots.inject(
    "main",
    () => ctx.slots.register({ name: "main", key: panel }, ({ useMobile, useDocumentPortal, botTarget }) => /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(App, { ctx, botTarget, useMobile, useDocumentPortal }))
  );
  ctx.slots.inject(
    "sidebar.panellist",
    () => ctx.slots.register(
      { name: "sidebar.panellist", id: panel, order: 13, label: displayName },
      Brand
    )
  );
}

const plugin=module.exports;return {...plugin,apply(ctx){ctx.effect(()=>{const style=document.createElement('style');style.textContent=".wtt-exam {\n  --ex-line: var(--dsw-alias-border-l2, #d4d8df);\n  --ex-bg: var(--dsw-alias-bg-layer-1, #fff);\n  --ex-ink: var(--dsw-alias-label-primary, #202935);\n  --ex-muted: var(--dsw-alias-label-secondary, #586570);\n  --ex-brand: var(--dsw-alias-link, #2765b3);\n  height: 100%;\n  overflow: auto;\n  box-sizing: border-box;\n  padding: clamp(14px, 3vw, 38px);\n  background: var(--dsw-alias-bg-base, #f5f7fa);\n  color: var(--ex-ink);\n  font-family: inherit;\n  font-size: 16px;\n  line-height: 1.7;\n  font-variant-numeric: tabular-nums;\n  container-type: inline-size;\n}\n.wtt-exam *,\n.wtt-exam *::before {\n  box-sizing: border-box;\n}\n.wtt-exam :is(h1, h2, h3, h4, p) {\n  margin: 0;\n}\n.wtt-exam h1 {\n  font-size: 20px;\n  font-weight: 650;\n}\n.wtt-exam h2 {\n  font-size: 24px;\n  font-weight: 650;\n  line-height: 1.45;\n}\n.wtt-exam h3 {\n  font-size: 16px;\n  margin: 6px 0 12px;\n}\n.wtt-exam h4 {\n  font-size: 14px;\n}\n.wtt-exam :is(p, small, summary, label) {\n  line-height: 1.6;\n}\n.wtt-exam small {\n  display: block;\n  color: var(--ex-muted);\n  font-size: 13px;\n}\n.ex-head,\n.ex-body,\n.ex-error,\n.ex-busy {\n  max-width: 1080px;\n  margin: auto;\n}\n.ex-head,\n.ex-row,\n.ex-brand,\n.ex-actions {\n  display: flex;\n  align-items: center;\n  gap: 10px;\n}\n.ex-head,\n.ex-row {\n  justify-content: space-between;\n  flex-wrap: wrap;\n}\n.ex-head {\n  margin-bottom: 22px;\n}\n.ex-brand {\n  white-space: nowrap;\n}\n.ex-actions {\n  flex-wrap: wrap;\n}\n.ex-body {\n  border: 0;\n  padding: 0;\n  min-inline-size: 0;\n}\n.ex-body nav {\n  display: flex;\n  gap: 3px;\n  border-bottom: 1px solid var(--ex-line);\n  margin-bottom: 20px;\n  overflow-x: auto;\n}\n.ex-body nav button,\n.ex-link,\n.ex-file button {\n  font: inherit;\n  color: inherit;\n  border: 0;\n  background: transparent;\n  cursor: pointer;\n}\n.ex-body nav button {\n  padding: 10px 13px;\n  white-space: nowrap;\n  border-bottom: 2px solid transparent;\n}\n.ex-body nav [aria-current] {\n  color: var(--ex-brand);\n  border-color: var(--ex-brand);\n  font-weight: 600;\n}\n.ex-box {\n  background: var(--ex-bg);\n  border: 1px solid var(--ex-line);\n  border-radius: 12px;\n  padding: clamp(15px, 2vw, 26px);\n  min-width: 0;\n  overflow-wrap: anywhere;\n}\n.ex-box .ex-row {\n  padding: 12px 0;\n  border-bottom: 1px solid var(--ex-line);\n}\n.ex-box .ex-row:last-child {\n  border-bottom: 0;\n}\n.ex-box .ex-row:first-child {\n  padding-top: 0;\n}\n.ex-box p {\n  margin: 9px 0;\n}\n.ex-columns,\n.ex-counts {\n  display: grid;\n  grid-template-columns: repeat(2, minmax(0, 1fr));\n  gap: 16px;\n}\n.ex-counts {\n  grid-template-columns: repeat(4, minmax(0, 1fr));\n}\n.ex-stack, .ex-question, .ex-feedback {\n  display: grid;\n  grid-template-columns: minmax(0, 1fr);\n  align-content: start;\n  gap: 16px;\n}\n.ex-question { max-width: 780px; margin-inline: auto; }\n.ex-question h2 { font-size: clamp(20px, 3cqw, 25px); line-height: 1.6; }\n.ex-question .ex-option, .ex-feedback p { font-size: 17px; line-height: 1.75; }\n.ex-stack > button, .ex-question > button, .ex-feedback > button { justify-self: start; }\n.wtt-exam\n  :is(\n    input:not([type='checkbox'], [type='radio'], [type='file']),\n    select,\n    textarea\n  ) {\n  background: var(--ex-bg);\n  color: var(--ex-ink);\n  border: 1px solid var(--ex-line);\n  padding: 7px 10px;\n  border-radius: 6px;\n  font: inherit;\n  max-width: 100%;\n}\n.wtt-exam label > input:not([type='checkbox'], [type='radio']),\n.wtt-exam textarea {\n  display: block;\n  width: 100%;\n}\n.wtt-exam textarea {\n  resize: vertical;\n  min-height: 100px;\n}\n.wtt-exam :focus-visible {\n  outline: 2px solid var(--ex-brand);\n  outline-offset: 2px;\n}\n.ex-file {\n  border-top: 1px solid var(--ex-line);\n  padding: 11px 0;\n  margin-top: 9px;\n}\n.ex-file button,\n.ex-link {\n  color: var(--ex-brand);\n  padding: 0;\n  text-align: left;\n}\n.ex-tail {\n  margin-top: 16px;\n}\n.ex-check,\n.ex-option {\n  display: flex;\n  align-items: flex-start;\n  gap: 9px;\n  padding: 6px 0;\n  cursor: pointer;\n}\n.ex-option {\n  border: 1px solid var(--ex-line);\n  border-radius: 8px;\n  padding: 12px;\n}\n.ex-option b {\n  margin-left: auto;\n  font-size: 13px;\n}\n.ex-option input,\n.ex-check input {\n  margin-top: 5px;\n  accent-color: var(--ex-brand);\n}\n.ex-right {\n  border-color: var(--dsw-alias-state-success-primary, #428561);\n}\n.ex-wrong,\n.ex-error {\n  border-color: var(--dsw-alias-state-error-primary, #ad524d);\n}\n.ex-score {\n  font-size: 1.4em;\n  font-variant-numeric: tabular-nums;\n}\n.ex-feedback {\n  border-top: 1px solid var(--ex-line);\n  padding-top: 16px;\n}\n.ex-feedback h3,\n.ex-feedback p {\n  margin: 0;\n}\n.wtt-exam .ex-incorrect,\n.wtt-exam .ex-option.ex-wrong b {\n  color: var(--dsw-alias-state-error-primary, #c74642);\n}\n.ex-follow-body {\n  margin-top: 12px;\n  padding: 16px;\n  border-radius: 10px;\n  background: color-mix(in srgb, var(--ex-brand) 5%, var(--ex-bg));\n  gap: 12px;\n}\n.wtt-exam .ex-follow textarea { min-height: 72px; width: 100%; resize: vertical; }\n.ex-follow-body > .ex-actions { justify-content: flex-end; }\n.ex-turn { display: grid; gap: 10px; min-width: 0; }\n.ex-prompt {\n  justify-self: end;\n  max-width: 90%;\n  white-space: pre-wrap;\n  padding: 8px 14px;\n  border-radius: 14px 14px 3px 14px;\n  background: color-mix(in srgb, var(--ex-brand) 12%, var(--ex-bg));\n}\n.wtt-exam details {\n  padding: 10px 0;\n}\n.wtt-exam summary {\n  cursor: pointer;\n}\n.wtt-exam pre,\n.wtt-exam blockquote {\n  white-space: pre-wrap;\n  max-height: 300px;\n  overflow: auto;\n  margin: 8px 0;\n  padding: 12px;\n  background: var(--dsw-alias-bg-layer-2, var(--ex-bg));\n  border-left: 3px solid var(--ex-line);\n}\n.ex-sections {\n  max-height: 180px;\n  overflow: auto;\n}\n.ex-error,\n.ex-busy {\n  padding: 10px 0;\n}\n.ex-error {\n  color: var(--dsw-alias-state-error-primary, #ad524d);\n}\n@container (max-width:560px) {\n  .ex-columns {\n    grid-template-columns: 1fr;\n  }\n  .ex-counts {\n    grid-template-columns: repeat(2, 1fr);\n  }\n  .ex-body nav button {\n    padding: 8px;\n  }\n  .ex-head {\n    gap: 14px;\n  }\n}\n.ex-right {\n  border-color: color-mix(\n    in srgb,\n    var(--dsw-alias-state-success-primary, #428561) 42%,\n    var(--ex-line)\n  );\n}\n.ex-wrong {\n  border-color: color-mix(\n    in srgb,\n    var(--dsw-alias-state-error-primary, #ad524d) 55%,\n    var(--ex-line)\n  );\n}\n\n.ex-body nav { gap: 20px; }\n.ex-body nav button { padding-inline: 6px; font-size: 17px; }\n.ex-body nav button:focus-visible { outline-offset: -3px; }\n.ex-box h3 { font-weight: 600; }\n.ex-box .ex-stack > p, .ex-exam-start > p { margin: 0; }\n.ex-box :is(input, select, textarea) { min-width: 0; }\n.wtt-exam :is(select, input[type=number], input[type=search]) { font-size: 15px; }\n.wtt-exam label > :is(input:not([type=checkbox], [type=radio]), select, textarea) { margin-top: 4px; }\n.ex-body .ex-box button:not(.ex-link, .ex-stem), .ex-head button { font-family: inherit; }\n.ex-back, .ex-review-links { margin-block-end: 14px; }\n.ex-review-links button { padding: 4px 8px; }\n.ex-review-links [aria-pressed=false] { color: var(--ex-muted); }\n.ex-review-links [aria-pressed=true] { text-decoration: underline; text-underline-offset: 5px; }\n.ex-switch { display: inline-flex; justify-self: start; flex-wrap: wrap; gap: 3px; padding: 3px; border-radius: 9px; background: var(--dsw-alias-bg-layer-2, var(--ex-bg)); border: 1px solid var(--ex-line); }\n.ex-body > .ex-switch { margin-bottom: 16px; }\n.ex-switch button { font: inherit; font-size: 14px; padding: 5px 12px; border: 0; background: transparent; border-radius: 6px; color: var(--ex-muted); cursor: pointer; }\n.ex-switch [aria-pressed=true] { background: var(--ex-bg); color: var(--ex-ink); font-weight: 650; box-shadow: 0 0 0 1px var(--ex-line); }\n\n.ex-metric { color: var(--ex-muted); }\n.ex-metric strong { font-size: 42px; line-height: 1.15; font-weight: 600; color: var(--ex-ink); }\n.ex-stack > details, .ex-question .ex-feedback { border-top: 1px solid var(--ex-line); }\n.wtt-exam details[open] > summary { margin-bottom: 12px; }\n.ex-inset { padding: 16px; border-radius: 8px; background: var(--dsw-alias-bg-layer-2, var(--ex-bg)); }\n.ex-inset :is(input[type=number], select) { max-width: 22rem; }\n.ex-option:has(input:checked:not(:disabled)) { border-color: var(--ex-brand); background: color-mix(in srgb, var(--ex-brand) 8%, var(--ex-bg)); }\n.ex-library .ex-stack { margin-top: 12px; }\n.ex-file > .ex-stem { color: var(--ex-ink); font-weight: 550; line-height: 1.7; }\n.ex-stem:hover { text-decoration: underline; text-underline-offset: 3px; }\n.ex-inset, .ex-file > small { margin-top: 5px; }\n@container (max-width: 560px) {\n  .ex-head { margin-bottom: 12px; }\n  .ex-box { padding: 16px; }\n  .ex-body nav { margin-bottom: 14px; }\n  .ex-question { gap: 12px; }\n  .ex-switch button { padding-inline: 9px; }\n}\n\n.ex-delete { flex-basis: 100%; }\n.wtt-exam .ex-delete .ex-danger { color: var(--dsw-alias-state-error-primary, #aa3232); }\n\n/* Course excerpts use the same Markdown primitive as the DSH document viewer. */\n.ex-source { min-width: 0; border: 1px solid var(--ex-line); border-radius: 10px; background: var(--ex-bg); }\n.wtt-exam .ex-source-toggle {\n  display: grid;\n  grid-template-columns: auto minmax(0, 1fr) auto;\n  align-items: center;\n  gap: 12px;\n  width: 100%;\n  padding: 10px 14px;\n  border: 0;\n  border-radius: 9px;\n  background: transparent;\n  color: var(--ex-ink);\n  font: inherit;\n  font-size: 14px;\n  font-weight: 600;\n  text-align: start;\n  cursor: pointer;\n}\n.ex-source-toggle:hover { background: color-mix(in srgb, var(--ex-brand) 5%, transparent); }\n.ex-source-toggle::after {\n  content: '';\n  width: 7px;\n  height: 7px;\n  margin-inline: 4px;\n  border: solid var(--ex-muted);\n  border-width: 0 1.5px 1.5px 0;\n  transform: rotate(45deg);\n}\n.ex-source-toggle[aria-expanded=true]::after { transform: rotate(225deg); }\n.ex-source-location { color: var(--ex-muted); font-weight: 400; font-size: 13px; }\n.ex-source-reading { border-top: 1px solid var(--ex-line); padding: clamp(12px, 2cqw, 22px); }\n.wtt-exam .ex-source-reading > h4 { margin: 0 0 12px; font-size: 18px; line-height: 1.45; font-weight: 650; }\n.ex-markdown { min-width: 0; max-width: 100%; overflow-x: auto; color: var(--ex-ink); }\n.wtt-exam .ex-markdown table {\n  width: 100%;\n  border-collapse: collapse;\n  font-size: 15px;\n  color: var(--ex-ink);\n}\n.wtt-exam .ex-markdown table :is(th, td) {\n  padding: 9px 12px;\n  line-height: 1.55;\n  border: 1px solid var(--ex-line);\n}\n.wtt-exam .ex-markdown table th {\n  background: var(--dsw-alias-bg-layer-2, var(--ex-bg));\n  font-weight: 600;\n}\n.wtt-exam .ex-markdown pre { white-space: revert-layer; max-height: none; padding: 0; border: 0; background: transparent; }\n.wtt-exam .ex-markdown blockquote { white-space: normal; max-height: none; }\n@container (max-width: 560px) {\n  .wtt-exam .ex-source-toggle { grid-template-columns: minmax(0, 1fr) auto; gap: 2px 8px; }\n  .ex-source-location { grid-column: 1; }\n  .ex-source-toggle::after { grid-column: 2; grid-row: 1 / 3; }\n}\n.ex-profile-bar {\n  border: 1px solid var(--ex-line);\n  border-radius: 10px;\n  padding: 12px;\n  display: grid;\n  gap: 8px;\n}\n.ex-profile-fields {\n  display: grid;\n  grid-template-columns: minmax(180px, auto) minmax(0, 1fr) auto;\n  gap: 8px;\n  align-items: center;\n}\n.ex-progress-track {\n  height: 8px;\n  border-radius: 999px;\n  background: var(--ex-line);\n  overflow: hidden;\n}\n.ex-progress-fill {\n  height: 100%;\n  border-radius: 999px;\n  background: #2563eb;\n  transition: width 240ms ease-out;\n}\n.ex-num { font-variant-numeric: tabular-nums; }\n.ex-empty { display: grid; gap: 10px; justify-items: start; }\n@media (prefers-reduced-motion: reduce) {\n  .ex-progress-fill { transition: none; }\n}\n.ex-explainer { display: grid; gap: 8px; margin-top: 4px; }\n.ex-explainer-body {\n  border: 1px solid var(--ex-line);\n  border-radius: 8px;\n  padding: 10px 12px;\n  display: grid;\n  gap: 6px;\n}\n@container (max-width: 560px) {\n  .ex-profile-fields { grid-template-columns: minmax(0, 1fr); }\n}\n\n.wtt-exam .ex-kicker { color: var(--ex-brand); font-weight: 600; font-size: 14px; }\n.wtt-exam .ex-print summary { color: var(--ex-muted); font-size: 14px; }\n.wtt-exam :is(.ex-print,.ex-example) summary { cursor: pointer; }\n.wtt-exam :is(.ex-print,.ex-example)[open] summary { margin-bottom: 12px; }\n.wtt-exam .ex-coach-note {\n  border-inline-start: 3px solid var(--ex-brand);\n  background: color-mix(in srgb, var(--ex-brand) 6%, var(--ex-bg));\n  padding: 12px 16px;\n  border-radius: 0 8px 8px 0;\n}\n\n/* Practice entry and review */\n.wtt-exam .ex-desk {\n  display: grid;\n  grid-template-columns: minmax(0, 2.1fr) minmax(252px, 1fr);\n  border: 1px solid var(--ex-line);\n  background: var(--ex-bg);\n  border-radius: 18px;\n  overflow-wrap: anywhere;\n}\n.wtt-exam .ex-cover {\n  isolation: isolate;\n  position: relative;\n  overflow: hidden;\n  display: grid;\n  align-content: center;\n  min-height: 244px;\n  border-radius: 17px;\n  background: #132b59;\n  color: #fff;\n  padding: clamp(24px, 3.6cqw, 40px);\n}\n.wtt-exam .ex-desk .ex-cover { border-radius: 17px 0 0 17px; }\n.wtt-exam .ex-workbook {\n  position: absolute; z-index: -1; width: 37%; max-height: 94%; top: 50%; right: 2%; transform: translateY(-50%);\n}\n.wtt-exam .ex-cover-copy { max-width: 66%; }\n.wtt-exam .ex-cover-copy small { color: #bfd8ff; font-size: 15px; font-weight: 550; }\n.wtt-exam .ex-cover h2 { font-size: clamp(26px,3.3cqw,34px); line-height: 1.28; color: white; margin: 8px 0 10px; text-wrap: balance; }\n.wtt-exam .ex-cover p { color: #d4e3ff; font-size: 14px; line-height: 1.7; }\n.wtt-exam .ex-cover .ex-actions { margin-top: 24px; gap: 18px; }\n.wtt-exam .ex-cover button:not(.ex-cover-link) {\n  color: #132b59; background: #fff; font: inherit; font-weight: 650; border-radius: 9px;\n  height: 44px; padding-inline: 23px; border: none;\n}\n.wtt-exam .ex-cover button:not(.ex-cover-link):hover { background: #e2edff; }\n.wtt-exam .ex-cover button:focus-visible { outline-color: #f7bc58; }\n.wtt-exam .ex-cover-link {\n  background: none; border: 0; padding: 6px 0; cursor: pointer; font: inherit; font-size: 14px; color: #ebf1ff;\n}\n.wtt-exam .ex-cover-copy > .ex-cover-link { margin-inline-start: 16px; }\n.wtt-exam :is(.ex-cover-link,.ex-link):hover { text-decoration: underline; text-underline-offset: 4px; }\n.wtt-exam .ex-rail { display: grid; align-content: center; padding: 22px clamp(20px,2.6cqw,30px); }\n.wtt-exam .ex-rail .ex-row { margin-bottom: 10px; }\n.wtt-exam .ex-rail .ex-link, .wtt-exam .ex-recent .ex-link { font-size: 14px; min-height: 36px; }\n.wtt-exam .ex-rail-link, .wtt-exam .ex-path li {\n  display: flex; align-items: center; min-height: 50px; gap: 12px; color: var(--ex-ink); font: inherit; font-size: 15px;\n}\n.wtt-exam .ex-rail-link { border: none; border-top: 1px solid var(--ex-line); cursor: pointer; background: transparent; padding: 0; }\n.wtt-exam .ex-rail-link:disabled { color: var(--ex-muted); cursor: default; }\n.wtt-exam .ex-rail-link:is(:hover,:focus-visible):enabled { color: var(--ex-brand); }\n.wtt-exam .ex-rail-link svg { color: var(--ex-brand); }\n.wtt-exam .ex-rail-link i { font-style: normal; font-size: 20px; color: var(--ex-muted); }\n.wtt-exam .ex-rail-link:disabled i { visibility: hidden; }\n.wtt-exam .ex-rail-link span, .wtt-exam .ex-path small { margin-inline-start: auto; color: var(--ex-muted); font-size: 14px; }\n.wtt-exam .ex-path { padding: 0; margin: 0; }\n.wtt-exam .ex-path li { position: relative; }\n.wtt-exam .ex-path li:not(:last-child)::before { content: \"\"; position: absolute; height: calc(100% - 19px); top: calc(50% + 10px); left: 8px; border-left: 2px dotted var(--ex-line); }\n.wtt-exam .ex-path i { display: grid; place-content: center; font-size: 13px; font-style: normal; width: 18px; height: 18px; border: 2px solid var(--ex-line); border-radius: 50%; }\n.wtt-exam .ex-path [aria-current] { color: var(--ex-brand); font-weight: 650; }\n.wtt-exam .ex-path [aria-current] i { border-color: currentColor; background: currentColor; box-shadow: inset 0 0 0 3px var(--ex-bg); }\n.wtt-exam .ex-path .is-done i { background: #137965; border-color: #137965; color: white; }\n.wtt-exam .ex-desk-tools { display: flex; justify-content: space-between; align-items: baseline; gap: 6px; flex-wrap: wrap; }\n.wtt-exam .ex-totals { font-size: 14px; color: var(--ex-muted); }\n.wtt-exam .ex-totals b { color: var(--ex-ink); }\n.wtt-exam .ex-print { margin-inline-start: auto; }\n.wtt-exam .ex-history { display: flex; align-items: center; gap: 18px; padding-block: 17px; border-bottom: 1px solid var(--ex-line); }\n.wtt-exam .ex-history > div { flex: 1; overflow-wrap: anywhere; }\n.wtt-exam .ex-history small { margin-top: 3px; }\n.wtt-exam .ex-recent { margin-top: 12px; }\n.wtt-exam .ex-recent h2 { font-size: 20px; }\n.wtt-exam .ex-recent > .ex-row { border-bottom: 1px solid var(--ex-line); padding-block-end: 8px; }\n.wtt-exam .ex-recent > small { margin-top: 12px; }\n.wtt-exam .ex-week { border-inline-start: 3px solid var(--ex-brand); padding: 8px 14px; border-bottom: 0; }\n.wtt-exam .ex-back { display: flex; align-items: center; gap: 14px; justify-content: space-between; }\n.wtt-exam .ex-back button { min-height: 36px; flex-shrink: 0; }\n.wtt-exam .ex-back small { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }\n.wtt-exam.ex-focus { scroll-padding-block: 14px 95px; padding-block: 14px; }\n.wtt-exam.ex-focus :is(.ex-body,.ex-busy,.ex-error) { max-width: 780px; }\n.wtt-exam .ex-solving { padding-bottom: 0; gap: 12px; overflow: clip; }\n.wtt-exam .ex-task { display: grid; grid-template-columns: minmax(0,1fr); gap: 12px; align-content: start; }\n.wtt-exam .ex-task > .ex-row { padding-block: 0; border: 0; }\n.wtt-exam .ex-solving .ex-progress-track { height: 5px; background: var(--ex-line); }\n.wtt-exam .ex-solving h2 { margin-bottom: 6px; }\n.wtt-exam .ex-solving h2:focus { outline: none; }\n.wtt-exam .ex-solving .ex-option { position: relative; align-items: center; gap: 14px; padding: 12px 16px; min-height: 56px; }\n.wtt-exam .ex-option input { position: absolute; width: 1px; height: 1px; opacity: 0; }\n.wtt-exam .ex-option:has(:focus-visible) { outline: 2px solid var(--ex-brand); outline-offset: 2px; }\n.wtt-exam .ex-option:has(input:disabled) { cursor: default; }\n.wtt-exam .ex-option:has(input:enabled):hover { border-color: var(--ex-brand); }\n.wtt-exam .ex-option .ex-letter { display: grid; place-content: center; width: 30px; height: 30px; border-radius: 50%; flex: none; border: 1px solid var(--ex-line); font-size: 14px; font-weight: 600; }\n.wtt-exam .ex-option:has(input[type=checkbox]) .ex-letter { border-radius: 7px; }\n.wtt-exam .ex-option:has(:checked) .ex-letter { background: #2455ca; border-color: transparent; color: white; }\n.wtt-exam .ex-option.ex-right .ex-letter { background: #137965; border-color: transparent; color: white; }\n.wtt-exam .ex-option.ex-wrong .ex-letter { border-color: currentColor; }\n.wtt-exam .ex-option.ex-wrong:has(:checked) .ex-letter { background: #b3363b; }\n.wtt-exam .ex-option b { flex: none; }\n.wtt-exam .ex-feedback { scroll-margin-top: 10px; }\n.wtt-exam .ex-feedback h3 { font-size: 19px; margin: 0; }\n.wtt-exam .ex-solve-bar {\n  display: flex; align-items: center; justify-content: space-between; gap: 12px; background: var(--ex-bg);\n  position: sticky; bottom: -14px; z-index: 1; border-top: 1px solid var(--ex-line); padding-block: 13px;\n}\n.wtt-exam .ex-solve-bar button { min-width: 115px; height: 44px; font-size: 16px; border-radius: 9px; }\n.wtt-exam .ex-grade { color: var(--ex-muted); }\n.wtt-exam .ex-grade b { font-size: 34px; color: var(--ex-ink); font-weight: 650; }\n.wtt-exam .ex-result-columns, .wtt-exam .ex-card-pane {\n  display: grid; grid-template-columns: minmax(0,1fr); gap: 16px; align-content: start;\n}\n.wtt-exam .ex-card-pane h3, .wtt-exam .ex-card-pane p { margin: 0; }\n.wtt-exam .ex-card-pane h3 { font-size: 18px; }\n.wtt-exam .ex-live-sheet { display: none; }\n.wtt-exam .ex-sheet { display: grid; grid-template-columns: repeat(auto-fill,minmax(56px,1fr)); gap: 8px; }\n.wtt-exam .ex-sheet > span {\n  display: grid; place-content: center; min-height: 42px; border: 1px solid var(--ex-line);\n  border-radius: 8px; color: var(--ex-muted); background: var(--ex-bg);\n}\n.wtt-exam .ex-sheet [aria-current] { background: #2455ca; border-color: transparent; color: white; font-weight: 600; }\n@container (min-width: 740px) {\n  .wtt-exam.ex-focus .ex-body:has(.ex-solving, .ex-result) { max-width: 1280px; }\n  .wtt-exam .ex-solving, .wtt-exam .ex-result-columns {\n    --exam-pad: clamp(20px, 2.3cqw, 32px);\n    max-width: none; grid-template-columns: minmax(0, 3fr) minmax(310px, 2fr); gap: 0;\n  }\n  .wtt-exam .ex-solving { padding: 0; }\n  .wtt-exam .ex-task {\n    padding: var(--exam-pad); min-height: min(390px, 53dvh); max-height: max(250px, 100dvh - 160px);\n    overflow: auto; scroll-padding: 12px;\n  }\n  .wtt-exam .ex-task textarea { min-height: 200px; }\n  .wtt-exam .ex-solve-bar { grid-area: 2 / 1; margin-inline: var(--exam-pad); bottom: 0; }\n  .wtt-exam .ex-solving > :is(.ex-live-sheet, .ex-feedback) {\n    display: grid; grid-area: 1 / 2 / 3 / 3; contain: size; overflow: auto;\n    padding: var(--exam-pad); border: 0; border-left: 1px solid var(--ex-line);\n    background: color-mix(in srgb, var(--ex-brand) 3%, var(--ex-bg));\n  }\n  .wtt-exam .ex-card-pane .ex-sheet { overflow: auto; scroll-padding: 4px; }\n  .wtt-exam .ex-sheet button:focus-visible { outline-offset: -3px; }\n  .wtt-exam .ex-result-columns > .ex-stack { padding-right: var(--exam-pad); }\n  .wtt-exam .ex-result-columns .ex-card-pane {\n    border-left: 1px solid var(--ex-line); padding-left: var(--exam-pad); max-height: 65dvh; overflow: auto;\n  }\n}\n.wtt-exam .ex-sheet button { display: flex; align-items: center; justify-content: center; gap: 4px; min-width: 49px; min-height: 42px; font: inherit; color: var(--ex-ink); background: color-mix(in srgb, var(--mark) 9%, var(--ex-bg)); border: 1px solid color-mix(in srgb, var(--mark) 45%, var(--ex-line)); border-radius: 8px; cursor: pointer; }\n.wtt-exam .ex-sheet button:is(:hover,:focus-visible) { border-color: var(--ex-brand); }\n.wtt-exam .ex-sheet [data-mark=miss] { --mark: #da5757; }\n.wtt-exam .ex-sheet [data-mark=help] { --mark: #d79a38; }\n.wtt-exam .ex-sheet [data-mark=right] { --mark: #279c7f; }\n@container (max-width: 740px) {\n  .wtt-exam .ex-desk { grid-template-columns: minmax(0, 1fr); }\n  .wtt-exam .ex-desk .ex-cover { border-radius: 17px 17px 0 0; min-height: 200px; }\n  .wtt-exam .ex-rail { padding: 16px 22px; }\n  .wtt-exam .ex-rail-link, .wtt-exam .ex-path li { min-height: 43px; }\n  .wtt-exam .ex-rail .ex-row { margin-bottom: 4px; }\n  .wtt-exam .ex-history { gap: 10px; }\n}\n@container (max-width: 480px) {\n  .wtt-exam .ex-cover-copy { max-width: none; }\n  .wtt-exam .ex-workbook { top: 68px; width: 103px; right: 8px; }\n  .wtt-exam .ex-cover-copy :is(h2,p) { max-width: calc(100% - 78px); }\n  .wtt-exam .ex-cover .ex-actions { gap: 12px; margin-top: 16px; }\n  .wtt-exam .ex-head select { max-width: min(65cqw, 230px); }\n  .wtt-exam .ex-head .ex-actions { max-width: 100%; gap: 6px; }\n  .wtt-exam .ex-body nav { justify-content: space-between; gap: 0; }\n  .wtt-exam .ex-body nav button { padding-inline: 4px; font-size: 16px; }\n  .wtt-exam .ex-solving .ex-option { gap: 9px; padding: 10px 12px; }\n  .wtt-exam .ex-grade b { font-size: 28px; }\n}\n@media (prefers-reduced-motion: reduce) {\n  .wtt-exam .ex-progress-fill { transition: none; }\n}\n\n.wtt-exam .ex-help-tools { display: flex; gap: 10px; align-items: start; flex-wrap: wrap; }\n.wtt-exam .ex-help-tools .ex-explainer { margin: 0; }\n.wtt-exam .ex-help-tools > :is(.ex-follow:has([aria-expanded=true]), .ex-explainer:has(.ex-explainer-body)) { width: 100%; min-width: 0; }\n.wtt-exam .ex-sheet [data-mark=help] span { font-size: 12px; }\n.wtt-exam .ex-sheet [data-mark=help] { padding-inline: 2px; }\n/* 错题集 */\n.wtt-exam .ex-review-links { gap: 8px; font-size: 15px; }\n.wtt-exam .ex-review-links button:first-child { color: var(--ex-muted); padding-inline-start: 0; margin-right: auto; }\n.wtt-exam .ex-review-links [aria-pressed=true] { color: var(--ex-ink); font-weight: 650; text-decoration: none; }\n.wtt-exam .ex-retry-banner {\n  display: flex; gap: clamp(14px,2.4cqw,28px); align-items: center;\n  background: #132b59; color: white; padding: 20px clamp(20px,3cqw,36px);\n  border-radius: 16px;\n}\n.wtt-exam .ex-retry-banner svg { width: 102px; flex: none; }\n.wtt-exam .ex-retry-banner h2 { font-size: clamp(21px,2.8cqw,26px); line-height: 1.4; color: white; }\n.wtt-exam .ex-retry-banner p { margin-top: 5px; font-size: 14px; color: #c9ddfc; }\n.wtt-exam .ex-retry-banner button {\n  margin-inline-start: auto; padding: 0 23px; height: 44px; color: #132b59; background: white;\n  border: 0; font: inherit; font-weight: 650; cursor: pointer; border-radius: 10px;\n}\n.wtt-exam .ex-retry-banner button:hover { background: #dceaff; }\n.wtt-exam .ex-retry-banner button:focus-visible { outline-color: #f7bc58; }\n.wtt-exam .ex-error-list { margin-top: 22px; }\n.wtt-exam .ex-error-tools, .wtt-exam .ex-error-tools > div,\n.wtt-exam .ex-error-item, .wtt-exam .ex-error-pager { display: flex; align-items: center; gap: 16px; }\n.wtt-exam .ex-error-tools { justify-content: space-between; padding-bottom: 10px; flex-wrap: wrap; }\n.wtt-exam .ex-error-tools button, .wtt-exam .ex-error-item {\n  font: inherit; cursor: pointer; border: 0; background: transparent; color: var(--ex-muted); padding: 0;\n}\n.wtt-exam .ex-error-tools button { padding-block: 5px; border-bottom: 2px solid transparent; }\n.wtt-exam .ex-error-tools [aria-pressed=true] { color: var(--ex-brand); border-color: currentColor; font-weight: 650; }\n.wtt-exam .ex-error-tools input[type=search] { width: 234px; padding: 7px 12px; font-size: 14px; border-radius: 9px; }\n.wtt-exam .ex-error-list article { border-top: 1px solid var(--ex-line); }\n.wtt-exam .ex-error-item { width: 100%; justify-content: space-between; text-align: left; padding: 13px 6px; }\n.wtt-exam .ex-error-item > span:first-child { min-width: 0; margin-right: auto; }\n.wtt-exam .ex-see-error { flex: none; font-size: 14px; margin-right: -10px; }\n.wtt-exam .ex-error-item:is(:hover,:focus-visible) .ex-see-error { color: var(--ex-brand); }\n.wtt-exam .ex-error-item strong { display: block; font-weight: 450; color: var(--ex-ink); overflow-wrap: anywhere; }\n.wtt-exam .ex-error-item[aria-expanded=false] strong {\n  display: -webkit-box; -webkit-line-clamp: 1; -webkit-box-orient: vertical; overflow: hidden;\n}\n.wtt-exam .ex-error-item:is(:hover,:focus-visible) { background: color-mix(in srgb, var(--ex-brand) 6%, transparent); }\n.wtt-exam .ex-error-item:is(:hover,:focus-visible,[aria-expanded=true]) strong { color: var(--ex-brand); }\n.wtt-exam .ex-error-item svg { flex: none; }\n.wtt-exam .ex-error-item[aria-expanded=true] svg { transform: rotate(180deg); }\n.wtt-exam .ex-error-item small { display: flex; align-items: center; gap: 12px; white-space: nowrap; margin-top: 3px; }\n.wtt-exam .ex-error-item small span { overflow: hidden; text-overflow: ellipsis; }\n.wtt-exam .ex-correction {\n  padding: 16px; background: var(--ex-bg); border-radius: 10px; margin-bottom: 14px; overflow-wrap: anywhere;\n}\n.wtt-exam .ex-correction .ex-source { margin-block: 14px 10px; }\n.wtt-exam .ex-error-list:focus { outline: none; }\n.wtt-exam .ex-error-item, .wtt-exam .ex-error-list { scroll-margin-top: 12px; }\n.wtt-exam .ex-comparison { padding: 12px 16px; background: color-mix(in srgb,var(--ex-brand) 6%,transparent); border-radius: 9px; display: flex; flex-wrap: wrap; gap: 12px 44px; margin-block: 15px; }\n.wtt-exam .ex-comparison > div { white-space: pre-wrap; min-width: 0; }\n.wtt-exam .ex-comparison > div:last-child { font-weight: 600; }\n.wtt-exam .ex-error-pager { justify-content: center; border-top: 1px solid var(--ex-line); padding: 14px 0; }\n.wtt-exam .ex-all-retry { display: block; margin-inline: auto; font-size: 14px; }\n@container (max-width: 620px) {\n  .wtt-exam .ex-retry-banner svg, .wtt-exam .ex-see-error { display: none; }\n  .wtt-exam .ex-error-item[aria-expanded=false] strong { -webkit-line-clamp: 2; }\n  .wtt-exam .ex-error-tools { gap: 10px; }\n  .wtt-exam .ex-error-tools input[type=search] { width: 100%; }\n  .wtt-exam .ex-review-links { gap: 2px; font-size: 14px; }\n  .wtt-exam .ex-review-links button { padding-inline: 4px; }\n}\n@container (max-width: 460px) {\n  .wtt-exam .ex-retry-banner { display: grid; grid-template-columns: 1fr; padding: 18px; }\n  .wtt-exam .ex-retry-banner button { width: 100%; }\n  .wtt-exam .ex-error-item { padding-inline: 0; gap: 6px; }\n}\n\n/* 学习地图 */\n.wtt-exam:has(.ex-study-top) { padding: clamp(14px, 1.6vw, 26px); }\n.wtt-exam:has(.ex-study-top) :is(.ex-head, .ex-body, .ex-busy, .ex-error) { max-width: none; margin-inline: 0; }\n.wtt-exam:has(.ex-study-top) .ex-head { margin-bottom: 12px; }\n.wtt-exam:has(.ex-study-top) .ex-head select { max-width: min(52cqw, 380px); }\n.wtt-exam:has(.ex-atlas) { container: atlas / size; display: flex; flex-direction: column; }\n.wtt-exam:has(.ex-atlas) .ex-head { margin-top: 0; }\n.wtt-exam .ex-body:has(.ex-atlas) { flex: 1; min-height: 0; display: grid; grid-template-rows: auto auto minmax(410px, 1fr); margin-block: 0; }\n.wtt-exam .ex-body:has(.ex-atlas):has(.ex-map-settings) { grid-template-rows: auto auto auto minmax(410px, 1fr); }\n.wtt-exam .ex-body:has(.ex-study-top) nav { margin-bottom: 12px; }\n@container (min-width: 760px) {\n  .wtt-exam .ex-body:has(.ex-study-top) { display: grid; grid-template-columns: minmax(0,1fr) auto; align-content: start; }\n  .wtt-exam .ex-body:has(.ex-study-top) > :not(nav, .ex-study-top) { grid-column: 1 / -1; }\n  .wtt-exam .ex-body:has(.ex-atlas) { grid-template-rows: auto minmax(410px, 1fr); }\n  .wtt-exam .ex-body:has(.ex-atlas):has(.ex-map-settings) { grid-template-rows: auto auto minmax(410px, 1fr); }\n  .wtt-exam .ex-body .ex-study-top { margin-bottom: 12px; padding-bottom: 6px; gap: 22px; border-bottom: 1px solid var(--ex-line); }\n}\n.wtt-exam .ex-body:has(.ex-study-top) > .ex-stack { width: 100%; max-width: 1100px; justify-self: center; }\n.wtt-exam .ex-study-top, .wtt-exam .ex-route {\n  display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;\n  font-size: 14px; margin-bottom: 16px;\n}\n.wtt-exam .ex-map-settings { margin-bottom: 16px; justify-content: flex-end; }\n.wtt-exam .ex-atlas {\n  display: grid; grid-template-columns: clamp(224px, 21%, 300px) minmax(0,1fr);\n  min-width: 0; min-height: 0; grid-template-rows: minmax(0, 1fr);\n  border: 1px solid var(--ex-line); border-radius: 15px; background: var(--ex-bg);\n  overflow: hidden; overflow-wrap: anywhere;\n  --atlas-blue: #2455ca;\n  --atlas-tint: color-mix(in srgb, var(--ex-brand) 11%, var(--ex-bg));\n}\n.wtt-exam .ex-course-index {\n  display: flex; flex-direction: column; min-height: 0; min-width: 0; border-right: 1px solid var(--ex-line);\n  background: color-mix(in srgb, var(--ex-brand) 3%, var(--ex-bg));\n}\n.wtt-exam .ex-index-head { padding: 20px; }\n.wtt-exam .ex-index-head strong { font-size: 18px; }\n.wtt-exam .ex-index-head small { margin: 8px 0; }\n.wtt-exam .ex-index-head input[type=search] { width: 100%; margin-top: 18px; font-size: 14px; padding: 7px 10px; }\n.wtt-exam .ex-index-head .ex-progress-track { height: 5px; }\n.wtt-exam .ex-index-scroll { padding: 0 11px 20px; }\n.wtt-exam .ex-index-scroll { overflow-y: auto; min-width: 0; }\n.wtt-exam .ex-index-scroll > div + div { margin-top: 4px; }\n.wtt-exam :is(.ex-chapter,.ex-node) {\n  display: flex; align-items: center; text-align: left; width: 100%; position: relative;\n  gap: 10px; padding: 9px; border: none; background: transparent; cursor: pointer;\n  color: var(--ex-ink); font: inherit; font-size: 15px; line-height: 1.5; border-radius: 8px;\n}\n.wtt-exam .ex-chapter { font-weight: 600; padding-block: 11px; }\n.wtt-exam .ex-chapter > span { color: var(--ex-muted); width: 12px; text-align: center; flex: none; }\n.wtt-exam .ex-chapter small { margin-inline-start: auto; flex: none; font-weight: 400; }\n.wtt-exam .ex-chapter:disabled { cursor: default; opacity: 1; }\n.wtt-exam .ex-chapter ~ .ex-node { padding-left: 28px; }\n.wtt-exam .ex-chapter ~ .ex-node::before {\n  content: ''; position: absolute; left: 15px; top: 0; height: 100%; border-left: 1px solid var(--ex-line);\n}\n.wtt-exam .ex-chapter ~ .ex-node:last-child::before { height: 50%; }\n.wtt-exam .ex-chapter ~ .ex-node::after {\n  content: ''; position: absolute; left: 15px; top: 50%; width: 9px; border-top: 1px solid var(--ex-line);\n}\n.wtt-exam .ex-node-dot { flex: none; width: 17px; text-align: center; font-size: 16px; font-weight: 650; }\n.wtt-exam .ex-atlas [data-level=good] { color: light-dark(#13735e, #68d4b7); }\n.wtt-exam .ex-atlas [data-level=warn] { color: light-dark(#99500a, #ffbc68); }\n.wtt-exam .ex-atlas [data-level=idle] { color: var(--ex-muted); }\n.wtt-exam :is(.ex-node,.ex-chapter):enabled:hover { background: color-mix(in srgb, var(--ex-brand) 6%, transparent); }\n.wtt-exam .ex-node[aria-current] { color: var(--ex-brand); background: var(--atlas-tint); font-weight: 600; }\n@container atlas (width > 720px) {\n  .wtt-exam .ex-atlas[data-folded=true] { grid-template-columns: minmax(0,1fr); }\n  .wtt-exam .ex-atlas[data-folded=true] .ex-course-index { display: none; }\n}\n.wtt-exam .ex-reader {\n  min-width: 0; overflow: auto; display: grid; grid-template-rows: auto auto minmax(240px,1fr);\n  --read-pad: clamp(20px, 2cqw, 34px); container: lesson / inline-size;\n}\n.wtt-exam .ex-reader:focus { outline: none; }\n.wtt-exam .ex-route { flex-wrap: nowrap; margin: 0; padding: 15px var(--read-pad) 0; }\n.wtt-exam .ex-directory-toggle { display: inline-flex; align-items: center; gap: 6px; padding: 0; flex: none; color: var(--ex-muted); }\n.wtt-exam .ex-route > small { margin-right: auto; padding-left: 12px; border-left: 1px solid var(--ex-line); font-size: 14px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }\n.wtt-exam .ex-route > div { flex: none; }\n.wtt-exam .ex-route button:not(.ex-link) { font-size: 20px; min-width: 32px; height: 32px; }\n.wtt-exam .ex-reading-head {\n  display: flex; flex-wrap: wrap; gap: 14px; align-items: center; justify-content: space-between;\n  padding: 14px var(--read-pad) 20px; border-bottom: 1px solid var(--ex-line);\n}\n.wtt-exam .ex-reading-title { flex: 1 1 265px; min-width: 0; }\n.wtt-exam .ex-reading-title h2 { font-size: clamp(23px,2.5cqw,28px); line-height: 1.4; text-wrap: pretty; }\n.wtt-exam .ex-reading-title small { display: flex; flex-wrap: wrap; gap: 2px 14px; margin-top: 6px; font-size: 14px; }\n.wtt-exam .ex-reading-head button { height: 39px; padding-inline: 15px; border-radius: 9px; font: inherit; font-size: 15px; font-weight: 550; }\n.wtt-exam .ex-reading-head button[aria-expanded] { min-width: 7.6em; }\n.wtt-exam .ex-reading-head button:last-child:not([aria-expanded]) { background: var(--atlas-blue); color: white; border: 1px solid transparent; }\n.wtt-exam .ex-reading-head button:last-child:hover { filter: brightness(1.12); }\n.wtt-exam .ex-panes { min-height: 0; display: grid; grid-template-columns: minmax(0,1fr); grid-template-rows: minmax(0,1fr); }\n.wtt-exam .ex-original, .wtt-exam .ex-lesson-text { min-width: 0; overflow: auto; padding: 22px var(--read-pad) 36px; }\n.wtt-exam .ex-original > *, .wtt-exam .ex-lesson-text > * { max-width: 790px; margin-inline: auto; }\n.wtt-exam .ex-original .ex-synopsis { font-size: 17px; line-height: 1.8; padding-left: 16px; border-left: 3px solid var(--ex-brand); margin-bottom: 24px; }\n.wtt-exam .ex-reader .ex-markdown, .wtt-exam .ex-reader .ex-markdown :is(p, li) { font-size: 16px; line-height: 1.85; }\n.wtt-exam .ex-reader .ex-markdown table :is(th, td) { font-size: 14px; }\n.wtt-exam .ex-reading h3 { font-size: 17px; margin: 0 0 12px; }\n.wtt-exam .ex-reading > div + div { margin-top: 22px; }\n.wtt-exam .ex-reading > div > small { margin-top: 10px; }\n.wtt-exam .ex-reader .ex-explainer-body {\n  grid-template-rows: auto minmax(0,1fr); grid-template-columns: minmax(0,1fr); gap: 0; padding: 0; border: 0;\n  border-radius: 0; background: color-mix(in srgb,var(--ex-brand) 3%,var(--ex-bg));\n}\n.wtt-exam .ex-explainer-body { min-height: 0; min-width: 0; container: explanation / inline-size; }\n.wtt-exam .ex-reader .ex-explainer-body { container-type: size; }\n.wtt-exam .ex-reader .ex-version-list { max-height: min(230px, 100cqh - 104px); }\n.wtt-exam .ex-explainer-body[hidden] { display: none; }\n.wtt-exam .ex-lesson-tools { position: relative; display: grid; grid-template-columns: 1fr auto; gap: 8px; align-items: center; font-size: 14px; }\n.wtt-exam .ex-reader .ex-lesson-tools { margin: 0 var(--read-pad); padding: 15px 0; border-bottom: 1px solid var(--ex-line); }\n.wtt-exam .ex-lesson-tools strong { font-size: 16px; margin-right: auto; }\n.wtt-exam .ex-lesson-tools .ex-switch { flex-wrap: nowrap; grid-column: 1 / -1; }\n.wtt-exam .ex-lesson-tools .ex-switch button { padding: 4px 8px; font-size: 14px; }\n.wtt-exam .ex-lesson-tools .ex-switch [aria-pressed=true] { color: var(--ex-brand); }\n.wtt-exam .ex-regenerate { display: inline-flex; align-items: center; gap: 4px; color: var(--ex-muted); padding: 6px 0 6px 4px; }\n.wtt-exam .ex-version-tools { display: flex; align-items: center; gap: 16px; }\n.wtt-exam .ex-versions { padding: 6px 0; }\n.wtt-exam .ex-versions[data-single=true], .wtt-exam .ex-versions span + span,\n.wtt-exam .ex-version-list .ex-inside { display: none; }\n.wtt-exam .ex-version-list {\n  position: absolute; z-index: 2; right: 0; top: calc(100% - 4px); width: min(100%, 310px);\n  max-height: min(230px, 30vh); overflow: auto; overscroll-behavior: contain;\n  padding: 5px; border-radius: 11px; border: 1px solid var(--ex-line);\n  background: var(--ex-bg); box-shadow: 0 8px 24px #0002;\n}\n.wtt-exam .ex-version-list button { width: 100%; padding: 8px 10px; border-radius: 7px; }\n.wtt-exam .ex-version-list button:not(.ex-regenerate) { display: grid; grid-template-columns: auto 1fr; align-items: center; gap: 2px 8px; }\n.wtt-exam .ex-version-list button:hover, .wtt-exam .ex-version-list button[aria-current] {\n  background: color-mix(in srgb, var(--ex-brand) 10%, transparent); text-decoration: none;\n}\n.wtt-exam .ex-version-list small:nth-child(2) { text-align: right; }\n.wtt-exam .ex-version-list small:last-child { grid-column: 1 / -1; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }\n.wtt-exam .ex-old-version { margin-bottom: 10px; color: light-dark(#99500a, #ffbc68); }\n.wtt-exam .ex-explain-error { grid-column: 1 / -1; display: flex; align-items: center; gap: 10px; width: 100%; color: light-dark(#99301c, #ffa696); }\n.wtt-exam .ex-explain-error span { max-height: 3.4em; overflow: auto; overflow-wrap: anywhere; }\n.wtt-exam .ex-explain-error button { flex: none; }\n@container explanation (max-width: 380px) {\n  .wtt-exam .ex-version-tools > .ex-regenerate, .wtt-exam .ex-versions span:first-child { display: none; }\n  .wtt-exam .ex-versions[data-single=true], .wtt-exam .ex-versions span + span { display: inline; }\n  .wtt-exam .ex-version-list .ex-inside { display: flex; }\n}\n.wtt-exam .ex-lesson-text .ex-markdown > :first-child { margin-top: 0; }\n.wtt-exam .ex-help-tools .ex-lesson-text { padding: 4px 0; }\n.wtt-exam .ex-help-tools .ex-explainer { justify-items: start; }\n.wtt-exam .ex-help-tools .ex-explainer-body { width: 100%; scroll-margin-top: 56px; grid-template-columns: minmax(0,1fr); }\n.wtt-exam .ex-help-tools .ex-lesson-tools { grid-template-columns: 1fr auto auto; }\n.wtt-exam .ex-help-tools .ex-version-tools { display: contents; }\n.wtt-exam .ex-help-tools .ex-version-list { position: static; grid-column: 1 / -1; width: 100%; box-shadow: none; }\n.wtt-exam .ex-mobile-directory, .wtt-exam .ex-side-close { display: none; }\n@container lesson (min-width: 850px) {\n  .wtt-exam .ex-side-close { display: inline; }\n  .wtt-exam .ex-show-source { display: none; }\n  .wtt-exam .ex-panes[data-compare=true] { grid-template-columns: minmax(0,1.12fr) minmax(405px,1fr); }\n  .wtt-exam .ex-reader .ex-explainer-body { border-left: 1px solid var(--ex-line); }\n}\n@container lesson (width < 850px) {\n  .wtt-exam .ex-panes > * { grid-area: 1 / 1; }\n  .wtt-exam .ex-panes[data-compare=true] .ex-original { visibility: hidden; }\n}\n@container atlas (max-width: 720px) {\n  .wtt-exam .ex-atlas { grid-template-columns: minmax(0,1fr); }\n  .wtt-exam .ex-course-index { border: none; }\n  .wtt-exam .ex-atlas[data-directory=false] .ex-course-index,\n  .wtt-exam .ex-atlas[data-directory=true] .ex-reader { display: none; }\n  .wtt-exam .ex-mobile-directory { display: inline-flex; flex: none; font-size: 14px; }\n  .wtt-exam .ex-directory-toggle { display: none; }\n}\n@container lesson (max-width: 560px) {\n  .wtt-exam .ex-reading-head { gap: 10px; padding-block: 10px 14px; }\n  .wtt-exam .ex-reading-head button { font-size: 14px; padding-inline: 10px; }\n  .wtt-exam .ex-reading-title small { font-size: 13px; gap: 2px 10px; }\n  .wtt-exam .ex-reading-head .ex-actions { gap: 8px; }\n  .wtt-exam .ex-original .ex-synopsis { font-size: 16px; margin-bottom: 16px; }\n  .wtt-exam .ex-reader .ex-lesson-tools { padding: 10px 0; }\n}\n";document.head.append(style);return ()=>style.remove()});return plugin.apply(ctx)}}}});