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

// src/math-desk.jsx
var import_react2 = require("react");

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

// src/math.mjs
var mediaPattern = /!\[([^\]\n]*)\]\(wtt:([a-f0-9]{64})\)/g;
var causes = ["\u8BFB\u9898", "\u770B\u56FE", "\u516C\u5F0F", "\u8BA1\u7B97", "\u63A8\u7406", "\u4E66\u5199"];
var drawKinds = ["\u76F4\u89D2\u4E09\u89D2\u5F62", "\u4E00\u6B21\u51FD\u6570", "\u4E8C\u6B21\u51FD\u6570"];
function graphProblem(kind, a, b, c = 0, flip = false) {
  if (![a, b, c].every((v) => Number.isInteger(v) && Math.abs(v) <= 12) || !a || !drawKinds.includes(kind))
    throw Error("\u53C2\u6570\u9700\u4E3A \u221212 \u5230 12 \u7684\u6574\u6570\uFF0Ca \u4E0D\u80FD\u4E3A 0");
  const triangle = kind === drawKinds[0], quad = kind === drawKinds[2];
  if (triangle && (a < 1 || b < 1)) throw Error("\u76F4\u89D2\u8FB9\u957F\u5EA6\u9700\u4E3A\u6B63\u6570");
  const sign = (n) => n < 0 ? String(n) : "+" + n;
  const term = (n, first = false) => (n < 0 ? "-" : first ? "" : "+") + (Math.abs(n) === 1 ? "" : Math.abs(n)) + "x";
  const expr = term(a, true) + (quad ? "^2" + (b ? term(b) : "") + (c ? sign(c) : "") : b ? sign(b) : "");
  const sq = a * a + b * b;
  let f = Math.floor(Math.sqrt(sq));
  while (sq % (f * f)) f--;
  const answer = triangle ? f * f === sq ? String(f) : (f === 1 ? "" : String(f)) + "\\sqrt{" + sq / (f * f) + "}" : String(quad ? 4 * a + 2 * b + c : 2 * a + b);
  return {
    type: "fill",
    topic: triangle ? "\u52FE\u80A1\u5B9A\u7406" : kind,
    stem: triangle ? "\u5982\u56FE\uFF0C$\\angle ACB=90^\\circ$\uFF0C$AC=" + a + "$\uFF0C$BC=" + b + "$\uFF0C\u6C42\u659C\u8FB9 $AB$ \u7684\u957F\uFF08\u53EF\u7528\u6839\u5F0F\uFF09\u3002" : "\u5982\u56FE\uFF0C\u51FD\u6570 $y=" + expr + "$\u3002\u6C42 $x=2$ \u65F6\u7684\u51FD\u6570\u503C\u3002",
    reference: answer.includes("sqrt") ? "$" + answer + "$" : answer,
    explanation: triangle ? "\u6839\u636E\u52FE\u80A1\u5B9A\u7406\uFF0C$AB^2=" + a + "^2+" + b + "^2=" + sq + "$\u3002\n\u659C\u8FB9\u957F\u53D6\u6B63\u503C\uFF0C$AB=" + answer + "$\u3002" : "\u628A $x=2$ \u4EE3\u5165 $y=" + expr + "$\u3002\n\u6309\u5148\u4E58\u65B9\u540E\u4E58\u52A0\u7684\u987A\u5E8F\u7B97\u5F97 $y=" + answer + "$\u3002",
    drawing: { kind, a, b, c, flip },
    options: [],
    answer: [],
    rubric: []
  };
}

// src/exam.mjs
var types = {
  single: "\u5355\u9009",
  multi: "\u591A\u9009",
  judge: "\u5224\u65AD",
  essay: "\u89E3\u7B54 / \u8BAE\u8BBA",
  fill: "\u586B\u7A7A"
};
var RETRY_SIZE = 5;
var RETRY_TITLE = "\u9519\u9898\u5C0F\u7EC3";
var MAX_PAPER_SIZE = 60;
var MODEL_BATCH_SIZE = 16;
function validCounts(counts) {
  if (!counts || typeof counts !== "object" || Object.keys(counts).some((k) => !Object.hasOwn(types, k))) return false;
  const values = Object.keys(types).map((key) => key === "fill" && !Object.hasOwn(counts, key) ? 0 : counts[key]);
  const total = values.reduce((n, value) => n + value, 0);
  return values.every((n) => Number.isInteger(n) && n >= 0) && total >= 1 && total <= MAX_PAPER_SIZE;
}
var labels = {
  single: "\u5355\u9879\u9009\u62E9|\u5355\u9009",
  multi: "\u591A\u9879\u9009\u62E9|\u591A\u9009",
  judge: "\u5224\u65AD|\u662F\u975E",
  essay: "\u8BAE\u8BBA|\u8BBA\u8FF0|\u7B80\u7B54|\u89E3\u7B54",
  fill: "\u586B\u7A7A"
};
var isImageName = (name2) => /\.(?:png|jpe?g|webp|tiff?|bmp)$/i.test(name2);
var questionNumber = /^(?:第\s*\d+\s*题|\d+\s*[.、)])\s*/;
var answerLabel = /(?:【(?:参考答案|正确答案|答案)】\s*:?|(?:参考答案|正确答案|答案)\s*[:：])\s*/;
function unlabelledType(text2) {
  const [stem, answer = ""] = text2.split(answerLabel);
  if (/^(?:正确|错误|对|错|[√×✓✗])(?:[\s。.,，]|$)/.test(answer.trim())) return "judge";
  if (/(?:^|\s)A[.、):\s]+(?:正确|对)\s+(?:B[.、):\s]+)(?:错误|错)(?:\s|$)/i.test(stem)) return "judge";
  const letters4 = answer.trim().match(/^([A-J](?:[\s、,，和及]*[A-J])*)(?=[\s。.;；(（]|$)/i);
  if (letters4) return new Set(letters4[1].toUpperCase().match(/[A-J]/g)).size > 1 ? "multi" : "single";
  const options = [...stem.matchAll(/(?:^|\s)([A-J])(?:[.、):]\s*|\s+)/gim)];
  if (new Set(options.map((m) => m[1].toUpperCase())).size >= 2) {
    return /多选|哪些|哪几|选出所有/.test(stem.split(/(?:^|\s)A[.、):\s]/i)[0]) ? "multi" : "single";
  }
  if (/简述|论述|请说明|请解释|说明理由/.test(stem)) return "essay";
  return null;
}
function inferCounts(sample = "") {
  const defaults = { single: 3, multi: 2, judge: 0, essay: 0 };
  const counts = { single: 0, multi: 0, judge: 0, essay: 0, .../填空/.test(sample) ? { fill: 0 } : {} };
  const typeName = "(\u5355\u9879\u9009\u62E9|\u591A\u9879\u9009\u62E9|\u5355\u9009|\u591A\u9009|\u5224\u65AD|\u662F\u975E|\u8BAE\u8BBA|\u8BBA\u8FF0|\u7B80\u7B54|\u89E3\u7B54|\u586B\u7A7A)";
  const badge = new RegExp("^(?:\u7B2C\\s*)?\\d+[\\s\\p{P}]*?" + typeName + "\u9898?\\s*(?:\\d+\\s*/\\s*\\d+)?\\s*$", "u");
  const heading = new RegExp("^(?:[\u4E00\u4E8C\u4E09\u56DB\u4E94\u516D\u4E03\u516B\u4E5D\u53410-9]+[\u3001.\uFF09)]\\s*)?(?:\u3010|\\[)?" + typeName + "\u9898?(?=$|[\\s(\u3010:\uFF0C,\\]\u3011])");
  let section = null, declared = 0, seen = 0, lines2 = [];
  let badgeItem = false, answerOnNextLine = false;
  function finishQuestion() {
    if (!lines2.length) return;
    if (section) seen++;
    else {
      const type = unlabelledType(lines2.join("\n"));
      if (type) counts[type]++;
    }
    lines2 = [];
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
      lines2.push(line);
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
  let title = "\u6B63\u6587", lines2 = [];
  function flush() {
    const text2 = lines2.join("\n").trim();
    if (text2) out.push({ index: out.length + 1, title, text: text2 });
    lines2 = [];
  }
  for (const line of markdown.split("\n")) {
    if (/^#{1,6}\s+/.test(line)) {
      flush();
      title = line.replace(/^#{1,6}\s+/, "").trim();
    } else if (!line.trim() || lines2.join("\n").length > 1200) flush();
    else lines2.push(line);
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

// src/markdown.jsx
var import_react = require("react");

// node_modules/katex/dist/katex.mjs
var ParseError = class _ParseError extends Error {
  // The underlying error message without any context added.
  constructor(message, token) {
    var error = "KaTeX parse error: " + message;
    var start;
    var end;
    var loc = token && token.loc;
    if (loc && loc.start <= loc.end) {
      var input = loc.lexer.input;
      start = loc.start;
      end = loc.end;
      if (start === input.length) {
        error += " at end of input: ";
      } else {
        error += " at position " + (start + 1) + ": ";
      }
      var underlined = input.slice(start, end).replace(/[^]/g, "$&\u0332");
      var left;
      if (start > 15) {
        left = "\u2026" + input.slice(start - 15, start);
      } else {
        left = input.slice(0, start);
      }
      var right;
      if (end + 15 < input.length) {
        right = input.slice(end, end + 15) + "\u2026";
      } else {
        right = input.slice(end);
      }
      error += left + underlined + right;
    }
    super(error);
    this.name = "ParseError";
    this.position = void 0;
    this.length = void 0;
    this.rawMessage = void 0;
    Object.setPrototypeOf(this, _ParseError.prototype);
    this.position = start;
    if (start != null && end != null) {
      this.length = end - start;
    }
    this.rawMessage = message;
  }
};
var uppercase = /([A-Z])/g;
var hyphenate = (str) => str.replace(uppercase, "-$1").toLowerCase();
var ESCAPE_LOOKUP = {
  "&": "&amp;",
  ">": "&gt;",
  "<": "&lt;",
  '"': "&quot;",
  "'": "&#x27;"
};
var ESCAPE_REGEX = /[&><"']/g;
var escape = (text2) => String(text2).replace(ESCAPE_REGEX, (match) => ESCAPE_LOOKUP[match]);
var getBaseElem = (group) => {
  if (group.type === "ordgroup") {
    if (group.body.length === 1) {
      return getBaseElem(group.body[0]);
    } else {
      return group;
    }
  } else if (group.type === "color") {
    if (group.body.length === 1) {
      return getBaseElem(group.body[0]);
    } else {
      return group;
    }
  } else if (group.type === "font") {
    return getBaseElem(group.body);
  } else {
    return group;
  }
};
var characterNodesTypes = /* @__PURE__ */ new Set(["mathord", "textord", "atom"]);
var isCharacterBox = (group) => characterNodesTypes.has(getBaseElem(group).type);
var protocolFromUrl = (url) => {
  var protocol = /^[\x00-\x20]*([^\\/#?]*?)(:|&#0*58|&#x0*3a|&colon)/i.exec(url);
  if (!protocol) {
    return "_relative";
  }
  if (protocol[2] !== ":") {
    return null;
  }
  if (!/^[a-zA-Z][a-zA-Z0-9+\-.]*$/.test(protocol[1])) {
    return null;
  }
  return protocol[1].toLowerCase();
};
var SETTINGS_SCHEMA = {
  displayMode: {
    type: "boolean",
    description: "Render math in display mode, which puts the math in display style (so \\int and \\sum are large, for example), and centers the math on the page on its own line.",
    cli: "-d, --display-mode"
  },
  output: {
    type: {
      enum: ["htmlAndMathml", "html", "mathml"]
    },
    description: "Determines the markup language of the output.",
    cli: "-F, --format <type>"
  },
  leqno: {
    type: "boolean",
    description: "Render display math in leqno style (left-justified tags)."
  },
  fleqn: {
    type: "boolean",
    description: "Render display math flush left."
  },
  throwOnError: {
    type: "boolean",
    default: true,
    cli: "-t, --no-throw-on-error",
    cliDescription: "Render errors (in the color given by --error-color) instead of throwing a ParseError exception when encountering an error."
  },
  errorColor: {
    type: "string",
    default: "#cc0000",
    cli: "-c, --error-color <color>",
    cliDescription: "A color string given in the format 'rgb' or 'rrggbb' (no #). This option determines the color of errors rendered by the -t option.",
    cliProcessor: (color) => "#" + color
  },
  macros: {
    type: "object",
    cli: "-m, --macro <def>",
    cliDescription: "Define custom macro of the form '\\foo:expansion' (use multiple -m arguments for multiple macros).",
    cliDefault: [],
    cliProcessor: (def, defs) => {
      defs.push(def);
      return defs;
    }
  },
  minRuleThickness: {
    type: "number",
    description: "Specifies a minimum thickness, in ems, for fraction lines, `\\sqrt` top lines, `{array}` vertical lines, `\\hline`, `\\hdashline`, `\\underline`, `\\overline`, and the borders of `\\fbox`, `\\boxed`, and `\\fcolorbox`.",
    processor: (t) => Math.max(0, t),
    cli: "--min-rule-thickness <size>",
    cliProcessor: parseFloat
  },
  colorIsTextColor: {
    type: "boolean",
    description: "Makes \\color behave like LaTeX's 2-argument \\textcolor, instead of LaTeX's one-argument \\color mode change.",
    cli: "-b, --color-is-text-color"
  },
  strict: {
    type: [{
      enum: ["warn", "ignore", "error"]
    }, "boolean", "function"],
    description: "Turn on strict / LaTeX faithfulness mode, which throws an error if the input uses features that are not supported by LaTeX.",
    cli: "-S, --strict",
    cliDefault: false
  },
  trust: {
    type: ["boolean", "function"],
    description: "Trust the input, enabling all HTML features such as \\url.",
    cli: "-T, --trust"
  },
  maxSize: {
    type: "number",
    default: Infinity,
    description: "If non-zero, all user-specified sizes, e.g. in \\rule{500em}{500em}, will be capped to maxSize ems. Otherwise, elements and spaces can be arbitrarily large",
    processor: (s) => Math.max(0, s),
    cli: "-s, --max-size <n>",
    cliProcessor: parseInt
  },
  maxExpand: {
    type: "number",
    default: 1e3,
    description: "Limit the number of macro expansions to the specified number, to prevent e.g. infinite macro loops. If set to Infinity, the macro expander will try to fully expand as in LaTeX.",
    processor: (n) => Math.max(0, n),
    cli: "-e, --max-expand <n>",
    cliProcessor: (n) => n === "Infinity" ? Infinity : parseInt(n)
  },
  globalGroup: {
    type: "boolean",
    cli: false
  }
};
function getImplicitDefault(type) {
  if (typeof type !== "string") {
    return type.enum[0];
  }
  switch (type) {
    case "boolean":
      return false;
    case "string":
      return "";
    case "number":
      return 0;
    case "object":
      return {};
    default:
      throw new Error("Unexpected schema type; settings must declare an explicit default.");
  }
}
function getDefaultValue(schema) {
  if (schema.default !== void 0) {
    return schema.default;
  }
  var type = Array.isArray(schema.type) ? schema.type[0] : schema.type;
  return getImplicitDefault(type);
}
function applySetting(target, prop, options, schema) {
  var optionValue = options[prop];
  target[prop] = optionValue !== void 0 ? schema.processor ? schema.processor(optionValue) : optionValue : getDefaultValue(schema);
}
var Settings = class {
  constructor(options) {
    if (options === void 0) {
      options = {};
    }
    this.displayMode = void 0;
    this.output = void 0;
    this.leqno = void 0;
    this.fleqn = void 0;
    this.throwOnError = void 0;
    this.errorColor = void 0;
    this.macros = void 0;
    this.minRuleThickness = void 0;
    this.colorIsTextColor = void 0;
    this.strict = void 0;
    this.trust = void 0;
    this.maxSize = void 0;
    this.maxExpand = void 0;
    this.globalGroup = void 0;
    options = options || {};
    for (var prop of Object.keys(SETTINGS_SCHEMA)) {
      var schema = SETTINGS_SCHEMA[prop];
      if (schema) {
        applySetting(this, prop, options, schema);
      }
    }
  }
  /**
   * Report nonstrict (non-LaTeX-compatible) input.
   * Can safely not be called if `this.strict` is false in JavaScript.
   */
  reportNonstrict(errorCode, errorMsg, token) {
    var strict = this.strict;
    if (typeof strict === "function") {
      strict = strict(errorCode, errorMsg, token);
    }
    if (!strict || strict === "ignore") {
      return;
    } else if (strict === true || strict === "error") {
      throw new ParseError("LaTeX-incompatible input and strict mode is set to 'error': " + (errorMsg + " [" + errorCode + "]"), token);
    } else if (strict === "warn") {
      typeof console !== "undefined" && console.warn("LaTeX-incompatible input and strict mode is set to 'warn': " + (errorMsg + " [" + errorCode + "]"));
    } else {
      typeof console !== "undefined" && console.warn("LaTeX-incompatible input and strict mode is set to " + ("unrecognized '" + strict + "': " + errorMsg + " [" + errorCode + "]"));
    }
  }
  /**
   * Check whether to apply strict (LaTeX-adhering) behavior for unusual
   * input (like `\\`).  Unlike `nonstrict`, will not throw an error;
   * instead, "error" translates to a return value of `true`, while "ignore"
   * translates to a return value of `false`.  May still print a warning:
   * "warn" prints a warning and returns `false`.
   * This is for the second category of `errorCode`s listed in the README.
   */
  useStrictBehavior(errorCode, errorMsg, token) {
    var strict = this.strict;
    if (typeof strict === "function") {
      try {
        strict = strict(errorCode, errorMsg, token);
      } catch (error) {
        strict = "error";
      }
    }
    if (!strict || strict === "ignore") {
      return false;
    } else if (strict === true || strict === "error") {
      return true;
    } else if (strict === "warn") {
      typeof console !== "undefined" && console.warn("LaTeX-incompatible input and strict mode is set to 'warn': " + (errorMsg + " [" + errorCode + "]"));
      return false;
    } else {
      typeof console !== "undefined" && console.warn("LaTeX-incompatible input and strict mode is set to " + ("unrecognized '" + strict + "': " + errorMsg + " [" + errorCode + "]"));
      return false;
    }
  }
  /**
   * Check whether to test potentially dangerous input, and return
   * `true` (trusted) or `false` (untrusted).  The sole argument `context`
   * should be an object with `command` field specifying the relevant LaTeX
   * command (as a string starting with `\`), and any other arguments, etc.
   * If `context` has a `url` field, a `protocol` field will automatically
   * get added by this function (changing the specified object).
   */
  isTrusted(context) {
    if ("url" in context && context.url && !context.protocol) {
      var protocol = protocolFromUrl(context.url);
      if (protocol == null) {
        return false;
      }
      context.protocol = protocol;
    }
    var trust = typeof this.trust === "function" ? this.trust(context) : this.trust;
    return Boolean(trust);
  }
};
var Style = class {
  constructor(id, size, cramped) {
    this.id = void 0;
    this.size = void 0;
    this.cramped = void 0;
    this.id = id;
    this.size = size;
    this.cramped = cramped;
  }
  /**
   * Get the style of a superscript given a base in the current style.
   */
  sup() {
    return styles[sup[this.id]];
  }
  /**
   * Get the style of a subscript given a base in the current style.
   */
  sub() {
    return styles[sub[this.id]];
  }
  /**
   * Get the style of a fraction numerator given the fraction in the current
   * style.
   */
  fracNum() {
    return styles[fracNum[this.id]];
  }
  /**
   * Get the style of a fraction denominator given the fraction in the current
   * style.
   */
  fracDen() {
    return styles[fracDen[this.id]];
  }
  /**
   * Get the cramped version of a style (in particular, cramping a cramped style
   * doesn't change the style).
   */
  cramp() {
    return styles[cramp[this.id]];
  }
  /**
   * Get a text or display version of this style.
   */
  text() {
    return styles[text$1[this.id]];
  }
  /**
   * Return true if this style is tightly spaced (scriptstyle/scriptscriptstyle)
   */
  isTight() {
    return this.size >= 2;
  }
};
var D = 0;
var Dc = 1;
var T = 2;
var Tc = 3;
var S = 4;
var Sc = 5;
var SS = 6;
var SSc = 7;
var styles = [new Style(D, 0, false), new Style(Dc, 0, true), new Style(T, 1, false), new Style(Tc, 1, true), new Style(S, 2, false), new Style(Sc, 2, true), new Style(SS, 3, false), new Style(SSc, 3, true)];
var sup = [S, Sc, S, Sc, SS, SSc, SS, SSc];
var sub = [Sc, Sc, Sc, Sc, SSc, SSc, SSc, SSc];
var fracNum = [T, Tc, S, Sc, SS, SSc, SS, SSc];
var fracDen = [Tc, Tc, Sc, Sc, SSc, SSc, SSc, SSc];
var cramp = [Dc, Dc, Tc, Tc, Sc, Sc, SSc, SSc];
var text$1 = [D, Dc, T, Tc, T, Tc, T, Tc];
var Style$1 = {
  DISPLAY: styles[D],
  TEXT: styles[T],
  SCRIPT: styles[S],
  SCRIPTSCRIPT: styles[SS]
};
var scriptData = [{
  // Latin characters beyond the Latin-1 characters we have metrics for.
  // Needed for Czech, Hungarian and Turkish text, for example.
  name: "latin",
  blocks: [
    [256, 591],
    // Latin Extended-A and Latin Extended-B
    [768, 879]
    // Combining Diacritical marks
  ]
}, {
  // The Cyrillic script used by Russian and related languages.
  // A Cyrillic subset used to be supported as explicitly defined
  // symbols in symbols.js
  name: "cyrillic",
  blocks: [[1024, 1279]]
}, {
  // Armenian
  name: "armenian",
  blocks: [[1328, 1423]]
}, {
  // The Brahmic scripts of South and Southeast Asia
  // Devanagari (0900–097F)
  // Bengali (0980–09FF)
  // Gurmukhi (0A00–0A7F)
  // Gujarati (0A80–0AFF)
  // Oriya (0B00–0B7F)
  // Tamil (0B80–0BFF)
  // Telugu (0C00–0C7F)
  // Kannada (0C80–0CFF)
  // Malayalam (0D00–0D7F)
  // Sinhala (0D80–0DFF)
  // Thai (0E00–0E7F)
  // Lao (0E80–0EFF)
  // Tibetan (0F00–0FFF)
  // Myanmar (1000–109F)
  name: "brahmic",
  blocks: [[2304, 4255]]
}, {
  name: "georgian",
  blocks: [[4256, 4351]]
}, {
  // Chinese and Japanese.
  // The "k" in cjk is for Korean, but we've separated Korean out
  name: "cjk",
  blocks: [
    [12288, 12543],
    // CJK symbols and punctuation, Hiragana, Katakana
    [19968, 40879],
    // CJK ideograms
    [65280, 65376]
    // Fullwidth punctuation
    // TODO: add halfwidth Katakana and Romanji glyphs
  ]
}, {
  // Korean
  name: "hangul",
  blocks: [[44032, 55215]]
}];
function scriptFromCodepoint(codepoint) {
  for (var i = 0; i < scriptData.length; i++) {
    var script2 = scriptData[i];
    for (var _i = 0; _i < script2.blocks.length; _i++) {
      var block = script2.blocks[_i];
      if (codepoint >= block[0] && codepoint <= block[1]) {
        return script2.name;
      }
    }
  }
  return null;
}
var allBlocks = [];
scriptData.forEach((s) => s.blocks.forEach((b) => allBlocks.push(...b)));
function supportedCodepoint(codepoint) {
  for (var i = 0; i < allBlocks.length; i += 2) {
    if (codepoint >= allBlocks[i] && codepoint <= allBlocks[i + 1]) {
      return true;
    }
  }
  return false;
}
var doubleBrushStroke = (svgPath) => svgPath + " " + svgPath;
var hLinePad = 80;
var sqrtMain = function sqrtMain2(extraVinculum, hLinePad2) {
  return "M95," + (622 + extraVinculum + hLinePad2) + "\nc-2.7,0,-7.17,-2.7,-13.5,-8c-5.8,-5.3,-9.5,-10,-9.5,-14\nc0,-2,0.3,-3.3,1,-4c1.3,-2.7,23.83,-20.7,67.5,-54\nc44.2,-33.3,65.8,-50.3,66.5,-51c1.3,-1.3,3,-2,5,-2c4.7,0,8.7,3.3,12,10\ns173,378,173,378c0.7,0,35.3,-71,104,-213c68.7,-142,137.5,-285,206.5,-429\nc69,-144,104.5,-217.7,106.5,-221\nl" + extraVinculum / 2.075 + " -" + extraVinculum + "\nc5.3,-9.3,12,-14,20,-14\nH400000v" + (40 + extraVinculum) + "H845.2724\ns-225.272,467,-225.272,467s-235,486,-235,486c-2.7,4.7,-9,7,-19,7\nc-6,0,-10,-1,-12,-3s-194,-422,-194,-422s-65,47,-65,47z\nM" + (834 + extraVinculum) + " " + hLinePad2 + "h400000v" + (40 + extraVinculum) + "h-400000z";
};
var sqrtSize1 = function sqrtSize12(extraVinculum, hLinePad2) {
  return "M263," + (601 + extraVinculum + hLinePad2) + "c0.7,0,18,39.7,52,119\nc34,79.3,68.167,158.7,102.5,238c34.3,79.3,51.8,119.3,52.5,120\nc340,-704.7,510.7,-1060.3,512,-1067\nl" + extraVinculum / 2.084 + " -" + extraVinculum + "\nc4.7,-7.3,11,-11,19,-11\nH40000v" + (40 + extraVinculum) + "H1012.3\ns-271.3,567,-271.3,567c-38.7,80.7,-84,175,-136,283c-52,108,-89.167,185.3,-111.5,232\nc-22.3,46.7,-33.8,70.3,-34.5,71c-4.7,4.7,-12.3,7,-23,7s-12,-1,-12,-1\ns-109,-253,-109,-253c-72.7,-168,-109.3,-252,-110,-252c-10.7,8,-22,16.7,-34,26\nc-22,17.3,-33.3,26,-34,26s-26,-26,-26,-26s76,-59,76,-59s76,-60,76,-60z\nM" + (1001 + extraVinculum) + " " + hLinePad2 + "h400000v" + (40 + extraVinculum) + "h-400000z";
};
var sqrtSize2 = function sqrtSize22(extraVinculum, hLinePad2) {
  return "M983 " + (10 + extraVinculum + hLinePad2) + "\nl" + extraVinculum / 3.13 + " -" + extraVinculum + "\nc4,-6.7,10,-10,18,-10 H400000v" + (40 + extraVinculum) + "\nH1013.1s-83.4,268,-264.1,840c-180.7,572,-277,876.3,-289,913c-4.7,4.7,-12.7,7,-24,7\ns-12,0,-12,0c-1.3,-3.3,-3.7,-11.7,-7,-25c-35.3,-125.3,-106.7,-373.3,-214,-744\nc-10,12,-21,25,-33,39s-32,39,-32,39c-6,-5.3,-15,-14,-27,-26s25,-30,25,-30\nc26.7,-32.7,52,-63,76,-91s52,-60,52,-60s208,722,208,722\nc56,-175.3,126.3,-397.3,211,-666c84.7,-268.7,153.8,-488.2,207.5,-658.5\nc53.7,-170.3,84.5,-266.8,92.5,-289.5z\nM" + (1001 + extraVinculum) + " " + hLinePad2 + "h400000v" + (40 + extraVinculum) + "h-400000z";
};
var sqrtSize3 = function sqrtSize32(extraVinculum, hLinePad2) {
  return "M424," + (2398 + extraVinculum + hLinePad2) + "\nc-1.3,-0.7,-38.5,-172,-111.5,-514c-73,-342,-109.8,-513.3,-110.5,-514\nc0,-2,-10.7,14.3,-32,49c-4.7,7.3,-9.8,15.7,-15.5,25c-5.7,9.3,-9.8,16,-12.5,20\ns-5,7,-5,7c-4,-3.3,-8.3,-7.7,-13,-13s-13,-13,-13,-13s76,-122,76,-122s77,-121,77,-121\ns209,968,209,968c0,-2,84.7,-361.7,254,-1079c169.3,-717.3,254.7,-1077.7,256,-1081\nl" + extraVinculum / 4.223 + " -" + extraVinculum + "c4,-6.7,10,-10,18,-10 H400000\nv" + (40 + extraVinculum) + "H1014.6\ns-87.3,378.7,-272.6,1166c-185.3,787.3,-279.3,1182.3,-282,1185\nc-2,6,-10,9,-24,9\nc-8,0,-12,-0.7,-12,-2z M" + (1001 + extraVinculum) + " " + hLinePad2 + "\nh400000v" + (40 + extraVinculum) + "h-400000z";
};
var sqrtSize4 = function sqrtSize42(extraVinculum, hLinePad2) {
  return "M473," + (2713 + extraVinculum + hLinePad2) + "\nc339.3,-1799.3,509.3,-2700,510,-2702 l" + extraVinculum / 5.298 + " -" + extraVinculum + "\nc3.3,-7.3,9.3,-11,18,-11 H400000v" + (40 + extraVinculum) + "H1017.7\ns-90.5,478,-276.2,1466c-185.7,988,-279.5,1483,-281.5,1485c-2,6,-10,9,-24,9\nc-8,0,-12,-0.7,-12,-2c0,-1.3,-5.3,-32,-16,-92c-50.7,-293.3,-119.7,-693.3,-207,-1200\nc0,-1.3,-5.3,8.7,-16,30c-10.7,21.3,-21.3,42.7,-32,64s-16,33,-16,33s-26,-26,-26,-26\ns76,-153,76,-153s77,-151,77,-151c0.7,0.7,35.7,202,105,604c67.3,400.7,102,602.7,104,\n606zM" + (1001 + extraVinculum) + " " + hLinePad2 + "h400000v" + (40 + extraVinculum) + "H1017.7z";
};
var phasePath = function phasePath2(y) {
  var x = y / 2;
  return "M400000 " + y + " H0 L" + x + " 0 l65 45 L145 " + (y - 80) + " H400000z";
};
var sqrtTall = function sqrtTall2(extraVinculum, hLinePad2, viewBoxHeight) {
  var vertSegment = viewBoxHeight - 54 - hLinePad2 - extraVinculum;
  return "M702 " + (extraVinculum + hLinePad2) + "H400000" + (40 + extraVinculum) + "\nH742v" + vertSegment + "l-4 4-4 4c-.667.7 -2 1.5-4 2.5s-4.167 1.833-6.5 2.5-5.5 1-9.5 1\nh-12l-28-84c-16.667-52-96.667 -294.333-240-727l-212 -643 -85 170\nc-4-3.333-8.333-7.667-13 -13l-13-13l77-155 77-156c66 199.333 139 419.667\n219 661 l218 661zM702 " + hLinePad2 + "H400000v" + (40 + extraVinculum) + "H742z";
};
var sqrtPath = function sqrtPath2(size, extraVinculum, viewBoxHeight) {
  extraVinculum = 1e3 * extraVinculum;
  var path2 = "";
  switch (size) {
    case "sqrtMain":
      path2 = sqrtMain(extraVinculum, hLinePad);
      break;
    case "sqrtSize1":
      path2 = sqrtSize1(extraVinculum, hLinePad);
      break;
    case "sqrtSize2":
      path2 = sqrtSize2(extraVinculum, hLinePad);
      break;
    case "sqrtSize3":
      path2 = sqrtSize3(extraVinculum, hLinePad);
      break;
    case "sqrtSize4":
      path2 = sqrtSize4(extraVinculum, hLinePad);
      break;
    case "sqrtTall":
      path2 = sqrtTall(extraVinculum, hLinePad, viewBoxHeight);
  }
  return path2;
};
var innerPath = function innerPath2(name2, height) {
  switch (name2) {
    case "\u239C":
      return doubleBrushStroke("M291 0 H417 V" + height + " H291z");
    case "\u2223":
      return doubleBrushStroke("M145 0 H188 V" + height + " H145z");
    case "\u2225":
      return doubleBrushStroke("M145 0 H188 V" + height + " H145z") + doubleBrushStroke("M367 0 H410 V" + height + " H367z");
    case "\u239F":
      return doubleBrushStroke("M457 0 H583 V" + height + " H457z");
    case "\u23A2":
      return doubleBrushStroke("M319 0 H403 V" + height + " H319z");
    case "\u23A5":
      return doubleBrushStroke("M263 0 H347 V" + height + " H263z");
    case "\u23AA":
      return doubleBrushStroke("M384 0 H504 V" + height + " H384z");
    case "\u23D0":
      return doubleBrushStroke("M312 0 H355 V" + height + " H312z");
    case "\u2016":
      return doubleBrushStroke("M257 0 H300 V" + height + " H257z") + doubleBrushStroke("M478 0 H521 V" + height + " H478z");
    default:
      return "";
  }
};
var path = {
  // The doubleleftarrow geometry is from glyph U+21D0 in the font KaTeX Main
  doubleleftarrow: "M262 157\nl10-10c34-36 62.7-77 86-123 3.3-8 5-13.3 5-16 0-5.3-6.7-8-20-8-7.3\n 0-12.2.5-14.5 1.5-2.3 1-4.8 4.5-7.5 10.5-49.3 97.3-121.7 169.3-217 216-28\n 14-57.3 25-88 33-6.7 2-11 3.8-13 5.5-2 1.7-3 4.2-3 7.5s1 5.8 3 7.5\nc2 1.7 6.3 3.5 13 5.5 68 17.3 128.2 47.8 180.5 91.5 52.3 43.7 93.8 96.2 124.5\n 157.5 9.3 8 15.3 12.3 18 13h6c12-.7 18-4 18-10 0-2-1.7-7-5-15-23.3-46-52-87\n-86-123l-10-10h399738v-40H218c328 0 0 0 0 0l-10-8c-26.7-20-65.7-43-117-69 2.7\n-2 6-3.7 10-5 36.7-16 72.3-37.3 107-64l10-8h399782v-40z\nm8 0v40h399730v-40zm0 194v40h399730v-40z",
  // doublerightarrow is from glyph U+21D2 in font KaTeX Main
  doublerightarrow: "M399738 392l\n-10 10c-34 36-62.7 77-86 123-3.3 8-5 13.3-5 16 0 5.3 6.7 8 20 8 7.3 0 12.2-.5\n 14.5-1.5 2.3-1 4.8-4.5 7.5-10.5 49.3-97.3 121.7-169.3 217-216 28-14 57.3-25 88\n-33 6.7-2 11-3.8 13-5.5 2-1.7 3-4.2 3-7.5s-1-5.8-3-7.5c-2-1.7-6.3-3.5-13-5.5-68\n-17.3-128.2-47.8-180.5-91.5-52.3-43.7-93.8-96.2-124.5-157.5-9.3-8-15.3-12.3-18\n-13h-6c-12 .7-18 4-18 10 0 2 1.7 7 5 15 23.3 46 52 87 86 123l10 10H0v40h399782\nc-328 0 0 0 0 0l10 8c26.7 20 65.7 43 117 69-2.7 2-6 3.7-10 5-36.7 16-72.3 37.3\n-107 64l-10 8H0v40zM0 157v40h399730v-40zm0 194v40h399730v-40z",
  // leftarrow is from glyph U+2190 in font KaTeX Main
  leftarrow: "M400000 241H110l3-3c68.7-52.7 113.7-120\n 135-202 4-14.7 6-23 6-25 0-7.3-7-11-21-11-8 0-13.2.8-15.5 2.5-2.3 1.7-4.2 5.8\n-5.5 12.5-1.3 4.7-2.7 10.3-4 17-12 48.7-34.8 92-68.5 130S65.3 228.3 18 247\nc-10 4-16 7.7-18 11 0 8.7 6 14.3 18 17 47.3 18.7 87.8 47 121.5 85S196 441.3 208\n 490c.7 2 1.3 5 2 9s1.2 6.7 1.5 8c.3 1.3 1 3.3 2 6s2.2 4.5 3.5 5.5c1.3 1 3.3\n 1.8 6 2.5s6 1 10 1c14 0 21-3.7 21-11 0-2-2-10.3-6-25-20-79.3-65-146.7-135-202\n l-3-3h399890zM100 241v40h399900v-40z",
  // overbrace is from glyphs U+23A9/23A8/23A7 in font KaTeX_Size4-Regular
  leftbrace: "M6 548l-6-6v-35l6-11c56-104 135.3-181.3 238-232 57.3-28.7 117\n-45 179-50h399577v120H403c-43.3 7-81 15-113 26-100.7 33-179.7 91-237 174-2.7\n 5-6 9-10 13-.7 1-7.3 1-20 1H6z",
  leftbraceunder: "M0 6l6-6h17c12.688 0 19.313.3 20 1 4 4 7.313 8.3 10 13\n 35.313 51.3 80.813 93.8 136.5 127.5 55.688 33.7 117.188 55.8 184.5 66.5.688\n 0 2 .3 4 1 18.688 2.7 76 4.3 172 5h399450v120H429l-6-1c-124.688-8-235-61.7\n-331-161C60.687 138.7 32.312 99.3 7 54L0 41V6z",
  // overgroup is from the MnSymbol package (public domain)
  leftgroup: "M400000 80\nH435C64 80 168.3 229.4 21 260c-5.9 1.2-18 0-18 0-2 0-3-1-3-3v-38C76 61 257 0\n 435 0h399565z",
  leftgroupunder: "M400000 262\nH435C64 262 168.3 112.6 21 82c-5.9-1.2-18 0-18 0-2 0-3 1-3 3v38c76 158 257 219\n 435 219h399565z",
  // Harpoons are from glyph U+21BD in font KaTeX Main
  leftharpoon: "M0 267c.7 5.3 3 10 7 14h399993v-40H93c3.3\n-3.3 10.2-9.5 20.5-18.5s17.8-15.8 22.5-20.5c50.7-52 88-110.3 112-175 4-11.3 5\n-18.3 3-21-1.3-4-7.3-6-18-6-8 0-13 .7-15 2s-4.7 6.7-8 16c-42 98.7-107.3 174.7\n-196 228-6.7 4.7-10.7 8-12 10-1.3 2-2 5.7-2 11zm100-26v40h399900v-40z",
  leftharpoonplus: "M0 267c.7 5.3 3 10 7 14h399993v-40H93c3.3-3.3 10.2-9.5\n 20.5-18.5s17.8-15.8 22.5-20.5c50.7-52 88-110.3 112-175 4-11.3 5-18.3 3-21-1.3\n-4-7.3-6-18-6-8 0-13 .7-15 2s-4.7 6.7-8 16c-42 98.7-107.3 174.7-196 228-6.7 4.7\n-10.7 8-12 10-1.3 2-2 5.7-2 11zm100-26v40h399900v-40zM0 435v40h400000v-40z\nm0 0v40h400000v-40z",
  leftharpoondown: "M7 241c-4 4-6.333 8.667-7 14 0 5.333.667 9 2 11s5.333\n 5.333 12 10c90.667 54 156 130 196 228 3.333 10.667 6.333 16.333 9 17 2 .667 5\n 1 9 1h5c10.667 0 16.667-2 18-6 2-2.667 1-9.667-3-21-32-87.333-82.667-157.667\n-152-211l-3-3h399907v-40zM93 281 H400000 v-40L7 241z",
  leftharpoondownplus: "M7 435c-4 4-6.3 8.7-7 14 0 5.3.7 9 2 11s5.3 5.3 12\n 10c90.7 54 156 130 196 228 3.3 10.7 6.3 16.3 9 17 2 .7 5 1 9 1h5c10.7 0 16.7\n-2 18-6 2-2.7 1-9.7-3-21-32-87.3-82.7-157.7-152-211l-3-3h399907v-40H7zm93 0\nv40h399900v-40zM0 241v40h399900v-40zm0 0v40h399900v-40z",
  // hook is from glyph U+21A9 in font KaTeX Main
  lefthook: "M400000 281 H103s-33-11.2-61-33.5S0 197.3 0 164s14.2-61.2 42.5\n-83.5C70.8 58.2 104 47 142 47 c16.7 0 25 6.7 25 20 0 12-8.7 18.7-26 20-40 3.3\n-68.7 15.7-86 37-10 12-15 25.3-15 40 0 22.7 9.8 40.7 29.5 54 19.7 13.3 43.5 21\n 71.5 23h399859zM103 281v-40h399897v40z",
  leftlinesegment: doubleBrushStroke("M40 281 V428 H0 V94 H40 V241 H400000 v40z"),
  leftbracketunder: doubleBrushStroke("M0 0 h120 V290 H399995 v120 H0z"),
  leftbracketover: doubleBrushStroke("M0 440 h120 V150 H399995 v-120 H0z"),
  leftmapsto: doubleBrushStroke("M40 281 V448H0V74H40V241H400000v40z"),
  // tofrom is from glyph U+21C4 in font KaTeX AMS Regular
  leftToFrom: "M0 147h400000v40H0zm0 214c68 40 115.7 95.7 143 167h22c15.3 0 23\n-.3 23-1 0-1.3-5.3-13.7-16-37-18-35.3-41.3-69-70-101l-7-8h399905v-40H95l7-8\nc28.7-32 52-65.7 70-101 10.7-23.3 16-35.7 16-37 0-.7-7.7-1-23-1h-22C115.7 265.3\n 68 321 0 361zm0-174v-40h399900v40zm100 154v40h399900v-40z",
  longequal: doubleBrushStroke("M0 50 h400000 v40H0z m0 194h40000v40H0z"),
  midbrace: "M200428 334\nc-100.7-8.3-195.3-44-280-108-55.3-42-101.7-93-139-153l-9-14c-2.7 4-5.7 8.7-9 14\n-53.3 86.7-123.7 153-211 199-66.7 36-137.3 56.3-212 62H0V214h199568c178.3-11.7\n 311.7-78.3 403-201 6-8 9.7-12 11-12 .7-.7 6.7-1 18-1s17.3.3 18 1c1.3 0 5 4 11\n 12 44.7 59.3 101.3 106.3 170 141s145.3 54.3 229 60h199572v120z",
  midbraceunder: "M199572 214\nc100.7 8.3 195.3 44 280 108 55.3 42 101.7 93 139 153l9 14c2.7-4 5.7-8.7 9-14\n 53.3-86.7 123.7-153 211-199 66.7-36 137.3-56.3 212-62h199568v120H200432c-178.3\n 11.7-311.7 78.3-403 201-6 8-9.7 12-11 12-.7.7-6.7 1-18 1s-17.3-.3-18-1c-1.3 0\n-5-4-11-12-44.7-59.3-101.3-106.3-170-141s-145.3-54.3-229-60H0V214z",
  oiintSize1: "M512.6 71.6c272.6 0 320.3 106.8 320.3 178.2 0 70.8-47.7 177.6\n-320.3 177.6S193.1 320.6 193.1 249.8c0-71.4 46.9-178.2 319.5-178.2z\nm368.1 178.2c0-86.4-60.9-215.4-368.1-215.4-306.4 0-367.3 129-367.3 215.4 0 85.8\n60.9 214.8 367.3 214.8 307.2 0 368.1-129 368.1-214.8z",
  oiintSize2: "M757.8 100.1c384.7 0 451.1 137.6 451.1 230 0 91.3-66.4 228.8\n-451.1 228.8-386.3 0-452.7-137.5-452.7-228.8 0-92.4 66.4-230 452.7-230z\nm502.4 230c0-111.2-82.4-277.2-502.4-277.2s-504 166-504 277.2\nc0 110 84 276 504 276s502.4-166 502.4-276z",
  oiiintSize1: "M681.4 71.6c408.9 0 480.5 106.8 480.5 178.2 0 70.8-71.6 177.6\n-480.5 177.6S202.1 320.6 202.1 249.8c0-71.4 70.5-178.2 479.3-178.2z\nm525.8 178.2c0-86.4-86.8-215.4-525.7-215.4-437.9 0-524.7 129-524.7 215.4 0\n85.8 86.8 214.8 524.7 214.8 438.9 0 525.7-129 525.7-214.8z",
  oiiintSize2: "M1021.2 53c603.6 0 707.8 165.8 707.8 277.2 0 110-104.2 275.8\n-707.8 275.8-606 0-710.2-165.8-710.2-275.8C311 218.8 415.2 53 1021.2 53z\nm770.4 277.1c0-131.2-126.4-327.6-770.5-327.6S248.4 198.9 248.4 330.1\nc0 130 128.8 326.4 772.7 326.4s770.5-196.4 770.5-326.4z",
  rightarrow: "M0 241v40h399891c-47.3 35.3-84 78-110 128\n-16.7 32-27.7 63.7-33 95 0 1.3-.2 2.7-.5 4-.3 1.3-.5 2.3-.5 3 0 7.3 6.7 11 20\n 11 8 0 13.2-.8 15.5-2.5 2.3-1.7 4.2-5.5 5.5-11.5 2-13.3 5.7-27 11-41 14.7-44.7\n 39-84.5 73-119.5s73.7-60.2 119-75.5c6-2 9-5.7 9-11s-3-9-9-11c-45.3-15.3-85\n-40.5-119-75.5s-58.3-74.8-73-119.5c-4.7-14-8.3-27.3-11-40-1.3-6.7-3.2-10.8-5.5\n-12.5-2.3-1.7-7.5-2.5-15.5-2.5-14 0-21 3.7-21 11 0 2 2 10.3 6 25 20.7 83.3 67\n 151.7 139 205zm0 0v40h399900v-40z",
  rightbrace: "M400000 542l\n-6 6h-17c-12.7 0-19.3-.3-20-1-4-4-7.3-8.3-10-13-35.3-51.3-80.8-93.8-136.5-127.5\ns-117.2-55.8-184.5-66.5c-.7 0-2-.3-4-1-18.7-2.7-76-4.3-172-5H0V214h399571l6 1\nc124.7 8 235 61.7 331 161 31.3 33.3 59.7 72.7 85 118l7 13v35z",
  rightbraceunder: "M399994 0l6 6v35l-6 11c-56 104-135.3 181.3-238 232-57.3\n 28.7-117 45-179 50H-300V214h399897c43.3-7 81-15 113-26 100.7-33 179.7-91 237\n-174 2.7-5 6-9 10-13 .7-1 7.3-1 20-1h17z",
  rightgroup: "M0 80h399565c371 0 266.7 149.4 414 180 5.9 1.2 18 0 18 0 2 0\n 3-1 3-3v-38c-76-158-257-219-435-219H0z",
  rightgroupunder: "M0 262h399565c371 0 266.7-149.4 414-180 5.9-1.2 18 0 18\n 0 2 0 3 1 3 3v38c-76 158-257 219-435 219H0z",
  rightharpoon: "M0 241v40h399993c4.7-4.7 7-9.3 7-14 0-9.3\n-3.7-15.3-11-18-92.7-56.7-159-133.7-199-231-3.3-9.3-6-14.7-8-16-2-1.3-7-2-15-2\n-10.7 0-16.7 2-18 6-2 2.7-1 9.7 3 21 15.3 42 36.7 81.8 64 119.5 27.3 37.7 58\n 69.2 92 94.5zm0 0v40h399900v-40z",
  rightharpoonplus: "M0 241v40h399993c4.7-4.7 7-9.3 7-14 0-9.3-3.7-15.3-11\n-18-92.7-56.7-159-133.7-199-231-3.3-9.3-6-14.7-8-16-2-1.3-7-2-15-2-10.7 0-16.7\n 2-18 6-2 2.7-1 9.7 3 21 15.3 42 36.7 81.8 64 119.5 27.3 37.7 58 69.2 92 94.5z\nm0 0v40h399900v-40z m100 194v40h399900v-40zm0 0v40h399900v-40z",
  rightharpoondown: "M399747 511c0 7.3 6.7 11 20 11 8 0 13-.8 15-2.5s4.7-6.8\n 8-15.5c40-94 99.3-166.3 178-217 13.3-8 20.3-12.3 21-13 5.3-3.3 8.5-5.8 9.5\n-7.5 1-1.7 1.5-5.2 1.5-10.5s-2.3-10.3-7-15H0v40h399908c-34 25.3-64.7 57-92 95\n-27.3 38-48.7 77.7-64 119-3.3 8.7-5 14-5 16zM0 241v40h399900v-40z",
  rightharpoondownplus: "M399747 705c0 7.3 6.7 11 20 11 8 0 13-.8\n 15-2.5s4.7-6.8 8-15.5c40-94 99.3-166.3 178-217 13.3-8 20.3-12.3 21-13 5.3-3.3\n 8.5-5.8 9.5-7.5 1-1.7 1.5-5.2 1.5-10.5s-2.3-10.3-7-15H0v40h399908c-34 25.3\n-64.7 57-92 95-27.3 38-48.7 77.7-64 119-3.3 8.7-5 14-5 16zM0 435v40h399900v-40z\nm0-194v40h400000v-40zm0 0v40h400000v-40z",
  righthook: "M399859 241c-764 0 0 0 0 0 40-3.3 68.7-15.7 86-37 10-12 15-25.3\n 15-40 0-22.7-9.8-40.7-29.5-54-19.7-13.3-43.5-21-71.5-23-17.3-1.3-26-8-26-20 0\n-13.3 8.7-20 26-20 38 0 71 11.2 99 33.5 0 0 7 5.6 21 16.7 14 11.2 21 33.5 21\n 66.8s-14 61.2-42 83.5c-28 22.3-61 33.5-99 33.5L0 241z M0 281v-40h399859v40z",
  rightlinesegment: doubleBrushStroke("M399960 241 V94 h40 V428 h-40 V281 H0 v-40z"),
  rightbracketunder: doubleBrushStroke("M399995 0 h-120 V290 H0 v120 H400000z"),
  rightbracketover: doubleBrushStroke("M399995 440 h-120 V150 H0 v-120 H399995z"),
  rightToFrom: "M400000 167c-70.7-42-118-97.7-142-167h-23c-15.3 0-23 .3-23\n 1 0 1.3 5.3 13.7 16 37 18 35.3 41.3 69 70 101l7 8H0v40h399905l-7 8c-28.7 32\n-52 65.7-70 101-10.7 23.3-16 35.7-16 37 0 .7 7.7 1 23 1h23c24-69.3 71.3-125 142\n-167z M100 147v40h399900v-40zM0 341v40h399900v-40z",
  // twoheadleftarrow is from glyph U+219E in font KaTeX AMS Regular
  twoheadleftarrow: "M0 167c68 40\n 115.7 95.7 143 167h22c15.3 0 23-.3 23-1 0-1.3-5.3-13.7-16-37-18-35.3-41.3-69\n-70-101l-7-8h125l9 7c50.7 39.3 85 86 103 140h46c0-4.7-6.3-18.7-19-42-18-35.3\n-40-67.3-66-96l-9-9h399716v-40H284l9-9c26-28.7 48-60.7 66-96 12.7-23.333 19\n-37.333 19-42h-46c-18 54-52.3 100.7-103 140l-9 7H95l7-8c28.7-32 52-65.7 70-101\n 10.7-23.333 16-35.7 16-37 0-.7-7.7-1-23-1h-22C115.7 71.3 68 127 0 167z",
  twoheadrightarrow: "M400000 167\nc-68-40-115.7-95.7-143-167h-22c-15.3 0-23 .3-23 1 0 1.3 5.3 13.7 16 37 18 35.3\n 41.3 69 70 101l7 8h-125l-9-7c-50.7-39.3-85-86-103-140h-46c0 4.7 6.3 18.7 19 42\n 18 35.3 40 67.3 66 96l9 9H0v40h399716l-9 9c-26 28.7-48 60.7-66 96-12.7 23.333\n-19 37.333-19 42h46c18-54 52.3-100.7 103-140l9-7h125l-7 8c-28.7 32-52 65.7-70\n 101-10.7 23.333-16 35.7-16 37 0 .7 7.7 1 23 1h22c27.3-71.3 75-127 143-167z",
  // tilde1 is a modified version of a glyph from the MnSymbol package
  tilde1: "M200 55.538c-77 0-168 73.953-177 73.953-3 0-7\n-2.175-9-5.437L2 97c-1-2-2-4-2-6 0-4 2-7 5-9l20-12C116 12 171 0 207 0c86 0\n 114 68 191 68 78 0 168-68 177-68 4 0 7 2 9 5l12 19c1 2.175 2 4.35 2 6.525 0\n 4.35-2 7.613-5 9.788l-19 13.05c-92 63.077-116.937 75.308-183 76.128\n-68.267.847-113-73.952-191-73.952z",
  // ditto tilde2, tilde3, & tilde4
  tilde2: "M344 55.266c-142 0-300.638 81.316-311.5 86.418\n-8.01 3.762-22.5 10.91-23.5 5.562L1 120c-1-2-1-3-1-4 0-5 3-9 8-10l18.4-9C160.9\n 31.9 283 0 358 0c148 0 188 122 331 122s314-97 326-97c4 0 8 2 10 7l7 21.114\nc1 2.14 1 3.21 1 4.28 0 5.347-3 9.626-7 10.696l-22.3 12.622C852.6 158.372 751\n 181.476 676 181.476c-149 0-189-126.21-332-126.21z",
  tilde3: "M786 59C457 59 32 175.242 13 175.242c-6 0-10-3.457\n-11-10.37L.15 138c-1-7 3-12 10-13l19.2-6.4C378.4 40.7 634.3 0 804.3 0c337 0\n 411.8 157 746.8 157 328 0 754-112 773-112 5 0 10 3 11 9l1 14.075c1 8.066-.697\n 16.595-6.697 17.492l-21.052 7.31c-367.9 98.146-609.15 122.696-778.15 122.696\n -338 0-409-156.573-744-156.573z",
  tilde4: "M786 58C457 58 32 177.487 13 177.487c-6 0-10-3.345\n-11-10.035L.15 143c-1-7 3-12 10-13l22-6.7C381.2 35 637.15 0 807.15 0c337 0 409\n 177 744 177 328 0 754-127 773-127 5 0 10 3 11 9l1 14.794c1 7.805-3 13.38-9\n 14.495l-20.7 5.574c-366.85 99.79-607.3 139.372-776.3 139.372-338 0-409\n -175.236-744-175.236z",
  // vec is from glyph U+20D7 in font KaTeX Main
  vec: "M377 20c0-5.333 1.833-10 5.5-14S391 0 397 0c4.667 0 8.667 1.667 12 5\n3.333 2.667 6.667 9 10 19 6.667 24.667 20.333 43.667 41 57 7.333 4.667 11\n10.667 11 18 0 6-1 10-3 12s-6.667 5-14 9c-28.667 14.667-53.667 35.667-75 63\n-1.333 1.333-3.167 3.5-5.5 6.5s-4 4.833-5 5.5c-1 .667-2.5 1.333-4.5 2s-4.333 1\n-7 1c-4.667 0-9.167-1.833-13.5-5.5S337 184 337 178c0-12.667 15.667-32.333 47-59\nH213l-171-1c-8.667-6-13-12.333-13-19 0-4.667 4.333-11.333 13-20h359\nc-16-25.333-24-45-24-59z",
  // widehat1 is a modified version of a glyph from the MnSymbol package
  widehat1: "M529 0h5l519 115c5 1 9 5 9 10 0 1-1 2-1 3l-4 22\nc-1 5-5 9-11 9h-2L532 67 19 159h-2c-5 0-9-4-11-9l-5-22c-1-6 2-12 8-13z",
  // ditto widehat2, widehat3, & widehat4
  widehat2: "M1181 0h2l1171 176c6 0 10 5 10 11l-2 23c-1 6-5 10\n-11 10h-1L1182 67 15 220h-1c-6 0-10-4-11-10l-2-23c-1-6 4-11 10-11z",
  widehat3: "M1181 0h2l1171 236c6 0 10 5 10 11l-2 23c-1 6-5 10\n-11 10h-1L1182 67 15 280h-1c-6 0-10-4-11-10l-2-23c-1-6 4-11 10-11z",
  widehat4: "M1181 0h2l1171 296c6 0 10 5 10 11l-2 23c-1 6-5 10\n-11 10h-1L1182 67 15 340h-1c-6 0-10-4-11-10l-2-23c-1-6 4-11 10-11z",
  // widecheck paths are all inverted versions of widehat
  widecheck1: "M529,159h5l519,-115c5,-1,9,-5,9,-10c0,-1,-1,-2,-1,-3l-4,-22c-1,\n-5,-5,-9,-11,-9h-2l-512,92l-513,-92h-2c-5,0,-9,4,-11,9l-5,22c-1,6,2,12,8,13z",
  widecheck2: "M1181,220h2l1171,-176c6,0,10,-5,10,-11l-2,-23c-1,-6,-5,-10,\n-11,-10h-1l-1168,153l-1167,-153h-1c-6,0,-10,4,-11,10l-2,23c-1,6,4,11,10,11z",
  widecheck3: "M1181,280h2l1171,-236c6,0,10,-5,10,-11l-2,-23c-1,-6,-5,-10,\n-11,-10h-1l-1168,213l-1167,-213h-1c-6,0,-10,4,-11,10l-2,23c-1,6,4,11,10,11z",
  widecheck4: "M1181,340h2l1171,-296c6,0,10,-5,10,-11l-2,-23c-1,-6,-5,-10,\n-11,-10h-1l-1168,273l-1167,-273h-1c-6,0,-10,4,-11,10l-2,23c-1,6,4,11,10,11z",
  // The next ten paths support reaction arrows from the mhchem package.
  // Arrows for \ce{<-->} are offset from xAxis by 0.22ex, per mhchem in LaTeX
  // baraboveleftarrow is mostly from glyph U+2190 in font KaTeX Main
  baraboveleftarrow: "M400000 620h-399890l3 -3c68.7 -52.7 113.7 -120 135 -202\nc4 -14.7 6 -23 6 -25c0 -7.3 -7 -11 -21 -11c-8 0 -13.2 0.8 -15.5 2.5\nc-2.3 1.7 -4.2 5.8 -5.5 12.5c-1.3 4.7 -2.7 10.3 -4 17c-12 48.7 -34.8 92 -68.5 130\ns-74.2 66.3 -121.5 85c-10 4 -16 7.7 -18 11c0 8.7 6 14.3 18 17c47.3 18.7 87.8 47\n121.5 85s56.5 81.3 68.5 130c0.7 2 1.3 5 2 9s1.2 6.7 1.5 8c0.3 1.3 1 3.3 2 6\ns2.2 4.5 3.5 5.5c1.3 1 3.3 1.8 6 2.5s6 1 10 1c14 0 21 -3.7 21 -11\nc0 -2 -2 -10.3 -6 -25c-20 -79.3 -65 -146.7 -135 -202l-3 -3h399890z\nM100 620v40h399900v-40z M0 241v40h399900v-40zM0 241v40h399900v-40z",
  // rightarrowabovebar is mostly from glyph U+2192, KaTeX Main
  rightarrowabovebar: "M0 241v40h399891c-47.3 35.3-84 78-110 128-16.7 32\n-27.7 63.7-33 95 0 1.3-.2 2.7-.5 4-.3 1.3-.5 2.3-.5 3 0 7.3 6.7 11 20 11 8 0\n13.2-.8 15.5-2.5 2.3-1.7 4.2-5.5 5.5-11.5 2-13.3 5.7-27 11-41 14.7-44.7 39\n-84.5 73-119.5s73.7-60.2 119-75.5c6-2 9-5.7 9-11s-3-9-9-11c-45.3-15.3-85-40.5\n-119-75.5s-58.3-74.8-73-119.5c-4.7-14-8.3-27.3-11-40-1.3-6.7-3.2-10.8-5.5\n-12.5-2.3-1.7-7.5-2.5-15.5-2.5-14 0-21 3.7-21 11 0 2 2 10.3 6 25 20.7 83.3 67\n151.7 139 205zm96 379h399894v40H0zm0 0h399904v40H0z",
  // The short left harpoon has 0.5em (i.e. 500 units) kern on the left end.
  // Ref from mhchem.sty: \rlap{\raisebox{-.22ex}{$\kern0.5em
  baraboveshortleftharpoon: "M507,435c-4,4,-6.3,8.7,-7,14c0,5.3,0.7,9,2,11\nc1.3,2,5.3,5.3,12,10c90.7,54,156,130,196,228c3.3,10.7,6.3,16.3,9,17\nc2,0.7,5,1,9,1c0,0,5,0,5,0c10.7,0,16.7,-2,18,-6c2,-2.7,1,-9.7,-3,-21\nc-32,-87.3,-82.7,-157.7,-152,-211c0,0,-3,-3,-3,-3l399351,0l0,-40\nc-398570,0,-399437,0,-399437,0z M593 435 v40 H399500 v-40z\nM0 281 v-40 H399908 v40z M0 281 v-40 H399908 v40z",
  rightharpoonaboveshortbar: "M0,241 l0,40c399126,0,399993,0,399993,0\nc4.7,-4.7,7,-9.3,7,-14c0,-9.3,-3.7,-15.3,-11,-18c-92.7,-56.7,-159,-133.7,-199,\n-231c-3.3,-9.3,-6,-14.7,-8,-16c-2,-1.3,-7,-2,-15,-2c-10.7,0,-16.7,2,-18,6\nc-2,2.7,-1,9.7,3,21c15.3,42,36.7,81.8,64,119.5c27.3,37.7,58,69.2,92,94.5z\nM0 241 v40 H399908 v-40z M0 475 v-40 H399500 v40z M0 475 v-40 H399500 v40z",
  shortbaraboveleftharpoon: "M7,435c-4,4,-6.3,8.7,-7,14c0,5.3,0.7,9,2,11\nc1.3,2,5.3,5.3,12,10c90.7,54,156,130,196,228c3.3,10.7,6.3,16.3,9,17c2,0.7,5,1,9,\n1c0,0,5,0,5,0c10.7,0,16.7,-2,18,-6c2,-2.7,1,-9.7,-3,-21c-32,-87.3,-82.7,-157.7,\n-152,-211c0,0,-3,-3,-3,-3l399907,0l0,-40c-399126,0,-399993,0,-399993,0z\nM93 435 v40 H400000 v-40z M500 241 v40 H400000 v-40z M500 241 v40 H400000 v-40z",
  shortrightharpoonabovebar: "M53,241l0,40c398570,0,399437,0,399437,0\nc4.7,-4.7,7,-9.3,7,-14c0,-9.3,-3.7,-15.3,-11,-18c-92.7,-56.7,-159,-133.7,-199,\n-231c-3.3,-9.3,-6,-14.7,-8,-16c-2,-1.3,-7,-2,-15,-2c-10.7,0,-16.7,2,-18,6\nc-2,2.7,-1,9.7,3,21c15.3,42,36.7,81.8,64,119.5c27.3,37.7,58,69.2,92,94.5z\nM500 241 v40 H399408 v-40z M500 435 v40 H400000 v-40z"
};
var tallDelim = function tallDelim2(label, midHeight) {
  switch (label) {
    case "lbrack":
      return "M403 1759 V84 H666 V0 H319 V1759 v" + midHeight + " v1759 v84 h347 v-84\nH403z M403 1759 V0 H319 V1759 v" + midHeight + " v1759 v84 h84z";
    case "rbrack":
      return "M347 1759 V0 H0 V84 H263 V1759 v" + midHeight + " v1759 H0 v84 H347z\nM347 1759 V0 H263 V1759 v" + midHeight + " v1759 h84z";
    case "vert":
      return "M145 15 v585 v" + midHeight + " v585 c2.667,10,9.667,15,21,15\nc10,0,16.667,-5,20,-15 v-585 v" + -midHeight + " v-585 c-2.667,-10,-9.667,-15,-21,-15\nc-10,0,-16.667,5,-20,15z M188 15 H145 v585 v" + midHeight + " v585 h43z";
    case "doublevert":
      return "M145 15 v585 v" + midHeight + " v585 c2.667,10,9.667,15,21,15\nc10,0,16.667,-5,20,-15 v-585 v" + -midHeight + " v-585 c-2.667,-10,-9.667,-15,-21,-15\nc-10,0,-16.667,5,-20,15z M188 15 H145 v585 v" + midHeight + " v585 h43z\nM367 15 v585 v" + midHeight + " v585 c2.667,10,9.667,15,21,15\nc10,0,16.667,-5,20,-15 v-585 v" + -midHeight + " v-585 c-2.667,-10,-9.667,-15,-21,-15\nc-10,0,-16.667,5,-20,15z M410 15 H367 v585 v" + midHeight + " v585 h43z";
    case "lfloor":
      return "M319 602 V0 H403 V602 v" + midHeight + " v1715 h263 v84 H319z\nMM319 602 V0 H403 V602 v" + midHeight + " v1715 H319z";
    case "rfloor":
      return "M319 602 V0 H403 V602 v" + midHeight + " v1799 H0 v-84 H319z\nMM319 602 V0 H403 V602 v" + midHeight + " v1715 H319z";
    case "lceil":
      return "M403 1759 V84 H666 V0 H319 V1759 v" + midHeight + " v602 h84z\nM403 1759 V0 H319 V1759 v" + midHeight + " v602 h84z";
    case "rceil":
      return "M347 1759 V0 H0 V84 H263 V1759 v" + midHeight + " v602 h84z\nM347 1759 V0 h-84 V1759 v" + midHeight + " v602 h84z";
    case "lparen":
      return "M863,9c0,-2,-2,-5,-6,-9c0,0,-17,0,-17,0c-12.7,0,-19.3,0.3,-20,1\nc-5.3,5.3,-10.3,11,-15,17c-242.7,294.7,-395.3,682,-458,1162c-21.3,163.3,-33.3,349,\n-36,557 l0," + (midHeight + 84) + "c0.2,6,0,26,0,60c2,159.3,10,310.7,24,454c53.3,528,210,\n949.7,470,1265c4.7,6,9.7,11.7,15,17c0.7,0.7,7,1,19,1c0,0,18,0,18,0c4,-4,6,-7,6,-9\nc0,-2.7,-3.3,-8.7,-10,-18c-135.3,-192.7,-235.5,-414.3,-300.5,-665c-65,-250.7,-102.5,\n-544.7,-112.5,-882c-2,-104,-3,-167,-3,-189\nl0,-" + (midHeight + 92) + "c0,-162.7,5.7,-314,17,-454c20.7,-272,63.7,-513,129,-723c65.3,\n-210,155.3,-396.3,270,-559c6.7,-9.3,10,-15.3,10,-18z";
    case "rparen":
      return "M76,0c-16.7,0,-25,3,-25,9c0,2,2,6.3,6,13c21.3,28.7,42.3,60.3,\n63,95c96.7,156.7,172.8,332.5,228.5,527.5c55.7,195,92.8,416.5,111.5,664.5\nc11.3,139.3,17,290.7,17,454c0,28,1.7,43,3.3,45l0," + (midHeight + 9) + "\nc-3,4,-3.3,16.7,-3.3,38c0,162,-5.7,313.7,-17,455c-18.7,248,-55.8,469.3,-111.5,664\nc-55.7,194.7,-131.8,370.3,-228.5,527c-20.7,34.7,-41.7,66.3,-63,95c-2,3.3,-4,7,-6,11\nc0,7.3,5.7,11,17,11c0,0,11,0,11,0c9.3,0,14.3,-0.3,15,-1c5.3,-5.3,10.3,-11,15,-17\nc242.7,-294.7,395.3,-681.7,458,-1161c21.3,-164.7,33.3,-350.7,36,-558\nl0,-" + (midHeight + 144) + "c-2,-159.3,-10,-310.7,-24,-454c-53.3,-528,-210,-949.7,\n-470,-1265c-4.7,-6,-9.7,-11.7,-15,-17c-0.7,-0.7,-6.7,-1,-18,-1z";
    default:
      throw new Error("Unknown stretchy delimiter.");
  }
};
function isMathDomNode(node) {
  return "toText" in node;
}
var DocumentFragment = class {
  // Never used; needed for satisfying interface.
  constructor(children) {
    this.children = void 0;
    this.classes = void 0;
    this.height = void 0;
    this.depth = void 0;
    this.maxFontSize = void 0;
    this.style = void 0;
    this.children = children;
    this.classes = [];
    this.height = 0;
    this.depth = 0;
    this.maxFontSize = 0;
    this.style = {};
  }
  hasClass(className) {
    return this.classes.includes(className);
  }
  /** Convert the fragment into a node. */
  toNode() {
    var frag = document.createDocumentFragment();
    for (var i = 0; i < this.children.length; i++) {
      frag.appendChild(this.children[i].toNode());
    }
    return frag;
  }
  /** Convert the fragment into HTML markup. */
  toMarkup() {
    var markup = "";
    for (var i = 0; i < this.children.length; i++) {
      markup += this.children[i].toMarkup();
    }
    return markup;
  }
  /**
   * Converts the math node into a string, similar to innerText. Applies to
   * MathDomNode's only.
   */
  toText() {
    return this.children.map((child) => {
      if (isMathDomNode(child)) {
        return child.toText();
      }
      throw new Error("Expected MathDomNode with toText, got " + child.constructor.name);
    }).join("");
  }
};
var ptPerUnit = {
  // https://en.wikibooks.org/wiki/LaTeX/Lengths and
  // https://tex.stackexchange.com/a/8263
  "pt": 1,
  // TeX point
  "mm": 7227 / 2540,
  // millimeter
  "cm": 7227 / 254,
  // centimeter
  "in": 72.27,
  // inch
  "bp": 803 / 800,
  // big (PostScript) points
  "pc": 12,
  // pica
  "dd": 1238 / 1157,
  // didot
  "cc": 14856 / 1157,
  // cicero (12 didot)
  "nd": 685 / 642,
  // new didot
  "nc": 1370 / 107,
  // new cicero (12 new didot)
  "sp": 1 / 65536,
  // scaled point (TeX's internal smallest unit)
  // https://tex.stackexchange.com/a/41371
  "px": 803 / 800
  // \pdfpxdimen defaults to 1 bp in pdfTeX and LuaTeX
};
var relativeUnit = {
  "ex": true,
  "em": true,
  "mu": true
};
var validUnit = function validUnit2(unit) {
  if (typeof unit !== "string") {
    unit = unit.unit;
  }
  return unit in ptPerUnit || unit in relativeUnit || unit === "ex";
};
var calculateSize = function calculateSize2(sizeValue, options) {
  var scale;
  if (sizeValue.unit in ptPerUnit) {
    scale = ptPerUnit[sizeValue.unit] / options.fontMetrics().ptPerEm / options.sizeMultiplier;
  } else if (sizeValue.unit === "mu") {
    scale = options.fontMetrics().cssEmPerMu;
  } else {
    var unitOptions;
    if (options.style.isTight()) {
      unitOptions = options.havingStyle(options.style.text());
    } else {
      unitOptions = options;
    }
    if (sizeValue.unit === "ex") {
      scale = unitOptions.fontMetrics().xHeight;
    } else if (sizeValue.unit === "em") {
      scale = unitOptions.fontMetrics().quad;
    } else {
      throw new ParseError("Invalid unit: '" + sizeValue.unit + "'");
    }
    if (unitOptions !== options) {
      scale *= unitOptions.sizeMultiplier / options.sizeMultiplier;
    }
  }
  return Math.min(sizeValue.number * scale, options.maxSize);
};
var makeEm = function makeEm2(n) {
  return +n.toFixed(4) + "em";
};
var createClass = function createClass2(classes) {
  return classes.filter((cls) => cls).join(" ");
};
var cssStyleToString = function cssStyleToString2(style) {
  var styles3 = "";
  for (var key of Object.keys(style)) {
    var value = style[key];
    if (value !== void 0) {
      styles3 += hyphenate(key) + ":" + value + ";";
    }
  }
  return styles3;
};
var initNode = function initNode2(classes, options, style) {
  this.classes = classes || [];
  this.attributes = {};
  this.height = 0;
  this.depth = 0;
  this.maxFontSize = 0;
  this.style = style || {};
  if (options) {
    if (options.style.isTight()) {
      this.classes.push("mtight");
    }
    var color = options.getColor();
    if (color) {
      this.style.color = color;
    }
  }
};
var toNode = function toNode2(tagName) {
  var node = document.createElement(tagName);
  node.className = createClass(this.classes);
  Object.assign(node.style, this.style);
  for (var attr of Object.keys(this.attributes)) {
    node.setAttribute(attr, this.attributes[attr]);
  }
  for (var i = 0; i < this.children.length; i++) {
    node.appendChild(this.children[i].toNode());
  }
  return node;
};
var invalidAttributeNameRegex = /[\s"'>/=\x00-\x1f]/;
var toMarkup = function toMarkup2(tagName) {
  var markup = "<" + tagName;
  if (this.classes.length) {
    markup += ' class="' + escape(createClass(this.classes)) + '"';
  }
  var styles3 = cssStyleToString(this.style);
  if (styles3) {
    markup += ' style="' + escape(styles3) + '"';
  }
  for (var attr of Object.keys(this.attributes)) {
    if (invalidAttributeNameRegex.test(attr)) {
      throw new ParseError("Invalid attribute name '" + attr + "'");
    }
    markup += " " + attr + '="' + escape(this.attributes[attr]) + '"';
  }
  markup += ">";
  for (var i = 0; i < this.children.length; i++) {
    markup += this.children[i].toMarkup();
  }
  markup += "</" + tagName + ">";
  return markup;
};
var Span = class {
  constructor(classes, children, options, style) {
    this.children = void 0;
    this.attributes = void 0;
    this.classes = void 0;
    this.height = void 0;
    this.depth = void 0;
    this.width = void 0;
    this.maxFontSize = void 0;
    this.style = void 0;
    this.italic = void 0;
    initNode.call(this, classes, options, style);
    this.children = children || [];
  }
  /**
   * Sets an arbitrary attribute on the span. Warning: use this wisely. Not
   * all browsers support attributes the same, and having too many custom
   * attributes is probably bad.
   */
  setAttribute(attribute, value) {
    this.attributes[attribute] = value;
  }
  hasClass(className) {
    return this.classes.includes(className);
  }
  toNode() {
    return toNode.call(this, "span");
  }
  toMarkup() {
    return toMarkup.call(this, "span");
  }
};
var Anchor = class {
  constructor(href, classes, children, options) {
    this.children = void 0;
    this.attributes = void 0;
    this.classes = void 0;
    this.height = void 0;
    this.depth = void 0;
    this.maxFontSize = void 0;
    this.style = void 0;
    initNode.call(this, classes, options);
    this.children = children || [];
    this.setAttribute("href", href);
  }
  setAttribute(attribute, value) {
    this.attributes[attribute] = value;
  }
  hasClass(className) {
    return this.classes.includes(className);
  }
  toNode() {
    return toNode.call(this, "a");
  }
  toMarkup() {
    return toMarkup.call(this, "a");
  }
};
var Img = class {
  constructor(src, alt, style) {
    this.src = void 0;
    this.alt = void 0;
    this.classes = void 0;
    this.height = void 0;
    this.depth = void 0;
    this.maxFontSize = void 0;
    this.style = void 0;
    this.alt = alt;
    this.src = src;
    this.classes = ["mord"];
    this.height = 0;
    this.depth = 0;
    this.maxFontSize = 0;
    this.style = style;
  }
  hasClass(className) {
    return this.classes.includes(className);
  }
  toNode() {
    var node = document.createElement("img");
    node.src = this.src;
    node.alt = this.alt;
    node.className = "mord";
    Object.assign(node.style, this.style);
    return node;
  }
  toMarkup() {
    var markup = '<img src="' + escape(this.src) + '"' + (' alt="' + escape(this.alt) + '"');
    var styles3 = cssStyleToString(this.style);
    if (styles3) {
      markup += ' style="' + escape(styles3) + '"';
    }
    markup += "'/>";
    return markup;
  }
};
var iCombinations = {
  "\xEE": "\u0131\u0302",
  "\xEF": "\u0131\u0308",
  "\xED": "\u0131\u0301",
  // 'ī': '\u0131\u0304', // enable when we add Extended Latin
  "\xEC": "\u0131\u0300"
};
var SymbolNode = class {
  constructor(text2, height, depth, italic2, skew, width, classes, style) {
    this.text = void 0;
    this.height = void 0;
    this.depth = void 0;
    this.italic = void 0;
    this.skew = void 0;
    this.width = void 0;
    this.maxFontSize = void 0;
    this.classes = void 0;
    this.style = void 0;
    this.text = text2;
    this.height = height || 0;
    this.depth = depth || 0;
    this.italic = italic2 || 0;
    this.skew = skew || 0;
    this.width = width || 0;
    this.classes = classes || [];
    this.style = style || {};
    this.maxFontSize = 0;
    var script2 = scriptFromCodepoint(this.text.charCodeAt(0));
    if (script2) {
      this.classes.push(script2 + "_fallback");
    }
    if (/[îïíì]/.test(this.text)) {
      this.text = iCombinations[this.text];
    }
  }
  hasClass(className) {
    return this.classes.includes(className);
  }
  /**
   * Creates a text node or span from a symbol node. Note that a span is only
   * created if it is needed.
   */
  toNode() {
    var node = document.createTextNode(this.text);
    var span = null;
    if (this.italic > 0) {
      span = document.createElement("span");
      span.style.marginRight = makeEm(this.italic);
    }
    if (this.classes.length > 0) {
      span = span || document.createElement("span");
      span.className = createClass(this.classes);
    }
    if (Object.keys(this.style).length > 0) {
      span = span || document.createElement("span");
      Object.assign(span.style, this.style);
    }
    if (span) {
      span.appendChild(node);
      return span;
    } else {
      return node;
    }
  }
  /**
   * Creates markup for a symbol node.
   */
  toMarkup() {
    var needsSpan = false;
    var markup = "<span";
    if (this.classes.length) {
      needsSpan = true;
      markup += ' class="';
      markup += escape(createClass(this.classes));
      markup += '"';
    }
    var styles3 = "";
    if (this.italic > 0) {
      styles3 += "margin-right:" + makeEm(this.italic) + ";";
    }
    styles3 += cssStyleToString(this.style);
    if (styles3) {
      needsSpan = true;
      markup += ' style="' + escape(styles3) + '"';
    }
    var escaped = escape(this.text);
    if (needsSpan) {
      markup += ">";
      markup += escaped;
      markup += "</span>";
      return markup;
    } else {
      return escaped;
    }
  }
};
var SvgNode = class {
  constructor(children, attributes) {
    this.children = void 0;
    this.attributes = void 0;
    this.children = children || [];
    this.attributes = attributes || {};
  }
  toNode() {
    var svgNS = "http://www.w3.org/2000/svg";
    var node = document.createElementNS(svgNS, "svg");
    for (var attr of Object.keys(this.attributes)) {
      node.setAttribute(attr, this.attributes[attr]);
    }
    for (var i = 0; i < this.children.length; i++) {
      node.appendChild(this.children[i].toNode());
    }
    return node;
  }
  toMarkup() {
    var markup = '<svg xmlns="http://www.w3.org/2000/svg"';
    for (var attr of Object.keys(this.attributes)) {
      markup += " " + attr + '="' + escape(this.attributes[attr]) + '"';
    }
    markup += ">";
    for (var i = 0; i < this.children.length; i++) {
      markup += this.children[i].toMarkup();
    }
    markup += "</svg>";
    return markup;
  }
};
var PathNode = class {
  constructor(pathName, alternate) {
    this.pathName = void 0;
    this.alternate = void 0;
    this.pathName = pathName;
    this.alternate = alternate;
  }
  toNode() {
    var svgNS = "http://www.w3.org/2000/svg";
    var node = document.createElementNS(svgNS, "path");
    if (this.alternate) {
      node.setAttribute("d", this.alternate);
    } else {
      node.setAttribute("d", path[this.pathName]);
    }
    return node;
  }
  toMarkup() {
    if (this.alternate) {
      return '<path d="' + escape(this.alternate) + '"/>';
    } else {
      return '<path d="' + escape(path[this.pathName]) + '"/>';
    }
  }
};
var LineNode = class {
  constructor(attributes) {
    this.attributes = void 0;
    this.attributes = attributes || {};
  }
  toNode() {
    var svgNS = "http://www.w3.org/2000/svg";
    var node = document.createElementNS(svgNS, "line");
    for (var attr of Object.keys(this.attributes)) {
      node.setAttribute(attr, this.attributes[attr]);
    }
    return node;
  }
  toMarkup() {
    var markup = "<line";
    for (var attr of Object.keys(this.attributes)) {
      markup += " " + attr + '="' + escape(this.attributes[attr]) + '"';
    }
    markup += "/>";
    return markup;
  }
};
function assertSymbolDomNode(group) {
  if (group instanceof SymbolNode) {
    return group;
  } else {
    throw new Error("Expected symbolNode but got " + String(group) + ".");
  }
}
function assertSpan(group) {
  if (group instanceof Span) {
    return group;
  } else {
    throw new Error("Expected span<HtmlDomNode> but got " + String(group) + ".");
  }
}
var hasHtmlDomChildren = (node) => node instanceof Span || node instanceof Anchor || node instanceof DocumentFragment;
var fontMetricsData = {
  "AMS-Regular": {
    "32": [0, 0, 0, 0, 0.25],
    "65": [0, 0.68889, 0, 0, 0.72222],
    "66": [0, 0.68889, 0, 0, 0.66667],
    "67": [0, 0.68889, 0, 0, 0.72222],
    "68": [0, 0.68889, 0, 0, 0.72222],
    "69": [0, 0.68889, 0, 0, 0.66667],
    "70": [0, 0.68889, 0, 0, 0.61111],
    "71": [0, 0.68889, 0, 0, 0.77778],
    "72": [0, 0.68889, 0, 0, 0.77778],
    "73": [0, 0.68889, 0, 0, 0.38889],
    "74": [0.16667, 0.68889, 0, 0, 0.5],
    "75": [0, 0.68889, 0, 0, 0.77778],
    "76": [0, 0.68889, 0, 0, 0.66667],
    "77": [0, 0.68889, 0, 0, 0.94445],
    "78": [0, 0.68889, 0, 0, 0.72222],
    "79": [0.16667, 0.68889, 0, 0, 0.77778],
    "80": [0, 0.68889, 0, 0, 0.61111],
    "81": [0.16667, 0.68889, 0, 0, 0.77778],
    "82": [0, 0.68889, 0, 0, 0.72222],
    "83": [0, 0.68889, 0, 0, 0.55556],
    "84": [0, 0.68889, 0, 0, 0.66667],
    "85": [0, 0.68889, 0, 0, 0.72222],
    "86": [0, 0.68889, 0, 0, 0.72222],
    "87": [0, 0.68889, 0, 0, 1],
    "88": [0, 0.68889, 0, 0, 0.72222],
    "89": [0, 0.68889, 0, 0, 0.72222],
    "90": [0, 0.68889, 0, 0, 0.66667],
    "107": [0, 0.68889, 0, 0, 0.55556],
    "160": [0, 0, 0, 0, 0.25],
    "165": [0, 0.675, 0.025, 0, 0.75],
    "174": [0.15559, 0.69224, 0, 0, 0.94666],
    "240": [0, 0.68889, 0, 0, 0.55556],
    "295": [0, 0.68889, 0, 0, 0.54028],
    "710": [0, 0.825, 0, 0, 2.33334],
    "732": [0, 0.9, 0, 0, 2.33334],
    "770": [0, 0.825, 0, 0, 2.33334],
    "771": [0, 0.9, 0, 0, 2.33334],
    "989": [0.08167, 0.58167, 0, 0, 0.77778],
    "1008": [0, 0.43056, 0.04028, 0, 0.66667],
    "8245": [0, 0.54986, 0, 0, 0.275],
    "8463": [0, 0.68889, 0, 0, 0.54028],
    "8487": [0, 0.68889, 0, 0, 0.72222],
    "8498": [0, 0.68889, 0, 0, 0.55556],
    "8502": [0, 0.68889, 0, 0, 0.66667],
    "8503": [0, 0.68889, 0, 0, 0.44445],
    "8504": [0, 0.68889, 0, 0, 0.66667],
    "8513": [0, 0.68889, 0, 0, 0.63889],
    "8592": [-0.03598, 0.46402, 0, 0, 0.5],
    "8594": [-0.03598, 0.46402, 0, 0, 0.5],
    "8602": [-0.13313, 0.36687, 0, 0, 1],
    "8603": [-0.13313, 0.36687, 0, 0, 1],
    "8606": [0.01354, 0.52239, 0, 0, 1],
    "8608": [0.01354, 0.52239, 0, 0, 1],
    "8610": [0.01354, 0.52239, 0, 0, 1.11111],
    "8611": [0.01354, 0.52239, 0, 0, 1.11111],
    "8619": [0, 0.54986, 0, 0, 1],
    "8620": [0, 0.54986, 0, 0, 1],
    "8621": [-0.13313, 0.37788, 0, 0, 1.38889],
    "8622": [-0.13313, 0.36687, 0, 0, 1],
    "8624": [0, 0.69224, 0, 0, 0.5],
    "8625": [0, 0.69224, 0, 0, 0.5],
    "8630": [0, 0.43056, 0, 0, 1],
    "8631": [0, 0.43056, 0, 0, 1],
    "8634": [0.08198, 0.58198, 0, 0, 0.77778],
    "8635": [0.08198, 0.58198, 0, 0, 0.77778],
    "8638": [0.19444, 0.69224, 0, 0, 0.41667],
    "8639": [0.19444, 0.69224, 0, 0, 0.41667],
    "8642": [0.19444, 0.69224, 0, 0, 0.41667],
    "8643": [0.19444, 0.69224, 0, 0, 0.41667],
    "8644": [0.1808, 0.675, 0, 0, 1],
    "8646": [0.1808, 0.675, 0, 0, 1],
    "8647": [0.1808, 0.675, 0, 0, 1],
    "8648": [0.19444, 0.69224, 0, 0, 0.83334],
    "8649": [0.1808, 0.675, 0, 0, 1],
    "8650": [0.19444, 0.69224, 0, 0, 0.83334],
    "8651": [0.01354, 0.52239, 0, 0, 1],
    "8652": [0.01354, 0.52239, 0, 0, 1],
    "8653": [-0.13313, 0.36687, 0, 0, 1],
    "8654": [-0.13313, 0.36687, 0, 0, 1],
    "8655": [-0.13313, 0.36687, 0, 0, 1],
    "8666": [0.13667, 0.63667, 0, 0, 1],
    "8667": [0.13667, 0.63667, 0, 0, 1],
    "8669": [-0.13313, 0.37788, 0, 0, 1],
    "8672": [-0.064, 0.437, 0, 0, 1.334],
    "8674": [-0.064, 0.437, 0, 0, 1.334],
    "8705": [0, 0.825, 0, 0, 0.5],
    "8708": [0, 0.68889, 0, 0, 0.55556],
    "8709": [0.08167, 0.58167, 0, 0, 0.77778],
    "8717": [0, 0.43056, 0, 0, 0.42917],
    "8722": [-0.03598, 0.46402, 0, 0, 0.5],
    "8724": [0.08198, 0.69224, 0, 0, 0.77778],
    "8726": [0.08167, 0.58167, 0, 0, 0.77778],
    "8733": [0, 0.69224, 0, 0, 0.77778],
    "8736": [0, 0.69224, 0, 0, 0.72222],
    "8737": [0, 0.69224, 0, 0, 0.72222],
    "8738": [0.03517, 0.52239, 0, 0, 0.72222],
    "8739": [0.08167, 0.58167, 0, 0, 0.22222],
    "8740": [0.25142, 0.74111, 0, 0, 0.27778],
    "8741": [0.08167, 0.58167, 0, 0, 0.38889],
    "8742": [0.25142, 0.74111, 0, 0, 0.5],
    "8756": [0, 0.69224, 0, 0, 0.66667],
    "8757": [0, 0.69224, 0, 0, 0.66667],
    "8764": [-0.13313, 0.36687, 0, 0, 0.77778],
    "8765": [-0.13313, 0.37788, 0, 0, 0.77778],
    "8769": [-0.13313, 0.36687, 0, 0, 0.77778],
    "8770": [-0.03625, 0.46375, 0, 0, 0.77778],
    "8774": [0.30274, 0.79383, 0, 0, 0.77778],
    "8776": [-0.01688, 0.48312, 0, 0, 0.77778],
    "8778": [0.08167, 0.58167, 0, 0, 0.77778],
    "8782": [0.06062, 0.54986, 0, 0, 0.77778],
    "8783": [0.06062, 0.54986, 0, 0, 0.77778],
    "8785": [0.08198, 0.58198, 0, 0, 0.77778],
    "8786": [0.08198, 0.58198, 0, 0, 0.77778],
    "8787": [0.08198, 0.58198, 0, 0, 0.77778],
    "8790": [0, 0.69224, 0, 0, 0.77778],
    "8791": [0.22958, 0.72958, 0, 0, 0.77778],
    "8796": [0.08198, 0.91667, 0, 0, 0.77778],
    "8806": [0.25583, 0.75583, 0, 0, 0.77778],
    "8807": [0.25583, 0.75583, 0, 0, 0.77778],
    "8808": [0.25142, 0.75726, 0, 0, 0.77778],
    "8809": [0.25142, 0.75726, 0, 0, 0.77778],
    "8812": [0.25583, 0.75583, 0, 0, 0.5],
    "8814": [0.20576, 0.70576, 0, 0, 0.77778],
    "8815": [0.20576, 0.70576, 0, 0, 0.77778],
    "8816": [0.30274, 0.79383, 0, 0, 0.77778],
    "8817": [0.30274, 0.79383, 0, 0, 0.77778],
    "8818": [0.22958, 0.72958, 0, 0, 0.77778],
    "8819": [0.22958, 0.72958, 0, 0, 0.77778],
    "8822": [0.1808, 0.675, 0, 0, 0.77778],
    "8823": [0.1808, 0.675, 0, 0, 0.77778],
    "8828": [0.13667, 0.63667, 0, 0, 0.77778],
    "8829": [0.13667, 0.63667, 0, 0, 0.77778],
    "8830": [0.22958, 0.72958, 0, 0, 0.77778],
    "8831": [0.22958, 0.72958, 0, 0, 0.77778],
    "8832": [0.20576, 0.70576, 0, 0, 0.77778],
    "8833": [0.20576, 0.70576, 0, 0, 0.77778],
    "8840": [0.30274, 0.79383, 0, 0, 0.77778],
    "8841": [0.30274, 0.79383, 0, 0, 0.77778],
    "8842": [0.13597, 0.63597, 0, 0, 0.77778],
    "8843": [0.13597, 0.63597, 0, 0, 0.77778],
    "8847": [0.03517, 0.54986, 0, 0, 0.77778],
    "8848": [0.03517, 0.54986, 0, 0, 0.77778],
    "8858": [0.08198, 0.58198, 0, 0, 0.77778],
    "8859": [0.08198, 0.58198, 0, 0, 0.77778],
    "8861": [0.08198, 0.58198, 0, 0, 0.77778],
    "8862": [0, 0.675, 0, 0, 0.77778],
    "8863": [0, 0.675, 0, 0, 0.77778],
    "8864": [0, 0.675, 0, 0, 0.77778],
    "8865": [0, 0.675, 0, 0, 0.77778],
    "8872": [0, 0.69224, 0, 0, 0.61111],
    "8873": [0, 0.69224, 0, 0, 0.72222],
    "8874": [0, 0.69224, 0, 0, 0.88889],
    "8876": [0, 0.68889, 0, 0, 0.61111],
    "8877": [0, 0.68889, 0, 0, 0.61111],
    "8878": [0, 0.68889, 0, 0, 0.72222],
    "8879": [0, 0.68889, 0, 0, 0.72222],
    "8882": [0.03517, 0.54986, 0, 0, 0.77778],
    "8883": [0.03517, 0.54986, 0, 0, 0.77778],
    "8884": [0.13667, 0.63667, 0, 0, 0.77778],
    "8885": [0.13667, 0.63667, 0, 0, 0.77778],
    "8888": [0, 0.54986, 0, 0, 1.11111],
    "8890": [0.19444, 0.43056, 0, 0, 0.55556],
    "8891": [0.19444, 0.69224, 0, 0, 0.61111],
    "8892": [0.19444, 0.69224, 0, 0, 0.61111],
    "8901": [0, 0.54986, 0, 0, 0.27778],
    "8903": [0.08167, 0.58167, 0, 0, 0.77778],
    "8905": [0.08167, 0.58167, 0, 0, 0.77778],
    "8906": [0.08167, 0.58167, 0, 0, 0.77778],
    "8907": [0, 0.69224, 0, 0, 0.77778],
    "8908": [0, 0.69224, 0, 0, 0.77778],
    "8909": [-0.03598, 0.46402, 0, 0, 0.77778],
    "8910": [0, 0.54986, 0, 0, 0.76042],
    "8911": [0, 0.54986, 0, 0, 0.76042],
    "8912": [0.03517, 0.54986, 0, 0, 0.77778],
    "8913": [0.03517, 0.54986, 0, 0, 0.77778],
    "8914": [0, 0.54986, 0, 0, 0.66667],
    "8915": [0, 0.54986, 0, 0, 0.66667],
    "8916": [0, 0.69224, 0, 0, 0.66667],
    "8918": [0.0391, 0.5391, 0, 0, 0.77778],
    "8919": [0.0391, 0.5391, 0, 0, 0.77778],
    "8920": [0.03517, 0.54986, 0, 0, 1.33334],
    "8921": [0.03517, 0.54986, 0, 0, 1.33334],
    "8922": [0.38569, 0.88569, 0, 0, 0.77778],
    "8923": [0.38569, 0.88569, 0, 0, 0.77778],
    "8926": [0.13667, 0.63667, 0, 0, 0.77778],
    "8927": [0.13667, 0.63667, 0, 0, 0.77778],
    "8928": [0.30274, 0.79383, 0, 0, 0.77778],
    "8929": [0.30274, 0.79383, 0, 0, 0.77778],
    "8934": [0.23222, 0.74111, 0, 0, 0.77778],
    "8935": [0.23222, 0.74111, 0, 0, 0.77778],
    "8936": [0.23222, 0.74111, 0, 0, 0.77778],
    "8937": [0.23222, 0.74111, 0, 0, 0.77778],
    "8938": [0.20576, 0.70576, 0, 0, 0.77778],
    "8939": [0.20576, 0.70576, 0, 0, 0.77778],
    "8940": [0.30274, 0.79383, 0, 0, 0.77778],
    "8941": [0.30274, 0.79383, 0, 0, 0.77778],
    "8994": [0.19444, 0.69224, 0, 0, 0.77778],
    "8995": [0.19444, 0.69224, 0, 0, 0.77778],
    "9416": [0.15559, 0.69224, 0, 0, 0.90222],
    "9484": [0, 0.69224, 0, 0, 0.5],
    "9488": [0, 0.69224, 0, 0, 0.5],
    "9492": [0, 0.37788, 0, 0, 0.5],
    "9496": [0, 0.37788, 0, 0, 0.5],
    "9585": [0.19444, 0.68889, 0, 0, 0.88889],
    "9586": [0.19444, 0.74111, 0, 0, 0.88889],
    "9632": [0, 0.675, 0, 0, 0.77778],
    "9633": [0, 0.675, 0, 0, 0.77778],
    "9650": [0, 0.54986, 0, 0, 0.72222],
    "9651": [0, 0.54986, 0, 0, 0.72222],
    "9654": [0.03517, 0.54986, 0, 0, 0.77778],
    "9660": [0, 0.54986, 0, 0, 0.72222],
    "9661": [0, 0.54986, 0, 0, 0.72222],
    "9664": [0.03517, 0.54986, 0, 0, 0.77778],
    "9674": [0.11111, 0.69224, 0, 0, 0.66667],
    "9733": [0.19444, 0.69224, 0, 0, 0.94445],
    "10003": [0, 0.69224, 0, 0, 0.83334],
    "10016": [0, 0.69224, 0, 0, 0.83334],
    "10731": [0.11111, 0.69224, 0, 0, 0.66667],
    "10846": [0.19444, 0.75583, 0, 0, 0.61111],
    "10877": [0.13667, 0.63667, 0, 0, 0.77778],
    "10878": [0.13667, 0.63667, 0, 0, 0.77778],
    "10885": [0.25583, 0.75583, 0, 0, 0.77778],
    "10886": [0.25583, 0.75583, 0, 0, 0.77778],
    "10887": [0.13597, 0.63597, 0, 0, 0.77778],
    "10888": [0.13597, 0.63597, 0, 0, 0.77778],
    "10889": [0.26167, 0.75726, 0, 0, 0.77778],
    "10890": [0.26167, 0.75726, 0, 0, 0.77778],
    "10891": [0.48256, 0.98256, 0, 0, 0.77778],
    "10892": [0.48256, 0.98256, 0, 0, 0.77778],
    "10901": [0.13667, 0.63667, 0, 0, 0.77778],
    "10902": [0.13667, 0.63667, 0, 0, 0.77778],
    "10933": [0.25142, 0.75726, 0, 0, 0.77778],
    "10934": [0.25142, 0.75726, 0, 0, 0.77778],
    "10935": [0.26167, 0.75726, 0, 0, 0.77778],
    "10936": [0.26167, 0.75726, 0, 0, 0.77778],
    "10937": [0.26167, 0.75726, 0, 0, 0.77778],
    "10938": [0.26167, 0.75726, 0, 0, 0.77778],
    "10949": [0.25583, 0.75583, 0, 0, 0.77778],
    "10950": [0.25583, 0.75583, 0, 0, 0.77778],
    "10955": [0.28481, 0.79383, 0, 0, 0.77778],
    "10956": [0.28481, 0.79383, 0, 0, 0.77778],
    "57350": [0.08167, 0.58167, 0, 0, 0.22222],
    "57351": [0.08167, 0.58167, 0, 0, 0.38889],
    "57352": [0.08167, 0.58167, 0, 0, 0.77778],
    "57353": [0, 0.43056, 0.04028, 0, 0.66667],
    "57356": [0.25142, 0.75726, 0, 0, 0.77778],
    "57357": [0.25142, 0.75726, 0, 0, 0.77778],
    "57358": [0.41951, 0.91951, 0, 0, 0.77778],
    "57359": [0.30274, 0.79383, 0, 0, 0.77778],
    "57360": [0.30274, 0.79383, 0, 0, 0.77778],
    "57361": [0.41951, 0.91951, 0, 0, 0.77778],
    "57366": [0.25142, 0.75726, 0, 0, 0.77778],
    "57367": [0.25142, 0.75726, 0, 0, 0.77778],
    "57368": [0.25142, 0.75726, 0, 0, 0.77778],
    "57369": [0.25142, 0.75726, 0, 0, 0.77778],
    "57370": [0.13597, 0.63597, 0, 0, 0.77778],
    "57371": [0.13597, 0.63597, 0, 0, 0.77778]
  },
  "Caligraphic-Regular": {
    "32": [0, 0, 0, 0, 0.25],
    "65": [0, 0.68333, 0, 0.19445, 0.79847],
    "66": [0, 0.68333, 0.03041, 0.13889, 0.65681],
    "67": [0, 0.68333, 0.05834, 0.13889, 0.52653],
    "68": [0, 0.68333, 0.02778, 0.08334, 0.77139],
    "69": [0, 0.68333, 0.08944, 0.11111, 0.52778],
    "70": [0, 0.68333, 0.09931, 0.11111, 0.71875],
    "71": [0.09722, 0.68333, 0.0593, 0.11111, 0.59487],
    "72": [0, 0.68333, 965e-5, 0.11111, 0.84452],
    "73": [0, 0.68333, 0.07382, 0, 0.54452],
    "74": [0.09722, 0.68333, 0.18472, 0.16667, 0.67778],
    "75": [0, 0.68333, 0.01445, 0.05556, 0.76195],
    "76": [0, 0.68333, 0, 0.13889, 0.68972],
    "77": [0, 0.68333, 0, 0.13889, 1.2009],
    "78": [0, 0.68333, 0.14736, 0.08334, 0.82049],
    "79": [0, 0.68333, 0.02778, 0.11111, 0.79611],
    "80": [0, 0.68333, 0.08222, 0.08334, 0.69556],
    "81": [0.09722, 0.68333, 0, 0.11111, 0.81667],
    "82": [0, 0.68333, 0, 0.08334, 0.8475],
    "83": [0, 0.68333, 0.075, 0.13889, 0.60556],
    "84": [0, 0.68333, 0.25417, 0, 0.54464],
    "85": [0, 0.68333, 0.09931, 0.08334, 0.62583],
    "86": [0, 0.68333, 0.08222, 0, 0.61278],
    "87": [0, 0.68333, 0.08222, 0.08334, 0.98778],
    "88": [0, 0.68333, 0.14643, 0.13889, 0.7133],
    "89": [0.09722, 0.68333, 0.08222, 0.08334, 0.66834],
    "90": [0, 0.68333, 0.07944, 0.13889, 0.72473],
    "160": [0, 0, 0, 0, 0.25]
  },
  "Fraktur-Regular": {
    "32": [0, 0, 0, 0, 0.25],
    "33": [0, 0.69141, 0, 0, 0.29574],
    "34": [0, 0.69141, 0, 0, 0.21471],
    "38": [0, 0.69141, 0, 0, 0.73786],
    "39": [0, 0.69141, 0, 0, 0.21201],
    "40": [0.24982, 0.74947, 0, 0, 0.38865],
    "41": [0.24982, 0.74947, 0, 0, 0.38865],
    "42": [0, 0.62119, 0, 0, 0.27764],
    "43": [0.08319, 0.58283, 0, 0, 0.75623],
    "44": [0, 0.10803, 0, 0, 0.27764],
    "45": [0.08319, 0.58283, 0, 0, 0.75623],
    "46": [0, 0.10803, 0, 0, 0.27764],
    "47": [0.24982, 0.74947, 0, 0, 0.50181],
    "48": [0, 0.47534, 0, 0, 0.50181],
    "49": [0, 0.47534, 0, 0, 0.50181],
    "50": [0, 0.47534, 0, 0, 0.50181],
    "51": [0.18906, 0.47534, 0, 0, 0.50181],
    "52": [0.18906, 0.47534, 0, 0, 0.50181],
    "53": [0.18906, 0.47534, 0, 0, 0.50181],
    "54": [0, 0.69141, 0, 0, 0.50181],
    "55": [0.18906, 0.47534, 0, 0, 0.50181],
    "56": [0, 0.69141, 0, 0, 0.50181],
    "57": [0.18906, 0.47534, 0, 0, 0.50181],
    "58": [0, 0.47534, 0, 0, 0.21606],
    "59": [0.12604, 0.47534, 0, 0, 0.21606],
    "61": [-0.13099, 0.36866, 0, 0, 0.75623],
    "63": [0, 0.69141, 0, 0, 0.36245],
    "65": [0, 0.69141, 0, 0, 0.7176],
    "66": [0, 0.69141, 0, 0, 0.88397],
    "67": [0, 0.69141, 0, 0, 0.61254],
    "68": [0, 0.69141, 0, 0, 0.83158],
    "69": [0, 0.69141, 0, 0, 0.66278],
    "70": [0.12604, 0.69141, 0, 0, 0.61119],
    "71": [0, 0.69141, 0, 0, 0.78539],
    "72": [0.06302, 0.69141, 0, 0, 0.7203],
    "73": [0, 0.69141, 0, 0, 0.55448],
    "74": [0.12604, 0.69141, 0, 0, 0.55231],
    "75": [0, 0.69141, 0, 0, 0.66845],
    "76": [0, 0.69141, 0, 0, 0.66602],
    "77": [0, 0.69141, 0, 0, 1.04953],
    "78": [0, 0.69141, 0, 0, 0.83212],
    "79": [0, 0.69141, 0, 0, 0.82699],
    "80": [0.18906, 0.69141, 0, 0, 0.82753],
    "81": [0.03781, 0.69141, 0, 0, 0.82699],
    "82": [0, 0.69141, 0, 0, 0.82807],
    "83": [0, 0.69141, 0, 0, 0.82861],
    "84": [0, 0.69141, 0, 0, 0.66899],
    "85": [0, 0.69141, 0, 0, 0.64576],
    "86": [0, 0.69141, 0, 0, 0.83131],
    "87": [0, 0.69141, 0, 0, 1.04602],
    "88": [0, 0.69141, 0, 0, 0.71922],
    "89": [0.18906, 0.69141, 0, 0, 0.83293],
    "90": [0.12604, 0.69141, 0, 0, 0.60201],
    "91": [0.24982, 0.74947, 0, 0, 0.27764],
    "93": [0.24982, 0.74947, 0, 0, 0.27764],
    "94": [0, 0.69141, 0, 0, 0.49965],
    "97": [0, 0.47534, 0, 0, 0.50046],
    "98": [0, 0.69141, 0, 0, 0.51315],
    "99": [0, 0.47534, 0, 0, 0.38946],
    "100": [0, 0.62119, 0, 0, 0.49857],
    "101": [0, 0.47534, 0, 0, 0.40053],
    "102": [0.18906, 0.69141, 0, 0, 0.32626],
    "103": [0.18906, 0.47534, 0, 0, 0.5037],
    "104": [0.18906, 0.69141, 0, 0, 0.52126],
    "105": [0, 0.69141, 0, 0, 0.27899],
    "106": [0, 0.69141, 0, 0, 0.28088],
    "107": [0, 0.69141, 0, 0, 0.38946],
    "108": [0, 0.69141, 0, 0, 0.27953],
    "109": [0, 0.47534, 0, 0, 0.76676],
    "110": [0, 0.47534, 0, 0, 0.52666],
    "111": [0, 0.47534, 0, 0, 0.48885],
    "112": [0.18906, 0.52396, 0, 0, 0.50046],
    "113": [0.18906, 0.47534, 0, 0, 0.48912],
    "114": [0, 0.47534, 0, 0, 0.38919],
    "115": [0, 0.47534, 0, 0, 0.44266],
    "116": [0, 0.62119, 0, 0, 0.33301],
    "117": [0, 0.47534, 0, 0, 0.5172],
    "118": [0, 0.52396, 0, 0, 0.5118],
    "119": [0, 0.52396, 0, 0, 0.77351],
    "120": [0.18906, 0.47534, 0, 0, 0.38865],
    "121": [0.18906, 0.47534, 0, 0, 0.49884],
    "122": [0.18906, 0.47534, 0, 0, 0.39054],
    "160": [0, 0, 0, 0, 0.25],
    "8216": [0, 0.69141, 0, 0, 0.21471],
    "8217": [0, 0.69141, 0, 0, 0.21471],
    "58112": [0, 0.62119, 0, 0, 0.49749],
    "58113": [0, 0.62119, 0, 0, 0.4983],
    "58114": [0.18906, 0.69141, 0, 0, 0.33328],
    "58115": [0.18906, 0.69141, 0, 0, 0.32923],
    "58116": [0.18906, 0.47534, 0, 0, 0.50343],
    "58117": [0, 0.69141, 0, 0, 0.33301],
    "58118": [0, 0.62119, 0, 0, 0.33409],
    "58119": [0, 0.47534, 0, 0, 0.50073]
  },
  "Main-Bold": {
    "32": [0, 0, 0, 0, 0.25],
    "33": [0, 0.69444, 0, 0, 0.35],
    "34": [0, 0.69444, 0, 0, 0.60278],
    "35": [0.19444, 0.69444, 0, 0, 0.95833],
    "36": [0.05556, 0.75, 0, 0, 0.575],
    "37": [0.05556, 0.75, 0, 0, 0.95833],
    "38": [0, 0.69444, 0, 0, 0.89444],
    "39": [0, 0.69444, 0, 0, 0.31944],
    "40": [0.25, 0.75, 0, 0, 0.44722],
    "41": [0.25, 0.75, 0, 0, 0.44722],
    "42": [0, 0.75, 0, 0, 0.575],
    "43": [0.13333, 0.63333, 0, 0, 0.89444],
    "44": [0.19444, 0.15556, 0, 0, 0.31944],
    "45": [0, 0.44444, 0, 0, 0.38333],
    "46": [0, 0.15556, 0, 0, 0.31944],
    "47": [0.25, 0.75, 0, 0, 0.575],
    "48": [0, 0.64444, 0, 0, 0.575],
    "49": [0, 0.64444, 0, 0, 0.575],
    "50": [0, 0.64444, 0, 0, 0.575],
    "51": [0, 0.64444, 0, 0, 0.575],
    "52": [0, 0.64444, 0, 0, 0.575],
    "53": [0, 0.64444, 0, 0, 0.575],
    "54": [0, 0.64444, 0, 0, 0.575],
    "55": [0, 0.64444, 0, 0, 0.575],
    "56": [0, 0.64444, 0, 0, 0.575],
    "57": [0, 0.64444, 0, 0, 0.575],
    "58": [0, 0.44444, 0, 0, 0.31944],
    "59": [0.19444, 0.44444, 0, 0, 0.31944],
    "60": [0.08556, 0.58556, 0, 0, 0.89444],
    "61": [-0.10889, 0.39111, 0, 0, 0.89444],
    "62": [0.08556, 0.58556, 0, 0, 0.89444],
    "63": [0, 0.69444, 0, 0, 0.54305],
    "64": [0, 0.69444, 0, 0, 0.89444],
    "65": [0, 0.68611, 0, 0, 0.86944],
    "66": [0, 0.68611, 0, 0, 0.81805],
    "67": [0, 0.68611, 0, 0, 0.83055],
    "68": [0, 0.68611, 0, 0, 0.88194],
    "69": [0, 0.68611, 0, 0, 0.75555],
    "70": [0, 0.68611, 0, 0, 0.72361],
    "71": [0, 0.68611, 0, 0, 0.90416],
    "72": [0, 0.68611, 0, 0, 0.9],
    "73": [0, 0.68611, 0, 0, 0.43611],
    "74": [0, 0.68611, 0, 0, 0.59444],
    "75": [0, 0.68611, 0, 0, 0.90138],
    "76": [0, 0.68611, 0, 0, 0.69166],
    "77": [0, 0.68611, 0, 0, 1.09166],
    "78": [0, 0.68611, 0, 0, 0.9],
    "79": [0, 0.68611, 0, 0, 0.86388],
    "80": [0, 0.68611, 0, 0, 0.78611],
    "81": [0.19444, 0.68611, 0, 0, 0.86388],
    "82": [0, 0.68611, 0, 0, 0.8625],
    "83": [0, 0.68611, 0, 0, 0.63889],
    "84": [0, 0.68611, 0, 0, 0.8],
    "85": [0, 0.68611, 0, 0, 0.88472],
    "86": [0, 0.68611, 0.01597, 0, 0.86944],
    "87": [0, 0.68611, 0.01597, 0, 1.18888],
    "88": [0, 0.68611, 0, 0, 0.86944],
    "89": [0, 0.68611, 0.02875, 0, 0.86944],
    "90": [0, 0.68611, 0, 0, 0.70277],
    "91": [0.25, 0.75, 0, 0, 0.31944],
    "92": [0.25, 0.75, 0, 0, 0.575],
    "93": [0.25, 0.75, 0, 0, 0.31944],
    "94": [0, 0.69444, 0, 0, 0.575],
    "95": [0.31, 0.13444, 0.03194, 0, 0.575],
    "97": [0, 0.44444, 0, 0, 0.55902],
    "98": [0, 0.69444, 0, 0, 0.63889],
    "99": [0, 0.44444, 0, 0, 0.51111],
    "100": [0, 0.69444, 0, 0, 0.63889],
    "101": [0, 0.44444, 0, 0, 0.52708],
    "102": [0, 0.69444, 0.10903, 0, 0.35139],
    "103": [0.19444, 0.44444, 0.01597, 0, 0.575],
    "104": [0, 0.69444, 0, 0, 0.63889],
    "105": [0, 0.69444, 0, 0, 0.31944],
    "106": [0.19444, 0.69444, 0, 0, 0.35139],
    "107": [0, 0.69444, 0, 0, 0.60694],
    "108": [0, 0.69444, 0, 0, 0.31944],
    "109": [0, 0.44444, 0, 0, 0.95833],
    "110": [0, 0.44444, 0, 0, 0.63889],
    "111": [0, 0.44444, 0, 0, 0.575],
    "112": [0.19444, 0.44444, 0, 0, 0.63889],
    "113": [0.19444, 0.44444, 0, 0, 0.60694],
    "114": [0, 0.44444, 0, 0, 0.47361],
    "115": [0, 0.44444, 0, 0, 0.45361],
    "116": [0, 0.63492, 0, 0, 0.44722],
    "117": [0, 0.44444, 0, 0, 0.63889],
    "118": [0, 0.44444, 0.01597, 0, 0.60694],
    "119": [0, 0.44444, 0.01597, 0, 0.83055],
    "120": [0, 0.44444, 0, 0, 0.60694],
    "121": [0.19444, 0.44444, 0.01597, 0, 0.60694],
    "122": [0, 0.44444, 0, 0, 0.51111],
    "123": [0.25, 0.75, 0, 0, 0.575],
    "124": [0.25, 0.75, 0, 0, 0.31944],
    "125": [0.25, 0.75, 0, 0, 0.575],
    "126": [0.35, 0.34444, 0, 0, 0.575],
    "160": [0, 0, 0, 0, 0.25],
    "163": [0, 0.69444, 0, 0, 0.86853],
    "168": [0, 0.69444, 0, 0, 0.575],
    "172": [0, 0.44444, 0, 0, 0.76666],
    "176": [0, 0.69444, 0, 0, 0.86944],
    "177": [0.13333, 0.63333, 0, 0, 0.89444],
    "184": [0.17014, 0, 0, 0, 0.51111],
    "198": [0, 0.68611, 0, 0, 1.04166],
    "215": [0.13333, 0.63333, 0, 0, 0.89444],
    "216": [0.04861, 0.73472, 0, 0, 0.89444],
    "223": [0, 0.69444, 0, 0, 0.59722],
    "230": [0, 0.44444, 0, 0, 0.83055],
    "247": [0.13333, 0.63333, 0, 0, 0.89444],
    "248": [0.09722, 0.54167, 0, 0, 0.575],
    "305": [0, 0.44444, 0, 0, 0.31944],
    "338": [0, 0.68611, 0, 0, 1.16944],
    "339": [0, 0.44444, 0, 0, 0.89444],
    "567": [0.19444, 0.44444, 0, 0, 0.35139],
    "710": [0, 0.69444, 0, 0, 0.575],
    "711": [0, 0.63194, 0, 0, 0.575],
    "713": [0, 0.59611, 0, 0, 0.575],
    "714": [0, 0.69444, 0, 0, 0.575],
    "715": [0, 0.69444, 0, 0, 0.575],
    "728": [0, 0.69444, 0, 0, 0.575],
    "729": [0, 0.69444, 0, 0, 0.31944],
    "730": [0, 0.69444, 0, 0, 0.86944],
    "732": [0, 0.69444, 0, 0, 0.575],
    "733": [0, 0.69444, 0, 0, 0.575],
    "915": [0, 0.68611, 0, 0, 0.69166],
    "916": [0, 0.68611, 0, 0, 0.95833],
    "920": [0, 0.68611, 0, 0, 0.89444],
    "923": [0, 0.68611, 0, 0, 0.80555],
    "926": [0, 0.68611, 0, 0, 0.76666],
    "928": [0, 0.68611, 0, 0, 0.9],
    "931": [0, 0.68611, 0, 0, 0.83055],
    "933": [0, 0.68611, 0, 0, 0.89444],
    "934": [0, 0.68611, 0, 0, 0.83055],
    "936": [0, 0.68611, 0, 0, 0.89444],
    "937": [0, 0.68611, 0, 0, 0.83055],
    "8211": [0, 0.44444, 0.03194, 0, 0.575],
    "8212": [0, 0.44444, 0.03194, 0, 1.14999],
    "8216": [0, 0.69444, 0, 0, 0.31944],
    "8217": [0, 0.69444, 0, 0, 0.31944],
    "8220": [0, 0.69444, 0, 0, 0.60278],
    "8221": [0, 0.69444, 0, 0, 0.60278],
    "8224": [0.19444, 0.69444, 0, 0, 0.51111],
    "8225": [0.19444, 0.69444, 0, 0, 0.51111],
    "8242": [0, 0.55556, 0, 0, 0.34444],
    "8407": [0, 0.72444, 0.15486, 0, 0.575],
    "8463": [0, 0.69444, 0, 0, 0.66759],
    "8465": [0, 0.69444, 0, 0, 0.83055],
    "8467": [0, 0.69444, 0, 0, 0.47361],
    "8472": [0.19444, 0.44444, 0, 0, 0.74027],
    "8476": [0, 0.69444, 0, 0, 0.83055],
    "8501": [0, 0.69444, 0, 0, 0.70277],
    "8592": [-0.10889, 0.39111, 0, 0, 1.14999],
    "8593": [0.19444, 0.69444, 0, 0, 0.575],
    "8594": [-0.10889, 0.39111, 0, 0, 1.14999],
    "8595": [0.19444, 0.69444, 0, 0, 0.575],
    "8596": [-0.10889, 0.39111, 0, 0, 1.14999],
    "8597": [0.25, 0.75, 0, 0, 0.575],
    "8598": [0.19444, 0.69444, 0, 0, 1.14999],
    "8599": [0.19444, 0.69444, 0, 0, 1.14999],
    "8600": [0.19444, 0.69444, 0, 0, 1.14999],
    "8601": [0.19444, 0.69444, 0, 0, 1.14999],
    "8636": [-0.10889, 0.39111, 0, 0, 1.14999],
    "8637": [-0.10889, 0.39111, 0, 0, 1.14999],
    "8640": [-0.10889, 0.39111, 0, 0, 1.14999],
    "8641": [-0.10889, 0.39111, 0, 0, 1.14999],
    "8656": [-0.10889, 0.39111, 0, 0, 1.14999],
    "8657": [0.19444, 0.69444, 0, 0, 0.70277],
    "8658": [-0.10889, 0.39111, 0, 0, 1.14999],
    "8659": [0.19444, 0.69444, 0, 0, 0.70277],
    "8660": [-0.10889, 0.39111, 0, 0, 1.14999],
    "8661": [0.25, 0.75, 0, 0, 0.70277],
    "8704": [0, 0.69444, 0, 0, 0.63889],
    "8706": [0, 0.69444, 0.06389, 0, 0.62847],
    "8707": [0, 0.69444, 0, 0, 0.63889],
    "8709": [0.05556, 0.75, 0, 0, 0.575],
    "8711": [0, 0.68611, 0, 0, 0.95833],
    "8712": [0.08556, 0.58556, 0, 0, 0.76666],
    "8715": [0.08556, 0.58556, 0, 0, 0.76666],
    "8722": [0.13333, 0.63333, 0, 0, 0.89444],
    "8723": [0.13333, 0.63333, 0, 0, 0.89444],
    "8725": [0.25, 0.75, 0, 0, 0.575],
    "8726": [0.25, 0.75, 0, 0, 0.575],
    "8727": [-0.02778, 0.47222, 0, 0, 0.575],
    "8728": [-0.02639, 0.47361, 0, 0, 0.575],
    "8729": [-0.02639, 0.47361, 0, 0, 0.575],
    "8730": [0.18, 0.82, 0, 0, 0.95833],
    "8733": [0, 0.44444, 0, 0, 0.89444],
    "8734": [0, 0.44444, 0, 0, 1.14999],
    "8736": [0, 0.69224, 0, 0, 0.72222],
    "8739": [0.25, 0.75, 0, 0, 0.31944],
    "8741": [0.25, 0.75, 0, 0, 0.575],
    "8743": [0, 0.55556, 0, 0, 0.76666],
    "8744": [0, 0.55556, 0, 0, 0.76666],
    "8745": [0, 0.55556, 0, 0, 0.76666],
    "8746": [0, 0.55556, 0, 0, 0.76666],
    "8747": [0.19444, 0.69444, 0.12778, 0, 0.56875],
    "8764": [-0.10889, 0.39111, 0, 0, 0.89444],
    "8768": [0.19444, 0.69444, 0, 0, 0.31944],
    "8771": [222e-5, 0.50222, 0, 0, 0.89444],
    "8773": [0.027, 0.638, 0, 0, 0.894],
    "8776": [0.02444, 0.52444, 0, 0, 0.89444],
    "8781": [222e-5, 0.50222, 0, 0, 0.89444],
    "8801": [222e-5, 0.50222, 0, 0, 0.89444],
    "8804": [0.19667, 0.69667, 0, 0, 0.89444],
    "8805": [0.19667, 0.69667, 0, 0, 0.89444],
    "8810": [0.08556, 0.58556, 0, 0, 1.14999],
    "8811": [0.08556, 0.58556, 0, 0, 1.14999],
    "8826": [0.08556, 0.58556, 0, 0, 0.89444],
    "8827": [0.08556, 0.58556, 0, 0, 0.89444],
    "8834": [0.08556, 0.58556, 0, 0, 0.89444],
    "8835": [0.08556, 0.58556, 0, 0, 0.89444],
    "8838": [0.19667, 0.69667, 0, 0, 0.89444],
    "8839": [0.19667, 0.69667, 0, 0, 0.89444],
    "8846": [0, 0.55556, 0, 0, 0.76666],
    "8849": [0.19667, 0.69667, 0, 0, 0.89444],
    "8850": [0.19667, 0.69667, 0, 0, 0.89444],
    "8851": [0, 0.55556, 0, 0, 0.76666],
    "8852": [0, 0.55556, 0, 0, 0.76666],
    "8853": [0.13333, 0.63333, 0, 0, 0.89444],
    "8854": [0.13333, 0.63333, 0, 0, 0.89444],
    "8855": [0.13333, 0.63333, 0, 0, 0.89444],
    "8856": [0.13333, 0.63333, 0, 0, 0.89444],
    "8857": [0.13333, 0.63333, 0, 0, 0.89444],
    "8866": [0, 0.69444, 0, 0, 0.70277],
    "8867": [0, 0.69444, 0, 0, 0.70277],
    "8868": [0, 0.69444, 0, 0, 0.89444],
    "8869": [0, 0.69444, 0, 0, 0.89444],
    "8900": [-0.02639, 0.47361, 0, 0, 0.575],
    "8901": [-0.02639, 0.47361, 0, 0, 0.31944],
    "8902": [-0.02778, 0.47222, 0, 0, 0.575],
    "8968": [0.25, 0.75, 0, 0, 0.51111],
    "8969": [0.25, 0.75, 0, 0, 0.51111],
    "8970": [0.25, 0.75, 0, 0, 0.51111],
    "8971": [0.25, 0.75, 0, 0, 0.51111],
    "8994": [-0.13889, 0.36111, 0, 0, 1.14999],
    "8995": [-0.13889, 0.36111, 0, 0, 1.14999],
    "9651": [0.19444, 0.69444, 0, 0, 1.02222],
    "9657": [-0.02778, 0.47222, 0, 0, 0.575],
    "9661": [0.19444, 0.69444, 0, 0, 1.02222],
    "9667": [-0.02778, 0.47222, 0, 0, 0.575],
    "9711": [0.19444, 0.69444, 0, 0, 1.14999],
    "9824": [0.12963, 0.69444, 0, 0, 0.89444],
    "9825": [0.12963, 0.69444, 0, 0, 0.89444],
    "9826": [0.12963, 0.69444, 0, 0, 0.89444],
    "9827": [0.12963, 0.69444, 0, 0, 0.89444],
    "9837": [0, 0.75, 0, 0, 0.44722],
    "9838": [0.19444, 0.69444, 0, 0, 0.44722],
    "9839": [0.19444, 0.69444, 0, 0, 0.44722],
    "10216": [0.25, 0.75, 0, 0, 0.44722],
    "10217": [0.25, 0.75, 0, 0, 0.44722],
    "10815": [0, 0.68611, 0, 0, 0.9],
    "10927": [0.19667, 0.69667, 0, 0, 0.89444],
    "10928": [0.19667, 0.69667, 0, 0, 0.89444],
    "57376": [0.19444, 0.69444, 0, 0, 0]
  },
  "Main-BoldItalic": {
    "32": [0, 0, 0, 0, 0.25],
    "33": [0, 0.69444, 0.11417, 0, 0.38611],
    "34": [0, 0.69444, 0.07939, 0, 0.62055],
    "35": [0.19444, 0.69444, 0.06833, 0, 0.94444],
    "37": [0.05556, 0.75, 0.12861, 0, 0.94444],
    "38": [0, 0.69444, 0.08528, 0, 0.88555],
    "39": [0, 0.69444, 0.12945, 0, 0.35555],
    "40": [0.25, 0.75, 0.15806, 0, 0.47333],
    "41": [0.25, 0.75, 0.03306, 0, 0.47333],
    "42": [0, 0.75, 0.14333, 0, 0.59111],
    "43": [0.10333, 0.60333, 0.03306, 0, 0.88555],
    "44": [0.19444, 0.14722, 0, 0, 0.35555],
    "45": [0, 0.44444, 0.02611, 0, 0.41444],
    "46": [0, 0.14722, 0, 0, 0.35555],
    "47": [0.25, 0.75, 0.15806, 0, 0.59111],
    "48": [0, 0.64444, 0.13167, 0, 0.59111],
    "49": [0, 0.64444, 0.13167, 0, 0.59111],
    "50": [0, 0.64444, 0.13167, 0, 0.59111],
    "51": [0, 0.64444, 0.13167, 0, 0.59111],
    "52": [0.19444, 0.64444, 0.13167, 0, 0.59111],
    "53": [0, 0.64444, 0.13167, 0, 0.59111],
    "54": [0, 0.64444, 0.13167, 0, 0.59111],
    "55": [0.19444, 0.64444, 0.13167, 0, 0.59111],
    "56": [0, 0.64444, 0.13167, 0, 0.59111],
    "57": [0, 0.64444, 0.13167, 0, 0.59111],
    "58": [0, 0.44444, 0.06695, 0, 0.35555],
    "59": [0.19444, 0.44444, 0.06695, 0, 0.35555],
    "61": [-0.10889, 0.39111, 0.06833, 0, 0.88555],
    "63": [0, 0.69444, 0.11472, 0, 0.59111],
    "64": [0, 0.69444, 0.09208, 0, 0.88555],
    "65": [0, 0.68611, 0, 0, 0.86555],
    "66": [0, 0.68611, 0.0992, 0, 0.81666],
    "67": [0, 0.68611, 0.14208, 0, 0.82666],
    "68": [0, 0.68611, 0.09062, 0, 0.87555],
    "69": [0, 0.68611, 0.11431, 0, 0.75666],
    "70": [0, 0.68611, 0.12903, 0, 0.72722],
    "71": [0, 0.68611, 0.07347, 0, 0.89527],
    "72": [0, 0.68611, 0.17208, 0, 0.8961],
    "73": [0, 0.68611, 0.15681, 0, 0.47166],
    "74": [0, 0.68611, 0.145, 0, 0.61055],
    "75": [0, 0.68611, 0.14208, 0, 0.89499],
    "76": [0, 0.68611, 0, 0, 0.69777],
    "77": [0, 0.68611, 0.17208, 0, 1.07277],
    "78": [0, 0.68611, 0.17208, 0, 0.8961],
    "79": [0, 0.68611, 0.09062, 0, 0.85499],
    "80": [0, 0.68611, 0.0992, 0, 0.78721],
    "81": [0.19444, 0.68611, 0.09062, 0, 0.85499],
    "82": [0, 0.68611, 0.02559, 0, 0.85944],
    "83": [0, 0.68611, 0.11264, 0, 0.64999],
    "84": [0, 0.68611, 0.12903, 0, 0.7961],
    "85": [0, 0.68611, 0.17208, 0, 0.88083],
    "86": [0, 0.68611, 0.18625, 0, 0.86555],
    "87": [0, 0.68611, 0.18625, 0, 1.15999],
    "88": [0, 0.68611, 0.15681, 0, 0.86555],
    "89": [0, 0.68611, 0.19803, 0, 0.86555],
    "90": [0, 0.68611, 0.14208, 0, 0.70888],
    "91": [0.25, 0.75, 0.1875, 0, 0.35611],
    "93": [0.25, 0.75, 0.09972, 0, 0.35611],
    "94": [0, 0.69444, 0.06709, 0, 0.59111],
    "95": [0.31, 0.13444, 0.09811, 0, 0.59111],
    "97": [0, 0.44444, 0.09426, 0, 0.59111],
    "98": [0, 0.69444, 0.07861, 0, 0.53222],
    "99": [0, 0.44444, 0.05222, 0, 0.53222],
    "100": [0, 0.69444, 0.10861, 0, 0.59111],
    "101": [0, 0.44444, 0.085, 0, 0.53222],
    "102": [0.19444, 0.69444, 0.21778, 0, 0.4],
    "103": [0.19444, 0.44444, 0.105, 0, 0.53222],
    "104": [0, 0.69444, 0.09426, 0, 0.59111],
    "105": [0, 0.69326, 0.11387, 0, 0.35555],
    "106": [0.19444, 0.69326, 0.1672, 0, 0.35555],
    "107": [0, 0.69444, 0.11111, 0, 0.53222],
    "108": [0, 0.69444, 0.10861, 0, 0.29666],
    "109": [0, 0.44444, 0.09426, 0, 0.94444],
    "110": [0, 0.44444, 0.09426, 0, 0.64999],
    "111": [0, 0.44444, 0.07861, 0, 0.59111],
    "112": [0.19444, 0.44444, 0.07861, 0, 0.59111],
    "113": [0.19444, 0.44444, 0.105, 0, 0.53222],
    "114": [0, 0.44444, 0.11111, 0, 0.50167],
    "115": [0, 0.44444, 0.08167, 0, 0.48694],
    "116": [0, 0.63492, 0.09639, 0, 0.385],
    "117": [0, 0.44444, 0.09426, 0, 0.62055],
    "118": [0, 0.44444, 0.11111, 0, 0.53222],
    "119": [0, 0.44444, 0.11111, 0, 0.76777],
    "120": [0, 0.44444, 0.12583, 0, 0.56055],
    "121": [0.19444, 0.44444, 0.105, 0, 0.56166],
    "122": [0, 0.44444, 0.13889, 0, 0.49055],
    "126": [0.35, 0.34444, 0.11472, 0, 0.59111],
    "160": [0, 0, 0, 0, 0.25],
    "168": [0, 0.69444, 0.11473, 0, 0.59111],
    "176": [0, 0.69444, 0, 0, 0.94888],
    "184": [0.17014, 0, 0, 0, 0.53222],
    "198": [0, 0.68611, 0.11431, 0, 1.02277],
    "216": [0.04861, 0.73472, 0.09062, 0, 0.88555],
    "223": [0.19444, 0.69444, 0.09736, 0, 0.665],
    "230": [0, 0.44444, 0.085, 0, 0.82666],
    "248": [0.09722, 0.54167, 0.09458, 0, 0.59111],
    "305": [0, 0.44444, 0.09426, 0, 0.35555],
    "338": [0, 0.68611, 0.11431, 0, 1.14054],
    "339": [0, 0.44444, 0.085, 0, 0.82666],
    "567": [0.19444, 0.44444, 0.04611, 0, 0.385],
    "710": [0, 0.69444, 0.06709, 0, 0.59111],
    "711": [0, 0.63194, 0.08271, 0, 0.59111],
    "713": [0, 0.59444, 0.10444, 0, 0.59111],
    "714": [0, 0.69444, 0.08528, 0, 0.59111],
    "715": [0, 0.69444, 0, 0, 0.59111],
    "728": [0, 0.69444, 0.10333, 0, 0.59111],
    "729": [0, 0.69444, 0.12945, 0, 0.35555],
    "730": [0, 0.69444, 0, 0, 0.94888],
    "732": [0, 0.69444, 0.11472, 0, 0.59111],
    "733": [0, 0.69444, 0.11472, 0, 0.59111],
    "915": [0, 0.68611, 0.12903, 0, 0.69777],
    "916": [0, 0.68611, 0, 0, 0.94444],
    "920": [0, 0.68611, 0.09062, 0, 0.88555],
    "923": [0, 0.68611, 0, 0, 0.80666],
    "926": [0, 0.68611, 0.15092, 0, 0.76777],
    "928": [0, 0.68611, 0.17208, 0, 0.8961],
    "931": [0, 0.68611, 0.11431, 0, 0.82666],
    "933": [0, 0.68611, 0.10778, 0, 0.88555],
    "934": [0, 0.68611, 0.05632, 0, 0.82666],
    "936": [0, 0.68611, 0.10778, 0, 0.88555],
    "937": [0, 0.68611, 0.0992, 0, 0.82666],
    "8211": [0, 0.44444, 0.09811, 0, 0.59111],
    "8212": [0, 0.44444, 0.09811, 0, 1.18221],
    "8216": [0, 0.69444, 0.12945, 0, 0.35555],
    "8217": [0, 0.69444, 0.12945, 0, 0.35555],
    "8220": [0, 0.69444, 0.16772, 0, 0.62055],
    "8221": [0, 0.69444, 0.07939, 0, 0.62055]
  },
  "Main-Italic": {
    "32": [0, 0, 0, 0, 0.25],
    "33": [0, 0.69444, 0.12417, 0, 0.30667],
    "34": [0, 0.69444, 0.06961, 0, 0.51444],
    "35": [0.19444, 0.69444, 0.06616, 0, 0.81777],
    "37": [0.05556, 0.75, 0.13639, 0, 0.81777],
    "38": [0, 0.69444, 0.09694, 0, 0.76666],
    "39": [0, 0.69444, 0.12417, 0, 0.30667],
    "40": [0.25, 0.75, 0.16194, 0, 0.40889],
    "41": [0.25, 0.75, 0.03694, 0, 0.40889],
    "42": [0, 0.75, 0.14917, 0, 0.51111],
    "43": [0.05667, 0.56167, 0.03694, 0, 0.76666],
    "44": [0.19444, 0.10556, 0, 0, 0.30667],
    "45": [0, 0.43056, 0.02826, 0, 0.35778],
    "46": [0, 0.10556, 0, 0, 0.30667],
    "47": [0.25, 0.75, 0.16194, 0, 0.51111],
    "48": [0, 0.64444, 0.13556, 0, 0.51111],
    "49": [0, 0.64444, 0.13556, 0, 0.51111],
    "50": [0, 0.64444, 0.13556, 0, 0.51111],
    "51": [0, 0.64444, 0.13556, 0, 0.51111],
    "52": [0.19444, 0.64444, 0.13556, 0, 0.51111],
    "53": [0, 0.64444, 0.13556, 0, 0.51111],
    "54": [0, 0.64444, 0.13556, 0, 0.51111],
    "55": [0.19444, 0.64444, 0.13556, 0, 0.51111],
    "56": [0, 0.64444, 0.13556, 0, 0.51111],
    "57": [0, 0.64444, 0.13556, 0, 0.51111],
    "58": [0, 0.43056, 0.0582, 0, 0.30667],
    "59": [0.19444, 0.43056, 0.0582, 0, 0.30667],
    "61": [-0.13313, 0.36687, 0.06616, 0, 0.76666],
    "63": [0, 0.69444, 0.1225, 0, 0.51111],
    "64": [0, 0.69444, 0.09597, 0, 0.76666],
    "65": [0, 0.68333, 0, 0, 0.74333],
    "66": [0, 0.68333, 0.10257, 0, 0.70389],
    "67": [0, 0.68333, 0.14528, 0, 0.71555],
    "68": [0, 0.68333, 0.09403, 0, 0.755],
    "69": [0, 0.68333, 0.12028, 0, 0.67833],
    "70": [0, 0.68333, 0.13305, 0, 0.65277],
    "71": [0, 0.68333, 0.08722, 0, 0.77361],
    "72": [0, 0.68333, 0.16389, 0, 0.74333],
    "73": [0, 0.68333, 0.15806, 0, 0.38555],
    "74": [0, 0.68333, 0.14028, 0, 0.525],
    "75": [0, 0.68333, 0.14528, 0, 0.76888],
    "76": [0, 0.68333, 0, 0, 0.62722],
    "77": [0, 0.68333, 0.16389, 0, 0.89666],
    "78": [0, 0.68333, 0.16389, 0, 0.74333],
    "79": [0, 0.68333, 0.09403, 0, 0.76666],
    "80": [0, 0.68333, 0.10257, 0, 0.67833],
    "81": [0.19444, 0.68333, 0.09403, 0, 0.76666],
    "82": [0, 0.68333, 0.03868, 0, 0.72944],
    "83": [0, 0.68333, 0.11972, 0, 0.56222],
    "84": [0, 0.68333, 0.13305, 0, 0.71555],
    "85": [0, 0.68333, 0.16389, 0, 0.74333],
    "86": [0, 0.68333, 0.18361, 0, 0.74333],
    "87": [0, 0.68333, 0.18361, 0, 0.99888],
    "88": [0, 0.68333, 0.15806, 0, 0.74333],
    "89": [0, 0.68333, 0.19383, 0, 0.74333],
    "90": [0, 0.68333, 0.14528, 0, 0.61333],
    "91": [0.25, 0.75, 0.1875, 0, 0.30667],
    "93": [0.25, 0.75, 0.10528, 0, 0.30667],
    "94": [0, 0.69444, 0.06646, 0, 0.51111],
    "95": [0.31, 0.12056, 0.09208, 0, 0.51111],
    "97": [0, 0.43056, 0.07671, 0, 0.51111],
    "98": [0, 0.69444, 0.06312, 0, 0.46],
    "99": [0, 0.43056, 0.05653, 0, 0.46],
    "100": [0, 0.69444, 0.10333, 0, 0.51111],
    "101": [0, 0.43056, 0.07514, 0, 0.46],
    "102": [0.19444, 0.69444, 0.21194, 0, 0.30667],
    "103": [0.19444, 0.43056, 0.08847, 0, 0.46],
    "104": [0, 0.69444, 0.07671, 0, 0.51111],
    "105": [0, 0.65536, 0.1019, 0, 0.30667],
    "106": [0.19444, 0.65536, 0.14467, 0, 0.30667],
    "107": [0, 0.69444, 0.10764, 0, 0.46],
    "108": [0, 0.69444, 0.10333, 0, 0.25555],
    "109": [0, 0.43056, 0.07671, 0, 0.81777],
    "110": [0, 0.43056, 0.07671, 0, 0.56222],
    "111": [0, 0.43056, 0.06312, 0, 0.51111],
    "112": [0.19444, 0.43056, 0.06312, 0, 0.51111],
    "113": [0.19444, 0.43056, 0.08847, 0, 0.46],
    "114": [0, 0.43056, 0.10764, 0, 0.42166],
    "115": [0, 0.43056, 0.08208, 0, 0.40889],
    "116": [0, 0.61508, 0.09486, 0, 0.33222],
    "117": [0, 0.43056, 0.07671, 0, 0.53666],
    "118": [0, 0.43056, 0.10764, 0, 0.46],
    "119": [0, 0.43056, 0.10764, 0, 0.66444],
    "120": [0, 0.43056, 0.12042, 0, 0.46389],
    "121": [0.19444, 0.43056, 0.08847, 0, 0.48555],
    "122": [0, 0.43056, 0.12292, 0, 0.40889],
    "126": [0.35, 0.31786, 0.11585, 0, 0.51111],
    "160": [0, 0, 0, 0, 0.25],
    "168": [0, 0.66786, 0.10474, 0, 0.51111],
    "176": [0, 0.69444, 0, 0, 0.83129],
    "184": [0.17014, 0, 0, 0, 0.46],
    "198": [0, 0.68333, 0.12028, 0, 0.88277],
    "216": [0.04861, 0.73194, 0.09403, 0, 0.76666],
    "223": [0.19444, 0.69444, 0.10514, 0, 0.53666],
    "230": [0, 0.43056, 0.07514, 0, 0.71555],
    "248": [0.09722, 0.52778, 0.09194, 0, 0.51111],
    "338": [0, 0.68333, 0.12028, 0, 0.98499],
    "339": [0, 0.43056, 0.07514, 0, 0.71555],
    "710": [0, 0.69444, 0.06646, 0, 0.51111],
    "711": [0, 0.62847, 0.08295, 0, 0.51111],
    "713": [0, 0.56167, 0.10333, 0, 0.51111],
    "714": [0, 0.69444, 0.09694, 0, 0.51111],
    "715": [0, 0.69444, 0, 0, 0.51111],
    "728": [0, 0.69444, 0.10806, 0, 0.51111],
    "729": [0, 0.66786, 0.11752, 0, 0.30667],
    "730": [0, 0.69444, 0, 0, 0.83129],
    "732": [0, 0.66786, 0.11585, 0, 0.51111],
    "733": [0, 0.69444, 0.1225, 0, 0.51111],
    "915": [0, 0.68333, 0.13305, 0, 0.62722],
    "916": [0, 0.68333, 0, 0, 0.81777],
    "920": [0, 0.68333, 0.09403, 0, 0.76666],
    "923": [0, 0.68333, 0, 0, 0.69222],
    "926": [0, 0.68333, 0.15294, 0, 0.66444],
    "928": [0, 0.68333, 0.16389, 0, 0.74333],
    "931": [0, 0.68333, 0.12028, 0, 0.71555],
    "933": [0, 0.68333, 0.11111, 0, 0.76666],
    "934": [0, 0.68333, 0.05986, 0, 0.71555],
    "936": [0, 0.68333, 0.11111, 0, 0.76666],
    "937": [0, 0.68333, 0.10257, 0, 0.71555],
    "8211": [0, 0.43056, 0.09208, 0, 0.51111],
    "8212": [0, 0.43056, 0.09208, 0, 1.02222],
    "8216": [0, 0.69444, 0.12417, 0, 0.30667],
    "8217": [0, 0.69444, 0.12417, 0, 0.30667],
    "8220": [0, 0.69444, 0.1685, 0, 0.51444],
    "8221": [0, 0.69444, 0.06961, 0, 0.51444],
    "8463": [0, 0.68889, 0, 0, 0.54028]
  },
  "Main-Regular": {
    "32": [0, 0, 0, 0, 0.25],
    "33": [0, 0.69444, 0, 0, 0.27778],
    "34": [0, 0.69444, 0, 0, 0.5],
    "35": [0.19444, 0.69444, 0, 0, 0.83334],
    "36": [0.05556, 0.75, 0, 0, 0.5],
    "37": [0.05556, 0.75, 0, 0, 0.83334],
    "38": [0, 0.69444, 0, 0, 0.77778],
    "39": [0, 0.69444, 0, 0, 0.27778],
    "40": [0.25, 0.75, 0, 0, 0.38889],
    "41": [0.25, 0.75, 0, 0, 0.38889],
    "42": [0, 0.75, 0, 0, 0.5],
    "43": [0.08333, 0.58333, 0, 0, 0.77778],
    "44": [0.19444, 0.10556, 0, 0, 0.27778],
    "45": [0, 0.43056, 0, 0, 0.33333],
    "46": [0, 0.10556, 0, 0, 0.27778],
    "47": [0.25, 0.75, 0, 0, 0.5],
    "48": [0, 0.64444, 0, 0, 0.5],
    "49": [0, 0.64444, 0, 0, 0.5],
    "50": [0, 0.64444, 0, 0, 0.5],
    "51": [0, 0.64444, 0, 0, 0.5],
    "52": [0, 0.64444, 0, 0, 0.5],
    "53": [0, 0.64444, 0, 0, 0.5],
    "54": [0, 0.64444, 0, 0, 0.5],
    "55": [0, 0.64444, 0, 0, 0.5],
    "56": [0, 0.64444, 0, 0, 0.5],
    "57": [0, 0.64444, 0, 0, 0.5],
    "58": [0, 0.43056, 0, 0, 0.27778],
    "59": [0.19444, 0.43056, 0, 0, 0.27778],
    "60": [0.0391, 0.5391, 0, 0, 0.77778],
    "61": [-0.13313, 0.36687, 0, 0, 0.77778],
    "62": [0.0391, 0.5391, 0, 0, 0.77778],
    "63": [0, 0.69444, 0, 0, 0.47222],
    "64": [0, 0.69444, 0, 0, 0.77778],
    "65": [0, 0.68333, 0, 0, 0.75],
    "66": [0, 0.68333, 0, 0, 0.70834],
    "67": [0, 0.68333, 0, 0, 0.72222],
    "68": [0, 0.68333, 0, 0, 0.76389],
    "69": [0, 0.68333, 0, 0, 0.68056],
    "70": [0, 0.68333, 0, 0, 0.65278],
    "71": [0, 0.68333, 0, 0, 0.78472],
    "72": [0, 0.68333, 0, 0, 0.75],
    "73": [0, 0.68333, 0, 0, 0.36111],
    "74": [0, 0.68333, 0, 0, 0.51389],
    "75": [0, 0.68333, 0, 0, 0.77778],
    "76": [0, 0.68333, 0, 0, 0.625],
    "77": [0, 0.68333, 0, 0, 0.91667],
    "78": [0, 0.68333, 0, 0, 0.75],
    "79": [0, 0.68333, 0, 0, 0.77778],
    "80": [0, 0.68333, 0, 0, 0.68056],
    "81": [0.19444, 0.68333, 0, 0, 0.77778],
    "82": [0, 0.68333, 0, 0, 0.73611],
    "83": [0, 0.68333, 0, 0, 0.55556],
    "84": [0, 0.68333, 0, 0, 0.72222],
    "85": [0, 0.68333, 0, 0, 0.75],
    "86": [0, 0.68333, 0.01389, 0, 0.75],
    "87": [0, 0.68333, 0.01389, 0, 1.02778],
    "88": [0, 0.68333, 0, 0, 0.75],
    "89": [0, 0.68333, 0.025, 0, 0.75],
    "90": [0, 0.68333, 0, 0, 0.61111],
    "91": [0.25, 0.75, 0, 0, 0.27778],
    "92": [0.25, 0.75, 0, 0, 0.5],
    "93": [0.25, 0.75, 0, 0, 0.27778],
    "94": [0, 0.69444, 0, 0, 0.5],
    "95": [0.31, 0.12056, 0.02778, 0, 0.5],
    "97": [0, 0.43056, 0, 0, 0.5],
    "98": [0, 0.69444, 0, 0, 0.55556],
    "99": [0, 0.43056, 0, 0, 0.44445],
    "100": [0, 0.69444, 0, 0, 0.55556],
    "101": [0, 0.43056, 0, 0, 0.44445],
    "102": [0, 0.69444, 0.07778, 0, 0.30556],
    "103": [0.19444, 0.43056, 0.01389, 0, 0.5],
    "104": [0, 0.69444, 0, 0, 0.55556],
    "105": [0, 0.66786, 0, 0, 0.27778],
    "106": [0.19444, 0.66786, 0, 0, 0.30556],
    "107": [0, 0.69444, 0, 0, 0.52778],
    "108": [0, 0.69444, 0, 0, 0.27778],
    "109": [0, 0.43056, 0, 0, 0.83334],
    "110": [0, 0.43056, 0, 0, 0.55556],
    "111": [0, 0.43056, 0, 0, 0.5],
    "112": [0.19444, 0.43056, 0, 0, 0.55556],
    "113": [0.19444, 0.43056, 0, 0, 0.52778],
    "114": [0, 0.43056, 0, 0, 0.39167],
    "115": [0, 0.43056, 0, 0, 0.39445],
    "116": [0, 0.61508, 0, 0, 0.38889],
    "117": [0, 0.43056, 0, 0, 0.55556],
    "118": [0, 0.43056, 0.01389, 0, 0.52778],
    "119": [0, 0.43056, 0.01389, 0, 0.72222],
    "120": [0, 0.43056, 0, 0, 0.52778],
    "121": [0.19444, 0.43056, 0.01389, 0, 0.52778],
    "122": [0, 0.43056, 0, 0, 0.44445],
    "123": [0.25, 0.75, 0, 0, 0.5],
    "124": [0.25, 0.75, 0, 0, 0.27778],
    "125": [0.25, 0.75, 0, 0, 0.5],
    "126": [0.35, 0.31786, 0, 0, 0.5],
    "160": [0, 0, 0, 0, 0.25],
    "163": [0, 0.69444, 0, 0, 0.76909],
    "167": [0.19444, 0.69444, 0, 0, 0.44445],
    "168": [0, 0.66786, 0, 0, 0.5],
    "172": [0, 0.43056, 0, 0, 0.66667],
    "176": [0, 0.69444, 0, 0, 0.75],
    "177": [0.08333, 0.58333, 0, 0, 0.77778],
    "182": [0.19444, 0.69444, 0, 0, 0.61111],
    "184": [0.17014, 0, 0, 0, 0.44445],
    "198": [0, 0.68333, 0, 0, 0.90278],
    "215": [0.08333, 0.58333, 0, 0, 0.77778],
    "216": [0.04861, 0.73194, 0, 0, 0.77778],
    "223": [0, 0.69444, 0, 0, 0.5],
    "230": [0, 0.43056, 0, 0, 0.72222],
    "247": [0.08333, 0.58333, 0, 0, 0.77778],
    "248": [0.09722, 0.52778, 0, 0, 0.5],
    "305": [0, 0.43056, 0, 0, 0.27778],
    "338": [0, 0.68333, 0, 0, 1.01389],
    "339": [0, 0.43056, 0, 0, 0.77778],
    "567": [0.19444, 0.43056, 0, 0, 0.30556],
    "710": [0, 0.69444, 0, 0, 0.5],
    "711": [0, 0.62847, 0, 0, 0.5],
    "713": [0, 0.56778, 0, 0, 0.5],
    "714": [0, 0.69444, 0, 0, 0.5],
    "715": [0, 0.69444, 0, 0, 0.5],
    "728": [0, 0.69444, 0, 0, 0.5],
    "729": [0, 0.66786, 0, 0, 0.27778],
    "730": [0, 0.69444, 0, 0, 0.75],
    "732": [0, 0.66786, 0, 0, 0.5],
    "733": [0, 0.69444, 0, 0, 0.5],
    "915": [0, 0.68333, 0, 0, 0.625],
    "916": [0, 0.68333, 0, 0, 0.83334],
    "920": [0, 0.68333, 0, 0, 0.77778],
    "923": [0, 0.68333, 0, 0, 0.69445],
    "926": [0, 0.68333, 0, 0, 0.66667],
    "928": [0, 0.68333, 0, 0, 0.75],
    "931": [0, 0.68333, 0, 0, 0.72222],
    "933": [0, 0.68333, 0, 0, 0.77778],
    "934": [0, 0.68333, 0, 0, 0.72222],
    "936": [0, 0.68333, 0, 0, 0.77778],
    "937": [0, 0.68333, 0, 0, 0.72222],
    "8211": [0, 0.43056, 0.02778, 0, 0.5],
    "8212": [0, 0.43056, 0.02778, 0, 1],
    "8216": [0, 0.69444, 0, 0, 0.27778],
    "8217": [0, 0.69444, 0, 0, 0.27778],
    "8220": [0, 0.69444, 0, 0, 0.5],
    "8221": [0, 0.69444, 0, 0, 0.5],
    "8224": [0.19444, 0.69444, 0, 0, 0.44445],
    "8225": [0.19444, 0.69444, 0, 0, 0.44445],
    "8230": [0, 0.123, 0, 0, 1.172],
    "8242": [0, 0.55556, 0, 0, 0.275],
    "8407": [0, 0.71444, 0.15382, 0, 0.5],
    "8463": [0, 0.68889, 0, 0, 0.54028],
    "8465": [0, 0.69444, 0, 0, 0.72222],
    "8467": [0, 0.69444, 0, 0.11111, 0.41667],
    "8472": [0.19444, 0.43056, 0, 0.11111, 0.63646],
    "8476": [0, 0.69444, 0, 0, 0.72222],
    "8501": [0, 0.69444, 0, 0, 0.61111],
    "8592": [-0.13313, 0.36687, 0, 0, 1],
    "8593": [0.19444, 0.69444, 0, 0, 0.5],
    "8594": [-0.13313, 0.36687, 0, 0, 1],
    "8595": [0.19444, 0.69444, 0, 0, 0.5],
    "8596": [-0.13313, 0.36687, 0, 0, 1],
    "8597": [0.25, 0.75, 0, 0, 0.5],
    "8598": [0.19444, 0.69444, 0, 0, 1],
    "8599": [0.19444, 0.69444, 0, 0, 1],
    "8600": [0.19444, 0.69444, 0, 0, 1],
    "8601": [0.19444, 0.69444, 0, 0, 1],
    "8614": [0.011, 0.511, 0, 0, 1],
    "8617": [0.011, 0.511, 0, 0, 1.126],
    "8618": [0.011, 0.511, 0, 0, 1.126],
    "8636": [-0.13313, 0.36687, 0, 0, 1],
    "8637": [-0.13313, 0.36687, 0, 0, 1],
    "8640": [-0.13313, 0.36687, 0, 0, 1],
    "8641": [-0.13313, 0.36687, 0, 0, 1],
    "8652": [0.011, 0.671, 0, 0, 1],
    "8656": [-0.13313, 0.36687, 0, 0, 1],
    "8657": [0.19444, 0.69444, 0, 0, 0.61111],
    "8658": [-0.13313, 0.36687, 0, 0, 1],
    "8659": [0.19444, 0.69444, 0, 0, 0.61111],
    "8660": [-0.13313, 0.36687, 0, 0, 1],
    "8661": [0.25, 0.75, 0, 0, 0.61111],
    "8704": [0, 0.69444, 0, 0, 0.55556],
    "8706": [0, 0.69444, 0.05556, 0.08334, 0.5309],
    "8707": [0, 0.69444, 0, 0, 0.55556],
    "8709": [0.05556, 0.75, 0, 0, 0.5],
    "8711": [0, 0.68333, 0, 0, 0.83334],
    "8712": [0.0391, 0.5391, 0, 0, 0.66667],
    "8715": [0.0391, 0.5391, 0, 0, 0.66667],
    "8722": [0.08333, 0.58333, 0, 0, 0.77778],
    "8723": [0.08333, 0.58333, 0, 0, 0.77778],
    "8725": [0.25, 0.75, 0, 0, 0.5],
    "8726": [0.25, 0.75, 0, 0, 0.5],
    "8727": [-0.03472, 0.46528, 0, 0, 0.5],
    "8728": [-0.05555, 0.44445, 0, 0, 0.5],
    "8729": [-0.05555, 0.44445, 0, 0, 0.5],
    "8730": [0.2, 0.8, 0, 0, 0.83334],
    "8733": [0, 0.43056, 0, 0, 0.77778],
    "8734": [0, 0.43056, 0, 0, 1],
    "8736": [0, 0.69224, 0, 0, 0.72222],
    "8739": [0.25, 0.75, 0, 0, 0.27778],
    "8741": [0.25, 0.75, 0, 0, 0.5],
    "8743": [0, 0.55556, 0, 0, 0.66667],
    "8744": [0, 0.55556, 0, 0, 0.66667],
    "8745": [0, 0.55556, 0, 0, 0.66667],
    "8746": [0, 0.55556, 0, 0, 0.66667],
    "8747": [0.19444, 0.69444, 0.11111, 0, 0.41667],
    "8764": [-0.13313, 0.36687, 0, 0, 0.77778],
    "8768": [0.19444, 0.69444, 0, 0, 0.27778],
    "8771": [-0.03625, 0.46375, 0, 0, 0.77778],
    "8773": [-0.022, 0.589, 0, 0, 0.778],
    "8776": [-0.01688, 0.48312, 0, 0, 0.77778],
    "8781": [-0.03625, 0.46375, 0, 0, 0.77778],
    "8784": [-0.133, 0.673, 0, 0, 0.778],
    "8801": [-0.03625, 0.46375, 0, 0, 0.77778],
    "8804": [0.13597, 0.63597, 0, 0, 0.77778],
    "8805": [0.13597, 0.63597, 0, 0, 0.77778],
    "8810": [0.0391, 0.5391, 0, 0, 1],
    "8811": [0.0391, 0.5391, 0, 0, 1],
    "8826": [0.0391, 0.5391, 0, 0, 0.77778],
    "8827": [0.0391, 0.5391, 0, 0, 0.77778],
    "8834": [0.0391, 0.5391, 0, 0, 0.77778],
    "8835": [0.0391, 0.5391, 0, 0, 0.77778],
    "8838": [0.13597, 0.63597, 0, 0, 0.77778],
    "8839": [0.13597, 0.63597, 0, 0, 0.77778],
    "8846": [0, 0.55556, 0, 0, 0.66667],
    "8849": [0.13597, 0.63597, 0, 0, 0.77778],
    "8850": [0.13597, 0.63597, 0, 0, 0.77778],
    "8851": [0, 0.55556, 0, 0, 0.66667],
    "8852": [0, 0.55556, 0, 0, 0.66667],
    "8853": [0.08333, 0.58333, 0, 0, 0.77778],
    "8854": [0.08333, 0.58333, 0, 0, 0.77778],
    "8855": [0.08333, 0.58333, 0, 0, 0.77778],
    "8856": [0.08333, 0.58333, 0, 0, 0.77778],
    "8857": [0.08333, 0.58333, 0, 0, 0.77778],
    "8866": [0, 0.69444, 0, 0, 0.61111],
    "8867": [0, 0.69444, 0, 0, 0.61111],
    "8868": [0, 0.69444, 0, 0, 0.77778],
    "8869": [0, 0.69444, 0, 0, 0.77778],
    "8872": [0.249, 0.75, 0, 0, 0.867],
    "8900": [-0.05555, 0.44445, 0, 0, 0.5],
    "8901": [-0.05555, 0.44445, 0, 0, 0.27778],
    "8902": [-0.03472, 0.46528, 0, 0, 0.5],
    "8904": [5e-3, 0.505, 0, 0, 0.9],
    "8942": [0.03, 0.903, 0, 0, 0.278],
    "8943": [-0.19, 0.313, 0, 0, 1.172],
    "8945": [-0.1, 0.823, 0, 0, 1.282],
    "8968": [0.25, 0.75, 0, 0, 0.44445],
    "8969": [0.25, 0.75, 0, 0, 0.44445],
    "8970": [0.25, 0.75, 0, 0, 0.44445],
    "8971": [0.25, 0.75, 0, 0, 0.44445],
    "8994": [-0.14236, 0.35764, 0, 0, 1],
    "8995": [-0.14236, 0.35764, 0, 0, 1],
    "9136": [0.244, 0.744, 0, 0, 0.412],
    "9137": [0.244, 0.745, 0, 0, 0.412],
    "9651": [0.19444, 0.69444, 0, 0, 0.88889],
    "9657": [-0.03472, 0.46528, 0, 0, 0.5],
    "9661": [0.19444, 0.69444, 0, 0, 0.88889],
    "9667": [-0.03472, 0.46528, 0, 0, 0.5],
    "9711": [0.19444, 0.69444, 0, 0, 1],
    "9824": [0.12963, 0.69444, 0, 0, 0.77778],
    "9825": [0.12963, 0.69444, 0, 0, 0.77778],
    "9826": [0.12963, 0.69444, 0, 0, 0.77778],
    "9827": [0.12963, 0.69444, 0, 0, 0.77778],
    "9837": [0, 0.75, 0, 0, 0.38889],
    "9838": [0.19444, 0.69444, 0, 0, 0.38889],
    "9839": [0.19444, 0.69444, 0, 0, 0.38889],
    "10216": [0.25, 0.75, 0, 0, 0.38889],
    "10217": [0.25, 0.75, 0, 0, 0.38889],
    "10222": [0.244, 0.744, 0, 0, 0.412],
    "10223": [0.244, 0.745, 0, 0, 0.412],
    "10229": [0.011, 0.511, 0, 0, 1.609],
    "10230": [0.011, 0.511, 0, 0, 1.638],
    "10231": [0.011, 0.511, 0, 0, 1.859],
    "10232": [0.024, 0.525, 0, 0, 1.609],
    "10233": [0.024, 0.525, 0, 0, 1.638],
    "10234": [0.024, 0.525, 0, 0, 1.858],
    "10236": [0.011, 0.511, 0, 0, 1.638],
    "10815": [0, 0.68333, 0, 0, 0.75],
    "10927": [0.13597, 0.63597, 0, 0, 0.77778],
    "10928": [0.13597, 0.63597, 0, 0, 0.77778],
    "57376": [0.19444, 0.69444, 0, 0, 0]
  },
  "Math-BoldItalic": {
    "32": [0, 0, 0, 0, 0.25],
    "48": [0, 0.44444, 0, 0, 0.575],
    "49": [0, 0.44444, 0, 0, 0.575],
    "50": [0, 0.44444, 0, 0, 0.575],
    "51": [0.19444, 0.44444, 0, 0, 0.575],
    "52": [0.19444, 0.44444, 0, 0, 0.575],
    "53": [0.19444, 0.44444, 0, 0, 0.575],
    "54": [0, 0.64444, 0, 0, 0.575],
    "55": [0.19444, 0.44444, 0, 0, 0.575],
    "56": [0, 0.64444, 0, 0, 0.575],
    "57": [0.19444, 0.44444, 0, 0, 0.575],
    "65": [0, 0.68611, 0, 0, 0.86944],
    "66": [0, 0.68611, 0.04835, 0, 0.8664],
    "67": [0, 0.68611, 0.06979, 0, 0.81694],
    "68": [0, 0.68611, 0.03194, 0, 0.93812],
    "69": [0, 0.68611, 0.05451, 0, 0.81007],
    "70": [0, 0.68611, 0.15972, 0, 0.68889],
    "71": [0, 0.68611, 0, 0, 0.88673],
    "72": [0, 0.68611, 0.08229, 0, 0.98229],
    "73": [0, 0.68611, 0.07778, 0, 0.51111],
    "74": [0, 0.68611, 0.10069, 0, 0.63125],
    "75": [0, 0.68611, 0.06979, 0, 0.97118],
    "76": [0, 0.68611, 0, 0, 0.75555],
    "77": [0, 0.68611, 0.11424, 0, 1.14201],
    "78": [0, 0.68611, 0.11424, 0, 0.95034],
    "79": [0, 0.68611, 0.03194, 0, 0.83666],
    "80": [0, 0.68611, 0.15972, 0, 0.72309],
    "81": [0.19444, 0.68611, 0, 0, 0.86861],
    "82": [0, 0.68611, 421e-5, 0, 0.87235],
    "83": [0, 0.68611, 0.05382, 0, 0.69271],
    "84": [0, 0.68611, 0.15972, 0, 0.63663],
    "85": [0, 0.68611, 0.11424, 0, 0.80027],
    "86": [0, 0.68611, 0.25555, 0, 0.67778],
    "87": [0, 0.68611, 0.15972, 0, 1.09305],
    "88": [0, 0.68611, 0.07778, 0, 0.94722],
    "89": [0, 0.68611, 0.25555, 0, 0.67458],
    "90": [0, 0.68611, 0.06979, 0, 0.77257],
    "97": [0, 0.44444, 0, 0, 0.63287],
    "98": [0, 0.69444, 0, 0, 0.52083],
    "99": [0, 0.44444, 0, 0, 0.51342],
    "100": [0, 0.69444, 0, 0, 0.60972],
    "101": [0, 0.44444, 0, 0, 0.55361],
    "102": [0.19444, 0.69444, 0.11042, 0, 0.56806],
    "103": [0.19444, 0.44444, 0.03704, 0, 0.5449],
    "104": [0, 0.69444, 0, 0, 0.66759],
    "105": [0, 0.69326, 0, 0, 0.4048],
    "106": [0.19444, 0.69326, 0.0622, 0, 0.47083],
    "107": [0, 0.69444, 0.01852, 0, 0.6037],
    "108": [0, 0.69444, 88e-4, 0, 0.34815],
    "109": [0, 0.44444, 0, 0, 1.0324],
    "110": [0, 0.44444, 0, 0, 0.71296],
    "111": [0, 0.44444, 0, 0, 0.58472],
    "112": [0.19444, 0.44444, 0, 0, 0.60092],
    "113": [0.19444, 0.44444, 0.03704, 0, 0.54213],
    "114": [0, 0.44444, 0.03194, 0, 0.5287],
    "115": [0, 0.44444, 0, 0, 0.53125],
    "116": [0, 0.63492, 0, 0, 0.41528],
    "117": [0, 0.44444, 0, 0, 0.68102],
    "118": [0, 0.44444, 0.03704, 0, 0.56666],
    "119": [0, 0.44444, 0.02778, 0, 0.83148],
    "120": [0, 0.44444, 0, 0, 0.65903],
    "121": [0.19444, 0.44444, 0.03704, 0, 0.59028],
    "122": [0, 0.44444, 0.04213, 0, 0.55509],
    "160": [0, 0, 0, 0, 0.25],
    "915": [0, 0.68611, 0.15972, 0, 0.65694],
    "916": [0, 0.68611, 0, 0, 0.95833],
    "920": [0, 0.68611, 0.03194, 0, 0.86722],
    "923": [0, 0.68611, 0, 0, 0.80555],
    "926": [0, 0.68611, 0.07458, 0, 0.84125],
    "928": [0, 0.68611, 0.08229, 0, 0.98229],
    "931": [0, 0.68611, 0.05451, 0, 0.88507],
    "933": [0, 0.68611, 0.15972, 0, 0.67083],
    "934": [0, 0.68611, 0, 0, 0.76666],
    "936": [0, 0.68611, 0.11653, 0, 0.71402],
    "937": [0, 0.68611, 0.04835, 0, 0.8789],
    "945": [0, 0.44444, 0, 0, 0.76064],
    "946": [0.19444, 0.69444, 0.03403, 0, 0.65972],
    "947": [0.19444, 0.44444, 0.06389, 0, 0.59003],
    "948": [0, 0.69444, 0.03819, 0, 0.52222],
    "949": [0, 0.44444, 0, 0, 0.52882],
    "950": [0.19444, 0.69444, 0.06215, 0, 0.50833],
    "951": [0.19444, 0.44444, 0.03704, 0, 0.6],
    "952": [0, 0.69444, 0.03194, 0, 0.5618],
    "953": [0, 0.44444, 0, 0, 0.41204],
    "954": [0, 0.44444, 0, 0, 0.66759],
    "955": [0, 0.69444, 0, 0, 0.67083],
    "956": [0.19444, 0.44444, 0, 0, 0.70787],
    "957": [0, 0.44444, 0.06898, 0, 0.57685],
    "958": [0.19444, 0.69444, 0.03021, 0, 0.50833],
    "959": [0, 0.44444, 0, 0, 0.58472],
    "960": [0, 0.44444, 0.03704, 0, 0.68241],
    "961": [0.19444, 0.44444, 0, 0, 0.6118],
    "962": [0.09722, 0.44444, 0.07917, 0, 0.42361],
    "963": [0, 0.44444, 0.03704, 0, 0.68588],
    "964": [0, 0.44444, 0.13472, 0, 0.52083],
    "965": [0, 0.44444, 0.03704, 0, 0.63055],
    "966": [0.19444, 0.44444, 0, 0, 0.74722],
    "967": [0.19444, 0.44444, 0, 0, 0.71805],
    "968": [0.19444, 0.69444, 0.03704, 0, 0.75833],
    "969": [0, 0.44444, 0.03704, 0, 0.71782],
    "977": [0, 0.69444, 0, 0, 0.69155],
    "981": [0.19444, 0.69444, 0, 0, 0.7125],
    "982": [0, 0.44444, 0.03194, 0, 0.975],
    "1009": [0.19444, 0.44444, 0, 0, 0.6118],
    "1013": [0, 0.44444, 0, 0, 0.48333],
    "57649": [0, 0.44444, 0, 0, 0.39352],
    "57911": [0.19444, 0.44444, 0, 0, 0.43889]
  },
  "Math-Italic": {
    "32": [0, 0, 0, 0, 0.25],
    "48": [0, 0.43056, 0, 0, 0.5],
    "49": [0, 0.43056, 0, 0, 0.5],
    "50": [0, 0.43056, 0, 0, 0.5],
    "51": [0.19444, 0.43056, 0, 0, 0.5],
    "52": [0.19444, 0.43056, 0, 0, 0.5],
    "53": [0.19444, 0.43056, 0, 0, 0.5],
    "54": [0, 0.64444, 0, 0, 0.5],
    "55": [0.19444, 0.43056, 0, 0, 0.5],
    "56": [0, 0.64444, 0, 0, 0.5],
    "57": [0.19444, 0.43056, 0, 0, 0.5],
    "65": [0, 0.68333, 0, 0.13889, 0.75],
    "66": [0, 0.68333, 0.05017, 0.08334, 0.75851],
    "67": [0, 0.68333, 0.07153, 0.08334, 0.71472],
    "68": [0, 0.68333, 0.02778, 0.05556, 0.82792],
    "69": [0, 0.68333, 0.05764, 0.08334, 0.7382],
    "70": [0, 0.68333, 0.13889, 0.08334, 0.64306],
    "71": [0, 0.68333, 0, 0.08334, 0.78625],
    "72": [0, 0.68333, 0.08125, 0.05556, 0.83125],
    "73": [0, 0.68333, 0.07847, 0.11111, 0.43958],
    "74": [0, 0.68333, 0.09618, 0.16667, 0.55451],
    "75": [0, 0.68333, 0.07153, 0.05556, 0.84931],
    "76": [0, 0.68333, 0, 0.02778, 0.68056],
    "77": [0, 0.68333, 0.10903, 0.08334, 0.97014],
    "78": [0, 0.68333, 0.10903, 0.08334, 0.80347],
    "79": [0, 0.68333, 0.02778, 0.08334, 0.76278],
    "80": [0, 0.68333, 0.13889, 0.08334, 0.64201],
    "81": [0.19444, 0.68333, 0, 0.08334, 0.79056],
    "82": [0, 0.68333, 773e-5, 0.08334, 0.75929],
    "83": [0, 0.68333, 0.05764, 0.08334, 0.6132],
    "84": [0, 0.68333, 0.13889, 0.08334, 0.58438],
    "85": [0, 0.68333, 0.10903, 0.02778, 0.68278],
    "86": [0, 0.68333, 0.22222, 0, 0.58333],
    "87": [0, 0.68333, 0.13889, 0, 0.94445],
    "88": [0, 0.68333, 0.07847, 0.08334, 0.82847],
    "89": [0, 0.68333, 0.22222, 0, 0.58056],
    "90": [0, 0.68333, 0.07153, 0.08334, 0.68264],
    "97": [0, 0.43056, 0, 0, 0.52859],
    "98": [0, 0.69444, 0, 0, 0.42917],
    "99": [0, 0.43056, 0, 0.05556, 0.43276],
    "100": [0, 0.69444, 0, 0.16667, 0.52049],
    "101": [0, 0.43056, 0, 0.05556, 0.46563],
    "102": [0.19444, 0.69444, 0.10764, 0.16667, 0.48959],
    "103": [0.19444, 0.43056, 0.03588, 0.02778, 0.47697],
    "104": [0, 0.69444, 0, 0, 0.57616],
    "105": [0, 0.65952, 0, 0, 0.34451],
    "106": [0.19444, 0.65952, 0.05724, 0, 0.41181],
    "107": [0, 0.69444, 0.03148, 0, 0.5206],
    "108": [0, 0.69444, 0.01968, 0.08334, 0.29838],
    "109": [0, 0.43056, 0, 0, 0.87801],
    "110": [0, 0.43056, 0, 0, 0.60023],
    "111": [0, 0.43056, 0, 0.05556, 0.48472],
    "112": [0.19444, 0.43056, 0, 0.08334, 0.50313],
    "113": [0.19444, 0.43056, 0.03588, 0.08334, 0.44641],
    "114": [0, 0.43056, 0.02778, 0.05556, 0.45116],
    "115": [0, 0.43056, 0, 0.05556, 0.46875],
    "116": [0, 0.61508, 0, 0.08334, 0.36111],
    "117": [0, 0.43056, 0, 0.02778, 0.57246],
    "118": [0, 0.43056, 0.03588, 0.02778, 0.48472],
    "119": [0, 0.43056, 0.02691, 0.08334, 0.71592],
    "120": [0, 0.43056, 0, 0.02778, 0.57153],
    "121": [0.19444, 0.43056, 0.03588, 0.05556, 0.49028],
    "122": [0, 0.43056, 0.04398, 0.05556, 0.46505],
    "160": [0, 0, 0, 0, 0.25],
    "915": [0, 0.68333, 0.13889, 0.08334, 0.61528],
    "916": [0, 0.68333, 0, 0.16667, 0.83334],
    "920": [0, 0.68333, 0.02778, 0.08334, 0.76278],
    "923": [0, 0.68333, 0, 0.16667, 0.69445],
    "926": [0, 0.68333, 0.07569, 0.08334, 0.74236],
    "928": [0, 0.68333, 0.08125, 0.05556, 0.83125],
    "931": [0, 0.68333, 0.05764, 0.08334, 0.77986],
    "933": [0, 0.68333, 0.13889, 0.05556, 0.58333],
    "934": [0, 0.68333, 0, 0.08334, 0.66667],
    "936": [0, 0.68333, 0.11, 0.05556, 0.61222],
    "937": [0, 0.68333, 0.05017, 0.08334, 0.7724],
    "945": [0, 0.43056, 37e-4, 0.02778, 0.6397],
    "946": [0.19444, 0.69444, 0.05278, 0.08334, 0.56563],
    "947": [0.19444, 0.43056, 0.05556, 0, 0.51773],
    "948": [0, 0.69444, 0.03785, 0.05556, 0.44444],
    "949": [0, 0.43056, 0, 0.08334, 0.46632],
    "950": [0.19444, 0.69444, 0.07378, 0.08334, 0.4375],
    "951": [0.19444, 0.43056, 0.03588, 0.05556, 0.49653],
    "952": [0, 0.69444, 0.02778, 0.08334, 0.46944],
    "953": [0, 0.43056, 0, 0.05556, 0.35394],
    "954": [0, 0.43056, 0, 0, 0.57616],
    "955": [0, 0.69444, 0, 0, 0.58334],
    "956": [0.19444, 0.43056, 0, 0.02778, 0.60255],
    "957": [0, 0.43056, 0.06366, 0.02778, 0.49398],
    "958": [0.19444, 0.69444, 0.04601, 0.11111, 0.4375],
    "959": [0, 0.43056, 0, 0.05556, 0.48472],
    "960": [0, 0.43056, 0.03588, 0, 0.57003],
    "961": [0.19444, 0.43056, 0, 0.08334, 0.51702],
    "962": [0.09722, 0.43056, 0.07986, 0.08334, 0.36285],
    "963": [0, 0.43056, 0.03588, 0, 0.57141],
    "964": [0, 0.43056, 0.1132, 0.02778, 0.43715],
    "965": [0, 0.43056, 0.03588, 0.02778, 0.54028],
    "966": [0.19444, 0.43056, 0, 0.08334, 0.65417],
    "967": [0.19444, 0.43056, 0, 0.05556, 0.62569],
    "968": [0.19444, 0.69444, 0.03588, 0.11111, 0.65139],
    "969": [0, 0.43056, 0.03588, 0, 0.62245],
    "977": [0, 0.69444, 0, 0.08334, 0.59144],
    "981": [0.19444, 0.69444, 0, 0.08334, 0.59583],
    "982": [0, 0.43056, 0.02778, 0, 0.82813],
    "1009": [0.19444, 0.43056, 0, 0.08334, 0.51702],
    "1013": [0, 0.43056, 0, 0.05556, 0.4059],
    "57649": [0, 0.43056, 0, 0.02778, 0.32246],
    "57911": [0.19444, 0.43056, 0, 0.08334, 0.38403]
  },
  "SansSerif-Bold": {
    "32": [0, 0, 0, 0, 0.25],
    "33": [0, 0.69444, 0, 0, 0.36667],
    "34": [0, 0.69444, 0, 0, 0.55834],
    "35": [0.19444, 0.69444, 0, 0, 0.91667],
    "36": [0.05556, 0.75, 0, 0, 0.55],
    "37": [0.05556, 0.75, 0, 0, 1.02912],
    "38": [0, 0.69444, 0, 0, 0.83056],
    "39": [0, 0.69444, 0, 0, 0.30556],
    "40": [0.25, 0.75, 0, 0, 0.42778],
    "41": [0.25, 0.75, 0, 0, 0.42778],
    "42": [0, 0.75, 0, 0, 0.55],
    "43": [0.11667, 0.61667, 0, 0, 0.85556],
    "44": [0.10556, 0.13056, 0, 0, 0.30556],
    "45": [0, 0.45833, 0, 0, 0.36667],
    "46": [0, 0.13056, 0, 0, 0.30556],
    "47": [0.25, 0.75, 0, 0, 0.55],
    "48": [0, 0.69444, 0, 0, 0.55],
    "49": [0, 0.69444, 0, 0, 0.55],
    "50": [0, 0.69444, 0, 0, 0.55],
    "51": [0, 0.69444, 0, 0, 0.55],
    "52": [0, 0.69444, 0, 0, 0.55],
    "53": [0, 0.69444, 0, 0, 0.55],
    "54": [0, 0.69444, 0, 0, 0.55],
    "55": [0, 0.69444, 0, 0, 0.55],
    "56": [0, 0.69444, 0, 0, 0.55],
    "57": [0, 0.69444, 0, 0, 0.55],
    "58": [0, 0.45833, 0, 0, 0.30556],
    "59": [0.10556, 0.45833, 0, 0, 0.30556],
    "61": [-0.09375, 0.40625, 0, 0, 0.85556],
    "63": [0, 0.69444, 0, 0, 0.51945],
    "64": [0, 0.69444, 0, 0, 0.73334],
    "65": [0, 0.69444, 0, 0, 0.73334],
    "66": [0, 0.69444, 0, 0, 0.73334],
    "67": [0, 0.69444, 0, 0, 0.70278],
    "68": [0, 0.69444, 0, 0, 0.79445],
    "69": [0, 0.69444, 0, 0, 0.64167],
    "70": [0, 0.69444, 0, 0, 0.61111],
    "71": [0, 0.69444, 0, 0, 0.73334],
    "72": [0, 0.69444, 0, 0, 0.79445],
    "73": [0, 0.69444, 0, 0, 0.33056],
    "74": [0, 0.69444, 0, 0, 0.51945],
    "75": [0, 0.69444, 0, 0, 0.76389],
    "76": [0, 0.69444, 0, 0, 0.58056],
    "77": [0, 0.69444, 0, 0, 0.97778],
    "78": [0, 0.69444, 0, 0, 0.79445],
    "79": [0, 0.69444, 0, 0, 0.79445],
    "80": [0, 0.69444, 0, 0, 0.70278],
    "81": [0.10556, 0.69444, 0, 0, 0.79445],
    "82": [0, 0.69444, 0, 0, 0.70278],
    "83": [0, 0.69444, 0, 0, 0.61111],
    "84": [0, 0.69444, 0, 0, 0.73334],
    "85": [0, 0.69444, 0, 0, 0.76389],
    "86": [0, 0.69444, 0.01528, 0, 0.73334],
    "87": [0, 0.69444, 0.01528, 0, 1.03889],
    "88": [0, 0.69444, 0, 0, 0.73334],
    "89": [0, 0.69444, 0.0275, 0, 0.73334],
    "90": [0, 0.69444, 0, 0, 0.67223],
    "91": [0.25, 0.75, 0, 0, 0.34306],
    "93": [0.25, 0.75, 0, 0, 0.34306],
    "94": [0, 0.69444, 0, 0, 0.55],
    "95": [0.35, 0.10833, 0.03056, 0, 0.55],
    "97": [0, 0.45833, 0, 0, 0.525],
    "98": [0, 0.69444, 0, 0, 0.56111],
    "99": [0, 0.45833, 0, 0, 0.48889],
    "100": [0, 0.69444, 0, 0, 0.56111],
    "101": [0, 0.45833, 0, 0, 0.51111],
    "102": [0, 0.69444, 0.07639, 0, 0.33611],
    "103": [0.19444, 0.45833, 0.01528, 0, 0.55],
    "104": [0, 0.69444, 0, 0, 0.56111],
    "105": [0, 0.69444, 0, 0, 0.25556],
    "106": [0.19444, 0.69444, 0, 0, 0.28611],
    "107": [0, 0.69444, 0, 0, 0.53056],
    "108": [0, 0.69444, 0, 0, 0.25556],
    "109": [0, 0.45833, 0, 0, 0.86667],
    "110": [0, 0.45833, 0, 0, 0.56111],
    "111": [0, 0.45833, 0, 0, 0.55],
    "112": [0.19444, 0.45833, 0, 0, 0.56111],
    "113": [0.19444, 0.45833, 0, 0, 0.56111],
    "114": [0, 0.45833, 0.01528, 0, 0.37222],
    "115": [0, 0.45833, 0, 0, 0.42167],
    "116": [0, 0.58929, 0, 0, 0.40417],
    "117": [0, 0.45833, 0, 0, 0.56111],
    "118": [0, 0.45833, 0.01528, 0, 0.5],
    "119": [0, 0.45833, 0.01528, 0, 0.74445],
    "120": [0, 0.45833, 0, 0, 0.5],
    "121": [0.19444, 0.45833, 0.01528, 0, 0.5],
    "122": [0, 0.45833, 0, 0, 0.47639],
    "126": [0.35, 0.34444, 0, 0, 0.55],
    "160": [0, 0, 0, 0, 0.25],
    "168": [0, 0.69444, 0, 0, 0.55],
    "176": [0, 0.69444, 0, 0, 0.73334],
    "180": [0, 0.69444, 0, 0, 0.55],
    "184": [0.17014, 0, 0, 0, 0.48889],
    "305": [0, 0.45833, 0, 0, 0.25556],
    "567": [0.19444, 0.45833, 0, 0, 0.28611],
    "710": [0, 0.69444, 0, 0, 0.55],
    "711": [0, 0.63542, 0, 0, 0.55],
    "713": [0, 0.63778, 0, 0, 0.55],
    "728": [0, 0.69444, 0, 0, 0.55],
    "729": [0, 0.69444, 0, 0, 0.30556],
    "730": [0, 0.69444, 0, 0, 0.73334],
    "732": [0, 0.69444, 0, 0, 0.55],
    "733": [0, 0.69444, 0, 0, 0.55],
    "915": [0, 0.69444, 0, 0, 0.58056],
    "916": [0, 0.69444, 0, 0, 0.91667],
    "920": [0, 0.69444, 0, 0, 0.85556],
    "923": [0, 0.69444, 0, 0, 0.67223],
    "926": [0, 0.69444, 0, 0, 0.73334],
    "928": [0, 0.69444, 0, 0, 0.79445],
    "931": [0, 0.69444, 0, 0, 0.79445],
    "933": [0, 0.69444, 0, 0, 0.85556],
    "934": [0, 0.69444, 0, 0, 0.79445],
    "936": [0, 0.69444, 0, 0, 0.85556],
    "937": [0, 0.69444, 0, 0, 0.79445],
    "8211": [0, 0.45833, 0.03056, 0, 0.55],
    "8212": [0, 0.45833, 0.03056, 0, 1.10001],
    "8216": [0, 0.69444, 0, 0, 0.30556],
    "8217": [0, 0.69444, 0, 0, 0.30556],
    "8220": [0, 0.69444, 0, 0, 0.55834],
    "8221": [0, 0.69444, 0, 0, 0.55834]
  },
  "SansSerif-Italic": {
    "32": [0, 0, 0, 0, 0.25],
    "33": [0, 0.69444, 0.05733, 0, 0.31945],
    "34": [0, 0.69444, 316e-5, 0, 0.5],
    "35": [0.19444, 0.69444, 0.05087, 0, 0.83334],
    "36": [0.05556, 0.75, 0.11156, 0, 0.5],
    "37": [0.05556, 0.75, 0.03126, 0, 0.83334],
    "38": [0, 0.69444, 0.03058, 0, 0.75834],
    "39": [0, 0.69444, 0.07816, 0, 0.27778],
    "40": [0.25, 0.75, 0.13164, 0, 0.38889],
    "41": [0.25, 0.75, 0.02536, 0, 0.38889],
    "42": [0, 0.75, 0.11775, 0, 0.5],
    "43": [0.08333, 0.58333, 0.02536, 0, 0.77778],
    "44": [0.125, 0.08333, 0, 0, 0.27778],
    "45": [0, 0.44444, 0.01946, 0, 0.33333],
    "46": [0, 0.08333, 0, 0, 0.27778],
    "47": [0.25, 0.75, 0.13164, 0, 0.5],
    "48": [0, 0.65556, 0.11156, 0, 0.5],
    "49": [0, 0.65556, 0.11156, 0, 0.5],
    "50": [0, 0.65556, 0.11156, 0, 0.5],
    "51": [0, 0.65556, 0.11156, 0, 0.5],
    "52": [0, 0.65556, 0.11156, 0, 0.5],
    "53": [0, 0.65556, 0.11156, 0, 0.5],
    "54": [0, 0.65556, 0.11156, 0, 0.5],
    "55": [0, 0.65556, 0.11156, 0, 0.5],
    "56": [0, 0.65556, 0.11156, 0, 0.5],
    "57": [0, 0.65556, 0.11156, 0, 0.5],
    "58": [0, 0.44444, 0.02502, 0, 0.27778],
    "59": [0.125, 0.44444, 0.02502, 0, 0.27778],
    "61": [-0.13, 0.37, 0.05087, 0, 0.77778],
    "63": [0, 0.69444, 0.11809, 0, 0.47222],
    "64": [0, 0.69444, 0.07555, 0, 0.66667],
    "65": [0, 0.69444, 0, 0, 0.66667],
    "66": [0, 0.69444, 0.08293, 0, 0.66667],
    "67": [0, 0.69444, 0.11983, 0, 0.63889],
    "68": [0, 0.69444, 0.07555, 0, 0.72223],
    "69": [0, 0.69444, 0.11983, 0, 0.59722],
    "70": [0, 0.69444, 0.13372, 0, 0.56945],
    "71": [0, 0.69444, 0.11983, 0, 0.66667],
    "72": [0, 0.69444, 0.08094, 0, 0.70834],
    "73": [0, 0.69444, 0.13372, 0, 0.27778],
    "74": [0, 0.69444, 0.08094, 0, 0.47222],
    "75": [0, 0.69444, 0.11983, 0, 0.69445],
    "76": [0, 0.69444, 0, 0, 0.54167],
    "77": [0, 0.69444, 0.08094, 0, 0.875],
    "78": [0, 0.69444, 0.08094, 0, 0.70834],
    "79": [0, 0.69444, 0.07555, 0, 0.73611],
    "80": [0, 0.69444, 0.08293, 0, 0.63889],
    "81": [0.125, 0.69444, 0.07555, 0, 0.73611],
    "82": [0, 0.69444, 0.08293, 0, 0.64584],
    "83": [0, 0.69444, 0.09205, 0, 0.55556],
    "84": [0, 0.69444, 0.13372, 0, 0.68056],
    "85": [0, 0.69444, 0.08094, 0, 0.6875],
    "86": [0, 0.69444, 0.1615, 0, 0.66667],
    "87": [0, 0.69444, 0.1615, 0, 0.94445],
    "88": [0, 0.69444, 0.13372, 0, 0.66667],
    "89": [0, 0.69444, 0.17261, 0, 0.66667],
    "90": [0, 0.69444, 0.11983, 0, 0.61111],
    "91": [0.25, 0.75, 0.15942, 0, 0.28889],
    "93": [0.25, 0.75, 0.08719, 0, 0.28889],
    "94": [0, 0.69444, 0.0799, 0, 0.5],
    "95": [0.35, 0.09444, 0.08616, 0, 0.5],
    "97": [0, 0.44444, 981e-5, 0, 0.48056],
    "98": [0, 0.69444, 0.03057, 0, 0.51667],
    "99": [0, 0.44444, 0.08336, 0, 0.44445],
    "100": [0, 0.69444, 0.09483, 0, 0.51667],
    "101": [0, 0.44444, 0.06778, 0, 0.44445],
    "102": [0, 0.69444, 0.21705, 0, 0.30556],
    "103": [0.19444, 0.44444, 0.10836, 0, 0.5],
    "104": [0, 0.69444, 0.01778, 0, 0.51667],
    "105": [0, 0.67937, 0.09718, 0, 0.23889],
    "106": [0.19444, 0.67937, 0.09162, 0, 0.26667],
    "107": [0, 0.69444, 0.08336, 0, 0.48889],
    "108": [0, 0.69444, 0.09483, 0, 0.23889],
    "109": [0, 0.44444, 0.01778, 0, 0.79445],
    "110": [0, 0.44444, 0.01778, 0, 0.51667],
    "111": [0, 0.44444, 0.06613, 0, 0.5],
    "112": [0.19444, 0.44444, 0.0389, 0, 0.51667],
    "113": [0.19444, 0.44444, 0.04169, 0, 0.51667],
    "114": [0, 0.44444, 0.10836, 0, 0.34167],
    "115": [0, 0.44444, 0.0778, 0, 0.38333],
    "116": [0, 0.57143, 0.07225, 0, 0.36111],
    "117": [0, 0.44444, 0.04169, 0, 0.51667],
    "118": [0, 0.44444, 0.10836, 0, 0.46111],
    "119": [0, 0.44444, 0.10836, 0, 0.68334],
    "120": [0, 0.44444, 0.09169, 0, 0.46111],
    "121": [0.19444, 0.44444, 0.10836, 0, 0.46111],
    "122": [0, 0.44444, 0.08752, 0, 0.43472],
    "126": [0.35, 0.32659, 0.08826, 0, 0.5],
    "160": [0, 0, 0, 0, 0.25],
    "168": [0, 0.67937, 0.06385, 0, 0.5],
    "176": [0, 0.69444, 0, 0, 0.73752],
    "184": [0.17014, 0, 0, 0, 0.44445],
    "305": [0, 0.44444, 0.04169, 0, 0.23889],
    "567": [0.19444, 0.44444, 0.04169, 0, 0.26667],
    "710": [0, 0.69444, 0.0799, 0, 0.5],
    "711": [0, 0.63194, 0.08432, 0, 0.5],
    "713": [0, 0.60889, 0.08776, 0, 0.5],
    "714": [0, 0.69444, 0.09205, 0, 0.5],
    "715": [0, 0.69444, 0, 0, 0.5],
    "728": [0, 0.69444, 0.09483, 0, 0.5],
    "729": [0, 0.67937, 0.07774, 0, 0.27778],
    "730": [0, 0.69444, 0, 0, 0.73752],
    "732": [0, 0.67659, 0.08826, 0, 0.5],
    "733": [0, 0.69444, 0.09205, 0, 0.5],
    "915": [0, 0.69444, 0.13372, 0, 0.54167],
    "916": [0, 0.69444, 0, 0, 0.83334],
    "920": [0, 0.69444, 0.07555, 0, 0.77778],
    "923": [0, 0.69444, 0, 0, 0.61111],
    "926": [0, 0.69444, 0.12816, 0, 0.66667],
    "928": [0, 0.69444, 0.08094, 0, 0.70834],
    "931": [0, 0.69444, 0.11983, 0, 0.72222],
    "933": [0, 0.69444, 0.09031, 0, 0.77778],
    "934": [0, 0.69444, 0.04603, 0, 0.72222],
    "936": [0, 0.69444, 0.09031, 0, 0.77778],
    "937": [0, 0.69444, 0.08293, 0, 0.72222],
    "8211": [0, 0.44444, 0.08616, 0, 0.5],
    "8212": [0, 0.44444, 0.08616, 0, 1],
    "8216": [0, 0.69444, 0.07816, 0, 0.27778],
    "8217": [0, 0.69444, 0.07816, 0, 0.27778],
    "8220": [0, 0.69444, 0.14205, 0, 0.5],
    "8221": [0, 0.69444, 316e-5, 0, 0.5]
  },
  "SansSerif-Regular": {
    "32": [0, 0, 0, 0, 0.25],
    "33": [0, 0.69444, 0, 0, 0.31945],
    "34": [0, 0.69444, 0, 0, 0.5],
    "35": [0.19444, 0.69444, 0, 0, 0.83334],
    "36": [0.05556, 0.75, 0, 0, 0.5],
    "37": [0.05556, 0.75, 0, 0, 0.83334],
    "38": [0, 0.69444, 0, 0, 0.75834],
    "39": [0, 0.69444, 0, 0, 0.27778],
    "40": [0.25, 0.75, 0, 0, 0.38889],
    "41": [0.25, 0.75, 0, 0, 0.38889],
    "42": [0, 0.75, 0, 0, 0.5],
    "43": [0.08333, 0.58333, 0, 0, 0.77778],
    "44": [0.125, 0.08333, 0, 0, 0.27778],
    "45": [0, 0.44444, 0, 0, 0.33333],
    "46": [0, 0.08333, 0, 0, 0.27778],
    "47": [0.25, 0.75, 0, 0, 0.5],
    "48": [0, 0.65556, 0, 0, 0.5],
    "49": [0, 0.65556, 0, 0, 0.5],
    "50": [0, 0.65556, 0, 0, 0.5],
    "51": [0, 0.65556, 0, 0, 0.5],
    "52": [0, 0.65556, 0, 0, 0.5],
    "53": [0, 0.65556, 0, 0, 0.5],
    "54": [0, 0.65556, 0, 0, 0.5],
    "55": [0, 0.65556, 0, 0, 0.5],
    "56": [0, 0.65556, 0, 0, 0.5],
    "57": [0, 0.65556, 0, 0, 0.5],
    "58": [0, 0.44444, 0, 0, 0.27778],
    "59": [0.125, 0.44444, 0, 0, 0.27778],
    "61": [-0.13, 0.37, 0, 0, 0.77778],
    "63": [0, 0.69444, 0, 0, 0.47222],
    "64": [0, 0.69444, 0, 0, 0.66667],
    "65": [0, 0.69444, 0, 0, 0.66667],
    "66": [0, 0.69444, 0, 0, 0.66667],
    "67": [0, 0.69444, 0, 0, 0.63889],
    "68": [0, 0.69444, 0, 0, 0.72223],
    "69": [0, 0.69444, 0, 0, 0.59722],
    "70": [0, 0.69444, 0, 0, 0.56945],
    "71": [0, 0.69444, 0, 0, 0.66667],
    "72": [0, 0.69444, 0, 0, 0.70834],
    "73": [0, 0.69444, 0, 0, 0.27778],
    "74": [0, 0.69444, 0, 0, 0.47222],
    "75": [0, 0.69444, 0, 0, 0.69445],
    "76": [0, 0.69444, 0, 0, 0.54167],
    "77": [0, 0.69444, 0, 0, 0.875],
    "78": [0, 0.69444, 0, 0, 0.70834],
    "79": [0, 0.69444, 0, 0, 0.73611],
    "80": [0, 0.69444, 0, 0, 0.63889],
    "81": [0.125, 0.69444, 0, 0, 0.73611],
    "82": [0, 0.69444, 0, 0, 0.64584],
    "83": [0, 0.69444, 0, 0, 0.55556],
    "84": [0, 0.69444, 0, 0, 0.68056],
    "85": [0, 0.69444, 0, 0, 0.6875],
    "86": [0, 0.69444, 0.01389, 0, 0.66667],
    "87": [0, 0.69444, 0.01389, 0, 0.94445],
    "88": [0, 0.69444, 0, 0, 0.66667],
    "89": [0, 0.69444, 0.025, 0, 0.66667],
    "90": [0, 0.69444, 0, 0, 0.61111],
    "91": [0.25, 0.75, 0, 0, 0.28889],
    "93": [0.25, 0.75, 0, 0, 0.28889],
    "94": [0, 0.69444, 0, 0, 0.5],
    "95": [0.35, 0.09444, 0.02778, 0, 0.5],
    "97": [0, 0.44444, 0, 0, 0.48056],
    "98": [0, 0.69444, 0, 0, 0.51667],
    "99": [0, 0.44444, 0, 0, 0.44445],
    "100": [0, 0.69444, 0, 0, 0.51667],
    "101": [0, 0.44444, 0, 0, 0.44445],
    "102": [0, 0.69444, 0.06944, 0, 0.30556],
    "103": [0.19444, 0.44444, 0.01389, 0, 0.5],
    "104": [0, 0.69444, 0, 0, 0.51667],
    "105": [0, 0.67937, 0, 0, 0.23889],
    "106": [0.19444, 0.67937, 0, 0, 0.26667],
    "107": [0, 0.69444, 0, 0, 0.48889],
    "108": [0, 0.69444, 0, 0, 0.23889],
    "109": [0, 0.44444, 0, 0, 0.79445],
    "110": [0, 0.44444, 0, 0, 0.51667],
    "111": [0, 0.44444, 0, 0, 0.5],
    "112": [0.19444, 0.44444, 0, 0, 0.51667],
    "113": [0.19444, 0.44444, 0, 0, 0.51667],
    "114": [0, 0.44444, 0.01389, 0, 0.34167],
    "115": [0, 0.44444, 0, 0, 0.38333],
    "116": [0, 0.57143, 0, 0, 0.36111],
    "117": [0, 0.44444, 0, 0, 0.51667],
    "118": [0, 0.44444, 0.01389, 0, 0.46111],
    "119": [0, 0.44444, 0.01389, 0, 0.68334],
    "120": [0, 0.44444, 0, 0, 0.46111],
    "121": [0.19444, 0.44444, 0.01389, 0, 0.46111],
    "122": [0, 0.44444, 0, 0, 0.43472],
    "126": [0.35, 0.32659, 0, 0, 0.5],
    "160": [0, 0, 0, 0, 0.25],
    "168": [0, 0.67937, 0, 0, 0.5],
    "176": [0, 0.69444, 0, 0, 0.66667],
    "184": [0.17014, 0, 0, 0, 0.44445],
    "305": [0, 0.44444, 0, 0, 0.23889],
    "567": [0.19444, 0.44444, 0, 0, 0.26667],
    "710": [0, 0.69444, 0, 0, 0.5],
    "711": [0, 0.63194, 0, 0, 0.5],
    "713": [0, 0.60889, 0, 0, 0.5],
    "714": [0, 0.69444, 0, 0, 0.5],
    "715": [0, 0.69444, 0, 0, 0.5],
    "728": [0, 0.69444, 0, 0, 0.5],
    "729": [0, 0.67937, 0, 0, 0.27778],
    "730": [0, 0.69444, 0, 0, 0.66667],
    "732": [0, 0.67659, 0, 0, 0.5],
    "733": [0, 0.69444, 0, 0, 0.5],
    "915": [0, 0.69444, 0, 0, 0.54167],
    "916": [0, 0.69444, 0, 0, 0.83334],
    "920": [0, 0.69444, 0, 0, 0.77778],
    "923": [0, 0.69444, 0, 0, 0.61111],
    "926": [0, 0.69444, 0, 0, 0.66667],
    "928": [0, 0.69444, 0, 0, 0.70834],
    "931": [0, 0.69444, 0, 0, 0.72222],
    "933": [0, 0.69444, 0, 0, 0.77778],
    "934": [0, 0.69444, 0, 0, 0.72222],
    "936": [0, 0.69444, 0, 0, 0.77778],
    "937": [0, 0.69444, 0, 0, 0.72222],
    "8211": [0, 0.44444, 0.02778, 0, 0.5],
    "8212": [0, 0.44444, 0.02778, 0, 1],
    "8216": [0, 0.69444, 0, 0, 0.27778],
    "8217": [0, 0.69444, 0, 0, 0.27778],
    "8220": [0, 0.69444, 0, 0, 0.5],
    "8221": [0, 0.69444, 0, 0, 0.5]
  },
  "Script-Regular": {
    "32": [0, 0, 0, 0, 0.25],
    "65": [0, 0.7, 0.22925, 0, 0.80253],
    "66": [0, 0.7, 0.04087, 0, 0.90757],
    "67": [0, 0.7, 0.1689, 0, 0.66619],
    "68": [0, 0.7, 0.09371, 0, 0.77443],
    "69": [0, 0.7, 0.18583, 0, 0.56162],
    "70": [0, 0.7, 0.13634, 0, 0.89544],
    "71": [0, 0.7, 0.17322, 0, 0.60961],
    "72": [0, 0.7, 0.29694, 0, 0.96919],
    "73": [0, 0.7, 0.19189, 0, 0.80907],
    "74": [0.27778, 0.7, 0.19189, 0, 1.05159],
    "75": [0, 0.7, 0.31259, 0, 0.91364],
    "76": [0, 0.7, 0.19189, 0, 0.87373],
    "77": [0, 0.7, 0.15981, 0, 1.08031],
    "78": [0, 0.7, 0.3525, 0, 0.9015],
    "79": [0, 0.7, 0.08078, 0, 0.73787],
    "80": [0, 0.7, 0.08078, 0, 1.01262],
    "81": [0, 0.7, 0.03305, 0, 0.88282],
    "82": [0, 0.7, 0.06259, 0, 0.85],
    "83": [0, 0.7, 0.19189, 0, 0.86767],
    "84": [0, 0.7, 0.29087, 0, 0.74697],
    "85": [0, 0.7, 0.25815, 0, 0.79996],
    "86": [0, 0.7, 0.27523, 0, 0.62204],
    "87": [0, 0.7, 0.27523, 0, 0.80532],
    "88": [0, 0.7, 0.26006, 0, 0.94445],
    "89": [0, 0.7, 0.2939, 0, 0.70961],
    "90": [0, 0.7, 0.24037, 0, 0.8212],
    "160": [0, 0, 0, 0, 0.25]
  },
  "Size1-Regular": {
    "32": [0, 0, 0, 0, 0.25],
    "40": [0.35001, 0.85, 0, 0, 0.45834],
    "41": [0.35001, 0.85, 0, 0, 0.45834],
    "47": [0.35001, 0.85, 0, 0, 0.57778],
    "91": [0.35001, 0.85, 0, 0, 0.41667],
    "92": [0.35001, 0.85, 0, 0, 0.57778],
    "93": [0.35001, 0.85, 0, 0, 0.41667],
    "123": [0.35001, 0.85, 0, 0, 0.58334],
    "125": [0.35001, 0.85, 0, 0, 0.58334],
    "160": [0, 0, 0, 0, 0.25],
    "710": [0, 0.72222, 0, 0, 0.55556],
    "732": [0, 0.72222, 0, 0, 0.55556],
    "770": [0, 0.72222, 0, 0, 0.55556],
    "771": [0, 0.72222, 0, 0, 0.55556],
    "8214": [-99e-5, 0.601, 0, 0, 0.77778],
    "8593": [1e-5, 0.6, 0, 0, 0.66667],
    "8595": [1e-5, 0.6, 0, 0, 0.66667],
    "8657": [1e-5, 0.6, 0, 0, 0.77778],
    "8659": [1e-5, 0.6, 0, 0, 0.77778],
    "8719": [0.25001, 0.75, 0, 0, 0.94445],
    "8720": [0.25001, 0.75, 0, 0, 0.94445],
    "8721": [0.25001, 0.75, 0, 0, 1.05556],
    "8730": [0.35001, 0.85, 0, 0, 1],
    "8739": [-599e-5, 0.606, 0, 0, 0.33333],
    "8741": [-599e-5, 0.606, 0, 0, 0.55556],
    "8747": [0.30612, 0.805, 0.19445, 0, 0.47222],
    "8748": [0.306, 0.805, 0.19445, 0, 0.47222],
    "8749": [0.306, 0.805, 0.19445, 0, 0.47222],
    "8750": [0.30612, 0.805, 0.19445, 0, 0.47222],
    "8896": [0.25001, 0.75, 0, 0, 0.83334],
    "8897": [0.25001, 0.75, 0, 0, 0.83334],
    "8898": [0.25001, 0.75, 0, 0, 0.83334],
    "8899": [0.25001, 0.75, 0, 0, 0.83334],
    "8968": [0.35001, 0.85, 0, 0, 0.47222],
    "8969": [0.35001, 0.85, 0, 0, 0.47222],
    "8970": [0.35001, 0.85, 0, 0, 0.47222],
    "8971": [0.35001, 0.85, 0, 0, 0.47222],
    "9168": [-99e-5, 0.601, 0, 0, 0.66667],
    "10216": [0.35001, 0.85, 0, 0, 0.47222],
    "10217": [0.35001, 0.85, 0, 0, 0.47222],
    "10752": [0.25001, 0.75, 0, 0, 1.11111],
    "10753": [0.25001, 0.75, 0, 0, 1.11111],
    "10754": [0.25001, 0.75, 0, 0, 1.11111],
    "10756": [0.25001, 0.75, 0, 0, 0.83334],
    "10758": [0.25001, 0.75, 0, 0, 0.83334]
  },
  "Size2-Regular": {
    "32": [0, 0, 0, 0, 0.25],
    "40": [0.65002, 1.15, 0, 0, 0.59722],
    "41": [0.65002, 1.15, 0, 0, 0.59722],
    "47": [0.65002, 1.15, 0, 0, 0.81111],
    "91": [0.65002, 1.15, 0, 0, 0.47222],
    "92": [0.65002, 1.15, 0, 0, 0.81111],
    "93": [0.65002, 1.15, 0, 0, 0.47222],
    "123": [0.65002, 1.15, 0, 0, 0.66667],
    "125": [0.65002, 1.15, 0, 0, 0.66667],
    "160": [0, 0, 0, 0, 0.25],
    "710": [0, 0.75, 0, 0, 1],
    "732": [0, 0.75, 0, 0, 1],
    "770": [0, 0.75, 0, 0, 1],
    "771": [0, 0.75, 0, 0, 1],
    "8719": [0.55001, 1.05, 0, 0, 1.27778],
    "8720": [0.55001, 1.05, 0, 0, 1.27778],
    "8721": [0.55001, 1.05, 0, 0, 1.44445],
    "8730": [0.65002, 1.15, 0, 0, 1],
    "8747": [0.86225, 1.36, 0.44445, 0, 0.55556],
    "8748": [0.862, 1.36, 0.44445, 0, 0.55556],
    "8749": [0.862, 1.36, 0.44445, 0, 0.55556],
    "8750": [0.86225, 1.36, 0.44445, 0, 0.55556],
    "8896": [0.55001, 1.05, 0, 0, 1.11111],
    "8897": [0.55001, 1.05, 0, 0, 1.11111],
    "8898": [0.55001, 1.05, 0, 0, 1.11111],
    "8899": [0.55001, 1.05, 0, 0, 1.11111],
    "8968": [0.65002, 1.15, 0, 0, 0.52778],
    "8969": [0.65002, 1.15, 0, 0, 0.52778],
    "8970": [0.65002, 1.15, 0, 0, 0.52778],
    "8971": [0.65002, 1.15, 0, 0, 0.52778],
    "10216": [0.65002, 1.15, 0, 0, 0.61111],
    "10217": [0.65002, 1.15, 0, 0, 0.61111],
    "10752": [0.55001, 1.05, 0, 0, 1.51112],
    "10753": [0.55001, 1.05, 0, 0, 1.51112],
    "10754": [0.55001, 1.05, 0, 0, 1.51112],
    "10756": [0.55001, 1.05, 0, 0, 1.11111],
    "10758": [0.55001, 1.05, 0, 0, 1.11111]
  },
  "Size3-Regular": {
    "32": [0, 0, 0, 0, 0.25],
    "40": [0.95003, 1.45, 0, 0, 0.73611],
    "41": [0.95003, 1.45, 0, 0, 0.73611],
    "47": [0.95003, 1.45, 0, 0, 1.04445],
    "91": [0.95003, 1.45, 0, 0, 0.52778],
    "92": [0.95003, 1.45, 0, 0, 1.04445],
    "93": [0.95003, 1.45, 0, 0, 0.52778],
    "123": [0.95003, 1.45, 0, 0, 0.75],
    "125": [0.95003, 1.45, 0, 0, 0.75],
    "160": [0, 0, 0, 0, 0.25],
    "710": [0, 0.75, 0, 0, 1.44445],
    "732": [0, 0.75, 0, 0, 1.44445],
    "770": [0, 0.75, 0, 0, 1.44445],
    "771": [0, 0.75, 0, 0, 1.44445],
    "8730": [0.95003, 1.45, 0, 0, 1],
    "8968": [0.95003, 1.45, 0, 0, 0.58334],
    "8969": [0.95003, 1.45, 0, 0, 0.58334],
    "8970": [0.95003, 1.45, 0, 0, 0.58334],
    "8971": [0.95003, 1.45, 0, 0, 0.58334],
    "10216": [0.95003, 1.45, 0, 0, 0.75],
    "10217": [0.95003, 1.45, 0, 0, 0.75]
  },
  "Size4-Regular": {
    "32": [0, 0, 0, 0, 0.25],
    "40": [1.25003, 1.75, 0, 0, 0.79167],
    "41": [1.25003, 1.75, 0, 0, 0.79167],
    "47": [1.25003, 1.75, 0, 0, 1.27778],
    "91": [1.25003, 1.75, 0, 0, 0.58334],
    "92": [1.25003, 1.75, 0, 0, 1.27778],
    "93": [1.25003, 1.75, 0, 0, 0.58334],
    "123": [1.25003, 1.75, 0, 0, 0.80556],
    "125": [1.25003, 1.75, 0, 0, 0.80556],
    "160": [0, 0, 0, 0, 0.25],
    "710": [0, 0.825, 0, 0, 1.8889],
    "732": [0, 0.825, 0, 0, 1.8889],
    "770": [0, 0.825, 0, 0, 1.8889],
    "771": [0, 0.825, 0, 0, 1.8889],
    "8730": [1.25003, 1.75, 0, 0, 1],
    "8968": [1.25003, 1.75, 0, 0, 0.63889],
    "8969": [1.25003, 1.75, 0, 0, 0.63889],
    "8970": [1.25003, 1.75, 0, 0, 0.63889],
    "8971": [1.25003, 1.75, 0, 0, 0.63889],
    "9115": [0.64502, 1.155, 0, 0, 0.875],
    "9116": [1e-5, 0.6, 0, 0, 0.875],
    "9117": [0.64502, 1.155, 0, 0, 0.875],
    "9118": [0.64502, 1.155, 0, 0, 0.875],
    "9119": [1e-5, 0.6, 0, 0, 0.875],
    "9120": [0.64502, 1.155, 0, 0, 0.875],
    "9121": [0.64502, 1.155, 0, 0, 0.66667],
    "9122": [-99e-5, 0.601, 0, 0, 0.66667],
    "9123": [0.64502, 1.155, 0, 0, 0.66667],
    "9124": [0.64502, 1.155, 0, 0, 0.66667],
    "9125": [-99e-5, 0.601, 0, 0, 0.66667],
    "9126": [0.64502, 1.155, 0, 0, 0.66667],
    "9127": [1e-5, 0.9, 0, 0, 0.88889],
    "9128": [0.65002, 1.15, 0, 0, 0.88889],
    "9129": [0.90001, 0, 0, 0, 0.88889],
    "9130": [0, 0.3, 0, 0, 0.88889],
    "9131": [1e-5, 0.9, 0, 0, 0.88889],
    "9132": [0.65002, 1.15, 0, 0, 0.88889],
    "9133": [0.90001, 0, 0, 0, 0.88889],
    "9143": [0.88502, 0.915, 0, 0, 1.05556],
    "10216": [1.25003, 1.75, 0, 0, 0.80556],
    "10217": [1.25003, 1.75, 0, 0, 0.80556],
    "57344": [-499e-5, 0.605, 0, 0, 1.05556],
    "57345": [-499e-5, 0.605, 0, 0, 1.05556],
    "57680": [0, 0.12, 0, 0, 0.45],
    "57681": [0, 0.12, 0, 0, 0.45],
    "57682": [0, 0.12, 0, 0, 0.45],
    "57683": [0, 0.12, 0, 0, 0.45]
  },
  "Typewriter-Regular": {
    "32": [0, 0, 0, 0, 0.525],
    "33": [0, 0.61111, 0, 0, 0.525],
    "34": [0, 0.61111, 0, 0, 0.525],
    "35": [0, 0.61111, 0, 0, 0.525],
    "36": [0.08333, 0.69444, 0, 0, 0.525],
    "37": [0.08333, 0.69444, 0, 0, 0.525],
    "38": [0, 0.61111, 0, 0, 0.525],
    "39": [0, 0.61111, 0, 0, 0.525],
    "40": [0.08333, 0.69444, 0, 0, 0.525],
    "41": [0.08333, 0.69444, 0, 0, 0.525],
    "42": [0, 0.52083, 0, 0, 0.525],
    "43": [-0.08056, 0.53055, 0, 0, 0.525],
    "44": [0.13889, 0.125, 0, 0, 0.525],
    "45": [-0.08056, 0.53055, 0, 0, 0.525],
    "46": [0, 0.125, 0, 0, 0.525],
    "47": [0.08333, 0.69444, 0, 0, 0.525],
    "48": [0, 0.61111, 0, 0, 0.525],
    "49": [0, 0.61111, 0, 0, 0.525],
    "50": [0, 0.61111, 0, 0, 0.525],
    "51": [0, 0.61111, 0, 0, 0.525],
    "52": [0, 0.61111, 0, 0, 0.525],
    "53": [0, 0.61111, 0, 0, 0.525],
    "54": [0, 0.61111, 0, 0, 0.525],
    "55": [0, 0.61111, 0, 0, 0.525],
    "56": [0, 0.61111, 0, 0, 0.525],
    "57": [0, 0.61111, 0, 0, 0.525],
    "58": [0, 0.43056, 0, 0, 0.525],
    "59": [0.13889, 0.43056, 0, 0, 0.525],
    "60": [-0.05556, 0.55556, 0, 0, 0.525],
    "61": [-0.19549, 0.41562, 0, 0, 0.525],
    "62": [-0.05556, 0.55556, 0, 0, 0.525],
    "63": [0, 0.61111, 0, 0, 0.525],
    "64": [0, 0.61111, 0, 0, 0.525],
    "65": [0, 0.61111, 0, 0, 0.525],
    "66": [0, 0.61111, 0, 0, 0.525],
    "67": [0, 0.61111, 0, 0, 0.525],
    "68": [0, 0.61111, 0, 0, 0.525],
    "69": [0, 0.61111, 0, 0, 0.525],
    "70": [0, 0.61111, 0, 0, 0.525],
    "71": [0, 0.61111, 0, 0, 0.525],
    "72": [0, 0.61111, 0, 0, 0.525],
    "73": [0, 0.61111, 0, 0, 0.525],
    "74": [0, 0.61111, 0, 0, 0.525],
    "75": [0, 0.61111, 0, 0, 0.525],
    "76": [0, 0.61111, 0, 0, 0.525],
    "77": [0, 0.61111, 0, 0, 0.525],
    "78": [0, 0.61111, 0, 0, 0.525],
    "79": [0, 0.61111, 0, 0, 0.525],
    "80": [0, 0.61111, 0, 0, 0.525],
    "81": [0.13889, 0.61111, 0, 0, 0.525],
    "82": [0, 0.61111, 0, 0, 0.525],
    "83": [0, 0.61111, 0, 0, 0.525],
    "84": [0, 0.61111, 0, 0, 0.525],
    "85": [0, 0.61111, 0, 0, 0.525],
    "86": [0, 0.61111, 0, 0, 0.525],
    "87": [0, 0.61111, 0, 0, 0.525],
    "88": [0, 0.61111, 0, 0, 0.525],
    "89": [0, 0.61111, 0, 0, 0.525],
    "90": [0, 0.61111, 0, 0, 0.525],
    "91": [0.08333, 0.69444, 0, 0, 0.525],
    "92": [0.08333, 0.69444, 0, 0, 0.525],
    "93": [0.08333, 0.69444, 0, 0, 0.525],
    "94": [0, 0.61111, 0, 0, 0.525],
    "95": [0.09514, 0, 0, 0, 0.525],
    "96": [0, 0.61111, 0, 0, 0.525],
    "97": [0, 0.43056, 0, 0, 0.525],
    "98": [0, 0.61111, 0, 0, 0.525],
    "99": [0, 0.43056, 0, 0, 0.525],
    "100": [0, 0.61111, 0, 0, 0.525],
    "101": [0, 0.43056, 0, 0, 0.525],
    "102": [0, 0.61111, 0, 0, 0.525],
    "103": [0.22222, 0.43056, 0, 0, 0.525],
    "104": [0, 0.61111, 0, 0, 0.525],
    "105": [0, 0.61111, 0, 0, 0.525],
    "106": [0.22222, 0.61111, 0, 0, 0.525],
    "107": [0, 0.61111, 0, 0, 0.525],
    "108": [0, 0.61111, 0, 0, 0.525],
    "109": [0, 0.43056, 0, 0, 0.525],
    "110": [0, 0.43056, 0, 0, 0.525],
    "111": [0, 0.43056, 0, 0, 0.525],
    "112": [0.22222, 0.43056, 0, 0, 0.525],
    "113": [0.22222, 0.43056, 0, 0, 0.525],
    "114": [0, 0.43056, 0, 0, 0.525],
    "115": [0, 0.43056, 0, 0, 0.525],
    "116": [0, 0.55358, 0, 0, 0.525],
    "117": [0, 0.43056, 0, 0, 0.525],
    "118": [0, 0.43056, 0, 0, 0.525],
    "119": [0, 0.43056, 0, 0, 0.525],
    "120": [0, 0.43056, 0, 0, 0.525],
    "121": [0.22222, 0.43056, 0, 0, 0.525],
    "122": [0, 0.43056, 0, 0, 0.525],
    "123": [0.08333, 0.69444, 0, 0, 0.525],
    "124": [0.08333, 0.69444, 0, 0, 0.525],
    "125": [0.08333, 0.69444, 0, 0, 0.525],
    "126": [0, 0.61111, 0, 0, 0.525],
    "127": [0, 0.61111, 0, 0, 0.525],
    "160": [0, 0, 0, 0, 0.525],
    "176": [0, 0.61111, 0, 0, 0.525],
    "184": [0.19445, 0, 0, 0, 0.525],
    "305": [0, 0.43056, 0, 0, 0.525],
    "567": [0.22222, 0.43056, 0, 0, 0.525],
    "711": [0, 0.56597, 0, 0, 0.525],
    "713": [0, 0.56555, 0, 0, 0.525],
    "714": [0, 0.61111, 0, 0, 0.525],
    "715": [0, 0.61111, 0, 0, 0.525],
    "728": [0, 0.61111, 0, 0, 0.525],
    "730": [0, 0.61111, 0, 0, 0.525],
    "770": [0, 0.61111, 0, 0, 0.525],
    "771": [0, 0.61111, 0, 0, 0.525],
    "776": [0, 0.61111, 0, 0, 0.525],
    "915": [0, 0.61111, 0, 0, 0.525],
    "916": [0, 0.61111, 0, 0, 0.525],
    "920": [0, 0.61111, 0, 0, 0.525],
    "923": [0, 0.61111, 0, 0, 0.525],
    "926": [0, 0.61111, 0, 0, 0.525],
    "928": [0, 0.61111, 0, 0, 0.525],
    "931": [0, 0.61111, 0, 0, 0.525],
    "933": [0, 0.61111, 0, 0, 0.525],
    "934": [0, 0.61111, 0, 0, 0.525],
    "936": [0, 0.61111, 0, 0, 0.525],
    "937": [0, 0.61111, 0, 0, 0.525],
    "8216": [0, 0.61111, 0, 0, 0.525],
    "8217": [0, 0.61111, 0, 0, 0.525],
    "8242": [0, 0.61111, 0, 0, 0.525],
    "9251": [0.11111, 0.21944, 0, 0, 0.525]
  }
};
var sigmasAndXis = {
  slant: [0.25, 0.25, 0.25],
  // sigma1
  space: [0, 0, 0],
  // sigma2
  stretch: [0, 0, 0],
  // sigma3
  shrink: [0, 0, 0],
  // sigma4
  xHeight: [0.431, 0.431, 0.431],
  // sigma5
  quad: [1, 1.171, 1.472],
  // sigma6
  extraSpace: [0, 0, 0],
  // sigma7
  num1: [0.677, 0.732, 0.925],
  // sigma8
  num2: [0.394, 0.384, 0.387],
  // sigma9
  num3: [0.444, 0.471, 0.504],
  // sigma10
  denom1: [0.686, 0.752, 1.025],
  // sigma11
  denom2: [0.345, 0.344, 0.532],
  // sigma12
  sup1: [0.413, 0.503, 0.504],
  // sigma13
  sup2: [0.363, 0.431, 0.404],
  // sigma14
  sup3: [0.289, 0.286, 0.294],
  // sigma15
  sub1: [0.15, 0.143, 0.2],
  // sigma16
  sub2: [0.247, 0.286, 0.4],
  // sigma17
  supDrop: [0.386, 0.353, 0.494],
  // sigma18
  subDrop: [0.05, 0.071, 0.1],
  // sigma19
  delim1: [2.39, 1.7, 1.98],
  // sigma20
  delim2: [1.01, 1.157, 1.42],
  // sigma21
  axisHeight: [0.25, 0.25, 0.25],
  // sigma22
  // These font metrics are extracted from TeX by using tftopl on cmex10.tfm;
  // they correspond to the font parameters of the extension fonts (family 3).
  // See the TeXbook, page 441. In AMSTeX, the extension fonts scale; to
  // match cmex7, we'd use cmex7.tfm values for script and scriptscript
  // values.
  defaultRuleThickness: [0.04, 0.049, 0.049],
  // xi8; cmex7: 0.049
  bigOpSpacing1: [0.111, 0.111, 0.111],
  // xi9
  bigOpSpacing2: [0.166, 0.166, 0.166],
  // xi10
  bigOpSpacing3: [0.2, 0.2, 0.2],
  // xi11
  bigOpSpacing4: [0.6, 0.611, 0.611],
  // xi12; cmex7: 0.611
  bigOpSpacing5: [0.1, 0.143, 0.143],
  // xi13; cmex7: 0.143
  // The \sqrt rule width is taken from the height of the surd character.
  // Since we use the same font at all sizes, this thickness doesn't scale.
  sqrtRuleThickness: [0.04, 0.04, 0.04],
  // This value determines how large a pt is, for metrics which are defined
  // in terms of pts.
  // This value is also used in katex.scss; if you change it make sure the
  // values match.
  ptPerEm: [10, 10, 10],
  // The space between adjacent `|` columns in an array definition. From
  // `\showthe\doublerulesep` in LaTeX. Equals 2.0 / ptPerEm.
  doubleRuleSep: [0.2, 0.2, 0.2],
  // The width of separator lines in {array} environments. From
  // `\showthe\arrayrulewidth` in LaTeX. Equals 0.4 / ptPerEm.
  arrayRuleWidth: [0.04, 0.04, 0.04],
  // Two values from LaTeX source2e:
  fboxsep: [0.3, 0.3, 0.3],
  //        3 pt / ptPerEm
  fboxrule: [0.04, 0.04, 0.04]
  // 0.4 pt / ptPerEm
};
var extraCharacterMap = {
  // Latin-1
  "\xC5": "A",
  "\xD0": "D",
  "\xDE": "o",
  "\xE5": "a",
  "\xF0": "d",
  "\xFE": "o",
  // Cyrillic
  "\u0410": "A",
  "\u0411": "B",
  "\u0412": "B",
  "\u0413": "F",
  "\u0414": "A",
  "\u0415": "E",
  "\u0416": "K",
  "\u0417": "3",
  "\u0418": "N",
  "\u0419": "N",
  "\u041A": "K",
  "\u041B": "N",
  "\u041C": "M",
  "\u041D": "H",
  "\u041E": "O",
  "\u041F": "N",
  "\u0420": "P",
  "\u0421": "C",
  "\u0422": "T",
  "\u0423": "y",
  "\u0424": "O",
  "\u0425": "X",
  "\u0426": "U",
  "\u0427": "h",
  "\u0428": "W",
  "\u0429": "W",
  "\u042A": "B",
  "\u042B": "X",
  "\u042C": "B",
  "\u042D": "3",
  "\u042E": "X",
  "\u042F": "R",
  "\u0430": "a",
  "\u0431": "b",
  "\u0432": "a",
  "\u0433": "r",
  "\u0434": "y",
  "\u0435": "e",
  "\u0436": "m",
  "\u0437": "e",
  "\u0438": "n",
  "\u0439": "n",
  "\u043A": "n",
  "\u043B": "n",
  "\u043C": "m",
  "\u043D": "n",
  "\u043E": "o",
  "\u043F": "n",
  "\u0440": "p",
  "\u0441": "c",
  "\u0442": "o",
  "\u0443": "y",
  "\u0444": "b",
  "\u0445": "x",
  "\u0446": "n",
  "\u0447": "n",
  "\u0448": "w",
  "\u0449": "w",
  "\u044A": "a",
  "\u044B": "m",
  "\u044C": "a",
  "\u044D": "e",
  "\u044E": "m",
  "\u044F": "r"
};
function setFontMetrics(fontName, metrics) {
  fontMetricsData[fontName] = metrics;
}
function getCharacterMetrics(character, font, mode) {
  if (!fontMetricsData[font]) {
    throw new Error("Font metrics not found for font: " + font + ".");
  }
  var ch = character.charCodeAt(0);
  var metrics = fontMetricsData[font][ch];
  if (!metrics && character[0] in extraCharacterMap) {
    ch = extraCharacterMap[character[0]].charCodeAt(0);
    metrics = fontMetricsData[font][ch];
  }
  if (!metrics && mode === "text") {
    if (supportedCodepoint(ch)) {
      metrics = fontMetricsData[font][77];
    }
  }
  if (metrics) {
    return {
      depth: metrics[0],
      height: metrics[1],
      italic: metrics[2],
      skew: metrics[3],
      width: metrics[4]
    };
  }
}
var fontMetricsBySizeIndex = {};
function getGlobalMetrics(size) {
  var sizeIndex;
  if (size >= 5) {
    sizeIndex = 0;
  } else if (size >= 3) {
    sizeIndex = 1;
  } else {
    sizeIndex = 2;
  }
  if (!fontMetricsBySizeIndex[sizeIndex]) {
    var metrics = fontMetricsBySizeIndex[sizeIndex] = {
      cssEmPerMu: sigmasAndXis.quad[sizeIndex] / 18
    };
    for (var key in sigmasAndXis) {
      if (sigmasAndXis.hasOwnProperty(key)) {
        metrics[key] = sigmasAndXis[key][sizeIndex];
      }
    }
  }
  return fontMetricsBySizeIndex[sizeIndex];
}
var symbols = {
  "math": {},
  "text": {}
};
function defineSymbol(mode, font, group, replace, name2, acceptUnicodeChar) {
  symbols[mode][name2] = {
    font,
    group,
    replace
  };
  if (acceptUnicodeChar && replace) {
    symbols[mode][replace] = symbols[mode][name2];
  }
}
var math = "math";
var text = "text";
var main = "main";
var ams = "ams";
var accent = "accent-token";
var bin = "bin";
var close = "close";
var inner = "inner";
var mathord = "mathord";
var op = "op-token";
var open = "open";
var punct = "punct";
var rel = "rel";
var spacing = "spacing";
var textord = "textord";
defineSymbol(math, main, rel, "\u2261", "\\equiv", true);
defineSymbol(math, main, rel, "\u227A", "\\prec", true);
defineSymbol(math, main, rel, "\u227B", "\\succ", true);
defineSymbol(math, main, rel, "\u223C", "\\sim", true);
defineSymbol(math, main, rel, "\u22A5", "\\perp");
defineSymbol(math, main, rel, "\u2AAF", "\\preceq", true);
defineSymbol(math, main, rel, "\u2AB0", "\\succeq", true);
defineSymbol(math, main, rel, "\u2243", "\\simeq", true);
defineSymbol(math, main, rel, "\u2223", "\\mid", true);
defineSymbol(math, main, rel, "\u226A", "\\ll", true);
defineSymbol(math, main, rel, "\u226B", "\\gg", true);
defineSymbol(math, main, rel, "\u224D", "\\asymp", true);
defineSymbol(math, main, rel, "\u2225", "\\parallel");
defineSymbol(math, main, rel, "\u22C8", "\\bowtie", true);
defineSymbol(math, main, rel, "\u2323", "\\smile", true);
defineSymbol(math, main, rel, "\u2291", "\\sqsubseteq", true);
defineSymbol(math, main, rel, "\u2292", "\\sqsupseteq", true);
defineSymbol(math, main, rel, "\u2250", "\\doteq", true);
defineSymbol(math, main, rel, "\u2322", "\\frown", true);
defineSymbol(math, main, rel, "\u220B", "\\ni", true);
defineSymbol(math, main, rel, "\u221D", "\\propto", true);
defineSymbol(math, main, rel, "\u22A2", "\\vdash", true);
defineSymbol(math, main, rel, "\u22A3", "\\dashv", true);
defineSymbol(math, main, rel, "\u220B", "\\owns");
defineSymbol(math, main, punct, ".", "\\ldotp");
defineSymbol(math, main, punct, "\u22C5", "\\cdotp");
defineSymbol(math, main, punct, "\u22C5", "\xB7");
defineSymbol(text, main, textord, "\u22C5", "\xB7");
defineSymbol(math, main, textord, "#", "\\#");
defineSymbol(text, main, textord, "#", "\\#");
defineSymbol(math, main, textord, "&", "\\&");
defineSymbol(text, main, textord, "&", "\\&");
defineSymbol(math, main, textord, "\u2135", "\\aleph", true);
defineSymbol(math, main, textord, "\u2200", "\\forall", true);
defineSymbol(math, main, textord, "\u210F", "\\hbar", true);
defineSymbol(math, main, textord, "\u2203", "\\exists", true);
defineSymbol(math, main, textord, "\u2207", "\\nabla", true);
defineSymbol(math, main, textord, "\u266D", "\\flat", true);
defineSymbol(math, main, textord, "\u2113", "\\ell", true);
defineSymbol(math, main, textord, "\u266E", "\\natural", true);
defineSymbol(math, main, textord, "\u2663", "\\clubsuit", true);
defineSymbol(math, main, textord, "\u2118", "\\wp", true);
defineSymbol(math, main, textord, "\u266F", "\\sharp", true);
defineSymbol(math, main, textord, "\u2662", "\\diamondsuit", true);
defineSymbol(math, main, textord, "\u211C", "\\Re", true);
defineSymbol(math, main, textord, "\u2661", "\\heartsuit", true);
defineSymbol(math, main, textord, "\u2111", "\\Im", true);
defineSymbol(math, main, textord, "\u2660", "\\spadesuit", true);
defineSymbol(math, main, textord, "\xA7", "\\S", true);
defineSymbol(text, main, textord, "\xA7", "\\S");
defineSymbol(math, main, textord, "\xB6", "\\P", true);
defineSymbol(text, main, textord, "\xB6", "\\P");
defineSymbol(math, main, textord, "\u2020", "\\dag");
defineSymbol(text, main, textord, "\u2020", "\\dag");
defineSymbol(text, main, textord, "\u2020", "\\textdagger");
defineSymbol(math, main, textord, "\u2021", "\\ddag");
defineSymbol(text, main, textord, "\u2021", "\\ddag");
defineSymbol(text, main, textord, "\u2021", "\\textdaggerdbl");
defineSymbol(math, main, close, "\u23B1", "\\rmoustache", true);
defineSymbol(math, main, open, "\u23B0", "\\lmoustache", true);
defineSymbol(math, main, close, "\u27EF", "\\rgroup", true);
defineSymbol(math, main, open, "\u27EE", "\\lgroup", true);
defineSymbol(math, main, bin, "\u2213", "\\mp", true);
defineSymbol(math, main, bin, "\u2296", "\\ominus", true);
defineSymbol(math, main, bin, "\u228E", "\\uplus", true);
defineSymbol(math, main, bin, "\u2293", "\\sqcap", true);
defineSymbol(math, main, bin, "\u2217", "\\ast");
defineSymbol(math, main, bin, "\u2294", "\\sqcup", true);
defineSymbol(math, main, bin, "\u25EF", "\\bigcirc", true);
defineSymbol(math, main, bin, "\u2219", "\\bullet", true);
defineSymbol(math, main, bin, "\u2021", "\\ddagger");
defineSymbol(math, main, bin, "\u2240", "\\wr", true);
defineSymbol(math, main, bin, "\u2A3F", "\\amalg");
defineSymbol(math, main, bin, "&", "\\And");
defineSymbol(math, main, rel, "\u27F5", "\\longleftarrow", true);
defineSymbol(math, main, rel, "\u21D0", "\\Leftarrow", true);
defineSymbol(math, main, rel, "\u27F8", "\\Longleftarrow", true);
defineSymbol(math, main, rel, "\u27F6", "\\longrightarrow", true);
defineSymbol(math, main, rel, "\u21D2", "\\Rightarrow", true);
defineSymbol(math, main, rel, "\u27F9", "\\Longrightarrow", true);
defineSymbol(math, main, rel, "\u2194", "\\leftrightarrow", true);
defineSymbol(math, main, rel, "\u27F7", "\\longleftrightarrow", true);
defineSymbol(math, main, rel, "\u21D4", "\\Leftrightarrow", true);
defineSymbol(math, main, rel, "\u27FA", "\\Longleftrightarrow", true);
defineSymbol(math, main, rel, "\u21A6", "\\mapsto", true);
defineSymbol(math, main, rel, "\u27FC", "\\longmapsto", true);
defineSymbol(math, main, rel, "\u2197", "\\nearrow", true);
defineSymbol(math, main, rel, "\u21A9", "\\hookleftarrow", true);
defineSymbol(math, main, rel, "\u21AA", "\\hookrightarrow", true);
defineSymbol(math, main, rel, "\u2198", "\\searrow", true);
defineSymbol(math, main, rel, "\u21BC", "\\leftharpoonup", true);
defineSymbol(math, main, rel, "\u21C0", "\\rightharpoonup", true);
defineSymbol(math, main, rel, "\u2199", "\\swarrow", true);
defineSymbol(math, main, rel, "\u21BD", "\\leftharpoondown", true);
defineSymbol(math, main, rel, "\u21C1", "\\rightharpoondown", true);
defineSymbol(math, main, rel, "\u2196", "\\nwarrow", true);
defineSymbol(math, main, rel, "\u21CC", "\\rightleftharpoons", true);
defineSymbol(math, ams, rel, "\u226E", "\\nless", true);
defineSymbol(math, ams, rel, "\uE010", "\\@nleqslant");
defineSymbol(math, ams, rel, "\uE011", "\\@nleqq");
defineSymbol(math, ams, rel, "\u2A87", "\\lneq", true);
defineSymbol(math, ams, rel, "\u2268", "\\lneqq", true);
defineSymbol(math, ams, rel, "\uE00C", "\\@lvertneqq");
defineSymbol(math, ams, rel, "\u22E6", "\\lnsim", true);
defineSymbol(math, ams, rel, "\u2A89", "\\lnapprox", true);
defineSymbol(math, ams, rel, "\u2280", "\\nprec", true);
defineSymbol(math, ams, rel, "\u22E0", "\\npreceq", true);
defineSymbol(math, ams, rel, "\u22E8", "\\precnsim", true);
defineSymbol(math, ams, rel, "\u2AB9", "\\precnapprox", true);
defineSymbol(math, ams, rel, "\u2241", "\\nsim", true);
defineSymbol(math, ams, rel, "\uE006", "\\@nshortmid");
defineSymbol(math, ams, rel, "\u2224", "\\nmid", true);
defineSymbol(math, ams, rel, "\u22AC", "\\nvdash", true);
defineSymbol(math, ams, rel, "\u22AD", "\\nvDash", true);
defineSymbol(math, ams, rel, "\u22EA", "\\ntriangleleft");
defineSymbol(math, ams, rel, "\u22EC", "\\ntrianglelefteq", true);
defineSymbol(math, ams, rel, "\u228A", "\\subsetneq", true);
defineSymbol(math, ams, rel, "\uE01A", "\\@varsubsetneq");
defineSymbol(math, ams, rel, "\u2ACB", "\\subsetneqq", true);
defineSymbol(math, ams, rel, "\uE017", "\\@varsubsetneqq");
defineSymbol(math, ams, rel, "\u226F", "\\ngtr", true);
defineSymbol(math, ams, rel, "\uE00F", "\\@ngeqslant");
defineSymbol(math, ams, rel, "\uE00E", "\\@ngeqq");
defineSymbol(math, ams, rel, "\u2A88", "\\gneq", true);
defineSymbol(math, ams, rel, "\u2269", "\\gneqq", true);
defineSymbol(math, ams, rel, "\uE00D", "\\@gvertneqq");
defineSymbol(math, ams, rel, "\u22E7", "\\gnsim", true);
defineSymbol(math, ams, rel, "\u2A8A", "\\gnapprox", true);
defineSymbol(math, ams, rel, "\u2281", "\\nsucc", true);
defineSymbol(math, ams, rel, "\u22E1", "\\nsucceq", true);
defineSymbol(math, ams, rel, "\u22E9", "\\succnsim", true);
defineSymbol(math, ams, rel, "\u2ABA", "\\succnapprox", true);
defineSymbol(math, ams, rel, "\u2246", "\\ncong", true);
defineSymbol(math, ams, rel, "\uE007", "\\@nshortparallel");
defineSymbol(math, ams, rel, "\u2226", "\\nparallel", true);
defineSymbol(math, ams, rel, "\u22AF", "\\nVDash", true);
defineSymbol(math, ams, rel, "\u22EB", "\\ntriangleright");
defineSymbol(math, ams, rel, "\u22ED", "\\ntrianglerighteq", true);
defineSymbol(math, ams, rel, "\uE018", "\\@nsupseteqq");
defineSymbol(math, ams, rel, "\u228B", "\\supsetneq", true);
defineSymbol(math, ams, rel, "\uE01B", "\\@varsupsetneq");
defineSymbol(math, ams, rel, "\u2ACC", "\\supsetneqq", true);
defineSymbol(math, ams, rel, "\uE019", "\\@varsupsetneqq");
defineSymbol(math, ams, rel, "\u22AE", "\\nVdash", true);
defineSymbol(math, ams, rel, "\u2AB5", "\\precneqq", true);
defineSymbol(math, ams, rel, "\u2AB6", "\\succneqq", true);
defineSymbol(math, ams, rel, "\uE016", "\\@nsubseteqq");
defineSymbol(math, ams, bin, "\u22B4", "\\unlhd");
defineSymbol(math, ams, bin, "\u22B5", "\\unrhd");
defineSymbol(math, ams, rel, "\u219A", "\\nleftarrow", true);
defineSymbol(math, ams, rel, "\u219B", "\\nrightarrow", true);
defineSymbol(math, ams, rel, "\u21CD", "\\nLeftarrow", true);
defineSymbol(math, ams, rel, "\u21CF", "\\nRightarrow", true);
defineSymbol(math, ams, rel, "\u21AE", "\\nleftrightarrow", true);
defineSymbol(math, ams, rel, "\u21CE", "\\nLeftrightarrow", true);
defineSymbol(math, ams, rel, "\u25B3", "\\vartriangle");
defineSymbol(math, ams, textord, "\u210F", "\\hslash");
defineSymbol(math, ams, textord, "\u25BD", "\\triangledown");
defineSymbol(math, ams, textord, "\u25CA", "\\lozenge");
defineSymbol(math, ams, textord, "\u24C8", "\\circledS");
defineSymbol(math, ams, textord, "\xAE", "\\circledR");
defineSymbol(text, ams, textord, "\xAE", "\\circledR");
defineSymbol(math, ams, textord, "\u2221", "\\measuredangle", true);
defineSymbol(math, ams, textord, "\u2204", "\\nexists");
defineSymbol(math, ams, textord, "\u2127", "\\mho");
defineSymbol(math, ams, textord, "\u2132", "\\Finv", true);
defineSymbol(math, ams, textord, "\u2141", "\\Game", true);
defineSymbol(math, ams, textord, "\u2035", "\\backprime");
defineSymbol(math, ams, textord, "\u25B2", "\\blacktriangle");
defineSymbol(math, ams, textord, "\u25BC", "\\blacktriangledown");
defineSymbol(math, ams, textord, "\u25A0", "\\blacksquare");
defineSymbol(math, ams, textord, "\u29EB", "\\blacklozenge");
defineSymbol(math, ams, textord, "\u2605", "\\bigstar");
defineSymbol(math, ams, textord, "\u2222", "\\sphericalangle", true);
defineSymbol(math, ams, textord, "\u2201", "\\complement", true);
defineSymbol(math, ams, textord, "\xF0", "\\eth", true);
defineSymbol(text, main, textord, "\xF0", "\xF0");
defineSymbol(math, ams, textord, "\u2571", "\\diagup");
defineSymbol(math, ams, textord, "\u2572", "\\diagdown");
defineSymbol(math, ams, textord, "\u25A1", "\\square");
defineSymbol(math, ams, textord, "\u25A1", "\\Box");
defineSymbol(math, ams, textord, "\u25CA", "\\Diamond");
defineSymbol(math, ams, textord, "\xA5", "\\yen", true);
defineSymbol(text, ams, textord, "\xA5", "\\yen", true);
defineSymbol(math, ams, textord, "\u2713", "\\checkmark", true);
defineSymbol(text, ams, textord, "\u2713", "\\checkmark");
defineSymbol(math, ams, textord, "\u2136", "\\beth", true);
defineSymbol(math, ams, textord, "\u2138", "\\daleth", true);
defineSymbol(math, ams, textord, "\u2137", "\\gimel", true);
defineSymbol(math, ams, textord, "\u03DD", "\\digamma", true);
defineSymbol(math, ams, textord, "\u03F0", "\\varkappa");
defineSymbol(math, ams, open, "\u250C", "\\@ulcorner", true);
defineSymbol(math, ams, close, "\u2510", "\\@urcorner", true);
defineSymbol(math, ams, open, "\u2514", "\\@llcorner", true);
defineSymbol(math, ams, close, "\u2518", "\\@lrcorner", true);
defineSymbol(math, ams, rel, "\u2266", "\\leqq", true);
defineSymbol(math, ams, rel, "\u2A7D", "\\leqslant", true);
defineSymbol(math, ams, rel, "\u2A95", "\\eqslantless", true);
defineSymbol(math, ams, rel, "\u2272", "\\lesssim", true);
defineSymbol(math, ams, rel, "\u2A85", "\\lessapprox", true);
defineSymbol(math, ams, rel, "\u224A", "\\approxeq", true);
defineSymbol(math, ams, bin, "\u22D6", "\\lessdot");
defineSymbol(math, ams, rel, "\u22D8", "\\lll", true);
defineSymbol(math, ams, rel, "\u2276", "\\lessgtr", true);
defineSymbol(math, ams, rel, "\u22DA", "\\lesseqgtr", true);
defineSymbol(math, ams, rel, "\u2A8B", "\\lesseqqgtr", true);
defineSymbol(math, ams, rel, "\u2251", "\\doteqdot");
defineSymbol(math, ams, rel, "\u2253", "\\risingdotseq", true);
defineSymbol(math, ams, rel, "\u2252", "\\fallingdotseq", true);
defineSymbol(math, ams, rel, "\u223D", "\\backsim", true);
defineSymbol(math, ams, rel, "\u22CD", "\\backsimeq", true);
defineSymbol(math, ams, rel, "\u2AC5", "\\subseteqq", true);
defineSymbol(math, ams, rel, "\u22D0", "\\Subset", true);
defineSymbol(math, ams, rel, "\u228F", "\\sqsubset", true);
defineSymbol(math, ams, rel, "\u227C", "\\preccurlyeq", true);
defineSymbol(math, ams, rel, "\u22DE", "\\curlyeqprec", true);
defineSymbol(math, ams, rel, "\u227E", "\\precsim", true);
defineSymbol(math, ams, rel, "\u2AB7", "\\precapprox", true);
defineSymbol(math, ams, rel, "\u22B2", "\\vartriangleleft");
defineSymbol(math, ams, rel, "\u22B4", "\\trianglelefteq");
defineSymbol(math, ams, rel, "\u22A8", "\\vDash", true);
defineSymbol(math, ams, rel, "\u22AA", "\\Vvdash", true);
defineSymbol(math, ams, rel, "\u2323", "\\smallsmile");
defineSymbol(math, ams, rel, "\u2322", "\\smallfrown");
defineSymbol(math, ams, rel, "\u224F", "\\bumpeq", true);
defineSymbol(math, ams, rel, "\u224E", "\\Bumpeq", true);
defineSymbol(math, ams, rel, "\u2267", "\\geqq", true);
defineSymbol(math, ams, rel, "\u2A7E", "\\geqslant", true);
defineSymbol(math, ams, rel, "\u2A96", "\\eqslantgtr", true);
defineSymbol(math, ams, rel, "\u2273", "\\gtrsim", true);
defineSymbol(math, ams, rel, "\u2A86", "\\gtrapprox", true);
defineSymbol(math, ams, bin, "\u22D7", "\\gtrdot");
defineSymbol(math, ams, rel, "\u22D9", "\\ggg", true);
defineSymbol(math, ams, rel, "\u2277", "\\gtrless", true);
defineSymbol(math, ams, rel, "\u22DB", "\\gtreqless", true);
defineSymbol(math, ams, rel, "\u2A8C", "\\gtreqqless", true);
defineSymbol(math, ams, rel, "\u2256", "\\eqcirc", true);
defineSymbol(math, ams, rel, "\u2257", "\\circeq", true);
defineSymbol(math, ams, rel, "\u225C", "\\triangleq", true);
defineSymbol(math, ams, rel, "\u223C", "\\thicksim");
defineSymbol(math, ams, rel, "\u2248", "\\thickapprox");
defineSymbol(math, ams, rel, "\u2AC6", "\\supseteqq", true);
defineSymbol(math, ams, rel, "\u22D1", "\\Supset", true);
defineSymbol(math, ams, rel, "\u2290", "\\sqsupset", true);
defineSymbol(math, ams, rel, "\u227D", "\\succcurlyeq", true);
defineSymbol(math, ams, rel, "\u22DF", "\\curlyeqsucc", true);
defineSymbol(math, ams, rel, "\u227F", "\\succsim", true);
defineSymbol(math, ams, rel, "\u2AB8", "\\succapprox", true);
defineSymbol(math, ams, rel, "\u22B3", "\\vartriangleright");
defineSymbol(math, ams, rel, "\u22B5", "\\trianglerighteq");
defineSymbol(math, ams, rel, "\u22A9", "\\Vdash", true);
defineSymbol(math, ams, rel, "\u2223", "\\shortmid");
defineSymbol(math, ams, rel, "\u2225", "\\shortparallel");
defineSymbol(math, ams, rel, "\u226C", "\\between", true);
defineSymbol(math, ams, rel, "\u22D4", "\\pitchfork", true);
defineSymbol(math, ams, rel, "\u221D", "\\varpropto");
defineSymbol(math, ams, rel, "\u25C0", "\\blacktriangleleft");
defineSymbol(math, ams, rel, "\u2234", "\\therefore", true);
defineSymbol(math, ams, rel, "\u220D", "\\backepsilon");
defineSymbol(math, ams, rel, "\u25B6", "\\blacktriangleright");
defineSymbol(math, ams, rel, "\u2235", "\\because", true);
defineSymbol(math, ams, rel, "\u22D8", "\\llless");
defineSymbol(math, ams, rel, "\u22D9", "\\gggtr");
defineSymbol(math, ams, bin, "\u22B2", "\\lhd");
defineSymbol(math, ams, bin, "\u22B3", "\\rhd");
defineSymbol(math, ams, rel, "\u2242", "\\eqsim", true);
defineSymbol(math, main, rel, "\u22C8", "\\Join");
defineSymbol(math, ams, rel, "\u2251", "\\Doteq", true);
defineSymbol(math, ams, bin, "\u2214", "\\dotplus", true);
defineSymbol(math, ams, bin, "\u2216", "\\smallsetminus");
defineSymbol(math, ams, bin, "\u22D2", "\\Cap", true);
defineSymbol(math, ams, bin, "\u22D3", "\\Cup", true);
defineSymbol(math, ams, bin, "\u2A5E", "\\doublebarwedge", true);
defineSymbol(math, ams, bin, "\u229F", "\\boxminus", true);
defineSymbol(math, ams, bin, "\u229E", "\\boxplus", true);
defineSymbol(math, ams, bin, "\u22C7", "\\divideontimes", true);
defineSymbol(math, ams, bin, "\u22C9", "\\ltimes", true);
defineSymbol(math, ams, bin, "\u22CA", "\\rtimes", true);
defineSymbol(math, ams, bin, "\u22CB", "\\leftthreetimes", true);
defineSymbol(math, ams, bin, "\u22CC", "\\rightthreetimes", true);
defineSymbol(math, ams, bin, "\u22CF", "\\curlywedge", true);
defineSymbol(math, ams, bin, "\u22CE", "\\curlyvee", true);
defineSymbol(math, ams, bin, "\u229D", "\\circleddash", true);
defineSymbol(math, ams, bin, "\u229B", "\\circledast", true);
defineSymbol(math, ams, bin, "\u22C5", "\\centerdot");
defineSymbol(math, ams, bin, "\u22BA", "\\intercal", true);
defineSymbol(math, ams, bin, "\u22D2", "\\doublecap");
defineSymbol(math, ams, bin, "\u22D3", "\\doublecup");
defineSymbol(math, ams, bin, "\u22A0", "\\boxtimes", true);
defineSymbol(math, ams, rel, "\u21E2", "\\dashrightarrow", true);
defineSymbol(math, ams, rel, "\u21E0", "\\dashleftarrow", true);
defineSymbol(math, ams, rel, "\u21C7", "\\leftleftarrows", true);
defineSymbol(math, ams, rel, "\u21C6", "\\leftrightarrows", true);
defineSymbol(math, ams, rel, "\u21DA", "\\Lleftarrow", true);
defineSymbol(math, ams, rel, "\u219E", "\\twoheadleftarrow", true);
defineSymbol(math, ams, rel, "\u21A2", "\\leftarrowtail", true);
defineSymbol(math, ams, rel, "\u21AB", "\\looparrowleft", true);
defineSymbol(math, ams, rel, "\u21CB", "\\leftrightharpoons", true);
defineSymbol(math, ams, rel, "\u21B6", "\\curvearrowleft", true);
defineSymbol(math, ams, rel, "\u21BA", "\\circlearrowleft", true);
defineSymbol(math, ams, rel, "\u21B0", "\\Lsh", true);
defineSymbol(math, ams, rel, "\u21C8", "\\upuparrows", true);
defineSymbol(math, ams, rel, "\u21BF", "\\upharpoonleft", true);
defineSymbol(math, ams, rel, "\u21C3", "\\downharpoonleft", true);
defineSymbol(math, main, rel, "\u22B6", "\\origof", true);
defineSymbol(math, main, rel, "\u22B7", "\\imageof", true);
defineSymbol(math, ams, rel, "\u22B8", "\\multimap", true);
defineSymbol(math, ams, rel, "\u21AD", "\\leftrightsquigarrow", true);
defineSymbol(math, ams, rel, "\u21C9", "\\rightrightarrows", true);
defineSymbol(math, ams, rel, "\u21C4", "\\rightleftarrows", true);
defineSymbol(math, ams, rel, "\u21A0", "\\twoheadrightarrow", true);
defineSymbol(math, ams, rel, "\u21A3", "\\rightarrowtail", true);
defineSymbol(math, ams, rel, "\u21AC", "\\looparrowright", true);
defineSymbol(math, ams, rel, "\u21B7", "\\curvearrowright", true);
defineSymbol(math, ams, rel, "\u21BB", "\\circlearrowright", true);
defineSymbol(math, ams, rel, "\u21B1", "\\Rsh", true);
defineSymbol(math, ams, rel, "\u21CA", "\\downdownarrows", true);
defineSymbol(math, ams, rel, "\u21BE", "\\upharpoonright", true);
defineSymbol(math, ams, rel, "\u21C2", "\\downharpoonright", true);
defineSymbol(math, ams, rel, "\u21DD", "\\rightsquigarrow", true);
defineSymbol(math, ams, rel, "\u21DD", "\\leadsto");
defineSymbol(math, ams, rel, "\u21DB", "\\Rrightarrow", true);
defineSymbol(math, ams, rel, "\u21BE", "\\restriction");
defineSymbol(math, main, textord, "\u2018", "`");
defineSymbol(math, main, textord, "$", "\\$");
defineSymbol(text, main, textord, "$", "\\$");
defineSymbol(text, main, textord, "$", "\\textdollar");
defineSymbol(math, main, textord, "%", "\\%");
defineSymbol(text, main, textord, "%", "\\%");
defineSymbol(math, main, textord, "_", "\\_");
defineSymbol(text, main, textord, "_", "\\_");
defineSymbol(text, main, textord, "_", "\\textunderscore");
defineSymbol(math, main, textord, "\u2220", "\\angle", true);
defineSymbol(math, main, textord, "\u221E", "\\infty", true);
defineSymbol(math, main, textord, "\u2032", "\\prime");
defineSymbol(math, main, textord, "\u25B3", "\\triangle");
defineSymbol(math, main, textord, "\u0393", "\\Gamma", true);
defineSymbol(math, main, textord, "\u0394", "\\Delta", true);
defineSymbol(math, main, textord, "\u0398", "\\Theta", true);
defineSymbol(math, main, textord, "\u039B", "\\Lambda", true);
defineSymbol(math, main, textord, "\u039E", "\\Xi", true);
defineSymbol(math, main, textord, "\u03A0", "\\Pi", true);
defineSymbol(math, main, textord, "\u03A3", "\\Sigma", true);
defineSymbol(math, main, textord, "\u03A5", "\\Upsilon", true);
defineSymbol(math, main, textord, "\u03A6", "\\Phi", true);
defineSymbol(math, main, textord, "\u03A8", "\\Psi", true);
defineSymbol(math, main, textord, "\u03A9", "\\Omega", true);
defineSymbol(math, main, textord, "A", "\u0391");
defineSymbol(math, main, textord, "B", "\u0392");
defineSymbol(math, main, textord, "E", "\u0395");
defineSymbol(math, main, textord, "Z", "\u0396");
defineSymbol(math, main, textord, "H", "\u0397");
defineSymbol(math, main, textord, "I", "\u0399");
defineSymbol(math, main, textord, "K", "\u039A");
defineSymbol(math, main, textord, "M", "\u039C");
defineSymbol(math, main, textord, "N", "\u039D");
defineSymbol(math, main, textord, "O", "\u039F");
defineSymbol(math, main, textord, "P", "\u03A1");
defineSymbol(math, main, textord, "T", "\u03A4");
defineSymbol(math, main, textord, "X", "\u03A7");
defineSymbol(math, main, textord, "\xAC", "\\neg", true);
defineSymbol(math, main, textord, "\xAC", "\\lnot");
defineSymbol(math, main, textord, "\u22A4", "\\top");
defineSymbol(math, main, textord, "\u22A5", "\\bot");
defineSymbol(math, main, textord, "\u2205", "\\emptyset");
defineSymbol(math, ams, textord, "\u2205", "\\varnothing");
defineSymbol(math, main, mathord, "\u03B1", "\\alpha", true);
defineSymbol(math, main, mathord, "\u03B2", "\\beta", true);
defineSymbol(math, main, mathord, "\u03B3", "\\gamma", true);
defineSymbol(math, main, mathord, "\u03B4", "\\delta", true);
defineSymbol(math, main, mathord, "\u03F5", "\\epsilon", true);
defineSymbol(math, main, mathord, "\u03B6", "\\zeta", true);
defineSymbol(math, main, mathord, "\u03B7", "\\eta", true);
defineSymbol(math, main, mathord, "\u03B8", "\\theta", true);
defineSymbol(math, main, mathord, "\u03B9", "\\iota", true);
defineSymbol(math, main, mathord, "\u03BA", "\\kappa", true);
defineSymbol(math, main, mathord, "\u03BB", "\\lambda", true);
defineSymbol(math, main, mathord, "\u03BC", "\\mu", true);
defineSymbol(math, main, mathord, "\u03BD", "\\nu", true);
defineSymbol(math, main, mathord, "\u03BE", "\\xi", true);
defineSymbol(math, main, mathord, "\u03BF", "\\omicron", true);
defineSymbol(math, main, mathord, "\u03C0", "\\pi", true);
defineSymbol(math, main, mathord, "\u03C1", "\\rho", true);
defineSymbol(math, main, mathord, "\u03C3", "\\sigma", true);
defineSymbol(math, main, mathord, "\u03C4", "\\tau", true);
defineSymbol(math, main, mathord, "\u03C5", "\\upsilon", true);
defineSymbol(math, main, mathord, "\u03D5", "\\phi", true);
defineSymbol(math, main, mathord, "\u03C7", "\\chi", true);
defineSymbol(math, main, mathord, "\u03C8", "\\psi", true);
defineSymbol(math, main, mathord, "\u03C9", "\\omega", true);
defineSymbol(math, main, mathord, "\u03B5", "\\varepsilon", true);
defineSymbol(math, main, mathord, "\u03D1", "\\vartheta", true);
defineSymbol(math, main, mathord, "\u03D6", "\\varpi", true);
defineSymbol(math, main, mathord, "\u03F1", "\\varrho", true);
defineSymbol(math, main, mathord, "\u03C2", "\\varsigma", true);
defineSymbol(math, main, mathord, "\u03C6", "\\varphi", true);
defineSymbol(math, main, bin, "\u2217", "*", true);
defineSymbol(math, main, bin, "+", "+");
defineSymbol(math, main, bin, "\u2212", "-", true);
defineSymbol(math, main, bin, "\u22C5", "\\cdot", true);
defineSymbol(math, main, bin, "\u2218", "\\circ", true);
defineSymbol(math, main, bin, "\xF7", "\\div", true);
defineSymbol(math, main, bin, "\xB1", "\\pm", true);
defineSymbol(math, main, bin, "\xD7", "\\times", true);
defineSymbol(math, main, bin, "\u2229", "\\cap", true);
defineSymbol(math, main, bin, "\u222A", "\\cup", true);
defineSymbol(math, main, bin, "\u2216", "\\setminus", true);
defineSymbol(math, main, bin, "\u2227", "\\land");
defineSymbol(math, main, bin, "\u2228", "\\lor");
defineSymbol(math, main, bin, "\u2227", "\\wedge", true);
defineSymbol(math, main, bin, "\u2228", "\\vee", true);
defineSymbol(math, main, textord, "\u221A", "\\surd");
defineSymbol(math, main, open, "\u27E8", "\\langle", true);
defineSymbol(math, main, open, "\u2223", "\\lvert");
defineSymbol(math, main, open, "\u2225", "\\lVert");
defineSymbol(math, main, close, "?", "?");
defineSymbol(math, main, close, "!", "!");
defineSymbol(math, main, close, "\u27E9", "\\rangle", true);
defineSymbol(math, main, close, "\u2223", "\\rvert");
defineSymbol(math, main, close, "\u2225", "\\rVert");
defineSymbol(math, main, rel, "=", "=");
defineSymbol(math, main, rel, ":", ":");
defineSymbol(math, main, rel, "\u2248", "\\approx", true);
defineSymbol(math, main, rel, "\u2245", "\\cong", true);
defineSymbol(math, main, rel, "\u2265", "\\ge");
defineSymbol(math, main, rel, "\u2265", "\\geq", true);
defineSymbol(math, main, rel, "\u2190", "\\gets");
defineSymbol(math, main, rel, ">", "\\gt", true);
defineSymbol(math, main, rel, "\u2208", "\\in", true);
defineSymbol(math, main, rel, "\uE020", "\\@not");
defineSymbol(math, main, rel, "\u2282", "\\subset", true);
defineSymbol(math, main, rel, "\u2283", "\\supset", true);
defineSymbol(math, main, rel, "\u2286", "\\subseteq", true);
defineSymbol(math, main, rel, "\u2287", "\\supseteq", true);
defineSymbol(math, ams, rel, "\u2288", "\\nsubseteq", true);
defineSymbol(math, ams, rel, "\u2289", "\\nsupseteq", true);
defineSymbol(math, main, rel, "\u22A8", "\\models");
defineSymbol(math, main, rel, "\u2190", "\\leftarrow", true);
defineSymbol(math, main, rel, "\u2264", "\\le");
defineSymbol(math, main, rel, "\u2264", "\\leq", true);
defineSymbol(math, main, rel, "<", "\\lt", true);
defineSymbol(math, main, rel, "\u2192", "\\rightarrow", true);
defineSymbol(math, main, rel, "\u2192", "\\to");
defineSymbol(math, ams, rel, "\u2271", "\\ngeq", true);
defineSymbol(math, ams, rel, "\u2270", "\\nleq", true);
defineSymbol(math, main, spacing, "\xA0", "\\ ");
defineSymbol(math, main, spacing, "\xA0", "\\space");
defineSymbol(math, main, spacing, "\xA0", "\\nobreakspace");
defineSymbol(text, main, spacing, "\xA0", "\\ ");
defineSymbol(text, main, spacing, "\xA0", " ");
defineSymbol(text, main, spacing, "\xA0", "\\space");
defineSymbol(text, main, spacing, "\xA0", "\\nobreakspace");
defineSymbol(math, main, spacing, "", "\\nobreak");
defineSymbol(math, main, spacing, "", "\\allowbreak");
defineSymbol(math, main, punct, ",", ",");
defineSymbol(math, main, punct, ";", ";");
defineSymbol(math, ams, bin, "\u22BC", "\\barwedge", true);
defineSymbol(math, ams, bin, "\u22BB", "\\veebar", true);
defineSymbol(math, main, bin, "\u2299", "\\odot", true);
defineSymbol(math, main, bin, "\u2295", "\\oplus", true);
defineSymbol(math, main, bin, "\u2297", "\\otimes", true);
defineSymbol(math, main, textord, "\u2202", "\\partial", true);
defineSymbol(math, main, bin, "\u2298", "\\oslash", true);
defineSymbol(math, ams, bin, "\u229A", "\\circledcirc", true);
defineSymbol(math, ams, bin, "\u22A1", "\\boxdot", true);
defineSymbol(math, main, bin, "\u25B3", "\\bigtriangleup");
defineSymbol(math, main, bin, "\u25BD", "\\bigtriangledown");
defineSymbol(math, main, bin, "\u2020", "\\dagger");
defineSymbol(math, main, bin, "\u22C4", "\\diamond");
defineSymbol(math, main, bin, "\u22C6", "\\star");
defineSymbol(math, main, bin, "\u25C3", "\\triangleleft");
defineSymbol(math, main, bin, "\u25B9", "\\triangleright");
defineSymbol(math, main, open, "{", "\\{");
defineSymbol(text, main, textord, "{", "\\{");
defineSymbol(text, main, textord, "{", "\\textbraceleft");
defineSymbol(math, main, close, "}", "\\}");
defineSymbol(text, main, textord, "}", "\\}");
defineSymbol(text, main, textord, "}", "\\textbraceright");
defineSymbol(math, main, open, "{", "\\lbrace");
defineSymbol(math, main, close, "}", "\\rbrace");
defineSymbol(math, main, open, "[", "\\lbrack", true);
defineSymbol(text, main, textord, "[", "\\lbrack", true);
defineSymbol(math, main, close, "]", "\\rbrack", true);
defineSymbol(text, main, textord, "]", "\\rbrack", true);
defineSymbol(math, main, open, "(", "\\lparen", true);
defineSymbol(math, main, close, ")", "\\rparen", true);
defineSymbol(text, main, textord, "<", "\\textless", true);
defineSymbol(text, main, textord, ">", "\\textgreater", true);
defineSymbol(math, main, open, "\u230A", "\\lfloor", true);
defineSymbol(math, main, close, "\u230B", "\\rfloor", true);
defineSymbol(math, main, open, "\u2308", "\\lceil", true);
defineSymbol(math, main, close, "\u2309", "\\rceil", true);
defineSymbol(math, main, textord, "\\", "\\backslash");
defineSymbol(math, main, textord, "\u2223", "|");
defineSymbol(math, main, textord, "\u2223", "\\vert");
defineSymbol(text, main, textord, "|", "\\textbar", true);
defineSymbol(math, main, textord, "\u2225", "\\|");
defineSymbol(math, main, textord, "\u2225", "\\Vert");
defineSymbol(text, main, textord, "\u2225", "\\textbardbl");
defineSymbol(text, main, textord, "~", "\\textasciitilde");
defineSymbol(text, main, textord, "\\", "\\textbackslash");
defineSymbol(text, main, textord, "^", "\\textasciicircum");
defineSymbol(math, main, rel, "\u2191", "\\uparrow", true);
defineSymbol(math, main, rel, "\u21D1", "\\Uparrow", true);
defineSymbol(math, main, rel, "\u2193", "\\downarrow", true);
defineSymbol(math, main, rel, "\u21D3", "\\Downarrow", true);
defineSymbol(math, main, rel, "\u2195", "\\updownarrow", true);
defineSymbol(math, main, rel, "\u21D5", "\\Updownarrow", true);
defineSymbol(math, main, op, "\u2210", "\\coprod");
defineSymbol(math, main, op, "\u22C1", "\\bigvee");
defineSymbol(math, main, op, "\u22C0", "\\bigwedge");
defineSymbol(math, main, op, "\u2A04", "\\biguplus");
defineSymbol(math, main, op, "\u22C2", "\\bigcap");
defineSymbol(math, main, op, "\u22C3", "\\bigcup");
defineSymbol(math, main, op, "\u222B", "\\int");
defineSymbol(math, main, op, "\u222B", "\\intop");
defineSymbol(math, main, op, "\u222C", "\\iint");
defineSymbol(math, main, op, "\u222D", "\\iiint");
defineSymbol(math, main, op, "\u220F", "\\prod");
defineSymbol(math, main, op, "\u2211", "\\sum");
defineSymbol(math, main, op, "\u2A02", "\\bigotimes");
defineSymbol(math, main, op, "\u2A01", "\\bigoplus");
defineSymbol(math, main, op, "\u2A00", "\\bigodot");
defineSymbol(math, main, op, "\u222E", "\\oint");
defineSymbol(math, main, op, "\u222F", "\\oiint");
defineSymbol(math, main, op, "\u2230", "\\oiiint");
defineSymbol(math, main, op, "\u2A06", "\\bigsqcup");
defineSymbol(math, main, op, "\u222B", "\\smallint");
defineSymbol(text, main, inner, "\u2026", "\\textellipsis");
defineSymbol(math, main, inner, "\u2026", "\\mathellipsis");
defineSymbol(text, main, inner, "\u2026", "\\ldots", true);
defineSymbol(math, main, inner, "\u2026", "\\ldots", true);
defineSymbol(math, main, inner, "\u22EF", "\\@cdots", true);
defineSymbol(math, main, inner, "\u22F1", "\\ddots", true);
defineSymbol(math, main, textord, "\u22EE", "\\varvdots");
defineSymbol(text, main, textord, "\u22EE", "\\varvdots");
defineSymbol(math, main, accent, "\u02CA", "\\acute");
defineSymbol(math, main, accent, "\u02CB", "\\grave");
defineSymbol(math, main, accent, "\xA8", "\\ddot");
defineSymbol(math, main, accent, "~", "\\tilde");
defineSymbol(math, main, accent, "\u02C9", "\\bar");
defineSymbol(math, main, accent, "\u02D8", "\\breve");
defineSymbol(math, main, accent, "\u02C7", "\\check");
defineSymbol(math, main, accent, "^", "\\hat");
defineSymbol(math, main, accent, "\u20D7", "\\vec");
defineSymbol(math, main, accent, "\u02D9", "\\dot");
defineSymbol(math, main, accent, "\u02DA", "\\mathring");
defineSymbol(math, main, mathord, "\uE131", "\\@imath");
defineSymbol(math, main, mathord, "\uE237", "\\@jmath");
defineSymbol(math, main, textord, "\u0131", "\u0131");
defineSymbol(math, main, textord, "\u0237", "\u0237");
defineSymbol(text, main, textord, "\u0131", "\\i", true);
defineSymbol(text, main, textord, "\u0237", "\\j", true);
defineSymbol(text, main, textord, "\xDF", "\\ss", true);
defineSymbol(text, main, textord, "\xE6", "\\ae", true);
defineSymbol(text, main, textord, "\u0153", "\\oe", true);
defineSymbol(text, main, textord, "\xF8", "\\o", true);
defineSymbol(text, main, textord, "\xC6", "\\AE", true);
defineSymbol(text, main, textord, "\u0152", "\\OE", true);
defineSymbol(text, main, textord, "\xD8", "\\O", true);
defineSymbol(text, main, accent, "\u02CA", "\\'");
defineSymbol(text, main, accent, "\u02CB", "\\`");
defineSymbol(text, main, accent, "\u02C6", "\\^");
defineSymbol(text, main, accent, "\u02DC", "\\~");
defineSymbol(text, main, accent, "\u02C9", "\\=");
defineSymbol(text, main, accent, "\u02D8", "\\u");
defineSymbol(text, main, accent, "\u02D9", "\\.");
defineSymbol(text, main, accent, "\xB8", "\\c");
defineSymbol(text, main, accent, "\u02DA", "\\r");
defineSymbol(text, main, accent, "\u02C7", "\\v");
defineSymbol(text, main, accent, "\xA8", '\\"');
defineSymbol(text, main, accent, "\u02DD", "\\H");
defineSymbol(text, main, accent, "\u25EF", "\\textcircled");
var ligatures = {
  "--": true,
  "---": true,
  "``": true,
  "''": true
};
defineSymbol(text, main, textord, "\u2013", "--", true);
defineSymbol(text, main, textord, "\u2013", "\\textendash");
defineSymbol(text, main, textord, "\u2014", "---", true);
defineSymbol(text, main, textord, "\u2014", "\\textemdash");
defineSymbol(text, main, textord, "\u2018", "`", true);
defineSymbol(text, main, textord, "\u2018", "\\textquoteleft");
defineSymbol(text, main, textord, "\u2019", "'", true);
defineSymbol(text, main, textord, "\u2019", "\\textquoteright");
defineSymbol(text, main, textord, "\u201C", "``", true);
defineSymbol(text, main, textord, "\u201C", "\\textquotedblleft");
defineSymbol(text, main, textord, "\u201D", "''", true);
defineSymbol(text, main, textord, "\u201D", "\\textquotedblright");
defineSymbol(math, main, textord, "\xB0", "\\degree", true);
defineSymbol(text, main, textord, "\xB0", "\\degree");
defineSymbol(text, main, textord, "\xB0", "\\textdegree", true);
defineSymbol(math, main, textord, "\xA3", "\\pounds");
defineSymbol(math, main, textord, "\xA3", "\\mathsterling", true);
defineSymbol(text, main, textord, "\xA3", "\\pounds");
defineSymbol(text, main, textord, "\xA3", "\\textsterling", true);
defineSymbol(math, ams, textord, "\u2720", "\\maltese");
defineSymbol(text, ams, textord, "\u2720", "\\maltese");
var mathTextSymbols = '0123456789/@."';
for (i = 0; i < mathTextSymbols.length; i++) {
  ch = mathTextSymbols.charAt(i);
  defineSymbol(math, main, textord, ch, ch);
}
var ch;
var i;
var textSymbols = '0123456789!@*()-=+";:?/.,';
for (_i = 0; _i < textSymbols.length; _i++) {
  _ch = textSymbols.charAt(_i);
  defineSymbol(text, main, textord, _ch, _ch);
}
var _ch;
var _i;
var letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
for (_i2 = 0; _i2 < letters.length; _i2++) {
  _ch2 = letters.charAt(_i2);
  defineSymbol(math, main, mathord, _ch2, _ch2);
  defineSymbol(text, main, textord, _ch2, _ch2);
}
var _ch2;
var _i2;
defineSymbol(math, ams, textord, "C", "\u2102");
defineSymbol(text, ams, textord, "C", "\u2102");
defineSymbol(math, ams, textord, "H", "\u210D");
defineSymbol(text, ams, textord, "H", "\u210D");
defineSymbol(math, ams, textord, "N", "\u2115");
defineSymbol(text, ams, textord, "N", "\u2115");
defineSymbol(math, ams, textord, "P", "\u2119");
defineSymbol(text, ams, textord, "P", "\u2119");
defineSymbol(math, ams, textord, "Q", "\u211A");
defineSymbol(text, ams, textord, "Q", "\u211A");
defineSymbol(math, ams, textord, "R", "\u211D");
defineSymbol(text, ams, textord, "R", "\u211D");
defineSymbol(math, ams, textord, "Z", "\u2124");
defineSymbol(text, ams, textord, "Z", "\u2124");
defineSymbol(math, main, mathord, "h", "\u210E");
defineSymbol(text, main, mathord, "h", "\u210E");
var wideChar;
for (_i3 = 0; _i3 < letters.length; _i3++) {
  _ch3 = letters.charAt(_i3);
  wideChar = String.fromCharCode(55349, 56320 + _i3);
  defineSymbol(math, main, mathord, _ch3, wideChar);
  defineSymbol(text, main, textord, _ch3, wideChar);
  wideChar = String.fromCharCode(55349, 56372 + _i3);
  defineSymbol(math, main, mathord, _ch3, wideChar);
  defineSymbol(text, main, textord, _ch3, wideChar);
  wideChar = String.fromCharCode(55349, 56424 + _i3);
  defineSymbol(math, main, mathord, _ch3, wideChar);
  defineSymbol(text, main, textord, _ch3, wideChar);
  wideChar = String.fromCharCode(55349, 56580 + _i3);
  defineSymbol(math, main, mathord, _ch3, wideChar);
  defineSymbol(text, main, textord, _ch3, wideChar);
  wideChar = String.fromCharCode(55349, 56684 + _i3);
  defineSymbol(math, main, mathord, _ch3, wideChar);
  defineSymbol(text, main, textord, _ch3, wideChar);
  wideChar = String.fromCharCode(55349, 56736 + _i3);
  defineSymbol(math, main, mathord, _ch3, wideChar);
  defineSymbol(text, main, textord, _ch3, wideChar);
  wideChar = String.fromCharCode(55349, 56788 + _i3);
  defineSymbol(math, main, mathord, _ch3, wideChar);
  defineSymbol(text, main, textord, _ch3, wideChar);
  wideChar = String.fromCharCode(55349, 56840 + _i3);
  defineSymbol(math, main, mathord, _ch3, wideChar);
  defineSymbol(text, main, textord, _ch3, wideChar);
  wideChar = String.fromCharCode(55349, 56944 + _i3);
  defineSymbol(math, main, mathord, _ch3, wideChar);
  defineSymbol(text, main, textord, _ch3, wideChar);
  if (_i3 < 26) {
    wideChar = String.fromCharCode(55349, 56632 + _i3);
    defineSymbol(math, main, mathord, _ch3, wideChar);
    defineSymbol(text, main, textord, _ch3, wideChar);
    wideChar = String.fromCharCode(55349, 56476 + _i3);
    defineSymbol(math, main, mathord, _ch3, wideChar);
    defineSymbol(text, main, textord, _ch3, wideChar);
  }
}
var _ch3;
var _i3;
wideChar = String.fromCharCode(55349, 56668);
defineSymbol(math, main, mathord, "k", wideChar);
defineSymbol(text, main, textord, "k", wideChar);
for (_i4 = 0; _i4 < 10; _i4++) {
  _ch4 = _i4.toString();
  wideChar = String.fromCharCode(55349, 57294 + _i4);
  defineSymbol(math, main, mathord, _ch4, wideChar);
  defineSymbol(text, main, textord, _ch4, wideChar);
  wideChar = String.fromCharCode(55349, 57314 + _i4);
  defineSymbol(math, main, mathord, _ch4, wideChar);
  defineSymbol(text, main, textord, _ch4, wideChar);
  wideChar = String.fromCharCode(55349, 57324 + _i4);
  defineSymbol(math, main, mathord, _ch4, wideChar);
  defineSymbol(text, main, textord, _ch4, wideChar);
  wideChar = String.fromCharCode(55349, 57334 + _i4);
  defineSymbol(math, main, mathord, _ch4, wideChar);
  defineSymbol(text, main, textord, _ch4, wideChar);
}
var _ch4;
var _i4;
var extraLatin = "\xD0\xDE\xFE";
for (_i5 = 0; _i5 < extraLatin.length; _i5++) {
  _ch5 = extraLatin.charAt(_i5);
  defineSymbol(math, main, mathord, _ch5, _ch5);
  defineSymbol(text, main, textord, _ch5, _ch5);
}
var _ch5;
var _i5;
var boldUpright = {
  mathClass: "mathbf",
  textClass: "textbf",
  font: "Main-Bold"
};
var italic = {
  mathClass: "mathnormal",
  textClass: "textit",
  font: "Math-Italic"
};
var boldItalic = {
  mathClass: "boldsymbol",
  textClass: "boldsymbol",
  font: "Main-BoldItalic"
};
var script = {
  mathClass: "mathscr",
  textClass: "textscr",
  font: "Script-Regular"
};
var noFont = {
  mathClass: "",
  textClass: "",
  font: ""
};
var fraktur = {
  mathClass: "mathfrak",
  textClass: "textfrak",
  font: "Fraktur-Regular"
};
var doubleStruck = {
  mathClass: "mathbb",
  textClass: "textbb",
  font: "AMS-Regular"
};
var boldFraktur = {
  mathClass: "mathboldfrak",
  textClass: "textboldfrak",
  font: "Fraktur-Regular"
};
var sansSerif = {
  mathClass: "mathsf",
  textClass: "textsf",
  font: "SansSerif-Regular"
};
var boldSansSerif = {
  mathClass: "mathboldsf",
  textClass: "textboldsf",
  font: "SansSerif-Bold"
};
var italicSansSerif = {
  mathClass: "mathitsf",
  textClass: "textitsf",
  font: "SansSerif-Italic"
};
var monospace = {
  mathClass: "mathtt",
  textClass: "texttt",
  font: "Typewriter-Regular"
};
var wideLatinLetterData = [
  boldUpright,
  boldUpright,
  // A-Z, a-z
  italic,
  italic,
  // A-Z, a-z
  boldItalic,
  boldItalic,
  // A-Z, a-z
  // Map fancy A-Z letters to script, not calligraphic.
  // This aligns with unicode-math and math fonts (except Cambria Math).
  script,
  noFont,
  // A-Z script, a-z — no font
  noFont,
  noFont,
  // A-Z bold script, a-z bold script — no font
  fraktur,
  fraktur,
  // A-Z, a-z
  doubleStruck,
  doubleStruck,
  // A-Z double-struck, k double-struck
  // Note that we are using a bold font, but font metrics for regular Fraktur.
  boldFraktur,
  boldFraktur,
  // A-Z, a-z
  sansSerif,
  sansSerif,
  // A-Z, a-z
  boldSansSerif,
  boldSansSerif,
  // A-Z, a-z
  italicSansSerif,
  italicSansSerif,
  // A-Z, a-z
  noFont,
  noFont,
  // A-Z bold italic sans, a-z bold italic sans - no font
  monospace,
  monospace
  // A-Z, a-z
];
var wideNumeralData = [
  boldUpright,
  // 0-9
  noFont,
  // 0-9 double-struck. No KaTeX font.
  sansSerif,
  // 0-9
  boldSansSerif,
  // 0-9
  monospace
  // 0-9
];
var wideCharacterFont = (wideChar2) => {
  var H = wideChar2.charCodeAt(0);
  var L = wideChar2.charCodeAt(1);
  var codePoint = (H - 55296) * 1024 + (L - 56320) + 65536;
  if (119808 <= codePoint && codePoint < 120484) {
    var i = Math.floor((codePoint - 119808) / 26);
    return wideLatinLetterData[i];
  } else if (120782 <= codePoint && codePoint <= 120831) {
    var _i = Math.floor((codePoint - 120782) / 10);
    return wideNumeralData[_i];
  } else if (codePoint === 120485 || codePoint === 120486) {
    return wideLatinLetterData[0];
  } else if (120486 < codePoint && codePoint < 120782) {
    return noFont;
  } else {
    throw new ParseError("Unsupported character: " + wideChar2);
  }
};
var lookupSymbol = function lookupSymbol2(value, fontName, mode) {
  if (symbols[mode][value]) {
    var replacement = symbols[mode][value].replace;
    if (replacement) {
      value = replacement;
    }
  }
  return {
    value,
    metrics: getCharacterMetrics(value, fontName, mode)
  };
};
var makeSymbol = function makeSymbol2(value, fontName, mode, options, classes) {
  var lookup = lookupSymbol(value, fontName, mode);
  var metrics = lookup.metrics;
  value = lookup.value;
  var symbolNode;
  if (metrics) {
    var italic2 = metrics.italic;
    if (mode === "text" || options && options.font === "mathit") {
      italic2 = 0;
    }
    symbolNode = new SymbolNode(value, metrics.height, metrics.depth, italic2, metrics.skew, metrics.width, classes);
  } else {
    typeof console !== "undefined" && console.warn("No character metrics " + ("for '" + value + "' in style '" + fontName + "' and mode '" + mode + "'"));
    symbolNode = new SymbolNode(value, 0, 0, 0, 0, 0, classes);
  }
  if (options) {
    symbolNode.maxFontSize = options.sizeMultiplier;
    if (options.style.isTight()) {
      symbolNode.classes.push("mtight");
    }
    var color = options.getColor();
    if (color) {
      symbolNode.style.color = color;
    }
  }
  return symbolNode;
};
var mathsym = function mathsym2(value, mode, options, classes) {
  if (classes === void 0) {
    classes = [];
  }
  if (options.font === "boldsymbol" && lookupSymbol(value, "Main-Bold", mode).metrics) {
    return makeSymbol(value, "Main-Bold", mode, options, classes.concat(["mathbf"]));
  } else if (value === "\\" || symbols[mode][value].font === "main") {
    return makeSymbol(value, "Main-Regular", mode, options, classes);
  } else {
    return makeSymbol(value, "AMS-Regular", mode, options, classes.concat(["amsrm"]));
  }
};
var boldSymbol = function boldSymbol2(value, mode, type) {
  if (type !== "textord" && lookupSymbol(value, "Math-BoldItalic", mode).metrics) {
    return {
      fontName: "Math-BoldItalic",
      fontClass: "boldsymbol"
    };
  } else {
    return {
      fontName: "Main-Bold",
      fontClass: "mathbf"
    };
  }
};
var makeOrd = function makeOrd2(group, options, type) {
  var mode = group.mode;
  var text2 = group.text;
  var classes = ["mord"];
  var {
    font,
    fontFamily,
    fontWeight,
    fontShape
  } = options;
  var useFont = mode === "math" || mode === "text" && !!font;
  var fontOrFamily = useFont ? font : fontFamily;
  var wideFontName = "";
  var wideFontClass = "";
  if (text2.charCodeAt(0) === 55349) {
    var wideCharData = wideCharacterFont(text2);
    wideFontName = wideCharData.font;
    wideFontClass = wideCharData[mode + "Class"];
  }
  if (wideFontName) {
    return makeSymbol(text2, wideFontName, mode, options, classes.concat(wideFontClass));
  } else if (fontOrFamily) {
    var fontName;
    var fontClasses;
    if (fontOrFamily === "boldsymbol") {
      var fontData = boldSymbol(text2, mode, type);
      fontName = fontData.fontName;
      fontClasses = [fontData.fontClass];
    } else if (useFont) {
      fontName = fontMap[font].fontName;
      fontClasses = [font];
    } else {
      fontName = retrieveTextFontName(fontFamily, fontWeight, fontShape);
      fontClasses = [fontFamily, fontWeight, fontShape];
    }
    if (lookupSymbol(text2, fontName, mode).metrics) {
      return makeSymbol(text2, fontName, mode, options, classes.concat(fontClasses));
    } else if (ligatures.hasOwnProperty(text2) && fontName.slice(0, 10) === "Typewriter") {
      var parts = [];
      for (var i = 0; i < text2.length; i++) {
        parts.push(makeSymbol(text2[i], fontName, mode, options, classes.concat(fontClasses)));
      }
      return makeFragment(parts);
    }
  }
  if (type === "mathord") {
    return makeSymbol(text2, "Math-Italic", mode, options, classes.concat(["mathnormal"]));
  } else if (type === "textord") {
    var _font = symbols[mode][text2] && symbols[mode][text2].font;
    if (_font === "ams") {
      var _fontName = retrieveTextFontName("amsrm", fontWeight, fontShape);
      return makeSymbol(text2, _fontName, mode, options, classes.concat("amsrm", fontWeight, fontShape));
    } else if (_font === "main" || !_font) {
      var _fontName2 = retrieveTextFontName("textrm", fontWeight, fontShape);
      return makeSymbol(text2, _fontName2, mode, options, classes.concat(fontWeight, fontShape));
    } else {
      var _fontName3 = retrieveTextFontName(_font, fontWeight, fontShape);
      return makeSymbol(text2, _fontName3, mode, options, classes.concat(_fontName3, fontWeight, fontShape));
    }
  } else {
    throw new Error("unexpected type: " + type + " in makeOrd");
  }
};
var canCombine = (prev, next) => {
  if (createClass(prev.classes) !== createClass(next.classes) || prev.skew !== next.skew || prev.maxFontSize !== next.maxFontSize || prev.italic !== 0 && prev.hasClass("mathnormal")) {
    return false;
  }
  if (prev.classes.length === 1) {
    var cls = prev.classes[0];
    if (cls === "mbin" || cls === "mord") {
      return false;
    }
  }
  for (var key of Object.keys(prev.style)) {
    if (prev.style[key] !== next.style[key]) {
      return false;
    }
  }
  for (var _key of Object.keys(next.style)) {
    if (prev.style[_key] !== next.style[_key]) {
      return false;
    }
  }
  return true;
};
var tryCombineChars = (chars) => {
  for (var i = 0; i < chars.length - 1; i++) {
    var prev = chars[i];
    var next = chars[i + 1];
    if (prev instanceof SymbolNode && next instanceof SymbolNode && canCombine(prev, next)) {
      prev.text += next.text;
      prev.height = Math.max(prev.height, next.height);
      prev.depth = Math.max(prev.depth, next.depth);
      prev.italic = next.italic;
      chars.splice(i + 1, 1);
      i--;
    }
  }
  return chars;
};
var sizeElementFromChildren = function sizeElementFromChildren2(elem) {
  var height = 0;
  var depth = 0;
  var maxFontSize = 0;
  for (var i = 0; i < elem.children.length; i++) {
    var child = elem.children[i];
    if (child.height > height) {
      height = child.height;
    }
    if (child.depth > depth) {
      depth = child.depth;
    }
    if (child.maxFontSize > maxFontSize) {
      maxFontSize = child.maxFontSize;
    }
  }
  elem.height = height;
  elem.depth = depth;
  elem.maxFontSize = maxFontSize;
};
var makeSpan = function makeSpan2(classes, children, options, style) {
  var span = new Span(classes, children, options, style);
  sizeElementFromChildren(span);
  return span;
};
var makeSvgSpan = (classes, children, options, style) => new Span(classes, children, options, style);
var makeLineSpan = function makeLineSpan2(className, options, thickness) {
  var line = makeSpan([className], [], options);
  line.height = Math.max(thickness || options.fontMetrics().defaultRuleThickness, options.minRuleThickness);
  line.style.borderBottomWidth = makeEm(line.height);
  line.maxFontSize = 1;
  return line;
};
var makeAnchor = function makeAnchor2(href, classes, children, options) {
  var anchor = new Anchor(href, classes, children, options);
  sizeElementFromChildren(anchor);
  return anchor;
};
var makeFragment = function makeFragment2(children) {
  var fragment = new DocumentFragment(children);
  sizeElementFromChildren(fragment);
  return fragment;
};
var wrapFragment = function wrapFragment2(group, options) {
  if (group instanceof DocumentFragment) {
    return makeSpan([], [group], options);
  }
  return group;
};
var getVListChildrenAndDepth = function getVListChildrenAndDepth2(params) {
  if (params.positionType === "individualShift") {
    var oldChildren = params.children;
    var children = [oldChildren[0]];
    var _depth = -oldChildren[0].shift - oldChildren[0].elem.depth;
    var currPos = _depth;
    for (var i = 1; i < oldChildren.length; i++) {
      var diff = -oldChildren[i].shift - currPos - oldChildren[i].elem.depth;
      var size = diff - (oldChildren[i - 1].elem.height + oldChildren[i - 1].elem.depth);
      currPos = currPos + diff;
      children.push({
        type: "kern",
        size
      });
      children.push(oldChildren[i]);
    }
    return {
      children,
      depth: _depth
    };
  }
  var depth;
  if (params.positionType === "top") {
    var bottom = params.positionData;
    for (var _i = 0; _i < params.children.length; _i++) {
      var child = params.children[_i];
      bottom -= child.type === "kern" ? child.size : child.elem.height + child.elem.depth;
    }
    depth = bottom;
  } else if (params.positionType === "bottom") {
    depth = -params.positionData;
  } else {
    var firstChild = params.children[0];
    if (firstChild.type !== "elem") {
      throw new Error('First child must have type "elem".');
    }
    if (params.positionType === "shift") {
      depth = -firstChild.elem.depth - params.positionData;
    } else if (params.positionType === "firstBaseline") {
      depth = -firstChild.elem.depth;
    } else {
      throw new Error("Invalid positionType " + params.positionType + ".");
    }
  }
  return {
    children: params.children,
    depth
  };
};
var makeVList = function makeVList2(params, options) {
  var {
    children,
    depth
  } = getVListChildrenAndDepth(params);
  var pstrutSize = 0;
  for (var i = 0; i < children.length; i++) {
    var child = children[i];
    if (child.type === "elem") {
      var elem = child.elem;
      pstrutSize = Math.max(pstrutSize, elem.maxFontSize, elem.height);
    }
  }
  pstrutSize += 2;
  var pstrut = makeSpan(["pstrut"], []);
  pstrut.style.height = makeEm(pstrutSize);
  var realChildren = [];
  var minPos = depth;
  var maxPos = depth;
  var currPos = depth;
  for (var _i2 = 0; _i2 < children.length; _i2++) {
    var _child = children[_i2];
    if (_child.type === "kern") {
      currPos += _child.size;
    } else {
      var _elem = _child.elem;
      var classes = _child.wrapperClasses || [];
      var style = _child.wrapperStyle || {};
      var childWrap = makeSpan(classes, [pstrut, _elem], void 0, style);
      childWrap.style.top = makeEm(-pstrutSize - currPos - _elem.depth);
      if (_child.marginLeft) {
        childWrap.style.marginLeft = _child.marginLeft;
      }
      if (_child.marginRight) {
        childWrap.style.marginRight = _child.marginRight;
      }
      realChildren.push(childWrap);
      currPos += _elem.height + _elem.depth;
    }
    minPos = Math.min(minPos, currPos);
    maxPos = Math.max(maxPos, currPos);
  }
  var vlist = makeSpan(["vlist"], realChildren);
  vlist.style.height = makeEm(maxPos);
  var rows;
  if (minPos < 0) {
    var emptySpan = makeSpan([], []);
    var depthStrut = makeSpan(["vlist"], [emptySpan]);
    depthStrut.style.height = makeEm(-minPos);
    var topStrut = makeSpan(["vlist-s"], [new SymbolNode("\u200B")]);
    rows = [makeSpan(["vlist-r"], [vlist, topStrut]), makeSpan(["vlist-r"], [depthStrut])];
  } else {
    rows = [makeSpan(["vlist-r"], [vlist])];
  }
  var vtable = makeSpan(["vlist-t"], rows);
  if (rows.length === 2) {
    vtable.classes.push("vlist-t2");
  }
  vtable.height = maxPos;
  vtable.depth = -minPos;
  return vtable;
};
var makeGlue = (measurement, options) => {
  var rule = makeSpan(["mspace"], [], options);
  var size = calculateSize(measurement, options);
  rule.style.marginRight = makeEm(size);
  return rule;
};
var retrieveTextFontName = (fontFamily, fontWeight, fontShape) => {
  var baseFontName;
  var fontStylesName;
  switch (fontFamily) {
    case "amsrm":
      baseFontName = "AMS";
      break;
    case "textrm":
      baseFontName = "Main";
      break;
    case "textsf":
      baseFontName = "SansSerif";
      break;
    case "texttt":
      baseFontName = "Typewriter";
      break;
    default:
      baseFontName = fontFamily;
  }
  if (fontWeight === "textbf" && fontShape === "textit") {
    fontStylesName = "BoldItalic";
  } else if (fontWeight === "textbf") {
    fontStylesName = "Bold";
  } else if (fontShape === "textit") {
    fontStylesName = "Italic";
  } else {
    fontStylesName = "Regular";
  }
  return baseFontName + "-" + fontStylesName;
};
var fontMap = {
  // styles
  "mathbf": {
    variant: "bold",
    fontName: "Main-Bold"
  },
  "mathrm": {
    variant: "normal",
    fontName: "Main-Regular"
  },
  "textit": {
    variant: "italic",
    fontName: "Main-Italic"
  },
  "mathit": {
    variant: "italic",
    fontName: "Main-Italic"
  },
  "mathnormal": {
    variant: "italic",
    fontName: "Math-Italic"
  },
  "mathsfit": {
    variant: "sans-serif-italic",
    fontName: "SansSerif-Italic"
  },
  // "boldsymbol" is missing because they require the use of multiple fonts:
  // Math-BoldItalic and Main-Bold.  This is handled by a special case in
  // makeOrd which ends up calling boldsymbol.
  // families
  "mathbb": {
    variant: "double-struck",
    fontName: "AMS-Regular"
  },
  "mathcal": {
    variant: "script",
    fontName: "Caligraphic-Regular"
  },
  "mathfrak": {
    variant: "fraktur",
    fontName: "Fraktur-Regular"
  },
  "mathscr": {
    variant: "script",
    fontName: "Script-Regular"
  },
  "mathsf": {
    variant: "sans-serif",
    fontName: "SansSerif-Regular"
  },
  "mathtt": {
    variant: "monospace",
    fontName: "Typewriter-Regular"
  }
};
var svgData = {
  //   path, width, height
  vec: ["vec", 0.471, 0.714],
  // values from the font glyph
  oiintSize1: ["oiintSize1", 0.957, 0.499],
  // oval to overlay the integrand
  oiintSize2: ["oiintSize2", 1.472, 0.659],
  oiiintSize1: ["oiiintSize1", 1.304, 0.499],
  oiiintSize2: ["oiiintSize2", 1.98, 0.659]
};
var staticSvg = function staticSvg2(value, options) {
  var [pathName, width, height] = svgData[value];
  var path2 = new PathNode(pathName);
  var svgNode = new SvgNode([path2], {
    "width": makeEm(width),
    "height": makeEm(height),
    // Override CSS rule `.katex svg { width: 100% }`
    "style": "width:" + makeEm(width),
    "viewBox": "0 0 " + 1e3 * width + " " + 1e3 * height,
    "preserveAspectRatio": "xMinYMin"
  });
  var span = makeSvgSpan(["overlay"], [svgNode], options);
  span.height = height;
  span.style.height = makeEm(height);
  span.style.width = makeEm(width);
  return span;
};
var thinspace = {
  number: 3,
  unit: "mu"
};
var mediumspace = {
  number: 4,
  unit: "mu"
};
var thickspace = {
  number: 5,
  unit: "mu"
};
var spacings = {
  mord: {
    mop: thinspace,
    mbin: mediumspace,
    mrel: thickspace,
    minner: thinspace
  },
  mop: {
    mord: thinspace,
    mop: thinspace,
    mrel: thickspace,
    minner: thinspace
  },
  mbin: {
    mord: mediumspace,
    mop: mediumspace,
    mopen: mediumspace,
    minner: mediumspace
  },
  mrel: {
    mord: thickspace,
    mop: thickspace,
    mopen: thickspace,
    minner: thickspace
  },
  mopen: {},
  mclose: {
    mop: thinspace,
    mbin: mediumspace,
    mrel: thickspace,
    minner: thinspace
  },
  mpunct: {
    mord: thinspace,
    mop: thinspace,
    mrel: thickspace,
    mopen: thinspace,
    mclose: thinspace,
    mpunct: thinspace,
    minner: thinspace
  },
  minner: {
    mord: thinspace,
    mop: thinspace,
    mbin: mediumspace,
    mrel: thickspace,
    mopen: thinspace,
    mpunct: thinspace,
    minner: thinspace
  }
};
var tightSpacings = {
  mord: {
    mop: thinspace
  },
  mop: {
    mord: thinspace,
    mop: thinspace
  },
  mbin: {},
  mrel: {},
  mopen: {},
  mclose: {
    mop: thinspace
  },
  mpunct: {},
  minner: {
    mop: thinspace
  }
};
var _functions = {};
var _htmlGroupBuilders = {};
var _mathmlGroupBuilders = {};
function defineFunction(_ref) {
  var {
    type,
    names,
    props,
    handler,
    htmlBuilder: htmlBuilder3,
    mathmlBuilder: mathmlBuilder3
  } = _ref;
  var data = {
    type,
    numArgs: props.numArgs,
    argTypes: props.argTypes,
    allowedInArgument: !!props.allowedInArgument,
    allowedInText: !!props.allowedInText,
    allowedInMath: props.allowedInMath === void 0 ? true : props.allowedInMath,
    numOptionalArgs: props.numOptionalArgs || 0,
    infix: !!props.infix,
    primitive: !!props.primitive,
    handler
  };
  for (var i = 0; i < names.length; ++i) {
    _functions[names[i]] = data;
  }
  if (type) {
    if (htmlBuilder3) {
      _htmlGroupBuilders[type] = htmlBuilder3;
    }
    if (mathmlBuilder3) {
      _mathmlGroupBuilders[type] = mathmlBuilder3;
    }
  }
}
function defineFunctionBuilders(_ref2) {
  var {
    type,
    htmlBuilder: htmlBuilder3,
    mathmlBuilder: mathmlBuilder3
  } = _ref2;
  defineFunction({
    type,
    names: [],
    props: {
      numArgs: 0
    },
    handler() {
      throw new Error("Should never be called.");
    },
    htmlBuilder: htmlBuilder3,
    mathmlBuilder: mathmlBuilder3
  });
}
var normalizeArgument = function normalizeArgument2(arg) {
  return arg.type === "ordgroup" && arg.body.length === 1 ? arg.body[0] : arg;
};
var ordargument = function ordargument2(arg) {
  return arg.type === "ordgroup" ? arg.body : [arg];
};
var binLeftCanceller = /* @__PURE__ */ new Set(["leftmost", "mbin", "mopen", "mrel", "mop", "mpunct"]);
var binRightCanceller = /* @__PURE__ */ new Set(["rightmost", "mrel", "mclose", "mpunct"]);
var styleMap$1 = {
  "display": Style$1.DISPLAY,
  "text": Style$1.TEXT,
  "script": Style$1.SCRIPT,
  "scriptscript": Style$1.SCRIPTSCRIPT
};
var DomEnum = {
  mord: "mord",
  mop: "mop",
  mbin: "mbin",
  mrel: "mrel",
  mopen: "mopen",
  mclose: "mclose",
  mpunct: "mpunct",
  minner: "minner"
};
var buildExpression$1 = function buildExpression(expression, options, isRealGroup, surrounding) {
  if (surrounding === void 0) {
    surrounding = [null, null];
  }
  var groups = [];
  for (var i = 0; i < expression.length; i++) {
    var output = buildGroup$1(expression[i], options);
    if (output instanceof DocumentFragment) {
      var children = output.children;
      groups.push(...children);
    } else {
      groups.push(output);
    }
  }
  tryCombineChars(groups);
  if (!isRealGroup) {
    return groups;
  }
  var glueOptions = options;
  if (expression.length === 1) {
    var node = expression[0];
    if (node.type === "sizing") {
      glueOptions = options.havingSize(node.size);
    } else if (node.type === "styling") {
      glueOptions = options.havingStyle(styleMap$1[node.style]);
    }
  }
  var dummyPrev = makeSpan([surrounding[0] || "leftmost"], [], options);
  var dummyNext = makeSpan([surrounding[1] || "rightmost"], [], options);
  var isRoot = isRealGroup === "root";
  _traverseNonSpaceNodes(groups, (node2, prev) => {
    var prevType = prev.classes[0];
    var type = node2.classes[0];
    if (prevType === "mbin" && binRightCanceller.has(type)) {
      prev.classes[0] = "mord";
    } else if (type === "mbin" && binLeftCanceller.has(prevType)) {
      node2.classes[0] = "mord";
    }
  }, {
    node: dummyPrev
  }, dummyNext, isRoot);
  _traverseNonSpaceNodes(groups, (node2, prev) => {
    var _tightSpacings$prevTy, _spacings$prevType;
    var prevType = getTypeOfDomTree(prev);
    var type = getTypeOfDomTree(node2);
    var space = prevType && type ? node2.hasClass("mtight") ? (_tightSpacings$prevTy = tightSpacings[prevType]) == null ? void 0 : _tightSpacings$prevTy[type] : (_spacings$prevType = spacings[prevType]) == null ? void 0 : _spacings$prevType[type] : null;
    if (space) {
      return makeGlue(space, glueOptions);
    }
  }, {
    node: dummyPrev
  }, dummyNext, isRoot);
  return groups;
};
var _traverseNonSpaceNodes = function traverseNonSpaceNodes(nodes, callback, prev, next, isRoot) {
  if (next) {
    nodes.push(next);
  }
  var i = 0;
  for (; i < nodes.length; i++) {
    var node = nodes[i];
    var partialGroup = checkPartialGroup(node);
    if (partialGroup) {
      _traverseNonSpaceNodes(partialGroup.children, callback, prev, null, isRoot);
      continue;
    }
    var nonspace = !node.hasClass("mspace");
    if (nonspace) {
      var result = callback(node, prev.node);
      if (result) {
        if (prev.insertAfter) {
          prev.insertAfter(result);
        } else {
          nodes.unshift(result);
          i++;
        }
      }
    }
    if (nonspace) {
      prev.node = node;
    } else if (isRoot && node.hasClass("newline")) {
      prev.node = makeSpan(["leftmost"]);
    }
    prev.insertAfter = /* @__PURE__ */ ((index) => (n) => {
      nodes.splice(index + 1, 0, n);
      i++;
    })(i);
  }
  if (next) {
    nodes.pop();
  }
};
var checkPartialGroup = function checkPartialGroup2(node) {
  if (node instanceof DocumentFragment || node instanceof Anchor || node instanceof Span && node.hasClass("enclosing")) {
    return node;
  }
  return null;
};
var _getOutermostNode = function getOutermostNode(node, side) {
  var partialGroup = checkPartialGroup(node);
  if (partialGroup) {
    var children = partialGroup.children;
    if (children.length) {
      if (side === "right") {
        return _getOutermostNode(children[children.length - 1], "right");
      } else if (side === "left") {
        return _getOutermostNode(children[0], "left");
      }
    }
  }
  return node;
};
var getTypeOfDomTree = function getTypeOfDomTree2(node, side) {
  if (!node) {
    return null;
  }
  if (side) {
    node = _getOutermostNode(node, side);
  }
  var className = node.classes[0];
  return DomEnum[className] || null;
};
var makeNullDelimiter = function makeNullDelimiter2(options, classes) {
  var moreClasses = ["nulldelimiter"].concat(options.baseSizingClasses());
  return makeSpan(classes.concat(moreClasses));
};
var buildGroup$1 = function buildGroup(group, options, baseOptions) {
  if (!group) {
    return makeSpan();
  }
  if (_htmlGroupBuilders[group.type]) {
    var groupNode = _htmlGroupBuilders[group.type](group, options);
    if (baseOptions && options.size !== baseOptions.size) {
      groupNode = makeSpan(options.sizingClasses(baseOptions), [groupNode], options);
      var multiplier = options.sizeMultiplier / baseOptions.sizeMultiplier;
      groupNode.height *= multiplier;
      groupNode.depth *= multiplier;
    }
    return groupNode;
  } else {
    throw new ParseError("Got group of unknown type: '" + group.type + "'");
  }
};
function buildHTMLUnbreakable(children, options) {
  var body = makeSpan(["base"], children, options);
  var strut = makeSpan(["strut"]);
  strut.style.height = makeEm(body.height + body.depth);
  if (body.depth) {
    strut.style.verticalAlign = makeEm(-body.depth);
  }
  body.children.unshift(strut);
  return body;
}
function buildHTML(tree, options) {
  var tag = null;
  if (tree.length === 1 && tree[0].type === "tag") {
    tag = tree[0].tag;
    tree = tree[0].body;
  }
  var expression = buildExpression$1(tree, options, "root");
  var eqnNum;
  if (expression.length === 2 && expression[1].hasClass("tag")) {
    eqnNum = expression.pop();
  }
  var children = [];
  var parts = [];
  for (var i = 0; i < expression.length; i++) {
    parts.push(expression[i]);
    if (expression[i].hasClass("mbin") || expression[i].hasClass("mrel") || expression[i].hasClass("allowbreak")) {
      var nobreak = false;
      while (i < expression.length - 1 && expression[i + 1].hasClass("mspace") && !expression[i + 1].hasClass("newline")) {
        i++;
        parts.push(expression[i]);
        if (expression[i].hasClass("nobreak")) {
          nobreak = true;
        }
      }
      if (!nobreak) {
        children.push(buildHTMLUnbreakable(parts, options));
        parts = [];
      }
    } else if (expression[i].hasClass("newline")) {
      parts.pop();
      if (parts.length > 0) {
        children.push(buildHTMLUnbreakable(parts, options));
        parts = [];
      }
      children.push(expression[i]);
    }
  }
  if (parts.length > 0) {
    children.push(buildHTMLUnbreakable(parts, options));
  }
  var tagChild;
  if (tag) {
    tagChild = buildHTMLUnbreakable(buildExpression$1(tag, options, true), options);
    tagChild.classes = ["tag"];
    children.push(tagChild);
  } else if (eqnNum) {
    children.push(eqnNum);
  }
  var htmlNode = makeSpan(["katex-html"], children);
  htmlNode.setAttribute("aria-hidden", "true");
  if (tagChild) {
    var strut = tagChild.children[0];
    strut.style.height = makeEm(htmlNode.height + htmlNode.depth);
    if (htmlNode.depth) {
      strut.style.verticalAlign = makeEm(-htmlNode.depth);
    }
  }
  return htmlNode;
}
function newDocumentFragment(children) {
  return new DocumentFragment(children);
}
var MathNode = class {
  constructor(type, children, classes) {
    this.type = void 0;
    this.attributes = void 0;
    this.children = void 0;
    this.classes = void 0;
    this.type = type;
    this.attributes = {};
    this.children = children || [];
    this.classes = classes || [];
  }
  /**
   * Sets an attribute on a MathML node. MathML depends on attributes to convey a
   * semantic content, so this is used heavily.
   */
  setAttribute(name2, value) {
    this.attributes[name2] = value;
  }
  /**
   * Gets an attribute on a MathML node.
   */
  getAttribute(name2) {
    return this.attributes[name2];
  }
  /**
   * Converts the math node into a MathML-namespaced DOM element.
   */
  toNode() {
    var node = document.createElementNS("http://www.w3.org/1998/Math/MathML", this.type);
    for (var attr in this.attributes) {
      if (Object.prototype.hasOwnProperty.call(this.attributes, attr)) {
        node.setAttribute(attr, this.attributes[attr]);
      }
    }
    if (this.classes.length > 0) {
      node.className = createClass(this.classes);
    }
    for (var i = 0; i < this.children.length; i++) {
      if (this.children[i] instanceof TextNode && this.children[i + 1] instanceof TextNode) {
        var text2 = this.children[i].toText() + this.children[++i].toText();
        while (this.children[i + 1] instanceof TextNode) {
          text2 += this.children[++i].toText();
        }
        node.appendChild(new TextNode(text2).toNode());
      } else {
        node.appendChild(this.children[i].toNode());
      }
    }
    return node;
  }
  /**
   * Converts the math node into an HTML markup string.
   */
  toMarkup() {
    var markup = "<" + this.type;
    for (var attr in this.attributes) {
      if (Object.prototype.hasOwnProperty.call(this.attributes, attr)) {
        markup += " " + attr + '="';
        markup += escape(this.attributes[attr]);
        markup += '"';
      }
    }
    if (this.classes.length > 0) {
      markup += ' class ="' + escape(createClass(this.classes)) + '"';
    }
    markup += ">";
    for (var i = 0; i < this.children.length; i++) {
      markup += this.children[i].toMarkup();
    }
    markup += "</" + this.type + ">";
    return markup;
  }
  /**
   * Converts the math node into a string, similar to innerText, but escaped.
   */
  toText() {
    return this.children.map((child) => child.toText()).join("");
  }
};
var TextNode = class {
  constructor(text2) {
    this.text = void 0;
    this.text = text2;
  }
  /**
   * Converts the text node into a DOM text node.
   */
  toNode() {
    return document.createTextNode(this.text);
  }
  /**
   * Converts the text node into escaped HTML markup
   * (representing the text itself).
   */
  toMarkup() {
    return escape(this.toText());
  }
  /**
   * Converts the text node into a string
   * (representing the text itself).
   */
  toText() {
    return this.text;
  }
};
var SpaceNode = class {
  /**
   * Create a Space node with width given in CSS ems.
   */
  constructor(width) {
    this.width = void 0;
    this.character = void 0;
    this.width = width;
    if (width >= 0.05555 && width <= 0.05556) {
      this.character = "\u200A";
    } else if (width >= 0.1666 && width <= 0.1667) {
      this.character = "\u2009";
    } else if (width >= 0.2222 && width <= 0.2223) {
      this.character = "\u2005";
    } else if (width >= 0.2777 && width <= 0.2778) {
      this.character = "\u2005\u200A";
    } else if (width >= -0.05556 && width <= -0.05555) {
      this.character = "\u200A\u2063";
    } else if (width >= -0.1667 && width <= -0.1666) {
      this.character = "\u2009\u2063";
    } else if (width >= -0.2223 && width <= -0.2222) {
      this.character = "\u205F\u2063";
    } else if (width >= -0.2778 && width <= -0.2777) {
      this.character = "\u2005\u2063";
    } else {
      this.character = null;
    }
  }
  /**
   * Converts the math node into a MathML-namespaced DOM element.
   */
  toNode() {
    if (this.character) {
      return document.createTextNode(this.character);
    } else {
      var node = document.createElementNS("http://www.w3.org/1998/Math/MathML", "mspace");
      node.setAttribute("width", makeEm(this.width));
      return node;
    }
  }
  /**
   * Converts the math node into an HTML markup string.
   */
  toMarkup() {
    if (this.character) {
      return "<mtext>" + this.character + "</mtext>";
    } else {
      return '<mspace width="' + makeEm(this.width) + '"/>';
    }
  }
  /**
   * Converts the math node into a string, similar to innerText.
   */
  toText() {
    if (this.character) {
      return this.character;
    } else {
      return " ";
    }
  }
};
var noVariantSymbols = /* @__PURE__ */ new Set(["\\imath", "\\jmath"]);
var rowLikeTypes = /* @__PURE__ */ new Set(["mrow", "mtable"]);
var makeText = function makeText2(text2, mode, options) {
  if (symbols[mode][text2] && symbols[mode][text2].replace && text2.charCodeAt(0) !== 55349 && !(ligatures.hasOwnProperty(text2) && options && (options.fontFamily && options.fontFamily.slice(4, 6) === "tt" || options.font && options.font.slice(4, 6) === "tt"))) {
    text2 = symbols[mode][text2].replace;
  }
  return new TextNode(text2);
};
var makeRow = function makeRow2(body) {
  if (body.length === 1) {
    return body[0];
  } else {
    return new MathNode("mrow", body);
  }
};
var mathFontVariants = {
  mathit: "italic",
  boldsymbol: (group) => group.type === "textord" ? "bold" : "bold-italic",
  mathbf: "bold",
  mathbb: "double-struck",
  mathsfit: "sans-serif-italic",
  mathfrak: "fraktur",
  mathscr: "script",
  mathcal: "script",
  mathsf: "sans-serif",
  mathtt: "monospace"
};
var getVariant = (group, options) => {
  if (group.mode === "text") {
    if (options.fontFamily === "texttt") {
      return "monospace";
    } else if (options.fontFamily === "textsf") {
      if (options.fontShape === "textit" && options.fontWeight === "textbf") {
        return "sans-serif-bold-italic";
      } else if (options.fontShape === "textit") {
        return "sans-serif-italic";
      } else if (options.fontWeight === "textbf") {
        return "bold-sans-serif";
      } else {
        return "sans-serif";
      }
    } else if (options.fontShape === "textit" && options.fontWeight === "textbf") {
      return "bold-italic";
    } else if (options.fontShape === "textit") {
      return "italic";
    } else if (options.fontWeight === "textbf") {
      return "bold";
    }
  }
  var font = options.font;
  if (!font || font === "mathnormal") {
    return null;
  }
  var mode = group.mode;
  var mathVariant = mathFontVariants[font];
  if (mathVariant) {
    return typeof mathVariant === "function" ? mathVariant(group) : mathVariant;
  }
  var text2 = group.text;
  if (noVariantSymbols.has(text2)) {
    return null;
  }
  if (symbols[mode][text2]) {
    var replacement = symbols[mode][text2].replace;
    if (replacement) {
      text2 = replacement;
    }
  }
  var fontName = fontMap[font].fontName;
  if (getCharacterMetrics(text2, fontName, mode)) {
    return fontMap[font].variant;
  }
  return null;
};
function isNumberPunctuation(group) {
  if (!group) {
    return false;
  }
  if (group.type === "mi" && group.children.length === 1) {
    var child = group.children[0];
    return child instanceof TextNode && child.text === ".";
  } else if (group.type === "mo" && group.children.length === 1 && group.getAttribute("separator") === "true" && group.getAttribute("lspace") === "0em" && group.getAttribute("rspace") === "0em") {
    var _child = group.children[0];
    return _child instanceof TextNode && _child.text === ",";
  } else {
    return false;
  }
}
var buildExpression2 = function buildExpression3(expression, options, isOrdgroup) {
  if (expression.length === 1) {
    var group = buildGroup2(expression[0], options);
    if (isOrdgroup && group instanceof MathNode && group.type === "mo") {
      group.setAttribute("lspace", "0em");
      group.setAttribute("rspace", "0em");
    }
    return [group];
  }
  var groups = [];
  var lastGroup;
  for (var i = 0; i < expression.length; i++) {
    var _group = buildGroup2(expression[i], options);
    if (_group instanceof MathNode && lastGroup instanceof MathNode) {
      if (_group.type === "mtext" && lastGroup.type === "mtext" && _group.getAttribute("mathvariant") === lastGroup.getAttribute("mathvariant")) {
        lastGroup.children.push(..._group.children);
        continue;
      } else if (_group.type === "mn" && lastGroup.type === "mn") {
        lastGroup.children.push(..._group.children);
        continue;
      } else if (isNumberPunctuation(_group) && lastGroup.type === "mn") {
        lastGroup.children.push(..._group.children);
        continue;
      } else if (_group.type === "mn" && isNumberPunctuation(lastGroup)) {
        _group.children = [...lastGroup.children, ..._group.children];
        groups.pop();
      } else if ((_group.type === "msup" || _group.type === "msub") && _group.children.length >= 1 && (lastGroup.type === "mn" || isNumberPunctuation(lastGroup))) {
        var base = _group.children[0];
        if (base instanceof MathNode && base.type === "mn") {
          base.children = [...lastGroup.children, ...base.children];
          groups.pop();
        }
      } else if (lastGroup.type === "mi" && lastGroup.children.length === 1) {
        var lastChild = lastGroup.children[0];
        if (lastChild instanceof TextNode && lastChild.text === "\u0338" && (_group.type === "mo" || _group.type === "mi" || _group.type === "mn")) {
          var child = _group.children[0];
          if (child instanceof TextNode && child.text.length > 0) {
            child.text = child.text.slice(0, 1) + "\u0338" + child.text.slice(1);
            groups.pop();
          }
        }
      }
    }
    groups.push(_group);
    lastGroup = _group;
  }
  return groups;
};
var buildExpressionRow = function buildExpressionRow2(expression, options, isOrdgroup) {
  return makeRow(buildExpression2(expression, options, isOrdgroup));
};
var buildGroup2 = function buildGroup3(group, options) {
  if (!group) {
    return new MathNode("mrow");
  }
  if (_mathmlGroupBuilders[group.type]) {
    return _mathmlGroupBuilders[group.type](group, options);
  } else {
    throw new ParseError("Got group of unknown type: '" + group.type + "'");
  }
};
function buildMathML(tree, texExpression, options, isDisplayMode, forMathmlOnly) {
  var expression = buildExpression2(tree, options);
  var wrapper;
  if (expression.length === 1 && expression[0] instanceof MathNode && rowLikeTypes.has(expression[0].type)) {
    wrapper = expression[0];
  } else {
    wrapper = new MathNode("mrow", expression);
  }
  var annotation = new MathNode("annotation", [new TextNode(texExpression)]);
  annotation.setAttribute("encoding", "application/x-tex");
  var semantics = new MathNode("semantics", [wrapper, annotation]);
  var math3 = new MathNode("math", [semantics]);
  math3.setAttribute("xmlns", "http://www.w3.org/1998/Math/MathML");
  if (isDisplayMode) {
    math3.setAttribute("display", "block");
  }
  var wrapperClass = forMathmlOnly ? "katex" : "katex-mathml";
  return makeSpan([wrapperClass], [math3]);
}
var sizeStyleMap = [
  // Each element contains [textsize, scriptsize, scriptscriptsize].
  // The size mappings are taken from TeX with \normalsize=10pt.
  [1, 1, 1],
  // size1: [5, 5, 5]              \tiny
  [2, 1, 1],
  // size2: [6, 5, 5]
  [3, 1, 1],
  // size3: [7, 5, 5]              \scriptsize
  [4, 2, 1],
  // size4: [8, 6, 5]              \footnotesize
  [5, 2, 1],
  // size5: [9, 6, 5]              \small
  [6, 3, 1],
  // size6: [10, 7, 5]             \normalsize
  [7, 4, 2],
  // size7: [12, 8, 6]             \large
  [8, 6, 3],
  // size8: [14.4, 10, 7]          \Large
  [9, 7, 6],
  // size9: [17.28, 12, 10]        \LARGE
  [10, 8, 7],
  // size10: [20.74, 14.4, 12]     \huge
  [11, 10, 9]
  // size11: [24.88, 20.74, 17.28] \HUGE
];
var sizeMultipliers = [
  // fontMetrics.js:getGlobalMetrics also uses size indexes, so if
  // you change size indexes, change that function.
  0.5,
  0.6,
  0.7,
  0.8,
  0.9,
  1,
  1.2,
  1.44,
  1.728,
  2.074,
  2.488
];
var sizeAtStyle = function sizeAtStyle2(size, style) {
  return style.size < 2 ? size : sizeStyleMap[size - 1][style.size - 1];
};
var Options = class _Options {
  constructor(data) {
    this.style = void 0;
    this.color = void 0;
    this.size = void 0;
    this.textSize = void 0;
    this.phantom = void 0;
    this.font = void 0;
    this.fontFamily = void 0;
    this.fontWeight = void 0;
    this.fontShape = void 0;
    this.sizeMultiplier = void 0;
    this.maxSize = void 0;
    this.minRuleThickness = void 0;
    this._fontMetrics = void 0;
    this.style = data.style;
    this.color = data.color;
    this.size = data.size || _Options.BASESIZE;
    this.textSize = data.textSize || this.size;
    this.phantom = !!data.phantom;
    this.font = data.font || "";
    this.fontFamily = data.fontFamily || "";
    this.fontWeight = data.fontWeight || "";
    this.fontShape = data.fontShape || "";
    this.sizeMultiplier = sizeMultipliers[this.size - 1];
    this.maxSize = data.maxSize;
    this.minRuleThickness = data.minRuleThickness;
    this._fontMetrics = void 0;
  }
  /**
   * Returns a new options object with the same properties as "this".  Properties
   * from "extension" will be copied to the new options object.
   */
  extend(extension) {
    var data = {
      style: this.style,
      size: this.size,
      textSize: this.textSize,
      color: this.color,
      phantom: this.phantom,
      font: this.font,
      fontFamily: this.fontFamily,
      fontWeight: this.fontWeight,
      fontShape: this.fontShape,
      maxSize: this.maxSize,
      minRuleThickness: this.minRuleThickness
    };
    Object.assign(data, extension);
    return new _Options(data);
  }
  /**
   * Return an options object with the given style. If `this.style === style`,
   * returns `this`.
   */
  havingStyle(style) {
    if (this.style === style) {
      return this;
    } else {
      return this.extend({
        style,
        size: sizeAtStyle(this.textSize, style)
      });
    }
  }
  /**
   * Return an options object with a cramped version of the current style. If
   * the current style is cramped, returns `this`.
   */
  havingCrampedStyle() {
    return this.havingStyle(this.style.cramp());
  }
  /**
   * Return an options object with the given size and in at least `\textstyle`.
   * Returns `this` if appropriate.
   */
  havingSize(size) {
    if (this.size === size && this.textSize === size) {
      return this;
    } else {
      return this.extend({
        style: this.style.text(),
        size,
        textSize: size,
        sizeMultiplier: sizeMultipliers[size - 1]
      });
    }
  }
  /**
   * Like `this.havingSize(BASESIZE).havingStyle(style)`. If `style` is omitted,
   * changes to at least `\textstyle`.
   */
  havingBaseStyle(style) {
    style = style || this.style.text();
    var wantSize = sizeAtStyle(_Options.BASESIZE, style);
    if (this.size === wantSize && this.textSize === _Options.BASESIZE && this.style === style) {
      return this;
    } else {
      return this.extend({
        style,
        size: wantSize
      });
    }
  }
  /**
   * Remove the effect of sizing changes such as \Huge.
   * Keep the effect of the current style, such as \scriptstyle.
   */
  havingBaseSizing() {
    var size;
    switch (this.style.id) {
      case 4:
      case 5:
        size = 3;
        break;
      case 6:
      case 7:
        size = 1;
        break;
      default:
        size = 6;
    }
    return this.extend({
      style: this.style.text(),
      size
    });
  }
  /**
   * Create a new options object with the given color.
   */
  withColor(color) {
    return this.extend({
      color
    });
  }
  /**
   * Create a new options object with "phantom" set to true.
   */
  withPhantom() {
    return this.extend({
      phantom: true
    });
  }
  /**
   * Creates a new options object with the given math font or old text font.
   * @type {[type]}
   */
  withFont(font) {
    return this.extend({
      font
    });
  }
  /**
   * Create a new options objects with the given fontFamily.
   */
  withTextFontFamily(fontFamily) {
    return this.extend({
      fontFamily,
      font: ""
    });
  }
  /**
   * Creates a new options object with the given font weight
   */
  withTextFontWeight(fontWeight) {
    return this.extend({
      fontWeight,
      font: ""
    });
  }
  /**
   * Creates a new options object with the given font weight
   */
  withTextFontShape(fontShape) {
    return this.extend({
      fontShape,
      font: ""
    });
  }
  /**
   * Return the CSS sizing classes required to switch from enclosing options
   * `oldOptions` to `this`. Returns an array of classes.
   */
  sizingClasses(oldOptions) {
    if (oldOptions.size !== this.size) {
      return ["sizing", "reset-size" + oldOptions.size, "size" + this.size];
    } else {
      return [];
    }
  }
  /**
   * Return the CSS sizing classes required to switch to the base size. Like
   * `this.havingSize(BASESIZE).sizingClasses(this)`.
   */
  baseSizingClasses() {
    if (this.size !== _Options.BASESIZE) {
      return ["sizing", "reset-size" + this.size, "size" + _Options.BASESIZE];
    } else {
      return [];
    }
  }
  /**
   * Return the font metrics for this size.
   */
  fontMetrics() {
    if (!this._fontMetrics) {
      this._fontMetrics = getGlobalMetrics(this.size);
    }
    return this._fontMetrics;
  }
  /**
   * Gets the CSS color of the current options object
   */
  getColor() {
    if (this.phantom) {
      return "transparent";
    } else {
      return this.color;
    }
  }
};
Options.BASESIZE = 6;
var optionsFromSettings = function optionsFromSettings2(settings) {
  return new Options({
    style: settings.displayMode ? Style$1.DISPLAY : Style$1.TEXT,
    maxSize: settings.maxSize,
    minRuleThickness: settings.minRuleThickness
  });
};
var displayWrap = function displayWrap2(node, settings) {
  if (settings.displayMode) {
    var classes = ["katex-display"];
    if (settings.leqno) {
      classes.push("leqno");
    }
    if (settings.fleqn) {
      classes.push("fleqn");
    }
    node = makeSpan(classes, [node]);
  }
  return node;
};
var buildTree = function buildTree2(tree, expression, settings) {
  var options = optionsFromSettings(settings);
  var katexNode;
  if (settings.output === "mathml") {
    return buildMathML(tree, expression, options, settings.displayMode, true);
  } else if (settings.output === "html") {
    var htmlNode = buildHTML(tree, options);
    katexNode = makeSpan(["katex"], [htmlNode]);
  } else {
    var mathMLNode = buildMathML(tree, expression, options, settings.displayMode, false);
    var _htmlNode = buildHTML(tree, options);
    katexNode = makeSpan(["katex"], [mathMLNode, _htmlNode]);
  }
  return displayWrap(katexNode, settings);
};
var buildHTMLTree = function buildHTMLTree2(tree, expression, settings) {
  var options = optionsFromSettings(settings);
  var htmlNode = buildHTML(tree, options);
  var katexNode = makeSpan(["katex"], [htmlNode]);
  return displayWrap(katexNode, settings);
};
var stretchyCodePoint = {
  widehat: "^",
  widecheck: "\u02C7",
  widetilde: "~",
  utilde: "~",
  overleftarrow: "\u2190",
  underleftarrow: "\u2190",
  xleftarrow: "\u2190",
  overrightarrow: "\u2192",
  underrightarrow: "\u2192",
  xrightarrow: "\u2192",
  underbrace: "\u23DF",
  overbrace: "\u23DE",
  underbracket: "\u23B5",
  overbracket: "\u23B4",
  overgroup: "\u23E0",
  undergroup: "\u23E1",
  overleftrightarrow: "\u2194",
  underleftrightarrow: "\u2194",
  xleftrightarrow: "\u2194",
  Overrightarrow: "\u21D2",
  xRightarrow: "\u21D2",
  overleftharpoon: "\u21BC",
  xleftharpoonup: "\u21BC",
  overrightharpoon: "\u21C0",
  xrightharpoonup: "\u21C0",
  xLeftarrow: "\u21D0",
  xLeftrightarrow: "\u21D4",
  xhookleftarrow: "\u21A9",
  xhookrightarrow: "\u21AA",
  xmapsto: "\u21A6",
  xrightharpoondown: "\u21C1",
  xleftharpoondown: "\u21BD",
  xrightleftharpoons: "\u21CC",
  xleftrightharpoons: "\u21CB",
  xtwoheadleftarrow: "\u219E",
  xtwoheadrightarrow: "\u21A0",
  xlongequal: "=",
  xtofrom: "\u21C4",
  xrightleftarrows: "\u21C4",
  xrightequilibrium: "\u21CC",
  // Not a perfect match.
  xleftequilibrium: "\u21CB",
  // None better available.
  "\\cdrightarrow": "\u2192",
  "\\cdleftarrow": "\u2190",
  "\\cdlongequal": "="
};
var stretchyMathML = function stretchyMathML2(label) {
  var node = new MathNode("mo", [new TextNode(stretchyCodePoint[label.replace(/^\\/, "")])]);
  node.setAttribute("stretchy", "true");
  return node;
};
var katexImagesData = {
  //   path(s), minWidth, height, align
  overrightarrow: [["rightarrow"], 0.888, 522, "xMaxYMin"],
  overleftarrow: [["leftarrow"], 0.888, 522, "xMinYMin"],
  underrightarrow: [["rightarrow"], 0.888, 522, "xMaxYMin"],
  underleftarrow: [["leftarrow"], 0.888, 522, "xMinYMin"],
  xrightarrow: [["rightarrow"], 1.469, 522, "xMaxYMin"],
  "\\cdrightarrow": [["rightarrow"], 3, 522, "xMaxYMin"],
  // CD minwwidth2.5pc
  xleftarrow: [["leftarrow"], 1.469, 522, "xMinYMin"],
  "\\cdleftarrow": [["leftarrow"], 3, 522, "xMinYMin"],
  Overrightarrow: [["doublerightarrow"], 0.888, 560, "xMaxYMin"],
  xRightarrow: [["doublerightarrow"], 1.526, 560, "xMaxYMin"],
  xLeftarrow: [["doubleleftarrow"], 1.526, 560, "xMinYMin"],
  overleftharpoon: [["leftharpoon"], 0.888, 522, "xMinYMin"],
  xleftharpoonup: [["leftharpoon"], 0.888, 522, "xMinYMin"],
  xleftharpoondown: [["leftharpoondown"], 0.888, 522, "xMinYMin"],
  overrightharpoon: [["rightharpoon"], 0.888, 522, "xMaxYMin"],
  xrightharpoonup: [["rightharpoon"], 0.888, 522, "xMaxYMin"],
  xrightharpoondown: [["rightharpoondown"], 0.888, 522, "xMaxYMin"],
  xlongequal: [["longequal"], 0.888, 334, "xMinYMin"],
  "\\cdlongequal": [["longequal"], 3, 334, "xMinYMin"],
  xtwoheadleftarrow: [["twoheadleftarrow"], 0.888, 334, "xMinYMin"],
  xtwoheadrightarrow: [["twoheadrightarrow"], 0.888, 334, "xMaxYMin"],
  overleftrightarrow: [["leftarrow", "rightarrow"], 0.888, 522],
  overbrace: [["leftbrace", "midbrace", "rightbrace"], 1.6, 548],
  underbrace: [["leftbraceunder", "midbraceunder", "rightbraceunder"], 1.6, 548],
  underleftrightarrow: [["leftarrow", "rightarrow"], 0.888, 522],
  xleftrightarrow: [["leftarrow", "rightarrow"], 1.75, 522],
  xLeftrightarrow: [["doubleleftarrow", "doublerightarrow"], 1.75, 560],
  xrightleftharpoons: [["leftharpoondownplus", "rightharpoonplus"], 1.75, 716],
  xleftrightharpoons: [["leftharpoonplus", "rightharpoondownplus"], 1.75, 716],
  xhookleftarrow: [["leftarrow", "righthook"], 1.08, 522],
  xhookrightarrow: [["lefthook", "rightarrow"], 1.08, 522],
  overlinesegment: [["leftlinesegment", "rightlinesegment"], 0.888, 522],
  underlinesegment: [["leftlinesegment", "rightlinesegment"], 0.888, 522],
  overbracket: [["leftbracketover", "rightbracketover"], 1.6, 440],
  underbracket: [["leftbracketunder", "rightbracketunder"], 1.6, 410],
  overgroup: [["leftgroup", "rightgroup"], 0.888, 342],
  undergroup: [["leftgroupunder", "rightgroupunder"], 0.888, 342],
  xmapsto: [["leftmapsto", "rightarrow"], 1.5, 522],
  xtofrom: [["leftToFrom", "rightToFrom"], 1.75, 528],
  // The next three arrows are from the mhchem package.
  // In mhchem.sty, min-length is 2.0em. But these arrows might appear in the
  // document as \xrightarrow or \xrightleftharpoons. Those have
  // min-length = 1.75em, so we set min-length on these next three to match.
  xrightleftarrows: [["baraboveleftarrow", "rightarrowabovebar"], 1.75, 901],
  xrightequilibrium: [["baraboveshortleftharpoon", "rightharpoonaboveshortbar"], 1.75, 716],
  xleftequilibrium: [["shortbaraboveleftharpoon", "shortrightharpoonabovebar"], 1.75, 716]
};
var wideAccentLabels = /* @__PURE__ */ new Set(["widehat", "widecheck", "widetilde", "utilde"]);
var stretchySvg = function stretchySvg2(group, options) {
  function buildSvgSpan_() {
    var viewBoxWidth = 4e5;
    var label = group.label.slice(1);
    if (wideAccentLabels.has(label) && "base" in group) {
      var numChars = group.base.type === "ordgroup" ? group.base.body.length : 1;
      var viewBoxHeight;
      var pathName;
      var _height;
      if (numChars > 5) {
        if (label === "widehat" || label === "widecheck") {
          viewBoxHeight = 420;
          viewBoxWidth = 2364;
          _height = 0.42;
          pathName = label + "4";
        } else {
          viewBoxHeight = 312;
          viewBoxWidth = 2340;
          _height = 0.34;
          pathName = "tilde4";
        }
      } else {
        var imgIndex = [1, 1, 2, 2, 3, 3][numChars];
        if (label === "widehat" || label === "widecheck") {
          viewBoxWidth = [0, 1062, 2364, 2364, 2364][imgIndex];
          viewBoxHeight = [0, 239, 300, 360, 420][imgIndex];
          _height = [0, 0.24, 0.3, 0.3, 0.36, 0.42][imgIndex];
          pathName = label + imgIndex;
        } else {
          viewBoxWidth = [0, 600, 1033, 2339, 2340][imgIndex];
          viewBoxHeight = [0, 260, 286, 306, 312][imgIndex];
          _height = [0, 0.26, 0.286, 0.3, 0.306, 0.34][imgIndex];
          pathName = "tilde" + imgIndex;
        }
      }
      var path2 = new PathNode(pathName);
      var svgNode = new SvgNode([path2], {
        "width": "100%",
        "height": makeEm(_height),
        "viewBox": "0 0 " + viewBoxWidth + " " + viewBoxHeight,
        "preserveAspectRatio": "none"
      });
      return {
        span: makeSvgSpan([], [svgNode], options),
        minWidth: 0,
        height: _height
      };
    } else {
      var spans = [];
      var data = katexImagesData[label];
      if (!data) {
        throw new Error('No SVG data for "' + label + '".');
      }
      var [paths, _minWidth, _viewBoxHeight] = data;
      var _height2 = _viewBoxHeight / 1e3;
      var numSvgChildren = paths.length;
      var widthClasses;
      var aligns;
      if (numSvgChildren === 1) {
        if (data.length !== 4) {
          throw new Error('Expected 4-tuple for single-path SVG data "' + label + '".');
        }
        widthClasses = ["hide-tail"];
        aligns = [data[3]];
      } else if (numSvgChildren === 2) {
        widthClasses = ["halfarrow-left", "halfarrow-right"];
        aligns = ["xMinYMin", "xMaxYMin"];
      } else if (numSvgChildren === 3) {
        widthClasses = ["brace-left", "brace-center", "brace-right"];
        aligns = ["xMinYMin", "xMidYMin", "xMaxYMin"];
      } else {
        throw new Error("Correct katexImagesData or update code here to support\n                    " + numSvgChildren + " children.");
      }
      for (var i = 0; i < numSvgChildren; i++) {
        var _path = new PathNode(paths[i]);
        var _svgNode = new SvgNode([_path], {
          "width": "400em",
          "height": makeEm(_height2),
          "viewBox": "0 0 " + viewBoxWidth + " " + _viewBoxHeight,
          "preserveAspectRatio": aligns[i] + " slice"
        });
        var _span = makeSvgSpan([widthClasses[i]], [_svgNode], options);
        if (numSvgChildren === 1) {
          return {
            span: _span,
            minWidth: _minWidth,
            height: _height2
          };
        } else {
          _span.style.height = makeEm(_height2);
          spans.push(_span);
        }
      }
      return {
        span: makeSpan(["stretchy"], spans, options),
        minWidth: _minWidth,
        height: _height2
      };
    }
  }
  var {
    span,
    minWidth,
    height
  } = buildSvgSpan_();
  span.height = height;
  span.style.height = makeEm(height);
  if (minWidth > 0) {
    span.style.minWidth = makeEm(minWidth);
  }
  return span;
};
var stretchyEnclose = function stretchyEnclose2(inner2, label, topPad, bottomPad, options) {
  var img;
  var totalHeight = inner2.height + inner2.depth + topPad + bottomPad;
  if (/fbox|color|angl/.test(label)) {
    img = makeSpan(["stretchy", label], [], options);
    if (label === "fbox") {
      var color = options.color && options.getColor();
      if (color) {
        img.style.borderColor = color;
      }
    }
  } else {
    var lines2 = [];
    if (/^[bx]cancel$/.test(label)) {
      lines2.push(new LineNode({
        "x1": "0",
        "y1": "0",
        "x2": "100%",
        "y2": "100%",
        "stroke-width": "0.046em"
      }));
    }
    if (/^x?cancel$/.test(label)) {
      lines2.push(new LineNode({
        "x1": "0",
        "y1": "100%",
        "x2": "100%",
        "y2": "0",
        "stroke-width": "0.046em"
      }));
    }
    var svgNode = new SvgNode(lines2, {
      "width": "100%",
      "height": makeEm(totalHeight)
    });
    img = makeSvgSpan([], [svgNode], options);
  }
  img.height = totalHeight;
  img.style.height = makeEm(totalHeight);
  return img;
};
var ATOMS = {
  "bin": 1,
  "close": 1,
  "inner": 1,
  "open": 1,
  "punct": 1,
  "rel": 1
};
var NON_ATOMS = {
  "accent-token": 1,
  "mathord": 1,
  "op-token": 1,
  "spacing": 1,
  "textord": 1
};
function isAtom(value) {
  return value in ATOMS;
}
function assertNodeType(node, type) {
  if (!node || node.type !== type) {
    throw new Error("Expected node of type " + type + ", but got " + (node ? "node of type " + node.type : String(node)));
  }
  return node;
}
function assertSymbolNodeType(node) {
  var typedNode = checkSymbolNodeType(node);
  if (!typedNode) {
    throw new Error("Expected node of symbol group type, but got " + (node ? "node of type " + node.type : String(node)));
  }
  return typedNode;
}
function checkSymbolNodeType(node) {
  if (node && (node.type === "atom" || NON_ATOMS.hasOwnProperty(node.type))) {
    return node;
  }
  return null;
}
var getBaseSymbol = (group) => {
  if (group instanceof SymbolNode) {
    return group;
  }
  if (hasHtmlDomChildren(group) && group.children.length === 1) {
    return getBaseSymbol(group.children[0]);
  }
};
var htmlBuilder$a = (grp, options) => {
  var base;
  var group;
  var supSubGroup;
  if (grp && grp.type === "supsub") {
    group = assertNodeType(grp.base, "accent");
    base = group.base;
    grp.base = base;
    supSubGroup = assertSpan(buildGroup$1(grp, options));
    grp.base = group;
  } else {
    group = assertNodeType(grp, "accent");
    base = group.base;
  }
  var body = buildGroup$1(base, options.havingCrampedStyle());
  var mustShift = group.isShifty && isCharacterBox(base);
  var skew = 0;
  if (mustShift) {
    var _getBaseSymbol$skew, _getBaseSymbol;
    skew = (_getBaseSymbol$skew = (_getBaseSymbol = getBaseSymbol(body)) == null ? void 0 : _getBaseSymbol.skew) != null ? _getBaseSymbol$skew : 0;
  }
  var accentBelow = group.label === "\\c";
  var clearance = accentBelow ? body.height + body.depth : Math.min(body.height, options.fontMetrics().xHeight);
  var accentBody;
  if (!group.isStretchy) {
    var accent2;
    var width;
    if (group.label === "\\vec") {
      accent2 = staticSvg("vec", options);
      width = svgData.vec[1];
    } else {
      accent2 = makeOrd({
        type: "textord",
        mode: group.mode,
        text: group.label
      }, options, "textord");
      accent2 = assertSymbolDomNode(accent2);
      accent2.italic = 0;
      width = accent2.width;
      if (accentBelow) {
        clearance += accent2.depth;
      }
    }
    accentBody = makeSpan(["accent-body"], [accent2]);
    var accentFull = group.label === "\\textcircled";
    if (accentFull) {
      accentBody.classes.push("accent-full");
      clearance = body.height;
    }
    var left = skew;
    if (!accentFull) {
      left -= width / 2;
    }
    accentBody.style.left = makeEm(left);
    if (group.label === "\\textcircled") {
      accentBody.style.top = ".2em";
    }
    accentBody = makeVList({
      positionType: "firstBaseline",
      children: [{
        type: "elem",
        elem: body
      }, {
        type: "kern",
        size: -clearance
      }, {
        type: "elem",
        elem: accentBody
      }]
    });
  } else {
    accentBody = stretchySvg(group, options);
    accentBody = makeVList({
      positionType: "firstBaseline",
      children: [{
        type: "elem",
        elem: body
      }, {
        type: "elem",
        elem: accentBody,
        wrapperClasses: ["svg-align"],
        wrapperStyle: skew > 0 ? {
          width: "calc(100% - " + makeEm(2 * skew) + ")",
          marginLeft: makeEm(2 * skew)
        } : void 0
      }]
    });
  }
  var accentWrap = makeSpan(["mord", "accent"], [accentBody], options);
  if (supSubGroup) {
    supSubGroup.children[0] = accentWrap;
    supSubGroup.height = Math.max(accentWrap.height, supSubGroup.height);
    supSubGroup.classes[0] = "mord";
    return supSubGroup;
  } else {
    return accentWrap;
  }
};
var mathmlBuilder$9 = (group, options) => {
  var accentNode = group.isStretchy ? stretchyMathML(group.label) : new MathNode("mo", [makeText(group.label, group.mode)]);
  var node = new MathNode("mover", [buildGroup2(group.base, options), accentNode]);
  node.setAttribute("accent", "true");
  return node;
};
var NON_STRETCHY_ACCENT_REGEX = new RegExp(["\\acute", "\\grave", "\\ddot", "\\tilde", "\\bar", "\\breve", "\\check", "\\hat", "\\vec", "\\dot", "\\mathring"].map((accent2) => "\\" + accent2).join("|"));
defineFunction({
  type: "accent",
  names: ["\\acute", "\\grave", "\\ddot", "\\tilde", "\\bar", "\\breve", "\\check", "\\hat", "\\vec", "\\dot", "\\mathring", "\\widecheck", "\\widehat", "\\widetilde", "\\overrightarrow", "\\overleftarrow", "\\Overrightarrow", "\\overleftrightarrow", "\\overgroup", "\\overlinesegment", "\\overleftharpoon", "\\overrightharpoon"],
  props: {
    numArgs: 1
  },
  handler: (context, args) => {
    var base = normalizeArgument(args[0]);
    var isStretchy = !NON_STRETCHY_ACCENT_REGEX.test(context.funcName);
    var isShifty = !isStretchy || context.funcName === "\\widehat" || context.funcName === "\\widetilde" || context.funcName === "\\widecheck";
    return {
      type: "accent",
      mode: context.parser.mode,
      label: context.funcName,
      isStretchy,
      isShifty,
      base
    };
  },
  htmlBuilder: htmlBuilder$a,
  mathmlBuilder: mathmlBuilder$9
});
defineFunction({
  type: "accent",
  names: ["\\'", "\\`", "\\^", "\\~", "\\=", "\\u", "\\.", '\\"', "\\c", "\\r", "\\H", "\\v", "\\textcircled"],
  props: {
    numArgs: 1,
    allowedInText: true,
    allowedInMath: true,
    // unless in strict mode
    argTypes: ["primitive"]
  },
  handler: (context, args) => {
    var base = args[0];
    var mode = context.parser.mode;
    if (mode === "math") {
      context.parser.settings.reportNonstrict("mathVsTextAccents", "LaTeX's accent " + context.funcName + " works only in text mode");
      mode = "text";
    }
    return {
      type: "accent",
      mode,
      label: context.funcName,
      isStretchy: false,
      isShifty: true,
      base
    };
  },
  htmlBuilder: htmlBuilder$a,
  mathmlBuilder: mathmlBuilder$9
});
defineFunction({
  type: "accentUnder",
  names: ["\\underleftarrow", "\\underrightarrow", "\\underleftrightarrow", "\\undergroup", "\\underlinesegment", "\\utilde"],
  props: {
    numArgs: 1
  },
  handler: (_ref, args) => {
    var {
      parser,
      funcName
    } = _ref;
    var base = args[0];
    return {
      type: "accentUnder",
      mode: parser.mode,
      label: funcName,
      base
    };
  },
  htmlBuilder: (group, options) => {
    var innerGroup = buildGroup$1(group.base, options);
    var accentBody = stretchySvg(group, options);
    var kern = group.label === "\\utilde" ? 0.12 : 0;
    var vlist = makeVList({
      positionType: "top",
      positionData: innerGroup.height,
      children: [{
        type: "elem",
        elem: accentBody,
        wrapperClasses: ["svg-align"]
      }, {
        type: "kern",
        size: kern
      }, {
        type: "elem",
        elem: innerGroup
      }]
    });
    return makeSpan(["mord", "accentunder"], [vlist], options);
  },
  mathmlBuilder: (group, options) => {
    var accentNode = stretchyMathML(group.label);
    var node = new MathNode("munder", [buildGroup2(group.base, options), accentNode]);
    node.setAttribute("accentunder", "true");
    return node;
  }
});
var paddedNode = (group) => {
  var node = new MathNode("mpadded", group ? [group] : []);
  node.setAttribute("width", "+0.6em");
  node.setAttribute("lspace", "0.3em");
  return node;
};
defineFunction({
  type: "xArrow",
  names: [
    "\\xleftarrow",
    "\\xrightarrow",
    "\\xLeftarrow",
    "\\xRightarrow",
    "\\xleftrightarrow",
    "\\xLeftrightarrow",
    "\\xhookleftarrow",
    "\\xhookrightarrow",
    "\\xmapsto",
    "\\xrightharpoondown",
    "\\xrightharpoonup",
    "\\xleftharpoondown",
    "\\xleftharpoonup",
    "\\xrightleftharpoons",
    "\\xleftrightharpoons",
    "\\xlongequal",
    "\\xtwoheadrightarrow",
    "\\xtwoheadleftarrow",
    "\\xtofrom",
    // The next 3 functions are here to support the mhchem extension.
    // Direct use of these functions is discouraged and may break someday.
    "\\xrightleftarrows",
    "\\xrightequilibrium",
    "\\xleftequilibrium",
    // The next 3 functions are here only to support the {CD} environment.
    "\\\\cdrightarrow",
    "\\\\cdleftarrow",
    "\\\\cdlongequal"
  ],
  props: {
    numArgs: 1,
    numOptionalArgs: 1
  },
  handler(_ref, args, optArgs) {
    var {
      parser,
      funcName
    } = _ref;
    return {
      type: "xArrow",
      mode: parser.mode,
      label: funcName,
      body: args[0],
      below: optArgs[0]
    };
  },
  htmlBuilder(group, options) {
    var style = options.style;
    var newOptions = options.havingStyle(style.sup());
    var upperGroup = wrapFragment(buildGroup$1(group.body, newOptions, options), options);
    var arrowPrefix = group.label.slice(0, 2) === "\\x" ? "x" : "cd";
    upperGroup.classes.push(arrowPrefix + "-arrow-pad");
    var lowerGroup;
    if (group.below) {
      newOptions = options.havingStyle(style.sub());
      lowerGroup = wrapFragment(buildGroup$1(group.below, newOptions, options), options);
      lowerGroup.classes.push(arrowPrefix + "-arrow-pad");
    }
    var arrowBody = stretchySvg(group, options);
    var arrowShift = -options.fontMetrics().axisHeight + 0.5 * arrowBody.height;
    var upperShift = -options.fontMetrics().axisHeight - 0.5 * arrowBody.height - 0.111;
    if (upperGroup.depth > 0.25 || group.label === "\\xleftequilibrium") {
      upperShift -= upperGroup.depth;
    }
    var vlist;
    if (lowerGroup) {
      var lowerShift = -options.fontMetrics().axisHeight + lowerGroup.height + 0.5 * arrowBody.height + 0.111;
      vlist = makeVList({
        positionType: "individualShift",
        children: [{
          type: "elem",
          elem: upperGroup,
          shift: upperShift
        }, {
          type: "elem",
          elem: arrowBody,
          shift: arrowShift,
          wrapperClasses: ["svg-align"]
        }, {
          type: "elem",
          elem: lowerGroup,
          shift: lowerShift
        }]
      });
    } else {
      vlist = makeVList({
        positionType: "individualShift",
        children: [{
          type: "elem",
          elem: upperGroup,
          shift: upperShift
        }, {
          type: "elem",
          elem: arrowBody,
          shift: arrowShift,
          wrapperClasses: ["svg-align"]
        }]
      });
    }
    return makeSpan(["mrel", "x-arrow"], [vlist], options);
  },
  mathmlBuilder(group, options) {
    var arrowNode = stretchyMathML(group.label);
    arrowNode.setAttribute("minsize", group.label.charAt(0) === "x" ? "1.75em" : "3.0em");
    var node;
    if (group.body) {
      var upperNode = paddedNode(buildGroup2(group.body, options));
      if (group.below) {
        var lowerNode = paddedNode(buildGroup2(group.below, options));
        node = new MathNode("munderover", [arrowNode, lowerNode, upperNode]);
      } else {
        node = new MathNode("mover", [arrowNode, upperNode]);
      }
    } else if (group.below) {
      var _lowerNode = paddedNode(buildGroup2(group.below, options));
      node = new MathNode("munder", [arrowNode, _lowerNode]);
    } else {
      node = paddedNode();
      node = new MathNode("mover", [arrowNode, node]);
    }
    return node;
  }
});
function htmlBuilder$9(group, options) {
  var elements = buildExpression$1(group.body, options, true);
  return makeSpan([group.mclass], elements, options);
}
function mathmlBuilder$8(group, options) {
  var node;
  var inner2 = buildExpression2(group.body, options);
  if (group.mclass === "minner") {
    node = new MathNode("mpadded", inner2);
  } else if (group.mclass === "mord") {
    if (group.isCharacterBox) {
      node = inner2[0];
      node.type = "mi";
    } else {
      node = new MathNode("mi", inner2);
    }
  } else {
    if (group.isCharacterBox) {
      node = inner2[0];
      node.type = "mo";
    } else {
      node = new MathNode("mo", inner2);
    }
    if (group.mclass === "mbin") {
      node.attributes.lspace = "0.22em";
      node.attributes.rspace = "0.22em";
    } else if (group.mclass === "mpunct") {
      node.attributes.lspace = "0em";
      node.attributes.rspace = "0.17em";
    } else if (group.mclass === "mopen" || group.mclass === "mclose") {
      node.attributes.lspace = "0em";
      node.attributes.rspace = "0em";
    } else if (group.mclass === "minner") {
      node.attributes.lspace = "0.0556em";
      node.attributes.width = "+0.1111em";
    }
  }
  return node;
}
defineFunction({
  type: "mclass",
  names: ["\\mathord", "\\mathbin", "\\mathrel", "\\mathopen", "\\mathclose", "\\mathpunct", "\\mathinner"],
  props: {
    numArgs: 1,
    primitive: true
  },
  handler(_ref, args) {
    var {
      parser,
      funcName
    } = _ref;
    var body = args[0];
    return {
      type: "mclass",
      mode: parser.mode,
      mclass: "m" + funcName.slice(5),
      // TODO(kevinb): don't prefix with 'm'
      body: ordargument(body),
      isCharacterBox: isCharacterBox(body)
    };
  },
  htmlBuilder: htmlBuilder$9,
  mathmlBuilder: mathmlBuilder$8
});
var binrelClass = (arg) => {
  var atom = arg.type === "ordgroup" && arg.body.length ? arg.body[0] : arg;
  if (atom.type === "atom" && (atom.family === "bin" || atom.family === "rel")) {
    return "m" + atom.family;
  } else {
    return "mord";
  }
};
defineFunction({
  type: "mclass",
  names: ["\\@binrel"],
  props: {
    numArgs: 2
  },
  handler(_ref2, args) {
    var {
      parser
    } = _ref2;
    return {
      type: "mclass",
      mode: parser.mode,
      mclass: binrelClass(args[0]),
      body: ordargument(args[1]),
      isCharacterBox: isCharacterBox(args[1])
    };
  }
});
defineFunction({
  type: "mclass",
  names: ["\\stackrel", "\\overset", "\\underset"],
  props: {
    numArgs: 2
  },
  handler(_ref3, args) {
    var {
      parser,
      funcName
    } = _ref3;
    var baseArg = args[1];
    var shiftedArg = args[0];
    var mclass;
    if (funcName !== "\\stackrel") {
      mclass = binrelClass(baseArg);
    } else {
      mclass = "mrel";
    }
    var baseOp = {
      type: "op",
      mode: baseArg.mode,
      limits: true,
      alwaysHandleSupSub: true,
      parentIsSupSub: false,
      symbol: false,
      suppressBaseShift: funcName !== "\\stackrel",
      body: ordargument(baseArg)
    };
    var supsub = {
      type: "supsub",
      mode: shiftedArg.mode,
      base: baseOp,
      sup: funcName === "\\underset" ? null : shiftedArg,
      sub: funcName === "\\underset" ? shiftedArg : null
    };
    return {
      type: "mclass",
      mode: parser.mode,
      mclass,
      body: [supsub],
      isCharacterBox: isCharacterBox(supsub)
    };
  },
  htmlBuilder: htmlBuilder$9,
  mathmlBuilder: mathmlBuilder$8
});
defineFunction({
  type: "pmb",
  names: ["\\pmb"],
  props: {
    numArgs: 1,
    allowedInText: true
  },
  handler(_ref, args) {
    var {
      parser
    } = _ref;
    return {
      type: "pmb",
      mode: parser.mode,
      mclass: binrelClass(args[0]),
      body: ordargument(args[0])
    };
  },
  htmlBuilder(group, options) {
    var elements = buildExpression$1(group.body, options, true);
    var node = makeSpan([group.mclass], elements, options);
    node.style.textShadow = "0.02em 0.01em 0.04px";
    return node;
  },
  mathmlBuilder(group, style) {
    var inner2 = buildExpression2(group.body, style);
    var node = new MathNode("mstyle", inner2);
    node.setAttribute("style", "text-shadow: 0.02em 0.01em 0.04px");
    return node;
  }
});
var cdArrowFunctionName = {
  ">": "\\\\cdrightarrow",
  "<": "\\\\cdleftarrow",
  "=": "\\\\cdlongequal",
  "A": "\\uparrow",
  "V": "\\downarrow",
  "|": "\\Vert",
  ".": "no arrow"
};
var newCell = () => {
  return {
    type: "styling",
    body: [],
    mode: "math",
    style: "display",
    resetFont: true
  };
};
var isStartOfArrow = (node) => {
  return node.type === "textord" && node.text === "@";
};
var isLabelEnd = (node, endChar) => {
  return (node.type === "mathord" || node.type === "atom") && node.text === endChar;
};
function cdArrow(arrowChar, labels3, parser) {
  var funcName = cdArrowFunctionName[arrowChar];
  switch (funcName) {
    case "\\\\cdrightarrow":
    case "\\\\cdleftarrow":
      return parser.callFunction(funcName, [labels3[0]], [labels3[1]]);
    case "\\uparrow":
    case "\\downarrow": {
      var leftLabel = parser.callFunction("\\\\cdleft", [labels3[0]], []);
      var bareArrow = {
        type: "atom",
        text: funcName,
        mode: "math",
        family: "rel"
      };
      var sizedArrow = parser.callFunction("\\Big", [bareArrow], []);
      var rightLabel = parser.callFunction("\\\\cdright", [labels3[1]], []);
      var arrowGroup = {
        type: "ordgroup",
        mode: "math",
        body: [leftLabel, sizedArrow, rightLabel]
      };
      return parser.callFunction("\\\\cdparent", [arrowGroup], []);
    }
    case "\\\\cdlongequal":
      return parser.callFunction("\\\\cdlongequal", [], []);
    case "\\Vert": {
      var arrow = {
        type: "textord",
        text: "\\Vert",
        mode: "math"
      };
      return parser.callFunction("\\Big", [arrow], []);
    }
    default:
      return {
        type: "textord",
        text: " ",
        mode: "math"
      };
  }
}
function parseCD(parser) {
  var parsedRows = [];
  parser.gullet.beginGroup();
  parser.gullet.macros.set("\\cr", "\\\\\\relax");
  parser.gullet.beginGroup();
  while (true) {
    parsedRows.push(parser.parseExpression(false, "\\\\"));
    parser.gullet.endGroup();
    parser.gullet.beginGroup();
    var next = parser.fetch().text;
    if (next === "&" || next === "\\\\") {
      parser.consume();
    } else if (next === "\\end") {
      if (parsedRows[parsedRows.length - 1].length === 0) {
        parsedRows.pop();
      }
      break;
    } else {
      throw new ParseError("Expected \\\\ or \\cr or \\end", parser.nextToken);
    }
  }
  var row = [];
  var body = [row];
  for (var i = 0; i < parsedRows.length; i++) {
    var rowNodes = parsedRows[i];
    var cell = newCell();
    for (var j = 0; j < rowNodes.length; j++) {
      if (!isStartOfArrow(rowNodes[j])) {
        cell.body.push(rowNodes[j]);
      } else {
        row.push(cell);
        j += 1;
        var arrowChar = assertSymbolNodeType(rowNodes[j]).text;
        var labels3 = new Array(2);
        labels3[0] = {
          type: "ordgroup",
          mode: "math",
          body: []
        };
        labels3[1] = {
          type: "ordgroup",
          mode: "math",
          body: []
        };
        if ("=|.".includes(arrowChar)) ;
        else if ("<>AV".includes(arrowChar)) {
          for (var labelNum = 0; labelNum < 2; labelNum++) {
            var inLabel = true;
            for (var k = j + 1; k < rowNodes.length; k++) {
              if (isLabelEnd(rowNodes[k], arrowChar)) {
                inLabel = false;
                j = k;
                break;
              }
              if (isStartOfArrow(rowNodes[k])) {
                throw new ParseError("Missing a " + arrowChar + " character to complete a CD arrow.", rowNodes[k]);
              }
              labels3[labelNum].body.push(rowNodes[k]);
            }
            if (inLabel) {
              throw new ParseError("Missing a " + arrowChar + " character to complete a CD arrow.", rowNodes[j]);
            }
          }
        } else {
          throw new ParseError('Expected one of "<>AV=|." after @', rowNodes[j]);
        }
        var arrow = cdArrow(arrowChar, labels3, parser);
        var wrappedArrow = {
          type: "styling",
          body: [arrow],
          mode: "math",
          style: "display",
          // CD is always displaystyle.
          resetFont: true
        };
        row.push(wrappedArrow);
        cell = newCell();
      }
    }
    if (i % 2 === 0) {
      row.push(cell);
    } else {
      row.shift();
    }
    row = [];
    body.push(row);
  }
  parser.gullet.endGroup();
  parser.gullet.endGroup();
  var cols = new Array(body[0].length).fill({
    type: "align",
    align: "c",
    pregap: 0.25,
    // CD package sets \enskip between columns.
    postgap: 0.25
    // So pre and post each get half an \enskip, i.e. 0.25em.
  });
  return {
    type: "array",
    mode: "math",
    body,
    arraystretch: 1,
    addJot: true,
    rowGaps: [null],
    cols,
    colSeparationType: "CD",
    hLinesBeforeRow: new Array(body.length + 1).fill([])
  };
}
defineFunction({
  type: "cdlabel",
  names: ["\\\\cdleft", "\\\\cdright"],
  props: {
    numArgs: 1
  },
  handler(_ref, args) {
    var {
      parser,
      funcName
    } = _ref;
    return {
      type: "cdlabel",
      mode: parser.mode,
      side: funcName.slice(4),
      label: args[0]
    };
  },
  htmlBuilder(group, options) {
    var newOptions = options.havingStyle(options.style.sup());
    var label = wrapFragment(buildGroup$1(group.label, newOptions, options), options);
    label.classes.push("cd-label-" + group.side);
    label.style.bottom = makeEm(0.8 - label.depth);
    label.height = 0;
    label.depth = 0;
    return label;
  },
  mathmlBuilder(group, options) {
    var label = new MathNode("mrow", [buildGroup2(group.label, options)]);
    label = new MathNode("mpadded", [label]);
    label.setAttribute("width", "0");
    if (group.side === "left") {
      label.setAttribute("lspace", "-1width");
    }
    label.setAttribute("voffset", "0.7em");
    label = new MathNode("mstyle", [label]);
    label.setAttribute("displaystyle", "false");
    label.setAttribute("scriptlevel", "1");
    return label;
  }
});
defineFunction({
  type: "cdlabelparent",
  names: ["\\\\cdparent"],
  props: {
    numArgs: 1
  },
  handler(_ref2, args) {
    var {
      parser
    } = _ref2;
    return {
      type: "cdlabelparent",
      mode: parser.mode,
      fragment: args[0]
    };
  },
  htmlBuilder(group, options) {
    var parent = wrapFragment(buildGroup$1(group.fragment, options), options);
    parent.classes.push("cd-vert-arrow");
    return parent;
  },
  mathmlBuilder(group, options) {
    return new MathNode("mrow", [buildGroup2(group.fragment, options)]);
  }
});
defineFunction({
  type: "textord",
  names: ["\\@char"],
  props: {
    numArgs: 1,
    allowedInText: true
  },
  handler(_ref, args) {
    var {
      parser
    } = _ref;
    var arg = assertNodeType(args[0], "ordgroup");
    var group = arg.body;
    var number = "";
    for (var i = 0; i < group.length; i++) {
      var node = assertNodeType(group[i], "textord");
      number += node.text;
    }
    var code = parseInt(number);
    var text2;
    if (isNaN(code)) {
      throw new ParseError("\\@char has non-numeric argument " + number);
    } else if (code < 0 || code >= 1114111) {
      throw new ParseError("\\@char with invalid code point " + number);
    } else if (code <= 65535) {
      text2 = String.fromCharCode(code);
    } else {
      code -= 65536;
      text2 = String.fromCharCode((code >> 10) + 55296, (code & 1023) + 56320);
    }
    return {
      type: "textord",
      mode: parser.mode,
      text: text2
    };
  }
});
var htmlBuilder$8 = (group, options) => {
  var elements = buildExpression$1(group.body, options.withColor(group.color), false);
  return makeFragment(elements);
};
var mathmlBuilder$7 = (group, options) => {
  var inner2 = buildExpression2(group.body, options.withColor(group.color));
  var node = new MathNode("mstyle", inner2);
  node.setAttribute("mathcolor", group.color);
  return node;
};
defineFunction({
  type: "color",
  names: ["\\textcolor"],
  props: {
    numArgs: 2,
    allowedInText: true,
    argTypes: ["color", "original"]
  },
  handler(_ref, args) {
    var {
      parser
    } = _ref;
    var color = assertNodeType(args[0], "color-token").color;
    var body = args[1];
    return {
      type: "color",
      mode: parser.mode,
      color,
      body: ordargument(body)
    };
  },
  htmlBuilder: htmlBuilder$8,
  mathmlBuilder: mathmlBuilder$7
});
defineFunction({
  type: "color",
  names: ["\\color"],
  props: {
    numArgs: 1,
    allowedInText: true,
    argTypes: ["color"]
  },
  handler(_ref2, args) {
    var {
      parser,
      breakOnTokenText
    } = _ref2;
    var color = assertNodeType(args[0], "color-token").color;
    parser.gullet.macros.set("\\current@color", color);
    var body = parser.parseExpression(true, breakOnTokenText);
    return {
      type: "color",
      mode: parser.mode,
      color,
      body
    };
  },
  htmlBuilder: htmlBuilder$8,
  mathmlBuilder: mathmlBuilder$7
});
defineFunction({
  type: "cr",
  names: ["\\\\"],
  props: {
    numArgs: 0,
    numOptionalArgs: 0,
    allowedInText: true
  },
  handler(_ref, args, optArgs) {
    var {
      parser
    } = _ref;
    var size = parser.gullet.future().text === "[" ? parser.parseSizeGroup(true) : null;
    var newLine = !parser.settings.displayMode || !parser.settings.useStrictBehavior("newLineInDisplayMode", "In LaTeX, \\\\ or \\newline does nothing in display mode");
    return {
      type: "cr",
      mode: parser.mode,
      newLine,
      size: size && assertNodeType(size, "size").value
    };
  },
  // The following builders are called only at the top level,
  // not within tabular/array environments.
  htmlBuilder(group, options) {
    var span = makeSpan(["mspace"], [], options);
    if (group.newLine) {
      span.classes.push("newline");
      if (group.size) {
        span.style.marginTop = makeEm(calculateSize(group.size, options));
      }
    }
    return span;
  },
  mathmlBuilder(group, options) {
    var node = new MathNode("mspace");
    if (group.newLine) {
      node.setAttribute("linebreak", "newline");
      if (group.size) {
        node.setAttribute("height", makeEm(calculateSize(group.size, options)));
      }
    }
    return node;
  }
});
var globalMap = {
  "\\global": "\\global",
  "\\long": "\\\\globallong",
  "\\\\globallong": "\\\\globallong",
  "\\def": "\\gdef",
  "\\gdef": "\\gdef",
  "\\edef": "\\xdef",
  "\\xdef": "\\xdef",
  "\\let": "\\\\globallet",
  "\\futurelet": "\\\\globalfuture"
};
var checkControlSequence = (tok) => {
  var name2 = tok.text;
  if (/^(?:[\\{}$&#^_]|EOF)$/.test(name2)) {
    throw new ParseError("Expected a control sequence", tok);
  }
  return name2;
};
var getRHS = (parser) => {
  var tok = parser.gullet.popToken();
  if (tok.text === "=") {
    tok = parser.gullet.popToken();
    if (tok.text === " ") {
      tok = parser.gullet.popToken();
    }
  }
  return tok;
};
var letCommand = (parser, name2, tok, global) => {
  var macro = parser.gullet.macros.get(tok.text);
  if (macro == null) {
    tok.noexpand = true;
    macro = {
      tokens: [tok],
      numArgs: 0,
      // reproduce the same behavior in expansion
      unexpandable: !parser.gullet.isExpandable(tok.text)
    };
  }
  parser.gullet.macros.set(name2, macro, global);
};
defineFunction({
  type: "internal",
  names: [
    "\\global",
    "\\long",
    "\\\\globallong"
    // can’t be entered directly
  ],
  props: {
    numArgs: 0,
    allowedInText: true
  },
  handler(_ref) {
    var {
      parser,
      funcName
    } = _ref;
    parser.consumeSpaces();
    var token = parser.fetch();
    if (globalMap[token.text]) {
      if (funcName === "\\global" || funcName === "\\\\globallong") {
        token.text = globalMap[token.text];
      }
      return assertNodeType(parser.parseFunction(), "internal");
    }
    throw new ParseError("Invalid token after macro prefix", token);
  }
});
defineFunction({
  type: "internal",
  names: ["\\def", "\\gdef", "\\edef", "\\xdef"],
  props: {
    numArgs: 0,
    allowedInText: true,
    primitive: true
  },
  handler(_ref2) {
    var {
      parser,
      funcName
    } = _ref2;
    var tok = parser.gullet.popToken();
    var name2 = tok.text;
    if (/^(?:[\\{}$&#^_]|EOF)$/.test(name2)) {
      throw new ParseError("Expected a control sequence", tok);
    }
    var numArgs = 0;
    var insert;
    var delimiters2 = [[]];
    while (parser.gullet.future().text !== "{") {
      tok = parser.gullet.popToken();
      if (tok.text === "#") {
        if (parser.gullet.future().text === "{") {
          insert = parser.gullet.future();
          delimiters2[numArgs].push("{");
          break;
        }
        tok = parser.gullet.popToken();
        if (!/^[1-9]$/.test(tok.text)) {
          throw new ParseError('Invalid argument number "' + tok.text + '"');
        }
        if (parseInt(tok.text) !== numArgs + 1) {
          throw new ParseError('Argument number "' + tok.text + '" out of order');
        }
        numArgs++;
        delimiters2.push([]);
      } else if (tok.text === "EOF") {
        throw new ParseError("Expected a macro definition");
      } else {
        delimiters2[numArgs].push(tok.text);
      }
    }
    var {
      tokens
    } = parser.gullet.consumeArg();
    if (insert) {
      tokens.unshift(insert);
    }
    if (funcName === "\\edef" || funcName === "\\xdef") {
      tokens = parser.gullet.expandTokens(tokens);
      tokens.reverse();
    }
    parser.gullet.macros.set(name2, {
      tokens,
      numArgs,
      delimiters: delimiters2
    }, funcName === globalMap[funcName]);
    return {
      type: "internal",
      mode: parser.mode
    };
  }
});
defineFunction({
  type: "internal",
  names: [
    "\\let",
    "\\\\globallet"
    // can’t be entered directly
  ],
  props: {
    numArgs: 0,
    allowedInText: true,
    primitive: true
  },
  handler(_ref3) {
    var {
      parser,
      funcName
    } = _ref3;
    var name2 = checkControlSequence(parser.gullet.popToken());
    parser.gullet.consumeSpaces();
    var tok = getRHS(parser);
    letCommand(parser, name2, tok, funcName === "\\\\globallet");
    return {
      type: "internal",
      mode: parser.mode
    };
  }
});
defineFunction({
  type: "internal",
  names: [
    "\\futurelet",
    "\\\\globalfuture"
    // can’t be entered directly
  ],
  props: {
    numArgs: 0,
    allowedInText: true,
    primitive: true
  },
  handler(_ref4) {
    var {
      parser,
      funcName
    } = _ref4;
    var name2 = checkControlSequence(parser.gullet.popToken());
    var middle = parser.gullet.popToken();
    var tok = parser.gullet.popToken();
    letCommand(parser, name2, tok, funcName === "\\\\globalfuture");
    parser.gullet.pushToken(tok);
    parser.gullet.pushToken(middle);
    return {
      type: "internal",
      mode: parser.mode
    };
  }
});
var getMetrics = function getMetrics2(symbol, font, mode) {
  var replace = symbols.math[symbol] && symbols.math[symbol].replace;
  var metrics = getCharacterMetrics(replace || symbol, font, mode);
  if (!metrics) {
    throw new Error("Unsupported symbol " + symbol + " and font size " + font + ".");
  }
  return metrics;
};
var styleWrap = function styleWrap2(delim, toStyle, options, classes) {
  var newOptions = options.havingBaseStyle(toStyle);
  var span = makeSpan(classes.concat(newOptions.sizingClasses(options)), [delim], options);
  var delimSizeMultiplier = newOptions.sizeMultiplier / options.sizeMultiplier;
  span.height *= delimSizeMultiplier;
  span.depth *= delimSizeMultiplier;
  span.maxFontSize = newOptions.sizeMultiplier;
  return span;
};
var centerSpan = function centerSpan2(span, options, style) {
  var newOptions = options.havingBaseStyle(style);
  var shift = (1 - options.sizeMultiplier / newOptions.sizeMultiplier) * options.fontMetrics().axisHeight;
  span.classes.push("delimcenter");
  span.style.top = makeEm(shift);
  span.height -= shift;
  span.depth += shift;
};
var makeSmallDelim = function makeSmallDelim2(delim, style, center, options, mode, classes) {
  var text2 = makeSymbol(delim, "Main-Regular", mode, options);
  var span = styleWrap(text2, style, options, classes);
  if (center) {
    centerSpan(span, options, style);
  }
  return span;
};
var mathrmSize = function mathrmSize2(value, size, mode, options) {
  return makeSymbol(value, "Size" + size + "-Regular", mode, options);
};
var makeLargeDelim = function makeLargeDelim2(delim, size, center, options, mode, classes) {
  var inner2 = mathrmSize(delim, size, mode, options);
  var span = styleWrap(makeSpan(["delimsizing", "size" + size], [inner2], options), Style$1.TEXT, options, classes);
  if (center) {
    centerSpan(span, options, Style$1.TEXT);
  }
  return span;
};
var makeGlyphSpan = function makeGlyphSpan2(symbol, font, mode) {
  var sizeClass;
  if (font === "Size1-Regular") {
    sizeClass = "delim-size1";
  } else {
    sizeClass = "delim-size4";
  }
  var corner = makeSpan(["delimsizinginner", sizeClass], [makeSpan([], [makeSymbol(symbol, font, mode)])]);
  return {
    type: "elem",
    elem: corner
  };
};
var makeInner = function makeInner2(ch, height, options) {
  var width = fontMetricsData["Size4-Regular"][ch.charCodeAt(0)] ? fontMetricsData["Size4-Regular"][ch.charCodeAt(0)][4] : fontMetricsData["Size1-Regular"][ch.charCodeAt(0)][4];
  var path2 = new PathNode("inner", innerPath(ch, Math.round(1e3 * height)));
  var svgNode = new SvgNode([path2], {
    "width": makeEm(width),
    "height": makeEm(height),
    // Override CSS rule `.katex svg { width: 100% }`
    "style": "width:" + makeEm(width),
    "viewBox": "0 0 " + 1e3 * width + " " + Math.round(1e3 * height),
    "preserveAspectRatio": "xMinYMin"
  });
  var span = makeSvgSpan([], [svgNode], options);
  span.height = height;
  span.style.height = makeEm(height);
  span.style.width = makeEm(width);
  return {
    type: "elem",
    elem: span
  };
};
var lapInEms = 8e-3;
var lap = {
  type: "kern",
  size: -1 * lapInEms
};
var verts = /* @__PURE__ */ new Set(["|", "\\lvert", "\\rvert", "\\vert"]);
var doubleVerts = /* @__PURE__ */ new Set(["\\|", "\\lVert", "\\rVert", "\\Vert"]);
var makeStackedDelim = function makeStackedDelim2(delim, heightTotal, center, options, mode, classes) {
  var top;
  var middle;
  var repeat;
  var bottom;
  var svgLabel = "";
  var viewBoxWidth = 0;
  top = repeat = bottom = delim;
  middle = null;
  var font = "Size1-Regular";
  if (delim === "\\uparrow") {
    repeat = bottom = "\u23D0";
  } else if (delim === "\\Uparrow") {
    repeat = bottom = "\u2016";
  } else if (delim === "\\downarrow") {
    top = repeat = "\u23D0";
  } else if (delim === "\\Downarrow") {
    top = repeat = "\u2016";
  } else if (delim === "\\updownarrow") {
    top = "\\uparrow";
    repeat = "\u23D0";
    bottom = "\\downarrow";
  } else if (delim === "\\Updownarrow") {
    top = "\\Uparrow";
    repeat = "\u2016";
    bottom = "\\Downarrow";
  } else if (verts.has(delim)) {
    repeat = "\u2223";
    svgLabel = "vert";
    viewBoxWidth = 333;
  } else if (doubleVerts.has(delim)) {
    repeat = "\u2225";
    svgLabel = "doublevert";
    viewBoxWidth = 556;
  } else if (delim === "[" || delim === "\\lbrack") {
    top = "\u23A1";
    repeat = "\u23A2";
    bottom = "\u23A3";
    font = "Size4-Regular";
    svgLabel = "lbrack";
    viewBoxWidth = 667;
  } else if (delim === "]" || delim === "\\rbrack") {
    top = "\u23A4";
    repeat = "\u23A5";
    bottom = "\u23A6";
    font = "Size4-Regular";
    svgLabel = "rbrack";
    viewBoxWidth = 667;
  } else if (delim === "\\lfloor" || delim === "\u230A") {
    repeat = top = "\u23A2";
    bottom = "\u23A3";
    font = "Size4-Regular";
    svgLabel = "lfloor";
    viewBoxWidth = 667;
  } else if (delim === "\\lceil" || delim === "\u2308") {
    top = "\u23A1";
    repeat = bottom = "\u23A2";
    font = "Size4-Regular";
    svgLabel = "lceil";
    viewBoxWidth = 667;
  } else if (delim === "\\rfloor" || delim === "\u230B") {
    repeat = top = "\u23A5";
    bottom = "\u23A6";
    font = "Size4-Regular";
    svgLabel = "rfloor";
    viewBoxWidth = 667;
  } else if (delim === "\\rceil" || delim === "\u2309") {
    top = "\u23A4";
    repeat = bottom = "\u23A5";
    font = "Size4-Regular";
    svgLabel = "rceil";
    viewBoxWidth = 667;
  } else if (delim === "(" || delim === "\\lparen") {
    top = "\u239B";
    repeat = "\u239C";
    bottom = "\u239D";
    font = "Size4-Regular";
    svgLabel = "lparen";
    viewBoxWidth = 875;
  } else if (delim === ")" || delim === "\\rparen") {
    top = "\u239E";
    repeat = "\u239F";
    bottom = "\u23A0";
    font = "Size4-Regular";
    svgLabel = "rparen";
    viewBoxWidth = 875;
  } else if (delim === "\\{" || delim === "\\lbrace") {
    top = "\u23A7";
    middle = "\u23A8";
    bottom = "\u23A9";
    repeat = "\u23AA";
    font = "Size4-Regular";
  } else if (delim === "\\}" || delim === "\\rbrace") {
    top = "\u23AB";
    middle = "\u23AC";
    bottom = "\u23AD";
    repeat = "\u23AA";
    font = "Size4-Regular";
  } else if (delim === "\\lgroup" || delim === "\u27EE") {
    top = "\u23A7";
    bottom = "\u23A9";
    repeat = "\u23AA";
    font = "Size4-Regular";
  } else if (delim === "\\rgroup" || delim === "\u27EF") {
    top = "\u23AB";
    bottom = "\u23AD";
    repeat = "\u23AA";
    font = "Size4-Regular";
  } else if (delim === "\\lmoustache" || delim === "\u23B0") {
    top = "\u23A7";
    bottom = "\u23AD";
    repeat = "\u23AA";
    font = "Size4-Regular";
  } else if (delim === "\\rmoustache" || delim === "\u23B1") {
    top = "\u23AB";
    bottom = "\u23A9";
    repeat = "\u23AA";
    font = "Size4-Regular";
  }
  var topMetrics = getMetrics(top, font, mode);
  var topHeightTotal = topMetrics.height + topMetrics.depth;
  var repeatMetrics = getMetrics(repeat, font, mode);
  var repeatHeightTotal = repeatMetrics.height + repeatMetrics.depth;
  var bottomMetrics = getMetrics(bottom, font, mode);
  var bottomHeightTotal = bottomMetrics.height + bottomMetrics.depth;
  var middleHeightTotal = 0;
  var middleFactor = 1;
  if (middle !== null) {
    var middleMetrics = getMetrics(middle, font, mode);
    middleHeightTotal = middleMetrics.height + middleMetrics.depth;
    middleFactor = 2;
  }
  var minHeight = topHeightTotal + bottomHeightTotal + middleHeightTotal;
  var repeatCount = Math.max(0, Math.ceil((heightTotal - minHeight) / (middleFactor * repeatHeightTotal)));
  var realHeightTotal = minHeight + repeatCount * middleFactor * repeatHeightTotal;
  var axisHeight = options.fontMetrics().axisHeight;
  if (center) {
    axisHeight *= options.sizeMultiplier;
  }
  var depth = realHeightTotal / 2 - axisHeight;
  var stack = [];
  if (svgLabel.length > 0) {
    var midHeight = realHeightTotal - topHeightTotal - bottomHeightTotal;
    var viewBoxHeight = Math.round(realHeightTotal * 1e3);
    var pathStr = tallDelim(svgLabel, Math.round(midHeight * 1e3));
    var path2 = new PathNode(svgLabel, pathStr);
    var width = makeEm(viewBoxWidth / 1e3);
    var height = makeEm(viewBoxHeight / 1e3);
    var svg = new SvgNode([path2], {
      "width": width,
      "height": height,
      "viewBox": "0 0 " + viewBoxWidth + " " + viewBoxHeight
    });
    var wrapper = makeSvgSpan([], [svg], options);
    wrapper.height = viewBoxHeight / 1e3;
    wrapper.style.width = width;
    wrapper.style.height = height;
    stack.push({
      type: "elem",
      elem: wrapper
    });
  } else {
    stack.push(makeGlyphSpan(bottom, font, mode));
    stack.push(lap);
    if (middle === null) {
      var innerHeight = realHeightTotal - topHeightTotal - bottomHeightTotal + 2 * lapInEms;
      stack.push(makeInner(repeat, innerHeight, options));
    } else {
      var _innerHeight = (realHeightTotal - topHeightTotal - bottomHeightTotal - middleHeightTotal) / 2 + 2 * lapInEms;
      stack.push(makeInner(repeat, _innerHeight, options));
      stack.push(lap);
      stack.push(makeGlyphSpan(middle, font, mode));
      stack.push(lap);
      stack.push(makeInner(repeat, _innerHeight, options));
    }
    stack.push(lap);
    stack.push(makeGlyphSpan(top, font, mode));
  }
  var newOptions = options.havingBaseStyle(Style$1.TEXT);
  var inner2 = makeVList({
    positionType: "bottom",
    positionData: depth,
    children: stack
  });
  return styleWrap(makeSpan(["delimsizing", "mult"], [inner2], newOptions), Style$1.TEXT, options, classes);
};
var vbPad = 80;
var emPad = 0.08;
var sqrtSvg = function sqrtSvg2(sqrtName, height, viewBoxHeight, extraVinculum, options) {
  var path2 = sqrtPath(sqrtName, extraVinculum, viewBoxHeight);
  var pathNode = new PathNode(sqrtName, path2);
  var svg = new SvgNode([pathNode], {
    // Note: 1000:1 ratio of viewBox to document em width.
    "width": "400em",
    "height": makeEm(height),
    "viewBox": "0 0 400000 " + viewBoxHeight,
    "preserveAspectRatio": "xMinYMin slice"
  });
  return makeSvgSpan(["hide-tail"], [svg], options);
};
var makeSqrtImage = function makeSqrtImage2(height, options) {
  var newOptions = options.havingBaseSizing();
  var delim = traverseSequence("\\surd", height * newOptions.sizeMultiplier, stackLargeDelimiterSequence, newOptions);
  var sizeMultiplier = newOptions.sizeMultiplier;
  var extraVinculum = Math.max(0, options.minRuleThickness - options.fontMetrics().sqrtRuleThickness);
  var span;
  var spanHeight;
  var texHeight;
  var viewBoxHeight;
  var advanceWidth;
  if (delim.type === "small") {
    viewBoxHeight = 1e3 + 1e3 * extraVinculum + vbPad;
    if (height < 1) {
      sizeMultiplier = 1;
    } else if (height < 1.4) {
      sizeMultiplier = 0.7;
    }
    spanHeight = (1 + extraVinculum + emPad) / sizeMultiplier;
    texHeight = (1 + extraVinculum) / sizeMultiplier;
    span = sqrtSvg("sqrtMain", spanHeight, viewBoxHeight, extraVinculum, options);
    span.style.minWidth = "0.853em";
    advanceWidth = 0.833 / sizeMultiplier;
  } else if (delim.type === "large") {
    viewBoxHeight = (1e3 + vbPad) * sizeToMaxHeight[delim.size];
    texHeight = (sizeToMaxHeight[delim.size] + extraVinculum) / sizeMultiplier;
    spanHeight = (sizeToMaxHeight[delim.size] + extraVinculum + emPad) / sizeMultiplier;
    span = sqrtSvg("sqrtSize" + delim.size, spanHeight, viewBoxHeight, extraVinculum, options);
    span.style.minWidth = "1.02em";
    advanceWidth = 1 / sizeMultiplier;
  } else {
    spanHeight = height + extraVinculum + emPad;
    texHeight = height + extraVinculum;
    viewBoxHeight = Math.floor(1e3 * height + extraVinculum) + vbPad;
    span = sqrtSvg("sqrtTall", spanHeight, viewBoxHeight, extraVinculum, options);
    span.style.minWidth = "0.742em";
    advanceWidth = 1.056;
  }
  span.height = texHeight;
  span.style.height = makeEm(spanHeight);
  return {
    span,
    advanceWidth,
    // Calculate the actual line width.
    // This actually should depend on the chosen font -- e.g. \boldmath
    // should use the thicker surd symbols from e.g. KaTeX_Main-Bold, and
    // have thicker rules.
    ruleWidth: (options.fontMetrics().sqrtRuleThickness + extraVinculum) * sizeMultiplier
  };
};
var stackLargeDelimiters = /* @__PURE__ */ new Set(["(", "\\lparen", ")", "\\rparen", "[", "\\lbrack", "]", "\\rbrack", "\\{", "\\lbrace", "\\}", "\\rbrace", "\\lfloor", "\\rfloor", "\u230A", "\u230B", "\\lceil", "\\rceil", "\u2308", "\u2309", "\\surd"]);
var stackAlwaysDelimiters = /* @__PURE__ */ new Set(["\\uparrow", "\\downarrow", "\\updownarrow", "\\Uparrow", "\\Downarrow", "\\Updownarrow", "|", "\\|", "\\vert", "\\Vert", "\\lvert", "\\rvert", "\\lVert", "\\rVert", "\\lgroup", "\\rgroup", "\u27EE", "\u27EF", "\\lmoustache", "\\rmoustache", "\u23B0", "\u23B1"]);
var stackNeverDelimiters = /* @__PURE__ */ new Set(["<", ">", "\\langle", "\\rangle", "/", "\\backslash", "\\lt", "\\gt"]);
var sizeToMaxHeight = [0, 1.2, 1.8, 2.4, 3];
var makeSizedDelim = function makeSizedDelim2(delim, size, options, mode, classes) {
  if (delim === "<" || delim === "\\lt" || delim === "\u27E8") {
    delim = "\\langle";
  } else if (delim === ">" || delim === "\\gt" || delim === "\u27E9") {
    delim = "\\rangle";
  }
  if (stackLargeDelimiters.has(delim) || stackNeverDelimiters.has(delim)) {
    return makeLargeDelim(delim, size, false, options, mode, classes);
  } else if (stackAlwaysDelimiters.has(delim)) {
    return makeStackedDelim(delim, sizeToMaxHeight[size], false, options, mode, classes);
  } else {
    throw new ParseError("Illegal delimiter: '" + delim + "'");
  }
};
var stackNeverDelimiterSequence = [{
  type: "small",
  style: Style$1.SCRIPTSCRIPT
}, {
  type: "small",
  style: Style$1.SCRIPT
}, {
  type: "small",
  style: Style$1.TEXT
}, {
  type: "large",
  size: 1
}, {
  type: "large",
  size: 2
}, {
  type: "large",
  size: 3
}, {
  type: "large",
  size: 4
}];
var stackAlwaysDelimiterSequence = [{
  type: "small",
  style: Style$1.SCRIPTSCRIPT
}, {
  type: "small",
  style: Style$1.SCRIPT
}, {
  type: "small",
  style: Style$1.TEXT
}, {
  type: "stack"
}];
var stackLargeDelimiterSequence = [{
  type: "small",
  style: Style$1.SCRIPTSCRIPT
}, {
  type: "small",
  style: Style$1.SCRIPT
}, {
  type: "small",
  style: Style$1.TEXT
}, {
  type: "large",
  size: 1
}, {
  type: "large",
  size: 2
}, {
  type: "large",
  size: 3
}, {
  type: "large",
  size: 4
}, {
  type: "stack"
}];
var delimTypeToFont = function delimTypeToFont2(type) {
  if (type.type === "small") {
    return "Main-Regular";
  } else if (type.type === "large") {
    return "Size" + type.size + "-Regular";
  } else if (type.type === "stack") {
    return "Size4-Regular";
  } else {
    var delimKind = type.type;
    throw new Error("Add support for delim type '" + delimKind + "' here.");
  }
};
var traverseSequence = function traverseSequence2(delim, height, sequence, options) {
  var start = Math.min(2, 3 - options.style.size);
  for (var i = start; i < sequence.length; i++) {
    var delimType = sequence[i];
    if (delimType.type === "stack") {
      break;
    }
    var metrics = getMetrics(delim, delimTypeToFont(delimType), "math");
    var heightDepth = metrics.height + metrics.depth;
    if (delimType.type === "small") {
      var newOptions = options.havingBaseStyle(delimType.style);
      heightDepth *= newOptions.sizeMultiplier;
    }
    if (heightDepth > height) {
      return delimType;
    }
  }
  return sequence[sequence.length - 1];
};
var makeCustomSizedDelim = function makeCustomSizedDelim2(delim, height, center, options, mode, classes) {
  if (delim === "<" || delim === "\\lt" || delim === "\u27E8") {
    delim = "\\langle";
  } else if (delim === ">" || delim === "\\gt" || delim === "\u27E9") {
    delim = "\\rangle";
  }
  var sequence;
  if (stackNeverDelimiters.has(delim)) {
    sequence = stackNeverDelimiterSequence;
  } else if (stackLargeDelimiters.has(delim)) {
    sequence = stackLargeDelimiterSequence;
  } else {
    sequence = stackAlwaysDelimiterSequence;
  }
  var delimType = traverseSequence(delim, height, sequence, options);
  if (delimType.type === "small") {
    return makeSmallDelim(delim, delimType.style, center, options, mode, classes);
  } else if (delimType.type === "large") {
    return makeLargeDelim(delim, delimType.size, center, options, mode, classes);
  } else {
    return makeStackedDelim(delim, height, center, options, mode, classes);
  }
};
var makeLeftRightDelim = function makeLeftRightDelim2(delim, height, depth, options, mode, classes) {
  var axisHeight = options.fontMetrics().axisHeight * options.sizeMultiplier;
  var delimiterFactor = 901;
  var delimiterExtend = 5 / options.fontMetrics().ptPerEm;
  var maxDistFromAxis = Math.max(height - axisHeight, depth + axisHeight);
  var totalHeight = Math.max(
    // In real TeX, calculations are done using integral values which are
    // 65536 per pt, or 655360 per em. So, the division here truncates in
    // TeX but doesn't here, producing different results. If we wanted to
    // exactly match TeX's calculation, we could do
    //   Math.floor(655360 * maxDistFromAxis / 500) *
    //    delimiterFactor / 655360
    // (To see the difference, compare
    //    x^{x^{\left(\rule{0.1em}{0.68em}\right)}}
    // in TeX and KaTeX)
    maxDistFromAxis / 500 * delimiterFactor,
    2 * maxDistFromAxis - delimiterExtend
  );
  return makeCustomSizedDelim(delim, totalHeight, true, options, mode, classes);
};
var delimiterSizes = {
  "\\bigl": {
    mclass: "mopen",
    size: 1
  },
  "\\Bigl": {
    mclass: "mopen",
    size: 2
  },
  "\\biggl": {
    mclass: "mopen",
    size: 3
  },
  "\\Biggl": {
    mclass: "mopen",
    size: 4
  },
  "\\bigr": {
    mclass: "mclose",
    size: 1
  },
  "\\Bigr": {
    mclass: "mclose",
    size: 2
  },
  "\\biggr": {
    mclass: "mclose",
    size: 3
  },
  "\\Biggr": {
    mclass: "mclose",
    size: 4
  },
  "\\bigm": {
    mclass: "mrel",
    size: 1
  },
  "\\Bigm": {
    mclass: "mrel",
    size: 2
  },
  "\\biggm": {
    mclass: "mrel",
    size: 3
  },
  "\\Biggm": {
    mclass: "mrel",
    size: 4
  },
  "\\big": {
    mclass: "mord",
    size: 1
  },
  "\\Big": {
    mclass: "mord",
    size: 2
  },
  "\\bigg": {
    mclass: "mord",
    size: 3
  },
  "\\Bigg": {
    mclass: "mord",
    size: 4
  }
};
var delimiters = /* @__PURE__ */ new Set(["(", "\\lparen", ")", "\\rparen", "[", "\\lbrack", "]", "\\rbrack", "\\{", "\\lbrace", "\\}", "\\rbrace", "\\lfloor", "\\rfloor", "\u230A", "\u230B", "\\lceil", "\\rceil", "\u2308", "\u2309", "<", ">", "\\langle", "\u27E8", "\\rangle", "\u27E9", "\\lt", "\\gt", "\\lvert", "\\rvert", "\\lVert", "\\rVert", "\\lgroup", "\\rgroup", "\u27EE", "\u27EF", "\\lmoustache", "\\rmoustache", "\u23B0", "\u23B1", "/", "\\backslash", "|", "\\vert", "\\|", "\\Vert", "\\uparrow", "\\Uparrow", "\\downarrow", "\\Downarrow", "\\updownarrow", "\\Updownarrow", "."]);
function isMiddleDelimNode(node) {
  return "isMiddle" in node;
}
function checkDelimiter(delim, context) {
  var symDelim = checkSymbolNodeType(delim);
  if (symDelim && delimiters.has(symDelim.text)) {
    return symDelim;
  } else if (symDelim) {
    throw new ParseError("Invalid delimiter '" + symDelim.text + "' after '" + context.funcName + "'", delim);
  } else {
    throw new ParseError("Invalid delimiter type '" + delim.type + "'", delim);
  }
}
defineFunction({
  type: "delimsizing",
  names: ["\\bigl", "\\Bigl", "\\biggl", "\\Biggl", "\\bigr", "\\Bigr", "\\biggr", "\\Biggr", "\\bigm", "\\Bigm", "\\biggm", "\\Biggm", "\\big", "\\Big", "\\bigg", "\\Bigg"],
  props: {
    numArgs: 1,
    argTypes: ["primitive"]
  },
  handler: (context, args) => {
    var delim = checkDelimiter(args[0], context);
    return {
      type: "delimsizing",
      mode: context.parser.mode,
      size: delimiterSizes[context.funcName].size,
      mclass: delimiterSizes[context.funcName].mclass,
      delim: delim.text
    };
  },
  htmlBuilder: (group, options) => {
    if (group.delim === ".") {
      return makeSpan([group.mclass]);
    }
    return makeSizedDelim(group.delim, group.size, options, group.mode, [group.mclass]);
  },
  mathmlBuilder: (group) => {
    var children = [];
    if (group.delim !== ".") {
      children.push(makeText(group.delim, group.mode));
    }
    var node = new MathNode("mo", children);
    if (group.mclass === "mopen" || group.mclass === "mclose") {
      node.setAttribute("fence", "true");
    } else {
      node.setAttribute("fence", "false");
    }
    node.setAttribute("stretchy", "true");
    var size = makeEm(sizeToMaxHeight[group.size]);
    node.setAttribute("minsize", size);
    node.setAttribute("maxsize", size);
    return node;
  }
});
function assertParsed(group) {
  if (!group.body) {
    throw new Error("Bug: The leftright ParseNode wasn't fully parsed.");
  }
}
defineFunction({
  type: "leftright-right",
  names: ["\\right"],
  props: {
    numArgs: 1,
    primitive: true
  },
  handler: (context, args) => {
    var color = context.parser.gullet.macros.get("\\current@color");
    if (color && typeof color !== "string") {
      throw new ParseError("\\current@color set to non-string in \\right");
    }
    return {
      type: "leftright-right",
      mode: context.parser.mode,
      delim: checkDelimiter(args[0], context).text,
      color
      // undefined if not set via \color
    };
  }
});
defineFunction({
  type: "leftright",
  names: ["\\left"],
  props: {
    numArgs: 1,
    primitive: true
  },
  handler: (context, args) => {
    var delim = checkDelimiter(args[0], context);
    var parser = context.parser;
    ++parser.leftrightDepth;
    var body = parser.parseExpression(false);
    --parser.leftrightDepth;
    parser.expect("\\right", false);
    var right = assertNodeType(parser.parseFunction(), "leftright-right");
    return {
      type: "leftright",
      mode: parser.mode,
      body,
      left: delim.text,
      right: right.delim,
      rightColor: right.color
    };
  },
  htmlBuilder: (group, options) => {
    assertParsed(group);
    var inner2 = buildExpression$1(group.body, options, true, ["mopen", "mclose"]);
    var innerHeight = 0;
    var innerDepth = 0;
    var hadMiddle = false;
    for (var i = 0; i < inner2.length; i++) {
      var node = inner2[i];
      if (isMiddleDelimNode(node)) {
        hadMiddle = true;
      } else {
        innerHeight = Math.max(inner2[i].height, innerHeight);
        innerDepth = Math.max(inner2[i].depth, innerDepth);
      }
    }
    innerHeight *= options.sizeMultiplier;
    innerDepth *= options.sizeMultiplier;
    var leftDelim;
    if (group.left === ".") {
      leftDelim = makeNullDelimiter(options, ["mopen"]);
    } else {
      leftDelim = makeLeftRightDelim(group.left, innerHeight, innerDepth, options, group.mode, ["mopen"]);
    }
    inner2.unshift(leftDelim);
    if (hadMiddle) {
      for (var _i = 1; _i < inner2.length; _i++) {
        var middleDelim = inner2[_i];
        if (isMiddleDelimNode(middleDelim)) {
          var isMiddle = middleDelim.isMiddle;
          inner2[_i] = makeLeftRightDelim(isMiddle.delim, innerHeight, innerDepth, isMiddle.options, group.mode, []);
        }
      }
    }
    var rightDelim;
    if (group.right === ".") {
      rightDelim = makeNullDelimiter(options, ["mclose"]);
    } else {
      var colorOptions = group.rightColor ? options.withColor(group.rightColor) : options;
      rightDelim = makeLeftRightDelim(group.right, innerHeight, innerDepth, colorOptions, group.mode, ["mclose"]);
    }
    inner2.push(rightDelim);
    return makeSpan(["minner"], inner2, options);
  },
  mathmlBuilder: (group, options) => {
    assertParsed(group);
    var inner2 = buildExpression2(group.body, options);
    if (group.left !== ".") {
      var leftNode = new MathNode("mo", [makeText(group.left, group.mode)]);
      leftNode.setAttribute("fence", "true");
      inner2.unshift(leftNode);
    }
    if (group.right !== ".") {
      var rightNode = new MathNode("mo", [makeText(group.right, group.mode)]);
      rightNode.setAttribute("fence", "true");
      if (group.rightColor) {
        rightNode.setAttribute("mathcolor", group.rightColor);
      }
      inner2.push(rightNode);
    }
    return makeRow(inner2);
  }
});
defineFunction({
  type: "middle",
  names: ["\\middle"],
  props: {
    numArgs: 1,
    primitive: true
  },
  handler: (context, args) => {
    var delim = checkDelimiter(args[0], context);
    if (!context.parser.leftrightDepth) {
      throw new ParseError("\\middle without preceding \\left", delim);
    }
    return {
      type: "middle",
      mode: context.parser.mode,
      delim: delim.text
    };
  },
  htmlBuilder: (group, options) => {
    var middleDelim;
    if (group.delim === ".") {
      middleDelim = makeNullDelimiter(options, []);
    } else {
      middleDelim = makeSizedDelim(group.delim, 1, options, group.mode, []);
      middleDelim.isMiddle = {
        delim: group.delim,
        options
      };
    }
    return middleDelim;
  },
  mathmlBuilder: (group, options) => {
    var textNode = group.delim === "\\vert" || group.delim === "|" ? makeText("|", "text") : makeText(group.delim, group.mode);
    var middleNode = new MathNode("mo", [textNode]);
    middleNode.setAttribute("fence", "true");
    middleNode.setAttribute("lspace", "0.05em");
    middleNode.setAttribute("rspace", "0.05em");
    return middleNode;
  }
});
var htmlBuilder$7 = (group, options) => {
  var inner2 = wrapFragment(buildGroup$1(group.body, options), options);
  var label = group.label.slice(1);
  var scale = options.sizeMultiplier;
  var img;
  var imgShift;
  var isSingleChar = isCharacterBox(group.body);
  if (label === "sout") {
    img = makeSpan(["stretchy", "sout"]);
    img.height = options.fontMetrics().defaultRuleThickness / scale;
    imgShift = -0.5 * options.fontMetrics().xHeight;
  } else if (label === "phase") {
    var lineWeight = calculateSize({
      number: 0.6,
      unit: "pt"
    }, options);
    var clearance = calculateSize({
      number: 0.35,
      unit: "ex"
    }, options);
    var newOptions = options.havingBaseSizing();
    scale = scale / newOptions.sizeMultiplier;
    var angleHeight = inner2.height + inner2.depth + lineWeight + clearance;
    inner2.style.paddingLeft = makeEm(angleHeight / 2 + lineWeight);
    var viewBoxHeight = Math.floor(1e3 * angleHeight * scale);
    var path2 = phasePath(viewBoxHeight);
    var svgNode = new SvgNode([new PathNode("phase", path2)], {
      "width": "400em",
      "height": makeEm(viewBoxHeight / 1e3),
      "viewBox": "0 0 400000 " + viewBoxHeight,
      "preserveAspectRatio": "xMinYMin slice"
    });
    img = makeSvgSpan(["hide-tail"], [svgNode], options);
    img.style.height = makeEm(angleHeight);
    imgShift = inner2.depth + lineWeight + clearance;
  } else {
    if (/cancel/.test(label)) {
      if (!isSingleChar) {
        inner2.classes.push("cancel-pad");
      }
    } else if (label === "angl") {
      inner2.classes.push("anglpad");
    } else {
      inner2.classes.push("boxpad");
    }
    var topPad;
    var bottomPad;
    var ruleThickness = 0;
    if (/box/.test(label)) {
      ruleThickness = Math.max(
        options.fontMetrics().fboxrule,
        // default
        options.minRuleThickness
      );
      topPad = options.fontMetrics().fboxsep + (label === "colorbox" ? 0 : ruleThickness);
      bottomPad = topPad;
    } else if (label === "angl") {
      ruleThickness = Math.max(options.fontMetrics().defaultRuleThickness, options.minRuleThickness);
      topPad = 4 * ruleThickness;
      bottomPad = Math.max(0, 0.25 - inner2.depth);
    } else {
      topPad = isSingleChar ? 0.2 : 0;
      bottomPad = topPad;
    }
    img = stretchyEnclose(inner2, label, topPad, bottomPad, options);
    if (/fbox|boxed|fcolorbox/.test(label)) {
      img.style.borderStyle = "solid";
      img.style.borderWidth = makeEm(ruleThickness);
    } else if (label === "angl" && ruleThickness !== 0.049) {
      img.style.borderTopWidth = makeEm(ruleThickness);
      img.style.borderRightWidth = makeEm(ruleThickness);
    }
    imgShift = inner2.depth + bottomPad;
    if (group.backgroundColor) {
      img.style.backgroundColor = group.backgroundColor;
      if (group.borderColor) {
        img.style.borderColor = group.borderColor;
      }
    }
  }
  var vlist;
  if (group.backgroundColor) {
    vlist = makeVList({
      positionType: "individualShift",
      children: [
        // Put the color background behind inner;
        {
          type: "elem",
          elem: img,
          shift: imgShift
        },
        {
          type: "elem",
          elem: inner2,
          shift: 0
        }
      ]
    });
  } else {
    var classes = /cancel|phase/.test(label) ? ["svg-align"] : [];
    vlist = makeVList({
      positionType: "individualShift",
      children: [
        // Write the \cancel stroke on top of inner.
        {
          type: "elem",
          elem: inner2,
          shift: 0
        },
        {
          type: "elem",
          elem: img,
          shift: imgShift,
          wrapperClasses: classes
        }
      ]
    });
  }
  if (/cancel/.test(label)) {
    vlist.height = inner2.height;
    vlist.depth = inner2.depth;
  }
  if (/cancel/.test(label) && !isSingleChar) {
    return makeSpan(["mord", "cancel-lap"], [vlist], options);
  } else {
    return makeSpan(["mord"], [vlist], options);
  }
};
var mathmlBuilder$6 = (group, options) => {
  var fboxsep;
  var node = new MathNode(group.label.includes("colorbox") ? "mpadded" : "menclose", [buildGroup2(group.body, options)]);
  switch (group.label) {
    case "\\cancel":
      node.setAttribute("notation", "updiagonalstrike");
      break;
    case "\\bcancel":
      node.setAttribute("notation", "downdiagonalstrike");
      break;
    case "\\phase":
      node.setAttribute("notation", "phasorangle");
      break;
    case "\\sout":
      node.setAttribute("notation", "horizontalstrike");
      break;
    case "\\fbox":
      node.setAttribute("notation", "box");
      break;
    case "\\angl":
      node.setAttribute("notation", "actuarial");
      break;
    case "\\fcolorbox":
    case "\\colorbox":
      fboxsep = options.fontMetrics().fboxsep * options.fontMetrics().ptPerEm;
      node.setAttribute("width", "+" + 2 * fboxsep + "pt");
      node.setAttribute("height", "+" + 2 * fboxsep + "pt");
      node.setAttribute("lspace", fboxsep + "pt");
      node.setAttribute("voffset", fboxsep + "pt");
      if (group.label === "\\fcolorbox") {
        var thk = Math.max(
          options.fontMetrics().fboxrule,
          // default
          options.minRuleThickness
        );
        node.setAttribute("style", "border: " + makeEm(thk) + " solid " + group.borderColor);
      }
      break;
    case "\\xcancel":
      node.setAttribute("notation", "updiagonalstrike downdiagonalstrike");
      break;
  }
  if (group.backgroundColor) {
    node.setAttribute("mathbackground", group.backgroundColor);
  }
  return node;
};
defineFunction({
  type: "enclose",
  names: ["\\colorbox"],
  props: {
    numArgs: 2,
    allowedInText: true,
    argTypes: ["color", "hbox"]
  },
  handler(_ref, args, optArgs) {
    var {
      parser,
      funcName
    } = _ref;
    var color = assertNodeType(args[0], "color-token").color;
    var body = args[1];
    return {
      type: "enclose",
      mode: parser.mode,
      label: funcName,
      backgroundColor: color,
      body
    };
  },
  htmlBuilder: htmlBuilder$7,
  mathmlBuilder: mathmlBuilder$6
});
defineFunction({
  type: "enclose",
  names: ["\\fcolorbox"],
  props: {
    numArgs: 3,
    allowedInText: true,
    argTypes: ["color", "color", "hbox"]
  },
  handler(_ref2, args, optArgs) {
    var {
      parser,
      funcName
    } = _ref2;
    var borderColor = assertNodeType(args[0], "color-token").color;
    var backgroundColor = assertNodeType(args[1], "color-token").color;
    var body = args[2];
    return {
      type: "enclose",
      mode: parser.mode,
      label: funcName,
      backgroundColor,
      borderColor,
      body
    };
  },
  htmlBuilder: htmlBuilder$7,
  mathmlBuilder: mathmlBuilder$6
});
defineFunction({
  type: "enclose",
  names: ["\\fbox"],
  props: {
    numArgs: 1,
    argTypes: ["hbox"],
    allowedInText: true
  },
  handler(_ref3, args) {
    var {
      parser
    } = _ref3;
    return {
      type: "enclose",
      mode: parser.mode,
      label: "\\fbox",
      body: args[0]
    };
  }
});
defineFunction({
  type: "enclose",
  names: ["\\cancel", "\\bcancel", "\\xcancel", "\\phase"],
  props: {
    numArgs: 1
  },
  handler(_ref4, args) {
    var {
      parser,
      funcName
    } = _ref4;
    var body = args[0];
    return {
      type: "enclose",
      mode: parser.mode,
      label: funcName,
      body
    };
  },
  htmlBuilder: htmlBuilder$7,
  mathmlBuilder: mathmlBuilder$6
});
defineFunction({
  type: "enclose",
  names: ["\\sout"],
  props: {
    numArgs: 1,
    allowedInText: true
  },
  handler(_ref5, args) {
    var {
      parser,
      funcName
    } = _ref5;
    if (parser.mode === "math") {
      parser.settings.reportNonstrict("mathVsSout", "LaTeX's \\sout works only in text mode");
    }
    var body = args[0];
    return {
      type: "enclose",
      mode: parser.mode,
      label: funcName,
      body
    };
  },
  htmlBuilder: htmlBuilder$7,
  mathmlBuilder: mathmlBuilder$6
});
defineFunction({
  type: "enclose",
  names: ["\\angl"],
  props: {
    numArgs: 1,
    argTypes: ["hbox"],
    allowedInText: false
  },
  handler(_ref6, args) {
    var {
      parser
    } = _ref6;
    return {
      type: "enclose",
      mode: parser.mode,
      label: "\\angl",
      body: args[0]
    };
  }
});
var _environments = {};
function defineEnvironment(_ref) {
  var {
    type,
    names,
    props,
    handler,
    htmlBuilder: htmlBuilder3,
    mathmlBuilder: mathmlBuilder3
  } = _ref;
  var data = {
    type,
    numArgs: props.numArgs || 0,
    allowedInText: false,
    numOptionalArgs: 0,
    handler
  };
  for (var i = 0; i < names.length; ++i) {
    _environments[names[i]] = data;
  }
  if (htmlBuilder3) {
    _htmlGroupBuilders[type] = htmlBuilder3;
  }
  if (mathmlBuilder3) {
    _mathmlGroupBuilders[type] = mathmlBuilder3;
  }
}
var _macros = {};
function defineMacro(name2, body) {
  _macros[name2] = body;
}
var SourceLocation = class _SourceLocation {
  // End offset, zero-based exclusive.
  constructor(lexer, start, end) {
    this.lexer = void 0;
    this.start = void 0;
    this.end = void 0;
    this.lexer = lexer;
    this.start = start;
    this.end = end;
  }
  /**
   * Merges two `SourceLocation`s from location providers, given they are
   * provided in order of appearance.
   * - Returns the first one's location if only the first is provided.
   * - Returns a merged range of the first and the last if both are provided
   *   and their lexers match.
   * - Otherwise, returns null.
   */
  static range(first, second) {
    if (!second) {
      return first && first.loc;
    } else if (!first || !first.loc || !second.loc || first.loc.lexer !== second.loc.lexer) {
      return null;
    } else {
      return new _SourceLocation(first.loc.lexer, first.loc.start, second.loc.end);
    }
  }
};
var Token = class _Token {
  // used in \noexpand
  constructor(text2, loc) {
    this.text = void 0;
    this.loc = void 0;
    this.noexpand = void 0;
    this.treatAsRelax = void 0;
    this.text = text2;
    this.loc = loc;
  }
  /**
   * Given a pair of tokens (this and endToken), compute a `Token` encompassing
   * the whole input range enclosed by these two.
   */
  range(endToken, text2) {
    return new _Token(text2, SourceLocation.range(this, endToken));
  }
};
function getHLines(parser) {
  var hlineInfo = [];
  parser.consumeSpaces();
  var nxt = parser.fetch().text;
  if (nxt === "\\relax") {
    parser.consume();
    parser.consumeSpaces();
    nxt = parser.fetch().text;
  }
  while (nxt === "\\hline" || nxt === "\\hdashline") {
    parser.consume();
    hlineInfo.push(nxt === "\\hdashline");
    parser.consumeSpaces();
    nxt = parser.fetch().text;
  }
  return hlineInfo;
}
var validateAmsEnvironmentContext = (context) => {
  var settings = context.parser.settings;
  if (!settings.displayMode) {
    throw new ParseError("{" + context.envName + "} can be used only in display mode.");
  }
};
var gatherEnvironments = /* @__PURE__ */ new Set(["gather", "gather*"]);
function getAutoTag(name2) {
  if (!name2.includes("ed")) {
    return !name2.includes("*");
  }
}
function parseArray(parser, _ref, style) {
  var {
    hskipBeforeAndAfter,
    addJot,
    cols,
    arraystretch,
    colSeparationType,
    autoTag,
    singleRow,
    emptySingleRow,
    maxNumCols,
    leqno
  } = _ref;
  parser.gullet.beginGroup();
  if (!singleRow) {
    parser.gullet.macros.set("\\cr", "\\\\\\relax");
  }
  if (!arraystretch) {
    var stretch = parser.gullet.expandMacroAsText("\\arraystretch");
    if (stretch == null) {
      arraystretch = 1;
    } else {
      arraystretch = parseFloat(stretch);
      if (!arraystretch || arraystretch < 0) {
        throw new ParseError("Invalid \\arraystretch: " + stretch);
      }
    }
  }
  parser.gullet.beginGroup();
  var row = [];
  var body = [row];
  var rowGaps = [];
  var hLinesBeforeRow = [];
  var tags = autoTag != null ? [] : void 0;
  function beginRow() {
    if (autoTag) {
      parser.gullet.macros.set("\\@eqnsw", "1", true);
    }
  }
  function endRow() {
    if (tags) {
      if (parser.gullet.macros.get("\\df@tag")) {
        tags.push(parser.subparse([new Token("\\df@tag")]));
        parser.gullet.macros.set("\\df@tag", void 0, true);
      } else {
        tags.push(Boolean(autoTag) && parser.gullet.macros.get("\\@eqnsw") === "1");
      }
    }
  }
  beginRow();
  hLinesBeforeRow.push(getHLines(parser));
  while (true) {
    var cellBody = parser.parseExpression(false, singleRow ? "\\end" : "\\\\");
    parser.gullet.endGroup();
    parser.gullet.beginGroup();
    var cell = {
      type: "ordgroup",
      mode: parser.mode,
      body: cellBody
    };
    if (style) {
      cell = {
        type: "styling",
        mode: parser.mode,
        style,
        resetFont: true,
        body: [cell]
      };
    }
    row.push(cell);
    var next = parser.fetch().text;
    if (next === "&") {
      if (maxNumCols && row.length === maxNumCols) {
        if (singleRow || colSeparationType) {
          throw new ParseError("Too many tab characters: &", parser.nextToken);
        } else {
          parser.settings.reportNonstrict("textEnv", "Too few columns specified in the {array} column argument.");
        }
      }
      parser.consume();
    } else if (next === "\\end") {
      endRow();
      if (row.length === 1 && cell.type === "styling" && cell.body.length === 1 && cell.body[0].type === "ordgroup" && cell.body[0].body.length === 0 && (body.length > 1 || !emptySingleRow)) {
        body.pop();
      }
      if (hLinesBeforeRow.length < body.length + 1) {
        hLinesBeforeRow.push([]);
      }
      break;
    } else if (next === "\\\\") {
      parser.consume();
      var size = void 0;
      if (parser.gullet.future().text !== " ") {
        size = parser.parseSizeGroup(true);
      }
      rowGaps.push(size ? size.value : null);
      endRow();
      hLinesBeforeRow.push(getHLines(parser));
      row = [];
      body.push(row);
      beginRow();
    } else {
      throw new ParseError("Expected & or \\\\ or \\cr or \\end", parser.nextToken);
    }
  }
  parser.gullet.endGroup();
  parser.gullet.endGroup();
  return {
    type: "array",
    mode: parser.mode,
    addJot,
    arraystretch,
    body,
    cols,
    rowGaps,
    hskipBeforeAndAfter,
    hLinesBeforeRow,
    colSeparationType,
    tags,
    leqno
  };
}
function dCellStyle(envName) {
  if (envName.slice(0, 1) === "d") {
    return "display";
  } else {
    return "text";
  }
}
var htmlBuilder$6 = function htmlBuilder(group, options) {
  var r;
  var c;
  var nr = group.body.length;
  var hLinesBeforeRow = group.hLinesBeforeRow;
  var nc = 0;
  var body = new Array(nr);
  var hlines = [];
  var ruleThickness = Math.max(
    // From LaTeX \showthe\arrayrulewidth. Equals 0.04 em.
    options.fontMetrics().arrayRuleWidth,
    options.minRuleThickness
  );
  var pt = 1 / options.fontMetrics().ptPerEm;
  var arraycolsep = 5 * pt;
  if (group.colSeparationType && group.colSeparationType === "small") {
    var localMultiplier = options.havingStyle(Style$1.SCRIPT).sizeMultiplier;
    arraycolsep = 0.2778 * (localMultiplier / options.sizeMultiplier);
  }
  var baselineskip = group.colSeparationType === "CD" ? calculateSize({
    number: 3,
    unit: "ex"
  }, options) : 12 * pt;
  var jot = 3 * pt;
  var arrayskip = group.arraystretch * baselineskip;
  var arstrutHeight = 0.7 * arrayskip;
  var arstrutDepth = 0.3 * arrayskip;
  var totalHeight = 0;
  function setHLinePos(hlinesInGap) {
    for (var i = 0; i < hlinesInGap.length; ++i) {
      if (i > 0) {
        totalHeight += 0.25;
      }
      hlines.push({
        pos: totalHeight,
        isDashed: hlinesInGap[i]
      });
    }
  }
  setHLinePos(hLinesBeforeRow[0]);
  for (r = 0; r < group.body.length; ++r) {
    var inrow = group.body[r];
    var height = arstrutHeight;
    var depth = arstrutDepth;
    if (nc < inrow.length) {
      nc = inrow.length;
    }
    var outrow = {
      cells: new Array(inrow.length),
      height: 0,
      depth: 0,
      pos: 0
    };
    for (c = 0; c < inrow.length; ++c) {
      var elt = buildGroup$1(inrow[c], options);
      if (depth < elt.depth) {
        depth = elt.depth;
      }
      if (height < elt.height) {
        height = elt.height;
      }
      outrow.cells[c] = elt;
    }
    var rowGap = group.rowGaps[r];
    var gap = 0;
    if (rowGap) {
      gap = calculateSize(rowGap, options);
      if (gap > 0) {
        gap += arstrutDepth;
        if (depth < gap) {
          depth = gap;
        }
        gap = 0;
      }
    }
    if (group.addJot && r < group.body.length - 1) {
      depth += jot;
    }
    outrow.height = height;
    outrow.depth = depth;
    totalHeight += height;
    outrow.pos = totalHeight;
    totalHeight += depth + gap;
    body[r] = outrow;
    setHLinePos(hLinesBeforeRow[r + 1]);
  }
  var offset = totalHeight / 2 + options.fontMetrics().axisHeight;
  var colDescriptions = group.cols || [];
  var cols = [];
  var colSep;
  var colDescrNum;
  var tagSpans = [];
  if (group.tags && group.tags.some((tag2) => tag2)) {
    for (r = 0; r < nr; ++r) {
      var rw = body[r];
      var shift = rw.pos - offset;
      var tag = group.tags[r];
      var tagSpan = void 0;
      if (tag === true) {
        tagSpan = makeSpan(["eqn-num"], [], options);
      } else if (tag === false) {
        tagSpan = makeSpan([], [], options);
      } else {
        tagSpan = makeSpan([], buildExpression$1(tag, options, true), options);
      }
      tagSpan.depth = rw.depth;
      tagSpan.height = rw.height;
      tagSpans.push({
        type: "elem",
        elem: tagSpan,
        shift
      });
    }
  }
  for (
    c = 0, colDescrNum = 0;
    // Continue while either there are more columns or more column
    // descriptions, so trailing separators don't get lost.
    c < nc || colDescrNum < colDescriptions.length;
    ++c, ++colDescrNum
  ) {
    var _colDescr3;
    var colDescr = colDescriptions[colDescrNum];
    var firstSeparator = true;
    while (((_colDescr = colDescr) == null ? void 0 : _colDescr.type) === "separator") {
      var _colDescr;
      if (!firstSeparator) {
        colSep = makeSpan(["arraycolsep"], []);
        colSep.style.width = makeEm(options.fontMetrics().doubleRuleSep);
        cols.push(colSep);
      }
      if (colDescr.separator === "|" || colDescr.separator === ":") {
        var lineType = colDescr.separator === "|" ? "solid" : "dashed";
        var separator = makeSpan(["vertical-separator"], [], options);
        separator.style.height = makeEm(totalHeight);
        separator.style.borderRightWidth = makeEm(ruleThickness);
        separator.style.borderRightStyle = lineType;
        separator.style.margin = "0 " + makeEm(-ruleThickness / 2);
        var _shift = totalHeight - offset;
        if (_shift) {
          separator.style.verticalAlign = makeEm(-_shift);
        }
        cols.push(separator);
      } else {
        throw new ParseError("Invalid separator type: " + colDescr.separator);
      }
      colDescrNum++;
      colDescr = colDescriptions[colDescrNum];
      firstSeparator = false;
    }
    if (c >= nc) {
      continue;
    }
    var sepwidth = void 0;
    if (c > 0 || group.hskipBeforeAndAfter) {
      var _colDescr$pregap, _colDescr2;
      sepwidth = (_colDescr$pregap = (_colDescr2 = colDescr) == null ? void 0 : _colDescr2.pregap) != null ? _colDescr$pregap : arraycolsep;
      if (sepwidth !== 0) {
        colSep = makeSpan(["arraycolsep"], []);
        colSep.style.width = makeEm(sepwidth);
        cols.push(colSep);
      }
    }
    var colElems = [];
    for (r = 0; r < nr; ++r) {
      var row = body[r];
      var elem = row.cells[c];
      if (!elem) {
        continue;
      }
      var _shift2 = row.pos - offset;
      elem.depth = row.depth;
      elem.height = row.height;
      colElems.push({
        type: "elem",
        elem,
        shift: _shift2
      });
    }
    var colVList = makeVList({
      positionType: "individualShift",
      children: colElems
    });
    var colSpan = makeSpan(["col-align-" + (((_colDescr3 = colDescr) == null ? void 0 : _colDescr3.align) || "c")], [colVList]);
    cols.push(colSpan);
    if (c < nc - 1 || group.hskipBeforeAndAfter) {
      var _colDescr$postgap, _colDescr4;
      sepwidth = (_colDescr$postgap = (_colDescr4 = colDescr) == null ? void 0 : _colDescr4.postgap) != null ? _colDescr$postgap : arraycolsep;
      if (sepwidth !== 0) {
        colSep = makeSpan(["arraycolsep"], []);
        colSep.style.width = makeEm(sepwidth);
        cols.push(colSep);
      }
    }
  }
  var tableBody = makeSpan(["mtable"], cols);
  if (hlines.length > 0) {
    var line = makeLineSpan("hline", options, ruleThickness);
    var dashes = makeLineSpan("hdashline", options, ruleThickness);
    var vListElems = [{
      type: "elem",
      elem: tableBody,
      shift: 0
    }];
    while (hlines.length > 0) {
      var hline = hlines.pop();
      var lineShift = hline.pos - offset;
      if (hline.isDashed) {
        vListElems.push({
          type: "elem",
          elem: dashes,
          shift: lineShift
        });
      } else {
        vListElems.push({
          type: "elem",
          elem: line,
          shift: lineShift
        });
      }
    }
    tableBody = makeVList({
      positionType: "individualShift",
      children: vListElems
    });
  }
  if (tagSpans.length === 0) {
    return makeSpan(["mord"], [tableBody], options);
  } else {
    var eqnNumCol = makeVList({
      positionType: "individualShift",
      children: tagSpans
    });
    var tagCol = makeSpan(["tag"], [eqnNumCol], options);
    return makeFragment([tableBody, tagCol]);
  }
};
var alignMap = {
  c: "center ",
  l: "left ",
  r: "right "
};
var mathmlBuilder$5 = function mathmlBuilder(group, options) {
  var tbl = [];
  var glue = new MathNode("mtd", [], ["mtr-glue"]);
  var tag = new MathNode("mtd", [], ["mml-eqn-num"]);
  for (var i = 0; i < group.body.length; i++) {
    var rw = group.body[i];
    var row = [];
    for (var j = 0; j < rw.length; j++) {
      row.push(new MathNode("mtd", [buildGroup2(rw[j], options)]));
    }
    if (group.tags && group.tags[i]) {
      row.unshift(glue);
      row.push(glue);
      if (group.leqno) {
        row.unshift(tag);
      } else {
        row.push(tag);
      }
    }
    tbl.push(new MathNode("mtr", row));
  }
  var table = new MathNode("mtable", tbl);
  var gap = group.arraystretch === 0.5 ? 0.1 : 0.16 + group.arraystretch - 1 + (group.addJot ? 0.09 : 0);
  table.setAttribute("rowspacing", makeEm(gap));
  var menclose = "";
  var align = "";
  if (group.cols && group.cols.length > 0) {
    var cols = group.cols;
    var columnLines = "";
    var prevTypeWasAlign = false;
    var iStart = 0;
    var iEnd = cols.length;
    if (cols[0].type === "separator") {
      menclose += "top ";
      iStart = 1;
    }
    if (cols[cols.length - 1].type === "separator") {
      menclose += "bottom ";
      iEnd -= 1;
    }
    for (var _i = iStart; _i < iEnd; _i++) {
      var col = cols[_i];
      if (col.type === "align") {
        align += alignMap[col.align];
        if (prevTypeWasAlign) {
          columnLines += "none ";
        }
        prevTypeWasAlign = true;
      } else if (col.type === "separator") {
        if (prevTypeWasAlign) {
          columnLines += col.separator === "|" ? "solid " : "dashed ";
          prevTypeWasAlign = false;
        }
      }
    }
    table.setAttribute("columnalign", align.trim());
    if (/[sd]/.test(columnLines)) {
      table.setAttribute("columnlines", columnLines.trim());
    }
  }
  if (group.colSeparationType === "align") {
    var _cols = group.cols || [];
    var spacing2 = "";
    for (var _i2 = 1; _i2 < _cols.length; _i2++) {
      spacing2 += _i2 % 2 ? "0em " : "1em ";
    }
    table.setAttribute("columnspacing", spacing2.trim());
  } else if (group.colSeparationType === "alignat" || group.colSeparationType === "gather") {
    table.setAttribute("columnspacing", "0em");
  } else if (group.colSeparationType === "small") {
    table.setAttribute("columnspacing", "0.2778em");
  } else if (group.colSeparationType === "CD") {
    table.setAttribute("columnspacing", "0.5em");
  } else {
    table.setAttribute("columnspacing", "1em");
  }
  var rowLines = "";
  var hlines = group.hLinesBeforeRow;
  menclose += hlines[0].length > 0 ? "left " : "";
  menclose += hlines[hlines.length - 1].length > 0 ? "right " : "";
  for (var _i3 = 1; _i3 < hlines.length - 1; _i3++) {
    rowLines += hlines[_i3].length === 0 ? "none " : hlines[_i3][0] ? "dashed " : "solid ";
  }
  if (/[sd]/.test(rowLines)) {
    table.setAttribute("rowlines", rowLines.trim());
  }
  if (menclose !== "") {
    table = new MathNode("menclose", [table]);
    table.setAttribute("notation", menclose.trim());
  }
  if (group.arraystretch && group.arraystretch < 1) {
    table = new MathNode("mstyle", [table]);
    table.setAttribute("scriptlevel", "1");
  }
  return table;
};
var alignedHandler = function alignedHandler2(context, args) {
  if (!context.envName.includes("ed")) {
    validateAmsEnvironmentContext(context);
  }
  var cols = [];
  var separationType = context.envName.includes("at") ? "alignat" : "align";
  var isSplit = context.envName === "split";
  var res = parseArray(context.parser, {
    cols,
    addJot: true,
    autoTag: isSplit ? void 0 : getAutoTag(context.envName),
    emptySingleRow: true,
    colSeparationType: separationType,
    maxNumCols: isSplit ? 2 : void 0,
    leqno: context.parser.settings.leqno
  }, "display");
  var numMaths = 0;
  var numCols = 0;
  var emptyGroup = {
    type: "ordgroup",
    mode: context.mode,
    body: []
  };
  if (args[0] && args[0].type === "ordgroup") {
    var arg0 = "";
    for (var i = 0; i < args[0].body.length; i++) {
      var textord2 = assertNodeType(args[0].body[i], "textord");
      arg0 += textord2.text;
    }
    numMaths = Number(arg0);
    numCols = numMaths * 2;
  }
  var isAligned = !numCols;
  res.body.forEach(function(row) {
    for (var _i4 = 1; _i4 < row.length; _i4 += 2) {
      var styling = assertNodeType(row[_i4], "styling");
      var ordgroup = assertNodeType(styling.body[0], "ordgroup");
      ordgroup.body.unshift(emptyGroup);
    }
    if (!isAligned) {
      var curMaths = row.length / 2;
      if (numMaths < curMaths) {
        throw new ParseError("Too many math in a row: " + ("expected " + numMaths + ", but got " + curMaths), row[0]);
      }
    } else if (numCols < row.length) {
      numCols = row.length;
    }
  });
  for (var _i5 = 0; _i5 < numCols; ++_i5) {
    var align = "r";
    var pregap = 0;
    if (_i5 % 2 === 1) {
      align = "l";
    } else if (_i5 > 0 && isAligned) {
      pregap = 1;
    }
    cols[_i5] = {
      type: "align",
      align,
      pregap,
      postgap: 0
    };
  }
  res.colSeparationType = isAligned ? "align" : "alignat";
  return res;
};
defineEnvironment({
  type: "array",
  names: ["array", "darray"],
  props: {
    numArgs: 1
  },
  handler(context, args) {
    var symNode = checkSymbolNodeType(args[0]);
    var colalign = symNode ? [args[0]] : assertNodeType(args[0], "ordgroup").body;
    var cols = colalign.map(function(nde) {
      var node = assertSymbolNodeType(nde);
      var ca = node.text;
      if ("lcr".includes(ca)) {
        return {
          type: "align",
          align: ca
        };
      } else if (ca === "|") {
        return {
          type: "separator",
          separator: "|"
        };
      } else if (ca === ":") {
        return {
          type: "separator",
          separator: ":"
        };
      }
      throw new ParseError("Unknown column alignment: " + ca, nde);
    });
    var res = {
      cols,
      hskipBeforeAndAfter: true,
      // \@preamble in lttab.dtx
      maxNumCols: cols.length
    };
    return parseArray(context.parser, res, dCellStyle(context.envName));
  },
  htmlBuilder: htmlBuilder$6,
  mathmlBuilder: mathmlBuilder$5
});
defineEnvironment({
  type: "array",
  names: ["matrix", "pmatrix", "bmatrix", "Bmatrix", "vmatrix", "Vmatrix", "matrix*", "pmatrix*", "bmatrix*", "Bmatrix*", "vmatrix*", "Vmatrix*"],
  props: {
    numArgs: 0
  },
  handler(context) {
    var delimiters2 = {
      "matrix": null,
      "pmatrix": ["(", ")"],
      "bmatrix": ["[", "]"],
      "Bmatrix": ["\\{", "\\}"],
      "vmatrix": ["|", "|"],
      "Vmatrix": ["\\Vert", "\\Vert"]
    }[context.envName.replace("*", "")];
    var colAlign = "c";
    var payload = {
      hskipBeforeAndAfter: false,
      cols: [{
        type: "align",
        align: colAlign
      }]
    };
    if (context.envName.charAt(context.envName.length - 1) === "*") {
      var parser = context.parser;
      parser.consumeSpaces();
      if (parser.fetch().text === "[") {
        parser.consume();
        parser.consumeSpaces();
        colAlign = parser.fetch().text;
        if (!"lcr".includes(colAlign)) {
          throw new ParseError("Expected l or c or r", parser.nextToken);
        }
        parser.consume();
        parser.consumeSpaces();
        parser.expect("]");
        parser.consume();
        payload.cols = [{
          type: "align",
          align: colAlign
        }];
      }
    }
    var res = parseArray(context.parser, payload, dCellStyle(context.envName));
    var numCols = Math.max(0, ...res.body.map((row) => row.length));
    res.cols = new Array(numCols).fill({
      type: "align",
      align: colAlign
    });
    return delimiters2 ? {
      type: "leftright",
      mode: context.mode,
      body: [res],
      left: delimiters2[0],
      right: delimiters2[1],
      rightColor: void 0
      // \right uninfluenced by \color in array
    } : res;
  },
  htmlBuilder: htmlBuilder$6,
  mathmlBuilder: mathmlBuilder$5
});
defineEnvironment({
  type: "array",
  names: ["smallmatrix"],
  props: {
    numArgs: 0
  },
  handler(context) {
    var payload = {
      arraystretch: 0.5
    };
    var res = parseArray(context.parser, payload, "script");
    res.colSeparationType = "small";
    return res;
  },
  htmlBuilder: htmlBuilder$6,
  mathmlBuilder: mathmlBuilder$5
});
defineEnvironment({
  type: "array",
  names: ["subarray"],
  props: {
    numArgs: 1
  },
  handler(context, args) {
    var symNode = checkSymbolNodeType(args[0]);
    var colalign = symNode ? [args[0]] : assertNodeType(args[0], "ordgroup").body;
    var cols = colalign.map(function(nde) {
      var node = assertSymbolNodeType(nde);
      var ca = node.text;
      if ("lc".includes(ca)) {
        return {
          type: "align",
          align: ca
        };
      }
      throw new ParseError("Unknown column alignment: " + ca, nde);
    });
    if (cols.length > 1) {
      throw new ParseError("{subarray} can contain only one column");
    }
    var payload = {
      cols,
      hskipBeforeAndAfter: false,
      arraystretch: 0.5
    };
    var res = parseArray(context.parser, payload, "script");
    if (res.body.length > 0 && res.body[0].length > 1) {
      throw new ParseError("{subarray} can contain only one column");
    }
    return res;
  },
  htmlBuilder: htmlBuilder$6,
  mathmlBuilder: mathmlBuilder$5
});
defineEnvironment({
  type: "array",
  names: ["cases", "dcases", "rcases", "drcases"],
  props: {
    numArgs: 0
  },
  handler(context) {
    var payload = {
      arraystretch: 1.2,
      cols: [{
        type: "align",
        align: "l",
        pregap: 0,
        // TODO(kevinb) get the current style.
        // For now we use the metrics for TEXT style which is what we were
        // doing before.  Before attempting to get the current style we
        // should look at TeX's behavior especially for \over and matrices.
        postgap: 1
        /* 1em quad */
      }, {
        type: "align",
        align: "l",
        pregap: 0,
        postgap: 0
      }]
    };
    var res = parseArray(context.parser, payload, dCellStyle(context.envName));
    return {
      type: "leftright",
      mode: context.mode,
      body: [res],
      left: context.envName.includes("r") ? "." : "\\{",
      right: context.envName.includes("r") ? "\\}" : ".",
      rightColor: void 0
    };
  },
  htmlBuilder: htmlBuilder$6,
  mathmlBuilder: mathmlBuilder$5
});
defineEnvironment({
  type: "array",
  names: ["align", "align*", "aligned", "split"],
  props: {
    numArgs: 0
  },
  handler: alignedHandler,
  htmlBuilder: htmlBuilder$6,
  mathmlBuilder: mathmlBuilder$5
});
defineEnvironment({
  type: "array",
  names: ["gathered", "gather", "gather*"],
  props: {
    numArgs: 0
  },
  handler(context) {
    if (gatherEnvironments.has(context.envName)) {
      validateAmsEnvironmentContext(context);
    }
    var res = {
      cols: [{
        type: "align",
        align: "c"
      }],
      addJot: true,
      colSeparationType: "gather",
      autoTag: getAutoTag(context.envName),
      emptySingleRow: true,
      leqno: context.parser.settings.leqno
    };
    return parseArray(context.parser, res, "display");
  },
  htmlBuilder: htmlBuilder$6,
  mathmlBuilder: mathmlBuilder$5
});
defineEnvironment({
  type: "array",
  names: ["alignat", "alignat*", "alignedat"],
  props: {
    numArgs: 1
  },
  handler: alignedHandler,
  htmlBuilder: htmlBuilder$6,
  mathmlBuilder: mathmlBuilder$5
});
defineEnvironment({
  type: "array",
  names: ["equation", "equation*"],
  props: {
    numArgs: 0
  },
  handler(context) {
    validateAmsEnvironmentContext(context);
    var res = {
      autoTag: getAutoTag(context.envName),
      emptySingleRow: true,
      singleRow: true,
      maxNumCols: 1,
      leqno: context.parser.settings.leqno
    };
    return parseArray(context.parser, res, "display");
  },
  htmlBuilder: htmlBuilder$6,
  mathmlBuilder: mathmlBuilder$5
});
defineEnvironment({
  type: "array",
  names: ["CD"],
  props: {
    numArgs: 0
  },
  handler(context) {
    validateAmsEnvironmentContext(context);
    return parseCD(context.parser);
  },
  htmlBuilder: htmlBuilder$6,
  mathmlBuilder: mathmlBuilder$5
});
defineMacro("\\nonumber", "\\gdef\\@eqnsw{0}");
defineMacro("\\notag", "\\nonumber");
defineFunction({
  type: "text",
  // Doesn't matter what this is.
  names: ["\\hline", "\\hdashline"],
  props: {
    numArgs: 0,
    allowedInText: true,
    allowedInMath: true
  },
  handler(context, args) {
    throw new ParseError(context.funcName + " valid only within array environment");
  }
});
var environments = _environments;
defineFunction({
  type: "environment",
  names: ["\\begin", "\\end"],
  props: {
    numArgs: 1,
    argTypes: ["text"]
  },
  handler(_ref, args) {
    var {
      parser,
      funcName
    } = _ref;
    var nameGroup = args[0];
    if (nameGroup.type !== "ordgroup") {
      throw new ParseError("Invalid environment name", nameGroup);
    }
    var envName = "";
    for (var i = 0; i < nameGroup.body.length; ++i) {
      envName += assertNodeType(nameGroup.body[i], "textord").text;
    }
    if (funcName === "\\begin") {
      if (!environments.hasOwnProperty(envName)) {
        throw new ParseError("No such environment: " + envName, nameGroup);
      }
      var env = environments[envName];
      var {
        args: _args,
        optArgs
      } = parser.parseArguments("\\begin{" + envName + "}", env);
      var context = {
        mode: parser.mode,
        envName,
        parser
      };
      var result = env.handler(context, _args, optArgs);
      parser.expect("\\end", false);
      var endNameToken = parser.nextToken;
      var end = assertNodeType(parser.parseFunction(), "environment");
      if (end.name !== envName) {
        throw new ParseError("Mismatch: \\begin{" + envName + "} matched by \\end{" + end.name + "}", endNameToken);
      }
      return result;
    }
    return {
      type: "environment",
      mode: parser.mode,
      name: envName,
      nameGroup
    };
  }
});
var htmlBuilder$5 = (group, options) => {
  var font = group.font;
  var newOptions = options.withFont(font);
  return buildGroup$1(group.body, newOptions);
};
var mathmlBuilder$4 = (group, options) => {
  var font = group.font;
  var newOptions = options.withFont(font);
  return buildGroup2(group.body, newOptions);
};
var fontAliases = {
  "\\Bbb": "\\mathbb",
  "\\bold": "\\mathbf",
  "\\frak": "\\mathfrak"
};
defineFunction({
  type: "font",
  names: [
    // styles, except \boldsymbol defined below
    "\\mathrm",
    "\\mathit",
    "\\mathbf",
    "\\mathnormal",
    "\\mathsfit",
    // families
    "\\mathbb",
    "\\mathcal",
    "\\mathfrak",
    "\\mathscr",
    "\\mathsf",
    "\\mathtt",
    // aliases, except \bm defined below
    "\\Bbb",
    "\\bold",
    "\\frak"
  ],
  props: {
    numArgs: 1,
    allowedInArgument: true
  },
  handler: (_ref, args) => {
    var {
      parser,
      funcName
    } = _ref;
    var body = normalizeArgument(args[0]);
    var func = funcName;
    if (func in fontAliases) {
      func = fontAliases[func];
    }
    return {
      type: "font",
      mode: parser.mode,
      font: func.slice(1),
      body
    };
  },
  htmlBuilder: htmlBuilder$5,
  mathmlBuilder: mathmlBuilder$4
});
defineFunction({
  type: "mclass",
  names: ["\\boldsymbol", "\\bm"],
  props: {
    numArgs: 1
  },
  handler: (_ref2, args) => {
    var {
      parser
    } = _ref2;
    var body = args[0];
    return {
      type: "mclass",
      mode: parser.mode,
      mclass: binrelClass(body),
      body: [{
        type: "font",
        mode: parser.mode,
        font: "boldsymbol",
        body
      }],
      isCharacterBox: isCharacterBox(body)
    };
  }
});
defineFunction({
  type: "font",
  names: ["\\rm", "\\sf", "\\tt", "\\bf", "\\it", "\\cal"],
  props: {
    numArgs: 0,
    allowedInText: true
  },
  handler: (_ref3, args) => {
    var {
      parser,
      funcName,
      breakOnTokenText
    } = _ref3;
    var {
      mode
    } = parser;
    var body = parser.parseExpression(true, breakOnTokenText);
    return {
      type: "font",
      mode,
      font: "math" + funcName.slice(1),
      body: {
        type: "ordgroup",
        mode: parser.mode,
        body
      }
    };
  },
  htmlBuilder: htmlBuilder$5,
  mathmlBuilder: mathmlBuilder$4
});
var htmlBuilder$4 = (group, options) => {
  var style = options.style;
  var nstyle = style.fracNum();
  var dstyle = style.fracDen();
  var newOptions;
  newOptions = options.havingStyle(nstyle);
  var numerm = buildGroup$1(group.numer, newOptions, options);
  if (group.continued) {
    var hStrut = 8.5 / options.fontMetrics().ptPerEm;
    var dStrut = 3.5 / options.fontMetrics().ptPerEm;
    numerm.height = numerm.height < hStrut ? hStrut : numerm.height;
    numerm.depth = numerm.depth < dStrut ? dStrut : numerm.depth;
  }
  newOptions = options.havingStyle(dstyle);
  var denomm = buildGroup$1(group.denom, newOptions, options);
  var rule;
  var ruleWidth;
  var ruleSpacing;
  if (group.hasBarLine) {
    if (group.barSize) {
      ruleWidth = calculateSize(group.barSize, options);
      rule = makeLineSpan("frac-line", options, ruleWidth);
    } else {
      rule = makeLineSpan("frac-line", options);
    }
    ruleWidth = rule.height;
    ruleSpacing = rule.height;
  } else {
    rule = null;
    ruleWidth = 0;
    ruleSpacing = options.fontMetrics().defaultRuleThickness;
  }
  var numShift;
  var clearance;
  var denomShift;
  if (style.size === Style$1.DISPLAY.size) {
    numShift = options.fontMetrics().num1;
    if (ruleWidth > 0) {
      clearance = 3 * ruleSpacing;
    } else {
      clearance = 7 * ruleSpacing;
    }
    denomShift = options.fontMetrics().denom1;
  } else {
    if (ruleWidth > 0) {
      numShift = options.fontMetrics().num2;
      clearance = ruleSpacing;
    } else {
      numShift = options.fontMetrics().num3;
      clearance = 3 * ruleSpacing;
    }
    denomShift = options.fontMetrics().denom2;
  }
  var frac;
  if (!rule) {
    var candidateClearance = numShift - numerm.depth - (denomm.height - denomShift);
    if (candidateClearance < clearance) {
      numShift += 0.5 * (clearance - candidateClearance);
      denomShift += 0.5 * (clearance - candidateClearance);
    }
    frac = makeVList({
      positionType: "individualShift",
      children: [{
        type: "elem",
        elem: denomm,
        shift: denomShift
      }, {
        type: "elem",
        elem: numerm,
        shift: -numShift
      }]
    });
  } else {
    var axisHeight = options.fontMetrics().axisHeight;
    if (numShift - numerm.depth - (axisHeight + 0.5 * ruleWidth) < clearance) {
      numShift += clearance - (numShift - numerm.depth - (axisHeight + 0.5 * ruleWidth));
    }
    if (axisHeight - 0.5 * ruleWidth - (denomm.height - denomShift) < clearance) {
      denomShift += clearance - (axisHeight - 0.5 * ruleWidth - (denomm.height - denomShift));
    }
    var midShift = -(axisHeight - 0.5 * ruleWidth);
    frac = makeVList({
      positionType: "individualShift",
      children: [{
        type: "elem",
        elem: denomm,
        shift: denomShift
      }, {
        type: "elem",
        elem: rule,
        shift: midShift
      }, {
        type: "elem",
        elem: numerm,
        shift: -numShift
      }]
    });
  }
  newOptions = options.havingStyle(style);
  frac.height *= newOptions.sizeMultiplier / options.sizeMultiplier;
  frac.depth *= newOptions.sizeMultiplier / options.sizeMultiplier;
  var delimSize;
  if (style.size === Style$1.DISPLAY.size) {
    delimSize = options.fontMetrics().delim1;
  } else if (style.size === Style$1.SCRIPTSCRIPT.size) {
    delimSize = options.havingStyle(Style$1.SCRIPT).fontMetrics().delim2;
  } else {
    delimSize = options.fontMetrics().delim2;
  }
  var leftDelim;
  var rightDelim;
  if (group.leftDelim == null) {
    leftDelim = makeNullDelimiter(options, ["mopen"]);
  } else {
    leftDelim = makeCustomSizedDelim(group.leftDelim, delimSize, true, options.havingStyle(style), group.mode, ["mopen"]);
  }
  if (group.continued) {
    rightDelim = makeSpan([]);
  } else if (group.rightDelim == null) {
    rightDelim = makeNullDelimiter(options, ["mclose"]);
  } else {
    rightDelim = makeCustomSizedDelim(group.rightDelim, delimSize, true, options.havingStyle(style), group.mode, ["mclose"]);
  }
  return makeSpan(["mord"].concat(newOptions.sizingClasses(options)), [leftDelim, makeSpan(["mfrac"], [frac]), rightDelim], options);
};
var mathmlBuilder$3 = (group, options) => {
  var node = new MathNode("mfrac", [buildGroup2(group.numer, options), buildGroup2(group.denom, options)]);
  if (!group.hasBarLine) {
    node.setAttribute("linethickness", "0px");
  } else if (group.barSize) {
    var ruleWidth = calculateSize(group.barSize, options);
    node.setAttribute("linethickness", makeEm(ruleWidth));
  }
  if (group.leftDelim != null || group.rightDelim != null) {
    var withDelims = [];
    if (group.leftDelim != null) {
      var leftOp = new MathNode("mo", [new TextNode(group.leftDelim.replace("\\", ""))]);
      leftOp.setAttribute("fence", "true");
      withDelims.push(leftOp);
    }
    withDelims.push(node);
    if (group.rightDelim != null) {
      var rightOp = new MathNode("mo", [new TextNode(group.rightDelim.replace("\\", ""))]);
      rightOp.setAttribute("fence", "true");
      withDelims.push(rightOp);
    }
    return makeRow(withDelims);
  }
  return node;
};
var wrapWithStyle = (frac, style) => {
  if (!style) {
    return frac;
  }
  var wrapper = {
    type: "styling",
    mode: frac.mode,
    style,
    body: [frac]
  };
  return wrapper;
};
defineFunction({
  type: "genfrac",
  names: [
    "\\cfrac",
    "\\dfrac",
    "\\frac",
    "\\tfrac",
    "\\dbinom",
    "\\binom",
    "\\tbinom",
    "\\\\atopfrac",
    // can’t be entered directly
    "\\\\bracefrac",
    "\\\\brackfrac"
    // ditto
  ],
  props: {
    numArgs: 2,
    allowedInArgument: true
  },
  handler: (_ref, args) => {
    var {
      parser,
      funcName
    } = _ref;
    var numer = args[0];
    var denom = args[1];
    var hasBarLine;
    var leftDelim = null;
    var rightDelim = null;
    switch (funcName) {
      case "\\cfrac":
      case "\\dfrac":
      case "\\frac":
      case "\\tfrac":
        hasBarLine = true;
        break;
      case "\\\\atopfrac":
        hasBarLine = false;
        break;
      case "\\dbinom":
      case "\\binom":
      case "\\tbinom":
        hasBarLine = false;
        leftDelim = "(";
        rightDelim = ")";
        break;
      case "\\\\bracefrac":
        hasBarLine = false;
        leftDelim = "\\{";
        rightDelim = "\\}";
        break;
      case "\\\\brackfrac":
        hasBarLine = false;
        leftDelim = "[";
        rightDelim = "]";
        break;
      default:
        throw new Error("Unrecognized genfrac command");
    }
    var continued = funcName === "\\cfrac";
    var style = null;
    if (continued || funcName.startsWith("\\d")) {
      style = "display";
    } else if (funcName.startsWith("\\t")) {
      style = "text";
    }
    return wrapWithStyle({
      type: "genfrac",
      mode: parser.mode,
      numer,
      denom,
      continued,
      hasBarLine,
      leftDelim,
      rightDelim,
      barSize: null
    }, style);
  },
  htmlBuilder: htmlBuilder$4,
  mathmlBuilder: mathmlBuilder$3
});
defineFunction({
  type: "infix",
  names: ["\\over", "\\choose", "\\atop", "\\brace", "\\brack"],
  props: {
    numArgs: 0,
    infix: true
  },
  handler(_ref2) {
    var {
      parser,
      funcName,
      token
    } = _ref2;
    var replaceWith;
    switch (funcName) {
      case "\\over":
        replaceWith = "\\frac";
        break;
      case "\\choose":
        replaceWith = "\\binom";
        break;
      case "\\atop":
        replaceWith = "\\\\atopfrac";
        break;
      case "\\brace":
        replaceWith = "\\\\bracefrac";
        break;
      case "\\brack":
        replaceWith = "\\\\brackfrac";
        break;
      default:
        throw new Error("Unrecognized infix genfrac command");
    }
    return {
      type: "infix",
      mode: parser.mode,
      replaceWith,
      token
    };
  }
});
var stylArray = ["display", "text", "script", "scriptscript"];
var delimFromValue = function delimFromValue2(delimString) {
  var delim = null;
  if (delimString.length > 0) {
    delim = delimString;
    delim = delim === "." ? null : delim;
  }
  return delim;
};
defineFunction({
  type: "genfrac",
  names: ["\\genfrac"],
  props: {
    numArgs: 6,
    allowedInArgument: true,
    argTypes: ["math", "math", "size", "text", "math", "math"]
  },
  handler(_ref3, args) {
    var {
      parser
    } = _ref3;
    var numer = args[4];
    var denom = args[5];
    var leftNode = normalizeArgument(args[0]);
    var leftDelim = leftNode.type === "atom" && leftNode.family === "open" ? delimFromValue(leftNode.text) : null;
    var rightNode = normalizeArgument(args[1]);
    var rightDelim = rightNode.type === "atom" && rightNode.family === "close" ? delimFromValue(rightNode.text) : null;
    var barNode = assertNodeType(args[2], "size");
    var hasBarLine;
    var barSize = null;
    if (barNode.isBlank) {
      hasBarLine = true;
    } else {
      barSize = barNode.value;
      hasBarLine = barSize.number > 0;
    }
    var size = null;
    var styl = args[3];
    if (styl.type === "ordgroup") {
      if (styl.body.length > 0) {
        var textOrd = assertNodeType(styl.body[0], "textord");
        size = stylArray[Number(textOrd.text)];
      }
    } else {
      styl = assertNodeType(styl, "textord");
      size = stylArray[Number(styl.text)];
    }
    return wrapWithStyle({
      type: "genfrac",
      mode: parser.mode,
      numer,
      denom,
      continued: false,
      hasBarLine,
      barSize,
      leftDelim,
      rightDelim
    }, size);
  }
});
defineFunction({
  type: "infix",
  names: ["\\above"],
  props: {
    numArgs: 1,
    argTypes: ["size"],
    infix: true
  },
  handler(_ref4, args) {
    var {
      parser,
      funcName,
      token
    } = _ref4;
    return {
      type: "infix",
      mode: parser.mode,
      replaceWith: "\\\\abovefrac",
      size: assertNodeType(args[0], "size").value,
      token
    };
  }
});
defineFunction({
  type: "genfrac",
  names: ["\\\\abovefrac"],
  props: {
    numArgs: 3,
    argTypes: ["math", "size", "math"]
  },
  handler: (_ref5, args) => {
    var {
      parser,
      funcName
    } = _ref5;
    var numer = args[0];
    var barSize = assertNodeType(args[1], "infix").size;
    if (!barSize) {
      throw new Error("\\\\abovefrac expected size, but got " + String(barSize));
    }
    var denom = args[2];
    var hasBarLine = barSize.number > 0;
    return {
      type: "genfrac",
      mode: parser.mode,
      numer,
      denom,
      continued: false,
      hasBarLine,
      barSize,
      leftDelim: null,
      rightDelim: null
    };
  }
});
var htmlBuilder$3 = (grp, options) => {
  var style = options.style;
  var supSubGroup;
  var group;
  if (grp.type === "supsub") {
    supSubGroup = grp.sup ? buildGroup$1(grp.sup, options.havingStyle(style.sup()), options) : buildGroup$1(grp.sub, options.havingStyle(style.sub()), options);
    group = assertNodeType(grp.base, "horizBrace");
  } else {
    group = assertNodeType(grp, "horizBrace");
  }
  var body = buildGroup$1(group.base, options.havingBaseStyle(Style$1.DISPLAY));
  var braceBody = stretchySvg(group, options);
  var vlist;
  if (group.isOver) {
    vlist = makeVList({
      positionType: "firstBaseline",
      children: [{
        type: "elem",
        elem: body
      }, {
        type: "kern",
        size: 0.1
      }, {
        type: "elem",
        elem: braceBody,
        wrapperClasses: ["svg-align"]
      }]
    });
  } else {
    vlist = makeVList({
      positionType: "bottom",
      positionData: body.depth + 0.1 + braceBody.height,
      children: [{
        type: "elem",
        elem: braceBody,
        wrapperClasses: ["svg-align"]
      }, {
        type: "kern",
        size: 0.1
      }, {
        type: "elem",
        elem: body
      }]
    });
  }
  if (supSubGroup) {
    var vSpan = makeSpan(["minner", group.isOver ? "mover" : "munder"], [vlist], options);
    if (group.isOver) {
      vlist = makeVList({
        positionType: "firstBaseline",
        children: [{
          type: "elem",
          elem: vSpan
        }, {
          type: "kern",
          size: 0.2
        }, {
          type: "elem",
          elem: supSubGroup
        }]
      });
    } else {
      vlist = makeVList({
        positionType: "bottom",
        positionData: vSpan.depth + 0.2 + supSubGroup.height + supSubGroup.depth,
        children: [{
          type: "elem",
          elem: supSubGroup
        }, {
          type: "kern",
          size: 0.2
        }, {
          type: "elem",
          elem: vSpan
        }]
      });
    }
  }
  return makeSpan(["minner", group.isOver ? "mover" : "munder"], [vlist], options);
};
var mathmlBuilder$2 = (group, options) => {
  var accentNode = stretchyMathML(group.label);
  return new MathNode(group.isOver ? "mover" : "munder", [buildGroup2(group.base, options), accentNode]);
};
defineFunction({
  type: "horizBrace",
  names: ["\\overbrace", "\\underbrace", "\\overbracket", "\\underbracket"],
  props: {
    numArgs: 1
  },
  handler(_ref, args) {
    var {
      parser,
      funcName
    } = _ref;
    return {
      type: "horizBrace",
      mode: parser.mode,
      label: funcName,
      isOver: funcName.includes("\\over"),
      base: args[0]
    };
  },
  htmlBuilder: htmlBuilder$3,
  mathmlBuilder: mathmlBuilder$2
});
defineFunction({
  type: "href",
  names: ["\\href"],
  props: {
    numArgs: 2,
    argTypes: ["url", "original"],
    allowedInText: true
  },
  handler: (_ref, args) => {
    var {
      parser
    } = _ref;
    var body = args[1];
    var href = assertNodeType(args[0], "url").url;
    if (!parser.settings.isTrusted({
      command: "\\href",
      url: href
    })) {
      return parser.formatUnsupportedCmd("\\href");
    }
    return {
      type: "href",
      mode: parser.mode,
      href,
      body: ordargument(body)
    };
  },
  htmlBuilder: (group, options) => {
    var elements = buildExpression$1(group.body, options, false);
    return makeAnchor(group.href, [], elements, options);
  },
  mathmlBuilder: (group, options) => {
    var math3 = buildExpressionRow(group.body, options);
    if (!(math3 instanceof MathNode)) {
      math3 = new MathNode("mrow", [math3]);
    }
    math3.setAttribute("href", group.href);
    return math3;
  }
});
defineFunction({
  type: "href",
  names: ["\\url"],
  props: {
    numArgs: 1,
    argTypes: ["url"],
    allowedInText: true
  },
  handler: (_ref2, args) => {
    var {
      parser
    } = _ref2;
    var href = assertNodeType(args[0], "url").url;
    if (!parser.settings.isTrusted({
      command: "\\url",
      url: href
    })) {
      return parser.formatUnsupportedCmd("\\url");
    }
    var chars = [];
    for (var i = 0; i < href.length; i++) {
      var c = href[i];
      if (c === "~") {
        c = "\\textasciitilde";
      }
      chars.push({
        type: "textord",
        mode: "text",
        text: c
      });
    }
    var body = {
      type: "text",
      mode: parser.mode,
      font: "\\texttt",
      body: chars
    };
    return {
      type: "href",
      mode: parser.mode,
      href,
      body: ordargument(body)
    };
  }
});
defineFunction({
  type: "hbox",
  names: ["\\hbox"],
  props: {
    numArgs: 1,
    argTypes: ["text"],
    allowedInText: true,
    primitive: true
  },
  handler(_ref, args) {
    var {
      parser
    } = _ref;
    return {
      type: "hbox",
      mode: parser.mode,
      body: ordargument(args[0])
    };
  },
  htmlBuilder(group, options) {
    var elements = buildExpression$1(group.body, options.withFont(""), false);
    return makeFragment(elements);
  },
  mathmlBuilder(group, options) {
    return new MathNode("mrow", buildExpression2(group.body, options.withFont("")));
  }
});
defineFunction({
  type: "html",
  names: ["\\htmlClass", "\\htmlId", "\\htmlStyle", "\\htmlData"],
  props: {
    numArgs: 2,
    argTypes: ["raw", "original"],
    allowedInText: true
  },
  handler: (_ref, args) => {
    var {
      parser,
      funcName,
      token
    } = _ref;
    var value = assertNodeType(args[0], "raw").string;
    var body = args[1];
    if (parser.settings.strict) {
      parser.settings.reportNonstrict("htmlExtension", "HTML extension is disabled on strict mode");
    }
    var trustContext;
    var attributes = {};
    switch (funcName) {
      case "\\htmlClass":
        attributes.class = value;
        trustContext = {
          command: "\\htmlClass",
          class: value
        };
        break;
      case "\\htmlId":
        attributes.id = value;
        trustContext = {
          command: "\\htmlId",
          id: value
        };
        break;
      case "\\htmlStyle":
        attributes.style = value;
        trustContext = {
          command: "\\htmlStyle",
          style: value
        };
        break;
      case "\\htmlData": {
        var data = value.split(",");
        for (var i = 0; i < data.length; i++) {
          var item = data[i];
          var firstEquals = item.indexOf("=");
          if (firstEquals < 0) {
            throw new ParseError("\\htmlData key/value '" + item + "' missing equals sign");
          }
          var key = item.slice(0, firstEquals);
          var _value = item.slice(firstEquals + 1);
          attributes["data-" + key.trim()] = _value;
        }
        trustContext = {
          command: "\\htmlData",
          attributes
        };
        break;
      }
      default:
        throw new Error("Unrecognized html command");
    }
    if (!parser.settings.isTrusted(trustContext)) {
      return parser.formatUnsupportedCmd(funcName);
    }
    return {
      type: "html",
      mode: parser.mode,
      attributes,
      body: ordargument(body)
    };
  },
  htmlBuilder: (group, options) => {
    var elements = buildExpression$1(group.body, options, false);
    var classes = ["enclosing"];
    if (group.attributes.class) {
      classes.push(...group.attributes.class.trim().split(/\s+/));
    }
    var span = makeSpan(classes, elements, options);
    for (var attr in group.attributes) {
      if (attr !== "class" && group.attributes.hasOwnProperty(attr)) {
        span.setAttribute(attr, group.attributes[attr]);
      }
    }
    return span;
  },
  mathmlBuilder: (group, options) => {
    return buildExpressionRow(group.body, options);
  }
});
defineFunction({
  type: "htmlmathml",
  names: ["\\html@mathml"],
  props: {
    numArgs: 2,
    allowedInArgument: true,
    allowedInText: true
  },
  handler: (_ref, args) => {
    var {
      parser
    } = _ref;
    return {
      type: "htmlmathml",
      mode: parser.mode,
      html: ordargument(args[0]),
      mathml: ordargument(args[1])
    };
  },
  htmlBuilder: (group, options) => {
    var elements = buildExpression$1(group.html, options, false);
    return makeFragment(elements);
  },
  mathmlBuilder: (group, options) => {
    return buildExpressionRow(group.mathml, options);
  }
});
var sizeData = function sizeData2(str) {
  if (/^[-+]? *(\d+(\.\d*)?|\.\d+)$/.test(str)) {
    return {
      number: +str,
      unit: "bp"
    };
  } else {
    var match = /([-+]?) *(\d+(?:\.\d*)?|\.\d+) *([a-z]{2})/.exec(str);
    if (!match) {
      throw new ParseError("Invalid size: '" + str + "' in \\includegraphics");
    }
    var data = {
      number: +(match[1] + match[2]),
      // sign + magnitude, cast to number
      unit: match[3]
    };
    if (!validUnit(data)) {
      throw new ParseError("Invalid unit: '" + data.unit + "' in \\includegraphics.");
    }
    return data;
  }
};
defineFunction({
  type: "includegraphics",
  names: ["\\includegraphics"],
  props: {
    numArgs: 1,
    numOptionalArgs: 1,
    argTypes: ["raw", "url"],
    allowedInText: false
  },
  handler: (_ref, args, optArgs) => {
    var {
      parser
    } = _ref;
    var width = {
      number: 0,
      unit: "em"
    };
    var height = {
      number: 0.9,
      unit: "em"
    };
    var totalheight = {
      number: 0,
      unit: "em"
    };
    var alt = "";
    if (optArgs[0]) {
      var attributeStr = assertNodeType(optArgs[0], "raw").string;
      var attributes = attributeStr.split(",");
      for (var i = 0; i < attributes.length; i++) {
        var keyVal = attributes[i].split("=");
        if (keyVal.length === 2) {
          var str = keyVal[1].trim();
          switch (keyVal[0].trim()) {
            case "alt":
              alt = str;
              break;
            case "width":
              width = sizeData(str);
              break;
            case "height":
              height = sizeData(str);
              break;
            case "totalheight":
              totalheight = sizeData(str);
              break;
            default:
              throw new ParseError("Invalid key: '" + keyVal[0] + "' in \\includegraphics.");
          }
        }
      }
    }
    var src = assertNodeType(args[0], "url").url;
    if (alt === "") {
      alt = src;
      alt = alt.replace(/^.*[\\/]/, "");
      alt = alt.substring(0, alt.lastIndexOf("."));
    }
    if (!parser.settings.isTrusted({
      command: "\\includegraphics",
      url: src
    })) {
      return parser.formatUnsupportedCmd("\\includegraphics");
    }
    return {
      type: "includegraphics",
      mode: parser.mode,
      alt,
      width,
      height,
      totalheight,
      src
    };
  },
  htmlBuilder: (group, options) => {
    var height = calculateSize(group.height, options);
    var depth = 0;
    if (group.totalheight.number > 0) {
      depth = calculateSize(group.totalheight, options) - height;
    }
    var width = 0;
    if (group.width.number > 0) {
      width = calculateSize(group.width, options);
    }
    var style = {
      height: makeEm(height + depth)
    };
    if (width > 0) {
      style.width = makeEm(width);
    }
    if (depth > 0) {
      style.verticalAlign = makeEm(-depth);
    }
    var node = new Img(group.src, group.alt, style);
    node.height = height;
    node.depth = depth;
    return node;
  },
  mathmlBuilder: (group, options) => {
    var node = new MathNode("mglyph", []);
    node.setAttribute("alt", group.alt);
    var height = calculateSize(group.height, options);
    var depth = 0;
    if (group.totalheight.number > 0) {
      depth = calculateSize(group.totalheight, options) - height;
      node.setAttribute("valign", makeEm(-depth));
    }
    node.setAttribute("height", makeEm(height + depth));
    if (group.width.number > 0) {
      var width = calculateSize(group.width, options);
      node.setAttribute("width", makeEm(width));
    }
    node.setAttribute("src", group.src);
    return node;
  }
});
defineFunction({
  type: "kern",
  names: ["\\kern", "\\mkern", "\\hskip", "\\mskip"],
  props: {
    numArgs: 1,
    argTypes: ["size"],
    primitive: true,
    allowedInText: true
  },
  handler(_ref, args) {
    var {
      parser,
      funcName
    } = _ref;
    var size = assertNodeType(args[0], "size");
    if (parser.settings.strict) {
      var mathFunction = funcName[1] === "m";
      var muUnit = size.value.unit === "mu";
      if (mathFunction) {
        if (!muUnit) {
          parser.settings.reportNonstrict("mathVsTextUnits", "LaTeX's " + funcName + " supports only mu units, " + ("not " + size.value.unit + " units"));
        }
        if (parser.mode !== "math") {
          parser.settings.reportNonstrict("mathVsTextUnits", "LaTeX's " + funcName + " works only in math mode");
        }
      } else {
        if (muUnit) {
          parser.settings.reportNonstrict("mathVsTextUnits", "LaTeX's " + funcName + " doesn't support mu units");
        }
      }
    }
    return {
      type: "kern",
      mode: parser.mode,
      dimension: size.value
    };
  },
  htmlBuilder(group, options) {
    return makeGlue(group.dimension, options);
  },
  mathmlBuilder(group, options) {
    var dimension = calculateSize(group.dimension, options);
    return new SpaceNode(dimension);
  }
});
defineFunction({
  type: "lap",
  names: ["\\mathllap", "\\mathrlap", "\\mathclap"],
  props: {
    numArgs: 1,
    allowedInText: true
  },
  handler: (_ref, args) => {
    var {
      parser,
      funcName
    } = _ref;
    var body = args[0];
    return {
      type: "lap",
      mode: parser.mode,
      alignment: funcName.slice(5),
      body
    };
  },
  htmlBuilder: (group, options) => {
    var inner2;
    if (group.alignment === "clap") {
      inner2 = makeSpan([], [buildGroup$1(group.body, options)]);
      inner2 = makeSpan(["inner"], [inner2], options);
    } else {
      inner2 = makeSpan(["inner"], [buildGroup$1(group.body, options)]);
    }
    var fix = makeSpan(["fix"], []);
    var node = makeSpan([group.alignment], [inner2, fix], options);
    var strut = makeSpan(["strut"]);
    strut.style.height = makeEm(node.height + node.depth);
    if (node.depth) {
      strut.style.verticalAlign = makeEm(-node.depth);
    }
    node.children.unshift(strut);
    node = makeSpan(["thinbox"], [node], options);
    return makeSpan(["mord", "vbox"], [node], options);
  },
  mathmlBuilder: (group, options) => {
    var node = new MathNode("mpadded", [buildGroup2(group.body, options)]);
    if (group.alignment !== "rlap") {
      var offset = group.alignment === "llap" ? "-1" : "-0.5";
      node.setAttribute("lspace", offset + "width");
    }
    node.setAttribute("width", "0px");
    return node;
  }
});
defineFunction({
  type: "styling",
  names: ["\\(", "$"],
  props: {
    numArgs: 0,
    allowedInText: true,
    allowedInMath: false
  },
  handler(_ref, args) {
    var {
      funcName,
      parser
    } = _ref;
    var outerMode = parser.mode;
    parser.switchMode("math");
    var close2 = funcName === "\\(" ? "\\)" : "$";
    var body = parser.parseExpression(false, close2);
    parser.expect(close2);
    parser.switchMode(outerMode);
    return {
      type: "styling",
      mode: parser.mode,
      style: "text",
      resetFont: true,
      body
    };
  }
});
defineFunction({
  type: "text",
  // Doesn't matter what this is.
  names: ["\\)", "\\]"],
  props: {
    numArgs: 0,
    allowedInText: true,
    allowedInMath: false
  },
  handler(context, args) {
    throw new ParseError("Mismatched " + context.funcName);
  }
});
var chooseMathStyle = (group, options) => {
  switch (options.style.size) {
    case Style$1.DISPLAY.size:
      return group.display;
    case Style$1.TEXT.size:
      return group.text;
    case Style$1.SCRIPT.size:
      return group.script;
    case Style$1.SCRIPTSCRIPT.size:
      return group.scriptscript;
    default:
      return group.text;
  }
};
defineFunction({
  type: "mathchoice",
  names: ["\\mathchoice"],
  props: {
    numArgs: 4,
    primitive: true
  },
  handler: (_ref, args) => {
    var {
      parser
    } = _ref;
    return {
      type: "mathchoice",
      mode: parser.mode,
      display: ordargument(args[0]),
      text: ordargument(args[1]),
      script: ordargument(args[2]),
      scriptscript: ordargument(args[3])
    };
  },
  htmlBuilder: (group, options) => {
    var body = chooseMathStyle(group, options);
    var elements = buildExpression$1(body, options, false);
    return makeFragment(elements);
  },
  mathmlBuilder: (group, options) => {
    var body = chooseMathStyle(group, options);
    return buildExpressionRow(body, options);
  }
});
var assembleSupSub = (base, supGroup, subGroup, options, style, slant, baseShift) => {
  base = makeSpan([], [base]);
  var subIsSingleCharacter = subGroup && isCharacterBox(subGroup);
  var sub2;
  var sup2;
  if (supGroup) {
    var elem = buildGroup$1(supGroup, options.havingStyle(style.sup()), options);
    sup2 = {
      elem,
      kern: Math.max(options.fontMetrics().bigOpSpacing1, options.fontMetrics().bigOpSpacing3 - elem.depth)
    };
  }
  if (subGroup) {
    var _elem = buildGroup$1(subGroup, options.havingStyle(style.sub()), options);
    sub2 = {
      elem: _elem,
      kern: Math.max(options.fontMetrics().bigOpSpacing2, options.fontMetrics().bigOpSpacing4 - _elem.height)
    };
  }
  var finalGroup;
  if (sup2 && sub2) {
    var bottom = options.fontMetrics().bigOpSpacing5 + sub2.elem.height + sub2.elem.depth + sub2.kern + base.depth + baseShift;
    finalGroup = makeVList({
      positionType: "bottom",
      positionData: bottom,
      children: [{
        type: "kern",
        size: options.fontMetrics().bigOpSpacing5
      }, {
        type: "elem",
        elem: sub2.elem,
        marginLeft: makeEm(-slant)
      }, {
        type: "kern",
        size: sub2.kern
      }, {
        type: "elem",
        elem: base
      }, {
        type: "kern",
        size: sup2.kern
      }, {
        type: "elem",
        elem: sup2.elem,
        marginLeft: makeEm(slant)
      }, {
        type: "kern",
        size: options.fontMetrics().bigOpSpacing5
      }]
    });
  } else if (sub2) {
    var top = base.height - baseShift;
    finalGroup = makeVList({
      positionType: "top",
      positionData: top,
      children: [{
        type: "kern",
        size: options.fontMetrics().bigOpSpacing5
      }, {
        type: "elem",
        elem: sub2.elem,
        marginLeft: makeEm(-slant)
      }, {
        type: "kern",
        size: sub2.kern
      }, {
        type: "elem",
        elem: base
      }]
    });
  } else if (sup2) {
    var _bottom = base.depth + baseShift;
    finalGroup = makeVList({
      positionType: "bottom",
      positionData: _bottom,
      children: [{
        type: "elem",
        elem: base
      }, {
        type: "kern",
        size: sup2.kern
      }, {
        type: "elem",
        elem: sup2.elem,
        marginLeft: makeEm(slant)
      }, {
        type: "kern",
        size: options.fontMetrics().bigOpSpacing5
      }]
    });
  } else {
    return base;
  }
  var parts = [finalGroup];
  if (sub2 && slant !== 0 && !subIsSingleCharacter) {
    var spacer = makeSpan(["mspace"], [], options);
    spacer.style.marginRight = makeEm(slant);
    parts.unshift(spacer);
  }
  return makeSpan(["mop", "op-limits"], parts, options);
};
var noSuccessor = /* @__PURE__ */ new Set(["\\smallint"]);
var htmlBuilder$2 = (grp, options) => {
  var supGroup;
  var subGroup;
  var hasLimits = false;
  var group;
  if (grp.type === "supsub") {
    supGroup = grp.sup;
    subGroup = grp.sub;
    group = assertNodeType(grp.base, "op");
    hasLimits = true;
  } else {
    group = assertNodeType(grp, "op");
  }
  var style = options.style;
  var large = false;
  if (style.size === Style$1.DISPLAY.size && group.symbol && !noSuccessor.has(group.name)) {
    large = true;
  }
  var base;
  var symbolItalic;
  if (group.symbol) {
    var fontName = large ? "Size2-Regular" : "Size1-Regular";
    var stash = "";
    if (group.name === "\\oiint" || group.name === "\\oiiint") {
      stash = group.name.slice(1);
      group.name = stash === "oiint" ? "\\iint" : "\\iiint";
    }
    base = makeSymbol(group.name, fontName, "math", options, ["mop", "op-symbol", large ? "large-op" : "small-op"]);
    symbolItalic = base.italic;
    if (stash.length > 0) {
      var oval = staticSvg(stash + "Size" + (large ? "2" : "1"), options);
      base = makeVList({
        positionType: "individualShift",
        children: [{
          type: "elem",
          elem: base,
          shift: 0
        }, {
          type: "elem",
          elem: oval,
          shift: large ? 0.08 : 0
        }]
      });
      group.name = "\\" + stash;
      base.classes.unshift("mop");
      base.italic = symbolItalic;
    }
  } else if (group.body) {
    var inner2 = buildExpression$1(group.body, options, true);
    if (inner2.length === 1 && inner2[0] instanceof SymbolNode) {
      base = inner2[0];
      base.classes[0] = "mop";
    } else {
      base = makeSpan(["mop"], inner2, options);
    }
  } else {
    var output = [];
    for (var i = 1; i < group.name.length; i++) {
      output.push(mathsym(group.name[i], group.mode, options));
    }
    base = makeSpan(["mop"], output, options);
  }
  var baseShift = 0;
  var slant = 0;
  if ((base instanceof SymbolNode || group.name === "\\oiint" || group.name === "\\oiiint") && !group.suppressBaseShift) {
    var _base$italic;
    baseShift = (base.height - base.depth) / 2 - options.fontMetrics().axisHeight;
    slant = (_base$italic = base.italic) != null ? _base$italic : 0;
  }
  if (hasLimits) {
    return assembleSupSub(base, supGroup, subGroup, options, style, slant, baseShift);
  } else {
    if (baseShift) {
      base.style.position = "relative";
      base.style.top = makeEm(baseShift);
    }
    return base;
  }
};
var mathmlBuilder$1 = (group, options) => {
  var node;
  if (group.symbol) {
    node = new MathNode("mo", [makeText(group.name, group.mode)]);
    if (noSuccessor.has(group.name)) {
      node.setAttribute("largeop", "false");
    }
  } else if (group.body) {
    node = new MathNode("mo", buildExpression2(group.body, options));
  } else {
    node = new MathNode("mi", [new TextNode(group.name.slice(1))]);
    var operator = new MathNode("mo", [makeText("\u2061", "text")]);
    if (group.parentIsSupSub) {
      node = new MathNode("mrow", [node, operator]);
    } else {
      node = newDocumentFragment([node, operator]);
    }
  }
  return node;
};
var singleCharBigOps = {
  "\u220F": "\\prod",
  "\u2210": "\\coprod",
  "\u2211": "\\sum",
  "\u22C0": "\\bigwedge",
  "\u22C1": "\\bigvee",
  "\u22C2": "\\bigcap",
  "\u22C3": "\\bigcup",
  "\u2A00": "\\bigodot",
  "\u2A01": "\\bigoplus",
  "\u2A02": "\\bigotimes",
  "\u2A04": "\\biguplus",
  "\u2A06": "\\bigsqcup"
};
defineFunction({
  type: "op",
  names: ["\\coprod", "\\bigvee", "\\bigwedge", "\\biguplus", "\\bigcap", "\\bigcup", "\\intop", "\\prod", "\\sum", "\\bigotimes", "\\bigoplus", "\\bigodot", "\\bigsqcup", "\\smallint", "\u220F", "\u2210", "\u2211", "\u22C0", "\u22C1", "\u22C2", "\u22C3", "\u2A00", "\u2A01", "\u2A02", "\u2A04", "\u2A06"],
  props: {
    numArgs: 0
  },
  handler: (_ref, args) => {
    var {
      parser,
      funcName
    } = _ref;
    var fName = funcName;
    if (fName.length === 1) {
      fName = singleCharBigOps[fName];
    }
    return {
      type: "op",
      mode: parser.mode,
      limits: true,
      parentIsSupSub: false,
      symbol: true,
      name: fName
    };
  },
  htmlBuilder: htmlBuilder$2,
  mathmlBuilder: mathmlBuilder$1
});
defineFunction({
  type: "op",
  names: ["\\mathop"],
  props: {
    numArgs: 1,
    primitive: true
  },
  handler: (_ref2, args) => {
    var {
      parser
    } = _ref2;
    var body = args[0];
    return {
      type: "op",
      mode: parser.mode,
      limits: false,
      parentIsSupSub: false,
      symbol: false,
      body: ordargument(body)
    };
  },
  htmlBuilder: htmlBuilder$2,
  mathmlBuilder: mathmlBuilder$1
});
var singleCharIntegrals = {
  "\u222B": "\\int",
  "\u222C": "\\iint",
  "\u222D": "\\iiint",
  "\u222E": "\\oint",
  "\u222F": "\\oiint",
  "\u2230": "\\oiiint"
};
defineFunction({
  type: "op",
  names: ["\\arcsin", "\\arccos", "\\arctan", "\\arctg", "\\arcctg", "\\arg", "\\ch", "\\cos", "\\cosec", "\\cosh", "\\cot", "\\cotg", "\\coth", "\\csc", "\\ctg", "\\cth", "\\deg", "\\dim", "\\exp", "\\hom", "\\ker", "\\lg", "\\ln", "\\log", "\\sec", "\\sin", "\\sinh", "\\sh", "\\tan", "\\tanh", "\\tg", "\\th"],
  props: {
    numArgs: 0
  },
  handler(_ref3) {
    var {
      parser,
      funcName
    } = _ref3;
    return {
      type: "op",
      mode: parser.mode,
      limits: false,
      parentIsSupSub: false,
      symbol: false,
      name: funcName
    };
  },
  htmlBuilder: htmlBuilder$2,
  mathmlBuilder: mathmlBuilder$1
});
defineFunction({
  type: "op",
  names: ["\\det", "\\gcd", "\\inf", "\\lim", "\\max", "\\min", "\\Pr", "\\sup"],
  props: {
    numArgs: 0
  },
  handler(_ref4) {
    var {
      parser,
      funcName
    } = _ref4;
    return {
      type: "op",
      mode: parser.mode,
      limits: true,
      parentIsSupSub: false,
      symbol: false,
      name: funcName
    };
  },
  htmlBuilder: htmlBuilder$2,
  mathmlBuilder: mathmlBuilder$1
});
defineFunction({
  type: "op",
  names: ["\\int", "\\iint", "\\iiint", "\\oint", "\\oiint", "\\oiiint", "\u222B", "\u222C", "\u222D", "\u222E", "\u222F", "\u2230"],
  props: {
    numArgs: 0,
    allowedInArgument: true
  },
  handler(_ref5) {
    var {
      parser,
      funcName
    } = _ref5;
    var fName = funcName;
    if (fName.length === 1) {
      fName = singleCharIntegrals[fName];
    }
    return {
      type: "op",
      mode: parser.mode,
      limits: false,
      parentIsSupSub: false,
      symbol: true,
      name: fName
    };
  },
  htmlBuilder: htmlBuilder$2,
  mathmlBuilder: mathmlBuilder$1
});
var htmlBuilder$1 = (grp, options) => {
  var supGroup;
  var subGroup;
  var hasLimits = false;
  var group;
  if (grp.type === "supsub") {
    supGroup = grp.sup;
    subGroup = grp.sub;
    group = assertNodeType(grp.base, "operatorname");
    hasLimits = true;
  } else {
    group = assertNodeType(grp, "operatorname");
  }
  var base;
  if (group.body.length > 0) {
    var body = group.body.map((child2) => {
      var childText = "text" in child2 ? child2.text : void 0;
      if (typeof childText === "string") {
        return {
          type: "textord",
          mode: child2.mode,
          text: childText
        };
      } else {
        return child2;
      }
    });
    var expression = buildExpression$1(body, options.withFont("mathrm"), true);
    for (var i = 0; i < expression.length; i++) {
      var child = expression[i];
      if (child instanceof SymbolNode) {
        child.text = child.text.replace(/\u2212/, "-").replace(/\u2217/, "*");
      }
    }
    base = makeSpan(["mop"], expression, options);
  } else {
    base = makeSpan(["mop"], [], options);
  }
  if (hasLimits) {
    return assembleSupSub(base, supGroup, subGroup, options, options.style, 0, 0);
  } else {
    return base;
  }
};
var mathmlBuilder2 = (group, options) => {
  var expression = buildExpression2(group.body, options.withFont("mathrm"));
  var isAllString = true;
  for (var i = 0; i < expression.length; i++) {
    var node = expression[i];
    if (node instanceof SpaceNode) ;
    else if (node instanceof MathNode) {
      switch (node.type) {
        case "mi":
        case "mn":
        case "mspace":
        case "mtext":
          break;
        // Do nothing yet.
        case "mo": {
          var child = node.children[0];
          if (node.children.length === 1 && child instanceof TextNode) {
            child.text = child.text.replace(/\u2212/, "-").replace(/\u2217/, "*");
          } else {
            isAllString = false;
          }
          break;
        }
        default:
          isAllString = false;
      }
    } else {
      isAllString = false;
    }
  }
  if (isAllString) {
    var word = expression.map((node2) => node2.toText()).join("");
    expression = [new TextNode(word)];
  }
  var identifier = new MathNode("mi", expression);
  identifier.setAttribute("mathvariant", "normal");
  var operator = new MathNode("mo", [makeText("\u2061", "text")]);
  if (group.parentIsSupSub) {
    return new MathNode("mrow", [identifier, operator]);
  } else {
    return newDocumentFragment([identifier, operator]);
  }
};
defineFunction({
  type: "operatorname",
  names: ["\\operatorname@", "\\operatornamewithlimits"],
  props: {
    numArgs: 1
  },
  handler: (_ref, args) => {
    var {
      parser,
      funcName
    } = _ref;
    var body = args[0];
    return {
      type: "operatorname",
      mode: parser.mode,
      body: ordargument(body),
      alwaysHandleSupSub: funcName === "\\operatornamewithlimits",
      limits: false,
      parentIsSupSub: false
    };
  },
  htmlBuilder: htmlBuilder$1,
  mathmlBuilder: mathmlBuilder2
});
defineMacro("\\operatorname", "\\@ifstar\\operatornamewithlimits\\operatorname@");
defineFunctionBuilders({
  type: "ordgroup",
  htmlBuilder(group, options) {
    if (group.semisimple) {
      return makeFragment(buildExpression$1(group.body, options, false));
    }
    return makeSpan(["mord"], buildExpression$1(group.body, options, true), options);
  },
  mathmlBuilder(group, options) {
    return buildExpressionRow(group.body, options, true);
  }
});
defineFunction({
  type: "overline",
  names: ["\\overline"],
  props: {
    numArgs: 1
  },
  handler(_ref, args) {
    var {
      parser
    } = _ref;
    var body = args[0];
    return {
      type: "overline",
      mode: parser.mode,
      body
    };
  },
  htmlBuilder(group, options) {
    var innerGroup = buildGroup$1(group.body, options.havingCrampedStyle());
    var line = makeLineSpan("overline-line", options);
    var defaultRuleThickness = options.fontMetrics().defaultRuleThickness;
    var vlist = makeVList({
      positionType: "firstBaseline",
      children: [{
        type: "elem",
        elem: innerGroup
      }, {
        type: "kern",
        size: 3 * defaultRuleThickness
      }, {
        type: "elem",
        elem: line
      }, {
        type: "kern",
        size: defaultRuleThickness
      }]
    });
    return makeSpan(["mord", "overline"], [vlist], options);
  },
  mathmlBuilder(group, options) {
    var operator = new MathNode("mo", [new TextNode("\u203E")]);
    operator.setAttribute("stretchy", "true");
    var node = new MathNode("mover", [buildGroup2(group.body, options), operator]);
    node.setAttribute("accent", "true");
    return node;
  }
});
defineFunction({
  type: "phantom",
  names: ["\\phantom"],
  props: {
    numArgs: 1,
    allowedInText: true
  },
  handler: (_ref, args) => {
    var {
      parser
    } = _ref;
    var body = args[0];
    return {
      type: "phantom",
      mode: parser.mode,
      body: ordargument(body)
    };
  },
  htmlBuilder: (group, options) => {
    var elements = buildExpression$1(group.body, options.withPhantom(), false);
    return makeFragment(elements);
  },
  mathmlBuilder: (group, options) => {
    var inner2 = buildExpression2(group.body, options);
    return new MathNode("mphantom", inner2);
  }
});
defineMacro("\\hphantom", "\\smash{\\phantom{#1}}");
defineFunction({
  type: "vphantom",
  names: ["\\vphantom"],
  props: {
    numArgs: 1,
    allowedInText: true
  },
  handler: (_ref2, args) => {
    var {
      parser
    } = _ref2;
    var body = args[0];
    return {
      type: "vphantom",
      mode: parser.mode,
      body
    };
  },
  htmlBuilder: (group, options) => {
    var inner2 = makeSpan(["inner"], [buildGroup$1(group.body, options.withPhantom())]);
    var fix = makeSpan(["fix"], []);
    return makeSpan(["mord", "rlap"], [inner2, fix], options);
  },
  mathmlBuilder: (group, options) => {
    var inner2 = buildExpression2(ordargument(group.body), options);
    var phantom = new MathNode("mphantom", inner2);
    var node = new MathNode("mpadded", [phantom]);
    node.setAttribute("width", "0px");
    return node;
  }
});
defineFunction({
  type: "raisebox",
  names: ["\\raisebox"],
  props: {
    numArgs: 2,
    argTypes: ["size", "hbox"],
    allowedInText: true
  },
  handler(_ref, args) {
    var {
      parser
    } = _ref;
    var amount = assertNodeType(args[0], "size").value;
    var body = args[1];
    return {
      type: "raisebox",
      mode: parser.mode,
      dy: amount,
      body
    };
  },
  htmlBuilder(group, options) {
    var body = buildGroup$1(group.body, options);
    var dy = calculateSize(group.dy, options);
    return makeVList({
      positionType: "shift",
      positionData: -dy,
      children: [{
        type: "elem",
        elem: body
      }]
    });
  },
  mathmlBuilder(group, options) {
    var node = new MathNode("mpadded", [buildGroup2(group.body, options)]);
    var dy = group.dy.number + group.dy.unit;
    node.setAttribute("voffset", dy);
    return node;
  }
});
defineFunction({
  type: "internal",
  names: ["\\relax"],
  props: {
    numArgs: 0,
    allowedInText: true,
    allowedInArgument: true
  },
  handler(_ref) {
    var {
      parser
    } = _ref;
    return {
      type: "internal",
      mode: parser.mode
    };
  }
});
defineFunction({
  type: "rule",
  names: ["\\rule"],
  props: {
    numArgs: 2,
    numOptionalArgs: 1,
    allowedInText: true,
    allowedInMath: true,
    argTypes: ["size", "size", "size"]
  },
  handler(_ref, args, optArgs) {
    var {
      parser
    } = _ref;
    var shift = optArgs[0];
    var width = assertNodeType(args[0], "size");
    var height = assertNodeType(args[1], "size");
    return {
      type: "rule",
      mode: parser.mode,
      shift: shift && assertNodeType(shift, "size").value,
      width: width.value,
      height: height.value
    };
  },
  htmlBuilder(group, options) {
    var rule = makeSpan(["mord", "rule"], [], options);
    var width = calculateSize(group.width, options);
    var height = calculateSize(group.height, options);
    var shift = group.shift ? calculateSize(group.shift, options) : 0;
    rule.style.borderRightWidth = makeEm(width);
    rule.style.borderTopWidth = makeEm(height);
    rule.style.bottom = makeEm(shift);
    rule.width = width;
    rule.height = height + shift;
    rule.depth = -shift;
    rule.maxFontSize = height * 1.125 * options.sizeMultiplier;
    return rule;
  },
  mathmlBuilder(group, options) {
    var width = calculateSize(group.width, options);
    var height = calculateSize(group.height, options);
    var shift = group.shift ? calculateSize(group.shift, options) : 0;
    var color = options.color && options.getColor() || "black";
    var rule = new MathNode("mspace");
    rule.setAttribute("mathbackground", color);
    rule.setAttribute("width", makeEm(width));
    rule.setAttribute("height", makeEm(height));
    var wrapper = new MathNode("mpadded", [rule]);
    if (shift >= 0) {
      wrapper.setAttribute("height", makeEm(shift));
    } else {
      wrapper.setAttribute("height", makeEm(shift));
      wrapper.setAttribute("depth", makeEm(-shift));
    }
    wrapper.setAttribute("voffset", makeEm(shift));
    return wrapper;
  }
});
function sizingGroup(value, options, baseOptions) {
  var inner2 = buildExpression$1(value, options, false);
  var multiplier = options.sizeMultiplier / baseOptions.sizeMultiplier;
  for (var i = 0; i < inner2.length; i++) {
    var pos = inner2[i].classes.indexOf("sizing");
    if (pos < 0) {
      Array.prototype.push.apply(inner2[i].classes, options.sizingClasses(baseOptions));
    } else if (inner2[i].classes[pos + 1] === "reset-size" + options.size) {
      inner2[i].classes[pos + 1] = "reset-size" + baseOptions.size;
    }
    inner2[i].height *= multiplier;
    inner2[i].depth *= multiplier;
  }
  return makeFragment(inner2);
}
var sizeFuncs = ["\\tiny", "\\sixptsize", "\\scriptsize", "\\footnotesize", "\\small", "\\normalsize", "\\large", "\\Large", "\\LARGE", "\\huge", "\\Huge"];
var htmlBuilder2 = (group, options) => {
  var newOptions = options.havingSize(group.size);
  return sizingGroup(group.body, newOptions, options);
};
defineFunction({
  type: "sizing",
  names: sizeFuncs,
  props: {
    numArgs: 0,
    allowedInText: true
  },
  handler: (_ref, args) => {
    var {
      breakOnTokenText,
      funcName,
      parser
    } = _ref;
    var body = parser.parseExpression(false, breakOnTokenText);
    return {
      type: "sizing",
      mode: parser.mode,
      // Figure out what size to use based on the list of functions above
      size: sizeFuncs.indexOf(funcName) + 1,
      body
    };
  },
  htmlBuilder: htmlBuilder2,
  mathmlBuilder: (group, options) => {
    var newOptions = options.havingSize(group.size);
    var inner2 = buildExpression2(group.body, newOptions);
    var node = new MathNode("mstyle", inner2);
    node.setAttribute("mathsize", makeEm(newOptions.sizeMultiplier));
    return node;
  }
});
defineFunction({
  type: "smash",
  names: ["\\smash"],
  props: {
    numArgs: 1,
    numOptionalArgs: 1,
    allowedInText: true
  },
  handler: (_ref, args, optArgs) => {
    var {
      parser
    } = _ref;
    var smashHeight = false;
    var smashDepth = false;
    var tbArg = optArgs[0] && assertNodeType(optArgs[0], "ordgroup");
    if (tbArg) {
      var letter2;
      for (var i = 0; i < tbArg.body.length; ++i) {
        var node = tbArg.body[i];
        letter2 = assertSymbolNodeType(node).text;
        if (letter2 === "t") {
          smashHeight = true;
        } else if (letter2 === "b") {
          smashDepth = true;
        } else {
          smashHeight = false;
          smashDepth = false;
          break;
        }
      }
    } else {
      smashHeight = true;
      smashDepth = true;
    }
    var body = args[0];
    return {
      type: "smash",
      mode: parser.mode,
      body,
      smashHeight,
      smashDepth
    };
  },
  htmlBuilder: (group, options) => {
    var node = makeSpan([], [buildGroup$1(group.body, options)]);
    if (!group.smashHeight && !group.smashDepth) {
      return node;
    }
    if (group.smashHeight) {
      node.height = 0;
    }
    if (group.smashDepth) {
      node.depth = 0;
    }
    if (group.smashHeight && group.smashDepth) {
      return makeSpan(["mord", "smash"], [node], options);
    }
    if (node.children) {
      for (var i = 0; i < node.children.length; i++) {
        if (group.smashHeight) {
          node.children[i].height = 0;
        }
        if (group.smashDepth) {
          node.children[i].depth = 0;
        }
      }
    }
    var smashedNode = makeVList({
      positionType: "firstBaseline",
      children: [{
        type: "elem",
        elem: node
      }]
    });
    return makeSpan(["mord"], [smashedNode], options);
  },
  mathmlBuilder: (group, options) => {
    var node = new MathNode("mpadded", [buildGroup2(group.body, options)]);
    if (group.smashHeight) {
      node.setAttribute("height", "0px");
    }
    if (group.smashDepth) {
      node.setAttribute("depth", "0px");
    }
    return node;
  }
});
defineFunction({
  type: "sqrt",
  names: ["\\sqrt"],
  props: {
    numArgs: 1,
    numOptionalArgs: 1
  },
  handler(_ref, args, optArgs) {
    var {
      parser
    } = _ref;
    var index = optArgs[0];
    var body = args[0];
    return {
      type: "sqrt",
      mode: parser.mode,
      body,
      index
    };
  },
  htmlBuilder(group, options) {
    var inner2 = buildGroup$1(group.body, options.havingCrampedStyle());
    if (inner2.height === 0) {
      inner2.height = options.fontMetrics().xHeight;
    }
    inner2 = wrapFragment(inner2, options);
    var metrics = options.fontMetrics();
    var theta = metrics.defaultRuleThickness;
    var phi = theta;
    if (options.style.id < Style$1.TEXT.id) {
      phi = options.fontMetrics().xHeight;
    }
    var lineClearance = theta + phi / 4;
    var minDelimiterHeight = inner2.height + inner2.depth + lineClearance + theta;
    var {
      span: img,
      ruleWidth,
      advanceWidth
    } = makeSqrtImage(minDelimiterHeight, options);
    var delimDepth = img.height - ruleWidth;
    if (delimDepth > inner2.height + inner2.depth + lineClearance) {
      lineClearance = (lineClearance + delimDepth - inner2.height - inner2.depth) / 2;
    }
    var imgShift = img.height - inner2.height - lineClearance - ruleWidth;
    inner2.style.paddingLeft = makeEm(advanceWidth);
    var body = makeVList({
      positionType: "firstBaseline",
      children: [{
        type: "elem",
        elem: inner2,
        wrapperClasses: ["svg-align"]
      }, {
        type: "kern",
        size: -(inner2.height + imgShift)
      }, {
        type: "elem",
        elem: img
      }, {
        type: "kern",
        size: ruleWidth
      }]
    });
    if (!group.index) {
      return makeSpan(["mord", "sqrt"], [body], options);
    } else {
      var newOptions = options.havingStyle(Style$1.SCRIPTSCRIPT);
      var rootm = buildGroup$1(group.index, newOptions, options);
      var toShift = 0.6 * (body.height - body.depth);
      var rootVList = makeVList({
        positionType: "shift",
        positionData: -toShift,
        children: [{
          type: "elem",
          elem: rootm
        }]
      });
      var rootVListWrap = makeSpan(["root"], [rootVList]);
      return makeSpan(["mord", "sqrt"], [rootVListWrap, body], options);
    }
  },
  mathmlBuilder(group, options) {
    var {
      body,
      index
    } = group;
    return index ? new MathNode("mroot", [buildGroup2(body, options), buildGroup2(index, options)]) : new MathNode("msqrt", [buildGroup2(body, options)]);
  }
});
var styleMap = {
  "display": Style$1.DISPLAY,
  "text": Style$1.TEXT,
  "script": Style$1.SCRIPT,
  "scriptscript": Style$1.SCRIPTSCRIPT
};
function isStyleStr(s) {
  return s in styleMap;
}
defineFunction({
  type: "styling",
  names: ["\\displaystyle", "\\textstyle", "\\scriptstyle", "\\scriptscriptstyle"],
  props: {
    numArgs: 0,
    allowedInText: true,
    primitive: true
  },
  handler(_ref, args) {
    var {
      breakOnTokenText,
      funcName,
      parser
    } = _ref;
    var body = parser.parseExpression(true, breakOnTokenText);
    var style = funcName.slice(1, funcName.length - 5);
    if (!isStyleStr(style)) {
      throw new Error("Unknown style: " + style);
    }
    return {
      type: "styling",
      mode: parser.mode,
      // Figure out what style to use by pulling out the style from
      // the function name
      style,
      body
    };
  },
  htmlBuilder(group, options) {
    var newStyle = styleMap[group.style];
    var newOptions = options.havingStyle(newStyle);
    if (group.resetFont) {
      newOptions = newOptions.withFont("");
    }
    return sizingGroup(group.body, newOptions, options);
  },
  mathmlBuilder(group, options) {
    var newStyle = styleMap[group.style];
    var newOptions = options.havingStyle(newStyle);
    if (group.resetFont) {
      newOptions = newOptions.withFont("");
    }
    var inner2 = buildExpression2(group.body, newOptions);
    var node = new MathNode("mstyle", inner2);
    var styleAttributes = {
      "display": ["0", "true"],
      "text": ["0", "false"],
      "script": ["1", "false"],
      "scriptscript": ["2", "false"]
    };
    var attr = styleAttributes[group.style];
    node.setAttribute("scriptlevel", attr[0]);
    node.setAttribute("displaystyle", attr[1]);
    return node;
  }
});
var htmlBuilderDelegate = function htmlBuilderDelegate2(group, options) {
  var base = group.base;
  if (!base) {
    return null;
  } else if (base.type === "op") {
    var delegate = base.limits && (options.style.size === Style$1.DISPLAY.size || base.alwaysHandleSupSub);
    return delegate ? htmlBuilder$2 : null;
  } else if (base.type === "operatorname") {
    var _delegate = base.alwaysHandleSupSub && (options.style.size === Style$1.DISPLAY.size || base.limits);
    return _delegate ? htmlBuilder$1 : null;
  } else if (base.type === "accent") {
    return isCharacterBox(base.base) ? htmlBuilder$a : null;
  } else if (base.type === "horizBrace") {
    var isSup = !group.sub;
    return isSup === base.isOver ? htmlBuilder$3 : null;
  } else {
    return null;
  }
};
defineFunctionBuilders({
  type: "supsub",
  htmlBuilder(group, options) {
    var builderDelegate = htmlBuilderDelegate(group, options);
    if (builderDelegate) {
      return builderDelegate(group, options);
    }
    var {
      base: valueBase,
      sup: valueSup,
      sub: valueSub
    } = group;
    var base = buildGroup$1(valueBase, options);
    var supm;
    var subm;
    var metrics = options.fontMetrics();
    var supShift = 0;
    var subShift = 0;
    var isCharBox = valueBase && isCharacterBox(valueBase);
    if (valueSup) {
      var newOptions = options.havingStyle(options.style.sup());
      supm = buildGroup$1(valueSup, newOptions, options);
      if (!isCharBox) {
        supShift = base.height - newOptions.fontMetrics().supDrop * newOptions.sizeMultiplier / options.sizeMultiplier;
      }
    }
    if (valueSub) {
      var _newOptions = options.havingStyle(options.style.sub());
      subm = buildGroup$1(valueSub, _newOptions, options);
      if (!isCharBox) {
        subShift = base.depth + _newOptions.fontMetrics().subDrop * _newOptions.sizeMultiplier / options.sizeMultiplier;
      }
    }
    var minSupShift;
    if (options.style === Style$1.DISPLAY) {
      minSupShift = metrics.sup1;
    } else if (options.style.cramped) {
      minSupShift = metrics.sup3;
    } else {
      minSupShift = metrics.sup2;
    }
    var multiplier = options.sizeMultiplier;
    var marginRight = makeEm(0.5 / metrics.ptPerEm / multiplier);
    var marginLeft = null;
    if (subm) {
      var isOiint = group.base && group.base.type === "op" && group.base.name && (group.base.name === "\\oiint" || group.base.name === "\\oiiint");
      if (base instanceof SymbolNode || isOiint) {
        var _base$italic;
        marginLeft = makeEm(-((_base$italic = base.italic) != null ? _base$italic : 0));
      }
    }
    var supsub;
    if (supm && subm) {
      supShift = Math.max(supShift, minSupShift, supm.depth + 0.25 * metrics.xHeight);
      subShift = Math.max(subShift, metrics.sub2);
      var ruleWidth = metrics.defaultRuleThickness;
      var maxWidth = 4 * ruleWidth;
      if (supShift - supm.depth - (subm.height - subShift) < maxWidth) {
        subShift = maxWidth - (supShift - supm.depth) + subm.height;
        var psi = 0.8 * metrics.xHeight - (supShift - supm.depth);
        if (psi > 0) {
          supShift += psi;
          subShift -= psi;
        }
      }
      var vlistElem = [{
        type: "elem",
        elem: subm,
        shift: subShift,
        marginRight,
        marginLeft
      }, {
        type: "elem",
        elem: supm,
        shift: -supShift,
        marginRight
      }];
      supsub = makeVList({
        positionType: "individualShift",
        children: vlistElem
      });
    } else if (subm) {
      subShift = Math.max(subShift, metrics.sub1, subm.height - 0.8 * metrics.xHeight);
      var _vlistElem = [{
        type: "elem",
        elem: subm,
        marginLeft,
        marginRight
      }];
      supsub = makeVList({
        positionType: "shift",
        positionData: subShift,
        children: _vlistElem
      });
    } else if (supm) {
      supShift = Math.max(supShift, minSupShift, supm.depth + 0.25 * metrics.xHeight);
      supsub = makeVList({
        positionType: "shift",
        positionData: -supShift,
        children: [{
          type: "elem",
          elem: supm,
          marginRight
        }]
      });
    } else {
      throw new Error("supsub must have either sup or sub.");
    }
    var mclass = getTypeOfDomTree(base, "right") || "mord";
    return makeSpan([mclass], [base, makeSpan(["msupsub"], [supsub])], options);
  },
  mathmlBuilder(group, options) {
    var isBrace = false;
    var isOver;
    var isSup;
    if (group.base && group.base.type === "horizBrace") {
      isSup = !!group.sup;
      if (isSup === group.base.isOver) {
        isBrace = true;
        isOver = group.base.isOver;
      }
    }
    if (group.base && (group.base.type === "op" || group.base.type === "operatorname")) {
      group.base.parentIsSupSub = true;
    }
    var children = [buildGroup2(group.base, options)];
    if (group.sub) {
      children.push(buildGroup2(group.sub, options));
    }
    if (group.sup) {
      children.push(buildGroup2(group.sup, options));
    }
    var nodeType;
    if (isBrace) {
      nodeType = isOver ? "mover" : "munder";
    } else if (!group.sub) {
      var base = group.base;
      if (base && base.type === "op" && base.limits && (options.style === Style$1.DISPLAY || base.alwaysHandleSupSub)) {
        nodeType = "mover";
      } else if (base && base.type === "operatorname" && base.alwaysHandleSupSub && (base.limits || options.style === Style$1.DISPLAY)) {
        nodeType = "mover";
      } else {
        nodeType = "msup";
      }
    } else if (!group.sup) {
      var _base = group.base;
      if (_base && _base.type === "op" && _base.limits && (options.style === Style$1.DISPLAY || _base.alwaysHandleSupSub)) {
        nodeType = "munder";
      } else if (_base && _base.type === "operatorname" && _base.alwaysHandleSupSub && (_base.limits || options.style === Style$1.DISPLAY)) {
        nodeType = "munder";
      } else {
        nodeType = "msub";
      }
    } else {
      var _base2 = group.base;
      if (_base2 && _base2.type === "op" && _base2.limits && options.style === Style$1.DISPLAY) {
        nodeType = "munderover";
      } else if (_base2 && _base2.type === "operatorname" && _base2.alwaysHandleSupSub && (options.style === Style$1.DISPLAY || _base2.limits)) {
        nodeType = "munderover";
      } else {
        nodeType = "msubsup";
      }
    }
    return new MathNode(nodeType, children);
  }
});
defineFunctionBuilders({
  type: "atom",
  htmlBuilder(group, options) {
    return mathsym(group.text, group.mode, options, ["m" + group.family]);
  },
  mathmlBuilder(group, options) {
    var node = new MathNode("mo", [makeText(group.text, group.mode)]);
    if (group.family === "bin") {
      var variant = getVariant(group, options);
      if (variant === "bold-italic") {
        node.setAttribute("mathvariant", variant);
      }
    } else if (group.family === "punct") {
      node.setAttribute("separator", "true");
    } else if (group.family === "open" || group.family === "close") {
      node.setAttribute("stretchy", "false");
    }
    return node;
  }
});
var defaultVariant = {
  "mi": "italic",
  "mn": "normal",
  "mtext": "normal"
};
defineFunctionBuilders({
  type: "mathord",
  htmlBuilder(group, options) {
    return makeOrd(group, options, "mathord");
  },
  mathmlBuilder(group, options) {
    var node = new MathNode("mi", [makeText(group.text, group.mode, options)]);
    var variant = getVariant(group, options) || "italic";
    if (variant !== defaultVariant[node.type]) {
      node.setAttribute("mathvariant", variant);
    }
    return node;
  }
});
defineFunctionBuilders({
  type: "textord",
  htmlBuilder(group, options) {
    return makeOrd(group, options, "textord");
  },
  mathmlBuilder(group, options) {
    var text2 = makeText(group.text, group.mode, options);
    var variant = getVariant(group, options) || "normal";
    var node;
    if (group.mode === "text") {
      node = new MathNode("mtext", [text2]);
    } else if (/[0-9]/.test(group.text)) {
      node = new MathNode("mn", [text2]);
    } else if (group.text === "\\prime") {
      node = new MathNode("mo", [text2]);
    } else {
      node = new MathNode("mi", [text2]);
    }
    if (variant !== defaultVariant[node.type]) {
      node.setAttribute("mathvariant", variant);
    }
    return node;
  }
});
var cssSpace = {
  "\\nobreak": "nobreak",
  "\\allowbreak": "allowbreak"
};
var regularSpace = {
  " ": {},
  "\\ ": {},
  "~": {
    className: "nobreak"
  },
  "\\space": {},
  "\\nobreakspace": {
    className: "nobreak"
  }
};
defineFunctionBuilders({
  type: "spacing",
  htmlBuilder(group, options) {
    if (regularSpace.hasOwnProperty(group.text)) {
      var className = regularSpace[group.text].className || "";
      if (group.mode === "text") {
        var ord = makeOrd(group, options, "textord");
        ord.classes.push(className);
        return ord;
      } else {
        return makeSpan(["mspace", className], [mathsym(group.text, group.mode, options)], options);
      }
    } else if (cssSpace.hasOwnProperty(group.text)) {
      return makeSpan(["mspace", cssSpace[group.text]], [], options);
    } else {
      throw new ParseError('Unknown type of space "' + group.text + '"');
    }
  },
  mathmlBuilder(group, options) {
    var node;
    if (regularSpace.hasOwnProperty(group.text)) {
      node = new MathNode("mtext", [new TextNode("\xA0")]);
    } else if (cssSpace.hasOwnProperty(group.text)) {
      return new MathNode("mspace");
    } else {
      throw new ParseError('Unknown type of space "' + group.text + '"');
    }
    return node;
  }
});
var pad = () => {
  var padNode = new MathNode("mtd", []);
  padNode.setAttribute("width", "50%");
  return padNode;
};
defineFunctionBuilders({
  type: "tag",
  mathmlBuilder(group, options) {
    var table = new MathNode("mtable", [new MathNode("mtr", [pad(), new MathNode("mtd", [buildExpressionRow(group.body, options)]), pad(), new MathNode("mtd", [buildExpressionRow(group.tag, options)])])]);
    table.setAttribute("width", "100%");
    return table;
  }
});
var textFontFamilies = {
  "\\text": void 0,
  "\\textrm": "textrm",
  "\\textsf": "textsf",
  "\\texttt": "texttt",
  "\\textnormal": "textrm"
};
var textFontWeights = {
  "\\textbf": "textbf",
  "\\textmd": "textmd"
};
var textFontShapes = {
  "\\textit": "textit",
  "\\textup": "textup"
};
var optionsWithFont = (group, options) => {
  var font = group.font;
  if (!font) {
    return options;
  } else if (textFontFamilies[font]) {
    return options.withTextFontFamily(textFontFamilies[font]);
  } else if (textFontWeights[font]) {
    return options.withTextFontWeight(textFontWeights[font]);
  } else if (font === "\\emph") {
    return options.fontShape === "textit" ? options.withTextFontShape("textup") : options.withTextFontShape("textit");
  }
  return options.withTextFontShape(textFontShapes[font]);
};
defineFunction({
  type: "text",
  names: [
    // Font families
    "\\text",
    "\\textrm",
    "\\textsf",
    "\\texttt",
    "\\textnormal",
    // Font weights
    "\\textbf",
    "\\textmd",
    // Font Shapes
    "\\textit",
    "\\textup",
    "\\emph"
  ],
  props: {
    numArgs: 1,
    argTypes: ["text"],
    allowedInArgument: true,
    allowedInText: true
  },
  handler(_ref, args) {
    var {
      parser,
      funcName
    } = _ref;
    var body = args[0];
    return {
      type: "text",
      mode: parser.mode,
      body: ordargument(body),
      font: funcName
    };
  },
  htmlBuilder(group, options) {
    var newOptions = optionsWithFont(group, options);
    var inner2 = buildExpression$1(group.body, newOptions, true);
    return makeSpan(["mord", "text"], inner2, newOptions);
  },
  mathmlBuilder(group, options) {
    var newOptions = optionsWithFont(group, options);
    return buildExpressionRow(group.body, newOptions);
  }
});
defineFunction({
  type: "underline",
  names: ["\\underline"],
  props: {
    numArgs: 1,
    allowedInText: true
  },
  handler(_ref, args) {
    var {
      parser
    } = _ref;
    return {
      type: "underline",
      mode: parser.mode,
      body: args[0]
    };
  },
  htmlBuilder(group, options) {
    var innerGroup = buildGroup$1(group.body, options);
    var line = makeLineSpan("underline-line", options);
    var defaultRuleThickness = options.fontMetrics().defaultRuleThickness;
    var vlist = makeVList({
      positionType: "top",
      positionData: innerGroup.height,
      children: [{
        type: "kern",
        size: defaultRuleThickness
      }, {
        type: "elem",
        elem: line
      }, {
        type: "kern",
        size: 3 * defaultRuleThickness
      }, {
        type: "elem",
        elem: innerGroup
      }]
    });
    return makeSpan(["mord", "underline"], [vlist], options);
  },
  mathmlBuilder(group, options) {
    var operator = new MathNode("mo", [new TextNode("\u203E")]);
    operator.setAttribute("stretchy", "true");
    var node = new MathNode("munder", [buildGroup2(group.body, options), operator]);
    node.setAttribute("accentunder", "true");
    return node;
  }
});
defineFunction({
  type: "vcenter",
  names: ["\\vcenter"],
  props: {
    numArgs: 1,
    argTypes: ["original"],
    // In LaTeX, \vcenter can act only on a box.
    allowedInText: false
  },
  handler(_ref, args) {
    var {
      parser
    } = _ref;
    return {
      type: "vcenter",
      mode: parser.mode,
      body: args[0]
    };
  },
  htmlBuilder(group, options) {
    var body = buildGroup$1(group.body, options);
    var axisHeight = options.fontMetrics().axisHeight;
    var dy = 0.5 * (body.height - axisHeight - (body.depth + axisHeight));
    return makeVList({
      positionType: "shift",
      positionData: dy,
      children: [{
        type: "elem",
        elem: body
      }]
    });
  },
  mathmlBuilder(group, options) {
    var mpadded = new MathNode("mpadded", [buildGroup2(group.body, options)], ["vcenter"]);
    return new MathNode("mrow", [mpadded]);
  }
});
defineFunction({
  type: "verb",
  names: ["\\verb"],
  props: {
    numArgs: 0,
    allowedInText: true
  },
  handler(context, args, optArgs) {
    throw new ParseError("\\verb ended by end of line instead of matching delimiter");
  },
  htmlBuilder(group, options) {
    var text2 = makeVerb(group);
    var body = [];
    var newOptions = options.havingStyle(options.style.text());
    for (var i = 0; i < text2.length; i++) {
      var c = text2[i];
      if (c === "~") {
        c = "\\textasciitilde";
      }
      body.push(makeSymbol(c, "Typewriter-Regular", group.mode, newOptions, ["mord", "texttt"]));
    }
    return makeSpan(["mord", "text"].concat(newOptions.sizingClasses(options)), tryCombineChars(body), newOptions);
  },
  mathmlBuilder(group, options) {
    var text2 = new TextNode(makeVerb(group));
    var node = new MathNode("mtext", [text2]);
    node.setAttribute("mathvariant", "monospace");
    return node;
  }
});
var makeVerb = (group) => group.body.replace(/ /g, group.star ? "\u2423" : "\xA0");
var functions = _functions;
var spaceRegexString = "[ \r\n	]";
var controlWordRegexString = "\\\\[a-zA-Z@]+";
var controlSymbolRegexString = "\\\\[^\uD800-\uDFFF]";
var controlWordWhitespaceRegexString = "(" + controlWordRegexString + ")" + spaceRegexString + "*";
var controlSpaceRegexString = "\\\\(\n|[ \r	]+\n?)[ \r	]*";
var combiningDiacriticalMarkString = "[\u0300-\u036F]";
var combiningDiacriticalMarksEndRegex = new RegExp(combiningDiacriticalMarkString + "+$");
var tokenRegexString = "(" + spaceRegexString + "+)|" + // whitespace
(controlSpaceRegexString + "|") + // \whitespace
"([!-\\[\\]-\u2027\u202A-\uD7FF\uF900-\uFFFF]" + // single codepoint
(combiningDiacriticalMarkString + "*") + // ...plus accents
"|[\uD800-\uDBFF][\uDC00-\uDFFF]" + // surrogate pair
(combiningDiacriticalMarkString + "*") + // ...plus accents
"|\\\\verb\\*([^]).*?\\4|\\\\verb([^*a-zA-Z]).*?\\5" + // \verb unstarred
("|" + controlWordWhitespaceRegexString) + // \macroName + spaces
("|" + controlSymbolRegexString + ")");
var Lexer = class {
  constructor(input, settings) {
    this.input = void 0;
    this.settings = void 0;
    this.tokenRegex = void 0;
    this.catcodes = void 0;
    this.input = input;
    this.settings = settings;
    this.tokenRegex = new RegExp(tokenRegexString, "g");
    this.catcodes = {
      "%": 14,
      // comment character
      "~": 13
      // active character
    };
  }
  setCatcode(char, code) {
    this.catcodes[char] = code;
  }
  /**
   * This function lexes a single token.
   */
  lex() {
    var input = this.input;
    var pos = this.tokenRegex.lastIndex;
    if (pos === input.length) {
      return new Token("EOF", new SourceLocation(this, pos, pos));
    }
    var match = this.tokenRegex.exec(input);
    if (match === null || match.index !== pos) {
      throw new ParseError("Unexpected character: '" + input[pos] + "'", new Token(input[pos], new SourceLocation(this, pos, pos + 1)));
    }
    var text2 = match[6] || match[3] || (match[2] ? "\\ " : " ");
    if (this.catcodes[text2] === 14) {
      var nlIndex = input.indexOf("\n", this.tokenRegex.lastIndex);
      if (nlIndex === -1) {
        this.tokenRegex.lastIndex = input.length;
        this.settings.reportNonstrict("commentAtEnd", "% comment has no terminating newline; LaTeX would fail because of commenting the end of math mode (e.g. $)");
      } else {
        this.tokenRegex.lastIndex = nlIndex + 1;
      }
      return this.lex();
    }
    return new Token(text2, new SourceLocation(this, pos, this.tokenRegex.lastIndex));
  }
};
var Namespace = class {
  /**
   * Both arguments are optional.  The first argument is an object of
   * built-in mappings which never change.  The second argument is an object
   * of initial (global-level) mappings, which will constantly change
   * according to any global/top-level `set`s done.
   */
  constructor(builtins, globalMacros) {
    if (builtins === void 0) {
      builtins = {};
    }
    if (globalMacros === void 0) {
      globalMacros = {};
    }
    this.current = void 0;
    this.builtins = void 0;
    this.undefStack = void 0;
    this.current = globalMacros;
    this.builtins = builtins;
    this.undefStack = [];
  }
  /**
   * Start a new nested group, affecting future local `set`s.
   */
  beginGroup() {
    this.undefStack.push({});
  }
  /**
   * End current nested group, restoring values before the group began.
   */
  endGroup() {
    if (this.undefStack.length === 0) {
      throw new ParseError("Unbalanced namespace destruction: attempt to pop global namespace; please report this as a bug");
    }
    var undefs = this.undefStack.pop();
    for (var undef in undefs) {
      if (undefs.hasOwnProperty(undef)) {
        if (undefs[undef] == null) {
          delete this.current[undef];
        } else {
          this.current[undef] = undefs[undef];
        }
      }
    }
  }
  /**
   * Ends all currently nested groups (if any), restoring values before the
   * groups began.  Useful in case of an error in the middle of parsing.
   */
  endGroups() {
    while (this.undefStack.length > 0) {
      this.endGroup();
    }
  }
  /**
   * Detect whether `name` has a definition.  Equivalent to
   * `get(name) != null`.
   */
  has(name2) {
    return this.current.hasOwnProperty(name2) || this.builtins.hasOwnProperty(name2);
  }
  /**
   * Get the current value of a name, or `undefined` if there is no value.
   *
   * Note: Do not use `if (namespace.get(...))` to detect whether a macro
   * is defined, as the definition may be the empty string which evaluates
   * to `false` in JavaScript.  Use `if (namespace.get(...) != null)` or
   * `if (namespace.has(...))`.
   */
  get(name2) {
    if (this.current.hasOwnProperty(name2)) {
      return this.current[name2];
    } else {
      return this.builtins[name2];
    }
  }
  /**
   * Set the current value of a name, and optionally set it globally too.
   * Local set() sets the current value and (when appropriate) adds an undo
   * operation to the undo stack.  Global set() may change the undo
   * operation at every level, so takes time linear in their number.
   * A value of undefined means to delete existing definitions.
   */
  set(name2, value, global) {
    if (global === void 0) {
      global = false;
    }
    if (global) {
      for (var i = 0; i < this.undefStack.length; i++) {
        delete this.undefStack[i][name2];
      }
      if (this.undefStack.length > 0) {
        this.undefStack[this.undefStack.length - 1][name2] = value;
      }
    } else {
      var top = this.undefStack[this.undefStack.length - 1];
      if (top && !top.hasOwnProperty(name2)) {
        top[name2] = this.current[name2];
      }
    }
    if (value == null) {
      delete this.current[name2];
    } else {
      this.current[name2] = value;
    }
  }
};
var macros = _macros;
defineMacro("\\noexpand", function(context) {
  var t = context.popToken();
  if (context.isExpandable(t.text)) {
    t.noexpand = true;
    t.treatAsRelax = true;
  }
  return {
    tokens: [t],
    numArgs: 0
  };
});
defineMacro("\\expandafter", function(context) {
  var t = context.popToken();
  context.expandOnce(true);
  return {
    tokens: [t],
    numArgs: 0
  };
});
defineMacro("\\@firstoftwo", function(context) {
  var args = context.consumeArgs(2);
  return {
    tokens: args[0],
    numArgs: 0
  };
});
defineMacro("\\@secondoftwo", function(context) {
  var args = context.consumeArgs(2);
  return {
    tokens: args[1],
    numArgs: 0
  };
});
defineMacro("\\@ifnextchar", function(context) {
  var args = context.consumeArgs(3);
  context.consumeSpaces();
  var nextToken = context.future();
  if (args[0].length === 1 && args[0][0].text === nextToken.text) {
    return {
      tokens: args[1],
      numArgs: 0
    };
  } else {
    return {
      tokens: args[2],
      numArgs: 0
    };
  }
});
defineMacro("\\@ifstar", "\\@ifnextchar *{\\@firstoftwo{#1}}");
defineMacro("\\TextOrMath", function(context) {
  var args = context.consumeArgs(2);
  if (context.mode === "text") {
    return {
      tokens: args[0],
      numArgs: 0
    };
  } else {
    return {
      tokens: args[1],
      numArgs: 0
    };
  }
});
var digitToNumber = {
  "0": 0,
  "1": 1,
  "2": 2,
  "3": 3,
  "4": 4,
  "5": 5,
  "6": 6,
  "7": 7,
  "8": 8,
  "9": 9,
  "a": 10,
  "A": 10,
  "b": 11,
  "B": 11,
  "c": 12,
  "C": 12,
  "d": 13,
  "D": 13,
  "e": 14,
  "E": 14,
  "f": 15,
  "F": 15
};
defineMacro("\\char", function(context) {
  var token = context.popToken();
  var base;
  var number = 0;
  if (token.text === "'") {
    base = 8;
    token = context.popToken();
  } else if (token.text === '"') {
    base = 16;
    token = context.popToken();
  } else if (token.text === "`") {
    token = context.popToken();
    if (token.text[0] === "\\") {
      number = token.text.charCodeAt(1);
    } else if (token.text === "EOF") {
      throw new ParseError("\\char` missing argument");
    } else {
      number = token.text.charCodeAt(0);
    }
  } else {
    base = 10;
  }
  if (base) {
    number = digitToNumber[token.text];
    if (number == null || number >= base) {
      throw new ParseError("Invalid base-" + base + " digit " + token.text);
    }
    var digit;
    while ((digit = digitToNumber[context.future().text]) != null && digit < base) {
      number *= base;
      number += digit;
      context.popToken();
    }
  }
  return "\\@char{" + number + "}";
});
var newcommand = (context, existsOK, nonexistsOK, skipIfExists) => {
  var arg = context.consumeArg().tokens;
  if (arg.length !== 1) {
    throw new ParseError("\\newcommand's first argument must be a macro name");
  }
  var name2 = arg[0].text;
  var exists = context.isDefined(name2);
  if (exists && !existsOK) {
    throw new ParseError("\\newcommand{" + name2 + "} attempting to redefine " + (name2 + "; use \\renewcommand"));
  }
  if (!exists && !nonexistsOK) {
    throw new ParseError("\\renewcommand{" + name2 + "} when command " + name2 + " does not yet exist; use \\newcommand");
  }
  var numArgs = 0;
  arg = context.consumeArg().tokens;
  if (arg.length === 1 && arg[0].text === "[") {
    var argText = "";
    var token = context.expandNextToken();
    while (token.text !== "]" && token.text !== "EOF") {
      argText += token.text;
      token = context.expandNextToken();
    }
    if (!argText.match(/^\s*[0-9]+\s*$/)) {
      throw new ParseError("Invalid number of arguments: " + argText);
    }
    numArgs = parseInt(argText);
    arg = context.consumeArg().tokens;
  }
  if (!(exists && skipIfExists)) {
    context.macros.set(name2, {
      tokens: arg,
      numArgs
    });
  }
  return "";
};
defineMacro("\\newcommand", (context) => newcommand(context, false, true, false));
defineMacro("\\renewcommand", (context) => newcommand(context, true, false, false));
defineMacro("\\providecommand", (context) => newcommand(context, true, true, true));
defineMacro("\\message", (context) => {
  var arg = context.consumeArgs(1)[0];
  console.log(arg.reverse().map((token) => token.text).join(""));
  return "";
});
defineMacro("\\errmessage", (context) => {
  var arg = context.consumeArgs(1)[0];
  console.error(arg.reverse().map((token) => token.text).join(""));
  return "";
});
defineMacro("\\show", (context) => {
  var tok = context.popToken();
  var name2 = tok.text;
  console.log(tok, context.macros.get(name2), functions[name2], symbols.math[name2], symbols.text[name2]);
  return "";
});
defineMacro("\\bgroup", "{");
defineMacro("\\egroup", "}");
defineMacro("~", "\\nobreakspace");
defineMacro("\\lq", "`");
defineMacro("\\rq", "'");
defineMacro("\\aa", "\\r a");
defineMacro("\\AA", "\\r A");
defineMacro("\\textcopyright", "\\html@mathml{\\textcircled{c}}{\\char`\xA9}");
defineMacro("\\copyright", "\\TextOrMath{\\textcopyright}{\\text{\\textcopyright}}");
defineMacro("\\textregistered", "\\html@mathml{\\textcircled{\\scriptsize R}}{\\char`\xAE}");
defineMacro("\u212C", "\\mathscr{B}");
defineMacro("\u2130", "\\mathscr{E}");
defineMacro("\u2131", "\\mathscr{F}");
defineMacro("\u210B", "\\mathscr{H}");
defineMacro("\u2110", "\\mathscr{I}");
defineMacro("\u2112", "\\mathscr{L}");
defineMacro("\u2133", "\\mathscr{M}");
defineMacro("\u211B", "\\mathscr{R}");
defineMacro("\u212D", "\\mathfrak{C}");
defineMacro("\u210C", "\\mathfrak{H}");
defineMacro("\u2128", "\\mathfrak{Z}");
defineMacro("\\Bbbk", "\\Bbb{k}");
defineMacro("\\llap", "\\mathllap{\\textrm{#1}}");
defineMacro("\\rlap", "\\mathrlap{\\textrm{#1}}");
defineMacro("\\clap", "\\mathclap{\\textrm{#1}}");
defineMacro("\\mathstrut", "\\vphantom{(}");
defineMacro("\\underbar", "\\underline{\\text{#1}}");
defineMacro("\\not", '\\html@mathml{\\mathrel{\\mathrlap\\@not}\\nobreak}{\\char"338}');
defineMacro("\\neq", "\\html@mathml{\\mathrel{\\not=}}{\\mathrel{\\char`\u2260}}");
defineMacro("\\ne", "\\neq");
defineMacro("\u2260", "\\neq");
defineMacro("\\notin", "\\html@mathml{\\mathrel{{\\in}\\mathllap{/\\mskip1mu}}}{\\mathrel{\\char`\u2209}}");
defineMacro("\u2209", "\\notin");
defineMacro("\u2258", "\\html@mathml{\\mathrel{=\\kern{-1em}\\raisebox{0.4em}{$\\scriptsize\\frown$}}}{\\mathrel{\\char`\u2258}}");
defineMacro("\u2259", "\\html@mathml{\\stackrel{\\tiny\\wedge}{=}}{\\mathrel{\\char`\u2258}}");
defineMacro("\u225A", "\\html@mathml{\\stackrel{\\tiny\\vee}{=}}{\\mathrel{\\char`\u225A}}");
defineMacro("\u225B", "\\html@mathml{\\stackrel{\\scriptsize\\star}{=}}{\\mathrel{\\char`\u225B}}");
defineMacro("\u225D", "\\html@mathml{\\stackrel{\\tiny\\mathrm{def}}{=}}{\\mathrel{\\char`\u225D}}");
defineMacro("\u225E", "\\html@mathml{\\stackrel{\\tiny\\mathrm{m}}{=}}{\\mathrel{\\char`\u225E}}");
defineMacro("\u225F", "\\html@mathml{\\stackrel{\\tiny?}{=}}{\\mathrel{\\char`\u225F}}");
defineMacro("\u27C2", "\\perp");
defineMacro("\u203C", "\\mathclose{!\\mkern-0.8mu!}");
defineMacro("\u220C", "\\notni");
defineMacro("\u231C", "\\ulcorner");
defineMacro("\u231D", "\\urcorner");
defineMacro("\u231E", "\\llcorner");
defineMacro("\u231F", "\\lrcorner");
defineMacro("\xA9", "\\copyright");
defineMacro("\xAE", "\\textregistered");
defineMacro("\\ulcorner", '\\html@mathml{\\@ulcorner}{\\mathop{\\char"231c}}');
defineMacro("\\urcorner", '\\html@mathml{\\@urcorner}{\\mathop{\\char"231d}}');
defineMacro("\\llcorner", '\\html@mathml{\\@llcorner}{\\mathop{\\char"231e}}');
defineMacro("\\lrcorner", '\\html@mathml{\\@lrcorner}{\\mathop{\\char"231f}}');
defineMacro("\\vdots", "{\\varvdots\\rule{0pt}{15pt}}");
defineMacro("\u22EE", "\\vdots");
defineMacro("\\varGamma", "\\mathit{\\Gamma}");
defineMacro("\\varDelta", "\\mathit{\\Delta}");
defineMacro("\\varTheta", "\\mathit{\\Theta}");
defineMacro("\\varLambda", "\\mathit{\\Lambda}");
defineMacro("\\varXi", "\\mathit{\\Xi}");
defineMacro("\\varPi", "\\mathit{\\Pi}");
defineMacro("\\varSigma", "\\mathit{\\Sigma}");
defineMacro("\\varUpsilon", "\\mathit{\\Upsilon}");
defineMacro("\\varPhi", "\\mathit{\\Phi}");
defineMacro("\\varPsi", "\\mathit{\\Psi}");
defineMacro("\\varOmega", "\\mathit{\\Omega}");
defineMacro("\\substack", "\\begin{subarray}{c}#1\\end{subarray}");
defineMacro("\\colon", "\\nobreak\\mskip2mu\\mathpunct{}\\mathchoice{\\mkern-3mu}{\\mkern-3mu}{}{}{:}\\mskip6mu\\relax");
defineMacro("\\boxed", "\\fbox{$\\displaystyle{#1}$}");
defineMacro("\\iff", "\\DOTSB\\;\\Longleftrightarrow\\;");
defineMacro("\\implies", "\\DOTSB\\;\\Longrightarrow\\;");
defineMacro("\\impliedby", "\\DOTSB\\;\\Longleftarrow\\;");
defineMacro("\\dddot", "{\\overset{\\raisebox{-0.1ex}{\\normalsize ...}}{#1}}");
defineMacro("\\ddddot", "{\\overset{\\raisebox{-0.1ex}{\\normalsize ....}}{#1}}");
var dotsByToken = {
  ",": "\\dotsc",
  "\\not": "\\dotsb",
  // \keybin@ checks for the following:
  "+": "\\dotsb",
  "=": "\\dotsb",
  "<": "\\dotsb",
  ">": "\\dotsb",
  "-": "\\dotsb",
  "*": "\\dotsb",
  ":": "\\dotsb",
  // Symbols whose definition starts with \DOTSB:
  "\\DOTSB": "\\dotsb",
  "\\coprod": "\\dotsb",
  "\\bigvee": "\\dotsb",
  "\\bigwedge": "\\dotsb",
  "\\biguplus": "\\dotsb",
  "\\bigcap": "\\dotsb",
  "\\bigcup": "\\dotsb",
  "\\prod": "\\dotsb",
  "\\sum": "\\dotsb",
  "\\bigotimes": "\\dotsb",
  "\\bigoplus": "\\dotsb",
  "\\bigodot": "\\dotsb",
  "\\bigsqcup": "\\dotsb",
  "\\And": "\\dotsb",
  "\\longrightarrow": "\\dotsb",
  "\\Longrightarrow": "\\dotsb",
  "\\longleftarrow": "\\dotsb",
  "\\Longleftarrow": "\\dotsb",
  "\\longleftrightarrow": "\\dotsb",
  "\\Longleftrightarrow": "\\dotsb",
  "\\mapsto": "\\dotsb",
  "\\longmapsto": "\\dotsb",
  "\\hookrightarrow": "\\dotsb",
  "\\doteq": "\\dotsb",
  // Symbols whose definition starts with \mathbin:
  "\\mathbin": "\\dotsb",
  // Symbols whose definition starts with \mathrel:
  "\\mathrel": "\\dotsb",
  "\\relbar": "\\dotsb",
  "\\Relbar": "\\dotsb",
  "\\xrightarrow": "\\dotsb",
  "\\xleftarrow": "\\dotsb",
  // Symbols whose definition starts with \DOTSI:
  "\\DOTSI": "\\dotsi",
  "\\int": "\\dotsi",
  "\\oint": "\\dotsi",
  "\\iint": "\\dotsi",
  "\\iiint": "\\dotsi",
  "\\iiiint": "\\dotsi",
  "\\idotsint": "\\dotsi",
  // Symbols whose definition starts with \DOTSX:
  "\\DOTSX": "\\dotsx"
};
var dotsbGroups = /* @__PURE__ */ new Set(["bin", "rel"]);
defineMacro("\\dots", function(context) {
  var thedots = "\\dotso";
  var next = context.expandAfterFuture().text;
  if (next in dotsByToken) {
    thedots = dotsByToken[next];
  } else if (next.slice(0, 4) === "\\not") {
    thedots = "\\dotsb";
  } else if (next in symbols.math) {
    if (dotsbGroups.has(symbols.math[next].group)) {
      thedots = "\\dotsb";
    }
  }
  return thedots;
});
var spaceAfterDots = {
  // \rightdelim@ checks for the following:
  ")": true,
  "]": true,
  "\\rbrack": true,
  "\\}": true,
  "\\rbrace": true,
  "\\rangle": true,
  "\\rceil": true,
  "\\rfloor": true,
  "\\rgroup": true,
  "\\rmoustache": true,
  "\\right": true,
  "\\bigr": true,
  "\\biggr": true,
  "\\Bigr": true,
  "\\Biggr": true,
  // \extra@ also tests for the following:
  "$": true,
  // \extrap@ checks for the following:
  ";": true,
  ".": true,
  ",": true
};
defineMacro("\\dotso", function(context) {
  var next = context.future().text;
  if (next in spaceAfterDots) {
    return "\\ldots\\,";
  } else {
    return "\\ldots";
  }
});
defineMacro("\\dotsc", function(context) {
  var next = context.future().text;
  if (next in spaceAfterDots && next !== ",") {
    return "\\ldots\\,";
  } else {
    return "\\ldots";
  }
});
defineMacro("\\cdots", function(context) {
  var next = context.future().text;
  if (next in spaceAfterDots) {
    return "\\@cdots\\,";
  } else {
    return "\\@cdots";
  }
});
defineMacro("\\dotsb", "\\cdots");
defineMacro("\\dotsm", "\\cdots");
defineMacro("\\dotsi", "\\!\\cdots");
defineMacro("\\dotsx", "\\ldots\\,");
defineMacro("\\DOTSI", "\\relax");
defineMacro("\\DOTSB", "\\relax");
defineMacro("\\DOTSX", "\\relax");
defineMacro("\\tmspace", "\\TextOrMath{\\kern#1#3}{\\mskip#1#2}\\relax");
defineMacro("\\,", "\\tmspace+{3mu}{.1667em}");
defineMacro("\\thinspace", "\\,");
defineMacro("\\>", "\\mskip{4mu}");
defineMacro("\\:", "\\tmspace+{4mu}{.2222em}");
defineMacro("\\medspace", "\\:");
defineMacro("\\;", "\\tmspace+{5mu}{.2777em}");
defineMacro("\\thickspace", "\\;");
defineMacro("\\!", "\\tmspace-{3mu}{.1667em}");
defineMacro("\\negthinspace", "\\!");
defineMacro("\\negmedspace", "\\tmspace-{4mu}{.2222em}");
defineMacro("\\negthickspace", "\\tmspace-{5mu}{.277em}");
defineMacro("\\enspace", "\\kern.5em ");
defineMacro("\\enskip", "\\hskip.5em\\relax");
defineMacro("\\quad", "\\hskip1em\\relax");
defineMacro("\\qquad", "\\hskip2em\\relax");
defineMacro("\\tag", "\\@ifstar\\tag@literal\\tag@paren");
defineMacro("\\tag@paren", "\\tag@literal{({#1})}");
defineMacro("\\tag@literal", (context) => {
  if (context.macros.get("\\df@tag")) {
    throw new ParseError("Multiple \\tag");
  }
  return "\\gdef\\df@tag{\\text{#1}}";
});
defineMacro("\\bmod", "\\mathchoice{\\mskip1mu}{\\mskip1mu}{\\mskip5mu}{\\mskip5mu}\\mathbin{\\rm mod}\\mathchoice{\\mskip1mu}{\\mskip1mu}{\\mskip5mu}{\\mskip5mu}");
defineMacro("\\pod", "\\allowbreak\\mathchoice{\\mkern18mu}{\\mkern8mu}{\\mkern8mu}{\\mkern8mu}(#1)");
defineMacro("\\pmod", "\\pod{{\\rm mod}\\mkern6mu#1}");
defineMacro("\\mod", "\\allowbreak\\mathchoice{\\mkern18mu}{\\mkern12mu}{\\mkern12mu}{\\mkern12mu}{\\rm mod}\\,\\,#1");
defineMacro("\\newline", "\\\\\\relax");
defineMacro("\\TeX", "\\textrm{\\html@mathml{T\\kern-.1667em\\raisebox{-.5ex}{E}\\kern-.125emX}{TeX}}");
var latexRaiseA = makeEm(fontMetricsData["Main-Regular"]["T".charCodeAt(0)][1] - 0.7 * fontMetricsData["Main-Regular"]["A".charCodeAt(0)][1]);
defineMacro("\\LaTeX", "\\textrm{\\html@mathml{" + ("L\\kern-.36em\\raisebox{" + latexRaiseA + "}{\\scriptstyle A}") + "\\kern-.15em\\TeX}{LaTeX}}");
defineMacro("\\KaTeX", "\\textrm{\\html@mathml{" + ("K\\kern-.17em\\raisebox{" + latexRaiseA + "}{\\scriptstyle A}") + "\\kern-.15em\\TeX}{KaTeX}}");
defineMacro("\\hspace", "\\@ifstar\\@hspacer\\@hspace");
defineMacro("\\@hspace", "\\hskip #1\\relax");
defineMacro("\\@hspacer", "\\rule{0pt}{0pt}\\hskip #1\\relax");
defineMacro("\\ordinarycolon", ":");
defineMacro("\\vcentcolon", "\\mathrel{\\mathop\\ordinarycolon}");
defineMacro("\\dblcolon", '\\html@mathml{\\mathrel{\\vcentcolon\\mathrel{\\mkern-.9mu}\\vcentcolon}}{\\mathop{\\char"2237}}');
defineMacro("\\coloneqq", '\\html@mathml{\\mathrel{\\vcentcolon\\mathrel{\\mkern-1.2mu}=}}{\\mathop{\\char"2254}}');
defineMacro("\\Coloneqq", '\\html@mathml{\\mathrel{\\dblcolon\\mathrel{\\mkern-1.2mu}=}}{\\mathop{\\char"2237\\char"3d}}');
defineMacro("\\coloneq", '\\html@mathml{\\mathrel{\\vcentcolon\\mathrel{\\mkern-1.2mu}\\mathrel{-}}}{\\mathop{\\char"3a\\char"2212}}');
defineMacro("\\Coloneq", '\\html@mathml{\\mathrel{\\dblcolon\\mathrel{\\mkern-1.2mu}\\mathrel{-}}}{\\mathop{\\char"2237\\char"2212}}');
defineMacro("\\eqqcolon", '\\html@mathml{\\mathrel{=\\mathrel{\\mkern-1.2mu}\\vcentcolon}}{\\mathop{\\char"2255}}');
defineMacro("\\Eqqcolon", '\\html@mathml{\\mathrel{=\\mathrel{\\mkern-1.2mu}\\dblcolon}}{\\mathop{\\char"3d\\char"2237}}');
defineMacro("\\eqcolon", '\\html@mathml{\\mathrel{\\mathrel{-}\\mathrel{\\mkern-1.2mu}\\vcentcolon}}{\\mathop{\\char"2239}}');
defineMacro("\\Eqcolon", '\\html@mathml{\\mathrel{\\mathrel{-}\\mathrel{\\mkern-1.2mu}\\dblcolon}}{\\mathop{\\char"2212\\char"2237}}');
defineMacro("\\colonapprox", '\\html@mathml{\\mathrel{\\vcentcolon\\mathrel{\\mkern-1.2mu}\\approx}}{\\mathop{\\char"3a\\char"2248}}');
defineMacro("\\Colonapprox", '\\html@mathml{\\mathrel{\\dblcolon\\mathrel{\\mkern-1.2mu}\\approx}}{\\mathop{\\char"2237\\char"2248}}');
defineMacro("\\colonsim", '\\html@mathml{\\mathrel{\\vcentcolon\\mathrel{\\mkern-1.2mu}\\sim}}{\\mathop{\\char"3a\\char"223c}}');
defineMacro("\\Colonsim", '\\html@mathml{\\mathrel{\\dblcolon\\mathrel{\\mkern-1.2mu}\\sim}}{\\mathop{\\char"2237\\char"223c}}');
defineMacro("\u2237", "\\dblcolon");
defineMacro("\u2239", "\\eqcolon");
defineMacro("\u2254", "\\coloneqq");
defineMacro("\u2255", "\\eqqcolon");
defineMacro("\u2A74", "\\Coloneqq");
defineMacro("\\ratio", "\\vcentcolon");
defineMacro("\\coloncolon", "\\dblcolon");
defineMacro("\\colonequals", "\\coloneqq");
defineMacro("\\coloncolonequals", "\\Coloneqq");
defineMacro("\\equalscolon", "\\eqqcolon");
defineMacro("\\equalscoloncolon", "\\Eqqcolon");
defineMacro("\\colonminus", "\\coloneq");
defineMacro("\\coloncolonminus", "\\Coloneq");
defineMacro("\\minuscolon", "\\eqcolon");
defineMacro("\\minuscoloncolon", "\\Eqcolon");
defineMacro("\\coloncolonapprox", "\\Colonapprox");
defineMacro("\\coloncolonsim", "\\Colonsim");
defineMacro("\\simcolon", "\\mathrel{\\sim\\mathrel{\\mkern-1.2mu}\\vcentcolon}");
defineMacro("\\simcoloncolon", "\\mathrel{\\sim\\mathrel{\\mkern-1.2mu}\\dblcolon}");
defineMacro("\\approxcolon", "\\mathrel{\\approx\\mathrel{\\mkern-1.2mu}\\vcentcolon}");
defineMacro("\\approxcoloncolon", "\\mathrel{\\approx\\mathrel{\\mkern-1.2mu}\\dblcolon}");
defineMacro("\\notni", "\\html@mathml{\\not\\ni}{\\mathrel{\\char`\u220C}}");
defineMacro("\\limsup", "\\DOTSB\\operatorname*{lim\\,sup}");
defineMacro("\\liminf", "\\DOTSB\\operatorname*{lim\\,inf}");
defineMacro("\\injlim", "\\DOTSB\\operatorname*{inj\\,lim}");
defineMacro("\\projlim", "\\DOTSB\\operatorname*{proj\\,lim}");
defineMacro("\\varlimsup", "\\DOTSB\\operatorname*{\\overline{lim}}");
defineMacro("\\varliminf", "\\DOTSB\\operatorname*{\\underline{lim}}");
defineMacro("\\varinjlim", "\\DOTSB\\operatorname*{\\underrightarrow{lim}}");
defineMacro("\\varprojlim", "\\DOTSB\\operatorname*{\\underleftarrow{lim}}");
defineMacro("\\gvertneqq", "\\html@mathml{\\@gvertneqq}{\u2269}");
defineMacro("\\lvertneqq", "\\html@mathml{\\@lvertneqq}{\u2268}");
defineMacro("\\ngeqq", "\\html@mathml{\\@ngeqq}{\u2271}");
defineMacro("\\ngeqslant", "\\html@mathml{\\@ngeqslant}{\u2271}");
defineMacro("\\nleqq", "\\html@mathml{\\@nleqq}{\u2270}");
defineMacro("\\nleqslant", "\\html@mathml{\\@nleqslant}{\u2270}");
defineMacro("\\nshortmid", "\\html@mathml{\\@nshortmid}{\u2224}");
defineMacro("\\nshortparallel", "\\html@mathml{\\@nshortparallel}{\u2226}");
defineMacro("\\nsubseteqq", "\\html@mathml{\\@nsubseteqq}{\u2288}");
defineMacro("\\nsupseteqq", "\\html@mathml{\\@nsupseteqq}{\u2289}");
defineMacro("\\varsubsetneq", "\\html@mathml{\\@varsubsetneq}{\u228A}");
defineMacro("\\varsubsetneqq", "\\html@mathml{\\@varsubsetneqq}{\u2ACB}");
defineMacro("\\varsupsetneq", "\\html@mathml{\\@varsupsetneq}{\u228B}");
defineMacro("\\varsupsetneqq", "\\html@mathml{\\@varsupsetneqq}{\u2ACC}");
defineMacro("\\imath", "\\html@mathml{\\@imath}{\u0131}");
defineMacro("\\jmath", "\\html@mathml{\\@jmath}{\u0237}");
defineMacro("\\llbracket", "\\html@mathml{\\mathopen{[\\mkern-3.2mu[}}{\\mathopen{\\char`\u27E6}}");
defineMacro("\\rrbracket", "\\html@mathml{\\mathclose{]\\mkern-3.2mu]}}{\\mathclose{\\char`\u27E7}}");
defineMacro("\u27E6", "\\llbracket");
defineMacro("\u27E7", "\\rrbracket");
defineMacro("\\lBrace", "\\html@mathml{\\mathopen{\\{\\mkern-3.2mu[}}{\\mathopen{\\char`\u2983}}");
defineMacro("\\rBrace", "\\html@mathml{\\mathclose{]\\mkern-3.2mu\\}}}{\\mathclose{\\char`\u2984}}");
defineMacro("\u2983", "\\lBrace");
defineMacro("\u2984", "\\rBrace");
defineMacro("\\minuso", "\\mathbin{\\html@mathml{{\\mathrlap{\\mathchoice{\\kern{0.145em}}{\\kern{0.145em}}{\\kern{0.1015em}}{\\kern{0.0725em}}\\circ}{-}}}{\\char`\u29B5}}");
defineMacro("\u29B5", "\\minuso");
defineMacro("\\darr", "\\downarrow");
defineMacro("\\dArr", "\\Downarrow");
defineMacro("\\Darr", "\\Downarrow");
defineMacro("\\lang", "\\langle");
defineMacro("\\rang", "\\rangle");
defineMacro("\\uarr", "\\uparrow");
defineMacro("\\uArr", "\\Uparrow");
defineMacro("\\Uarr", "\\Uparrow");
defineMacro("\\N", "\\mathbb{N}");
defineMacro("\\R", "\\mathbb{R}");
defineMacro("\\Z", "\\mathbb{Z}");
defineMacro("\\alef", "\\aleph");
defineMacro("\\alefsym", "\\aleph");
defineMacro("\\Alpha", "\\mathrm{A}");
defineMacro("\\Beta", "\\mathrm{B}");
defineMacro("\\bull", "\\bullet");
defineMacro("\\Chi", "\\mathrm{X}");
defineMacro("\\clubs", "\\clubsuit");
defineMacro("\\cnums", "\\mathbb{C}");
defineMacro("\\Complex", "\\mathbb{C}");
defineMacro("\\Dagger", "\\ddagger");
defineMacro("\\diamonds", "\\diamondsuit");
defineMacro("\\empty", "\\emptyset");
defineMacro("\\Epsilon", "\\mathrm{E}");
defineMacro("\\Eta", "\\mathrm{H}");
defineMacro("\\exist", "\\exists");
defineMacro("\\harr", "\\leftrightarrow");
defineMacro("\\hArr", "\\Leftrightarrow");
defineMacro("\\Harr", "\\Leftrightarrow");
defineMacro("\\hearts", "\\heartsuit");
defineMacro("\\image", "\\Im");
defineMacro("\\infin", "\\infty");
defineMacro("\\Iota", "\\mathrm{I}");
defineMacro("\\isin", "\\in");
defineMacro("\\Kappa", "\\mathrm{K}");
defineMacro("\\larr", "\\leftarrow");
defineMacro("\\lArr", "\\Leftarrow");
defineMacro("\\Larr", "\\Leftarrow");
defineMacro("\\lrarr", "\\leftrightarrow");
defineMacro("\\lrArr", "\\Leftrightarrow");
defineMacro("\\Lrarr", "\\Leftrightarrow");
defineMacro("\\Mu", "\\mathrm{M}");
defineMacro("\\natnums", "\\mathbb{N}");
defineMacro("\\Nu", "\\mathrm{N}");
defineMacro("\\Omicron", "\\mathrm{O}");
defineMacro("\\plusmn", "\\pm");
defineMacro("\\rarr", "\\rightarrow");
defineMacro("\\rArr", "\\Rightarrow");
defineMacro("\\Rarr", "\\Rightarrow");
defineMacro("\\real", "\\Re");
defineMacro("\\reals", "\\mathbb{R}");
defineMacro("\\Reals", "\\mathbb{R}");
defineMacro("\\Rho", "\\mathrm{P}");
defineMacro("\\sdot", "\\cdot");
defineMacro("\\sect", "\\S");
defineMacro("\\spades", "\\spadesuit");
defineMacro("\\sub", "\\subset");
defineMacro("\\sube", "\\subseteq");
defineMacro("\\supe", "\\supseteq");
defineMacro("\\Tau", "\\mathrm{T}");
defineMacro("\\thetasym", "\\vartheta");
defineMacro("\\weierp", "\\wp");
defineMacro("\\Zeta", "\\mathrm{Z}");
defineMacro("\\argmin", "\\DOTSB\\operatorname*{arg\\,min}");
defineMacro("\\argmax", "\\DOTSB\\operatorname*{arg\\,max}");
defineMacro("\\plim", "\\DOTSB\\mathop{\\operatorname{plim}}\\limits");
defineMacro("\\bra", "\\mathinner{\\langle{#1}|}");
defineMacro("\\ket", "\\mathinner{|{#1}\\rangle}");
defineMacro("\\braket", "\\mathinner{\\langle{#1}\\rangle}");
defineMacro("\\Bra", "\\left\\langle#1\\right|");
defineMacro("\\Ket", "\\left|#1\\right\\rangle");
var braketHelper = (one) => (context) => {
  var left = context.consumeArg().tokens;
  var middle = context.consumeArg().tokens;
  var middleDouble = context.consumeArg().tokens;
  var right = context.consumeArg().tokens;
  var oldMiddle = context.macros.get("|");
  var oldMiddleDouble = context.macros.get("\\|");
  context.macros.beginGroup();
  var midMacro = (double) => (context2) => {
    if (one) {
      context2.macros.set("|", oldMiddle);
      if (middleDouble.length) {
        context2.macros.set("\\|", oldMiddleDouble);
      }
    }
    var doubled = double;
    if (!double && middleDouble.length) {
      var nextToken = context2.future();
      if (nextToken.text === "|") {
        context2.popToken();
        doubled = true;
      }
    }
    return {
      tokens: doubled ? middleDouble : middle,
      numArgs: 0
    };
  };
  context.macros.set("|", midMacro(false));
  if (middleDouble.length) {
    context.macros.set("\\|", midMacro(true));
  }
  var arg = context.consumeArg().tokens;
  var expanded = context.expandTokens([
    ...right,
    ...arg,
    ...left
    // reversed
  ]);
  context.macros.endGroup();
  return {
    tokens: expanded.reverse(),
    numArgs: 0
  };
};
defineMacro("\\bra@ket", braketHelper(false));
defineMacro("\\bra@set", braketHelper(true));
defineMacro("\\Braket", "\\bra@ket{\\left\\langle}{\\,\\middle\\vert\\,}{\\,\\middle\\vert\\,}{\\right\\rangle}");
defineMacro("\\Set", "\\bra@set{\\left\\{\\:}{\\;\\middle\\vert\\;}{\\;\\middle\\Vert\\;}{\\:\\right\\}}");
defineMacro("\\set", "\\bra@set{\\{\\,}{\\mid}{}{\\,\\}}");
defineMacro("\\angln", "{\\angl n}");
defineMacro("\\blue", "\\textcolor{##6495ed}{#1}");
defineMacro("\\orange", "\\textcolor{##ffa500}{#1}");
defineMacro("\\pink", "\\textcolor{##ff00af}{#1}");
defineMacro("\\red", "\\textcolor{##df0030}{#1}");
defineMacro("\\green", "\\textcolor{##28ae7b}{#1}");
defineMacro("\\gray", "\\textcolor{gray}{#1}");
defineMacro("\\purple", "\\textcolor{##9d38bd}{#1}");
defineMacro("\\blueA", "\\textcolor{##ccfaff}{#1}");
defineMacro("\\blueB", "\\textcolor{##80f6ff}{#1}");
defineMacro("\\blueC", "\\textcolor{##63d9ea}{#1}");
defineMacro("\\blueD", "\\textcolor{##11accd}{#1}");
defineMacro("\\blueE", "\\textcolor{##0c7f99}{#1}");
defineMacro("\\tealA", "\\textcolor{##94fff5}{#1}");
defineMacro("\\tealB", "\\textcolor{##26edd5}{#1}");
defineMacro("\\tealC", "\\textcolor{##01d1c1}{#1}");
defineMacro("\\tealD", "\\textcolor{##01a995}{#1}");
defineMacro("\\tealE", "\\textcolor{##208170}{#1}");
defineMacro("\\greenA", "\\textcolor{##b6ffb0}{#1}");
defineMacro("\\greenB", "\\textcolor{##8af281}{#1}");
defineMacro("\\greenC", "\\textcolor{##74cf70}{#1}");
defineMacro("\\greenD", "\\textcolor{##1fab54}{#1}");
defineMacro("\\greenE", "\\textcolor{##0d923f}{#1}");
defineMacro("\\goldA", "\\textcolor{##ffd0a9}{#1}");
defineMacro("\\goldB", "\\textcolor{##ffbb71}{#1}");
defineMacro("\\goldC", "\\textcolor{##ff9c39}{#1}");
defineMacro("\\goldD", "\\textcolor{##e07d10}{#1}");
defineMacro("\\goldE", "\\textcolor{##a75a05}{#1}");
defineMacro("\\redA", "\\textcolor{##fca9a9}{#1}");
defineMacro("\\redB", "\\textcolor{##ff8482}{#1}");
defineMacro("\\redC", "\\textcolor{##f9685d}{#1}");
defineMacro("\\redD", "\\textcolor{##e84d39}{#1}");
defineMacro("\\redE", "\\textcolor{##bc2612}{#1}");
defineMacro("\\maroonA", "\\textcolor{##ffbde0}{#1}");
defineMacro("\\maroonB", "\\textcolor{##ff92c6}{#1}");
defineMacro("\\maroonC", "\\textcolor{##ed5fa6}{#1}");
defineMacro("\\maroonD", "\\textcolor{##ca337c}{#1}");
defineMacro("\\maroonE", "\\textcolor{##9e034e}{#1}");
defineMacro("\\purpleA", "\\textcolor{##ddd7ff}{#1}");
defineMacro("\\purpleB", "\\textcolor{##c6b9fc}{#1}");
defineMacro("\\purpleC", "\\textcolor{##aa87ff}{#1}");
defineMacro("\\purpleD", "\\textcolor{##7854ab}{#1}");
defineMacro("\\purpleE", "\\textcolor{##543b78}{#1}");
defineMacro("\\mintA", "\\textcolor{##f5f9e8}{#1}");
defineMacro("\\mintB", "\\textcolor{##edf2df}{#1}");
defineMacro("\\mintC", "\\textcolor{##e0e5cc}{#1}");
defineMacro("\\grayA", "\\textcolor{##f6f7f7}{#1}");
defineMacro("\\grayB", "\\textcolor{##f0f1f2}{#1}");
defineMacro("\\grayC", "\\textcolor{##e3e5e6}{#1}");
defineMacro("\\grayD", "\\textcolor{##d6d8da}{#1}");
defineMacro("\\grayE", "\\textcolor{##babec2}{#1}");
defineMacro("\\grayF", "\\textcolor{##888d93}{#1}");
defineMacro("\\grayG", "\\textcolor{##626569}{#1}");
defineMacro("\\grayH", "\\textcolor{##3b3e40}{#1}");
defineMacro("\\grayI", "\\textcolor{##21242c}{#1}");
defineMacro("\\kaBlue", "\\textcolor{##314453}{#1}");
defineMacro("\\kaGreen", "\\textcolor{##71B307}{#1}");
var implicitCommands = {
  "^": true,
  // Parser.js
  "_": true,
  // Parser.js
  "\\limits": true,
  // Parser.js
  "\\nolimits": true
  // Parser.js
};
var MacroExpander = class {
  constructor(input, settings, mode) {
    this.settings = void 0;
    this.expansionCount = void 0;
    this.lexer = void 0;
    this.macros = void 0;
    this.stack = void 0;
    this.mode = void 0;
    this.settings = settings;
    this.expansionCount = 0;
    this.feed(input);
    this.macros = new Namespace(macros, settings.macros);
    this.mode = mode;
    this.stack = [];
  }
  /**
   * Feed a new input string to the same MacroExpander
   * (with existing macros etc.).
   */
  feed(input) {
    this.lexer = new Lexer(input, this.settings);
  }
  /**
   * Switches between "text" and "math" modes.
   */
  switchMode(newMode) {
    this.mode = newMode;
  }
  /**
   * Start a new group nesting within all namespaces.
   */
  beginGroup() {
    this.macros.beginGroup();
  }
  /**
   * End current group nesting within all namespaces.
   */
  endGroup() {
    this.macros.endGroup();
  }
  /**
   * Ends all currently nested groups (if any), restoring values before the
   * groups began.  Useful in case of an error in the middle of parsing.
   */
  endGroups() {
    this.macros.endGroups();
  }
  /**
   * Returns the topmost token on the stack, without expanding it.
   * Similar in behavior to TeX's `\futurelet`.
   */
  future() {
    if (this.stack.length === 0) {
      this.pushToken(this.lexer.lex());
    }
    return this.stack[this.stack.length - 1];
  }
  /**
   * Remove and return the next unexpanded token.
   */
  popToken() {
    this.future();
    return this.stack.pop();
  }
  /**
   * Add a given token to the token stack.  In particular, this get be used
   * to put back a token returned from one of the other methods.
   */
  pushToken(token) {
    this.stack.push(token);
  }
  /**
   * Append an array of tokens to the token stack.
   */
  pushTokens(tokens) {
    this.stack.push(...tokens);
  }
  /**
   * Find an macro argument without expanding tokens and append the array of
   * tokens to the token stack. Uses Token as a container for the result.
   */
  scanArgument(isOptional) {
    var start;
    var end;
    var tokens;
    if (isOptional) {
      this.consumeSpaces();
      if (this.future().text !== "[") {
        return null;
      }
      start = this.popToken();
      ({
        tokens,
        end
      } = this.consumeArg(["]"]));
    } else {
      ({
        tokens,
        start,
        end
      } = this.consumeArg());
    }
    this.pushToken(new Token("EOF", end.loc));
    this.pushTokens(tokens);
    return new Token("", SourceLocation.range(start, end));
  }
  /**
   * Consume all following space tokens, without expansion.
   */
  consumeSpaces() {
    for (; ; ) {
      var token = this.future();
      if (token.text === " ") {
        this.stack.pop();
      } else {
        break;
      }
    }
  }
  /**
   * Consume an argument from the token stream, and return the resulting array
   * of tokens and start/end token.
   */
  consumeArg(delims) {
    var tokens = [];
    var isDelimited = delims && delims.length > 0;
    if (!isDelimited) {
      this.consumeSpaces();
    }
    var start = this.future();
    var tok;
    var depth = 0;
    var match = 0;
    do {
      tok = this.popToken();
      tokens.push(tok);
      if (tok.text === "{") {
        ++depth;
      } else if (tok.text === "}") {
        --depth;
        if (depth === -1) {
          throw new ParseError("Extra }", tok);
        }
      } else if (tok.text === "EOF") {
        throw new ParseError("Unexpected end of input in a macro argument, expected '" + (delims && isDelimited ? delims[match] : "}") + "'", tok);
      }
      if (delims && isDelimited) {
        if ((depth === 0 || depth === 1 && delims[match] === "{") && tok.text === delims[match]) {
          ++match;
          if (match === delims.length) {
            tokens.splice(-match, match);
            break;
          }
        } else {
          match = 0;
        }
      }
    } while (depth !== 0 || isDelimited);
    if (start.text === "{" && tokens[tokens.length - 1].text === "}") {
      tokens.pop();
      tokens.shift();
    }
    tokens.reverse();
    return {
      tokens,
      start,
      end: tok
    };
  }
  /**
   * Consume the specified number of (delimited) arguments from the token
   * stream and return the resulting array of arguments.
   */
  consumeArgs(numArgs, delimiters2) {
    if (delimiters2) {
      if (delimiters2.length !== numArgs + 1) {
        throw new ParseError("The length of delimiters doesn't match the number of args!");
      }
      var delims = delimiters2[0];
      for (var i = 0; i < delims.length; i++) {
        var tok = this.popToken();
        if (delims[i] !== tok.text) {
          throw new ParseError("Use of the macro doesn't match its definition", tok);
        }
      }
    }
    var args = [];
    for (var _i = 0; _i < numArgs; _i++) {
      args.push(this.consumeArg(delimiters2 && delimiters2[_i + 1]).tokens);
    }
    return args;
  }
  /**
   * Increment `expansionCount` by the specified amount.
   * Throw an error if it exceeds `maxExpand`.
   */
  countExpansion(amount) {
    this.expansionCount += amount;
    if (this.expansionCount > this.settings.maxExpand) {
      throw new ParseError("Too many expansions: infinite loop or need to increase maxExpand setting");
    }
  }
  /**
   * Expand the next token only once if possible.
   *
   * If the token is expanded, the resulting tokens will be pushed onto
   * the stack in reverse order, and the number of such tokens will be
   * returned.  This number might be zero or positive.
   *
   * If not, the return value is `false`, and the next token remains at the
   * top of the stack.
   *
   * In either case, the next token will be on the top of the stack,
   * or the stack will be empty (in case of empty expansion
   * and no other tokens).
   *
   * Used to implement `expandAfterFuture` and `expandNextToken`.
   *
   * If expandableOnly, only expandable tokens are expanded and
   * an undefined control sequence results in an error.
   */
  expandOnce(expandableOnly) {
    var topToken = this.popToken();
    var name2 = topToken.text;
    var expansion = !topToken.noexpand ? this._getExpansion(name2) : null;
    if (expansion == null || expandableOnly && expansion.unexpandable) {
      if (expandableOnly && expansion == null && name2[0] === "\\" && !this.isDefined(name2)) {
        throw new ParseError("Undefined control sequence: " + name2);
      }
      this.pushToken(topToken);
      return false;
    }
    this.countExpansion(1);
    var tokens = expansion.tokens;
    var args = this.consumeArgs(expansion.numArgs, expansion.delimiters);
    if (expansion.numArgs) {
      tokens = tokens.slice();
      for (var i = tokens.length - 1; i >= 0; --i) {
        var tok = tokens[i];
        if (tok.text === "#") {
          if (i === 0) {
            throw new ParseError("Incomplete placeholder at end of macro body", tok);
          }
          tok = tokens[--i];
          if (tok.text === "#") {
            tokens.splice(i + 1, 1);
          } else if (/^[1-9]$/.test(tok.text)) {
            tokens.splice(i, 2, ...args[+tok.text - 1]);
          } else {
            throw new ParseError("Not a valid argument number", tok);
          }
        }
      }
    }
    this.pushTokens(tokens);
    return tokens.length;
  }
  /**
   * Expand the next token only once (if possible), and return the resulting
   * top token on the stack (without removing anything from the stack).
   * Similar in behavior to TeX's `\expandafter\futurelet`.
   * Equivalent to expandOnce() followed by future().
   */
  expandAfterFuture() {
    this.expandOnce();
    return this.future();
  }
  /**
   * Recursively expand first token, then return first non-expandable token.
   */
  expandNextToken() {
    for (; ; ) {
      if (this.expandOnce() === false) {
        var token = this.stack.pop();
        if (token.treatAsRelax) {
          token.text = "\\relax";
        }
        return token;
      }
    }
  }
  /**
   * Fully expand the given macro name and return the resulting list of
   * tokens, or return `undefined` if no such macro is defined.
   */
  expandMacro(name2) {
    return this.macros.has(name2) ? this.expandTokens([new Token(name2)]) : void 0;
  }
  /**
   * Fully expand the given token stream and return the resulting list of
   * tokens.  Note that the input tokens are in reverse order, but the
   * output tokens are in forward order.
   */
  expandTokens(tokens) {
    var output = [];
    var oldStackLength = this.stack.length;
    this.pushTokens(tokens);
    while (this.stack.length > oldStackLength) {
      if (this.expandOnce(true) === false) {
        var token = this.stack.pop();
        if (token.treatAsRelax) {
          token.noexpand = false;
          token.treatAsRelax = false;
        }
        output.push(token);
      }
    }
    this.countExpansion(output.length);
    return output;
  }
  /**
   * Fully expand the given macro name and return the result as a string,
   * or return `undefined` if no such macro is defined.
   */
  expandMacroAsText(name2) {
    var tokens = this.expandMacro(name2);
    if (tokens) {
      return tokens.map((token) => token.text).join("");
    } else {
      return tokens;
    }
  }
  /**
   * Returns the expanded macro as a reversed array of tokens and a macro
   * argument count.  Or returns `null` if no such macro.
   */
  _getExpansion(name2) {
    var definition = this.macros.get(name2);
    if (definition == null) {
      return definition;
    }
    if (name2.length === 1) {
      var catcode = this.lexer.catcodes[name2];
      if (catcode != null && catcode !== 13) {
        return;
      }
    }
    var expansion = typeof definition === "function" ? definition(this) : definition;
    if (typeof expansion === "string") {
      var numArgs = 0;
      if (expansion.includes("#")) {
        var stripped = expansion.replace(/##/g, "");
        while (stripped.includes("#" + (numArgs + 1))) {
          ++numArgs;
        }
      }
      var bodyLexer = new Lexer(expansion, this.settings);
      var tokens = [];
      var tok = bodyLexer.lex();
      while (tok.text !== "EOF") {
        tokens.push(tok);
        tok = bodyLexer.lex();
      }
      tokens.reverse();
      var expanded = {
        tokens,
        numArgs
      };
      return expanded;
    }
    return expansion;
  }
  /**
   * Determine whether a command is currently "defined" (has some
   * functionality), meaning that it's a macro (in the current group),
   * a function, a symbol, or one of the special commands listed in
   * `implicitCommands`.
   */
  isDefined(name2) {
    return this.macros.has(name2) || functions.hasOwnProperty(name2) || symbols.math.hasOwnProperty(name2) || symbols.text.hasOwnProperty(name2) || implicitCommands.hasOwnProperty(name2);
  }
  /**
   * Determine whether a command is expandable.
   */
  isExpandable(name2) {
    var macro = this.macros.get(name2);
    return macro != null ? typeof macro === "string" || typeof macro === "function" || !macro.unexpandable : functions.hasOwnProperty(name2) && !functions[name2].primitive;
  }
};
var unicodeSubRegEx = /^[₊₋₌₍₎₀₁₂₃₄₅₆₇₈₉ₐₑₕᵢⱼₖₗₘₙₒₚᵣₛₜᵤᵥₓᵦᵧᵨᵩᵪ]/;
var uSubsAndSups = Object.freeze({
  "\u208A": "+",
  "\u208B": "-",
  "\u208C": "=",
  "\u208D": "(",
  "\u208E": ")",
  "\u2080": "0",
  "\u2081": "1",
  "\u2082": "2",
  "\u2083": "3",
  "\u2084": "4",
  "\u2085": "5",
  "\u2086": "6",
  "\u2087": "7",
  "\u2088": "8",
  "\u2089": "9",
  "\u2090": "a",
  "\u2091": "e",
  "\u2095": "h",
  "\u1D62": "i",
  "\u2C7C": "j",
  "\u2096": "k",
  "\u2097": "l",
  "\u2098": "m",
  "\u2099": "n",
  "\u2092": "o",
  "\u209A": "p",
  "\u1D63": "r",
  "\u209B": "s",
  "\u209C": "t",
  "\u1D64": "u",
  "\u1D65": "v",
  "\u2093": "x",
  "\u1D66": "\u03B2",
  "\u1D67": "\u03B3",
  "\u1D68": "\u03C1",
  "\u1D69": "\u03D5",
  "\u1D6A": "\u03C7",
  "\u207A": "+",
  "\u207B": "-",
  "\u207C": "=",
  "\u207D": "(",
  "\u207E": ")",
  "\u2070": "0",
  "\xB9": "1",
  "\xB2": "2",
  "\xB3": "3",
  "\u2074": "4",
  "\u2075": "5",
  "\u2076": "6",
  "\u2077": "7",
  "\u2078": "8",
  "\u2079": "9",
  "\u1D2C": "A",
  "\u1D2E": "B",
  "\u1D30": "D",
  "\u1D31": "E",
  "\u1D33": "G",
  "\u1D34": "H",
  "\u1D35": "I",
  "\u1D36": "J",
  "\u1D37": "K",
  "\u1D38": "L",
  "\u1D39": "M",
  "\u1D3A": "N",
  "\u1D3C": "O",
  "\u1D3E": "P",
  "\u1D3F": "R",
  "\u1D40": "T",
  "\u1D41": "U",
  "\u2C7D": "V",
  "\u1D42": "W",
  "\u1D43": "a",
  "\u1D47": "b",
  "\u1D9C": "c",
  "\u1D48": "d",
  "\u1D49": "e",
  "\u1DA0": "f",
  "\u1D4D": "g",
  "\u02B0": "h",
  "\u2071": "i",
  "\u02B2": "j",
  "\u1D4F": "k",
  "\u02E1": "l",
  "\u1D50": "m",
  "\u207F": "n",
  "\u1D52": "o",
  "\u1D56": "p",
  "\u02B3": "r",
  "\u02E2": "s",
  "\u1D57": "t",
  "\u1D58": "u",
  "\u1D5B": "v",
  "\u02B7": "w",
  "\u02E3": "x",
  "\u02B8": "y",
  "\u1DBB": "z",
  "\u1D5D": "\u03B2",
  "\u1D5E": "\u03B3",
  "\u1D5F": "\u03B4",
  "\u1D60": "\u03D5",
  "\u1D61": "\u03C7",
  "\u1DBF": "\u03B8"
});
var unicodeAccents = {
  "\u0301": {
    "text": "\\'",
    "math": "\\acute"
  },
  "\u0300": {
    "text": "\\`",
    "math": "\\grave"
  },
  "\u0308": {
    "text": '\\"',
    "math": "\\ddot"
  },
  "\u0303": {
    "text": "\\~",
    "math": "\\tilde"
  },
  "\u0304": {
    "text": "\\=",
    "math": "\\bar"
  },
  "\u0306": {
    "text": "\\u",
    "math": "\\breve"
  },
  "\u030C": {
    "text": "\\v",
    "math": "\\check"
  },
  "\u0302": {
    "text": "\\^",
    "math": "\\hat"
  },
  "\u0307": {
    "text": "\\.",
    "math": "\\dot"
  },
  "\u030A": {
    "text": "\\r",
    "math": "\\mathring"
  },
  "\u030B": {
    "text": "\\H"
  },
  "\u0327": {
    "text": "\\c"
  }
};
var unicodeSymbols = {
  "\xE1": "a\u0301",
  "\xE0": "a\u0300",
  "\xE4": "a\u0308",
  "\u01DF": "a\u0308\u0304",
  "\xE3": "a\u0303",
  "\u0101": "a\u0304",
  "\u0103": "a\u0306",
  "\u1EAF": "a\u0306\u0301",
  "\u1EB1": "a\u0306\u0300",
  "\u1EB5": "a\u0306\u0303",
  "\u01CE": "a\u030C",
  "\xE2": "a\u0302",
  "\u1EA5": "a\u0302\u0301",
  "\u1EA7": "a\u0302\u0300",
  "\u1EAB": "a\u0302\u0303",
  "\u0227": "a\u0307",
  "\u01E1": "a\u0307\u0304",
  "\xE5": "a\u030A",
  "\u01FB": "a\u030A\u0301",
  "\u1E03": "b\u0307",
  "\u0107": "c\u0301",
  "\u1E09": "c\u0327\u0301",
  "\u010D": "c\u030C",
  "\u0109": "c\u0302",
  "\u010B": "c\u0307",
  "\xE7": "c\u0327",
  "\u010F": "d\u030C",
  "\u1E0B": "d\u0307",
  "\u1E11": "d\u0327",
  "\xE9": "e\u0301",
  "\xE8": "e\u0300",
  "\xEB": "e\u0308",
  "\u1EBD": "e\u0303",
  "\u0113": "e\u0304",
  "\u1E17": "e\u0304\u0301",
  "\u1E15": "e\u0304\u0300",
  "\u0115": "e\u0306",
  "\u1E1D": "e\u0327\u0306",
  "\u011B": "e\u030C",
  "\xEA": "e\u0302",
  "\u1EBF": "e\u0302\u0301",
  "\u1EC1": "e\u0302\u0300",
  "\u1EC5": "e\u0302\u0303",
  "\u0117": "e\u0307",
  "\u0229": "e\u0327",
  "\u1E1F": "f\u0307",
  "\u01F5": "g\u0301",
  "\u1E21": "g\u0304",
  "\u011F": "g\u0306",
  "\u01E7": "g\u030C",
  "\u011D": "g\u0302",
  "\u0121": "g\u0307",
  "\u0123": "g\u0327",
  "\u1E27": "h\u0308",
  "\u021F": "h\u030C",
  "\u0125": "h\u0302",
  "\u1E23": "h\u0307",
  "\u1E29": "h\u0327",
  "\xED": "i\u0301",
  "\xEC": "i\u0300",
  "\xEF": "i\u0308",
  "\u1E2F": "i\u0308\u0301",
  "\u0129": "i\u0303",
  "\u012B": "i\u0304",
  "\u012D": "i\u0306",
  "\u01D0": "i\u030C",
  "\xEE": "i\u0302",
  "\u01F0": "j\u030C",
  "\u0135": "j\u0302",
  "\u1E31": "k\u0301",
  "\u01E9": "k\u030C",
  "\u0137": "k\u0327",
  "\u013A": "l\u0301",
  "\u013E": "l\u030C",
  "\u013C": "l\u0327",
  "\u1E3F": "m\u0301",
  "\u1E41": "m\u0307",
  "\u0144": "n\u0301",
  "\u01F9": "n\u0300",
  "\xF1": "n\u0303",
  "\u0148": "n\u030C",
  "\u1E45": "n\u0307",
  "\u0146": "n\u0327",
  "\xF3": "o\u0301",
  "\xF2": "o\u0300",
  "\xF6": "o\u0308",
  "\u022B": "o\u0308\u0304",
  "\xF5": "o\u0303",
  "\u1E4D": "o\u0303\u0301",
  "\u1E4F": "o\u0303\u0308",
  "\u022D": "o\u0303\u0304",
  "\u014D": "o\u0304",
  "\u1E53": "o\u0304\u0301",
  "\u1E51": "o\u0304\u0300",
  "\u014F": "o\u0306",
  "\u01D2": "o\u030C",
  "\xF4": "o\u0302",
  "\u1ED1": "o\u0302\u0301",
  "\u1ED3": "o\u0302\u0300",
  "\u1ED7": "o\u0302\u0303",
  "\u022F": "o\u0307",
  "\u0231": "o\u0307\u0304",
  "\u0151": "o\u030B",
  "\u1E55": "p\u0301",
  "\u1E57": "p\u0307",
  "\u0155": "r\u0301",
  "\u0159": "r\u030C",
  "\u1E59": "r\u0307",
  "\u0157": "r\u0327",
  "\u015B": "s\u0301",
  "\u1E65": "s\u0301\u0307",
  "\u0161": "s\u030C",
  "\u1E67": "s\u030C\u0307",
  "\u015D": "s\u0302",
  "\u1E61": "s\u0307",
  "\u015F": "s\u0327",
  "\u1E97": "t\u0308",
  "\u0165": "t\u030C",
  "\u1E6B": "t\u0307",
  "\u0163": "t\u0327",
  "\xFA": "u\u0301",
  "\xF9": "u\u0300",
  "\xFC": "u\u0308",
  "\u01D8": "u\u0308\u0301",
  "\u01DC": "u\u0308\u0300",
  "\u01D6": "u\u0308\u0304",
  "\u01DA": "u\u0308\u030C",
  "\u0169": "u\u0303",
  "\u1E79": "u\u0303\u0301",
  "\u016B": "u\u0304",
  "\u1E7B": "u\u0304\u0308",
  "\u016D": "u\u0306",
  "\u01D4": "u\u030C",
  "\xFB": "u\u0302",
  "\u016F": "u\u030A",
  "\u0171": "u\u030B",
  "\u1E7D": "v\u0303",
  "\u1E83": "w\u0301",
  "\u1E81": "w\u0300",
  "\u1E85": "w\u0308",
  "\u0175": "w\u0302",
  "\u1E87": "w\u0307",
  "\u1E98": "w\u030A",
  "\u1E8D": "x\u0308",
  "\u1E8B": "x\u0307",
  "\xFD": "y\u0301",
  "\u1EF3": "y\u0300",
  "\xFF": "y\u0308",
  "\u1EF9": "y\u0303",
  "\u0233": "y\u0304",
  "\u0177": "y\u0302",
  "\u1E8F": "y\u0307",
  "\u1E99": "y\u030A",
  "\u017A": "z\u0301",
  "\u017E": "z\u030C",
  "\u1E91": "z\u0302",
  "\u017C": "z\u0307",
  "\xC1": "A\u0301",
  "\xC0": "A\u0300",
  "\xC4": "A\u0308",
  "\u01DE": "A\u0308\u0304",
  "\xC3": "A\u0303",
  "\u0100": "A\u0304",
  "\u0102": "A\u0306",
  "\u1EAE": "A\u0306\u0301",
  "\u1EB0": "A\u0306\u0300",
  "\u1EB4": "A\u0306\u0303",
  "\u01CD": "A\u030C",
  "\xC2": "A\u0302",
  "\u1EA4": "A\u0302\u0301",
  "\u1EA6": "A\u0302\u0300",
  "\u1EAA": "A\u0302\u0303",
  "\u0226": "A\u0307",
  "\u01E0": "A\u0307\u0304",
  "\xC5": "A\u030A",
  "\u01FA": "A\u030A\u0301",
  "\u1E02": "B\u0307",
  "\u0106": "C\u0301",
  "\u1E08": "C\u0327\u0301",
  "\u010C": "C\u030C",
  "\u0108": "C\u0302",
  "\u010A": "C\u0307",
  "\xC7": "C\u0327",
  "\u010E": "D\u030C",
  "\u1E0A": "D\u0307",
  "\u1E10": "D\u0327",
  "\xC9": "E\u0301",
  "\xC8": "E\u0300",
  "\xCB": "E\u0308",
  "\u1EBC": "E\u0303",
  "\u0112": "E\u0304",
  "\u1E16": "E\u0304\u0301",
  "\u1E14": "E\u0304\u0300",
  "\u0114": "E\u0306",
  "\u1E1C": "E\u0327\u0306",
  "\u011A": "E\u030C",
  "\xCA": "E\u0302",
  "\u1EBE": "E\u0302\u0301",
  "\u1EC0": "E\u0302\u0300",
  "\u1EC4": "E\u0302\u0303",
  "\u0116": "E\u0307",
  "\u0228": "E\u0327",
  "\u1E1E": "F\u0307",
  "\u01F4": "G\u0301",
  "\u1E20": "G\u0304",
  "\u011E": "G\u0306",
  "\u01E6": "G\u030C",
  "\u011C": "G\u0302",
  "\u0120": "G\u0307",
  "\u0122": "G\u0327",
  "\u1E26": "H\u0308",
  "\u021E": "H\u030C",
  "\u0124": "H\u0302",
  "\u1E22": "H\u0307",
  "\u1E28": "H\u0327",
  "\xCD": "I\u0301",
  "\xCC": "I\u0300",
  "\xCF": "I\u0308",
  "\u1E2E": "I\u0308\u0301",
  "\u0128": "I\u0303",
  "\u012A": "I\u0304",
  "\u012C": "I\u0306",
  "\u01CF": "I\u030C",
  "\xCE": "I\u0302",
  "\u0130": "I\u0307",
  "\u0134": "J\u0302",
  "\u1E30": "K\u0301",
  "\u01E8": "K\u030C",
  "\u0136": "K\u0327",
  "\u0139": "L\u0301",
  "\u013D": "L\u030C",
  "\u013B": "L\u0327",
  "\u1E3E": "M\u0301",
  "\u1E40": "M\u0307",
  "\u0143": "N\u0301",
  "\u01F8": "N\u0300",
  "\xD1": "N\u0303",
  "\u0147": "N\u030C",
  "\u1E44": "N\u0307",
  "\u0145": "N\u0327",
  "\xD3": "O\u0301",
  "\xD2": "O\u0300",
  "\xD6": "O\u0308",
  "\u022A": "O\u0308\u0304",
  "\xD5": "O\u0303",
  "\u1E4C": "O\u0303\u0301",
  "\u1E4E": "O\u0303\u0308",
  "\u022C": "O\u0303\u0304",
  "\u014C": "O\u0304",
  "\u1E52": "O\u0304\u0301",
  "\u1E50": "O\u0304\u0300",
  "\u014E": "O\u0306",
  "\u01D1": "O\u030C",
  "\xD4": "O\u0302",
  "\u1ED0": "O\u0302\u0301",
  "\u1ED2": "O\u0302\u0300",
  "\u1ED6": "O\u0302\u0303",
  "\u022E": "O\u0307",
  "\u0230": "O\u0307\u0304",
  "\u0150": "O\u030B",
  "\u1E54": "P\u0301",
  "\u1E56": "P\u0307",
  "\u0154": "R\u0301",
  "\u0158": "R\u030C",
  "\u1E58": "R\u0307",
  "\u0156": "R\u0327",
  "\u015A": "S\u0301",
  "\u1E64": "S\u0301\u0307",
  "\u0160": "S\u030C",
  "\u1E66": "S\u030C\u0307",
  "\u015C": "S\u0302",
  "\u1E60": "S\u0307",
  "\u015E": "S\u0327",
  "\u0164": "T\u030C",
  "\u1E6A": "T\u0307",
  "\u0162": "T\u0327",
  "\xDA": "U\u0301",
  "\xD9": "U\u0300",
  "\xDC": "U\u0308",
  "\u01D7": "U\u0308\u0301",
  "\u01DB": "U\u0308\u0300",
  "\u01D5": "U\u0308\u0304",
  "\u01D9": "U\u0308\u030C",
  "\u0168": "U\u0303",
  "\u1E78": "U\u0303\u0301",
  "\u016A": "U\u0304",
  "\u1E7A": "U\u0304\u0308",
  "\u016C": "U\u0306",
  "\u01D3": "U\u030C",
  "\xDB": "U\u0302",
  "\u016E": "U\u030A",
  "\u0170": "U\u030B",
  "\u1E7C": "V\u0303",
  "\u1E82": "W\u0301",
  "\u1E80": "W\u0300",
  "\u1E84": "W\u0308",
  "\u0174": "W\u0302",
  "\u1E86": "W\u0307",
  "\u1E8C": "X\u0308",
  "\u1E8A": "X\u0307",
  "\xDD": "Y\u0301",
  "\u1EF2": "Y\u0300",
  "\u0178": "Y\u0308",
  "\u1EF8": "Y\u0303",
  "\u0232": "Y\u0304",
  "\u0176": "Y\u0302",
  "\u1E8E": "Y\u0307",
  "\u0179": "Z\u0301",
  "\u017D": "Z\u030C",
  "\u1E90": "Z\u0302",
  "\u017B": "Z\u0307",
  "\u03AC": "\u03B1\u0301",
  "\u1F70": "\u03B1\u0300",
  "\u1FB1": "\u03B1\u0304",
  "\u1FB0": "\u03B1\u0306",
  "\u03AD": "\u03B5\u0301",
  "\u1F72": "\u03B5\u0300",
  "\u03AE": "\u03B7\u0301",
  "\u1F74": "\u03B7\u0300",
  "\u03AF": "\u03B9\u0301",
  "\u1F76": "\u03B9\u0300",
  "\u03CA": "\u03B9\u0308",
  "\u0390": "\u03B9\u0308\u0301",
  "\u1FD2": "\u03B9\u0308\u0300",
  "\u1FD1": "\u03B9\u0304",
  "\u1FD0": "\u03B9\u0306",
  "\u03CC": "\u03BF\u0301",
  "\u1F78": "\u03BF\u0300",
  "\u03CD": "\u03C5\u0301",
  "\u1F7A": "\u03C5\u0300",
  "\u03CB": "\u03C5\u0308",
  "\u03B0": "\u03C5\u0308\u0301",
  "\u1FE2": "\u03C5\u0308\u0300",
  "\u1FE1": "\u03C5\u0304",
  "\u1FE0": "\u03C5\u0306",
  "\u03CE": "\u03C9\u0301",
  "\u1F7C": "\u03C9\u0300",
  "\u038E": "\u03A5\u0301",
  "\u1FEA": "\u03A5\u0300",
  "\u03AB": "\u03A5\u0308",
  "\u1FE9": "\u03A5\u0304",
  "\u1FE8": "\u03A5\u0306",
  "\u038F": "\u03A9\u0301",
  "\u1FFA": "\u03A9\u0300"
};
var Parser = class _Parser {
  constructor(input, settings) {
    this.mode = void 0;
    this.gullet = void 0;
    this.settings = void 0;
    this.leftrightDepth = void 0;
    this.nextToken = void 0;
    this.mode = "math";
    this.gullet = new MacroExpander(input, settings, this.mode);
    this.settings = settings;
    this.leftrightDepth = 0;
    this.nextToken = null;
  }
  /**
   * Checks a result to make sure it has the right type, and throws an
   * appropriate error otherwise.
   */
  expect(text2, consume) {
    if (consume === void 0) {
      consume = true;
    }
    if (this.fetch().text !== text2) {
      throw new ParseError("Expected '" + text2 + "', got '" + this.fetch().text + "'", this.fetch());
    }
    if (consume) {
      this.consume();
    }
  }
  /**
   * Discards the current lookahead token, considering it consumed.
   */
  consume() {
    this.nextToken = null;
  }
  /**
   * Return the current lookahead token, or if there isn't one (at the
   * beginning, or if the previous lookahead token was consume()d),
   * fetch the next token as the new lookahead token and return it.
   */
  fetch() {
    if (this.nextToken == null) {
      this.nextToken = this.gullet.expandNextToken();
    }
    return this.nextToken;
  }
  /**
   * Switches between "text" and "math" modes.
   */
  switchMode(newMode) {
    this.mode = newMode;
    this.gullet.switchMode(newMode);
  }
  /**
   * Main parsing function, which parses an entire input.
   */
  parse() {
    if (!this.settings.globalGroup) {
      this.gullet.beginGroup();
    }
    if (this.settings.colorIsTextColor) {
      this.gullet.macros.set("\\color", "\\textcolor");
    }
    try {
      var parse = this.parseExpression(false);
      this.expect("EOF");
      if (!this.settings.globalGroup) {
        this.gullet.endGroup();
      }
      return parse;
    } finally {
      this.gullet.endGroups();
    }
  }
  /**
   * Fully parse a separate sequence of tokens as a separate job.
   * Tokens should be specified in reverse order, as in a MacroDefinition.
   */
  subparse(tokens) {
    var oldToken = this.nextToken;
    this.consume();
    this.gullet.pushToken(new Token("}"));
    this.gullet.pushTokens(tokens);
    var parse = this.parseExpression(false);
    this.expect("}");
    this.nextToken = oldToken;
    return parse;
  }
  /**
   * Parses an "expression", which is a list of atoms.
   *
   * `breakOnInfix`: Should the parsing stop when we hit infix nodes? This
   *                 happens when functions have higher precedence than infix
   *                 nodes in implicit parses.
   *
   * `breakOnTokenText`: The text of the token that the expression should end
   *                     with, or `null` if something else should end the
   *                     expression.
   */
  parseExpression(breakOnInfix, breakOnTokenText) {
    var body = [];
    while (true) {
      if (this.mode === "math") {
        this.consumeSpaces();
      }
      var lex = this.fetch();
      if (_Parser.endOfExpression.has(lex.text)) {
        break;
      }
      if (breakOnTokenText && lex.text === breakOnTokenText) {
        break;
      }
      if (breakOnInfix && functions[lex.text] && functions[lex.text].infix) {
        break;
      }
      var atom = this.parseAtom(breakOnTokenText);
      if (!atom) {
        break;
      } else if (atom.type === "internal") {
        continue;
      }
      body.push(atom);
    }
    if (this.mode === "text") {
      this.formLigatures(body);
    }
    return this.handleInfixNodes(body);
  }
  /**
   * Rewrites infix operators such as \over with corresponding commands such
   * as \frac.
   *
   * There can only be one infix operator per group.  If there's more than one
   * then the expression is ambiguous.  This can be resolved by adding {}.
   */
  handleInfixNodes(body) {
    var overIndex = -1;
    var funcName;
    for (var i = 0; i < body.length; i++) {
      var node = body[i];
      if (node.type === "infix") {
        if (overIndex !== -1) {
          throw new ParseError("only one infix operator per group", node.token);
        }
        overIndex = i;
        funcName = node.replaceWith;
      }
    }
    if (overIndex !== -1 && funcName) {
      var numerNode;
      var denomNode;
      var numerBody = body.slice(0, overIndex);
      var denomBody = body.slice(overIndex + 1);
      if (numerBody.length === 1 && numerBody[0].type === "ordgroup") {
        numerNode = numerBody[0];
      } else {
        numerNode = {
          type: "ordgroup",
          mode: this.mode,
          body: numerBody
        };
      }
      if (denomBody.length === 1 && denomBody[0].type === "ordgroup") {
        denomNode = denomBody[0];
      } else {
        denomNode = {
          type: "ordgroup",
          mode: this.mode,
          body: denomBody
        };
      }
      var _node;
      if (funcName === "\\\\abovefrac") {
        _node = this.callFunction(funcName, [numerNode, body[overIndex], denomNode], []);
      } else {
        _node = this.callFunction(funcName, [numerNode, denomNode], []);
      }
      return [_node];
    } else {
      return body;
    }
  }
  /**
   * Handle a subscript or superscript with nice errors.
   */
  handleSupSubscript(name2) {
    var symbolToken = this.fetch();
    var symbol = symbolToken.text;
    this.consume();
    this.consumeSpaces();
    var group;
    do {
      var _group;
      group = this.parseGroup(name2);
    } while (((_group = group) == null ? void 0 : _group.type) === "internal");
    if (!group) {
      throw new ParseError("Expected group after '" + symbol + "'", symbolToken);
    }
    return group;
  }
  /**
   * Converts the textual input of an unsupported command into a text node
   * contained within a color node whose color is determined by errorColor
   */
  formatUnsupportedCmd(text2) {
    var textordArray = [];
    for (var i = 0; i < text2.length; i++) {
      textordArray.push({
        type: "textord",
        mode: "text",
        text: text2[i]
      });
    }
    var textNode = {
      type: "text",
      mode: this.mode,
      body: textordArray
    };
    var colorNode = {
      type: "color",
      mode: this.mode,
      color: this.settings.errorColor,
      body: [textNode]
    };
    return colorNode;
  }
  /**
   * Parses a group with optional super/subscripts.
   */
  parseAtom(breakOnTokenText) {
    var base = this.parseGroup("atom", breakOnTokenText);
    if ((base == null ? void 0 : base.type) === "internal") {
      return base;
    }
    if (this.mode === "text") {
      return base;
    }
    var superscript;
    var subscript;
    while (true) {
      this.consumeSpaces();
      var lex = this.fetch();
      if (lex.text === "\\limits" || lex.text === "\\nolimits") {
        if (base && base.type === "op") {
          var limits = lex.text === "\\limits";
          base.limits = limits;
          base.alwaysHandleSupSub = true;
        } else if (base && base.type === "operatorname") {
          if (base.alwaysHandleSupSub) {
            base.limits = lex.text === "\\limits";
          }
        } else {
          throw new ParseError("Limit controls must follow a math operator", lex);
        }
        this.consume();
      } else if (lex.text === "^") {
        if (superscript) {
          throw new ParseError("Double superscript", lex);
        }
        superscript = this.handleSupSubscript("superscript");
      } else if (lex.text === "_") {
        if (subscript) {
          throw new ParseError("Double subscript", lex);
        }
        subscript = this.handleSupSubscript("subscript");
      } else if (lex.text === "'") {
        if (superscript) {
          throw new ParseError("Double superscript", lex);
        }
        var prime = {
          type: "textord",
          mode: this.mode,
          text: "\\prime"
        };
        var primes = [prime];
        this.consume();
        while (this.fetch().text === "'") {
          primes.push(prime);
          this.consume();
        }
        if (this.fetch().text === "^") {
          primes.push(this.handleSupSubscript("superscript"));
        }
        superscript = {
          type: "ordgroup",
          mode: this.mode,
          body: primes
        };
      } else if (uSubsAndSups[lex.text]) {
        var isSub = unicodeSubRegEx.test(lex.text);
        var subsupTokens = [];
        subsupTokens.push(new Token(uSubsAndSups[lex.text]));
        this.consume();
        while (true) {
          var token = this.fetch().text;
          if (!uSubsAndSups[token]) {
            break;
          }
          if (unicodeSubRegEx.test(token) !== isSub) {
            break;
          }
          subsupTokens.unshift(new Token(uSubsAndSups[token]));
          this.consume();
        }
        var body = this.subparse(subsupTokens);
        if (isSub) {
          subscript = {
            type: "ordgroup",
            mode: "math",
            body
          };
        } else {
          superscript = {
            type: "ordgroup",
            mode: "math",
            body
          };
        }
      } else {
        break;
      }
    }
    if (superscript || subscript) {
      return {
        type: "supsub",
        mode: this.mode,
        base,
        sup: superscript,
        sub: subscript
      };
    } else {
      return base;
    }
  }
  /**
   * Parses an entire function, including its base and all of its arguments.
   */
  parseFunction(breakOnTokenText, name2) {
    var token = this.fetch();
    var func = token.text;
    var funcData = functions[func];
    if (!funcData) {
      return null;
    }
    this.consume();
    if (name2 && name2 !== "atom" && !funcData.allowedInArgument) {
      throw new ParseError("Got function '" + func + "' with no arguments" + (name2 ? " as " + name2 : ""), token);
    } else if (this.mode === "text" && !funcData.allowedInText) {
      throw new ParseError("Can't use function '" + func + "' in text mode", token);
    } else if (this.mode === "math" && funcData.allowedInMath === false) {
      throw new ParseError("Can't use function '" + func + "' in math mode", token);
    }
    var {
      args,
      optArgs
    } = this.parseArguments(func, funcData);
    return this.callFunction(func, args, optArgs, token, breakOnTokenText);
  }
  /**
   * Call a function handler with a suitable context and arguments.
   */
  callFunction(name2, args, optArgs, token, breakOnTokenText) {
    var context = {
      funcName: name2,
      parser: this,
      token,
      breakOnTokenText
    };
    var func = functions[name2];
    if (func && func.handler) {
      return func.handler(context, args, optArgs);
    } else {
      throw new ParseError("No function handler for " + name2);
    }
  }
  /**
   * Parses the arguments of a function or environment
   */
  parseArguments(func, funcData) {
    var totalArgs = funcData.numArgs + funcData.numOptionalArgs;
    if (totalArgs === 0) {
      return {
        args: [],
        optArgs: []
      };
    }
    var args = [];
    var optArgs = [];
    for (var i = 0; i < totalArgs; i++) {
      var argType = funcData.argTypes && funcData.argTypes[i];
      var isOptional = i < funcData.numOptionalArgs;
      if ("primitive" in funcData && funcData.primitive && argType == null || // \sqrt expands into primitive if optional argument doesn't exist
      funcData.type === "sqrt" && i === 1 && optArgs[0] == null) {
        argType = "primitive";
      }
      var arg = this.parseGroupOfType("argument to '" + func + "'", argType, isOptional);
      if (isOptional) {
        optArgs.push(arg);
      } else if (arg != null) {
        args.push(arg);
      } else {
        throw new ParseError("Null argument, please report this as a bug");
      }
    }
    return {
      args,
      optArgs
    };
  }
  /**
   * Parses a group when the mode is changing.
   */
  parseGroupOfType(name2, type, optional) {
    switch (type) {
      case "color":
        return this.parseColorGroup(optional);
      case "size":
        return this.parseSizeGroup(optional);
      case "url":
        return this.parseUrlGroup(optional);
      case "math":
      case "text":
        return this.parseArgumentGroup(optional, type);
      case "hbox": {
        var group = this.parseArgumentGroup(optional, "text");
        return group != null ? {
          type: "styling",
          mode: group.mode,
          body: [group],
          style: "text",
          // simulate \textstyle
          resetFont: true
        } : null;
      }
      case "raw": {
        var token = this.parseStringGroup("raw", optional);
        return token != null ? {
          type: "raw",
          mode: "text",
          string: token.text
        } : null;
      }
      case "primitive": {
        if (optional) {
          throw new ParseError("A primitive argument cannot be optional");
        }
        var _group2 = this.parseGroup(name2);
        if (_group2 == null) {
          throw new ParseError("Expected group as " + name2, this.fetch());
        }
        return _group2;
      }
      case "original":
      case null:
      case void 0:
        return this.parseArgumentGroup(optional);
      default:
        throw new ParseError("Unknown group type as " + name2, this.fetch());
    }
  }
  /**
   * Discard any space tokens, fetching the next non-space token.
   */
  consumeSpaces() {
    while (this.fetch().text === " ") {
      this.consume();
    }
  }
  /**
   * Parses a group, essentially returning the string formed by the
   * brace-enclosed tokens plus some position information.
   */
  parseStringGroup(modeName, optional) {
    var argToken = this.gullet.scanArgument(optional);
    if (argToken == null) {
      return null;
    }
    var str = "";
    var nextToken;
    while ((nextToken = this.fetch()).text !== "EOF") {
      str += nextToken.text;
      this.consume();
    }
    this.consume();
    argToken.text = str;
    return argToken;
  }
  /**
   * Parses a regex-delimited group: the largest sequence of tokens
   * whose concatenated strings match `regex`. Returns the string
   * formed by the tokens plus some position information.
   */
  parseRegexGroup(regex, modeName) {
    var firstToken = this.fetch();
    var lastToken = firstToken;
    var str = "";
    var nextToken;
    while ((nextToken = this.fetch()).text !== "EOF" && regex.test(str + nextToken.text)) {
      lastToken = nextToken;
      str += lastToken.text;
      this.consume();
    }
    if (str === "") {
      throw new ParseError("Invalid " + modeName + ": '" + firstToken.text + "'", firstToken);
    }
    return firstToken.range(lastToken, str);
  }
  /**
   * Parses a color description.
   */
  parseColorGroup(optional) {
    var res = this.parseStringGroup("color", optional);
    if (res == null) {
      return null;
    }
    var match = /^(#[a-f0-9]{3,4}|#[a-f0-9]{6}|#[a-f0-9]{8}|[a-f0-9]{6}|[a-z]+)$/i.exec(res.text);
    if (!match) {
      throw new ParseError("Invalid color: '" + res.text + "'", res);
    }
    var color = match[0];
    if (/^[0-9a-f]{6}$/i.test(color)) {
      color = "#" + color;
    }
    return {
      type: "color-token",
      mode: this.mode,
      color
    };
  }
  /**
   * Parses a size specification, consisting of magnitude and unit.
   */
  parseSizeGroup(optional) {
    var res;
    var isBlank = false;
    this.gullet.consumeSpaces();
    if (!optional && this.gullet.future().text !== "{") {
      res = this.parseRegexGroup(/^[-+]? *(?:$|\d+|\d+\.\d*|\.\d*) *[a-z]{0,2} *$/, "size");
    } else {
      res = this.parseStringGroup("size", optional);
    }
    if (!res) {
      return null;
    }
    if (!optional && res.text.length === 0) {
      res.text = "0pt";
      isBlank = true;
    }
    var match = /([-+]?) *(\d+(?:\.\d*)?|\.\d+) *([a-z]{2})/.exec(res.text);
    if (!match) {
      throw new ParseError("Invalid size: '" + res.text + "'", res);
    }
    var data = {
      number: +(match[1] + match[2]),
      // sign + magnitude, cast to number
      unit: match[3]
    };
    if (!validUnit(data)) {
      throw new ParseError("Invalid unit: '" + data.unit + "'", res);
    }
    return {
      type: "size",
      mode: this.mode,
      value: data,
      isBlank
    };
  }
  /**
   * Parses an URL, checking escaped letters and allowed protocols,
   * and setting the catcode of % as an active character (as in \hyperref).
   */
  parseUrlGroup(optional) {
    this.gullet.lexer.setCatcode("%", 13);
    this.gullet.lexer.setCatcode("~", 12);
    var res = this.parseStringGroup("url", optional);
    this.gullet.lexer.setCatcode("%", 14);
    this.gullet.lexer.setCatcode("~", 13);
    if (res == null) {
      return null;
    }
    var url = res.text.replace(/\\([#$%&~_^{}])/g, "$1");
    return {
      type: "url",
      mode: this.mode,
      url
    };
  }
  /**
   * Parses an argument with the mode specified.
   */
  parseArgumentGroup(optional, mode) {
    var argToken = this.gullet.scanArgument(optional);
    if (argToken == null) {
      return null;
    }
    var outerMode = this.mode;
    if (mode) {
      this.switchMode(mode);
    }
    this.gullet.beginGroup();
    var expression = this.parseExpression(false, "EOF");
    this.expect("EOF");
    this.gullet.endGroup();
    var result = {
      type: "ordgroup",
      mode: this.mode,
      loc: argToken.loc,
      body: expression
    };
    if (mode) {
      this.switchMode(outerMode);
    }
    return result;
  }
  /**
   * Parses an ordinary group, which is either a single nucleus (like "x")
   * or an expression in braces (like "{x+y}") or an implicit group, a group
   * that starts at the current position, and ends right before a higher explicit
   * group ends, or at EOF.
   */
  parseGroup(name2, breakOnTokenText) {
    var firstToken = this.fetch();
    var text2 = firstToken.text;
    var result;
    if (text2 === "{" || text2 === "\\begingroup") {
      this.consume();
      var groupEnd = text2 === "{" ? "}" : "\\endgroup";
      this.gullet.beginGroup();
      var expression = this.parseExpression(false, groupEnd);
      var lastToken = this.fetch();
      this.expect(groupEnd);
      this.gullet.endGroup();
      result = {
        type: "ordgroup",
        mode: this.mode,
        loc: SourceLocation.range(firstToken, lastToken),
        body: expression,
        // A group formed by \begingroup...\endgroup is a semi-simple group
        // which doesn't affect spacing in math mode, i.e., is transparent.
        // https://tex.stackexchange.com/questions/1930/when-should-one-
        // use-begingroup-instead-of-bgroup
        semisimple: text2 === "\\begingroup" || void 0
      };
    } else {
      result = this.parseFunction(breakOnTokenText, name2) || this.parseSymbol();
      if (result == null && text2[0] === "\\" && !implicitCommands.hasOwnProperty(text2)) {
        if (this.settings.throwOnError) {
          throw new ParseError("Undefined control sequence: " + text2, firstToken);
        }
        result = this.formatUnsupportedCmd(text2);
        this.consume();
      }
    }
    return result;
  }
  /**
   * Form ligature-like combinations of characters for text mode.
   * This includes inputs like "--", "---", "``" and "''".
   * The result will simply replace multiple textord nodes with a single
   * character in each value by a single textord node having multiple
   * characters in its value.  The representation is still ASCII source.
   * The group will be modified in place.
   */
  formLigatures(group) {
    var n = group.length - 1;
    for (var i = 0; i < n; ++i) {
      var a = group[i];
      if (a.type !== "textord") {
        continue;
      }
      var v = a.text;
      var next = group[i + 1];
      if (!next || next.type !== "textord") {
        continue;
      }
      if (v === "-" && next.text === "-") {
        var afterNext = group[i + 2];
        if (i + 1 < n && afterNext && afterNext.type === "textord" && afterNext.text === "-") {
          group.splice(i, 3, {
            type: "textord",
            mode: "text",
            loc: SourceLocation.range(a, afterNext),
            text: "---"
          });
          n -= 2;
        } else {
          group.splice(i, 2, {
            type: "textord",
            mode: "text",
            loc: SourceLocation.range(a, next),
            text: "--"
          });
          n -= 1;
        }
      }
      if ((v === "'" || v === "`") && next.text === v) {
        group.splice(i, 2, {
          type: "textord",
          mode: "text",
          loc: SourceLocation.range(a, next),
          text: v + v
        });
        n -= 1;
      }
    }
  }
  /**
   * Parse a single symbol out of the string. Here, we handle single character
   * symbols and special functions like \verb.
   */
  parseSymbol() {
    var nucleus = this.fetch();
    var text2 = nucleus.text;
    if (/^\\verb[^a-zA-Z]/.test(text2)) {
      this.consume();
      var arg = text2.slice(5);
      var star = arg.charAt(0) === "*";
      if (star) {
        arg = arg.slice(1);
      }
      if (arg.length < 2 || arg.charAt(0) !== arg.slice(-1)) {
        throw new ParseError("\\verb assertion failed --\n                    please report what input caused this bug");
      }
      arg = arg.slice(1, -1);
      return {
        type: "verb",
        mode: "text",
        body: arg,
        star
      };
    }
    if (unicodeSymbols.hasOwnProperty(text2[0]) && !symbols[this.mode][text2[0]]) {
      if (this.settings.strict && this.mode === "math") {
        this.settings.reportNonstrict("unicodeTextInMathMode", 'Accented Unicode text character "' + text2[0] + '" used in math mode', nucleus);
      }
      text2 = unicodeSymbols[text2[0]] + text2.slice(1);
    }
    var match = combiningDiacriticalMarksEndRegex.exec(text2);
    if (match) {
      text2 = text2.substring(0, match.index);
      if (text2 === "i") {
        text2 = "\u0131";
      } else if (text2 === "j") {
        text2 = "\u0237";
      }
    }
    var symbol;
    if (symbols[this.mode][text2]) {
      if (this.settings.strict && this.mode === "math" && extraLatin.includes(text2)) {
        this.settings.reportNonstrict("unicodeTextInMathMode", 'Latin-1/Unicode text character "' + text2[0] + '" used in math mode', nucleus);
      }
      var group = symbols[this.mode][text2].group;
      var loc = SourceLocation.range(nucleus);
      var s;
      if (isAtom(group)) {
        s = {
          type: "atom",
          mode: this.mode,
          family: group,
          loc,
          text: text2
        };
      } else {
        s = {
          type: group,
          mode: this.mode,
          loc,
          text: text2
        };
      }
      symbol = s;
    } else if (text2.charCodeAt(0) >= 128) {
      if (this.settings.strict) {
        if (!supportedCodepoint(text2.charCodeAt(0))) {
          this.settings.reportNonstrict("unknownSymbol", 'Unrecognized Unicode character "' + text2[0] + '"' + (" (" + text2.charCodeAt(0) + ")"), nucleus);
        } else if (this.mode === "math") {
          this.settings.reportNonstrict("unicodeTextInMathMode", 'Unicode text character "' + text2[0] + '" used in math mode', nucleus);
        }
      }
      symbol = {
        type: "textord",
        mode: "text",
        loc: SourceLocation.range(nucleus),
        text: text2
      };
    } else {
      return null;
    }
    this.consume();
    if (match) {
      for (var i = 0; i < match[0].length; i++) {
        var accent2 = match[0][i];
        if (!unicodeAccents[accent2]) {
          throw new ParseError("Unknown accent ' " + accent2 + "'", nucleus);
        }
        var command = unicodeAccents[accent2][this.mode] || unicodeAccents[accent2].text;
        if (!command) {
          throw new ParseError("Accent " + accent2 + " unsupported in " + this.mode + " mode", nucleus);
        }
        symbol = {
          type: "accent",
          mode: this.mode,
          loc: SourceLocation.range(nucleus),
          label: command,
          isStretchy: false,
          isShifty: true,
          base: symbol
        };
      }
    }
    return symbol;
  }
};
Parser.endOfExpression = /* @__PURE__ */ new Set(["}", "\\endgroup", "\\end", "\\right", "&"]);
var parseTree = function parseTree2(toParse, settings) {
  if (!(typeof toParse === "string" || toParse instanceof String)) {
    throw new TypeError("KaTeX can only parse string typed expression");
  }
  var parser = new Parser(toParse, settings);
  delete parser.gullet.macros.current["\\df@tag"];
  var tree = parser.parse();
  delete parser.gullet.macros.current["\\current@color"];
  delete parser.gullet.macros.current["\\color"];
  if (parser.gullet.macros.get("\\df@tag")) {
    if (!settings.displayMode) {
      throw new ParseError("\\tag works only in display equations");
    }
    tree = [{
      type: "tag",
      mode: "text",
      body: tree,
      tag: parser.subparse([new Token("\\df@tag")])
    }];
  }
  return tree;
};
var render = function render2(expression, baseNode, options) {
  baseNode.textContent = "";
  var node = renderToDomTree(expression, options).toNode();
  baseNode.appendChild(node);
};
if (typeof document !== "undefined") {
  if (document.compatMode !== "CSS1Compat") {
    typeof console !== "undefined" && console.warn("Warning: KaTeX doesn't work in quirks mode. Make sure your website has a suitable doctype.");
    render = function render3() {
      throw new ParseError("KaTeX doesn't work in quirks mode.");
    };
  }
}
var renderToString = function renderToString2(expression, options) {
  var markup = renderToDomTree(expression, options).toMarkup();
  return markup;
};
var generateParseTree = function generateParseTree2(expression, options) {
  var settings = new Settings(options);
  return parseTree(expression, settings);
};
var renderError = function renderError2(error, expression, options) {
  if (options.throwOnError || !(error instanceof ParseError)) {
    throw error;
  }
  var node = makeSpan(["katex-error"], [new SymbolNode(expression)]);
  node.setAttribute("title", error.toString());
  node.setAttribute("style", "color:" + options.errorColor);
  return node;
};
var renderToDomTree = function renderToDomTree2(expression, options) {
  var settings = new Settings(options);
  try {
    var tree = parseTree(expression, settings);
    return buildTree(tree, expression, settings);
  } catch (error) {
    return renderError(error, expression, settings);
  }
};
var renderToHTMLTree = function renderToHTMLTree2(expression, options) {
  var settings = new Settings(options);
  try {
    var tree = parseTree(expression, settings);
    return buildHTMLTree(tree, expression, settings);
  } catch (error) {
    return renderError(error, expression, settings);
  }
};
var version = "0.16.47";
var __domTree = {
  Span,
  Anchor,
  SymbolNode,
  SvgNode,
  PathNode,
  LineNode
};
var katex = {
  /**
   * Current KaTeX version
   */
  version,
  /**
   * Renders the given LaTeX into an HTML+MathML combination, and adds
   * it as a child to the specified DOM node.
   */
  render,
  /**
   * Renders the given LaTeX into an HTML+MathML combination string,
   * for sending to the client.
   */
  renderToString,
  /**
   * KaTeX error, usually during parsing.
   */
  ParseError,
  /**
   * The schema of Settings
   */
  SETTINGS_SCHEMA,
  /**
   * Parses the given LaTeX into KaTeX's internal parse tree structure,
   * without rendering to HTML or MathML.
   *
   * NOTE: This method is not currently recommended for public use.
   * The internal tree representation is unstable and is very likely
   * to change. Use at your own risk.
   */
  __parse: generateParseTree,
  /**
   * Renders the given LaTeX into an HTML+MathML internal DOM tree
   * representation, without flattening that representation to a string.
   *
   * NOTE: This method is not currently recommended for public use.
   * The internal tree representation is unstable and is very likely
   * to change. Use at your own risk.
   */
  __renderToDomTree: renderToDomTree,
  /**
   * Renders the given LaTeX into an HTML internal DOM tree representation,
   * without MathML and without flattening that representation to a string.
   *
   * NOTE: This method is not currently recommended for public use.
   * The internal tree representation is unstable and is very likely
   * to change. Use at your own risk.
   */
  __renderToHTMLTree: renderToHTMLTree,
  /**
   * extends internal font metrics object with a new object
   * each key in the new object represents a font name
  */
  __setFontMetrics: setFontMetrics,
  /**
   * adds a new symbol to builtin symbols table
   */
  __defineSymbol: defineSymbol,
  /**
   * adds a new function to builtin function list,
   * which directly produce parse tree elements
   * and have their own html/mathml builders
   */
  __defineFunction: defineFunction,
  /**
   * adds a new macro to builtin macro list
   */
  __defineMacro: defineMacro,
  /**
   * Expose the dom tree node types, which can be useful for type checking nodes.
   *
   * NOTE: These methods are not currently recommended for public use.
   * The internal tree representation is unstable and is very likely
   * to change. Use at your own risk.
   */
  __domTree
};

// src/formula.mjs
var escapeText = (s) => String(s).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
var math2 = /\$\$([\s\S]+?)\$\$|\$([^\n$]+?)\$|\\\((.+?)\\\)|\\\[([\s\S]+?)\\\]/g;
function mathHtml(text2) {
  const s = String(text2);
  let html = "", offset = 0;
  for (const m of s.matchAll(math2)) {
    html += escapeText(s.slice(offset, m.index));
    const formula = m[1] || m[2] || m[3] || m[4];
    try {
      if (formula.length > 3e3) throw Error();
      html += katex.renderToString(formula, {
        displayMode: !!(m[1] || m[4]),
        output: "mathml",
        trust: false,
        throwOnError: true,
        maxExpand: 300,
        maxSize: 12,
        strict: "error"
      });
    } catch {
      html += escapeText(m[0]);
    }
    offset = m.index + m[0].length;
  }
  return html + escapeText(s.slice(offset));
}

// src/markdown.jsx
var import_dsh_client_ui_primitives2 = require("@deepseek-ai/dsh-client-ui-primitives");
var import_jsx_runtime2 = require("react/jsx-runtime");
var labels2 = {
  code: {
    copyLabel: "\u590D\u5236\u4EE3\u7801",
    copiedLabel: "\u5DF2\u590D\u5236",
    toolbarLabels: { codeLabel: "\u4EE3\u7801", wrapLabel: "\u81EA\u52A8\u6362\u884C", unwrapLabel: "\u53D6\u6D88\u6362\u884C" }
  },
  footnotes: "\u811A\u6CE8"
};
var MediaContext = (0, import_react.createContext)(null);
function MathText({ children }) {
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "ex-formula", dangerouslySetInnerHTML: { __html: mathHtml(children ?? "") } });
}
function Figure({ id, image, alt = "\u9898\u56FE" }) {
  const act = (0, import_react.useContext)(MediaContext);
  const [src, setSrc] = (0, import_react.useState)("");
  const dialog = (0, import_react.useRef)(null);
  const [zoom, setZoom] = (0, import_react.useState)(false);
  (0, import_react.useEffect)(() => {
    let alive = true;
    setSrc("");
    if (id)
      act.call("figure", { id }).then(
        (r) => {
          if (alive) setSrc(r.image);
        },
        () => {
          if (alive) setSrc("missing");
        }
      );
    return () => {
      alive = false;
    };
  }, [id, act?.course]);
  if (!id && !image) return null;
  const url = image || src;
  if (!url || url === "missing") return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("small", { children: url ? "\u914D\u56FE\u7F3A\u5931\uFF0C\u8BF7\u68C0\u67E5\u539F\u4EF6" : "\u6B63\u5728\u8BFB\u53D6\u914D\u56FE\u2026" });
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ex-figure", children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
      "button",
      {
        type: "button",
        "aria-label": "\u653E\u5927" + alt,
        onClick: () => {
          setZoom(false);
          dialog.current.showModal();
        },
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("img", { src: url, alt }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: "\u653E\u5927" })
        ]
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("dialog", { ref: dialog, "aria-label": alt, onKeyDown: (e) => e.stopPropagation(), children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ex-row", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("b", { children: alt }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", onClick: () => dialog.current.close(), children: "\u5173\u95ED" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "ex-zoom", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("img", { src: url, alt, "data-zoom": zoom, onClick: () => setZoom(!zoom) }) })
    ] })
  ] });
}
function RichBlock({ text: text2 }) {
  if (!text2.trim()) return null;
  if (!/\$[^$]+\$|\\[([]/.test(text2) || text2.trimStart().startsWith("~~~"))
    return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives2.MarkdownText, { text: text2, labels: labels2 });
  const heading = text2.match(/^#{1,6}\s+(.+)$/);
  if (heading)
    return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h4", { children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(MathText, { children: heading[1] }) });
  if (text2.includes("\n") && !text2.includes("$$") && !text2.includes("\\[")) {
    const lines2 = text2.split("\n");
    if (lines2[0].includes("|") && /^[\s|:-]+$/.test(lines2[1]) && lines2[1].includes("-")) {
      return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("table", { children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("tbody", { children: lines2.map(
        (line, i) => i === 1 ? null : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("tr", { children: line.trim().replace(/^\||\|$/g, "").split("|").map((v, j) => /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("td", { children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(MathText, { children: v }) }, j)) }, i)
      ) }) });
    }
    return lines2.map((line, i) => /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(RichBlock, { text: line }, i));
  }
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { children: text2.split(/(\*\*.+?\*\*)/g).map(
    (v, i) => i % 2 ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("strong", { children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(MathText, { children: v.slice(2, -2) }) }, i) : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(MathText, { children: v }, i)
  ) });
}
function CourseMarkdown({ text: text2 = "" }) {
  const parts = [];
  let offset = 0;
  function append(chunk) {
    const blocks = /\$[^$]+\$|\\[([]/.test(chunk) ? chunk.split(/\n\s*\n/) : [chunk];
    for (const block of blocks) parts.push(/* @__PURE__ */ (0, import_jsx_runtime2.jsx)(RichBlock, { text: block }, parts.length));
  }
  for (const m of text2.matchAll(mediaPattern)) {
    append(text2.slice(offset, m.index));
    parts.push(/* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Figure, { id: m[2], alt: m[1] || "\u914D\u56FE" }, parts.length));
    offset = m.index + m[0].length;
  }
  append(text2.slice(offset));
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "ex-markdown", children: parts });
}

// src/diagrams.mjs
async function photo(file) {
  if (!file || file.size > 12 * 1024 * 1024) throw Error("\u8BF7\u9009\u62E9 12 MB \u4EE5\u5185\u7684\u56FE\u7247");
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    const k = Math.min(1, 2e3 / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.max(1, Math.round(bitmap.width * k));
    canvas.height = Math.max(1, Math.round(bitmap.height * k));
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.92);
  } finally {
    bitmap.close();
  }
}
async function crop(url, box) {
  if (!url || !Array.isArray(box) || box.length !== 4 || !box.every((v) => Number.isFinite(v) && v >= 0 && v <= 1e3))
    return "";
  const [l, t, r, b] = box;
  if (r - l < 5 || b - t < 5) return "";
  const img = new Image();
  img.src = url;
  await img.decode();
  const w = img.naturalWidth / 1e3, h = img.naturalHeight / 1e3;
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil((r - l) * w);
  canvas.height = Math.ceil((b - t) * h);
  canvas.getContext("2d").drawImage(img, -l * w, -t * h);
  return canvas.toDataURL("image/jpeg", 0.94);
}
function draw({ kind, a, b, c, flip }) {
  const canvas = document.createElement("canvas");
  canvas.width = 1100;
  canvas.height = 620;
  const ctx = canvas.getContext("2d");
  ctx.scale(2, 2);
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, 550, 310);
  const ink = "#152b4f", blue = "#235bd5";
  function label(s, x, y, col = ink) {
    ctx.font = "bold 16px system-ui";
    ctx.textAlign = "center";
    ctx.fillStyle = col;
    ctx.fillText(s, x, y);
  }
  function line(x, y, u, v, color = ink, width = 1.6) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(u, v);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  if (kind === "\u76F4\u89D2\u4E09\u89D2\u5F62") {
    const k = Math.min(425 / a, 220 / b), dir = flip ? -1 : 1;
    const x = 275 - dir * a * k / 2, y = 155 + b * k / 2, u = x + dir * a * k, v = y - b * k;
    line(x, y, u, y);
    line(x, y, x, v);
    line(x, v, u, y, blue, 2.5);
    line(x + dir * 10, y, x + dir * 10, y - 10);
    line(x + dir * 10, y - 10, x, y - 10);
    label("A", u + 16 * dir, y + 5);
    label("B", x, v - 11);
    label("C", x - 13 * dir, y + 18);
    label(a, 275, y + 25);
    label(b, x - 22 * dir, 160);
  } else {
    const quad = kind === "\u4E8C\u6B21\u51FD\u6570";
    const f = (x) => quad ? a * x * x + b * x + c : a * x + b;
    const points = Array.from({ length: 601 }, (_, i) => [i / 100 - 3, f(i / 100 - 3)]);
    const lo = Math.min(0, ...points.map((p) => p[1])), hi = Math.max(0, ...points.map((p) => p[1]));
    const X = (x) => 275 + 70 * x, Y = (y) => 265 - 220 * (y - lo) / (hi - lo);
    for (let x = -3; x <= 3; x++) {
      line(X(x), 35, X(x), 275, "#e2eaf5", 1);
      label(x, X(x), Y(0) + 20);
    }
    const step = Math.max(1, Math.ceil((hi - lo) / 6));
    for (let i = Math.ceil(lo / step) * step; i <= hi; i += step)
      if (i) {
        line(53, Y(i), 500, Y(i), "#e2eaf5", 1);
        label(i, 30, Y(i) + 5);
      }
    line(50, Y(0), 503, Y(0));
    line(275, 23, 275, 277);
    label("x", 520, Y(0) + 6);
    label("y", 275, 17);
    ctx.beginPath();
    for (const [x, y] of points) ctx.lineTo(X(x), Y(y));
    ctx.strokeStyle = blue;
    ctx.lineWidth = 2.8;
    ctx.stroke();
  }
  return canvas.toDataURL("image/png");
}

// src/math-desk.jsx
var import_jsx_runtime3 = require("react/jsx-runtime");
var blank = () => ({
  type: "fill",
  stem: "",
  topic: "",
  options: [],
  answer: [],
  reference: "",
  explanation: "",
  aliases: [],
  rubric: [],
  image: ""
});
var lines = (s) => s.split("\n").map((v) => v.trim()).filter(Boolean);
function Cropper({ image, onCrop }) {
  const start = (0, import_react2.useRef)();
  const [area, setArea] = (0, import_react2.useState)(null);
  function bounds(e) {
    const rect = e.currentTarget.getBoundingClientRect();
    const limit = (v) => Math.min(1e3, Math.max(0, Math.round(v * 1e3)));
    const x = limit((e.clientX - rect.x) / rect.width), y = limit((e.clientY - rect.y) / rect.height);
    if (!start.current) return [x, y];
    const [a, b] = start.current;
    return [Math.min(x, a), Math.min(y, b), Math.max(x, a), Math.max(y, b)];
  }
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
    "div",
    {
      className: "ex-crop",
      onPointerDown: (e) => {
        if (!e.isPrimary) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        start.current = bounds(e);
        setArea(null);
      },
      onPointerMove: (e) => {
        if (start.current) setArea(bounds(e));
      },
      onPointerCancel: () => {
        start.current = null;
        setArea(null);
      },
      onPointerUp: (e) => {
        if (!start.current) return;
        const box = bounds(e);
        start.current = null;
        setArea(null);
        if (box[2] - box[0] > 5 && box[3] - box[1] > 5) onCrop(box);
      },
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("img", { alt: "\u539F\u4EF6\u9884\u89C8", draggable: false, src: image }),
        area && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          "i",
          {
            style: {
              left: area[0] / 10 + "%",
              top: area[1] / 10 + "%",
              width: (area[2] - area[0]) / 10 + "%",
              height: (area[3] - area[1]) / 10 + "%"
            }
          }
        )
      ]
    }
  );
}
function GraphForm({ add, act }) {
  const [kind, K] = (0, import_react2.useState)(drawKinds[0]), [args, A] = (0, import_react2.useState)([3, 4, 1]), [flip, F] = (0, import_react2.useState)(false);
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "ex-stack", children: [
    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { children: [
      "\u56FE\u5F62\u6A21\u677F",
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("select", { value: kind, onChange: (e) => K(e.target.value), children: drawKinds.map((v) => /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("option", { children: v }, v)) })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "ex-actions", children: (kind === drawKinds[0] ? ["AC", "BC"] : kind === drawKinds[1] ? ["\u659C\u7387 a", "\u622A\u8DDD b"] : ["a", "b", "c"]).map((name2, i) => /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { children: [
      name2,
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
        "input",
        {
          type: "number",
          min: kind === drawKinds[0] ? 1 : -12,
          max: "12",
          value: args[i],
          onChange: (e) => A(args.map((v, j) => i === j ? e.target.value : v))
        }
      )
    ] }, name2)) }),
    kind === drawKinds[0] && /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { className: "ex-check", children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("input", { type: "checkbox", checked: flip, onChange: (e) => F(e.target.checked) }),
      "\u5DE6\u53F3\u7FFB\u8F6C"
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
      Btn,
      {
        primary: true,
        onClick: () => act.run(async () => {
          const q = graphProblem(kind, ...args.map(Number), flip);
          add([{ ...blank(), ...q, image: draw(q.drawing) }]);
        }),
        children: "\u751F\u6210\u56FE\u6587\u9898"
      }
    )
  ] });
}
function Editor({ q, patch }) {
  const choice = !["essay", "fill"].includes(q.type);
  const update = (k, v) => patch({ [k]: v });
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "ex-fields", children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { children: [
        "\u9898\u578B",
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          "select",
          {
            value: q.type,
            onChange: (e) => {
              const type = e.target.value;
              patch({
                type,
                answer: [],
                options: type === "judge" ? ["\u5BF9", "\u9519"] : ["single", "multi"].includes(type) ? ["", "", "", ""] : []
              });
            },
            children: Object.entries(types).map(([k, name2]) => /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("option", { value: k, children: name2 }, k))
          }
        )
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { children: [
        "\u77E5\u8BC6\u70B9",
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("input", { value: q.topic, onChange: (e) => update("topic", e.target.value) })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { children: [
      "\u9898\u5E72",
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
        "textarea",
        {
          rows: 3,
          value: q.stem,
          placeholder: "\u53EF\u7528 $x^2$ \u8F93\u5165\u516C\u5F0F",
          onChange: (e) => update("stem", e.target.value)
        }
      )
    ] }),
    q.stem && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(MathText, { children: q.stem }),
    q.image && /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Figure, { image: q.image }),
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Btn, { onClick: () => update("image", ""), children: "\u79FB\u9664\u914D\u56FE" })
    ] }),
    choice ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "ex-stack", children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("b", { children: "\u9009\u9879 \xB7 \u52FE\u9009\u6B63\u786E\u9879" }),
      q.options.map((v, i) => /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "ex-actions", children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { className: "ex-check", children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
            "input",
            {
              type: q.type === "multi" ? "checkbox" : "radio",
              name: "ex-key",
              checked: q.answer.includes(i),
              onChange: (e) => update(
                "answer",
                q.type === "multi" ? e.target.checked ? [...q.answer, i] : q.answer.filter((n) => n !== i) : [i]
              )
            }
          ),
          String.fromCharCode(65 + i)
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          "input",
          {
            "aria-label": "\u9009\u9879 " + (i + 1),
            readOnly: q.type === "judge",
            value: v,
            onChange: (e) => update(
              "options",
              q.options.map((s, j) => j === i ? e.target.value : s)
            )
          }
        )
      ] }, i)),
      q.type !== "judge" && /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "ex-actions", children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Btn, { disabled: q.options.length >= 10, onClick: () => update("options", [...q.options, ""]), children: "\u589E\u52A0\u9009\u9879" }),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          Btn,
          {
            disabled: q.options.length <= 2,
            onClick: () => patch({
              options: q.options.slice(0, -1),
              answer: q.answer.filter((n) => n < q.options.length - 1)
            }),
            children: "\u5220\u672B\u9879"
          }
        )
      ] })
    ] }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { children: [
        "\u6807\u51C6\u7B54\u6848",
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("textarea", { rows: 2, value: q.reference, onChange: (e) => update("reference", e.target.value) })
      ] }),
      q.reference.includes("$") && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(MathText, { children: q.reference }),
      q.type === "essay" ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { children: [
        "\u8BC4\u5206\u8981\u70B9 \xB7 \u6BCF\u884C\u4E00\u70B9",
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          "textarea",
          {
            value: q.rubric.join("\n"),
            onChange: (e) => update("rubric", e.target.value.split("\n"))
          }
        )
      ] }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("details", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("summary", { children: "\u5176\u4ED6\u53EF\u63A5\u53D7\u7B54\u6848" }),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          "textarea",
          {
            "aria-label": "\u5176\u4ED6\u53EF\u63A5\u53D7\u7B54\u6848",
            placeholder: "\u6BCF\u884C\u4E00\u4E2A",
            value: q.aliases.join("\n"),
            onChange: (e) => update("aliases", e.target.value.split("\n"))
          }
        )
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { children: [
      "\u5206\u6B65\u89E3\u6790",
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("textarea", { rows: 4, value: q.explanation, onChange: (e) => update("explanation", e.target.value) })
    ] }),
    q.explanation && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(MathText, { children: q.explanation })
  ] });
}
function MathDesk({ state, act, model, refresh, finish, initial }) {
  const file = (0, import_react2.useRef)(null);
  const [mode, M] = (0, import_react2.useState)(initial ? "\u53D8\u5F0F" : "\u539F\u9898"), [base, B] = (0, import_react2.useState)(initial || state.questions[0]?.id || ""), [strategy, Strategy] = (0, import_react2.useState)("\u6362\u6570\u503C");
  const [src, S2] = (0, import_react2.useState)({}), [text2, T2] = (0, import_react2.useState)(""), [rows, R] = (0, import_react2.useState)([]), [idx, I] = (0, import_react2.useState)(0), [title, N] = (0, import_react2.useState)("\u6570\u5B66\u7EC3\u4E60");
  const [msg, Msg] = (0, import_react2.useState)(""), [courseDraft, D2] = (0, import_react2.useState)(null);
  const editor = (0, import_react2.useRef)(null);
  const q = rows[idx], image = src.image;
  const origin = state.docs.find((d) => d.id === src.id);
  function add(items) {
    if (!items.length) return;
    R((prev) => [...prev, ...items]);
    I(rows.length);
    requestAnimationFrame(() => editor.current?.scrollIntoView({ block: "nearest" }));
  }
  function patch(fields) {
    R((prev) => prev.map((r, i) => i === idx ? { ...r, ...fields, confirmed: false } : r));
  }
  async function open2(d, page = 1) {
    if (!d) {
      S2({});
      T2("");
      return;
    }
    let data = { id: d.id };
    if (/\.pdf$/i.test(d.name)) Object.assign(data, await act.call("pdfPage", { id: d.id, page }));
    else if (isImageName(d.name)) {
      const { base64 } = await act.call("original", { id: d.id });
      data.image = await photo(new Blob([Uint8Array.from(atob(base64), (v) => v.charCodeAt(0))]));
    }
    S2(data);
    T2(data.image ? "" : d.markdown);
    if (!rows.length) N(d.name.replace(/\.[^.]+$/, "").slice(0, 105) + " \xB7 \u7EC3\u4E60");
  }
  async function upload(f) {
    if (!f) return;
    if (f.size > 12 * 1024 * 1024) throw Error("\u539F\u4EF6\u6700\u5927 12 MB");
    const base64 = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result.split(",")[1]);
      reader.onerror = () => reject(Error("\u8BFB\u53D6\u5931\u8D25"));
      reader.readAsDataURL(f);
    });
    const { id } = await act.call("import", { name: f.name, role: "course", base64, examOriginal: true });
    const next = await refresh();
    await open2(next.docs.find((d) => d.id === id));
  }
  async function prepare(result, page, original) {
    return Promise.all(
      result.questions.map(async (r) => {
        if (!r || typeof r.stem !== "string") throw Error("\u672A\u8BC6\u522B\u5230\u5B8C\u6574\u9898\u5E72\uFF0C\u8BF7\u91CD\u8BD5\u6216\u624B\u52A8\u5F55\u9898");
        const type = Object.hasOwn(types, r.type) ? r.type : "fill";
        const strings = (v) => Array.isArray(v) ? v.map(String) : [];
        const ref = result.figureOrder?.[r.imageNumber - 1];
        const attached = ref ? (await act.call("figure", { id: ref })).image : "";
        const img = await crop(page.image || attached, r.box);
        return {
          ...blank(),
          type,
          stem: r.stem,
          topic: String(r.topic || ""),
          reference: String(r.reference || ""),
          explanation: String(r.explanation || ""),
          options: type === "judge" ? ["\u5BF9", "\u9519"] : ["single", "multi"].includes(type) ? strings(r.options) : [],
          answer: Array.isArray(r.answer) ? r.answer.filter(Number.isInteger) : [],
          rubric: strings(r.rubric),
          origin: page.id,
          page: page.page,
          image: img || attached || original || "",
          uncertain: String(r.uncertain || "")
        };
      })
    );
  }
  async function read(all) {
    const first = all ? 1 : src.page || 1, last = all ? src.pages : first;
    let completed = 0;
    const controller = new AbortController();
    act.readingPages.current = controller;
    const { signal } = controller;
    try {
      for (let page = first; page <= last; page++) {
        signal.throwIfAborted();
        act.setGenerationStatus("\u6B63\u5728\u8BC6\u522B\u7B2C " + page + " \u9875 \xB7 \u5DF2\u4FDD\u7559 " + completed + " \u9898");
        Msg("\u6B63\u5728\u8BC6\u522B\u7B2C " + page + " \u9875");
        const data = src.pages && page !== src.page ? { ...await act.call("pdfPage", { id: src.id, page }, signal), id: src.id } : src;
        const result = await act.call(
          "readMath",
          {
            task: "read",
            image: data.image,
            text: data.image ? "" : text2
          },
          signal
        );
        signal.throwIfAborted();
        const items = await prepare(result, data);
        if (!completed) {
          I(rows.length);
          requestAnimationFrame(() => editor.current?.scrollIntoView({ block: "nearest" }));
        }
        R((prev) => [...prev, ...items]);
        completed += items.length;
      }
      Msg("\u5DF2\u8BC6\u522B " + completed + " \u9898\uFF0C\u8BF7\u9010\u9898\u6838\u5BF9");
    } catch (e) {
      Msg((signal.aborted ? "\u5DF2\u505C\u6B62\uFF0C" : "") + "\u5DF2\u4FDD\u7559 " + completed + " \u9053\u65B0\u8349\u7A3F");
      if (!signal.aborted) throw e;
    } finally {
      act.readingPages.current = null;
    }
  }
  async function save() {
    const selected = rows.filter((r) => r.confirmed);
    const packed = selected.map((r) => ({
      ...r,
      aliases: lines(r.aliases.join("\n")),
      rubric: lines(r.rubric.join("\n"))
    }));
    if (JSON.stringify(packed).length > 17e6) throw Error("\u914D\u56FE\u8FC7\u5927\uFF0C\u8BF7\u51CF\u5C11\u672C\u6279\u52FE\u9009\u9898\u6570");
    const { id } = await act.call("saveMath", { rows: packed, title });
    if (selected.length === rows.length) return finish(id);
    R(rows.filter((r) => !r.confirmed));
    I(0);
    Msg("\u5DF2\u4FDD\u5B58 " + selected.length + " \u9898");
    await refresh();
  }
  const count = rows.filter((v) => v.confirmed).length;
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("section", { className: "ex-math-desk", children: [
    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "ex-stack", children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "ex-switch", children: ["\u539F\u9898", "\u753B\u56FE\u51FA\u9898", "\u53D8\u5F0F"].map((v) => /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("button", { "aria-pressed": mode === v, onClick: () => M(v), children: v }, v)) }),
      mode === "\u753B\u56FE\u51FA\u9898" ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(GraphForm, { add, act }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
        mode === "\u539F\u9898" ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "ex-actions", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Btn, { onClick: () => file.current.click(), children: "\u5BFC\u5165\u8BD5\u5377" }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
              "input",
              {
                ref: file,
                hidden: true,
                type: "file",
                accept: ".pdf,.png,.jpg,.jpeg,.webp,.md,.txt",
                onChange: (e) => {
                  const f = e.target.files[0];
                  e.target.value = "";
                  act.run(() => upload(f));
                }
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
              "select",
              {
                "aria-label": "\u9009\u62E9\u539F\u4EF6",
                value: src.id || "",
                onChange: (e) => act.run(() => open2(state.docs.find((d) => d.id === e.target.value))),
                children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("option", { value: "", children: "\u7C98\u8D34\u6587\u672C\u6216\u56FE\u7247" }),
                  state.docs.map((d) => /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("option", { value: d.id, children: d.name }, d.id))
                ]
              }
            )
          ] }),
          src.pages && /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "ex-actions", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Btn, { disabled: src.page === 1, onClick: () => act.run(() => open2(origin, src.page - 1)), children: "\u4E0A\u4E00\u9875" }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { children: [
              src.page,
              " / ",
              src.pages
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
              Btn,
              {
                disabled: src.page === src.pages,
                onClick: () => act.run(() => open2(origin, src.page + 1)),
                children: "\u4E0B\u4E00\u9875"
              }
            )
          ] }),
          image ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("small", { children: "\u5728\u539F\u56FE\u4E0A\u62D6\u52A8\u6846\u9009\u5F53\u524D\u9898\u7684\u914D\u56FE\uFF0C\u907F\u5F00\u7B54\u6848\u3002" }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
              Cropper,
              {
                image,
                onCrop: (box) => act.run(async () => {
                  const fields = { image: await crop(image, box), origin: src.id, page: src.page };
                  if (q) patch(fields);
                  else add([{ ...blank(), ...fields }]);
                })
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "ex-actions", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                Btn,
                {
                  onClick: () => q ? patch({ image, origin: src.id, page: src.page }) : add([{ ...blank(), image, origin: src.id, page: src.page }]),
                  children: "\u7528\u6574\u56FE\u914D\u9898"
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                Btn,
                {
                  disabled: !origin || !!courseDraft,
                  onClick: () => D2({ name: origin.name, markdown: "", image }),
                  children: "\u624B\u52A8\u914D\u6587"
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                Btn,
                {
                  disabled: !origin || !!courseDraft,
                  onClick: () => act.run(async () => {
                    const { markdown } = await act.call("readMath", { task: "transcribe", image });
                    D2({ id: src.id, version: origin.version, markdown, image, name: origin.name });
                  }),
                  children: "\u8F6C\u4E3A\u56FE\u6587\u8BFE\u7A0B"
                }
              )
            ] })
          ] }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
            "textarea",
            {
              rows: 7,
              value: text2,
              placeholder: "\u7C98\u8D34\u9898\u76EE\u6216\u622A\u56FE\uFF0C\u4E5F\u53EF\u5BFC\u5165\u7167\u7247\u3001PDF\u3001Markdown",
              "aria-label": "\u539F\u9898\u5185\u5BB9",
              onChange: (e) => T2(e.target.value),
              onPaste: (e) => {
                const f = e.clipboardData.files[0];
                if (f) {
                  e.preventDefault();
                  act.run(() => upload(f));
                }
              }
            }
          ),
          !image && text2.includes("](wtt:") && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(CourseMarkdown, { text: text2 }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "ex-actions", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Btn, { primary: true, disabled: !image && !text2.trim(), onClick: () => act.run(() => read(false)), children: image ? "\u8BC6\u522B\u672C\u9875" : "\u8BC6\u522B\u9898\u76EE" }),
            src.pages > 1 && /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(Btn, { onClick: () => act.run(() => read(true)), children: [
              "\u8BC6\u522B\u6574\u5377 \xB7 ",
              src.pages,
              " \u9875"
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Btn, { onClick: () => add([{ ...blank(), origin: src.id, page: src.page }]), children: "\u624B\u52A8\u5F55\u9898" })
          ] })
        ] }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_jsx_runtime3.Fragment, { children: base ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { children: [
            "\u539F\u9898",
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("select", { value: base, onChange: (e) => B(e.target.value), children: state.questions.map((r, i) => /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("option", { value: r.id, children: [
              i + 1,
              ". ",
              r.stem.slice(0, 50)
            ] }, r.id)) })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Figure, { id: state.questions.find((r) => r.id === base)?.figure }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { children: [
            "\u53D8\u5F0F\u65B9\u5411",
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("select", { value: strategy, onChange: (e) => Strategy(e.target.value), children: ["\u6362\u6570\u503C", "\u6539\u53D8\u8BBE\u95EE", "\u6362\u5E94\u7528\u60C5\u5883", "\u7EFC\u5408\u8FD0\u7528", "\u964D\u4F4E\u96BE\u5EA6", "\u63D0\u9AD8\u96BE\u5EA6"].map((v) => /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("option", { children: v }, v)) })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
            Btn,
            {
              primary: true,
              onClick: () => act.run(async () => {
                const figure = state.questions.find((r) => r.id === base).figure;
                const original = figure ? (await act.call("figure", { id: figure })).image : "";
                add(
                  await prepare(await act.call("mathVariant", { q: base, strategy }), {}, original)
                );
              }),
              children: "\u751F\u6210\u53D8\u5F0F\u8349\u7A3F"
            }
          )
        ] }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("small", { children: "\u8BF7\u5148\u5F55\u5165\u4E00\u9053\u9898\u3002" }) }),
        model,
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("small", { children: "AI \u8BC6\u522B\u3001\u8F6C\u5F55\u548C\u53D8\u5F0F\u4F1A\u53D1\u9001\u6240\u9009\u56FE\u6587\u7ED9\u5F53\u524D\u6A21\u578B\u5E76\u6D88\u8017\u989D\u5EA6\uFF0C\u56FE\u7247\u53EF\u80FD\u4FDD\u5B58\u5728 DSH \u9644\u4EF6\u4E2D\u3002" })
      ] }),
      courseDraft && /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "ex-stack", children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("b", { children: [
          "\u8BFE\u7A0B\u8F6C\u5F55 \xB7 ",
          courseDraft.name
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          "textarea",
          {
            rows: 6,
            value: courseDraft.markdown,
            onChange: (e) => D2({ ...courseDraft, markdown: e.target.value })
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Figure, { image: courseDraft.image, alt: "\u8BFE\u7A0B\u539F\u9875" }),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(CourseMarkdown, { text: courseDraft.markdown }),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "ex-actions", children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
            Btn,
            {
              primary: true,
              disabled: !courseDraft.markdown.trim(),
              onClick: () => act.run(async () => {
                const { markdown, image: image2, name: name2 } = courseDraft;
                await act.call("import", {
                  role: "course",
                  name: name2 + " \xB7 \u56FE\u6587.md",
                  base64: btoa(
                    Array.from(
                      new TextEncoder().encode("![\u539F\u56FE](page.jpg)\n" + markdown),
                      (v) => String.fromCharCode(v)
                    ).join("")
                  ),
                  figures: { "page.jpg": image2 }
                });
                D2(null);
                await refresh();
                Msg("\u56FE\u6587\u8BFE\u7A0B\u5DF2\u4FDD\u5B58");
              }),
              children: "\u53E6\u5B58\u56FE\u6587\u8BFE\u7A0B"
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Btn, { onClick: () => D2(null), children: "\u53D6\u6D88" })
        ] })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "ex-stack", children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { ref: editor, className: "ex-row", children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("h3", { children: rows.length ? "\u6838\u5BF9\u9898\u76EE \xB7 " + (idx + 1) + " / " + rows.length : "\u5F85\u6838\u5BF9" }),
        q && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          Btn,
          {
            onClick: () => {
              R(rows.filter((_, i) => i !== idx));
              I(Math.max(0, idx - 1));
            },
            children: "\u79FB\u9664\u6B64\u9898"
          }
        )
      ] }),
      msg && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("small", { role: "status", children: msg }),
      !q ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "ex-inset", children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { children: mode === "\u753B\u56FE\u51FA\u9898" ? "\u8BBE\u7F6E\u53C2\u6570\uFF0C\u9884\u89C8\u56FE\u5F62\u548C\u89E3\u9898\u6B65\u9AA4\u3002" : mode === "\u53D8\u5F0F" ? "\u9009\u62E9\u539F\u9898\u548C\u53D8\u5F0F\u65B9\u5411\uFF0C\u751F\u6210\u540E\u53EF\u4FEE\u6539\u9898\u76EE\u3002" : "\u9009\u62E9\u539F\u4EF6\u8BC6\u522B\uFF0C\u6216\u624B\u52A8\u5F55\u9898\u3002" }),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("small", { children: "\u6838\u5BF9\u540E\u4F1A\u540C\u65F6\u751F\u6210\u8BD5\u5377\u548C\u8BFE\u7A0B\u7B14\u8BB0\u3002" })
      ] }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "ex-actions ex-math-index", children: rows.map((r, i) => /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
          "button",
          {
            type: "button",
            "aria-current": i === idx,
            onClick: () => {
              I(i);
              if (r.origin && r.page && (r.page !== src.page || r.origin !== src.id))
                act.run(
                  () => open2(
                    state.docs.find((d) => d.id === r.origin),
                    r.page
                  )
                );
            },
            children: [
              i + 1,
              r.confirmed ? " \u2713" : ""
            ]
          },
          i
        )) }),
        (q.uncertain || q.page) && /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("small", { children: [
          q.page ? "\u539F\u5377\u7B2C " + q.page + " \u9875\u3000" : "",
          q.uncertain
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Editor, { q, patch }),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { className: "ex-check", children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
            "input",
            {
              type: "checkbox",
              checked: !!q.confirmed,
              onChange: (e) => R(rows.map((v, i) => i === idx ? { ...v, confirmed: e.target.checked } : v))
            }
          ),
          "\u5DF2\u6838\u5BF9\u672C\u9898\u548C\u914D\u56FE"
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "ex-actions", children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
            "input",
            {
              "aria-label": "\u8BD5\u5377\u540D\u79F0",
              maxLength: 120,
              value: title,
              onChange: (e) => N(e.target.value)
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(Btn, { primary: true, disabled: !count || count > 60, onClick: () => act.run(save), children: [
            "\u5165\u5E93\u5E76\u7EC4\u5377 \xB7 ",
            count,
            " \u9898"
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("small", { children: "\u4E00\u6B21\u6700\u591A\u4FDD\u5B58 60 \u9898\u3002\u672A\u4FDD\u5B58\u8349\u7A3F\u4EC5\u5728\u672C\u9875\u4FDD\u7559\u3002" })
      ] })
    ] })
  ] });
}

// src/client.jsx
var import_react11 = __toESM(require("react"), 1);

// src/bank-panel.jsx
var import_react6 = require("react");

// src/bank.mjs
var defaultDraw = { single: 10, multi: 5, judge: 0, essay: 0 };
function inventory(questions) {
  const counts = { single: 0, multi: 0, judge: 0, essay: 0 };
  for (const q of questions) counts[q.type] = (counts[q.type] ?? 0) + 1;
  return counts;
}
function validPattern(pattern2) {
  if (!pattern2 || Object.keys(pattern2).some((k) => !Object.hasOwn(types, k))) return false;
  const weights = Object.keys(types).map((type) => type === "fill" && !Object.hasOwn(pattern2, type) ? 0 : pattern2[type]);
  return weights.every((n) => Number.isSafeInteger(n) && n >= 0) && Number.isSafeInteger(weights.reduce((a, b) => a + b, 0)) && weights.some((n) => n > 0);
}
function expansionPlan(questions, pattern2, amount) {
  const stock = { fill: 0, ...inventory(questions) };
  const added = inventory([]);
  if (pattern2?.fill != null) added.fill = 0;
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
  const current = { fill: 0, ...inventory(questions) };
  const added = inventory([]);
  if (pattern2?.fill != null) added.fill = 0;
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
var import_jsx_runtime4 = require("react/jsx-runtime");
function Cover({ children, study = false }) {
  return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "ex-cover", children: [
    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("svg", { className: "ex-workbook", "aria-hidden": "true", viewBox: "0 0 245 244", fill: "none", children: [
      /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("g", { stroke: "#92b8ff", opacity: ".38", children: [
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("circle", { cx: "140", cy: "130", r: "108", strokeDasharray: "3 6" }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("circle", { cx: "140", cy: "130", r: "85" }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("path", { d: "M13 153h16m-8-8v16M178 23h12m-6-6v12M199 202h18m-9-9v18", strokeWidth: "2" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("circle", { cx: "39", cy: "72", r: "4", fill: "#68dcdb" }),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("path", { fill: "#ffcb72", d: "m60 24 3 9 9 3-9 3-3 9-3-9-9-3 9-3z" }),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("g", { transform: "rotate(12 133 125)", children: [
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("rect", { x: "74", y: "53", width: "126", height: "161", rx: "11", fill: "#0d224c" }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("rect", { x: "68", y: "46", width: "126", height: "161", rx: "10", fill: "#769dff" }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("rect", { x: "68", y: "42", width: "122", height: "159", rx: "10", fill: "#c3d7ff" }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("rect", { x: "64", y: "37", width: "124", height: "159", rx: "9", fill: "#f9fbff" }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("path", { d: "M79 38v157", stroke: "#c4d5f6" }),
        [60, 85, 110, 135, 160, 180].map((y) => /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("g", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("circle", { cx: "71", cy: y, r: "4", fill: "#6f90ce" }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("path", { d: "M58 " + y + "h13", stroke: "#bcd9ff", strokeWidth: "4", strokeLinecap: "round" })
        ] }, y)),
        study ? /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(import_jsx_runtime4.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("path", { d: "M91 65h53m-53 9h36", stroke: "#254da4", strokeWidth: "5", strokeLinecap: "round" }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("path", { d: "M155 37v33l9-7 9 7V37", fill: "#ffb645" }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("path", { d: "M92 160c-10-30 74-17 74-36 0-21-60 6-60-23", stroke: "#446bc3", strokeWidth: "2.5", strokeDasharray: "4 3" }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("circle", { cx: "92", cy: "160", r: "8", fill: "#43c5ac" }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("circle", { cx: "166", cy: "124", r: "6", fill: "#3866d3" }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("path", { d: "M106 106V83", stroke: "#19407e", strokeWidth: "2.5" }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("path", { d: "M106 83v14l22-8z", fill: "#ef8856" })
        ] }) : /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(import_jsx_runtime4.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("path", { d: "M95 59h68m-68 10h38", stroke: "#254da4", strokeWidth: "5", strokeLinecap: "round" }),
          [93, 121, 149].map((y, i) => /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("g", { transform: "translate(93 " + y + ")", children: [
            /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("rect", { width: "15", height: "15", rx: "4", stroke: "#8ca7d9", strokeWidth: "2" }),
            i < 2 && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("path", { d: "m3 6 5 5L19-3", stroke: "#15937e", strokeWidth: "3.3", strokeLinecap: "round", strokeLinejoin: "round" }),
            /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("path", { d: "M25 3h43m-43 9h31", stroke: "#aec5ed", strokeWidth: "4", strokeLinecap: "round" })
          ] }, y))
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("g", { transform: "translate(209 94) rotate(34)", children: [
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("rect", { width: "19", height: "103", rx: "5", fill: "#f9b349" }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("path", { d: "M4 15v86", stroke: "#ffda82", strokeWidth: "6" }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("path", { d: "M16 15v86", stroke: "#dd8029", strokeWidth: "5" }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("path", { d: "M0 102h19l-9.5 24z", fill: "#ffe7c1" }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("path", { d: "M6 117h7l-3.5 9z", fill: "#192d52" }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("rect", { width: "19", height: "14", rx: "5", fill: "#ff937b" }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("path", { d: "M0 13h19", stroke: "#f9fbff", strokeWidth: "6" })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "ex-cover-copy", children })
  ] });
}
function ReviewLinks({ state, go, due }) {
  const links = [
    ["\u5230\u671F\u590D\u4E60", state.dueIds.length, state.dueIds.length ? due : () => go("\u9519\u9898\u96C6"), "M12 7v5l3 2M4 5v5h5M4 10a8.5 8.5 0 1 1 1 7"],
    ["\u9519\u9898\u96C6", state.mistakes.filter((m) => m.pending).length, () => go("\u9519\u9898\u96C6"), "M6 3h12v18H6zM10 9l4 5m0-5-4 5"],
    ["\u6536\u85CF\u5939", state.bookmarks.length, () => go("\u6536\u85CF\u5939"), "M6 4h12v17l-6-4-6 4z"]
  ];
  return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("aside", { className: "ex-rail", children: [
    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "ex-row", children: [
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("strong", { children: "\u590D\u4E60" }),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("button", { className: "ex-link", type: "button", onClick: () => go("\u77E5\u8BC6\u70B9\u8868\u73B0"), children: "\u77E5\u8BC6\u70B9\u8868\u73B0" })
    ] }),
    links.map(([name2, count, open2, path2]) => /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
      "button",
      {
        type: "button",
        className: "ex-rail-link",
        disabled: name2 === "\u5230\u671F\u590D\u4E60" && !count,
        onClick: open2,
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("svg", { "aria-hidden": "true", viewBox: "0 0 24 24", width: "21", height: "21", stroke: "currentColor", strokeWidth: "1.7", strokeLinecap: "round", strokeLinejoin: "round", fill: "none", children: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("path", { d: path2 }) }),
          name2,
          /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("span", { children: [
            count,
            " \u9898"
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("i", { "aria-hidden": "true", children: "\u203A" })
        ]
      },
      name2
    ))
  ] });
}
function Recent({ state, enter, scores, records, start }) {
  const rows = state.rounds.slice(0, 3);
  return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("section", { className: "ex-recent", children: [
    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "ex-row", children: [
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("h2", { children: rows.length ? "\u6700\u8FD1\u7EC3\u4E60" : "\u6211\u7684\u8BD5\u5377" }),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("button", { type: "button", className: "ex-link", onClick: records, children: "\u8BD5\u5377\u4E0E\u8BB0\u5F55" })
    ] }),
    rows.length ? rows.map((r) => {
      const score = scores.get(r.id);
      return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "ex-history", children: [
        /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("b", { children: r.title }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("small", { children: r.draft ? "\u5DF2\u7B54 " + Object.keys(r.draft.values).length + " / " + r.ids.length + " \u9898" : score.complete ? r.ids.length + " \u9898" : "\u5DF2\u5B8C\u6210 " + score.graded + " / " + r.ids.length + " \u9898" })
        ] }),
        score.complete && /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("strong", { children: [
          score.points,
          " \u5206"
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Btn, { onClick: () => enter(r), children: score.complete ? "\u67E5\u770B\u7ED3\u679C" : r.draft ? "\u7EE7\u7EED\u8003\u8BD5" : r.mode === "exam" ? "\u7EE7\u7EED\u81EA\u8BC4" : "\u7EE7\u7EED\u7EC3\u4E60" })
      ] }, r.id);
    }) : state.papers.slice(0, 3).map((p) => /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "ex-history", children: [
      /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("b", { children: p.title }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("small", { children: [
          p.ids.length,
          " \u9898"
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "ex-actions", children: [
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Btn, { onClick: () => start("start", p.id), children: "\u7EC3\u4E60" }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Btn, { onClick: () => start("exam", p.id), children: "\u8003\u8BD5" })
      ] })
    ] }, p.id)),
    !rows.length && !state.papers.length && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("small", { children: "\u5F00\u8003\u540E\uFF0C\u8BD5\u5377\u4F1A\u81EA\u52A8\u4FDD\u5B58\u5728\u8FD9\u91CC\u3002" })
  ] });
}
function AnswerGrid({ round, qs, current, jump }) {
  const live = current != null;
  return /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "ex-sheet", role: "group", "aria-label": live ? "\u56DE\u770B\u5DF2\u7B54\u9898" : "\u6309\u9898\u53F7\u56DE\u770B\u89E3\u6790", children: round.ids.map((id, i) => {
    const answer = round.answers[id];
    const number = "\u7B2C " + (i + 1) + " \u9898";
    if (i === current || answer?.correct == null) {
      return /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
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
    return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
      "button",
      {
        type: "button",
        title: qs.get(id).stem,
        "aria-label": number + "\uFF0C" + label + "\uFF0C\u67E5\u770B\u89E3\u6790",
        "data-mark": mark,
        onClick: () => jump(i),
        children: [
          i + 1,
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { "aria-hidden": "true", children: icon })
        ]
      },
      id
    );
  }) });
}
function AnswerSheet({ round, qs, score, jump, children }) {
  const weak = round.ids.filter((id) => !round.answers[id].correct || round.answers[id].hints);
  const objective = round.ids.filter((id) => qs.get(id).type !== "essay");
  return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "ex-result-columns", children: [
    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "ex-stack", children: [
      /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "ex-row", children: [
        /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("small", { children: round.title }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("h2", { children: ["exam", "start"].includes(round.mode) ? "\u6574\u5377\u5F97\u5206" : "\u672C\u8F6E\u5F97\u5206" }),
          !round.lesson && /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("small", { children: [
            objective.length > 0 && "\u5BA2\u89C2\u9898\u7B54\u5BF9 " + objective.filter((id) => round.answers[id].correct).length + " / " + objective.length,
            objective.length < round.ids.length && "\u3000\u81EA\u8BC4\u9898 " + (round.ids.length - objective.length) + " \u9053"
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "ex-grade", children: [
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("b", { children: score.points }),
          " / 100 \u5206"
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "ex-row", children: [
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("strong", { children: weak.length ? weak.length + " \u9898\u503C\u5F97\u56DE\u770B" : "\u5168\u90E8\u72EC\u7ACB\u7B54\u5BF9" }),
        weak.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Btn, { onClick: () => jump(round.ids.indexOf(weak[0])), children: "\u56DE\u770B\u8584\u5F31\u9898" })
      ] }),
      children
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("section", { className: "ex-card-pane", children: [
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("h3", { children: "\u7B54\u9898\u5361" }),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(AnswerGrid, { round, qs, jump })
    ] })
  ] });
}

// src/practice.jsx
var import_react5 = require("react");

// src/exam-session.jsx
var import_react3 = require("react");
var import_jsx_runtime5 = require("react/jsx-runtime");
function ExamSession({ round, position, move, act, exitRef, finishExam, children }) {
  const [draft, setDraft] = (0, import_react3.useState)(round.draft);
  const [status, setStatus] = (0, import_react3.useState)("");
  const latest = (0, import_react3.useRef)(draft);
  const saved = (0, import_react3.useRef)(draft);
  const revision = (0, import_react3.useRef)(draft.revision);
  const pending = (0, import_react3.useRef)(null);
  const dialog = (0, import_react3.useRef)(null);
  const photos = (0, import_react3.useRef)({});
  const scroll = (0, import_react3.useRef)(0);
  const id = round.ids[position];
  const missing = round.ids.filter((q) => !Object.hasOwn(draft.values, q));
  const answered = round.ids.length - missing.length;
  async function flush() {
    if (!pending.current && saved.current !== latest.current) {
      pending.current = (async () => {
        while (saved.current !== latest.current) {
          const snapshot = latest.current;
          const result = await act.call("saveExam", { ...snapshot, round: round.id, revision: revision.current });
          revision.current = result.revision;
          saved.current = snapshot;
        }
        setStatus("");
      })().finally(() => {
        pending.current = null;
      });
    }
    await pending.current;
    return revision.current;
  }
  (0, import_react3.useImperativeHandle)(exitRef, () => flush);
  function update(values, index) {
    latest.current = { values, position: index };
    setDraft(latest.current);
    setStatus("\u4FDD\u5B58\u4E2D\u2026");
    flush().catch((e) => setStatus("\u672A\u4FDD\u5B58 \xB7 " + e.message));
  }
  function change(value) {
    const values = { ...latest.current.values };
    if (typeof value === "string" ? value.trim() : value.length) values[id] = value;
    else delete values[id];
    update(values, position);
  }
  function jump(index) {
    if (index === position) return;
    update(latest.current.values, index);
    move(index);
  }
  function confirm() {
    dialog.current.close();
    act.run(async () => {
      const rev = await flush();
      await act.call("handIn", { round: round.id, revision: rev, allowBlanks: missing.length > 0 });
      await finishExam();
    });
  }
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(import_jsx_runtime5.Fragment, { children: [
    children({
      answered,
      values: draft.values,
      change,
      jump,
      missing,
      photos,
      status,
      scroll,
      check: () => dialog.current.showModal()
    }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("dialog", { className: "ex-hand-in", ref: dialog, "aria-label": "\u4EA4\u5377\u786E\u8BA4", children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("h3", { children: "\u786E\u8BA4\u4EA4\u5377\uFF1F" }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("p", { children: [
        "\u5DF2\u7B54 ",
        answered,
        " \u9898",
        missing.length ? "\uFF0C\u8FD8\u6709 " + missing.length + " \u9898\u672A\u7B54\uFF0C\u672A\u7B54\u6309 0 \u5206\u8BA1\u5165\u9519\u9898\u96C6\u3002" : "\uFF0C\u5168\u90E8\u5B8C\u6210\u3002",
        "\u4EA4\u5377\u540E\u65E0\u6CD5\u6539\u7B54\u3002"
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "ex-actions", children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Btn, { onClick: () => dialog.current.close(), children: "\u7EE7\u7EED\u68C0\u67E5" }),
        missing.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Btn, { onClick: () => {
          dialog.current.close();
          jump(round.ids.indexOf(missing[0]));
        }, children: "\u53BB\u8865\u7B54" }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Btn, { primary: true, onClick: confirm, children: "\u786E\u8BA4\u4EA4\u5377" })
      ] })
    ] })
  ] });
}
function ExamCard({ exam, round, position, qs }) {
  const grid = (0, import_react3.useRef)(null);
  (0, import_react3.useEffect)(() => {
    const el = grid.current;
    el.scrollTop = exam.scroll.current;
    function reveal() {
      const item = el.children[position];
      const y = item.getBoundingClientRect().top - el.getBoundingClientRect().top;
      if (y < 0 || y + item.offsetHeight > el.clientHeight)
        el.scrollTop += y - (el.clientHeight - item.offsetHeight) / 2;
    }
    const observer = new ResizeObserver(reveal);
    observer.observe(el);
    reveal();
    return () => observer.disconnect();
  }, [position]);
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("aside", { className: "ex-live-sheet ex-card-pane ex-exam-card", "aria-label": "\u8003\u8BD5\u7B54\u9898\u5361", children: [
    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "ex-desk-tools", children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("h3", { children: "\u7B54\u9898\u5361" }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("small", { "aria-live": "polite", children: [
        "\u5DF2\u7B54 ",
        exam.answered,
        "\u3000\u672A\u7B54 ",
        exam.missing.length
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "ex-sheet", ref: grid, onScroll: (e) => {
      exam.scroll.current = e.currentTarget.scrollTop;
    }, role: "group", "aria-label": "\u9009\u62E9\u9898\u53F7", children: round.ids.map((id, i) => {
      const value = exam.values[id];
      const q = qs.get(id);
      const label = !value ? "\u672A\u7B54" : !Array.isArray(value) ? "\u5DF2\u7B54" : q.type === "judge" ? q.options[value[0]] : [...value].sort((a, b) => a - b).map((j) => String.fromCharCode(65 + j)).join("");
      return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
        "button",
        {
          type: "button",
          "aria-current": i === position ? "step" : void 0,
          "aria-label": "\u7B2C " + (i + 1) + " \u9898\uFF0C" + (Array.isArray(value) ? "\u5DF2\u9009 " : "") + label,
          title: q.stem + (value ? " \xB7 " + label : " \xB7 \u672A\u7B54"),
          "data-filled": !!value,
          onClick: () => exam.jump(i),
          children: [
            i + 1,
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { children: label })
          ]
        },
        id
      );
    }) }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "ex-desk-tools", children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("small", { role: "status", children: exam.status || "\u4EA4\u5377\u540E\u67E5\u770B\u7B54\u6848\u4E0E\u89E3\u6790" }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Btn, { primary: true, onClick: exam.check, children: "\u4EA4\u5377" })
    ] })
  ] });
}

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
    key ? "\u9898\u76EE\u91CC\u7684\u300C" + key[0] + "\u300D\u9650\u5B9A\u4E86\u4EC0\u4E48\uFF1F\u6362\u4E2A\u8BF4\u6CD5\u590D\u8FF0\u4E00\u904D\u3002" : q.figure ? "\u5148\u770B\u56FE\u4E2D\u6807\u6CE8\u3002\u54EA\u4E9B\u662F\u5DF2\u77E5\u6761\u4EF6\uFF0C\u54EA\u4E9B\u91CF\u9700\u8981\u63A8\u5BFC\uFF1F" : "\u9898\u76EE\u7ED9\u4E86\u54EA\u4E9B\u6761\u4EF6\uFF0C\u6700\u540E\u8981\u6C42\u4F60\u5224\u65AD\u4EC0\u4E48\uFF1F",
    "\u56DE\u60F3\u300C" + q.topic + "\u300D\u7684\u89C4\u5219\u3002\u9898\u5E72\u4E2D\u7684\u54EA\u4E2A\u6761\u4EF6\u51B3\u5B9A\u4E86\u80FD\u5426\u5E94\u7528\u8FD9\u6761\u89C4\u5219\uFF1F",
    {
      multi: "\u9010\u9879\u72EC\u7ACB\u627E\u4F9D\u636E\u3002\u5269\u4E0B\u7684\u9009\u9879\u91CC\uFF0C\u8FD8\u6709\u54EA\u4E00\u9879\u4E5F\u6EE1\u8DB3\u6761\u4EF6\uFF1F",
      single: "\u6BD4\u8F83\u6700\u96BE\u533A\u5206\u7684\u4E24\u9879\u3002\u54EA\u4E00\u9879\u9700\u8981\u989D\u5916\u5047\u8BBE\u624D\u80FD\u6210\u7ACB\uFF1F",
      judge: "\u80FD\u4E0D\u80FD\u627E\u5230\u4E00\u4E2A\u6EE1\u8DB3\u5DF2\u77E5\u6761\u4EF6\u3001\u5374\u4E0D\u7B26\u5408\u8FD9\u53E5\u8BDD\u7684\u53CD\u4F8B\uFF1F",
      fill: "\u5148\u5217\u51FA\u7B49\u5F0F\uFF0C\u68C0\u67E5\u7B26\u53F7\u3001\u5355\u4F4D\u548C\u5316\u7B80\u7ED3\u679C\u3002",
      essay: "\u628A\u7ED3\u8BBA\u3001\u7406\u7531\u548C\u9898\u76EE\u4E2D\u7684\u4E8B\u5B9E\u8FDE\u8D77\u6765\u3002\u6BCF\u4E00\u6B65\u90FD\u80FD\u8BF4\u51FA\u4F9D\u636E\u5417\uFF1F"
    }[q.type]
  ];
}

// src/learning-map.jsx
var import_react4 = require("react");
var import_jsx_runtime6 = require("react/jsx-runtime");
var TIERS = [
  ["primary", "\u5C0F\u5B66 / \u542F\u8499\uFF08\u6545\u4E8B\u4E0E\u62DF\u4EBA\uFF09"],
  ["secondary", "\u521D\u9AD8\u4E2D / \u5E94\u8BD5\uFF08\u7C7B\u6BD4\u4E0E\u53E3\u8BC0\uFF09"],
  ["adult", "\u5927\u5B66 / \u804C\u573A / \u8003\u8BC1\uFF08\u6848\u4F8B\u4E0E\u539F\u7406\uFF09"]
];
function ProfileBar({ profile, act, refresh }) {
  const [tier, setTier] = (0, import_react4.useState)(profile?.tier || "adult");
  const [note, setNote] = (0, import_react4.useState)(profile?.note || "");
  const [savedHint, setSavedHint] = (0, import_react4.useState)(false);
  const dirty = tier !== (profile?.tier || "adult") || note.trim() !== (profile?.note || "");
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "ex-profile-bar", children: [
    /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "ex-row", children: [
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("strong", { children: "\u5B66\u5458\u753B\u50CF\u4E0E\u8BB2\u89E3\u98CE\u683C" }),
      savedHint && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("small", { children: "\u5DF2\u4FDD\u5B58" })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "ex-profile-fields", children: [
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
        "select",
        {
          "aria-label": "\u5B66\u5458\u6863\u4F4D",
          value: tier,
          onChange: (e) => {
            setTier(e.target.value);
            setSavedHint(false);
          },
          children: TIERS.map(([key, label]) => /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("option", { value: key, children: label }, key))
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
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
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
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
var styles2 = { primary: "\u8BB2\u6545\u4E8B", secondary: "\u6253\u6BD4\u65B9", adult: "\u4E3E\u6848\u4F8B" };
function VersionTools({ result, pending, load, cancel }) {
  const [expanded, show] = (0, import_react4.useState)(false);
  const button = (0, import_react4.useRef)(null);
  const versions = result?.versions ?? [];
  const current = versions.find((v) => v.id === result?.versionId);
  const generate = (inside) => /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(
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
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("svg", { "aria-hidden": "true", viewBox: "0 0 20 20", width: "16", height: "16", fill: "none", stroke: "currentColor", strokeWidth: "1.7", strokeLinecap: "round", strokeLinejoin: "round", children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("path", { d: "M3 9a7 7 0 1 1 1 5M3 3v6h6" }) }),
        "\u91CD\u65B0\u751F\u6210"
      ]
    }
  );
  if (pending) return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "ex-actions", children: [
    /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { role: "status", children: pending.generate ? "AI \u751F\u6210\u4E2D\u2026" : "\u8BFB\u53D6\u4E2D\u2026" }),
    /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("button", { type: "button", className: "ex-link", onClick: cancel, children: "\u53D6\u6D88" })
  ] });
  if (!current) return null;
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "ex-version-tools", onBlur: (e) => {
    if (!e.currentTarget.contains(e.relatedTarget)) show(false);
  }, onKeyDown: (e) => {
    if (e.key === "Escape") {
      show(false);
      button.current?.focus();
    }
  }, children: [
    /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(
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
          /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("span", { children: [
            "\u7B2C ",
            current.number,
            " \u7248"
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { children: "\u66F4\u591A" }),
          " ",
          expanded ? "\u25B4" : "\u25BE"
        ]
      }
    ),
    generate(false),
    expanded && /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "ex-version-list", role: "group", "aria-label": "\u8BB2\u89E3\u5386\u53F2", children: [
      generate(true),
      versions.length > 1 && versions.map((v) => /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(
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
            /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("span", { children: [
              "\u7B2C ",
              v.number,
              " \u7248",
              v.id === current.id && " \u2713"
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("small", { children: v.createdAt ? new Date(v.createdAt).toLocaleString("zh-CN", { hour12: false }) : "\u5347\u7EA7\u524D\u4FDD\u5B58" }),
            /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("small", { children: v.summary })
          ]
        },
        v.id
      ))
    ] })
  ] });
}
function TopicExplainer({ topic, questionId, sourceKeys, profile, act, compact = false, practice, heading, children, canExplain = true, positionKey }) {
  const [open2, setOpen] = (0, import_react4.useState)(false);
  const [result, setResult] = (0, import_react4.useState)(null);
  const [pending, setPending] = (0, import_react4.useState)(null);
  const [failure, setFailure] = (0, import_react4.useState)(null);
  const request = (0, import_react4.useRef)(null);
  const lessonPanel = (0, import_react4.useRef)(null);
  const original = (0, import_react4.useRef)(null);
  const explanation = (0, import_react4.useRef)(null);
  const tier = result?.tier ?? profile?.tier ?? "adult";
  const current = result?.versions.find((v) => v.id === result.versionId);
  (0, import_react4.useEffect)(() => () => request.current?.abort(), []);
  (0, import_react4.useLayoutEffect)(() => {
    if (positionKey && original.current)
      original.current.scrollTop = Number(sessionStorage.getItem(positionKey)) || 0;
  }, [positionKey]);
  (0, import_react4.useLayoutEffect)(() => {
    if (explanation.current) explanation.current.scrollTop = 0;
  }, [result?.versionId]);
  (0, import_react4.useLayoutEffect)(() => {
    const lesson2 = lessonPanel.current;
    if (!compact || !open2 || !lesson2) return;
    const pane = lesson2.closest(".ex-feedback");
    if (pane && pane.scrollHeight > pane.clientHeight) {
      const bounds = pane.getBoundingClientRect();
      const top = lesson2.getBoundingClientRect().top;
      if (top >= bounds.top && bounds.bottom - top >= Math.min(lesson2.offsetHeight, 280)) return;
    }
    lesson2.scrollIntoView({ block: "start" });
  }, [compact, open2, result?.versionId]);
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
  const toggle = canExplain && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Btn, { "aria-expanded": open2, onClick: () => {
    if (open2) cancel();
    else if (!result) load();
    setOpen(!open2);
  }, children: compact ? open2 ? "\u6536\u8D77\u8BB2\u89E3" : "\u6362\u4E2A\u65B9\u5F0F\u8BB2" : open2 ? /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(import_jsx_runtime6.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "ex-side-close", children: "\u6536\u8D77\u8BB2\u89E3" }),
    /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "ex-show-source", children: "\u770B\u8BFE\u7A0B\u539F\u6587" })
  ] }) : "AI \u901A\u4FD7\u8BB2\u89E3" });
  const lesson = /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("section", { ref: lessonPanel, className: "ex-explainer-body", "aria-label": "AI \u8BB2\u89E3", hidden: !open2, children: [
    /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "ex-lesson-tools", children: [
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("strong", { children: "AI \u8BB2\u89E3" }),
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(VersionTools, { result, pending, load, cancel }),
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "ex-switch", role: "group", "aria-label": "\u672C\u6B21\u8BB2\u89E3\u98CE\u683C", children: TIERS.map(([key, label]) => /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
        "button",
        {
          type: "button",
          "aria-pressed": tier === key,
          disabled: !!pending,
          title: label,
          onClick: () => {
            if (tier !== key) load({ target: key });
          },
          children: styles2[key]
        },
        key
      )) }),
      failure && /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "ex-explain-error", role: "alert", children: [
        /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("span", { children: [
          failure.message,
          result && " \xB7 \u5DF2\u4FDD\u7559\u539F\u8BB2\u89E3"
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("button", { type: "button", className: "ex-link", onClick: () => load(failure.retry), children: "\u91CD\u8BD5" })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "ex-lesson-text", ref: explanation, children: [
      (current?.sourceChanged || current?.noteChanged) && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("small", { className: "ex-old-version", children: [current.sourceChanged && "\u57FA\u4E8E\u65E7\u8D44\u6599", current.noteChanged && "\u8BB2\u89E3\u8981\u6C42\u5DF2\u53D8\u66F4"].filter(Boolean).join(" \xB7 ") }),
      result && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(CourseMarkdown, { text: result.content })
    ] })
  ] });
  if (compact) return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "ex-explainer", children: [
    toggle,
    open2 && lesson
  ] });
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(import_jsx_runtime6.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "ex-reading-head", children: [
      heading,
      /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "ex-actions", children: [
        toggle,
        practice
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "ex-panes", "data-compare": open2, children: [
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
        "section",
        {
          className: "ex-original",
          "aria-label": "\u77E5\u8BC6\u70B9\u539F\u6587",
          ref: original,
          onScroll: (e) => sessionStorage.setItem(positionKey, String(e.currentTarget.scrollTop)),
          children
        }
      ),
      (open2 || result) && lesson
    ] })
  ] });
}
function mastery(stat) {
  if (!stat?.practiced) return { state: "idle", icon: "\u25CB", label: "\u672A\u7EC3\u5BA2\u89C2\u9898" };
  return stat.independent / stat.practiced >= 0.8 ? { state: "good", icon: "\u2713", label: "\u5DF2\u638C\u63E1" } : { state: "warn", icon: "\u25D0", label: "\u5F85\u5DE9\u56FA" };
}
function Reading({ docs, keys, quote }) {
  const sources = (0, import_react4.useMemo)(() => {
    const pages = /* @__PURE__ */ new Map();
    return keys.flatMap((key) => {
      const [version2, index] = key.split("#").map(Number);
      const doc = docs.find((d) => d.version === version2 && d.role === "course");
      if (!doc) return [];
      if (!pages.has(version2)) pages.set(version2, sections(doc.markdown));
      const section = pages.get(version2)[index - 1];
      return section ? [{ ...section, name: doc.name, key }] : [];
    });
  }, [docs, keys]);
  if (!sources.length) return /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "ex-reading", children: quote ? /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(import_jsx_runtime6.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("h3", { children: "\u51FA\u9898\u4F9D\u636E" }),
    /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(CourseMarkdown, { text: quote })
  ] }) : /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("small", { children: "\u6CA1\u6709\u627E\u5230\u8FD9\u4E2A\u77E5\u8BC6\u70B9\u5BF9\u5E94\u7684\u539F\u6587\u6BB5\u843D\u3002" }) });
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "ex-reading", children: [
    /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("h3", { children: "\u8BFE\u7A0B\u539F\u6587" }),
    sources.map((s) => /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { children: [
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(CourseMarkdown, { text: s.text }),
      /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("small", { children: [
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
  const [selected, select] = (0, import_react4.useState)(() => localStorage.getItem(memory));
  const current = points.find((p) => p.key === selected) ?? points[0];
  const unit = units[current.unit];
  const [expanded, expand] = (0, import_react4.useState)(current.unit);
  const [directory, showDirectory] = (0, import_react4.useState)(false);
  const [folded, fold] = (0, import_react4.useState)(false);
  const [search, setSearch] = (0, import_react4.useState)("");
  const tree = (0, import_react4.useRef)(null);
  const reader = (0, import_react4.useRef)(null);
  const query = search.trim().toLowerCase();
  const position = points.indexOf(current);
  const mastered = units.reduce((n, u) => n + u.mastered, 0);
  const ratio = Math.round(100 * mastered / points.length);
  const { topic, stat, badge } = current;
  const unfinished = state.rounds.find((r) => r.mode === "topicPractice" && r.lesson?.topic === topic && r.ids.some((id) => r.answers[id]?.correct == null));
  const count = stat?.rows.length ?? 0;
  (0, import_react4.useEffect)(() => {
    if (reader.current) reader.current.scrollTop = 0;
  }, [current.key]);
  (0, import_react4.useEffect)(() => {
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
  const exercise = count ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Btn, { primary: true, onClick: () => {
    localStorage.setItem(memory, current.key);
    practice(topic);
  }, children: unfinished ? "\u7EE7\u7EED\u5FAE\u7EC3" : "\u968F\u5802\u5FAE\u7EC3 \xB7 " + Math.min(count, 3) + " \u9898" }) : /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Btn, { onClick: bank, children: "\u53BB\u9898\u5E93\u8865\u9898" });
  const matches = units.map((u) => !query || u.title.toLowerCase().includes(query) ? u.points : u.points.filter((p) => p.topic.toLowerCase().includes(query)));
  const reading = /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Reading, { docs: state.docs, keys: current.sourceKeys, quote: stat?.rows[0]?.quote });
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "ex-atlas", "data-directory": directory, "data-folded": folded, children: [
    /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("aside", { className: "ex-course-index", "aria-label": "\u77E5\u8BC6\u70B9\u76EE\u5F55", children: [
      /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "ex-index-head", children: [
        /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "ex-row", children: [
          /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("strong", { children: mapped ? "\u8BFE\u7A0B\u76EE\u5F55" : "\u9898\u5E93\u8003\u70B9" }),
          /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("button", { type: "button", className: "ex-link ex-mobile-directory", onClick: () => {
            showDirectory(false);
            requestAnimationFrame(() => reader.current?.focus({ preventScroll: true }));
          }, children: "\u8FD4\u56DE\u9605\u8BFB" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "ex-row", title: "\u5DF2\u7EC3\u5BA2\u89C2\u9898\u4E2D\u81F3\u5C11 80% \u6700\u8FD1\u4E00\u6B21\u72EC\u7ACB\u7B54\u5BF9\uFF0C\u8BB0\u4E3A\u5DF2\u638C\u63E1", children: [
          /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("small", { children: [
            "\u5DF2\u638C\u63E1 ",
            mastered,
            " / ",
            points.length
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("small", { children: [
            ratio,
            "%"
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "ex-progress-track", role: "progressbar", "aria-label": "\u8BFE\u7A0B\u638C\u63E1\u8FDB\u5EA6", "aria-valuenow": ratio, "aria-valuemin": 0, "aria-valuemax": 100, children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "ex-progress-fill", style: { width: ratio + "%" } }) }),
        points.length > 5 && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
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
      /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "ex-index-scroll", ref: tree, children: [
        units.map((u, i) => {
          if (!matches[i].length) return null;
          const open2 = !mapped || !!query || expanded === i;
          return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { children: [
            mapped && /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(
              "button",
              {
                type: "button",
                className: "ex-chapter",
                title: u.summary,
                "aria-expanded": open2,
                disabled: !!query,
                onClick: () => expand(open2 ? -1 : i),
                children: [
                  /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { "aria-hidden": "true", children: open2 ? "\u2304" : "\u203A" }),
                  u.title,
                  /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("small", { "aria-label": "\u5DF2\u638C\u63E1 " + u.mastered + " \u4E2A\uFF0C\u5171 " + u.points.length + " \u4E2A", children: [
                    u.mastered,
                    " / ",
                    u.points.length
                  ] })
                ]
              }
            ),
            open2 && matches[i].map((point) => /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(
              "button",
              {
                type: "button",
                className: "ex-node",
                "aria-current": point === current ? "step" : void 0,
                onClick: () => choose(point),
                children: [
                  /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "ex-node-dot", "data-level": point.badge.state, "aria-label": point.badge.label, children: point.badge.icon }),
                  point.topic
                ]
              },
              point.key
            ))
          ] }, i);
        }),
        !matches.some((rows) => rows.length) && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("small", { role: "status", children: "\u6CA1\u6709\u5339\u914D\u7684\u77E5\u8BC6\u70B9" })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("section", { className: "ex-reader", ref: reader, "aria-label": "\u77E5\u8BC6\u70B9\u9605\u8BFB", tabIndex: -1, children: [
      /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "ex-route", children: [
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("button", { type: "button", className: "ex-link ex-mobile-directory", onClick: () => {
          expand(current.unit);
          setSearch("");
          showDirectory(true);
          requestAnimationFrame(() => tree.current?.querySelector("[aria-current]")?.focus({ preventScroll: true }));
        }, children: "\u2630 \u76EE\u5F55" }),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(
          "button",
          {
            type: "button",
            className: "ex-link ex-directory-toggle",
            "aria-expanded": !folded,
            onClick: () => fold(!folded),
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("svg", { viewBox: "0 0 20 20", width: "17", height: "17", "aria-hidden": "true", stroke: "currentColor", strokeWidth: "1.6", fill: "none", children: [
                /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("rect", { x: "2", y: "3", width: "16", height: "14", rx: "2" }),
                /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("path", { d: "M7 3v14" })
              ] }),
              folded ? "\u5C55\u5F00\u76EE\u5F55" : "\u6536\u8D77\u76EE\u5F55"
            ]
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("small", { title: unit.summary, children: unit.title }),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "ex-actions", children: [
          /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Btn, { disabled: !position, "aria-label": "\u4E0A\u4E00\u4E2A\u77E5\u8BC6\u70B9", onClick: () => choose(points[position - 1]), children: "\u2039" }),
          /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("small", { children: [
            position + 1,
            " / ",
            points.length
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Btn, { disabled: position + 1 === points.length, "aria-label": "\u4E0B\u4E00\u4E2A\u77E5\u8BC6\u70B9", onClick: () => choose(points[position + 1]), children: "\u203A" })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(
        TopicExplainer,
        {
          positionKey: memory + current.key + JSON.stringify(current.sourceKeys),
          topic,
          sourceKeys: current.sourceKeys,
          profile: state.profile,
          canExplain: state.docs.some((d) => d.role === "course" && d.markdown.trim()),
          act,
          practice: exercise,
          heading: /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "ex-reading-title", "aria-live": "polite", children: [
            /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("h2", { children: topic }),
            /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("small", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("span", { "data-level": badge.state, children: [
                badge.icon,
                " ",
                badge.label
              ] }),
              !!stat?.practiced && /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("span", { children: [
                "\u72EC\u7ACB\u7B54\u5BF9 ",
                stat.independent,
                " / ",
                stat.practiced,
                " \u9053\u5BA2\u89C2\u9898"
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { children: count ? "\u9898\u5E93 " + count + " \u9898" : "\u6682\u65E0\u5BF9\u5E94\u9898\u76EE" })
            ] })
          ] }),
          children: [
            current.summary && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("p", { className: "ex-synopsis", children: current.summary }),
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
  const [settings, toggle] = (0, import_react4.useState)(false);
  const units = (0, import_react4.useMemo)(() => {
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
  const generate = /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Btn, { primary: !ready, onClick: () => act.run(async () => {
    await act.call("generateMap", { force: !!map });
    await refresh();
    toggle(false);
  }), children: map ? "\u91CD\u65B0\u751F\u6210\u5730\u56FE" : "AI \u751F\u6210\u5B66\u4E60\u5730\u56FE" });
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(import_jsx_runtime6.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "ex-study-top", children: [
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "ex-switch", role: "group", "aria-label": "\u5B66\u4E60\u65B9\u5F0F", children: ["\u5B66\u4E60\u5730\u56FE", "\u4ECA\u65E5\u4E13\u9879"].map((name2) => /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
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
      hasCourse && ready && view === "\u5B66\u4E60\u5730\u56FE" && /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("button", { type: "button", className: "ex-link", "aria-expanded": settings, onClick: () => toggle(!settings), children: [
        settings ? "\u6536\u8D77\u8BBE\u7F6E" : map ? "\u5730\u56FE\u8BBE\u7F6E" : "\u751F\u6210\u5B66\u4E60\u5730\u56FE",
        " ",
        settings ? "\u2303" : "\u2304"
      ] })
    ] }),
    view === "\u4ECA\u65E5\u4E13\u9879" ? children : /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(import_jsx_runtime6.Fragment, { children: [
      settings && /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "ex-map-settings ex-actions", children: [
        model,
        generate
      ] }),
      ready ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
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
      ) : /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("section", { className: "ex-box ex-stack", children: [
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("h2", { children: hasCourse ? "\u6574\u7406\u8BFE\u7A0B\u77E5\u8BC6\u70B9" : "\u5148\u5BFC\u5165\u8BFE\u7A0B\u8D44\u6599" }),
        hasCourse ? /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "ex-actions", children: [
          model,
          generate
        ] }) : /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Btn, { primary: true, onClick: onImport, children: "\u53BB\u5BFC\u5165\u8BFE\u7A0B\u8D44\u6599" })
      ] })
    ] })
  ] });
}

// src/practice.jsx
var import_jsx_runtime7 = require("react/jsx-runtime");
function Source({ q, source = q?.source, act }) {
  const regionId = (0, import_react5.useId)();
  const [section, setSection] = (0, import_react5.useState)(null);
  const [open2, setOpen] = (0, import_react5.useState)(false);
  function toggle() {
    if (section) {
      setOpen(!open2);
      return;
    }
    act.run(async () => {
      const data = await act.call("source", { version: source.version, index: source.index });
      setSection(data.section ?? { title: source.title, text: q?.quote || "\u627E\u4E0D\u5230\u8BE5\u6BB5\u539F\u6587" });
      setOpen(true);
    });
  }
  return /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "ex-source", children: [
    /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("button", { className: "ex-source-toggle", type: "button", "aria-expanded": open2, "aria-controls": regionId, onClick: toggle, children: [
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { children: open2 ? "\u6536\u8D77\u4F9D\u636E" : "\u67E5\u770B\u8BFE\u7A0B\u4F9D\u636E" }),
      /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("span", { className: "ex-source-location", children: [
        source.name,
        " \xB7 \xA7",
        source.index
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { id: regionId, hidden: !open2, children: open2 && /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "ex-source-reading", children: [
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("h4", { children: section.title || source.title }),
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(CourseMarkdown, { text: section.text || q?.quote })
    ] }) })
  ] });
}
function FollowUp({ q, round, act }) {
  const id = (0, import_react5.useId)();
  const input = (0, import_react5.useRef)(null);
  const latest = (0, import_react5.useRef)(null);
  const [open2, setOpen] = (0, import_react5.useState)(false);
  const [turns, setTurns] = (0, import_react5.useState)(null);
  const [draft, setDraft] = (0, import_react5.useState)("");
  const [pending, setPending] = (0, import_react5.useState)(false);
  const [error, setError] = (0, import_react5.useState)("");
  (0, import_react5.useEffect)(() => {
    if (!open2 || !turns || pending || error) return;
    if (turns.length) latest.current?.scrollIntoView({ block: "nearest" });
    else input.current?.focus();
  }, [open2, turns, pending, error]);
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
  return /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "ex-follow", children: [
    /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Btn, { "aria-expanded": open2, "aria-controls": id, onClick: () => {
      if (!open2 && !pending) load();
      setOpen(!open2);
    }, children: open2 ? "\u6536\u8D77\u8FFD\u95EE" : "\u8FFD\u95EE AI" }),
    /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { id, hidden: !open2, children: open2 && /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "ex-follow-body ex-stack", children: [
      q.figure && /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("small", { children: "\u8FFD\u95EE\u4F1A\u968F\u9898\u76EE\u53D1\u9001\u914D\u56FE\uFF0C\u56FE\u7247\u53EF\u80FD\u4FDD\u5B58\u5728 DSH \u9644\u4EF6\u4E2D\u3002" }),
      turns?.map((item, index) => /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "ex-turn", ref: index === turns.length - 1 ? latest : null, children: [
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { className: "ex-prompt", children: item.message }),
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(CourseMarkdown, { text: item.content }),
        item.citations.map((source) => /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Source, { source, act }, source.version + "#" + source.index))
      ] }, item.turn)),
      error && /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { role: "alert", className: "ex-actions", children: [
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { children: error }),
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Btn, { onClick: load, children: "\u5237\u65B0\u5BF9\u8BDD" })
      ] }),
      turns && /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Btn, { disabled: pending, onClick: () => send("\u8BF7\u6309\u8BFB\u9898\u3001\u63D0\u53D6\u5DF2\u77E5\u6761\u4EF6\u3001\u9010\u6B65\u63A8\u7406\u3001\u68C0\u9A8C\u7ED3\u8BBA\u56DB\u6B65\u62C6\u89E3\u672C\u9898\u3002\u6307\u51FA\u6700\u5BB9\u6613\u8BEF\u8BFB\u7684\u9650\u5236\u8BCD\uFF0C\u7ED3\u5408\u6211\u7684\u4F5C\u7B54\u89E3\u91CA\u5361\u70B9\uFF0C\u6700\u540E\u7ED9\u4E00\u53E5\u4E0B\u6B21\u53EF\u7528\u7684\u81EA\u95EE\u3002"), children: "AI \u5206\u6B65\u62C6\u9898" }),
      turns && /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Btn, { disabled: pending, onClick: () => send("\u6362\u4E00\u79CD\u89E3\u6CD5\uFF0C\u8BF4\u660E\u5404\u6B65\u4F9D\u636E\uFF0C\u5E76\u9A8C\u8BC1\u7ED3\u679C\u3002\u5982\u679C\u6CA1\u6709\u5176\u4ED6\u9002\u5408\u7684\u89E3\u6CD5\uFF0C\u8BF7\u8BF4\u660E\u539F\u56E0\u3002"), children: "\u6362\u79CD\u89E3\u6CD5" }),
      turns && /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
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
      /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "ex-actions", role: "status", children: [
        pending && /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("small", { children: turns && draft.trim() ? "\u6B63\u5728\u67E5\u9605\u8BFE\u7A0B\u5E76\u56DE\u7B54\u2026" : "\u6B63\u5728\u8BFB\u53D6\u5BF9\u8BDD\u2026" }),
        turns && /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Btn, { primary: true, disabled: pending || !draft.trim(), onClick: () => send(), children: "\u53D1\u9001" })
      ] })
    ] }) })
  ] });
}
var letters2 = (items) => typeof items === "string" ? items : items.map((i) => String.fromCharCode(65 + i)).join("\u3001");
function LiveSheet({ round, qs, position }) {
  const [preview, setPreview] = (0, import_react5.useState)(null);
  const pane = (0, import_react5.useRef)(null);
  const lastPreview = (0, import_react5.useRef)(null);
  const question = preview == null ? null : qs.get(round.ids[preview]);
  (0, import_react5.useEffect)(() => {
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
  return /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("aside", { ref: pane, className: "ex-live-sheet ex-card-pane", "aria-label": "\u672C\u8F6E\u7B54\u9898\u5361", children: question ? /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)(import_jsx_runtime7.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "ex-desk-tools", children: [
      /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("h3", { children: [
        "\u56DE\u770B\u7B2C ",
        preview + 1,
        " \u9898"
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("button", { type: "button", className: "ex-link", onClick: () => setPreview(null), children: "\u8FD4\u56DE\u7B54\u9898\u5361" })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("strong", { children: /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(MathText, { children: question.stem }) }),
    /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Figure, { id: question.figure }),
    question.reference ? /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)(import_jsx_runtime7.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("small", { children: [
        "\u4F60\u7684\u7B54\u6848\u3000",
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(MathText, { children: round.answers[question.id].value })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("p", { children: [
        "\u53C2\u8003\u7B54\u6848\u3000",
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(MathText, { children: question.reference })
      ] })
    ] }) : /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)(import_jsx_runtime7.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("small", { children: [
        "\u4F60\u7684\u7B54\u6848\u3000",
        letters2(round.answers[question.id].value)
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("p", { children: [
        "\u6B63\u786E\u7B54\u6848\u3000",
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(MathText, { children: question.answer.map((i) => String.fromCharCode(65 + i) + " \xB7 " + question.options[i]).join("\u3001") })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("p", { children: /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(MathText, { children: question.explanation }) })
  ] }) : /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)(import_jsx_runtime7.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "ex-desk-tools", children: [
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("h3", { children: "\u7B54\u9898\u5361" }),
      /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("small", { children: [
        "\u5DF2\u5B8C\u6210 ",
        position,
        " / ",
        round.ids.length
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(AnswerGrid, { round, qs, current: position, jump: setPreview }),
    position > 0 && /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("small", { children: "\u70B9\u51FB\u5DF2\u7B54\u9898\u53F7\u56DE\u770B\u89E3\u6790" })
  ] }) });
}
function PhotoInput({ act, setImage, image }) {
  const input = (0, import_react5.useRef)(null);
  return /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)(import_jsx_runtime7.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("input", { type: "file", hidden: true, accept: "image/png,image/jpeg,image/webp", ref: input, onChange: (e) => {
      const f = e.target.files[0];
      e.target.value = "";
      if (f) act.run(async () => setImage(await photo(f)));
    } }),
    /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Btn, { onClick: () => input.current.click(), children: image ? "\u66F4\u6362\u7167\u7247" : "\u6DFB\u52A0\u624B\u5199\u8FC7\u7A0B" }),
    image && /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Btn, { onClick: () => setImage(""), children: "\u79FB\u9664\u7167\u7247" })
  ] });
}
function Question(props) {
  return props.round.draft ? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(ExamSession, { ...props, children: (exam) => /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(QuestionBody, { ...props, exam }, props.position) }) : /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(QuestionBody, { ...props });
}
function QuestionBody({
  exam,
  errorCause,
  model,
  refresh,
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
  const [image, showImage] = (0, import_react5.useState)(exam?.photos.current[q.id] || ""), [review, setReview] = (0, import_react5.useState)(null);
  function setImage(url) {
    if (exam) exam.photos.current[q.id] = url;
    showImage(url);
  }
  const empty = ["essay", "fill"].includes(q.type) ? "" : [];
  const [localValue, setLocalValue] = (0, import_react5.useState)(empty);
  const value = exam ? exam.values[q.id] ?? empty : localValue;
  const setValue = exam ? (change) => exam.change(typeof change === "function" ? change(value) : change) : setLocalValue;
  const [checks, setChecks] = (0, import_react5.useState)(q.rubric.map(() => false));
  const count = exam ? exam.answered : position + Number(saved?.correct != null);
  const advance = () => position + 1 < total ? exam.jump(position + 1) : exam.check();
  const selection = saved?.value ?? value;
  const guided = mode === "daily" && position < total - 1;
  const steps = help?.steps || 0;
  const manual = help?.manual || 0;
  const heading = (0, import_react5.useRef)(null);
  const feedback = (0, import_react5.useRef)(null);
  (0, import_react5.useEffect)(() => {
    heading.current?.focus({ preventScroll: true });
  }, []);
  (0, import_react5.useEffect)(() => {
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
    if (missing.length) differences.push("\u6F0F\u9009 " + letters2(missing));
    if (extra.length) differences.push("\u8BEF\u9009 " + letters2(extra));
  }
  (0, import_react5.useEffect)(() => {
    function onKeyDown(e) {
      if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing || e.repeat || e.defaultPrevented) return;
      if (e.target?.closest?.(".ex-follow, [contenteditable], dialog, .ex-exam-card, :disabled") || heading.current?.closest("fieldset")?.disabled) return;
      if (e.key === "Enter" && e.target?.closest?.("button, a, summary")) return;
      const tag = e.target?.tagName;
      if (tag === "INPUT" && e.target.name === "ex-answer" && e.key === "Enter" && !saved && value.length) {
        e.preventDefault();
        exam ? advance() : submit(value);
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
          exam ? advance() : submit(value);
        }
      } else if (saved && saved.correct !== null && e.key === "Enter") {
        e.preventDefault();
        next();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [q, saved, value, submit, next, exam]);
  return /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("section", { className: "ex-box ex-question ex-solving", children: [
    /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "ex-task", children: [
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
        "div",
        {
          className: "ex-progress-track",
          role: "progressbar",
          "aria-label": "\u7B54\u9898\u8FDB\u5EA6",
          "aria-valuemin": 0,
          "aria-valuemax": total,
          "aria-valuenow": count,
          children: /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { className: "ex-progress-fill", style: { width: count * 100 / total + "%" } })
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "ex-row", children: [
        /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "ex-actions", children: [
          /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("b", { className: "ex-kicker", children: [
            exam ? "\u8003\u8BD5 \xB7 " : mode === "exam" && !reviewing ? "\u5DF2\u4EA4\u5377 \xB7 " : "",
            types[q.type],
            "\u9898"
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("small", { children: [
            "\u7B2C ",
            position + 1,
            " / ",
            total,
            " \u9898",
            reviewing && "\u3000\u56DE\u770B"
          ] })
        ] }),
        onToggleBookmark && /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Btn, { onClick: onToggleBookmark, children: bookmarked ? "\u2605 \u5DF2\u6536\u85CF" : "\u2606 \u6536\u85CF" })
      ] }),
      mode === "daily" && /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("b", { className: "ex-kicker", children: guided ? "\u5F15\u5BFC\u7EC3\u4E60 \xB7 \u5171 8 \u5206\u949F" : "\u72EC\u7ACB\u68C0\u9A8C \xB7 4 \u5206\u949F" }),
      mode === "weekly" && /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("b", { className: "ex-kicker", children: "\u6BCF\u5468\u5C0F\u6D4B \xB7 \u72EC\u7ACB\u4F5C\u7B54" }),
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("h2", { tabIndex: -1, ref: heading, children: /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(MathText, { children: q.stem }) }),
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Figure, { id: q.figure }),
      q.type === "fill" ? /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("label", { className: "ex-fill", children: [
        "\u4F60\u7684\u7B54\u6848",
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
          "input",
          {
            "aria-label": "\u586B\u7A7A\u7B54\u6848",
            name: "ex-answer",
            maxLength: 300,
            value: selection,
            disabled: !!saved,
            onChange: (e) => setValue(e.target.value),
            autoComplete: "off",
            placeholder: "\u6570\u503C\u3001\u5206\u6570\u6216\u8868\u8FBE\u5F0F\uFF0C\u4F8B\u5982 1/2"
          }
        )
      ] }) : q.type === "essay" ? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
        "textarea",
        {
          "aria-label": "\u4F60\u7684\u4F5C\u7B54",
          maxLength: 2e4,
          value: selection,
          disabled: !!saved,
          onChange: (e) => setValue(e.target.value)
        }
      ) : q.options.map((o, i) => {
        const chosen = selection.includes(i), correct = q.answer.includes(i);
        const tag = saved ? chosen && !correct ? "\u8BEF\u9009" : !chosen && correct ? q.type === "multi" ? "\u6F0F\u9009" : "\u6B63\u786E\u9879" : correct ? "\u6B63\u786E\u9879" : "" : "";
        return /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)(
          "label",
          {
            className: "ex-option " + (tag === "\u6B63\u786E\u9879" ? "ex-right" : tag ? "ex-wrong" : ""),
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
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
              /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { className: "ex-letter", children: String.fromCharCode(65 + i) }),
              /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(MathText, { children: o }),
              tag && /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("b", { children: tag })
            ]
          },
          i
        );
      }),
      !saved && q.type === "essay" && /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "ex-stack", children: [
        /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "ex-actions", children: [
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(PhotoInput, { act, image, setImage }),
          image && /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Btn, { onClick: () => act.run(async () => {
            const result = await act.call("readMath", { task: "handwriting", image });
            setValue((v) => (v + "\n" + result.markdown).trim());
          }), children: "\u8BC6\u522B\u5E76\u8FFD\u52A0\u5230\u4F5C\u7B54" })
        ] }),
        image && /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)(import_jsx_runtime7.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Figure, { image, alt: "\u624B\u5199\u8FC7\u7A0B" }),
          model,
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("small", { children: "\u8BC6\u522B\u4F1A\u5C06\u7167\u7247\u53D1\u9001\u7ED9\u5F53\u524D\u6A21\u578B\uFF0C\u53EF\u80FD\u4FDD\u5B58\u5728 DSH \u9644\u4EF6\u4E2D\u3002\u63D0\u4EA4\u524D\u8BF7\u6838\u5BF9\u6587\u5B57\u3002" })
        ] })
      ] }),
      !saved && mode === "daily" && /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "ex-coach-note", "aria-live": "polite", children: [
        prompts(q).slice(0, steps).map((text2, i) => /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("p", { children: [
          i + 1,
          ". ",
          text2
        ] }, i)),
        /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "ex-actions", children: [
          guided && steps < prompts(q).length && /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Btn, { onClick: () => hint(false), children: steps ? "\u4E0B\u4E00\u6761\u63D0\u793A" : "\u7ED9\u6211\u4E00\u70B9\u63D0\u793A" }),
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Btn, { onClick: () => hint(true), children: "\u8BB0\u5F55\u966A\u7EC3\u63D0\u793A +1" }),
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("small", { children: steps + manual ? "\u5DF2\u7528 " + (steps + manual) + " \u6B21\u63D0\u793A" : "\u4F7F\u7528\u63D0\u793A\u540E\u7B54\u5BF9\u4ECD\u9700\u72EC\u7ACB\u590D\u4E60" })
        ] })
      ] })
    ] }),
    saved && /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("aside", { ref: feedback, className: "ex-feedback", "aria-label": "\u672C\u9898\u89E3\u6790", "aria-live": "polite", children: [
      /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "ex-verdict", children: [
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("h3", { className: saved.correct === false && q.type !== "essay" ? "ex-incorrect" : "", children: q.type === "essay" ? "\u53C2\u8003\u7B54\u6848" : saved.correct ? saved.hints ? "\u63D0\u793A\u540E\u7B54\u5BF9" : mode === "daily" ? "\u72EC\u7ACB\u7B54\u5BF9" : "\u7B54\u5BF9\u4E86" : ["\u56DE\u7B54\u9519\u8BEF", ...differences].join(" \xB7 ") }),
        q.type !== "essay" && /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("strong", { children: [
          "\u6B63\u786E\u7B54\u6848\u3000",
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(MathText, { children: q.reference || letters2(q.answer) })
        ] }),
        saved.correct === false && q.type !== "essay" && /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("small", { children: [
          "\u4F60\u7684\u7B54\u6848\u3000",
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(MathText, { children: letters2(selection) || "\u672A\u7B54" }),
          "\u3000\xB7\u3000\u5DF2\u52A0\u5165\u9519\u9898\u96C6"
        ] })
      ] }),
      !!saved.hints && /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("p", { children: [
        "\u672C\u9898\u4F7F\u7528 ",
        saved.hints,
        " \u6B21\u63D0\u793A\uFF0C\u5DF2\u5B89\u6392\u72EC\u7ACB\u590D\u4E60\u3002"
      ] }),
      q.type === "essay" && /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)(import_jsx_runtime7.Fragment, { children: [
        !selection && /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("small", { children: "\u672A\u7B54 \xB7 \u5DF2\u52A0\u5165\u9519\u9898\u96C6" }),
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("p", { children: /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(MathText, { children: q.reference }) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("p", { children: /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(MathText, { children: q.explanation }) }),
      saved.correct === false && /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("label", { className: "ex-actions", children: [
        "\u9519\u56E0",
        /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("select", { "aria-label": "\u9519\u56E0", value: errorCause || "", onChange: (e) => act.run(async () => {
          await act.call("errorCause", { q: q.id, cause: e.target.value });
          await refresh();
        }), children: [
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("option", { value: "", children: "\u672A\u6807\u8BB0" }),
          causes.map((c) => /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("option", { children: c }, c))
        ] })
      ] }),
      (q.figure || q.type === "essay" || q.type === "fill") && /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("details", { className: "ex-math-check", children: [
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("summary", { children: "AI \u6838\u5BF9\u89E3\u9898\u8FC7\u7A0B" }),
        /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "ex-stack", children: [
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { className: "ex-actions", children: /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(PhotoInput, { act, setImage: (v) => {
            setImage(v);
            setReview(null);
          }, image }) }),
          image && /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Figure, { image, alt: "\u624B\u5199\u8FC7\u7A0B" }),
          model,
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("small", { children: "\u5F53\u524D\u6A21\u578B\u5C06\u6536\u5230\u9898\u56FE\u3001\u5DF2\u63D0\u4EA4\u7B54\u6848\u53CA\u6240\u9009\u7167\u7247\uFF0C\u53EF\u80FD\u7559\u5B58\u9644\u4EF6\u5E76\u6D88\u8017\u989D\u5EA6\u3002\u5EFA\u8BAE\u4E0D\u8BA1\u5165\u5206\u6570\u3002" }),
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Btn, { onClick: () => act.run(async () => setReview(await act.call("mathReview", { q: q.id, round: round.id, image }))), children: "\u9010\u6B65\u6838\u5BF9" }),
          review && /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)(import_jsx_runtime7.Fragment, { children: [
            review.transcript && /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(MathText, { children: review.transcript }),
            /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("ol", { children: review.steps.map((step, i) => /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(MathText, { children: step }) }, i)) }),
            review.cause && review.cause !== "\u65E0" && /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("b", { children: [
              "\u5EFA\u8BAE\u9519\u56E0 \xB7 ",
              review.cause
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(MathText, { children: review.advice }),
            !!review.checks?.length && saved.correct === null && /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Btn, { onClick: () => setChecks(review.checks), children: "\u586B\u5165\u5EFA\u8BAE\uFF0C\u6838\u5BF9\u540E\u81EA\u8BC4" })
          ] })
        ] })
      ] }),
      q.type === "essay" && /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("h4", { children: "\u81EA\u8BC4\u5DF2\u8986\u76D6\u7684\u8981\u70B9" }),
        q.rubric.map((s, i) => /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("label", { className: "ex-check", children: [
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
            "input",
            {
              type: "checkbox",
              disabled: saved.correct !== null,
              checked: (saved.checks ?? checks)[i],
              onChange: () => setChecks(checks.map((x, j) => i === j ? !x : x))
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(MathText, { children: s })
        ] }, i)),
        saved.correct !== null && /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("p", { children: saved.correct ? "\u8981\u70B9\u5DF2\u5168\u90E8\u8986\u76D6" : "\u672A\u8986\u76D6\u8981\u70B9\u5DF2\u5217\u5165\u590D\u4E60" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Source, { q, act }),
      /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "ex-help-tools", children: [
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(FollowUp, { q, round: round.id, act }),
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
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
    exam ? /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)(import_jsx_runtime7.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(ExamCard, { exam, round, qs, position }),
      /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "ex-solve-bar ex-exam-nav", children: [
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Btn, { disabled: !position, onClick: () => exam.jump(position - 1), children: "\u4E0A\u4E00\u9898" }),
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("button", { type: "button", className: "ex-link", disabled: !value.length, onClick: () => setValue(empty), children: "\u6E05\u7A7A\u672C\u9898" }),
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Btn, { onClick: advance, children: position + 1 < total ? "\u4E0B\u4E00\u9898" : "\u68C0\u67E5\u4EA4\u5377" })
      ] })
    ] }) : /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "ex-solve-bar", children: [
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("small", { children: !saved && q.type === "multi" ? "\u5DF2\u9009 " + value.length + " \u9879\uFF0C\u5168\u90E8\u9009\u5BF9\u624D\u5F97\u5206" : saved?.correct === null ? "\u8BF7\u5BF9\u7167\u8981\u70B9\u81EA\u8BC4" : "\u5DF2\u5F97 " + points + " / 100 \u5206" }),
      !saved ? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
        Btn,
        {
          primary: true,
          disabled: !value.length || typeof value === "string" && !value.trim(),
          onClick: () => submit(value),
          children: "\u63D0\u4EA4\u672C\u9898"
        }
      ) : saved.correct === null ? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Btn, { primary: true, onClick: () => self(checks), children: "\u4FDD\u5B58\u81EA\u8BC4" }) : /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Btn, { primary: true, onClick: next, children: mode === "exam" && !reviewing ? ids.some((id) => answers[id]?.correct === null) ? "\u4E0B\u4E00\u9053\u5F85\u81EA\u8BC4" : "\u67E5\u770B\u8003\u8BD5\u7ED3\u679C" : position + 1 === total ? "\u67E5\u770B\u7ED3\u679C" : "\u4E0B\u4E00\u9898" })
    ] }),
    !exam && !saved && /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(LiveSheet, { round, qs, position })
  ] });
}

// src/bank-panel.jsx
var import_jsx_runtime8 = require("react/jsx-runtime");
function pattern(sample) {
  return sample ? expansionCounts([], inferCounts(sample.markdown), 15) : { ...defaultDraw };
}
function CountFields({ counts, setCounts, stock }) {
  const id = (0, import_react6.useId)();
  return /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("div", { className: "ex-counts", children: Object.entries(types).map(([t, label]) => /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("label", { children: [
    label,
    /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
      "input",
      {
        "aria-label": label,
        "aria-describedby": stock ? id + t : void 0,
        type: "number",
        min: "0",
        max: stock ? 60 : void 0,
        value: counts[t] ?? 0,
        onChange: (e) => setCounts({ ...counts, [t]: Number(e.target.value) })
      }
    ),
    stock && /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("small", { id: id + t, children: [
      "\u53EF\u7528 ",
      stock[t] ?? 0,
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
  for (const t of Object.keys(types)) counts[t] = Math.min(stock[t] ?? 0, counts[t] ?? 0);
  let remaining = Math.min(15, state.questions.length) - Object.values(counts).reduce((a, b) => a + b, 0);
  for (const t of Object.keys(types)) {
    const extra = Math.min(remaining, (stock[t] ?? 0) - counts[t]);
    counts[t] += extra;
    remaining -= extra;
  }
  return counts;
}
function ExamStart({ course, state, act, enterRound, finish, setup, scores, enter, records, review, attempt }) {
  const stock = inventory(state.questions);
  const [counts, setCounts] = (0, import_react6.useState)(() => initialDraw(course, state, stock));
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const missing = Object.keys(types).filter((t) => counts[t] > (stock[t] ?? 0));
  const ready = validCounts(counts) && !missing.length;
  const [customize, setCustomize] = (0, import_react6.useState)(!ready);
  const draw2 = (startNow, exam = false) => act.run(async () => {
    const result = await act.call("drawBank", { counts, startNow, exam });
    localStorage.setItem("wtt-exam-draw-" + course, JSON.stringify(counts));
    if (startNow) await enterRound(result.round);
    else await finish(result.id);
  });
  const unfinished = state.rounds.find((r) => ["exam", "start"].includes(r.mode) && !scores.get(r.id).complete);
  const resume = unfinished && !customize;
  const breakdown = Object.keys(types).filter((t) => counts[t] > 0).map((t) => types[t] + " " + counts[t]).join("\u3000");
  if (!state.questions.length) return /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)(Cover, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("h2", { children: "\u51C6\u5907\u7B2C\u4E00\u573A\u8003\u8BD5" }),
    /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Btn, { primary: true, onClick: setup, children: state.docs.some((d) => d.role === "course" && d.markdown.trim()) ? "\u53BB\u9898\u5E93\u751F\u6210\u9898\u76EE" : "\u53BB\u77E5\u8BC6\u5E93\u5BFC\u5165\u8BFE\u7A0B" }),
    /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("button", { type: "button", className: "ex-cover-link", onClick: records, children: "\u8BD5\u5377\u4E0E\u8BB0\u5F55" })
  ] });
  return /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "ex-stack", children: [
    /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "ex-desk", children: [
      /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)(Cover, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("small", { children: resume ? "\u4E0A\u6B21\u672A\u5B8C\u6210" : "\u8003\u8BD5\u4EA4\u5377\u540E\u770B\u7B54\u6848 \xB7 \u7EC3\u4E60\u9010\u9898\u770B\u89E3\u6790" }),
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("h2", { children: resume ? unfinished.title : total + " \u9898\u81EA\u6D4B" }),
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("p", { children: resume ? (unfinished.draft ? "\u5DF2\u7B54 " + Object.keys(unfinished.draft.values).length : "\u5DF2\u8BC4 " + scores.get(unfinished.id).graded) + " / " + unfinished.ids.length + " \u9898" : breakdown || "\u8BF7\u9009\u62E9\u9898\u578B\u548C\u6570\u91CF" }),
        /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "ex-actions", children: [
          resume ? /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Btn, { primary: true, onClick: () => enter(unfinished), children: unfinished.draft ? "\u7EE7\u7EED\u8003\u8BD5" : unfinished.mode === "exam" ? "\u7EE7\u7EED\u81EA\u8BC4" : "\u7EE7\u7EED\u7EC3\u4E60" }) : /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)(import_jsx_runtime8.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Btn, { primary: true, disabled: !ready, onClick: () => draw2(true, true), children: "\u5F00\u59CB\u8003\u8BD5" }),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("button", { type: "button", className: "ex-cover-link ex-practice-link", disabled: !ready, onClick: () => draw2(true), children: "\u5F00\u59CB\u7EC3\u4E60" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("button", { type: "button", "aria-expanded": customize, className: "ex-cover-link", onClick: () => setCustomize(!customize), children: customize ? "\u6536\u8D77\u8BBE\u7F6E" : resume ? "\u53E6\u5F00\u4E00\u5377" : "\u81EA\u5B9A\u4E49\u7EC4\u5377" })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(ReviewLinks, { state, go: review, due: () => attempt("dueReview") })
    ] }),
    customize && /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("section", { className: "ex-box ex-stack", children: [
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(CountFields, { counts, setCounts, stock }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "ex-row", children: [
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("small", { "aria-live": "polite", children: !validCounts(counts) ? "\u6BCF\u5377\u9650 1\u201360 \u9898\uFF0C\u9898\u6570\u987B\u4E3A\u975E\u8D1F\u6574\u6570\u3002" : missing.length ? missing.map((t) => types[t] + "\u7F3A " + (counts[t] - (stock[t] ?? 0)) + " \u9898").join(" \xB7 ") : "\u5171 " + total + " \u9898\uFF0C\u4F18\u5148\u62BD\u53D6\u8F83\u5C11\u7EC3\u8FC7\u7684\u9898\u76EE\u3002" }),
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Btn, { disabled: !ready, onClick: () => draw2(false), children: "\u53EA\u751F\u6210\u8BD5\u5377" })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Recent, { state, scores, enter, records, start: attempt })
  ] });
}
function BankPanel({ math: math3, state, act, model, refresh, library }) {
  const samples = state.docs.filter((d) => d.role === "sample" && d.markdown.trim());
  const courses = state.docs.filter((d) => d.role === "course" && d.markdown.trim());
  const [sampleVersion, setSample] = (0, import_react6.useState)(samples[0]?.version ?? "");
  const [mode, setMode] = (0, import_react6.useState)(samples.length ? "sample" : "choice");
  const [custom, setCustom] = (0, import_react6.useState)({ single: 2, multi: 1, judge: 0, essay: 0 });
  const selectedText = samples.find((d) => d.version === sampleVersion)?.markdown;
  const sampleCounts = (0, import_react6.useMemo)(() => inferCounts(selectedText), [selectedText]);
  const counts = mode === "custom" ? custom : mode === "sample" ? sampleCounts : { single: 2, multi: mode === "single" ? 0 : 1, judge: 0, essay: 0 };
  const [target, setTarget] = (0, import_react6.useState)(() => (Math.floor(state.questions.length / 100) + 1) * 100);
  const [search, setSearch] = (0, import_react6.useState)("");
  const [opened, setOpened] = (0, import_react6.useState)(null);
  const [variantType, setVariantType] = (0, import_react6.useState)("multi");
  const [expand, setExpand] = (0, import_react6.useState)(false);
  const [notice, setNotice] = (0, import_react6.useState)("");
  const { questions } = state;
  const amount = Number.isSafeInteger(target) ? Math.max(0, target - questions.length) : 0;
  const valid = validPattern(counts);
  const plan = expansionPlan(questions, counts, amount);
  const preview = Object.keys(types).filter((t) => plan[t]).map((t) => types[t] + " " + plan[t] + " \u9053").join("\u3001");
  const cited = new Set(questions.map((q) => q.source.version));
  const query = search.trim().toLocaleLowerCase();
  const visible = questions.filter((q) => [q.stem, q.topic, types[q.type]].some((s) => s.toLocaleLowerCase().includes(query)));
  return /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("section", { className: "ex-box ex-stack", children: [
    /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "ex-row", children: [
      /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("h2", { children: "\u9879\u76EE\u9898\u5E93" }),
        /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("small", { children: [
          questions.length,
          " \u9053\u9898 \xB7 \u5DF2\u8986\u76D6 ",
          courses.filter((d) => cited.has(d.version)).length,
          " / ",
          courses.length,
          " \u4EFD\u8BFE\u7A0B"
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "ex-actions", children: [
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Btn, { onClick: () => math3(), children: "\u5F55\u5165\u539F\u9898" }),
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Btn, { primary: true, "aria-expanded": expand, onClick: () => setExpand(!expand), children: expand ? "\u6536\u8D77\u6269\u5145\u8BBE\u7F6E" : "\u6269\u5145\u9898\u5E93" })
      ] })
    ] }),
    expand && /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("div", { className: "ex-inset ex-stack", children: courses.length ? /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)(import_jsx_runtime8.Fragment, { children: [
      courses.some((d) => d.markdown.includes("](wtt:")) && /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("small", { children: "\u542B\u56FE\u8BFE\u7A0B\u4F1A\u5C06\u5BF9\u5E94\u914D\u56FE\u53D1\u9001\u81F3\u6240\u9009\u6A21\u578B\uFF0C\u56FE\u7247\u53EF\u80FD\u4FDD\u5B58\u5728 DSH \u9644\u4EF6\u4E2D\u3002" }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("label", { children: [
        "\u76EE\u6807\u603B\u9898\u6570",
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("input", { type: "number", min: "1", value: target, onChange: (e) => setTarget(Number(e.target.value)) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("label", { children: [
        "\u6574\u5E93\u9898\u578B\u6BD4\u4F8B",
        /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("select", { value: mode, onChange: (e) => {
          if (e.target.value === "custom") setCustom({ ...counts });
          setMode(e.target.value);
        }, children: [
          !!sampleVersion && /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("option", { value: "sample", children: "\u6309\u6240\u9009\u6837\u9898" }),
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("option", { value: "choice", children: "\u5355\u9009\u548C\u591A\u9009\uFF082\u22361\uFF09" }),
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("option", { value: "single", children: "\u4EC5\u5355\u9009" }),
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("option", { value: "custom", children: "\u81EA\u5B9A\u4E49\u6BD4\u4F8B" })
        ] })
      ] }),
      mode === "custom" && /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(CountFields, { counts: custom, setCounts: setCustom }),
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("small", { children: "\u586B\u76F8\u5BF9\u4EFD\u6570\uFF0C\u4F8B\u5982\u5355\u9009 4\u3001\u591A\u9009 2 \u8868\u793A 2\u22361\u3002\u586B 0 \u7684\u9898\u578B\u4E0D\u65B0\u589E\u3002" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("small", { "aria-live": "polite", children: !valid ? "\u5404\u9879\u586B\u5199\u975E\u8D1F\u6574\u6570\uFF0C\u81F3\u5C11\u4E00\u9879\u5927\u4E8E 0\u3002" : !amount ? "\u76EE\u6807\u603B\u9898\u6570\u987B\u4E3A\u5927\u4E8E\u73B0\u6709 " + questions.length + " \u7684\u6574\u6570\u3002" : "\u9884\u8BA1\u65B0\u589E " + amount + " \u9053\uFF1A" + preview }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("details", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("summary", { children: "\u547D\u9898\u8BBE\u7F6E" }),
        /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "ex-stack", children: [
          !!samples.length && /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("label", { children: [
            "\u6837\u9898\u683C\u5F0F",
            /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("select", { value: sampleVersion, onChange: (e) => {
              const version2 = Number(e.target.value) || "";
              setSample(version2);
              if (!version2 && mode === "sample") setMode("choice");
              if (version2 && !sampleVersion && mode === "choice") setMode("sample");
            }, children: [
              /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("option", { value: "", children: "\u5185\u7F6E\u9009\u62E9\u9898\u683C\u5F0F" }),
              samples.map((d) => /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("option", { value: d.version, children: d.name }, d.version))
            ] })
          ] }),
          model
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("div", { children: /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)(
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
    ] }) : /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("div", { children: /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Btn, { onClick: library, children: "\u53BB\u77E5\u8BC6\u5E93\u5BFC\u5165\u8BFE\u7A0B" }) }) }),
    notice && /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("small", { role: "status", children: notice }),
    !!questions.length && /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("input", { type: "search", "aria-label": "\u641C\u7D22\u9898\u76EE", placeholder: "\u641C\u7D22\u9898\u5E72\u3001\u77E5\u8BC6\u70B9\u6216\u9898\u578B", value: search, onChange: (e) => setSearch(e.target.value) }),
    /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { children: [
      visible.map((q) => /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "ex-file", children: [
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("button", { className: "ex-stem", "aria-expanded": opened === q.id, onClick: () => setOpened(opened === q.id ? null : q.id), children: /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(MathText, { children: q.stem }) }),
        /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("small", { children: [
          types[q.type],
          " \xB7 ",
          q.topic,
          " \xB7 ",
          q.source.name
        ] }),
        opened === q.id && /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "ex-inset ex-stack", children: [
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Figure, { id: q.figure }),
          q.options.map((o, i) => /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("span", { children: [
            String.fromCharCode(65 + i),
            ". ",
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(MathText, { children: o })
          ] }, i)),
          /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("b", { children: [
            "\u53C2\u8003\u7B54\u6848\u3000",
            q.reference ? /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(MathText, { children: q.reference }) : q.answer.map((i) => String.fromCharCode(65 + i)).join("\u3001")
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("p", { children: /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(MathText, { children: q.explanation }) }),
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Btn, { onClick: () => math3(q.id), children: "\u56FE\u6587\u53D8\u5F0F \xB7 \u6838\u5BF9\u540E\u5165\u5E93" }),
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Source, { q, act }),
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(FollowUp, { q, act }),
          /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("details", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("summary", { children: "\u51FA\u540C\u8003\u70B9\u53D8\u5F0F" }),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "ex-actions", children: [
              /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("label", { children: [
                "\u9898\u578B ",
                /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("select", { value: variantType, onChange: (e) => setVariantType(e.target.value), children: Object.entries(types).map(([t, label]) => /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("option", { value: t, children: label }, t)) })
              ] }),
              model,
              /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Btn, { onClick: () => act.run(async () => {
                await act.call("bankVariant", { q: q.id, type: variantType });
                await refresh();
                setNotice("\u5DF2\u65B0\u589E\u300C" + q.topic + "\u300D" + types[variantType] + "\u53D8\u5F0F");
              }), children: "\u751F\u6210\u53D8\u5F0F" })
            ] })
          ] })
        ] })
      ] }, q.id)),
      !visible.length && /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("p", { children: query ? "\u6CA1\u6709\u5339\u914D\u7684\u9898\u76EE\u3002" : "\u6682\u65E0\u9898\u76EE\uFF0C\u53EF\u4ECE\u8BFE\u7A0B\u8D44\u6599\u6269\u5145\u9898\u5E93\u3002" })
    ] })
  ] });
}

// src/materials.jsx
var import_react7 = require("react");
var import_jsx_runtime9 = require("react/jsx-runtime");
function SamplePreview({ markdown }) {
  const [open2, setOpen] = (0, import_react7.useState)(false);
  return /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("details", { onToggle: (event) => setOpen(event.currentTarget.open), children: [
    /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("summary", { children: "\u67E5\u770B\u6837\u9898\u539F\u6587" }),
    open2 && /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(CourseMarkdown, { text: markdown })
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
  const [text2, setText] = (0, import_react7.useState)(""), [paste, setPaste] = (0, import_react7.useState)(false), [view, setView] = (0, import_react7.useState)(""), [draft, setDraft] = (0, import_react7.useState)("");
  const file = (0, import_react7.useRef)(null);
  const rows = docs.filter((d2) => d2.role === role), d = rows.find((d2) => d2.id === view);
  async function upload(files) {
    try {
      for (const f of files) {
        if (f.size > 12 * 1024 * 1024) throw Error(f.name + " \u8D85\u8FC7 12 MB");
        const figures = {};
        if (/\.(md|markdown|mdx)$/i.test(f.name)) {
          const text3 = await f.text();
          for (const other of files) if (isImageName(other.name) && text3.includes(other.name)) figures[other.name] = await photo(other);
        }
        await act.call("import", {
          figures,
          image: role === "course" && /\.(png|jpe?g|webp)$/i.test(f.name) ? await photo(f) : void 0,
          role,
          name: f.name,
          base64: await encode(f)
        });
      }
    } finally {
      await refresh();
    }
  }
  return /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("section", { className: "ex-library", "aria-label": role === "course" ? "\u8BFE\u7A0B\u8D44\u6599\u6587\u4EF6" : "\u6837\u9898\u6587\u4EF6", children: [
    /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "ex-actions", children: [
      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Btn, { onClick: () => file.current.click(), children: "\u5BFC\u5165\u6587\u4EF6" }),
      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Btn, { onClick: () => setPaste(!paste), children: "\u7C98\u8D34\u6587\u672C" }),
      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("small", { children: "\u5E26\u56FE Markdown \u8BF7\u540C\u65F6\u9009\u62E9\u672C\u5730\u914D\u56FE" })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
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
    paste && /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "ex-stack", children: [
      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
        "textarea",
        {
          "aria-label": role === "course" ? "\u8BFE\u7A0B\u6587\u672C" : "\u6837\u9898\u6587\u672C",
          value: text2,
          onChange: (e) => setText(e.target.value),
          autoFocus: true
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
        Btn,
        {
          disabled: !text2.trim(),
          onClick: () => act.run(async () => {
            await upload([
              new File(
                [text2],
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
    !rows.length && !paste && /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("p", { children: role === "course" ? "\u5BFC\u5165\u8BFE\u7A0B\u6587\u4EF6\u6216\u7C98\u8D34\u6B63\u6587\uFF0C\u539F\u4EF6\u548C Markdown \u4F1A\u4E00\u5E76\u4FDD\u5B58\u3002" : "\u53EF\u5BFC\u5165\u65E7\u9898\u3001\u622A\u56FE\u6216\u7C98\u8D34\u9898\u76EE\u3002\u9996\u6B21\u4F7F\u7528\u8FD9\u4EFD\u6837\u9898\u51FA\u9898\u65F6\uFF0C\u6A21\u578B\u4F1A\u5206\u6790\u547D\u9898\u89C4\u5219\u5E76\u5B58\u5165\u5F53\u524D\u9879\u76EE\u3002" }),
    rows.map((item) => /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "ex-file", children: [
      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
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
      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("small", { children: item.warning || "Markdown \xB7 " + item.markdown.length + " \u5B57" }),
      d?.id === item.id && /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "ex-stack", children: [
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(CourseMarkdown, { text: draft }),
        /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("label", { children: [
          "Markdown \u6B63\u6587",
          /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
            "textarea",
            {
              value: draft,
              onChange: (e) => setDraft(e.target.value)
            }
          )
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "ex-actions", children: [
          /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
            Btn,
            {
              onClick: () => act.run(
                async () => download(await act.call("original", { id: d.id }))
              ),
              children: "\u4E0B\u8F7D\u539F\u4EF6"
            }
          ),
          isImageName(d.name) && !d.markdown.trim() && !draft.trim() && /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Btn, { onClick: () => act.run(async () => {
            const result = await act.call("recognizeImage", { id: d.id, version: d.version });
            await refresh();
            setDraft(result.markdown);
          }), children: "\u8BC6\u522B\u56FE\u7247\u6587\u5B57" }),
          /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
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
  const [chosen, setChosen] = (0, import_react7.useState)(() => readable.map((d) => d.id)), [title, setTitle] = (0, import_react7.useState)("\u8BFE\u7A0B\u968F\u5802\u6D4B\u9A8C"), [omit, setOmit] = (0, import_react7.useState)([]);
  const picked = readable.filter((d) => chosen.includes(d.id));
  const sample = picked.filter((d) => d.role === "sample").map((d) => d.markdown).join("\n");
  const [counts, setCounts] = (0, import_react7.useState)(() => inferCounts(sample));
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
  return /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("section", { className: "ex-box ex-stack", children: [
    /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("h2", { children: "\u65B0\u5EFA\u8BD5\u5377" }),
    /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("label", { children: [
      "\u8BD5\u5377\u540D\u79F0",
      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
        "input",
        {
          value: title,
          maxLength: 120,
          onChange: (e) => setTitle(e.target.value)
        }
      )
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("details", { children: [
      /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("summary", { children: [
        "\u8BFE\u7A0B\u4E0E\u6837\u9898\u8303\u56F4 \xB7 ",
        picked.filter((d) => d.role === "course").length,
        " \u4EFD\u8BFE\u7A0B \xB7 ",
        picked.filter((d) => d.role === "sample").length,
        " \u4EFD\u6837\u9898"
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { className: "ex-columns", children: ["course", "sample"].map((role) => /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("h3", { children: role === "course" ? "\u8BFE\u7A0B\u8303\u56F4" : "\u8003\u8BD5\u6837\u9898\uFF08\u9009\u586B\uFF09" }),
        role === "sample" && !sample && /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("small", { children: "\u4F7F\u7528\u5185\u7F6E\u9009\u62E9\u9898\u683C\u5F0F" }),
        role === "sample" && docs.filter((d) => d.role === role && !d.markdown.trim()).map((d) => /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "ex-file", children: [
          /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { children: d.name }),
          isImageName(d.name) ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Btn, { onClick: () => act.run(async () => {
            const result = await act.call("recognizeImage", { id: d.id, version: d.version });
            await refresh();
            setChosen([...chosen, d.id]);
            setCounts(inferCounts([sample, result.markdown].filter(Boolean).join("\n")));
          }), children: "\u8BC6\u522B\u5E76\u9009\u7528" }) : /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("small", { children: "\u8BF7\u5728\u300C\u77E5\u8BC6\u5E93\u300D\u8865\u5F55 Markdown" })
        ] }, d.id)),
        readable.filter((d) => d.role === role).map((d) => /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("label", { className: "ex-check", children: [
            /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
              "input",
              {
                type: "checkbox",
                checked: chosen.includes(d.id),
                onChange: () => toggle(d)
              }
            ),
            d.name
          ] }),
          chosen.includes(d.id) && (role === "sample" ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(SamplePreview, { markdown: d.markdown }) : /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("details", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("summary", { children: "\u9009\u62E9\u6BB5\u843D" }),
            /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { className: "ex-sections", children: sections(d.markdown).map((s) => {
              const id = d.id + "#" + s.index;
              return /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("label", { className: "ex-check", children: [
                /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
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
    picked.some((d) => d.markdown.includes("](wtt:")) && /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("small", { children: "\u547D\u9898\u4F1A\u5411\u6240\u9009\u6A21\u578B\u53D1\u9001\u76F8\u5173\u8BFE\u7A0B\u56FE\u6587\uFF0C\u56FE\u7247\u53EF\u80FD\u4FDD\u5B58\u5728 DSH \u9644\u4EF6\u4E2D\u3002" }),
    /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { className: "ex-counts", children: Object.entries(types).map(([key, label]) => /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("label", { children: [
      label,
      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
        "input",
        {
          "aria-label": label + "\u9898\u6570",
          type: "number",
          min: "0",
          max: MAX_PAPER_SIZE,
          value: counts[key] ?? 0,
          onChange: (e) => setCounts({ ...counts, [key]: Number(e.target.value) })
        }
      )
    ] }, key)) }),
    /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "ex-actions", children: [
      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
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
      /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("small", { children: [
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
var letter = (i) => String.fromCharCode(65 + i);
var solution = (q) => q.reference || q.answer.map(letter).join("\u3001");
function worksheet(topic, rows, guide = false, images = {}) {
  const title = guide ? "\u966A\u7EC3\u6307\u5357" : "\u5B66\u5458\u7EC3\u4E60";
  return `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>${title}</title>
<style>@page{size:A4;margin:17mm}body{font:11pt/1.65 system-ui;color:#182439;max-width:176mm;margin:auto;overflow-wrap:anywhere}header{border-bottom:2px solid #2759aa;padding-bottom:10px}h1{font-size:17pt;margin:0}section{break-inside:avoid;border-bottom:1px solid #bccada;padding:4mm 0}p{margin:4px 0;white-space:pre-wrap}b{color:#254f93}footer{margin-top:5mm;font-size:10pt}</style>
<header>WTT \u9898\u5E93\u3000/\u3000${title}<h1>${mathHtml(topic)}</h1>${guide ? "\u5148\u8BA9\u5B66\u5458\u590D\u8FF0\u9898\u610F\uFF0C\u5361\u4F4F\u65F6\u6BCF\u6B21\u53EA\u95EE\u4E00\u53E5\u3002\u6700\u540E\u4E00\u9898\u7559\u7ED9\u5B66\u5458\u72EC\u7ACB\u5B8C\u6210\u3002" : "\u59D3\u540D __________\u3000\u65E5\u671F __________"}</header>
${rows.map((q, i) => `<section><strong>${i + 1}. [${types[q.type]}] ${mathHtml(q.stem)}</strong>
${/^data:image\/(png|jpeg);base64,[a-zA-Z0-9+/]+=*$/.test(images[q.figure]) ? `<img src="${images[q.figure]}" style="display:block;max-width:100%;max-height:60mm" alt="\u9898\u56FE">` : ""}
${q.options.map((o, j) => `<p>${letter(j)}. ${mathHtml(o)}</p>`).join("")}
${guide ? `<p><b>\u53C2\u8003\u7B54\u6848\u3000</b>${mathHtml(solution(q))}</p><p>${mathHtml(q.explanation)}</p>
${q.rubric.length ? "<p>\u81EA\u8BC4\u8981\u70B9\u3000" + mathHtml(q.rubric.join("\u3001")) + "</p>" : ""}
<p><b>\u5F15\u5BFC\u63D0\u95EE\u3000</b>${mathHtml(prompts(q).join(" "))}</p>
<p>\u63D0\u793A ____ \u6B21\u3000\u25A1 \u72EC\u7ACB\u7B54\u5BF9\u3000\u25A1 \u63D0\u793A\u540E\u7B54\u5BF9\u3000\u25A1 \u8FD8\u9700\u7EC3\u4E60</p>` : `<p style="height:${q.type === "essay" ? 38 : 13}mm">\u4F5C\u7B54\u3000________________</p>`}</section>`).join("")}
<footer>${guide ? "\u4E0B\u6B21\u7EC3\u4E60\u91CD\u70B9" : "\u6211\u8FD8\u60F3\u95EE"}\u3000__________________________________</footer></html>`;
}

// src/coaching.jsx
var import_jsx_runtime10 = require("react/jsx-runtime");
async function download2(plan, qs, guide, act) {
  const images = {};
  for (const id of plan.ids) {
    const figure = qs.get(id).figure;
    if (figure && !images[figure]) images[figure] = (await act.call("figure", { id: figure })).image;
  }
  const html = worksheet(plan.topic, plan.ids.map((id) => qs.get(id)), guide, images);
  const url = URL.createObjectURL(new Blob([html], { type: "text/html;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = guide ? "WTT-\u966A\u7EC3\u6307\u5357.html" : "WTT-\u5B66\u5458\u7EC3\u4E60.html";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1e4);
}
function Summary({ totals }) {
  return /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("span", { children: [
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
  if (!daily) return /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("section", { className: "ex-box ex-row", children: [
    /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("strong", { children: "\u5148\u5EFA\u9898\u5E93\uFF0C\u518D\u6309\u8584\u5F31\u70B9\u5B89\u6392\u6BCF\u65E5\u4E13\u9879" }),
    /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Btn, { onClick: bank, children: "\u53BB\u5EFA\u9898\u5E93" })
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
  return /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "ex-stack", children: [
    /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("section", { className: "ex-desk", children: [
      /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(Cover, { study: true, children: [
        /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("small", { children: [
          daily.complete ? "\u4ECA\u65E5\u5DF2\u5B8C\u6210" : daily.round ? "\u7EE7\u7EED\u4E0A\u6B21\u4E13\u9879" : "\u4ECA\u65E5\u4E13\u9879",
          "\u3000",
          daily.complete ? "" : "\u7EA6 " + steps.reduce((n, s) => n + s[1], 0) + " \u5206\u949F"
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("h2", { children: daily.topic }),
        /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("p", { children: current ? "\u5DF2\u5B8C\u6210 " + done + " / " + count + " \u9898" : daily.reason }),
        /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "ex-actions", children: [
          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Btn, { primary: true, onClick: () => attempt("daily"), children: daily.complete ? "\u67E5\u770B\u4ECA\u65E5\u7ED3\u679C" : daily.round ? "\u7EE7\u7EED\u4E13\u9879" : "\u5F00\u59CB\u4E13\u9879" }),
          !current && !daily.example && /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("button", { type: "button", className: "ex-cover-link", onClick: () => act.run(async () => {
            await act.call("bankVariant", { q: base.id, type: base.type });
            await refresh();
          }), children: "AI \u8865\u4E00\u9053\u540C\u8003\u70B9\u9898" })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("aside", { className: "ex-rail", children: [
        /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "ex-row", children: [
          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("strong", { children: "\u7EC3\u4E60\u5B89\u6392" }),
          /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("small", { children: [
            count,
            " \u9053\u7EC3\u4E60"
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("ol", { className: "ex-path", children: steps.map(([label, minutes], i) => /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("li", { "aria-current": phase === i ? "step" : void 0, className: i < phase ? "is-done" : "", children: [
          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("i", { "aria-hidden": "true", children: i < phase ? "\u2713" : "" }),
          label,
          /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("small", { children: [
            minutes,
            " \u5206\u949F"
          ] })
        ] }, label)) }),
        !daily.example && /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("small", { children: "\u540C\u8003\u70B9\u9898\u91CF\u6709\u9650\uFF0C\u5DF2\u7F29\u77ED\u672C\u6B21\u7EC3\u4E60\u3002" })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "ex-desk-tools", children: [
      activity > 0 && /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "ex-actions ex-totals", children: [
        /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("b", { children: "\u8FD1 7 \u5929" }),
        /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Summary, { totals })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("details", { className: "ex-print", children: [
        /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("summary", { children: "\u5BFC\u51FA A4 \u7EC3\u4E60" }),
        /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "ex-actions", children: [
          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Btn, { onClick: () => act.run(() => download2(daily, qs, false, act)), children: "\u5B66\u5458\u5377" }),
          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Btn, { onClick: () => act.run(() => download2(daily, qs, true, act)), children: "\u966A\u7EC3\u6307\u5357" }),
          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("small", { children: "\u4E0B\u8F7D\u540E\u7528\u6D4F\u89C8\u5668\u6253\u5F00\u5E76\u6253\u5370" })
        ] })
      ] })
    ] }),
    weekly && /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "ex-history ex-week", children: [
      /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("b", { children: weekly.topic }),
        /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("small", { children: weekly.reason })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Btn, { onClick: () => attempt("weekly"), children: weekly.complete ? "\u67E5\u770B\u6BCF\u5468\u5C0F\u6D4B" : weekly.round ? "\u7EE7\u7EED\u6BCF\u5468\u5C0F\u6D4B" : "\u6BCF\u5468\u5C0F\u6D4B \xB7 " + weekly.ids.length + " \u9898" })
    ] })
  ] });
}
function Example({ q, act, next }) {
  return /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("section", { className: "ex-box ex-question", children: [
    /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("strong", { className: "ex-kicker", children: "\u62C6\u89E3\u4F8B\u9898\u3000\xB7\u30003 \u5206\u949F\u3000\xB7\u3000\u4E0D\u8BA1\u5206" }),
    /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("h2", { children: /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(MathText, { children: q.stem }) }),
    /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Figure, { id: q.figure }),
    /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { children: q.options.map((o, i) => /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("p", { children: [
      String.fromCharCode(65 + i),
      ". ",
      /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(MathText, { children: o })
    ] }, i)) }),
    /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "ex-coach-note", children: [
      /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("b", { children: "\u5148\u8BFB\u9898" }),
      /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("p", { children: prompts(q)[0] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("details", { className: "ex-example", children: [
      /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("summary", { children: "\u770B\u89E3\u9898\u601D\u8DEF" }),
      /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "ex-stack", children: [
        /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("b", { children: [
          "\u627E\u6761\u4EF6 \xB7 ",
          q.topic
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(CourseMarkdown, { text: q.quote }),
        /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("b", { children: "\u63A8\u5BFC\u7B54\u6848" }),
        /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(CourseMarkdown, { text: q.explanation }),
        /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("p", { children: [
          "\u6838\u5BF9\u7B54\u6848\u3000",
          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(MathText, { children: solution(q) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Source, { q, act }),
        /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(FollowUp, { q, act })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Btn, { primary: true, onClick: next, children: "\u5F00\u59CB\u5F15\u5BFC\u7EC3\u4E60" })
  ] });
}
function LessonResult({ round, qs, act, refresh, enter, back }) {
  const totals = outcomes(Object.values(round.answers));
  const weak = round.ids.filter((id) => !round.answers[id].correct || round.answers[id].hints);
  const target = qs.get(weak[0] || round.ids.at(-1));
  const answer = round.answers[target.id];
  const nextStep = target.type === "multi" && !answer.correct ? target.answer.some((i) => !answer.value.includes(i)) ? "\u9010\u9879\u6838\u5BF9\uFF0C\u9009\u5B8C\u540E\u518D\u68C0\u67E5\u6709\u6CA1\u6709\u6F0F\u9009\u3002" : "\u7ED9\u6BCF\u4E2A\u9009\u9879\u627E\u4F9D\u636E\uFF0C\u6392\u9664\u6CA1\u6709\u652F\u6301\u7684\u9009\u9879\u3002" : "\u8BD5\u7740\u4E0D\u770B\u63D0\u793A\u8BF4\u51FA\u7406\u7531\u3002";
  return /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "ex-stack", children: [
    /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Summary, { totals }),
    /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "ex-coach-note", children: weak.length ? "\u4E0B\u6B21\u91CD\u70B9\u7EC3\u300C" + target.topic + "\u300D\uFF0C" + nextStep : "\u672C\u8F6E\u5168\u90E8\u72EC\u7ACB\u7B54\u5BF9\uFF0C\u4E0B\u6B21\u5230\u671F\u518D\u590D\u4E60\u3002" }),
    /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "ex-actions", children: [
      /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Btn, { primary: true, onClick: back, children: "\u8FD4\u56DE\u5B66\u4E60" }),
      /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Btn, { onClick: () => act.run(async () => {
        const result = await act.call("practiceVariant", { q: target.id, type: target.type });
        const s = await refresh();
        enter(s.rounds.find((r) => r.id === result.round));
      }), children: "AI \u6362\u4E00\u9053\u540C\u8003\u70B9\u9898" })
    ] })
  ] });
}

// src/mistakes.jsx
var import_react8 = require("react");
var import_jsx_runtime11 = require("react/jsx-runtime");
var letters3 = (values) => values.map((i) => String.fromCharCode(65 + i)).join("\u3001");
function LastError({ q, rounds, act }) {
  let last;
  for (const r of rounds) {
    const answer = r.answers[q.id];
    if (answer?.correct === false && answer.seq > (last?.seq ?? -1))
      last = { ...answer, round: r.id };
  }
  if (!last) return null;
  const essay = ["essay", "fill"].includes(q.type);
  return /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "ex-correction", children: [
    /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Figure, { id: q.figure }),
    !essay && q.options.map((text2, i) => /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { children: [
      letters3([i]),
      "\uFF0E",
      /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(MathText, { children: text2 })
    ] }, i)),
    /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "ex-comparison", children: [
      /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("small", { children: "\u4E0A\u6B21\u9519\u7B54" }),
        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(MathText, { children: essay ? last.value : letters3(last.value) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("small", { children: essay ? "\u53C2\u8003\u7B54\u6848" : "\u6B63\u786E\u7B54\u6848" }),
        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(MathText, { children: essay ? q.reference : letters3(q.answer) })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("p", { children: /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(MathText, { children: q.explanation }) }),
    /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Source, { q, act }),
    /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(FollowUp, { q, round: last.round, act })
  ] });
}
function Mistakes({ state, qs, act, start, enter, back }) {
  const [cause, setCause] = (0, import_react8.useState)("");
  const all = state.mistakes;
  const pendingIds = new Set(all.filter((m) => m.pending).map((m) => m.id));
  const pending = pendingIds.size;
  const solved = all.length - pending;
  const [todo, setTodo] = (0, import_react8.useState)(pending > 0);
  const [search, setSearch] = (0, import_react8.useState)("");
  const [page, setPage] = (0, import_react8.useState)(0);
  const [open2, setOpen] = (0, import_react8.useState)(null);
  const list = (0, import_react8.useRef)(null);
  const query = search.trim().toLowerCase();
  const matches = all.filter((m) => m.pending === todo && (!cause || state.errorCauses?.[m.id] === cause) && qs.has(m.id) && (!query || (qs.get(m.id).stem + " " + m.topic).toLowerCase().includes(query)));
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
  return /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("section", { className: "ex-mistakes", children: [
    /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "ex-retry-banner", children: [
      /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("svg", { viewBox: "0 0 112 96", fill: "none", "aria-hidden": "true", children: [
        /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("g", { transform: "rotate(-13 50 53)", children: [
          /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("rect", { x: "13", y: "15", width: "64", height: "69", rx: "8", fill: "#89b4ff" }),
          /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("path", { d: "M24 28l9 9m0-9-9 9", stroke: "#254da4", strokeWidth: "4", strokeLinecap: "round" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("g", { transform: "rotate(9 62 48)", children: [
          /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("rect", { x: "34", y: "11", width: "61", height: "75", rx: "7", fill: "#e5efff" }),
          /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("rect", { x: "34", y: "7", width: "61", height: "75", rx: "7", fill: "#fff" }),
          /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("path", { d: "M46 24h26", stroke: "#2455ca", strokeWidth: "5", strokeLinecap: "round" }),
          /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("path", { d: "M46 37h37M46 47h21M46 57h14", stroke: "#b6ccef", strokeWidth: "4", strokeLinecap: "round" }),
          /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("path", { d: "M78 7v21l5-4 5 4V7", fill: "#f7bc58" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("circle", { cx: "84", cy: "68", r: "21", fill: "#137965", stroke: "#d5ffef", strokeWidth: "3" }),
        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("path", { d: "M74 68l7 7 13-15", stroke: "#fff", strokeWidth: "4", strokeLinecap: "round", strokeLinejoin: "round" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("h2", { children: group ? "\u7EE7\u7EED\u4E0A\u6B21\u7684\u9519\u9898\u7EC3\u4E60" : pending ? pending + " \u9053\u9519\u9898\u5F85\u8BA2\u6B63" : solved ? "\u9519\u9898\u5DF2\u5168\u90E8\u8BA2\u6B63" : "\u8FD8\u6CA1\u6709\u9519\u9898" }),
        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("p", { children: group ? "\u5DF2\u5B8C\u6210 " + (group.ids.length - remaining) + " / " + group.ids.length + " \u9898" : pending > RETRY_SIZE ? "\u4F18\u5148\u7EC3\u4E60\u51FA\u9519\u6B21\u6570\u6700\u591A\u7684\u9898\u76EE" : pending ? "\u72EC\u7ACB\u7B54\u5BF9\u540E\u79FB\u5165\u300C\u5DF2\u8BA2\u6B63\u300D" : solved ? "\u53EF\u4EE5\u56DE\u770B\u4E0A\u6B21\u7684\u4F5C\u7B54\u548C\u89E3\u6790" : "\u7B54\u9519\u7684\u9898\u76EE\u4F1A\u81EA\u52A8\u6536\u5F55\u5230\u8FD9\u91CC" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Btn, { primary: true, onClick: () => group ? enter(group) : pending ? start(true) : back(), children: group ? "\u7EE7\u7EED\u7EC3\u4E60" : pending ? "\u91CD\u7EC3 " + Math.min(pending, RETRY_SIZE) + " \u9898" : "\u8FD4\u56DE\u8003\u8BD5\u9996\u9875" })
    ] }),
    !!all.length && /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { ref: list, tabIndex: -1, className: "ex-error-list", "aria-label": "\u9519\u9898\u5217\u8868", role: "region", children: [
      Object.values(state.errorCauses || {}).some(Boolean) && /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "ex-actions", children: [
        /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("select", { "aria-label": "\u6309\u9519\u56E0\u7B5B\u9009", value: cause, onChange: (e) => {
          setCause(e.target.value);
          setPage(0);
          setOpen(null);
        }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("option", { value: "", children: "\u5168\u90E8\u9519\u56E0" }),
          causes.map((c) => /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("option", { children: c }, c))
        ] }),
        cause && todo && /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(Btn, { disabled: !all.some((m) => m.pending && state.errorCauses[m.id] === cause), onClick: () => start(false, cause), children: [
          "\u91CD\u7EC3\u300C",
          cause,
          "\u300D\u9519\u9898"
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "ex-error-tools", children: [
        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("div", { role: "group", "aria-label": "\u8BA2\u6B63\u72B6\u6001", children: [true, false].map((v) => /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(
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
              /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { children: v ? pending : solved })
            ]
          },
          String(v)
        )) }),
        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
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
      !matches.length && /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("p", { role: "status", children: query ? "\u6CA1\u6709\u5339\u914D\u7684\u9898\u76EE" : todo ? "\u6682\u65E0\u5F85\u8BA2\u6B63\u7684\u9898\u76EE" : "\u8FD8\u6CA1\u6709\u5DF2\u8BA2\u6B63\u7684\u9898\u76EE" }),
      matches.slice(offset, offset + RETRY_SIZE).map((m) => {
        const q = qs.get(m.id);
        const expanded = m.id === open2;
        return /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("article", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(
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
                /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("span", { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("strong", { children: /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(MathText, { children: q.stem }) }),
                  /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("small", { children: [
                    types[q.type],
                    "\u9898",
                    /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { children: m.topic || "\u672A\u5206\u7C7B" }),
                    "\u9519 ",
                    m.errors,
                    " \u6B21 ",
                    state.errorCauses?.[m.id]
                  ] })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { className: "ex-see-error", children: expanded ? "\u6536\u8D77" : "\u770B\u89E3\u6790" }),
                /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("svg", { "aria-hidden": "true", width: "20", height: "20", viewBox: "0 0 20 20", fill: "none", children: /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("path", { d: "M5 8l5 5 5-5", stroke: "currentColor", strokeWidth: "1.7", strokeLinecap: "round", strokeLinejoin: "round" }) })
              ]
            }
          ),
          expanded && /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(LastError, { q, rounds: state.rounds, act })
        ] }, m.id);
      }),
      pages > 1 && /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "ex-error-pager", children: [
        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Btn, { disabled: !page, onClick: () => turn(page - 1), children: "\u4E0A\u4E00\u9875" }),
        /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("small", { role: "status", children: [
          "\u7B2C ",
          page + 1,
          " / ",
          pages,
          " \u9875"
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Btn, { disabled: page + 1 >= pages, onClick: () => turn(page + 1), children: "\u4E0B\u4E00\u9875" })
      ] }),
      todo && !query && pending > RETRY_SIZE && /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("button", { className: "ex-link ex-all-retry", type: "button", onClick: () => start(false), children: [
        "\u91CD\u7EC3\u5168\u90E8 ",
        pending,
        " \u9898"
      ] })
    ] })
  ] });
}

// src/projects.jsx
var import_react9 = require("react");
var import_jsx_runtime12 = require("react/jsx-runtime");
function Projects({ projects, deleted, current, onOpen, onRename, onCreate, onRemove, onRestore }) {
  const [query, setQuery] = (0, import_react9.useState)(""), [editing, setEditing] = (0, import_react9.useState)(""), [name2, setName] = (0, import_react9.useState)("");
  const [archived, showArchived] = (0, import_react9.useState)(false);
  const [removing, setRemoving] = (0, import_react9.useState)(null);
  const [purge, setPurge] = (0, import_react9.useState)(false);
  function confirmRemoval(project) {
    setEditing("");
    setRemoving(project);
    setPurge(archived);
  }
  const rows = (archived ? deleted : projects).filter(
    (p) => p.name.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())
  );
  return /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("section", { className: "ex-box ex-stack", children: [
    /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "ex-row", children: [
      /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("h2", { children: "\u8003\u8BD5\u9879\u76EE" }),
      /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(Btn, { primary: true, onClick: onCreate, children: "\u65B0\u5EFA\u9879\u76EE" })
    ] }),
    !!(deleted.length || archived) && /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("div", { className: "ex-switch", role: "group", "aria-label": "\u9879\u76EE\u72B6\u6001", children: [[false, "\u4F7F\u7528\u4E2D"], [true, "\u5DF2\u5220\u9664\u9879\u76EE"]].map(([value, label]) => /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)(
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
    /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
      "input",
      {
        type: "search",
        "aria-label": "\u641C\u7D22\u9879\u76EE",
        placeholder: "\u641C\u7D22\u9879\u76EE",
        value: query,
        onChange: (e) => setQuery(e.target.value)
      }
    ),
    rows.map((p) => /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "ex-row", children: [
      /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { children: [
        editing === p.id ? /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("label", { children: [
          "\u65B0\u9879\u76EE\u540D\u79F0",
          /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
            "input",
            {
              maxLength: 120,
              autoFocus: true,
              value: name2,
              onChange: (e) => setName(e.target.value)
            }
          )
        ] }) : /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("b", { children: p.name }),
        /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("small", { children: [
          p.files,
          " \u4EFD\u6750\u6599 \xB7 ",
          p.papers,
          " \u5957\u8BD5\u5377",
          p.id === current ? " \xB7 \u5F53\u524D\u9879\u76EE" : ""
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("div", { className: "ex-actions", children: removing?.id === p.id ? null : archived ? /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)(import_jsx_runtime12.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(Btn, { onClick: () => onRestore(p.id), children: "\u6062\u590D\u9879\u76EE" }),
        /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(Btn, { onClick: () => confirmRemoval(p), children: "\u5F7B\u5E95\u5220\u9664" })
      ] }) : editing === p.id ? /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)(import_jsx_runtime12.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(Btn, { onClick: () => setEditing(""), children: "\u53D6\u6D88" }),
        /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
          Btn,
          {
            primary: true,
            disabled: !name2.trim(),
            onClick: () => onRename(p.id, name2, () => setEditing("")),
            children: "\u4FDD\u5B58\u540D\u79F0"
          }
        )
      ] }) : /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)(import_jsx_runtime12.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
          Btn,
          {
            onClick: () => {
              setEditing(p.id);
              setName(p.name);
            },
            children: "\u91CD\u547D\u540D"
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(Btn, { onClick: () => onOpen(p.id), children: "\u6253\u5F00\u9879\u76EE" }),
        /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(Btn, { onClick: () => confirmRemoval(p), children: "\u5220\u9664\u9879\u76EE" })
      ] }) }),
      removing?.id === p.id && /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("section", { className: "ex-inset ex-stack ex-delete", "aria-label": "\u786E\u8BA4\u5220\u9664\u9879\u76EE", children: [
        /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("h3", { children: [
          "\u5220\u9664\u300C",
          p.name,
          "\u300D\uFF1F"
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("small", { children: [
          p.files,
          " \u4EFD\u6750\u6599 \xB7 ",
          p.questions,
          " \u9053\u9898 \xB7 ",
          p.papers,
          " \u5957\u8BD5\u5377"
        ] }),
        !archived && /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("label", { className: "ex-check", children: [
          /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
            "input",
            {
              type: "checkbox",
              checked: purge,
              onChange: (e) => setPurge(e.target.checked)
            }
          ),
          "\u540C\u65F6\u6C38\u4E45\u6E05\u7A7A\u63D2\u4EF6\u5185\u5168\u90E8\u6570\u636E"
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("p", { children: [
          purge ? "\u63D2\u4EF6\u5185\u7684\u539F\u4EF6\u526F\u672C\u3001\u5168\u90E8 Markdown \u7248\u672C\u3001\u9898\u5E93\u3001\u8BD5\u5377\u548C\u4F5C\u7B54\u8BB0\u5F55\u5C06\u6C38\u4E45\u5220\u9664\uFF0C\u65E0\u6CD5\u6062\u590D\u3002" : "\u9879\u76EE\u5C06\u79FB\u5165\u300C\u5DF2\u5220\u9664\u9879\u76EE\u300D\uFF0C\u53EF\u6062\u590D\u5168\u90E8\u5185\u5BB9\u3002",
          " \u78C1\u76D8\u4E0A\u7684\u6E90\u6587\u4EF6\u4FDD\u7559\u5728\u539F\u4F4D\u7F6E\u3002"
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "ex-actions", children: [
          /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(Btn, { autoFocus: true, onClick: () => setRemoving(null), children: "\u53D6\u6D88" }),
          /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(Btn, { className: purge ? "ex-danger" : void 0, onClick: () => onRemove({
            course: p.id,
            name: removing.name,
            archived,
            mode: purge ? "purge" : "keep"
          }, () => setRemoving(null)), children: purge ? "\u786E\u8BA4\u6C38\u4E45\u5220\u9664" : "\u79FB\u5165\u5DF2\u5220\u9664\u9879\u76EE" })
        ] })
      ] })
    ] }, p.id)),
    !rows.length && /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("p", { children: "\u6CA1\u6709\u5339\u914D\u7684\u9879\u76EE\u3002" })
  ] });
}
function CopyMaterials({ projects, current, act, onDone }) {
  const [from, setFrom] = (0, import_react9.useState)(""), [files, setFiles] = (0, import_react9.useState)([]), [selected, setSelected] = (0, import_react9.useState)([]);
  async function read(id) {
    setFrom(id);
    setFiles([]);
    setSelected([]);
    if (id) setFiles((await act.call("projectFiles", { from: id })).files);
  }
  return /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("section", { className: "ex-box ex-stack", children: [
    /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("h2", { children: "\u4ECE\u5176\u4ED6\u9879\u76EE\u590D\u7528\u6750\u6599" }),
    /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("label", { children: [
      "\u6765\u6E90\u9879\u76EE",
      /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)(
        "select",
        {
          value: from,
          onChange: (e) => act.run(() => read(e.target.value)),
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("option", { value: "", children: "\u9009\u62E9\u9879\u76EE" }),
            projects.filter((p) => p.id !== current).map((p) => /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("option", { value: p.id, children: p.name }, p.id))
          ]
        }
      )
    ] }),
    from && !files.length && /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("small", { children: "\u8FD9\u4E2A\u9879\u76EE\u8FD8\u6CA1\u6709\u53EF\u590D\u5236\u7684\u6750\u6599\u3002" }),
    files.map((f) => /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("label", { className: "ex-check", children: [
      /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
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
    /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "ex-actions", children: [
      /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(Btn, { onClick: () => onDone(false), children: "\u53D6\u6D88" }),
      /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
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
  const [mode, setMode] = (0, import_react9.useState)("existing"), [title, setTitle] = (0, import_react9.useState)(paper.title.slice(0, 110) + " \xB7 B\u5377"), [ids, setIds] = (0, import_react9.useState)(paper.ids);
  const [counts, setCounts] = (0, import_react9.useState)(
    () => Object.fromEntries(
      Object.keys(types).map((t) => [
        t,
        paper.ids.filter((id) => questions.get(id)?.type === t).length
      ])
    )
  );
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  return /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("section", { className: "ex-box ex-stack", children: [
    /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("h2", { children: "\u590D\u7528\u8BD5\u5377" }),
    /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("small", { children: [
      "\u6765\u6E90\u5377 \xB7 ",
      paper.title
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("label", { children: [
      "\u65B0\u5377\u540D\u79F0",
      /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
        "input",
        {
          value: title,
          maxLength: 120,
          onChange: (e) => setTitle(e.target.value)
        }
      )
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("div", { className: "ex-actions", children: [
      ["existing", "\u9009\u539F\u9898\u53E6\u5B58"],
      ["fresh", "\u540C\u6750\u6599\u51FA\u65B0\u9898"]
    ].map(([id, label]) => /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("label", { className: "ex-check", children: [
      /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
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
    mode === "existing" ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("div", { children: paper.ids.map((id, i) => /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("label", { className: "ex-check", children: [
      /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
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
      /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(MathText, { children: questions.get(id)?.stem })
    ] }, id)) }) : /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)(import_jsx_runtime12.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("small", { children: "\u6CBF\u7528\u539F\u5377\u9009\u7528\u7684\u6750\u6599\u7248\u672C\u4E0E\u6BB5\u843D\u3002" }),
      /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("div", { className: "ex-counts", children: Object.entries(types).map(([type, label]) => /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("label", { children: [
        label,
        /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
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
      /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("small", { children: [
        total,
        " / ",
        MAX_PAPER_SIZE,
        " \u9898"
      ] }),
      model
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "ex-actions", children: [
      /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(Btn, { onClick: cancel, children: "\u8FD4\u56DE\u8BD5\u5377" }),
      /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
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
var import_react10 = __toESM(require("react"), 1);
var import_jsx_runtime13 = require("react/jsx-runtime");
var slot = "conversation.input.model";
var noop = () => () => {
};
var useDraftProjection = (_key, select) => select(void 0);
function ModelControl({ ctx, useMobile, useDocumentPortal, selection, defaultModel, choose, load }) {
  const Menu = (0, import_react10.useSyncExternalStore)(
    (fn) => ctx.slots.subscribe(slot, fn),
    () => ctx.slots.entriesOfSlot(slot)[0]?.component ?? null
  );
  (0, import_react10.useSyncExternalStore)(
    (fn) => ctx.locale.subscribe(fn),
    () => ctx.locale.getSnapshot()
  );
  const t = (0, import_react10.useMemo)(() => ctx.locale.bind("model"), [ctx]);
  const [catalog, setCatalog] = (0, import_react10.useState)(null), [error, setError] = (0, import_react10.useState)("");
  const reload = (0, import_react10.useCallback)(async () => {
    try {
      setCatalog(await load());
      setError("");
    } catch (e) {
      setError(e.message);
    }
  }, []);
  (0, import_react10.useEffect)(() => {
    reload();
  }, [reload]);
  const current = selection ?? catalog?.default ?? null;
  const directory = (0, import_react10.useMemo)(() => {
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
  return /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("div", { className: "ex-actions", children: [
    Menu ? /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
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
    ) : /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("small", { children: selection?.model || defaultModel || "\u9700\u914D\u7F6E DSH \u9ED8\u8BA4\u6587\u672C\u6A21\u578B" }),
    selection && /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("button", { type: "button", className: "ex-link", onClick: () => choose(null), children: "\u8DDF\u968F\u9ED8\u8BA4\u6A21\u578B" }),
    error && /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("small", { children: error })
  ] });
}

// package.json
var package_default = {
  name: "@wtt/dsh-course-exam",
  version: "0.15.0-rc.2",
  private: true,
  description: "\u5BFC\u5165\u8BB2\u4E49\u3001\u8BD5\u5377\u6216\u7167\u7247\uFF0C\u6838\u5BF9\u56FE\u6587\u4E0E\u516C\u5F0F\u540E\u5165\u5E93\u3002\u6309\u9700\u62BD\u5377\uFF0C\u67E5\u770B\u5206\u6B65\u89E3\u6790\uFF0C\u7528 AI \u8FFD\u95EE\u6216\u6838\u5BF9\u624B\u5199\u8FC7\u7A0B\uFF0C\u6309\u77E5\u8BC6\u70B9\u548C\u9519\u56E0\u5F3A\u5316\u7EC3\u4E60\u3002",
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
    esbuild: "0.25.12",
    katex: "0.16.47"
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
var wattter_agent_default = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAIAAAACACAYAAADDPmHLAAAAAXNSR0IArs4c6QAAOdlJREFUeAHtfQmUXlWV7rl/VSWBEAgQQCASCBkYBMEBpRlUmnZaisJSUIZEcH6i/Z4+tZe2Srfdy/Y14kQ7tBAh4BRkWooudanYg4qoCDJlBgSVMZCBJDX8933ft/c+9/xVlVQqE8Guk/z37LOHb++zz7nnjv9fKY2VsQyMZWAsA2MZGMvAWAbGMjCWgbEMjGVgLANjGRjLwFgGxjIwloH/ERmo/kf0Mi3oSgf07ZompN1Te/3kVHftlur2Tqk7jUvtVp1S1U6tem3qSytT1b0itXoeT+PTE+mO03v/0vPzlzcBDl+wR1rfOyu10hGp7j8sVa2ZGMT9Up32Sqk9OVXVBAx4d4IC6AQ+CjdtVDU21TqwV9V1eji1qvthvzS123dD95ZUtxamRWc+Qou/lPL0nwCzr5+U6jXPTlX/i1NdnYjBO6yu630xxhjhKBhXDjAGusJY2zZkYmDc2a6x9YlBRkUIfqjTz1nyZ5C3QnRjqrr+I3Wt+H26412rwX/alqfnBJh96aRUjX8RxvSUKtUn1VV9cGqNwyBhkOsBDAZrDjULhtt7CUoc2JALkauYmk0CV6YmJpL03QgscrtQ4VP3tqtULalS6/vtqro2dXX/4ul4yGCPnj7l0PnPSgNdZ2McTsUIzNIeGgOufdu6osHDEGuHBquZAGiUg9rRcw62j7EGegO6TcaqSitED+ZbH1Dr32G1WACMBWnRWcs6oHfgRtOdHTjINHv+SUjsO/F5BZb2iViOEW3bdk8fN453jFvTFTC5qudesu16rEdVYMCZ5HYYfZAOVnMx6Ia4C/OrbwUUF6SB9pfTkrm3jMrFU6CcU/MU+B7Z5YzLXoql9X3I+t8gwch4H8jYhcuBBRTHR0MyiB9eYMbOavwKFaFlQVYGUTJJFyWaGn+MPf0KmEG0wNCqsDa1uq7HPL0oLTr75sJ6hyKjKztUUGnm/BcgoA8jl6/C8Rb55R7fLN4ampxw60LDg2bRK+NTuZwAhYKQzSYwVHOq0Eyqg/SFxWH3YgbS5XSgIbzhCMGJMLC2bteXpf7WJ9Pys+4Nkx2lHtyzpzauQ6/YNw1UH8bh/C04no5PiQNfcRHPJSddHN/7stSIUl+DkY00LM3ADbIzQVYeLEW7RKaet1mhaYcFcu3gYAA8buCqs+7nFcQn0uJlX0jpAs1okz+127JHT20ksy6fi739H7DUT0v1+tiJFFMEqaHJDSfsuq4j9qxiIwosG1QOEOmatYrxQ60DZKMN2rsthltohCblvnS+QAy1qctDQxc02j+pW+n96a5zfkvxU10U+1MaxIwrp6ZW+0Ik5wzbc/zkDkExuCbNDV3Gq70OSfaxdVFYRdPapgsegA2bfFAcJACI5wNImmUQkjGxNXs2QTUNlwMLvA7bwG31VLjf9EQa6LsgLbn3c1gNeIPiKSsM/akrM+e9qmqN+1xddR3ES6khSUNkZW4pZ1YtsdxaosVgwplkTzQ7pT0eQrE0wJ2LM5EsAXY8z74KjMAmXmcx/8YzFNKaZK6Y8cgHpsXtSryfUPdfi9a706K5D7jJdq+ayLen6+d+uSetmoBjfdeH4LYHN28sNxokH8MiMhs2Y3QOIfdaM83JFeEtzSjSsC3w2NU8IOI32KEYFxuUOEIzgAQoi/wUDLZZYFiQxvDQJG+NQ/j9CzFD35IWzfkv8bbzxiPdjl5nfX0KTu6+jD3/tLrGs5ac6RiEzglg3CZrQZWBc4dlu+NskV0q9mRbDaTlbEMyTtH/AA5HLhqiV5hwlHmqyn3czEHj3GTI6QmEkgM7w7e6KkzG1XVqvzMtnHtlCbs9aKxD27HM/MqhuDa+FrdtT6rqXh8BZsXSxkiMgsh5bEsxMtaoNoGThw8HuRnoRkyqY2l2XdNw4MCnrkchO1MatBWANOV4OMUOH6YFlkrnRJXj8XjQ9Jq052v60qPXbdeVYPtNgBmXHlt1jccxr+vQlPqKdHtWUDFBEhQTwjjMJv5bpeXbxogWUTj4RsdhoZA0e1xhYiS3+HhFG+MbVdIdSkBsJgqjpqbXMuq0JNqQToeeVqq6VVU9f512P2V8euyon6Z04xB1Ymztsn0mwKx5J6dq3NW4S4bHsnqq5nsquuM5KzvGAbTkduagSLEPtiWZW5MVVoWpVgWpdjDdpfEMqYzCaN7vt5WFetDKOM3wd1o5kirqe7tQMo7hdYpxS7k17oS0x6TdMQl+uD0mwbafADPmvQy3RvGQJO2RUufJnlLIHPksYGJIF8OU00aZD4Fdx6Nhy70LIJWtZTfbiVCWh0MN20Ld7a1ChHLcgGafmgmdmNmGkcpQxhnc5LQhZS0JCxK3DjkJXoBJsFt67LofZONtRGzbCTB73knozAL0dff88Kac8sqF7e0dOfD0RJpsUpQalnhCNZNo+AxlHTNplNSG7wJDQndjle3lYUpe0A1QDKUbZoEjZHZjmVnlJMh2wOMZZTXuhWlPPO1+9LobC9FWJ7fdBJg5D/fze65Bb/bEc/qm9+x0zoCz1Waybe9nkxcHln72GRTPqkkWSJJgBM2c1uJoK2bGNdaQLUefiq6X66wowQZamQ37AqNgO3CD3yFjo8Rn9Own+06STxi7Xpx2f/Wq9Nj1v6D2tihlBFsPf/pXZ6ae7h/h9uc0LfvF5ViHE/RWAVDukbDvLLyE4mhr2E1p6GUVVVC4LOtqUtkjlE8k8il3/waJLfU2WGziSbfUyTGabSA0d6/MgnzjlQjguoHkFA1uK1I6LCaBzSw8Am2fgZtFvGm01Qvfd9q6ZfqC3VJ315W6px/H/OjtEE/MhA2WUVTwSSEJ21ZsQkQLWkpgMYEgkg74kXrLc4OvXWvI4BPDR0PwsZI0vkhRg/jlZAo/pbl8ZkFgYFI5TxXAzCt9lb6pj3gbe4p7qlb3JWn25UcG2tast/IEuKCVetZfjMu9Y3CzB8EP7twGQmdC0GnT9t6r0diTG3nRHl8kLvg21PRR2pH2NuJpJKFXImdNCjuK9moY2zW8eRQyRwv/7eTQhpU68tPRf06CGG5KLVrpyVNDNY4VG/O4B65G5qUDvzq5kW0dautOgJkHno/r/LPr9nqbxsVUHjZc5o7JUwbZWUucdVtbJTJSwyRbohu0xoq2oRlIMRCmL2nGcF20bVjQJktVJhpHoLKe+2l8+15LMy8x1NFmbfrWL/E1edDOdkEU1tCp27x07nluGtd1YYm3NejwuOVYB8/7q9Q97oeIdiKHlZO/6Abwrfuq6JVN1BGASz0OWBbqzoSyDXHcPTa+IxRYxBY8eCUuNTUnRWRUJ+CTQaPIRooWX2DIDJsmtkFAbt/htLOB/mLCyY3ZZgQ4MZpZ0y6hNvts8SAwvRzTNzctetN8BboVNgpli3H4lm6760Z8oeI5caMnMCOpbLMjTYe9x6FY1NKJvYN8RcnFyqaUcLCxRFIcSXXVAssmCwAax5IyrsAhwxZkM7QBKOKjYpSMYwyFRjJPHlNoJonruaJB0YPlw/oUg+yOAjQ3KecEbVW4oHoQO9lxacmblhrylm23ziGg3f0RvMDzHD7SHRwOGfGJTrNmviwN3FqPG2oQilCbwac0Bl90bKDnO67qoJm+GBCqsgiStbkGpaispnLmg2XcITVViMPIrKZZIJuR5gUUQy6QciN1l0YIQCnda3JywvJyutW9T2q1PlVGXsKNlt7y+wAzLj8WD3jwmlM/X4sd3n9mZ8K6iCZNLGXRaUuhNCmMD5GdLlcVsYlG1eG9F9zQcGU4pp0mAUX+KScLWVY4zB4bbYJNI/svTmlLPouqxsB8uoT+WVjFJ9qszZMp2bYN++5D0p6/XYabRLeazuZvt2wFOHzBOOxan8Q9/gmYnkUXi4Asau2BTnpGvG/DWFGPJxEdAw1m2JtJw+AeIl4odLh3nJxpa0sVm+GiJlYJRToGP0vAFL9QJFnaFqIckSac45fy3Cf3VcywbGs69IFJkKp/SgfP3zsLN5PYsgnQt24u7vOfMNzS32SHqbM9JycHRNOZwZGHxPnMmAYPNUUcMX7I5q7rclAQc1sUNvERIjcu9unSKEoBTdVQCp+oORHtQ3v2xNxz2ci4RGKDHyro08g7JpnrWYVIQEjO2hABYFCxFaPc4FBQt8Y/M3VX7y3Zm0Mz1M0r9mLHrxHzNLvP71BRMXG5Q2Syy57ADXg0U7eCOiBgZdOnSSJxUCjcWDF3Ggv6tTuFoMB3BLLVJkzwYtVhFPRQLmySeSDSVwgWRwcu7CK8Jm65o6vsS41o6VtG1IHnCMYUzIK87A+E0lI9jvcpX5Dunrsoq46S2PwVoO59h+724e6GEsPgLBc+cIzEGeiRDX3ZeZdRK9RAq/M5ASYgj5S1iOQGBSUp7WQLOUBDL09EyCjO1t6WCfhWoB0KwUJNFvX0CbkMsVFdKLtewzcF4go77GXCRkRKw0KYSRCig0GfTGr3ZDw8/IBgNnMTiKMzn3X5/gj0NwhqH0ZSGhNQx++CaQNgriQvOkxZBEEg3i3LgBpE66uUsgB6MMpNGZLhHAF6Ugs8sqUheQRoehGHoKQHPm2hKzsZGr7aQwNwdAeXkvtwmp5sfIFjUN4RNIiX1eFXcm7ADyySYElkuuSsAeP5afGcu8J+NPXmrgBvrbp6OgdfHeAChlIk3brAHkQ/jCY/htpoMoJDZdMD1UmLgY0ceUOqYJQ2oVLAhImxfIJ4FNEirpLPWKgYRg0BCgLyUVm3SbDNTRQT2iEF6JAFnnyFrpzR3BwRwVixY0RAFOBTuqBm1TMRvHeF19HWHXCbZHzI5XviGc8tuBZ9pj3mZUdpyY11wgLNKQ2uaxi/GWq3gymT4AhoCLREjcx0hunmSjAlzF4RSiiLhQ1rK5Hy8OhGNAepQXCWVTYgXN0iyII0SEJRufASrRDZ4LqKXGtDNRTzFP7kJ+MZgsmoG3b4wklKOBcYODrdfe49lIymjH4FaKcz8JIHBt8yrfjCI2PyuGIwI0zyM+36siWMC2LOS6xM2YTo8BHKUCr5hIh2cy3uwBDY0muu5CeUZcWG6dpEQlsTkLVJOG2l4ZAyA01LfYLvguBzJilV3k/BwkYzTH1kwzDkyf2RE6uHKRAxojRnem8EQHjDGucCPW+Uwig3o5sAfJ8/pfOw52c3DMUDcV7ORNYpCZsYpmP9J11+Cm2MGrtNqXWfW6OoJRRtyG1WD2dJt9GmhRXypFMI5Qn+wpZtE2OLUSNfHGsKiDyNK4iwE4NSCMorCLHIJhEl+3e/MelcHvmRWochFOgTArJrfnm2bp+Fp4X4+ZvRldFNgDU7H4c0HK37/REQk+OB2Oy2xFnwFow6oA2DBY8b2QcI9VzBTKztuGRRk2niXqEPmVHcgVfGRUN7M/Vp7B+Lzr1lPgcLOgIwc04nsljMLwkqqOXxUxolwAymsQ45a+hYAgpm6TTkLpaokIPd2fI27gtUra7D0rielxTAm0SObgK06zNx6bEBGyTGM+ZV7myzBHLxtYWedWcp24O6CRHPyG0ALPecdMpGHhRD0wA7L/CpK0TxnRvuhCMpBMEMS7czR4XU9MJKdmL59MowIHJSMnOQH/JN1uCBhUa0YzJF24RsFXZ4UITXyM4Cc1SlwRzJ7Iiv7V6tH7gNJ0FT7eTPDYCgUMr+UeTIqiDLYr4e2N8cQjrdulEX5hifUnDAZMg9n2Tsv8GGUCaD+AWoI2IcTDc0BethBh2+iEm9Ys7l+DWHYNC5vJPhTvMkI8O95z5nJVOOyUEb9Rl16dQhyyryID33YKha7x6u+3qPSMvf+mBpszEaX1zfxLJ24Hj8WgcGv3jip2jgnv3kx8lAZF8sOJf3tdNuu3WnI2ftibfG8EVpl9dtnxCtFn5PYSDd88d16YEH1uAKBz+5IjAOhq0ceW/OTojNfYQBDF+EgVgVIhsdqh54mJpDHdbYPRZn5UbT9pgocV2ubMZ1Bt6En7hLdzri4F1TD74KSDDc9JMS8Vst/E4hiKX3rUr33bcGL4BxgaUHCKkQk8R9uMQ0OsTIUNW9V+qqToTqVVTflLLpE6CVXt3skQ7tmbCg0HUGxNDIcBlYRmKvnz5tl3TtF/86HTl7Nyqja2YpNHbUM/7Qo+vS+Rf8Mn37hntTGhcJAQ7AMp6HEBX5LO7WCDDVFnawyslkw2WodM8YODodSGrFhrLwVVImN8vwxLfiDpi6U7rq8yel5x+xJ1TcOmYrgOx/XT28ord9znv/M/3gxvtSGs9z7Qhea5H3vfFMf+XcYFs2HKdRTABmd+QydcFOcHeizjaL7tvZlZlH16NLAZr5ve102sunY/B3x0sNPIhAQqFq13LePlN2qj770RemvfbCj4QMFIcLyDuX3vBiicm+gujApi/892tEqWQ5WzYdw5TIxiWlXhmBbeiU8hAS0goIrGYf/z/PScccOYWzToaMP/8jTTaC2muPCa3/deZMmLIv+HjFWvcexMjIuRWHNEnwi2mYxCekGVfuapojbzdtAkxcdzj2jOl46APE3MMchEVLPqe2dXSIa7zMct8DK8UOBLOglSXCDgl42Nlu1/vtvVN19qkHp4SJw8J8DC486nHVoCwwmVH7DkHmdJrZMmVfUuK5CD+cZDYSVjuaFgS3Jhr9xMcGpWBIj1IUKuNwd8ghk9NpL50GaE13ZM9iKiex+u78ZQ+sQec9blXhzXBNEv0NHrnulx7q1gF4QLTJbxBv2gRI1XE4ION7/L77sJMozJmVCM36nrMUcVGpp6v63s/+lO5Y/Hjdwtcg3dDNvQn4BrJObz9jdtplMpZDJCX4pWHwog4ljWWnAwuWk2l9f9pl56500AET06Ezd0vTsERPGA/UdXj9HoOmHvhksMFpgLIfOOIBTLGQmQWZ0AR755mHwBd/EYQY1LfoVReqTMfjK3vrL3x9Ic4B7B0d02yUrE0U54nBTUjoA8IWTiIqjNcmlk07B6jTiwbv/cPhe0oURxMYA0aQONdZ/djadPGVC9MX/wFfGoqOlEBQjamBfaaePX236tSXHVhfsWBJShP85SX21zJqljQo7CwG+mTxmgOLyfU3J+6fzjl1RnrhUVMSDjM6Ee3tHUgPPPRk+q9fP5TmXbU4/eo3OIHuRlriale+5LREtLRntvlRkxv4O+DAXdJZr8aimYOlwEtBioOlbP51S+rFC59IaSf8jhDkDaLZRG61wsK7zl4Cxyej2WgSHxuuRqoDYsN6R86fmNYl/ApmmpE7w6QgyhgsGtO5hcWW8u0LhrugDWLbdZee9KurX5lmH7RrxUGWshkHiFjccKX41W2P1iecfkPCOIExTLiMAyIDIpEp42KPnz59crroQ89Przn5APCoDh3sSuFWgWOzvnegvuSbd6W///Rt2COxIuCnCTdUOnwanpCFvXYgXfD+56SPvfvoqj2A5SuUh4FDH+Xread9Jy1dtgorJRdlKErXcqweYaPBR3+ji5oELuTazKObJ2lJmlAflW6bs2ZD8Qd/5EPAk61pcDTVVgA30+DTvQUTAVEafbRgvB2phreVj65NX/rWYgioqegbI4cPNk4F6ucfMSWdfPy+OBfgDFAWsg+pOwSzwog6Cpb85x09Jf14/ks5+Dj5bOO8rF23B+yojEMzji4850Abm3E9eKw251nVdy45Oe29B1aBvg3/mlunJ/QluoMwp+y7UzrvdbMYL9T4H7Ot8+gptoVbVVdctzQtXYS9X8t/ZNBq+gmOZhIYISG6AXFr84zjhAvsqWlt0mynxsbKyBOglWbXqZs/sS53g8G4/9m/RhIBR6gdgz2+K82/enFa/odVOBfwZR3IWgxoSC8NgBaa88/BOSjuG+R8lgrsumVCYosCIP0Dadq0Semqi09OB07dpRoYwKgHdPgx5WxCBWDVxz937+rSTx6fxo/DJNCKWioGzV6XBS0yMFHPPGV6eua+EyvMKeO5iP5zAY97/xM49n/+yrt98E3Kk1tC2YdbTwlIYgSO9iFJqZCnP84DMV5dXLFHLiNPgCp+lBluw3PuOiKyKOGpxVeDpMHZyGKhR+0tdPqxB9ekL39LbzEZE1ud0Qd+1MDggJz8V/umY47Gz/3zJE7DWCjIk23sOt5luNb8xPuOSgfur4FoDCIotwO8qFDQqoCRe9VJ06o34yROJ4folsyaDWyilw7ECuFNnDwuveMNsOO1bhbRMCZMw2Wnv/6dpWnx3Y9p6deAenzUio8yCL6hsI69HbTrZ1ckauxYA9XsDt4GGiNPgLqeqbmVPVlH1A041+WQDzyHX3w4U1yUMx45DwkauNHxVZxw3f+n1bwiaMZ0mM5wQHp6WtX5cw4DkKNFLdzYcCUAzQ/2wuNfuF963SumYxy4GzJR9ANSOtjQFz6aeJJTK2IlUaf3n3do2mMfLH64mycQKmiO09g4CtmxeIVx6kunpUMP3g3nN35IzoZu4sfGFm44rVrdW38OJ8U64YS/UCUVk0H4MnUqfAUcOhE62ciQpkNlxLIJEyBNzV31SRA3JopYlBZ6i2DUz+hRKSCN5fyhP65J/74A5wIcggByfR4vczoow8i95uRnplmz8TsT/Jociypu4uNMJLLCX4D54FuehW+o4+aDi1nHYFOzLFRRkQ4p3aauD5w6qXrbG/GTRuv9/IPyUPRag0UAfHpweXn+2c2Opz7khAhWVgoZ4/b17y5Pd9/5KAxxqEESTBU1aO7jxjFwctQXuULLx4KOmWv1jaoE0afaGucA+Fs7VcVXvxS4BShSGw+I/UQM0OE08GCoa1amP9gWX3RMl+Dy7s8Pr9UqIGUq0V5VY8ETtUkTe6q3nYGlVRPA/Ag5J869Ye8/8dj908txyRd7f2A2PoBdBJc9BcGOWefqd599SNpnf3zd0f16nz1CGqDnZK7vSy990dR0zLP31kkl8fXauu/xipUbmHDVW/1kX/3Z+Tj2d/E8yPxhm0sOhZwQ+MRolMw/J4pUZISNgqzxnQF8W3uEsnGF6St2ARh+28fOhCIOYnICNm6HnOOaW4uPfaaFjIxGE9fZf/rD6nTpt3GNT7QsQJNJo7NwqLquz37t9LTv1J0xGDwXgDyMZE4bwCCfH3jr4biUx94vFWxFuPogmrOXpRlYNQWNK4O03z47V+86B6tAL64IwtZV3JLW+HJUnf52zqHcE7HqQBL9YU3FaIuuqm9i77/rTjv2G5wphJrxzCzmEHPOwkok/RCPG9Fea7zwm0yHH4ZkbbxsfAK0JuJPs9S72EA3oTUU/cIpGFqCPC6PSp5LXdHqBSl8cM37pW8sTA8/ti6vAhqQ0ogdRJuH8n32nFDNOQ33y+OOXdFxqnEvfMlx+6eXncDXFe3Yr8lEWVmkDAZwY+Zll5K5glX1286YlaZOw+11nAvomFImmzQekB57zH7pxS/YF/nAyxnsI20DNGqw8PQPe39//ZnL8RIvVgLtSRaIR4gMwNYmpm2zOQRGZw5sTN+N1eYJKPiT0rp1WzgBumqsfWknRlSOm8ICj8ch8ZUozlMdA4aGCSWpKHyqebhYBe6/Z1Wa9207F1AeNN2hTR18tLaYMY3qt79hdpq8F55Nxf17MinHpoVn6v/3zYdjVfWzUlqwCKsA8WhMOGhLnzIwPlcBPpx6z1xbBWxI5BAKgdlOfzv3MJ1zxLwTBAML1XCDlC343rJ0x+089vtlMOPzQt9luIUIGn5XOft1IxlYN02kHkzA2fMWToA6TUA4WNyUXw2vueSAFqGRVGf5MEKS3G0SLKFtyxlamjkQYBXAPfD06ApfBSCyvJmljqMEQJNXBAfhmv51rzwIS7IjU5lCnKi9+LhnpJcej1cWqOjs5oSyOWBZiglqJftzyGZSZ4X6za+flQ6eiaMhVx/XkxTtZ+NR76tejHtl6LyvhG7IfoLkhxWA164bqD/HY3+x9pqNKcp32BR+gowpYIiWRvaH/zR55Et0D+5y4RJm46UIYzhF/tGGGqeoViIItuRHDFGhgfjx61bMEHLBkTQ9Gw/y2VYnAwSrwH3LV6XLr12aJUyIdcg9yojWbNfpXWcflnbaDaG1cXZuo4dnIF3p/W890vZ+qskxKoRhMZCWOTZDS+fAQe721OTBZI/J46v34rKweZvJwSA8/+zD004Tuu3Gj6ApQyGGk2rCydU/uCfd+nvs/bzJVAqpnn06kduEEli5P9DCPyWUeEx0K3XhG9sjlI1PgHqgCCGQjOX94g6vf5YO28u4I1hsnAMmoXWRi84W7rlffMVdacXj6+2+gCv70LFlBQD0d9Qhk6tXvAgXJ7w8Y9bW96aTsPf/zfH761EyHcltjh5xgA7//H1mHIvxsZqHDDroOJWlcraHU5RzXjsjHfYs3JDiLWI6wJXBwTN2Ta9/5TRay6U5yYYZgxNs7br++qJ5dxowXZpbizVHB/EGS5EReGO2o0/sH71aWwdnHBNbPBnYaBlhAuAXnXlR3VHMhcVvHSUHobGS0Lg0QpBqQIpaJNOE/6TVphpWgeVLn0h4Ikaup4WCohAZBlzdWd4z54jUxTdncC7A28TvPfcwvFbXnIE3IIU/2HPw8fpV/Z6P31S/cu736n/8/O/qFU/04od64ZhZjFKQjJfDO2mXnur9b8al6AAmAC83evvS23HXb7ddxmnvL00sEwGmXlXX/PDedMutD2Hv92N/IzbKphCdZYlPK7TJcz4qTgW1sJE6awSgGNR5nAkOMNCNl41PgKpah/VPIB2dg+twbm7DCcPCRGiyD0FEFTqszV4YAYwl/OKvLdRzcV4nW0+ILi0zdhJJqU885hnpFSdNTenR1ek1uOP3shOfqb2/nD45efQBW+7xS+5dVZ981g3p81+6LX3/xgfTxz7x6/S683+a1jw5gFerI5jCJz07m37f8OoZ6cQTp6X0yMo069A90nmv51s8MWLoV8QbUDRHPtatH6gv+ir2/hZv+hA0ChvuTyRp+zBLlkqXm4kaDcd0ZQMy82v8JeT13evDy4bqDUxFV5986s64VHkbEjNBQQ8aWMQb+VaXFD90+E+9DGl4d7b1SiaWC+Li8uixh9amqftP0itUMXiGZXABSzhOkhOet086aMbk9IG3H8m9065+BMtMwJK4HjNpnqG/6e9+mW6+GXvhRKwevAmDdw6XL35c5xQvev4z+Bs82UZhK6kcCGCB5m3pk174jDRl73Hp79/9PJ2UNmf+0XdYQldFXWtVC75/b/o3TgA8DMt9CgXUCtssZKrQo+0hEZK7l+oyGa6XURhsVePrYl2fTY9e/WQWD0OUfoeK+YeY+9f+HuneD8LoEiiLqDTGbLUFlEx+Gu1SzYWoUKwjhHNlXE/PxDH15m+/Mu02CSexHIysBAMhkQcC/zFnuEW7DV1oSi5oNNhsGDzmf/O7y+o3nn+jv3TpPqmOg9zuu45LP1/winTIwXhPgbceowTVQDV+4YOPlkO1cGcsSLiqrMeVwnFnfC/99nc8+cOkcyzGZ3ESIjMzXEnAC9GkBRLKpi+EwtxssNSlemG9fupR6Z6XrCtxBtMbPwSktBrHxRV8U9bD42gBw1qkWKwTIMQOTZsPlEqF26I0tmTSBh88j1+8cEX6xnfvYdsOcgEHjhUwyAMAB72NEcA86Rh86uXBhx7TsXJ1X/2P/3abYD0mg+MWg7Ti4SfTxz7H917QY+irsK8ko2l9Mb/+XgH18rIvo2IDHGBV1/7wPgw+/ug4VhtBRecdj8H7+BbGJWkxMS6d3kHfQ7J9kaqByZrxV9WDIw0+zTY+Ae44nVfbf2IGAl/ZCO8ehsJR0kLAAOx9dwSC/gWfwdGtVSIzsBNYlj992Z1p5Sqcf2Jg8uoQEKGf206ArySGnE5IU4zMfR5XGXfdgVuvOgELYyqRhuKE7nT1DcvTDT/9A9VNgVXgoW7SbmbyRzJ2SOjkeKkPcx77L7z0dmhRkQPImv9JNIXtYi1pBOZfFkBHjenWadp0UwA0wKvt7fa9DciGqY1PANpV6T4LlsDslUUkSIXjYYnBDeQ5EOpGtKWhKYeUGuYDFFaBRQsfT1/7znINhPiFywxnEILPA0Fh6QZNO/FbWV906R2+/NLbMAXsAVzWffhTt6TVa/r45zvUlexvGLMmL44HHe2lvnJwIvG6/7e3PAzfnZfkFjMRGmBRg2dBIVa+sLEulpYWal4GLV/Lh+nlENbIEyC1FnLmMo5ySyS7L26YTTgesQUBoRMxMEUHZTNIXTxc1vFu2Sos2zzZY4lBZq1/JU7HLuGAsDGqSlz6eYLJr1+J5xvt6KQ52Cw4Qbv11ofx4iru01MIdvgFkUvmsU9u2gg5DPgHc173X8iJh5OVUk/AMDAcXyDly1EKXxmXBPiNiNYwYpgRv5QZkLTQiZHLyBOgbt+OP+smyAg4omiCYSBwxkDyp3QeC5/xGjujuOVBJoeO+wJ34y0ZPi9X7wRPKZqA0r/otBkTAAiGFxXv9PzkF3+qv8n7C1jiGZt2zrARom8CD5Pgwq/ckRbfs5KTL7ilZjEKdGpxSUG4aPM/yjdvWJZ+9ztccfBFT8pyeE40LMmYAxb2IzQ0z7kpJjwzFZrWbxjlMHCWUPf3YtJh5o1cRp4AVboLp7p4XdW9Mha6z0F5KDkRjKT8RBCmx1aOlQ2xidjBxV5TpYvm3a5zAa0CjTmt3M7IIVtAcQnn8ffDn74l9fFVMuCZh0huJHFQPFglHsVq8dHP8jcY7eRL+BEe4tC0iP4HvwiCvvm8/8JLMAZdXPqHUSr0Iwcli6trjDm7bt23bcesNJaZUoATdgR4f+oat7zE2xA98gTYZe39GJyl+LNmFoacsEN05nVEOqSjiI4BKllmUqpIRAhnsq1CHm4MLbr78XTF9cvQKLosfbLwoUHUIkPIRlV9FS+f/vKmP/tlHwccBoBSF0CHtvxKZKsLV4urvrssfe9nD0DX3yuQkvkTKRBHCCDWFML3ldcvTXeWz/spG6TOdtEzKJi5CGxsioZj1E7mE00ZNOsBFfQXy1Pr9+mO01cHzsbqkSfAb97eh0huwu8CKKS85zN4RuRBlecD1lMoaFVwhRyFDItW0SaJj+xZY+n8zOV3phUr7RmBjAgXkNQhHbUUeMhtpT8+9GT9z1/ALYxuXncL1KTQD/Oo2adGBVyo4yXi9KFP/bY5ISx8NGuH+89A5nvFE+tx7MdNHxzKcil0jBcrEluNkG4sWtuyFZQR1HV93/FUiWXWuDvx30TdlFJEuFH1n7DTCAVuWKPAqyiPDi2jPDahKR6mVgRYphLxR9fEhVq0ZcsNVoEleF/+smvwpFDrbkA0y6Mg6dOhnaj++Yu3pQfuw07A428uWSl6YWZgM4ncs3L4GLxbcfzmo2q4NkPqSQPZkIH7bWDpvroUL7wuXbQCE8DP/HWymJFzNIKiXxiFVDXxhImNY3tV2MJKqS0lGIM2nlTV1Y2N4sapMjsb1hyofl7XfSsQHPSbYEvXNM4J1KNgcqiB3uteAO4LsK8sYndaN62GkjZXgcvuTo/orSFc3zLxnCxUc8R8+gEWT9x+eevD9bxv4W1bfZ0sFM1tJDTCIIRNPAtNrSDH9dT/+u93pKX32gmh2djgx5wgTwU2PGd88JEn7V2/YR73hiprZpFu+GGEEaVNNbZC1tBU5lySUZZTMwp+T6GuF+EhFZa+TSubNgGWnM2D4c12GGiAbS9ARAzM2MxOxEcSMpeEWXQg65EROo2teGRjT7xv2ePpU5fpqgYpDl0HRDM4HADcdq0/+MnfpHVr8KhYl5CGTx2hy95bTlPDZlTw2cYHTw4feXB1+rt//TUZ+bW1HAN1WABgUFX6l6/cnu5fjm/5cPknU/85xUJZ6haLZ4pxlVkwUGzdJMvQVqy+Va6VZNflCWBd/zDdc+5Gb/9mfBAbfxhUau512kT8TPmreEnYUdBJ9tMCkyR6qj7njpOrxwUhjv5JYJMFKiYNNLRIIpk3/+bP6eADJ6UjD9mT+edvDLgyPeDtB+z6fbhaffc/3JSuueGefNkHLZTwSU0Cmk1EHdJGDRx2irrwfefdT+A1lyq9BA+BcE6I052Ij9iYZ3wOjXLJVXfXF1x0a2rzvINFGIaurZHMg0KKpimL5TbGkbx0lenSsmDi9h98fjA9eu19gTlSvekTYI/X/hlu56JPO5fu5YAdjThCaDUlpOyjhAxWdFMq4hPSHDgtUfBbC+m7+Hr5ylXr08EHTEp77D4eKbfE9+OE7Re42/aOj/wyLcAdRHviBiP5M+fcEirwHdY5JuEWoNhGcRo71n/8/IF059KVaQZeDt1nCr555YNOddwzSB//4h3poxj8fr6ryBs/9BZQUNI/tSMC1mTYsVwibPyRmktcJSopoZFLYIGhXKQ78KWYC9Lj14/4HkBADIEMwbD17CvnYxU4B3/2Xc8/CvdSJ5it+A6LqnDAcx0WHSZscEgaWzsV5QLFJsALAL2bta437b73xPTcI/ZJz5jSjcNdOy1avjL9fvHKNLAW/dbjViZSnugPpWk0LsIBxJlJ2iaKrKSCje+xfA9x/MTudPThU+qD9t+p6ururh/485PVb25/OK18DI/e9dMuNMLHBz0Oapwo0TeD1ZZubNKpn9o0OaGM6VKdzdEyW9MWAPKOe+jtvg+lRXM+Ac4ml4yxSRaHfu1EHAl/jL9ihZUDQUTQyjYQ1EtHcmRWLs5Ro0voV+EaEhO6rRodHFcgD3YE5MuZWPHU5hdHccWgeMIMLO7Ng5dregjPQ2S0wT9OSeoYFLbRPxqTyS+JyDf2dJ7b6nhPIYtblv0zgSQigRcTw5gWUfhUi24FhxYJnf0hLvElcVTKsBLi52Lr3tZRaflZ9zaCkSmuVZte7ur5b/xO0C9xMqgYLUKYozVMfy3YiLWoRRZtBsCO8V6CgIVHSi2KjaQTsnhyx6d6vL3LM33Q2X9hEgNHVnw8rZZTMAPSXJBBCiVqEgJ3BiteWso3asahk02T2/4qhAYi4Bwiuh5azraYclJNqnilwE0xcUKMGqsyc3fdaAefEKObAOn0Abw88YXopOLi3oEdWkNX9oxseoiRafb56C+lSrTphbEfEkwkFVcTnY0zkVUaOWQmtm2DbEhsh9x8W5t03tkzIdhiY5bGKGiRnodi6I3jEahyWjOvsM8ejOdaQHIdjyfajSWOxm3e7K6/mCFGQYxyAgC5r//aOg3cyjcxI8iIMddFAHmyMGJOAtTRCc0QgIQO7a2fmAQizEPTWZ9UGV9gNOsoapsjydgmEmvTjQWYk825JhBOxNMxeDadHYlqNIgMEAX/HIqigKMGuxL7ruIo5NJjW8ahS3hKLBLpoMXCky+K5BlExTf3U31DWjT3V1IY5Wb0E8CuMT8Lz3Ts7lgH3USgPgR7UJ2TYiOejdQ56Ja3D2ga5mUyhO+pppyyxg4pd6OQmRNbYTKiJ9NU3YA4MI5By84NwDxaB5xDNLNt4jNO024oavIjTrNBm5PI9LR3kYSizlWyHiYFeGyCwn6CJ3919Uk0N6uMfgLQzZrx30ztfvzFkPJHdCzwiML7EU0liJ1W5M7NSwg7CZ7k2A62LZGpY/uF6YcsbNgWlkbfvqlk7ooBFYZxbZaYZ3F84I3GFm36I74NDlumH3FITlX/0JZW0nRo0yn8UIkFLA2w+zUNaEdH3Fcoa2WEjHKc+fNk9Ntp8ZybTD767eZNgPtPXwv3H0Vs/EEaLxF6tKEB0rjY4j8H3NOpicBO0Jw6rAXFhmgXgnaW+NwQIxeQfE8uFygz2dlIohgy9wFlYXKS8KNitGydEyDUyGrCwwb/O/y6jcRCD9wMZnBgm443PYbmiqS0A+1y5o52knLDJAz0PoEfiP544WHU5OZNALpZNOf7cH5NqvgDuFFsL2N0jDvv4RRDi3GHssnQwuBxz7KJYYpKtjYSk6kStmyQzm3ourr0bANvdBiliIfJ5p4UYt1W9EbwLMNu7M6yLDsO8E5X5FKF+tGzHB8EGSczaWHFoKEhJbTs+b4JY49Bi2f+0LkoLToXXzTc/LL5E8BC/Puq3fe4dgV2hkErcAsoSC6G0ZFyudNyFrGHPdp5hyZkgISe1zHV6M+SNsg9QbKAIGahwVfLgIwLxcJPNoNK0EbZNLVBNXtuaUo9fgJGcaPBtvF8wjUMGMBCnXVr6ofcRZGLvINQzhPwdj/eNO3+DFpbVLZkAqS08JyF6NY/Vfi2i7rg/bBUNHExZhUfzVATn7zca2hRWBRrGkLGQUo1qaDXyaO5cTIMsMNf5hX4RkKnFCoes+KwNSJDHxwNMWx4qRv61OInrKOmNgpE5sGaHVsPxqdMA0ElnYjUeEej/t9pydkrO+w2o7FlE4AO249fnOren+LvCKmH1ilLkSUgEtJEF1JyNP6NKM+F0GHdYAZXrnICQ8f8GZg0XT2sBtc2NoZehKAh5BhIAiJ6YF7BB5DxDNH4zeQQNwAysHt3XII7Rxo+5llbQiz5mgRc+o2BGid+AwMX40/I/7hR3nxqyyfAkvesr9vVu+p64FEkBat6zNume0ZR2gQqXqhoFtg+HV2lZhaTRoOygKCX+EdN6uZPEOCYvg2OBUA/jkQ9Lw3pHsBg3uk3ZiW90JYnf0Q0HItC3qVL/bABgMNJN0MT3D7CL9RDHyy3pREBUXjV1V7/Wyz9F6C1VcqWTwCGwT9aWA+8z24sOmTE7D1S3zWTrV/NCSIVLaGkZObJiX7TRRSH8CQHd1DdgDuEB1NUPhYdhuQZ3yOxYMAFEQMmRLb53+qQiRnymO1Q0aot4Mar+fI2KlvZLRzj2uR1DUYGso1vaXWdtzWWfvM0mvcBwmJDNf+U+Z6v3Qu/1HCMvqWZIzciD7FPeeMiOyzsmyeMfNuzJOncSGhITVJN3/CgLny2DNvwqMPiWl6JNcyGYlqzHqoKzlBmoWnRKz5wqWsRWx3GeJRtpLAcUDkA7TkKW7Dxj0+d2m/D1dePCLu1ytZZASKaCemDWKL+E1+BtjWXWURn2L28t4C2thlZuozmViY5/Q0/qDj+Bl5gM2ex4/uCn/0Q04pTSnDDDenGavqJUtKMWOMjoUnIKdFJRz+pwclBnj37N5sGs7AEqasm3vCp+/9fWjj3SrnZiputOwH469R9/efgcLCYlypMDktc+uV27kBnopqsNenIqk5o4KkoaLRY40MLsXId2IYVskbLAfPwxRCZhi9IDaYcwYa9Ehg3hqrD0gZCDtTGf1iZ/5i0WZ6PcR4fnvPjYc+30qTejzhnq1YbCHsLfcye/zx8jwA3itIUHA5y3zaKWkZCC7Q5hJH3bEs9IRawHK3czIRMQp0DYZMnI42OYCCKiYiNO5sonbyIJXzH4W1DDrNeRgaH/nhl1e77SWq3Tt2ax/0yjq27AgTywjm/xl8XOxPdWKn1ThmxgeHyp6Sx11EyTQKfop1J6lq23Sr2LW9S3JCioq3BV4MbtqwepG42jE9UM5HMFHzsneQ2Eo5T50qjPdoAoBfadhgMf+HB1YLttXN1Wd33CzxzecO2Gnw63DYTgMiLz/1RnXrnoDv4+296YwJMpiT2w+G6j4QVu7zSlyeM6ecEo2mXYyTKwUfbZ1gci+VRuKZIXBmpdlzSsjNpIFKqe/6Q2epMjtlkExIMAvzOFbxTVypUBZuS8GRdRosEP7zcq3u5E70uLTkPXy3edqXpybbyMXP+aXhj5gr0dmecxVqflWh3yP4iCgm4UWacqQZYSEpMmw2GCbsOUygql4Mtw7c7lA14qgWOaQOZQgGTGI4sqVqOYbLMNiKA1CkYs+39aDRDKWKWE8sD3+0b6LsptfpPSwvf/MfGZttQ224FiHgXz7kGZ7BnoYnblr4SMHPsszKIobX+KxuWL22FwAU2xAHZkc9iQIUDU0Fn5U5CyAI0VG6zN4/LJBBkghhZC/FazHTdcKmDUtpAIZZ7E5b6Zil14giMx/zeH+Md9FO2x+Azpm0/Aehl0bnX4f7lacjOg807BGWmoONNVkPTRpAi1YVpwaVSLuJjY6rc4qOBczo0YwKpTSv7MAazpSDsnSQLJcthovFjTYE2JKwMakpu6IZLM/zVT5zt934jVQOnpqVz8J3y7VOGxLZN3c64/GgsAl/DN1gPRWc9fwwBZB6ICCmn1zPNdiPTMh1Nh1DsoJvBcwzfs7N5EOQLQ0aFH4aDIaI8QFHrUBSqkNM0IHTsD3XaUC4FhyWLfJSsJmO90Yufper/l7Ro4kcT37vcjiVi2n4uZ3xlamqN/wruGL68qnuZDU9zGQpThHawcsYizCEMJTykBA1TguSBFKTv2fTqngvlBqKkNJIwDn0NoU8A6Gn5Rq2ocmiIAXa5Sb0C0/h8o6oP31+v3pMWzrmqEG83Eu80b+fy2HdWpkmnXJ266nG4V3AssoTDENPB9ERdpIqkBsDjLETiU4ZPsK1mu0l+lpU4DqeK/HKkyAwjEqJZO9NrY5c86oSt08QSduMA5vjPL3L034gf3zgjLX7Tz6j2VBSG+9QVXSG0Po1TkQNw2YM4sLAzIq6niszDiz3Pmwo45gqtxBhm44nPqefAlVgu4FTJOhbAUNRy0OkKOHFZaJOtQRBYGZRE4Yx7fXsNzon+JeFnBEbzRc5herjFrDLMLQbbLIADv3ogfkHrIuwTp9pA8FKRKeWO4zUHLUcKohxE6JmueS9pcbIu7cjxOWbqvqWAlmUx75JINFhuumYZq40cDI0HbBwOAICvt6eBn+FNyg9uyYucZZRbSg/fqy1F3Rz7mZedW7W6LsBVwgH4LQIOsmeTIZb7GNodg4qBIst9lppiSRcKhCntaMGBIVvWpKIQzdsF27BDp6kNw9olLX80qsZhp++/H+9QXpi6d/oifr6Fy90OUYru7QDxzP7Gfrj79XdI2ZvxpHpn0BgH/bCEgmMuy+HSPopBzXffinHz5PP6ygeYED485SiBVpO2gyZCObGk5RNIfOmbsXkIUIsS/kF0o+rna1uX4IMXOOc+QC87UmHUO17Rw6TqQ0jsKfxLEPg2MmLUTWCLFclXuhV9OereFQ5UM0rGzAYaOVeMqsEYbCZH2Mic6rGKhCnrPFPol19Zx8C3e/nLat/Czc/PpCVv2qSfbCshtxetFG4vZ6P2M+uKE5DO87GPn4IvQUzAXTIkGLtWOYa5ByB8lEyM9QGE6NDRUlEaR0TkhVLwHI6DK6npxJGp0TKxXtPmMb7u/yOgvo6Bn6c3pQYp7mjNob3e0SJkPDO/dhR+rO08jPxpeM9gfw1Fu49LO0jsnepF0xXbSanlhaKiaRNlMDOUm9p27EZPlOOAxtGFN1L58+/9+GGC1k3w+3X8YME1OLPHtf3To7BPT59y8Py98dXsV+DQ8HrsYcdhMky24PEVMP7me14bytHGSGEkyz1XE6bj3IAoXObtdNBaYtm8MTgocMDxAQB+jbMPaxGW9vr7ULo+LV52M/5QI3+w4GlVnl4ToEzt7PkHYcBPAOskjMaxqA/C27J4d4qFI8YJwfEgXRw02OM4FEiENgffM8ETS8wWzgaw+bsD/OUt0G38AkhKeDrXwk+I1j/GD0jhVfjxt+9IZ/QMcLTFuz1asx1M/8j5E9OT/Cvn9VEYoOdjMI/AYoC/H1fticHCj1t1tbhc+6hiSmBEOagqSAH/2yiDjz8EkBL+ykZ7BW5S/qFKXQvxx3d+B32+jn13WnQmfvj/L6f8ZUyA4cZj9qWTUj1hL4impNbAPtiN98JhYw8s45NQ2y84ctRbXesx6PhFye7HUqv9WBpID2HleCS1d34kLTsdv/c2VsYyMJaBsQyMZWAsA2MZGMvAWAbGMjCWgbEM/CVl4P8DcVGO0TX2w40AAAAASUVORK5CYII=";

// src/client.jsx
var import_jsx_runtime14 = require("react/jsx-runtime");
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
      const lines2 = (buffer + value).split("\n");
      buffer = lines2.pop();
      for (const line of lines2) {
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
  return /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("img", { src: wattter_agent_default, width: 18, height: 18, alt: "", draggable: false });
}
function App({ ctx, useMobile, useDocumentPortal, botTarget }) {
  const [catalog, setCatalog] = (0, import_react11.useState)({ courses: [], deleted: [], model: "" }), [course, setCourse] = (0, import_react11.useState)(""), [state, S2] = (0, import_react11.useState)(null), [tab, T2] = (0, import_react11.useState)("\u8003\u8BD5"), [studyView, setStudyView] = (0, import_react11.useState)("\u5B66\u4E60\u5730\u56FE"), [examView, setExamView] = (0, import_react11.useState)("\u5F00\u59CB"), [reviewView, setReviewView] = (0, import_react11.useState)("\u9519\u9898\u96C6"), [variantBase, setVariantBase] = (0, import_react11.useState)(""), [materialRole, setMaterialRole] = (0, import_react11.useState)("course"), [page, P] = (0, import_react11.useState)("home"), [paperId, F] = (0, import_react11.useState)(""), [rid, R] = (0, import_react11.useState)(""), [pos, I] = (0, import_react11.useState)(0);
  const [error, E] = (0, import_react11.useState)(""), [busy, B] = (0, import_react11.useState)(false), [name2, N] = (0, import_react11.useState)(""), [creating, C] = (0, import_react11.useState)(false);
  const [generationStatus, setGenerationStatus] = (0, import_react11.useState)("");
  const readingPages = (0, import_react11.useRef)(null);
  (0, import_react11.useEffect)(() => () => readingPages.current?.abort(), []);
  const [searchPaper, setSearchPaper] = (0, import_react11.useState)("");
  const [selection, chooseModel] = (0, import_react11.useState)(() => {
    try {
      return JSON.parse(localStorage.getItem("wtt-exam-model") || "null");
    } catch {
      return null;
    }
  });
  const lock = (0, import_react11.useRef)(false);
  const panelRef = (0, import_react11.useRef)(null);
  const flushExam = (0, import_react11.useRef)(null);
  const [examReload, reloadExam] = (0, import_react11.useState)(0);
  const focused = ["quiz", "example", "result"].includes(page);
  const [reviewing, setReviewing] = (0, import_react11.useState)(false);
  (0, import_react11.useEffect)(() => {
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
    const generating = ["readMath", "mathReview", "mathVariant", "saveMath", "generate", "fillBank", "bankVariant", "practiceVariant"].includes(action) || action === "reusePaper" && fields.mode === "fresh";
    if ((generating || ["exam", "saveExam", "handIn", "explanationHistory", "explainTopic", "dialogue", "followUp", "daily", "weekly", "hint", "topicPractice"].includes(action) || action === "drawBank" && fields.startNow) && state?.hostVersion !== package_default.version)
      throw Error("\u684C\u9762\u51FA\u9898\u670D\u52A1\u4ECD\u5728\u8FD0\u884C\u65E7\u7248\u3002\u8BF7\u5B8C\u5168\u9000\u51FA DSH \u540E\u91CD\u65B0\u6253\u5F00\uFF0C\u518D\u751F\u6210\u8BD5\u5377\u3002");
    const large = generating && Object.values(fields.counts ?? {}).reduce((a, b) => a + b, 0) > MODEL_BATCH_SIZE;
    return api(action, { course, selection, ...fields }, large || action === "fillBank" ? setGenerationStatus : void 0, signal);
  };
  async function refresh(id = course) {
    const next = await api("state", { course: id });
    S2(next);
    return next;
  }
  async function open2(id) {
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
    T2("\u8003\u8BD5");
    P("home");
    R("");
    F("");
  }
  async function load() {
    const data = await api("list");
    setCatalog(data);
    return data;
  }
  (0, import_react11.useEffect)(() => {
    run(async () => {
      const data = await load();
      const id = localStorage.getItem("wtt-exam-last");
      if (data.courses.length)
        await open2(
          data.courses.find((c) => c.id === id)?.id ?? data.courses[0].id
        );
    });
  }, []);
  const visited = (0, import_react11.useRef)(null);
  (0, import_react11.useEffect)(() => {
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
      S2(next);
      setCourse(id);
      setSearchPaper("");
      T2("\u8003\u8BD5");
      setExamView("\u8BD5\u5377\u4E0E\u8BB0\u5F55");
      F(botTarget.paperId);
      P("preview");
    });
  }, [botTarget, busy]);
  const act = { call, run, course, readingPages, setGenerationStatus };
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
    if (["exam", "start"].includes(r.mode) && score.complete && !lastPaperScore.has(r.paper)) {
      lastPaperScore.set(r.paper, score.points);
    }
  }
  function nav(t) {
    T2(t);
    P("home");
    E("");
  }
  const report = tab === "\u5B66\u4E60" && page === "home" && state ? coaching(state) : null;
  function jump(index) {
    setReviewing(true);
    I(index);
    P("quiz");
  }
  function leaveQuiz() {
    if (page === "quiz" && reviewing) return P("result");
    if (page !== "quiz" || !round?.draft) return nav(tab);
    run(async () => {
      await flushExam.current();
      await refresh();
      nav(tab);
    });
  }
  function enter(r) {
    setReviewing(false);
    T2(r.lesson ? "\u5B66\u4E60" : "\u8003\u8BD5");
    if (r.mode === "daily" || r.mode === "weekly") setStudyView("\u4ECA\u65E5\u4E13\u9879");
    if (r.mode === "topicPractice") setStudyView("\u5B66\u4E60\u5730\u56FE");
    R(r.id);
    if (r.draft) {
      I(r.draft.position);
      P("quiz");
      return;
    }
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
  const retry = (smallGroup, cause) => run(() => start("retry", { smallGroup, cause }));
  const mutation = (action, fields) => run(async () => {
    const { dueIds, ...answer } = await call(action, fields);
    S2((prev) => {
      const rounds = prev.rounds.map(
        (r) => r.id === fields.round ? { ...r, answers: { ...r.answers, [fields.q]: answer } } : r
      );
      return { ...prev, dueIds: dueIds ?? prev.dueIds, rounds, ...progress(prev.questions, rounds) };
    });
  });
  const inMistakes = tab === "\u8003\u8BD5" && examView === "\u590D\u4E60" && reviewView === "\u9519\u9898\u96C6";
  const remaining = state?.mistakes.filter((m) => m.pending).length;
  const review = round?.mode === "retry" && round.title === RETRY_TITLE ? /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: "ex-actions", children: [
    /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(Btn, { onClick: () => jump(0), children: "\u56DE\u770B\u672C\u8F6E" }),
    remaining ? /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)(Btn, { primary: true, onClick: () => retry(true), children: [
      "\u518D\u7EC3 ",
      Math.min(remaining, RETRY_SIZE),
      " \u9898"
    ] }) : /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(Btn, { primary: true, onClick: () => {
      setExamView("\u590D\u4E60");
      setReviewView("\u9519\u9898\u96C6");
      nav("\u8003\u8BD5");
    }, children: "\u67E5\u770B\u5DF2\u8BA2\u6B63\u9898\u76EE" })
  ] }) : round && !round.lesson && /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: "ex-actions", children: [
    /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(
      Btn,
      {
        onClick: () => jump(0),
        children: "\u56DE\u770B\u672C\u8F6E"
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(
      Btn,
      {
        disabled: !state.mistakes.some((m) => m.pending),
        onClick: () => attempt("retry", round.paper),
        children: "\u91CD\u7EC3\u9519\u9898"
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(Btn, { primary: true, onClick: () => attempt("strengthen", round.paper), children: "\u5F3A\u5316\u8584\u5F31\u70B9" })
  ] });
  const modelControl = /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(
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
    T2("\u8003\u8BD5");
    setExamView("\u8BD5\u5377\u4E0E\u8BB0\u5F55");
    await refresh();
    F(id);
    P("preview");
  }
  const visiblePapers = (state?.papers || []).filter(
    (p) => p.title.toLocaleLowerCase().includes(searchPaper.trim().toLocaleLowerCase())
  );
  return /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(MediaContext.Provider, { value: act, children: /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("main", { ref: panelRef, className: "wtt-exam" + (focused ? " ex-focus" : ""), children: [
    !focused && /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("header", { className: "ex-head", children: [
      /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: "ex-brand", children: [
        /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(Brand, {}),
        /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("h1", { title: state && `\u754C\u9762 v${package_default.version} \xB7 \u51FA\u9898\u670D\u52A1 ${state.hostVersion || "\u65E7\u7248"}`, children: displayName })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: "ex-actions", children: [
        catalog.courses.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(
          "select",
          {
            "aria-label": "\u5F53\u524D\u8003\u8BD5\u9879\u76EE",
            disabled: busy,
            value: course,
            onChange: (e) => run(() => open2(e.target.value)),
            children: catalog.courses.map((c) => /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("option", { value: c.id, children: c.name }, c.id))
          }
        ),
        (course || catalog.deleted?.length > 0) && /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(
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
    error && /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: "ex-error", role: "alert", children: [
      error,
      " ",
      /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(
        Btn,
        {
          onClick: () => run(async () => {
            await load();
            if (course) {
              const updated = await refresh();
              if (page === "quiz" && round?.draft) {
                reloadExam((n) => n + 1);
                enter(updated.rounds.find((r) => r.id === rid));
              }
            }
          }),
          children: "\u5237\u65B0"
        }
      )
    ] }),
    busy && /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { role: "status", className: "ex-busy", children: [
      generationStatus || "\u6B63\u5728\u5904\u7406\u2026",
      readingPages.current && /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(Btn, { onClick: () => readingPages.current?.abort(), children: "\u505C\u6B62\u8BC6\u522B" })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("fieldset", { disabled: busy, className: "ex-body", children: [
      (creating || !course && !busy && page !== "projects") && /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("section", { className: "ex-box ex-stack", children: [
        /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("h2", { children: "\u65B0\u5EFA\u9879\u76EE" }),
        /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("label", { children: [
          "\u9879\u76EE\u540D\u79F0",
          /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(
            "input",
            {
              value: name2,
              onChange: (e) => N(e.target.value),
              placeholder: "\u4F8B\u5982\uFF1AFDE \u8003\u8BD5",
              maxLength: 120
            }
          )
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: "ex-actions", children: [
          /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(
            Btn,
            {
              primary: true,
              disabled: !name2.trim(),
              onClick: () => run(async () => {
                const { id } = await api("create", { name: name2 });
                await load();
                await open2(id);
                C(false);
                N("");
                nav("\u77E5\u8BC6\u5E93");
              }),
              children: "\u521B\u5EFA\u9879\u76EE"
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(
            Btn,
            {
              onClick: () => run(async () => {
                const { id } = await api("demo");
                await load();
                await open2(id);
                C(false);
              }),
              children: "\u8BD5\u505A\u5185\u7F6E\u793A\u4F8B"
            }
          ),
          (course || page === "projects") && /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(Btn, { onClick: () => C(false), children: "\u53D6\u6D88" })
        ] })
      ] }),
      page === "projects" && !creating && /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(
        Projects,
        {
          projects: catalog.courses,
          deleted: catalog.deleted ?? [],
          current: course,
          onRestore: (id) => run(async () => {
            await api("restoreProject", { course: id });
            await load();
            await open2(id);
          }),
          onRemove: (fields, done) => run(async () => {
            await api("deleteProject", fields);
            if (fields.mode === "purge") {
              localStorage.removeItem("wtt-exam-draw-" + fields.course);
              localStorage.removeItem("wtt-exam-point-" + fields.course);
            }
            const next = await load();
            if (!next.courses.some((p) => p.id === course)) {
              if (next.courses.length) await open2(next.courses[0].id);
              else {
                localStorage.removeItem("wtt-exam-last");
                setCourse("");
                S2(null);
                F("");
                R("");
              }
            }
            P("projects");
            done();
          }),
          onCreate: () => C(true),
          onOpen: (id) => run(() => open2(id)),
          onRename: (id, name3, done) => run(async () => {
            await api("renameProject", { course: id, name: name3 });
            await load();
            done();
          })
        }
      ),
      state && !creating && page !== "projects" && /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)(import_jsx_runtime14.Fragment, { children: [
        page === "home" ? /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("nav", { "aria-label": "\u4E1A\u52A1\u6A21\u5757", children: tabs.map((t) => /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(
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
        )) }) : /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: "ex-back", children: [
          /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("button", { type: "button", className: "ex-link", onClick: leaveQuiz, children: [
            "\u2039 \u8FD4\u56DE",
            reviewing && page === "quiz" ? "\u7B54\u9898\u5361" : inMistakes && focused ? "\u9519\u9898\u96C6" : tab
          ] }),
          focused && /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("small", { children: catalog.courses.find((c) => c.id === course)?.name })
        ] }),
        tab === "\u8003\u8BD5" && page === "home" && examView === "\u8BD5\u5377\u4E0E\u8BB0\u5F55" && /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("div", { className: "ex-switch", role: "group", "aria-label": "\u8003\u8BD5\u529F\u80FD", children: ["\u5F00\u59CB", "\u8BD5\u5377\u4E0E\u8BB0\u5F55", "\u590D\u4E60"].map((v) => /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("button", { type: "button", "aria-pressed": examView === v, onClick: () => setExamView(v), children: v }, v)) }),
        tab === "\u8003\u8BD5" && examView === "\u590D\u4E60" && page === "home" && /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: "ex-actions ex-review-links", children: [
          /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("button", { type: "button", className: "ex-link", onClick: () => setExamView("\u5F00\u59CB"), children: "\u2039 \u8FD4\u56DE\u8003\u8BD5" }),
          ["\u9519\u9898\u96C6", "\u6536\u85CF\u5939", "\u77E5\u8BC6\u70B9\u8868\u73B0"].map((v) => /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("button", { type: "button", className: "ex-link", "aria-pressed": reviewView === v, onClick: () => setReviewView(v), children: [
            v,
            v === "\u6536\u85CF\u5939" && state.bookmarks?.length ? ` \xB7 ${state.bookmarks.length}` : ""
          ] }, v))
        ] }),
        page === "reuse" && paper ? /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(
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
        ) : page === "copyFiles" ? /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(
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
        ) : page === "compose" ? /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(
          Composer,
          {
            refresh,
            docs: state.docs,
            act,
            model: modelControl,
            finish: finishPaper
          },
          course
        ) : page === "preview" && paper ? /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("section", { className: "ex-box", children: [
          /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: "ex-row", children: [
            /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("h2", { children: paper.title }),
            /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: "ex-actions", children: [
              /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(Btn, { onClick: () => P("reuse"), children: "\u590D\u7528\u8BD5\u5377" }),
              /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(Btn, { onClick: () => attempt("start", paper.id), children: "\u5F00\u59CB\u7EC3\u4E60" }),
              /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(Btn, { primary: true, onClick: () => attempt("exam", paper.id), children: "\u5F00\u59CB\u8003\u8BD5" })
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("small", { children: [
            "\u6EE1\u5206 100 \u5206\uFF0C\u6BCF\u9898\u7B49\u6743\u3002\u591A\u9009\u987B\u5168\u90E8\u9009\u5BF9\u3002",
            paper.ids.some((id) => qs.get(id)?.type === "essay") && "\u89E3\u7B54\u4E0E\u8BAE\u8BBA\u9898\u6309\u81EA\u8BC4\u8981\u70B9\u6BD4\u4F8B\u5F97\u5206\u3002"
          ] }),
          !!sampleConfigs.length && /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("details", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("summary", { children: "\u5BF9\u7167\u6837\u9898\u683C\u5F0F" }),
            sampleRules && /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("dl", { children: Object.entries({ skills: "\u8003\u67E5\u65B9\u5F0F", difficulty: "\u96BE\u5EA6", stemStyle: "\u8BBE\u95EE\u7ED3\u6784", distractors: "\u5E72\u6270\u9879\u8BBE\u8BA1" }).map(([key, label]) => /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)(import_react11.default.Fragment, { children: [
              /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("dt", { children: label }),
              /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("dd", { children: sampleRules[key] })
            ] }, key)) }),
            sampleConfigs.map((c) => /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(Sample, { version: c.version, act }, c.version))
          ] }),
          paper.ids.map((id, i) => {
            const q = qs.get(id);
            return /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("details", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("summary", { children: [
                i + 1,
                ". ",
                /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(MathText, { children: q.stem })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("p", { children: [
                types[q.type],
                " \xB7 ",
                q.topic
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(Figure, { id: q.figure }),
              q.options.map((o, j) => /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("p", { children: [
                String.fromCharCode(65 + j),
                ". ",
                /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(MathText, { children: o })
              ] }, j)),
              /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("b", { children: q.reference ? /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(MathText, { children: q.reference }) : q.answer.map((j) => String.fromCharCode(65 + j)).join("\u3001") }),
              /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("p", { children: /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(MathText, { children: q.explanation }) }),
              /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(Source, { act, q }),
              /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(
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
        ] }) : page === "example" && round ? /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(Example, { q: qs.get(round.lesson.example), act, next: () => P("quiz") }) : page === "quiz" && round ? /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(
          Question,
          {
            exitRef: flushExam,
            move: I,
            finishExam: async () => {
              const updated = await refresh();
              enter(updated.rounds.find((r) => r.id === rid));
            },
            round,
            qs,
            help: round.help?.[round.ids[pos]],
            hint: (manual) => run(async () => {
              const q = round.ids[pos];
              const help = await call("hint", { round: rid, q, manual });
              S2((prev) => ({ ...prev, rounds: prev.rounds.map((r) => r.id === rid ? { ...r, help: { ...r.help, [q]: help } } : r) }));
            }),
            act,
            profile: state.profile,
            model: modelControl,
            errorCause: state.errorCauses?.[round.ids[pos]],
            refresh,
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
            next: () => {
              if (round.mode === "exam" && !reviewing) return enter(round);
              pos + 1 === round.ids.length ? P("result") : I(pos + 1);
            }
          },
          round.draft ? rid + ":exam:" + examReload : rid + ":" + pos
        ) : page === "result" && round ? /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("section", { className: "ex-box ex-stack ex-result", children: [
          /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(AnswerSheet, { round, qs, score: scores.get(rid), jump, children: review }),
          round.lesson && /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(LessonResult, { round, qs, act, refresh, enter, back: () => nav("\u5B66\u4E60") })
        ] }) : report ? /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(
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
            children: /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(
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
        ) : tab === "\u9898\u5E93" ? /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(
          BankPanel,
          {
            math: (id = "") => {
              setVariantBase(id);
              setMaterialRole("questions");
              nav("\u77E5\u8BC6\u5E93");
            },
            state,
            act,
            model: modelControl,
            refresh,
            library: () => nav("\u77E5\u8BC6\u5E93")
          },
          course
        ) : tab === "\u77E5\u8BC6\u5E93" ? /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("section", { className: "ex-box ex-stack", children: [
          /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: "ex-row", children: [
            /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("h2", { children: "\u9879\u76EE\u77E5\u8BC6\u5E93" }),
            catalog.courses.length > 1 && /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(Btn, { onClick: () => P("copyFiles"), children: "\u590D\u7528\u5176\u4ED6\u9879\u76EE\u8D44\u6599" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(ProfileBar, { profile: state.profile, act, refresh }, course + ":" + state.profile?.tier + ":" + state.profile?.note),
          /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("div", { className: "ex-switch", role: "group", "aria-label": "\u8D44\u6599\u5206\u7C7B", children: [
            ["course", "\u8BFE\u7A0B\u8D44\u6599 \xB7 " + state.docs.filter((d) => d.role === "course").length],
            ["questions", "\u5DF2\u6709\u9898\u76EE"],
            ["sample", "\u6837\u9898\u683C\u5F0F \xB7 " + state.docs.filter((d) => d.role === "sample").length]
          ].map(([role, label]) => /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(
            "button",
            {
              "aria-pressed": materialRole === role,
              onClick: () => {
                setVariantBase("");
                setMaterialRole(role);
              },
              children: label
            },
            role
          )) }),
          materialRole === "questions" ? /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(MathDesk, { state, act, model: modelControl, refresh, finish: finishPaper, initial: variantBase }, course) : /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(Imports, { docs: state.docs, role: materialRole, act, refresh }, course + materialRole)
        ] }) : examView === "\u5F00\u59CB" ? /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(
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
        ) : examView === "\u590D\u4E60" && reviewView === "\u9519\u9898\u96C6" ? /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(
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
        ) : examView === "\u590D\u4E60" && reviewView === "\u6536\u85CF\u5939" ? /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("section", { className: "ex-box ex-stack", children: [
          /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: "ex-row", children: [
            /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("h2", { children: "\u6536\u85CF\u5939" }),
            !!state.bookmarks?.length && /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(Btn, { primary: true, onClick: () => attempt("bookmarkRetry"), children: "\u91CD\u7EC3\u6536\u85CF\u9898" })
          ] }),
          !state.bookmarks?.length && /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("p", { children: "\u7B54\u9898\u65F6\u70B9\u51FB\u300C\u2606 \u6536\u85CF\u300D\uFF0C\u53EF\u628A\u8499\u5BF9\u6216\u7ECF\u5178\u7684\u9898\u76EE\u96C6\u4E2D\u5230\u8FD9\u91CC\u590D\u4E60\u3002" }),
          (state.bookmarks ?? []).map((id) => {
            const q = qs.get(id);
            if (!q) return null;
            return /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: "ex-row", children: [
              /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { children: [
                /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("b", { children: /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(MathText, { children: q.stem }) }),
                /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("small", { children: [
                  q.topic || "\u672A\u5206\u7C7B",
                  " \xB7 ",
                  types[q.type],
                  "\u9898"
                ] })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(Btn, { onClick: () => run(async () => {
                await call("toggleBookmark", { q: id });
                await refresh();
              }), children: "\u53D6\u6D88\u6536\u85CF" })
            ] }, id);
          })
        ] }) : examView === "\u590D\u4E60" ? /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("section", { className: "ex-box", children: [
          /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("h2", { children: "\u77E5\u8BC6\u70B9\u8868\u73B0" }),
          !state.topics.length && /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("p", { children: "\u751F\u6210\u8BD5\u5377\u540E\uFF0C\u8FD9\u91CC\u4F1A\u5217\u51FA\u8BFE\u7A0B\u8003\u70B9\u3002" }),
          state.topics.map((t) => /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: "ex-row", children: [
            /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("b", { children: t.topic }),
              /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("small", { children: [
                "\u65B0\u9898\u9996\u7B54\u3000",
                pct(t.right, t.first),
                "\u3000\xB7\u3000\u9519\u9898\u91CD\u7EC3",
                pct(t.corrected, t.retry)
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(
              Btn,
              {
                onClick: () => attempt("strengthen", void 0, t.topic),
                children: "\u7EC3\u8FD9\u4E2A\u8003\u70B9"
              }
            )
          ] }, t.topic))
        ] }) : /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("section", { className: "ex-box", children: [
          /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: "ex-row", children: [
            /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("h2", { children: "\u6211\u7684\u8BD5\u5377" }),
            /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(Btn, { onClick: () => hasCourse ? P("compose") : nav("\u77E5\u8BC6\u5E93"), children: hasCourse ? "\u6309\u6750\u6599\u547D\u5236\u8BD5\u5377" : "\u5BFC\u5165\u8BFE\u7A0B\u8D44\u6599" })
          ] }),
          !state.papers.length && !hasCourse && /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("p", { children: "\u5148\u5BFC\u5165\u8BFE\u7A0B\u8D44\u6599\uFF0C\u5373\u53EF\u751F\u6210\u8BD5\u5377\u3002" }),
          state.papers.length > 1 && /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(
            "input",
            {
              "aria-label": "\u641C\u7D22\u8BD5\u5377",
              placeholder: "\u641C\u7D22\u8BD5\u5377\u540D\u79F0",
              type: "search",
              value: searchPaper,
              onChange: (e) => setSearchPaper(e.target.value)
            }
          ),
          !!state.papers.length && !visiblePapers.length && /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("p", { children: "\u6CA1\u6709\u5339\u914D\u7684\u8BD5\u5377\u3002" }),
          visiblePapers.map((p) => /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: "ex-row", children: [
            /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("b", { children: p.title }),
              /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("small", { children: [
                p.ids.length,
                " \u9898 \xB7 \u6EE1\u5206 100 \u5206",
                lastPaperScore.has(p.id) && ` \xB7 \u4E0A\u6B21\u81EA\u6D4B ${lastPaperScore.get(p.id)} \u5206`,
                p.parent ? " \xB7 " + (p.reuseMode === "existing" ? "\u9009\u9898\u81EA" : "\u6CBF\u7528\u6750\u6599\u81EA") + "\u300A" + (state.papers.find(
                  (parent) => parent.id === p.parent
                )?.title ?? "\u539F\u5377") + "\u300B" : ""
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: "ex-actions", children: [
              /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(
                Btn,
                {
                  onClick: () => {
                    F(p.id);
                    P("preview");
                  },
                  children: "\u6838\u5BF9\u8BD5\u5377"
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(Btn, { onClick: () => attempt("start", p.id), children: "\u5F00\u59CB\u7EC3\u4E60" }),
              /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(Btn, { primary: true, onClick: () => attempt("exam", p.id), children: "\u5F00\u59CB\u8003\u8BD5" })
            ] })
          ] }, p.id)),
          !!state.rounds.length && /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)(import_jsx_runtime14.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("h3", { children: "\u4F5C\u7B54\u8BB0\u5F55" }),
            state.rounds.map((r) => /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: "ex-row", children: [
              /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("span", { children: [
                r.title,
                " \xB7 ",
                r.mode === "exam" ? "\u8003\u8BD5" : "\u7EC3\u4E60",
                " \xB7 ",
                r.draft ? "\u5DF2\u7B54 " + Object.keys(r.draft.values).length + " / " + r.ids.length + " \u9898" : scores.get(r.id).complete ? `\u5F97\u5206 ${scores.get(r.id).points} / 100 \u5206` : `\u5DF2\u8BC4 ${scores.get(r.id).graded}/${r.ids.length} \u9898 \xB7 \u5DF2\u5F97 ${scores.get(r.id).points} \u5206`
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(Btn, { onClick: () => enter(r), children: scores.get(r.id).complete ? "\u67E5\u770B\u7ED3\u679C" : r.draft ? "\u7EE7\u7EED\u8003\u8BD5" : r.mode === "exam" ? "\u7EE7\u7EED\u81EA\u8BC4" : "\u7EE7\u7EED\u7EC3\u4E60" })
            ] }, r.id))
          ] })
        ] })
      ] })
    ] })
  ] }) });
}
function Sample({ version: version2, act }) {
  const [text2, setText] = (0, import_react11.useState)("");
  return text2 ? /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(CourseMarkdown, { text: text2 }) : /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(
    Btn,
    {
      onClick: () => act.run(
        async () => setText((await act.call("source", { version: version2, full: true })).markdown)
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
    () => ctx.slots.register({ name: "main", key: panel }, ({ useMobile, useDocumentPortal, botTarget }) => /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(App, { ctx, botTarget, useMobile, useDocumentPortal }))
  );
  ctx.slots.inject(
    "sidebar.panellist",
    () => ctx.slots.register(
      { name: "sidebar.panellist", id: panel, order: 13, label: displayName },
      Brand
    )
  );
}

const plugin=module.exports;return {...plugin,apply(ctx){ctx.effect(()=>{const style=document.createElement('style');style.textContent=".wtt-exam {\n  --ex-line: var(--dsw-alias-border-l2, #d4d8df);\n  --ex-bg: var(--dsw-alias-bg-layer-1, #fff);\n  --ex-ink: var(--dsw-alias-label-primary, #202935);\n  --ex-muted: var(--dsw-alias-label-secondary, #586570);\n  --ex-brand: var(--dsw-alias-link, #2765b3);\n  height: 100%;\n  overflow: auto;\n  box-sizing: border-box;\n  padding: clamp(14px, 3vw, 38px);\n  background: var(--dsw-alias-bg-base, #f5f7fa);\n  color: var(--ex-ink);\n  font-family: inherit;\n  font-size: 16px;\n  line-height: 1.7;\n  font-variant-numeric: tabular-nums;\n  container-type: inline-size;\n}\n.wtt-exam *,\n.wtt-exam *::before {\n  box-sizing: border-box;\n}\n.wtt-exam :is(h1, h2, h3, h4, p) {\n  margin: 0;\n}\n.wtt-exam h1 {\n  font-size: 20px;\n  font-weight: 650;\n}\n.wtt-exam h2 {\n  font-size: 24px;\n  font-weight: 650;\n  line-height: 1.45;\n}\n.wtt-exam h3 {\n  font-size: 16px;\n  margin: 6px 0 12px;\n}\n.wtt-exam h4 {\n  font-size: 14px;\n}\n.wtt-exam :is(p, small, summary, label) {\n  line-height: 1.6;\n}\n.wtt-exam small {\n  display: block;\n  color: var(--ex-muted);\n  font-size: 13px;\n}\n.ex-head,\n.ex-body,\n.ex-error,\n.ex-busy {\n  max-width: 1080px;\n  margin: auto;\n}\n.ex-head,\n.ex-row,\n.ex-brand,\n.ex-actions {\n  display: flex;\n  align-items: center;\n  gap: 10px;\n}\n.ex-head,\n.ex-row {\n  justify-content: space-between;\n  flex-wrap: wrap;\n}\n.ex-head {\n  margin-bottom: 22px;\n}\n.ex-brand {\n  white-space: nowrap;\n}\n.ex-actions {\n  flex-wrap: wrap;\n}\n.ex-body {\n  border: 0;\n  padding: 0;\n  min-inline-size: 0;\n}\n.ex-body nav {\n  display: flex;\n  gap: 3px;\n  border-bottom: 1px solid var(--ex-line);\n  margin-bottom: 20px;\n  overflow-x: auto;\n}\n.ex-body nav button,\n.ex-link,\n.ex-file button {\n  font: inherit;\n  color: inherit;\n  border: 0;\n  background: transparent;\n  cursor: pointer;\n}\n.ex-body nav button {\n  padding: 10px 13px;\n  white-space: nowrap;\n  border-bottom: 2px solid transparent;\n}\n.ex-body nav [aria-current] {\n  color: var(--ex-brand);\n  border-color: var(--ex-brand);\n  font-weight: 600;\n}\n.ex-box {\n  background: var(--ex-bg);\n  border: 1px solid var(--ex-line);\n  border-radius: 12px;\n  padding: clamp(15px, 2vw, 26px);\n  min-width: 0;\n  overflow-wrap: anywhere;\n}\n.ex-box .ex-row {\n  padding: 12px 0;\n  border-bottom: 1px solid var(--ex-line);\n}\n.ex-box .ex-row:last-child {\n  border-bottom: 0;\n}\n.ex-box .ex-row:first-child {\n  padding-top: 0;\n}\n.ex-box p {\n  margin: 9px 0;\n}\n.ex-columns,\n.ex-counts {\n  display: grid;\n  grid-template-columns: repeat(2, minmax(0, 1fr));\n  gap: 16px;\n}\n.ex-counts {\n  grid-template-columns: repeat(4, minmax(0, 1fr));\n}\n.ex-stack, .ex-question, .ex-feedback {\n  display: grid;\n  grid-template-columns: minmax(0, 1fr);\n  align-content: start;\n  gap: 16px;\n}\n.ex-question { max-width: 780px; margin-inline: auto; }\n.ex-question h2 { font-size: clamp(20px, 3cqw, 25px); line-height: 1.6; }\n.ex-question .ex-option, .ex-feedback p { font-size: 17px; line-height: 1.75; }\n.ex-stack > button, .ex-question > button, .ex-feedback > button { justify-self: start; }\n.wtt-exam\n  :is(\n    input:not([type='checkbox'], [type='radio'], [type='file']),\n    select,\n    textarea\n  ) {\n  background: var(--ex-bg);\n  color: var(--ex-ink);\n  border: 1px solid var(--ex-line);\n  padding: 7px 10px;\n  border-radius: 6px;\n  font: inherit;\n  max-width: 100%;\n}\n.wtt-exam label > input:not([type='checkbox'], [type='radio']),\n.wtt-exam textarea {\n  display: block;\n  width: 100%;\n}\n.wtt-exam textarea {\n  resize: vertical;\n  min-height: 100px;\n}\n.wtt-exam :focus-visible {\n  outline: 2px solid var(--ex-brand);\n  outline-offset: 2px;\n}\n.ex-file {\n  border-top: 1px solid var(--ex-line);\n  padding: 11px 0;\n  margin-top: 9px;\n}\n.ex-file button,\n.ex-link {\n  color: var(--ex-brand);\n  padding: 0;\n  text-align: left;\n}\n.ex-tail {\n  margin-top: 16px;\n}\n.ex-check,\n.ex-option {\n  display: flex;\n  align-items: flex-start;\n  gap: 9px;\n  padding: 6px 0;\n  cursor: pointer;\n}\n.ex-option {\n  border: 1px solid var(--ex-line);\n  border-radius: 8px;\n  padding: 12px;\n}\n.ex-option b {\n  margin-left: auto;\n  font-size: 13px;\n}\n.ex-option input,\n.ex-check input {\n  margin-top: 5px;\n  accent-color: var(--ex-brand);\n}\n.ex-right {\n  border-color: var(--dsw-alias-state-success-primary, #428561);\n}\n.ex-wrong,\n.ex-error {\n  border-color: var(--dsw-alias-state-error-primary, #ad524d);\n}\n.ex-score {\n  font-size: 1.4em;\n  font-variant-numeric: tabular-nums;\n}\n.ex-feedback {\n  border-top: 1px solid var(--ex-line);\n  padding-top: 16px;\n}\n.ex-feedback h3,\n.ex-feedback p {\n  margin: 0;\n}\n.wtt-exam .ex-incorrect,\n.wtt-exam .ex-option.ex-wrong b {\n  color: var(--dsw-alias-state-error-primary, #c74642);\n}\n.ex-follow-body {\n  margin-top: 12px;\n  padding: 16px;\n  border-radius: 10px;\n  background: color-mix(in srgb, var(--ex-brand) 5%, var(--ex-bg));\n  gap: 12px;\n}\n.wtt-exam .ex-follow textarea { min-height: 72px; width: 100%; resize: vertical; }\n.ex-follow-body > .ex-actions { justify-content: flex-end; }\n.ex-turn { display: grid; gap: 10px; min-width: 0; }\n.ex-prompt {\n  justify-self: end;\n  max-width: 90%;\n  white-space: pre-wrap;\n  padding: 8px 14px;\n  border-radius: 14px 14px 3px 14px;\n  background: color-mix(in srgb, var(--ex-brand) 12%, var(--ex-bg));\n}\n.wtt-exam details {\n  padding: 10px 0;\n}\n.wtt-exam summary {\n  cursor: pointer;\n}\n.wtt-exam pre,\n.wtt-exam blockquote {\n  white-space: pre-wrap;\n  max-height: 300px;\n  overflow: auto;\n  margin: 8px 0;\n  padding: 12px;\n  background: var(--dsw-alias-bg-layer-2, var(--ex-bg));\n  border-left: 3px solid var(--ex-line);\n}\n.ex-sections {\n  max-height: 180px;\n  overflow: auto;\n}\n.ex-error,\n.ex-busy {\n  padding: 10px 0;\n}\n.ex-error {\n  color: var(--dsw-alias-state-error-primary, #ad524d);\n}\n@container (max-width:560px) {\n  .ex-columns {\n    grid-template-columns: 1fr;\n  }\n  .ex-counts {\n    grid-template-columns: repeat(2, 1fr);\n  }\n  .ex-body nav button {\n    padding: 8px;\n  }\n  .ex-head {\n    gap: 14px;\n  }\n}\n.ex-right {\n  border-color: color-mix(\n    in srgb,\n    var(--dsw-alias-state-success-primary, #428561) 42%,\n    var(--ex-line)\n  );\n}\n.ex-wrong {\n  border-color: color-mix(\n    in srgb,\n    var(--dsw-alias-state-error-primary, #ad524d) 55%,\n    var(--ex-line)\n  );\n}\n\n.ex-body nav { gap: 20px; }\n.ex-body nav button { padding-inline: 6px; font-size: 17px; }\n.ex-body nav button:focus-visible { outline-offset: -3px; }\n.ex-box h3 { font-weight: 600; }\n.ex-box .ex-stack > p, .ex-exam-start > p { margin: 0; }\n.ex-box :is(input, select, textarea) { min-width: 0; }\n.wtt-exam :is(select, input[type=number], input[type=search]) { font-size: 15px; }\n.wtt-exam label > :is(input:not([type=checkbox], [type=radio]), select, textarea) { margin-top: 4px; }\n.ex-body .ex-box button:not(.ex-link, .ex-stem), .ex-head button { font-family: inherit; }\n.ex-back, .ex-review-links { margin-block-end: 14px; }\n.ex-review-links button { padding: 4px 8px; }\n.ex-review-links [aria-pressed=false] { color: var(--ex-muted); }\n.ex-review-links [aria-pressed=true] { text-decoration: underline; text-underline-offset: 5px; }\n.ex-switch { display: inline-flex; justify-self: start; flex-wrap: wrap; gap: 3px; padding: 3px; border-radius: 9px; background: var(--dsw-alias-bg-layer-2, var(--ex-bg)); border: 1px solid var(--ex-line); }\n.ex-body > .ex-switch { margin-bottom: 16px; }\n.ex-switch button { font: inherit; font-size: 14px; padding: 5px 12px; border: 0; background: transparent; border-radius: 6px; color: var(--ex-muted); cursor: pointer; }\n.ex-switch [aria-pressed=true] { background: var(--ex-bg); color: var(--ex-ink); font-weight: 650; box-shadow: 0 0 0 1px var(--ex-line); }\n\n.ex-metric { color: var(--ex-muted); }\n.ex-metric strong { font-size: 42px; line-height: 1.15; font-weight: 600; color: var(--ex-ink); }\n.ex-stack > details, .ex-question .ex-feedback { border-top: 1px solid var(--ex-line); }\n.wtt-exam details[open] > summary { margin-bottom: 12px; }\n.ex-inset { padding: 16px; border-radius: 8px; background: var(--dsw-alias-bg-layer-2, var(--ex-bg)); }\n.ex-inset :is(input[type=number], select) { max-width: 22rem; }\n.ex-option:has(input:checked:not(:disabled)) { border-color: var(--ex-brand); background: color-mix(in srgb, var(--ex-brand) 8%, var(--ex-bg)); }\n.ex-library .ex-stack { margin-top: 12px; }\n.ex-file > .ex-stem { color: var(--ex-ink); font-weight: 550; line-height: 1.7; }\n.ex-stem:hover { text-decoration: underline; text-underline-offset: 3px; }\n.ex-inset, .ex-file > small { margin-top: 5px; }\n@container (max-width: 560px) {\n  .ex-head { margin-bottom: 12px; }\n  .ex-box { padding: 16px; }\n  .ex-body nav { margin-bottom: 14px; }\n  .ex-question { gap: 12px; }\n  .ex-switch button { padding-inline: 9px; }\n}\n\n.ex-delete { flex-basis: 100%; }\n.wtt-exam .ex-delete .ex-danger { color: var(--dsw-alias-state-error-primary, #aa3232); }\n\n/* Course excerpts use the same Markdown primitive as the DSH document viewer. */\n.ex-source { min-width: 0; border: 1px solid var(--ex-line); border-radius: 10px; background: var(--ex-bg); }\n.wtt-exam .ex-source-toggle {\n  display: grid;\n  grid-template-columns: auto minmax(0, 1fr) auto;\n  align-items: center;\n  gap: 12px;\n  width: 100%;\n  padding: 10px 14px;\n  border: 0;\n  border-radius: 9px;\n  background: transparent;\n  color: var(--ex-ink);\n  font: inherit;\n  font-size: 14px;\n  font-weight: 600;\n  text-align: start;\n  cursor: pointer;\n}\n.ex-source-toggle:hover { background: color-mix(in srgb, var(--ex-brand) 5%, transparent); }\n.ex-source-toggle::after {\n  content: '';\n  width: 7px;\n  height: 7px;\n  margin-inline: 4px;\n  border: solid var(--ex-muted);\n  border-width: 0 1.5px 1.5px 0;\n  transform: rotate(45deg);\n}\n.ex-source-toggle[aria-expanded=true]::after { transform: rotate(225deg); }\n.ex-source-location { color: var(--ex-muted); font-weight: 400; font-size: 13px; }\n.ex-source-reading { border-top: 1px solid var(--ex-line); padding: clamp(12px, 2cqw, 22px); }\n.wtt-exam .ex-source-reading > h4 { margin: 0 0 12px; font-size: 18px; line-height: 1.45; font-weight: 650; }\n.ex-markdown { min-width: 0; max-width: 100%; overflow-x: auto; color: var(--ex-ink); }\n.wtt-exam .ex-markdown table {\n  width: 100%;\n  border-collapse: collapse;\n  font-size: 15px;\n  color: var(--ex-ink);\n}\n.wtt-exam .ex-markdown table :is(th, td) {\n  padding: 9px 12px;\n  line-height: 1.55;\n  border: 1px solid var(--ex-line);\n}\n.wtt-exam .ex-markdown table th {\n  background: var(--dsw-alias-bg-layer-2, var(--ex-bg));\n  font-weight: 600;\n}\n.wtt-exam .ex-markdown pre { white-space: revert-layer; max-height: none; padding: 0; border: 0; background: transparent; }\n.wtt-exam .ex-markdown blockquote { white-space: normal; max-height: none; }\n@container (max-width: 560px) {\n  .wtt-exam .ex-source-toggle { grid-template-columns: minmax(0, 1fr) auto; gap: 2px 8px; }\n  .ex-source-location { grid-column: 1; }\n  .ex-source-toggle::after { grid-column: 2; grid-row: 1 / 3; }\n}\n.ex-profile-bar {\n  border: 1px solid var(--ex-line);\n  border-radius: 10px;\n  padding: 12px;\n  display: grid;\n  gap: 8px;\n}\n.ex-profile-fields {\n  display: grid;\n  grid-template-columns: minmax(180px, auto) minmax(0, 1fr) auto;\n  gap: 8px;\n  align-items: center;\n}\n.ex-progress-track {\n  height: 8px;\n  border-radius: 999px;\n  background: var(--ex-line);\n  overflow: hidden;\n}\n.ex-progress-fill {\n  height: 100%;\n  border-radius: 999px;\n  background: #2563eb;\n  transition: width 240ms ease-out;\n}\n.ex-num { font-variant-numeric: tabular-nums; }\n.ex-empty { display: grid; gap: 10px; justify-items: start; }\n@media (prefers-reduced-motion: reduce) {\n  .ex-progress-fill { transition: none; }\n}\n.ex-explainer { display: grid; gap: 8px; margin-top: 4px; }\n.ex-explainer-body {\n  border: 1px solid var(--ex-line);\n  border-radius: 8px;\n  padding: 10px 12px;\n  display: grid;\n  gap: 6px;\n}\n@container (max-width: 560px) {\n  .ex-profile-fields { grid-template-columns: minmax(0, 1fr); }\n}\n\n.wtt-exam .ex-kicker { color: var(--ex-brand); font-weight: 600; font-size: 14px; }\n.wtt-exam .ex-print summary { color: var(--ex-muted); font-size: 14px; }\n.wtt-exam :is(.ex-print,.ex-example) summary { cursor: pointer; }\n.wtt-exam :is(.ex-print,.ex-example)[open] summary { margin-bottom: 12px; }\n.wtt-exam .ex-coach-note {\n  border-inline-start: 3px solid var(--ex-brand);\n  background: color-mix(in srgb, var(--ex-brand) 6%, var(--ex-bg));\n  padding: 12px 16px;\n  border-radius: 0 8px 8px 0;\n}\n\n/* Practice entry and review */\n.wtt-exam .ex-desk {\n  display: grid;\n  grid-template-columns: minmax(0, 2.1fr) minmax(252px, 1fr);\n  border: 1px solid var(--ex-line);\n  background: var(--ex-bg);\n  border-radius: 18px;\n  overflow-wrap: anywhere;\n}\n.wtt-exam .ex-cover {\n  isolation: isolate;\n  position: relative;\n  overflow: hidden;\n  display: grid;\n  align-content: center;\n  min-height: 244px;\n  border-radius: 17px;\n  background: #132b59;\n  color: #fff;\n  padding: clamp(24px, 3.6cqw, 40px);\n}\n.wtt-exam .ex-desk .ex-cover { border-radius: 17px 0 0 17px; }\n.wtt-exam .ex-workbook {\n  position: absolute; z-index: -1; width: 37%; max-height: 94%; top: 50%; right: 2%; transform: translateY(-50%);\n}\n.wtt-exam .ex-cover-copy { max-width: 66%; }\n.wtt-exam .ex-cover-copy small { color: #bfd8ff; font-size: 15px; font-weight: 550; }\n.wtt-exam .ex-cover h2 { font-size: clamp(26px,3.3cqw,34px); line-height: 1.28; color: white; margin: 8px 0 10px; text-wrap: balance; }\n.wtt-exam .ex-cover p { color: #d4e3ff; font-size: 14px; line-height: 1.7; }\n.wtt-exam .ex-cover .ex-actions { margin-top: 24px; gap: 18px; }\n.wtt-exam .ex-cover button:not(.ex-cover-link) {\n  color: #132b59; background: #fff; font: inherit; font-weight: 650; border-radius: 9px;\n  height: 44px; padding-inline: 23px; border: none;\n}\n.wtt-exam .ex-cover button:not(.ex-cover-link):hover { background: #e2edff; }\n.wtt-exam .ex-cover button:focus-visible { outline-color: #f7bc58; }\n.wtt-exam .ex-cover-link {\n  background: none; border: 0; padding: 6px 0; cursor: pointer; font: inherit; font-size: 14px; color: #ebf1ff;\n}\n.wtt-exam .ex-cover-copy > .ex-cover-link { margin-inline-start: 16px; }\n.wtt-exam :is(.ex-cover-link,.ex-link):hover { text-decoration: underline; text-underline-offset: 4px; }\n.wtt-exam .ex-rail { display: grid; align-content: center; padding: 22px clamp(20px,2.6cqw,30px); }\n.wtt-exam .ex-rail .ex-row { margin-bottom: 10px; }\n.wtt-exam .ex-rail .ex-link, .wtt-exam .ex-recent .ex-link { font-size: 14px; min-height: 36px; }\n.wtt-exam .ex-rail-link, .wtt-exam .ex-path li {\n  display: flex; align-items: center; min-height: 50px; gap: 12px; color: var(--ex-ink); font: inherit; font-size: 15px;\n}\n.wtt-exam .ex-rail-link { border: none; border-top: 1px solid var(--ex-line); cursor: pointer; background: transparent; padding: 0; }\n.wtt-exam .ex-rail-link:disabled { color: var(--ex-muted); cursor: default; }\n.wtt-exam .ex-rail-link:is(:hover,:focus-visible):enabled { color: var(--ex-brand); }\n.wtt-exam .ex-rail-link svg { color: var(--ex-brand); }\n.wtt-exam .ex-rail-link i { font-style: normal; font-size: 20px; color: var(--ex-muted); }\n.wtt-exam .ex-rail-link:disabled i { visibility: hidden; }\n.wtt-exam .ex-rail-link span, .wtt-exam .ex-path small { margin-inline-start: auto; color: var(--ex-muted); font-size: 14px; }\n.wtt-exam .ex-path { padding: 0; margin: 0; }\n.wtt-exam .ex-path li { position: relative; }\n.wtt-exam .ex-path li:not(:last-child)::before { content: \"\"; position: absolute; height: calc(100% - 19px); top: calc(50% + 10px); left: 8px; border-left: 2px dotted var(--ex-line); }\n.wtt-exam .ex-path i { display: grid; place-content: center; font-size: 13px; font-style: normal; width: 18px; height: 18px; border: 2px solid var(--ex-line); border-radius: 50%; }\n.wtt-exam .ex-path [aria-current] { color: var(--ex-brand); font-weight: 650; }\n.wtt-exam .ex-path [aria-current] i { border-color: currentColor; background: currentColor; box-shadow: inset 0 0 0 3px var(--ex-bg); }\n.wtt-exam .ex-path .is-done i { background: #137965; border-color: #137965; color: white; }\n.wtt-exam .ex-desk-tools { display: flex; justify-content: space-between; align-items: baseline; gap: 6px; flex-wrap: wrap; }\n.wtt-exam .ex-totals { font-size: 14px; color: var(--ex-muted); }\n.wtt-exam .ex-totals b { color: var(--ex-ink); }\n.wtt-exam .ex-print { margin-inline-start: auto; }\n.wtt-exam .ex-history { display: flex; align-items: center; gap: 18px; padding-block: 17px; border-bottom: 1px solid var(--ex-line); }\n.wtt-exam .ex-history > div { flex: 1; overflow-wrap: anywhere; }\n.wtt-exam .ex-history small { margin-top: 3px; }\n.wtt-exam .ex-recent { margin-top: 12px; }\n.wtt-exam .ex-recent h2 { font-size: 20px; }\n.wtt-exam .ex-recent > .ex-row { border-bottom: 1px solid var(--ex-line); padding-block-end: 8px; }\n.wtt-exam .ex-recent > small { margin-top: 12px; }\n.wtt-exam .ex-week { border-inline-start: 3px solid var(--ex-brand); padding: 8px 14px; border-bottom: 0; }\n.wtt-exam .ex-back { display: flex; align-items: center; gap: 14px; justify-content: space-between; }\n.wtt-exam .ex-back button { min-height: 36px; flex-shrink: 0; }\n.wtt-exam .ex-back small { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }\n.wtt-exam.ex-focus { container-name: exam; scroll-padding-block: 14px 95px; padding-block: 14px; }\n.wtt-exam.ex-focus :is(.ex-body,.ex-busy,.ex-error) { max-width: 780px; }\n.wtt-exam.ex-focus:has(.ex-solving) {\n  display: flex; flex-direction: column; padding-inline: clamp(14px, 1.5vw, 26px);\n}\n.wtt-exam.ex-focus .ex-body:has(.ex-solving) { width: 100%; margin-block: 0; }\n.wtt-exam .ex-solving { padding-bottom: 0; gap: 12px; overflow: clip; }\n.wtt-exam .ex-task { display: grid; grid-template-columns: minmax(0,1fr); gap: 12px; align-content: start; }\n.wtt-exam .ex-task > .ex-row { padding-block: 0; border: 0; }\n.wtt-exam .ex-solving .ex-progress-track { height: 5px; background: var(--ex-line); }\n.wtt-exam .ex-solving h2 { margin-bottom: 6px; }\n.wtt-exam .ex-solving h2:focus { outline: none; }\n.wtt-exam .ex-solving .ex-option { position: relative; align-items: center; gap: 14px; padding: 12px 16px; min-height: 56px; }\n.wtt-exam .ex-option input { position: absolute; width: 1px; height: 1px; opacity: 0; }\n.wtt-exam .ex-option:has(:focus-visible) { outline: 2px solid var(--ex-brand); outline-offset: 2px; }\n.wtt-exam .ex-option:has(input:disabled) { cursor: default; }\n.wtt-exam .ex-option:has(input:enabled):hover { border-color: var(--ex-brand); }\n.wtt-exam .ex-option .ex-letter { display: grid; place-content: center; width: 30px; height: 30px; border-radius: 50%; flex: none; border: 1px solid var(--ex-line); font-size: 14px; font-weight: 600; }\n.wtt-exam .ex-option:has(input[type=checkbox]) .ex-letter { border-radius: 7px; }\n.wtt-exam .ex-option:has(:checked) .ex-letter { background: #2455ca; border-color: transparent; color: white; }\n.wtt-exam .ex-option.ex-right .ex-letter { background: #137965; border-color: transparent; color: white; }\n.wtt-exam .ex-option.ex-wrong .ex-letter { border-color: currentColor; }\n.wtt-exam .ex-option.ex-wrong:has(:checked) .ex-letter { background: #b3363b; }\n.wtt-exam .ex-option b { flex: none; }\n.wtt-exam .ex-feedback { scroll-margin-top: 10px; gap: 12px; }\n.wtt-exam .ex-verdict { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 6px 14px; }\n.wtt-exam .ex-verdict strong { color: var(--ex-ink); font-size: 17px; }\n.wtt-exam .ex-verdict small { flex-basis: 100%; }\n.wtt-exam .ex-feedback h3 { font-size: 19px; margin: 0; }\n.wtt-exam .ex-solve-bar {\n  display: flex; align-items: center; justify-content: space-between; gap: 12px; background: var(--ex-bg);\n  position: sticky; bottom: -14px; z-index: 1; border-top: 1px solid var(--ex-line); padding-block: 13px;\n}\n.wtt-exam .ex-solve-bar button { min-width: 115px; height: 44px; font-size: 16px; border-radius: 9px; }\n.wtt-exam .ex-grade { color: var(--ex-muted); }\n.wtt-exam .ex-grade b { font-size: 34px; color: var(--ex-ink); font-weight: 650; }\n.wtt-exam .ex-result-columns, .wtt-exam .ex-card-pane {\n  display: grid; grid-template-columns: minmax(0,1fr); gap: 16px; align-content: start;\n}\n.wtt-exam .ex-card-pane h3, .wtt-exam .ex-card-pane p { margin: 0; }\n.wtt-exam .ex-card-pane h3 { font-size: 18px; }\n.wtt-exam .ex-live-sheet { display: none; }\n.wtt-exam .ex-sheet { display: grid; grid-template-columns: repeat(auto-fill,minmax(56px,1fr)); gap: 8px; }\n.wtt-exam .ex-sheet > span {\n  display: grid; place-content: center; min-height: 42px; border: 1px solid var(--ex-line);\n  border-radius: 8px; color: var(--ex-muted); background: var(--ex-bg);\n}\n.wtt-exam .ex-sheet [aria-current] { background: #2455ca; border-color: transparent; color: white; font-weight: 600; }\n@container exam (min-width: 740px) {\n  .wtt-exam.ex-focus .ex-body:has(.ex-result) { max-width: 1280px; }\n  .wtt-exam.ex-focus .ex-body:has(.ex-solving) {\n    flex: 1; min-height: 0; max-width: 1620px; display: grid;\n    grid-template-rows: auto minmax(300px, 1fr); grid-template-columns: minmax(0, 1fr);\n  }\n  .wtt-exam .ex-solving, .wtt-exam .ex-result-columns {\n    --exam-pad: clamp(20px, 2.3cqw, 32px);\n    max-width: none; grid-template-columns: minmax(0, 3fr) minmax(310px, 2fr); gap: 0;\n  }\n  .wtt-exam .ex-solving {\n    --exam-pad: clamp(16px, 2cqw, 30px);\n    width: 100%; padding: 0; min-height: 0;\n    grid-template-columns: minmax(0, 55fr) minmax(318px, 45fr);\n    grid-template-rows: minmax(0, 1fr) auto;\n    container: solving / size;\n  }\n  .wtt-exam .ex-task {\n    padding: var(--exam-pad); overflow: auto; scroll-padding: 12px;\n    gap: clamp(10px, 2cqh, 20px);\n  }\n  .wtt-exam .ex-task .ex-option { min-height: clamp(54px, 8.5cqh, 76px); }\n  .wtt-exam .ex-task:has(> textarea) { display: flex; flex-direction: column; }\n  .wtt-exam .ex-task:has(> textarea) > * { flex-shrink: 0; }\n  .wtt-exam .ex-task > textarea { flex-grow: 1; min-height: 155px; }\n  .wtt-exam .ex-solve-bar { grid-area: 2 / 1; margin-inline: var(--exam-pad); position: static; }\n  .wtt-exam .ex-solving > :is(.ex-live-sheet, .ex-feedback) {\n    display: grid; grid-area: 1 / 2 / 3 / 3; min-height: 0; overflow: auto;\n    padding: var(--exam-pad); border: 0; border-left: 1px solid var(--ex-line);\n    background: color-mix(in srgb, var(--ex-brand) 3%, var(--ex-bg));\n  }\n  .wtt-exam .ex-card-pane .ex-sheet { overflow: auto; scroll-padding: 4px; }\n  .wtt-exam .ex-sheet button:focus-visible { outline-offset: -3px; }\n  .wtt-exam .ex-result-columns > .ex-stack { padding-right: var(--exam-pad); }\n  .wtt-exam .ex-result-columns .ex-card-pane {\n    border-left: 1px solid var(--ex-line); padding-left: var(--exam-pad); max-height: 65dvh; overflow: auto;\n  }\n}\n.wtt-exam .ex-sheet button { display: flex; align-items: center; justify-content: center; gap: 4px; min-width: 49px; min-height: 42px; font: inherit; color: var(--ex-ink); background: color-mix(in srgb, var(--mark) 9%, var(--ex-bg)); border: 1px solid color-mix(in srgb, var(--mark) 45%, var(--ex-line)); border-radius: 8px; cursor: pointer; }\n.wtt-exam .ex-sheet button:is(:hover,:focus-visible) { border-color: var(--ex-brand); }\n.wtt-exam .ex-sheet [data-mark=miss] { --mark: #da5757; }\n.wtt-exam .ex-sheet [data-mark=help] { --mark: #d79a38; }\n.wtt-exam .ex-sheet [data-mark=right] { --mark: #279c7f; }\n@container (max-width: 740px) {\n  .wtt-exam .ex-desk { grid-template-columns: minmax(0, 1fr); }\n  .wtt-exam .ex-desk .ex-cover { border-radius: 17px 17px 0 0; min-height: 200px; }\n  .wtt-exam .ex-rail { padding: 16px 22px; }\n  .wtt-exam .ex-rail-link, .wtt-exam .ex-path li { min-height: 43px; }\n  .wtt-exam .ex-rail .ex-row { margin-bottom: 4px; }\n  .wtt-exam .ex-history { gap: 10px; }\n}\n@container (max-width: 480px) {\n  .wtt-exam .ex-cover-copy { max-width: none; }\n  .wtt-exam .ex-workbook { top: 68px; width: 103px; right: 8px; }\n  .wtt-exam .ex-cover-copy :is(h2,p) { max-width: calc(100% - 78px); }\n  .wtt-exam .ex-cover .ex-actions { gap: 12px; margin-top: 16px; }\n  .wtt-exam .ex-head select { max-width: min(65cqw, 230px); }\n  .wtt-exam .ex-head .ex-actions { max-width: 100%; gap: 6px; }\n  .wtt-exam .ex-body nav { justify-content: space-between; gap: 0; }\n  .wtt-exam .ex-body nav button { padding-inline: 4px; font-size: 16px; }\n  .wtt-exam .ex-solving .ex-option { gap: 9px; padding: 10px 12px; }\n  .wtt-exam .ex-grade b { font-size: 28px; }\n}\n@media (prefers-reduced-motion: reduce) {\n  .wtt-exam .ex-progress-fill { transition: none; }\n}\n\n.wtt-exam .ex-help-tools { display: grid; grid-template-columns: auto 1fr; gap: 12px 10px; align-items: center; }\n.wtt-exam .ex-help-tools > :is(.ex-follow, .ex-explainer) { display: contents; }\n.wtt-exam .ex-help-tools > div > button { grid-row: 1; justify-self: start; min-height: 32px; }\n.wtt-exam .ex-help-tools > div > button[aria-expanded=true] { color: var(--ex-brand); border-color: currentColor; }\n.wtt-exam .ex-help-tools .ex-follow > div, .wtt-exam .ex-help-tools .ex-explainer-body { grid-column: 1 / -1; min-width: 0; }\n.wtt-exam .ex-help-tools .ex-follow-body { margin-top: 0; }\n.wtt-exam .ex-sheet [data-mark=help] span { font-size: 12px; }\n.wtt-exam .ex-sheet [data-mark=help] { padding-inline: 2px; }\n/* 错题集 */\n.wtt-exam .ex-review-links { gap: 8px; font-size: 15px; }\n.wtt-exam .ex-review-links button:first-child { color: var(--ex-muted); padding-inline-start: 0; margin-right: auto; }\n.wtt-exam .ex-review-links [aria-pressed=true] { color: var(--ex-ink); font-weight: 650; text-decoration: none; }\n.wtt-exam .ex-retry-banner {\n  display: flex; gap: clamp(14px,2.4cqw,28px); align-items: center;\n  background: #132b59; color: white; padding: 20px clamp(20px,3cqw,36px);\n  border-radius: 16px;\n}\n.wtt-exam .ex-retry-banner svg { width: 102px; flex: none; }\n.wtt-exam .ex-retry-banner h2 { font-size: clamp(21px,2.8cqw,26px); line-height: 1.4; color: white; }\n.wtt-exam .ex-retry-banner p { margin-top: 5px; font-size: 14px; color: #c9ddfc; }\n.wtt-exam .ex-retry-banner button {\n  margin-inline-start: auto; padding: 0 23px; height: 44px; color: #132b59; background: white;\n  border: 0; font: inherit; font-weight: 650; cursor: pointer; border-radius: 10px;\n}\n.wtt-exam .ex-retry-banner button:hover { background: #dceaff; }\n.wtt-exam .ex-retry-banner button:focus-visible { outline-color: #f7bc58; }\n.wtt-exam .ex-error-list { margin-top: 22px; }\n.wtt-exam .ex-error-tools, .wtt-exam .ex-error-tools > div,\n.wtt-exam .ex-error-item, .wtt-exam .ex-error-pager { display: flex; align-items: center; gap: 16px; }\n.wtt-exam .ex-error-tools { justify-content: space-between; padding-bottom: 10px; flex-wrap: wrap; }\n.wtt-exam .ex-error-tools button, .wtt-exam .ex-error-item {\n  font: inherit; cursor: pointer; border: 0; background: transparent; color: var(--ex-muted); padding: 0;\n}\n.wtt-exam .ex-error-tools button { padding-block: 5px; border-bottom: 2px solid transparent; }\n.wtt-exam .ex-error-tools [aria-pressed=true] { color: var(--ex-brand); border-color: currentColor; font-weight: 650; }\n.wtt-exam .ex-error-tools input[type=search] { width: 234px; padding: 7px 12px; font-size: 14px; border-radius: 9px; }\n.wtt-exam .ex-error-list article { border-top: 1px solid var(--ex-line); }\n.wtt-exam .ex-error-item { width: 100%; justify-content: space-between; text-align: left; padding: 13px 6px; }\n.wtt-exam .ex-error-item > span:first-child { min-width: 0; margin-right: auto; }\n.wtt-exam .ex-see-error { flex: none; font-size: 14px; margin-right: -10px; }\n.wtt-exam .ex-error-item:is(:hover,:focus-visible) .ex-see-error { color: var(--ex-brand); }\n.wtt-exam .ex-error-item strong { display: block; font-weight: 450; color: var(--ex-ink); overflow-wrap: anywhere; }\n.wtt-exam .ex-error-item[aria-expanded=false] strong {\n  display: -webkit-box; -webkit-line-clamp: 1; -webkit-box-orient: vertical; overflow: hidden;\n}\n.wtt-exam .ex-error-item:is(:hover,:focus-visible) { background: color-mix(in srgb, var(--ex-brand) 6%, transparent); }\n.wtt-exam .ex-error-item:is(:hover,:focus-visible,[aria-expanded=true]) strong { color: var(--ex-brand); }\n.wtt-exam .ex-error-item svg { flex: none; }\n.wtt-exam .ex-error-item[aria-expanded=true] svg { transform: rotate(180deg); }\n.wtt-exam .ex-error-item small { display: flex; align-items: center; gap: 12px; white-space: nowrap; margin-top: 3px; }\n.wtt-exam .ex-error-item small span { overflow: hidden; text-overflow: ellipsis; }\n.wtt-exam .ex-correction {\n  padding: 16px; background: var(--ex-bg); border-radius: 10px; margin-bottom: 14px; overflow-wrap: anywhere;\n}\n.wtt-exam .ex-correction .ex-source { margin-block: 14px 10px; }\n.wtt-exam .ex-error-list:focus { outline: none; }\n.wtt-exam .ex-error-item, .wtt-exam .ex-error-list { scroll-margin-top: 12px; }\n.wtt-exam .ex-comparison { padding: 12px 16px; background: color-mix(in srgb,var(--ex-brand) 6%,transparent); border-radius: 9px; display: flex; flex-wrap: wrap; gap: 12px 44px; margin-block: 15px; }\n.wtt-exam .ex-comparison > div { white-space: pre-wrap; min-width: 0; }\n.wtt-exam .ex-comparison > div:last-child { font-weight: 600; }\n.wtt-exam .ex-error-pager { justify-content: center; border-top: 1px solid var(--ex-line); padding: 14px 0; }\n.wtt-exam .ex-all-retry { display: block; margin-inline: auto; font-size: 14px; }\n@container (max-width: 620px) {\n  .wtt-exam .ex-retry-banner svg, .wtt-exam .ex-see-error { display: none; }\n  .wtt-exam .ex-error-item[aria-expanded=false] strong { -webkit-line-clamp: 2; }\n  .wtt-exam .ex-error-tools { gap: 10px; }\n  .wtt-exam .ex-error-tools input[type=search] { width: 100%; }\n  .wtt-exam .ex-review-links { gap: 2px; font-size: 14px; }\n  .wtt-exam .ex-review-links button { padding-inline: 4px; }\n}\n@container (max-width: 460px) {\n  .wtt-exam .ex-retry-banner { display: grid; grid-template-columns: 1fr; padding: 18px; }\n  .wtt-exam .ex-retry-banner button { width: 100%; }\n  .wtt-exam .ex-error-item { padding-inline: 0; gap: 6px; }\n}\n\n/* 学习地图 */\n.wtt-exam:has(.ex-study-top) { padding: clamp(14px, 1.6vw, 26px); }\n.wtt-exam:has(.ex-study-top) :is(.ex-head, .ex-body, .ex-busy, .ex-error) { max-width: none; margin-inline: 0; }\n.wtt-exam:has(.ex-study-top) .ex-head { margin-bottom: 12px; }\n.wtt-exam:has(.ex-study-top) .ex-head select { max-width: min(52cqw, 380px); }\n.wtt-exam:has(.ex-atlas) { container: atlas / size; display: flex; flex-direction: column; }\n.wtt-exam:has(.ex-atlas) .ex-head { margin-top: 0; }\n.wtt-exam .ex-body:has(.ex-atlas) { flex: 1; min-height: 0; display: grid; grid-template-rows: auto auto minmax(410px, 1fr); margin-block: 0; }\n.wtt-exam .ex-body:has(.ex-atlas):has(.ex-map-settings) { grid-template-rows: auto auto auto minmax(410px, 1fr); }\n.wtt-exam .ex-body:has(.ex-study-top) nav { margin-bottom: 12px; }\n@container (min-width: 760px) {\n  .wtt-exam .ex-body:has(.ex-study-top) { display: grid; grid-template-columns: minmax(0,1fr) auto; align-content: start; }\n  .wtt-exam .ex-body:has(.ex-study-top) > :not(nav, .ex-study-top) { grid-column: 1 / -1; }\n  .wtt-exam .ex-body:has(.ex-atlas) { grid-template-rows: auto minmax(410px, 1fr); }\n  .wtt-exam .ex-body:has(.ex-atlas):has(.ex-map-settings) { grid-template-rows: auto auto minmax(410px, 1fr); }\n  .wtt-exam .ex-body .ex-study-top { margin-bottom: 12px; padding-bottom: 6px; gap: 22px; border-bottom: 1px solid var(--ex-line); }\n}\n.wtt-exam .ex-body:has(.ex-study-top) > .ex-stack { width: 100%; max-width: 1100px; justify-self: center; }\n.wtt-exam .ex-study-top, .wtt-exam .ex-route {\n  display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;\n  font-size: 14px; margin-bottom: 16px;\n}\n.wtt-exam .ex-map-settings { margin-bottom: 16px; justify-content: flex-end; }\n.wtt-exam .ex-atlas {\n  display: grid; grid-template-columns: clamp(224px, 21%, 300px) minmax(0,1fr);\n  min-width: 0; min-height: 0; grid-template-rows: minmax(0, 1fr);\n  border: 1px solid var(--ex-line); border-radius: 15px; background: var(--ex-bg);\n  overflow: hidden; overflow-wrap: anywhere;\n  --atlas-blue: #2455ca;\n  --atlas-tint: color-mix(in srgb, var(--ex-brand) 11%, var(--ex-bg));\n}\n.wtt-exam .ex-course-index {\n  display: flex; flex-direction: column; min-height: 0; min-width: 0; border-right: 1px solid var(--ex-line);\n  background: color-mix(in srgb, var(--ex-brand) 3%, var(--ex-bg));\n}\n.wtt-exam .ex-index-head { padding: 20px; }\n.wtt-exam .ex-index-head strong { font-size: 18px; }\n.wtt-exam .ex-index-head small { margin: 8px 0; }\n.wtt-exam .ex-index-head input[type=search] { width: 100%; margin-top: 18px; font-size: 14px; padding: 7px 10px; }\n.wtt-exam .ex-index-head .ex-progress-track { height: 5px; }\n.wtt-exam .ex-index-scroll { padding: 0 11px 20px; }\n.wtt-exam .ex-index-scroll { overflow-y: auto; min-width: 0; }\n.wtt-exam .ex-index-scroll > div + div { margin-top: 4px; }\n.wtt-exam :is(.ex-chapter,.ex-node) {\n  display: flex; align-items: center; text-align: left; width: 100%; position: relative;\n  gap: 10px; padding: 9px; border: none; background: transparent; cursor: pointer;\n  color: var(--ex-ink); font: inherit; font-size: 15px; line-height: 1.5; border-radius: 8px;\n}\n.wtt-exam .ex-chapter { font-weight: 600; padding-block: 11px; }\n.wtt-exam .ex-chapter > span { color: var(--ex-muted); width: 12px; text-align: center; flex: none; }\n.wtt-exam .ex-chapter small { margin-inline-start: auto; flex: none; font-weight: 400; }\n.wtt-exam .ex-chapter:disabled { cursor: default; opacity: 1; }\n.wtt-exam .ex-chapter ~ .ex-node { padding-left: 28px; }\n.wtt-exam .ex-chapter ~ .ex-node::before {\n  content: ''; position: absolute; left: 15px; top: 0; height: 100%; border-left: 1px solid var(--ex-line);\n}\n.wtt-exam .ex-chapter ~ .ex-node:last-child::before { height: 50%; }\n.wtt-exam .ex-chapter ~ .ex-node::after {\n  content: ''; position: absolute; left: 15px; top: 50%; width: 9px; border-top: 1px solid var(--ex-line);\n}\n.wtt-exam .ex-node-dot { flex: none; width: 17px; text-align: center; font-size: 16px; font-weight: 650; }\n.wtt-exam .ex-atlas [data-level=good] { color: light-dark(#13735e, #68d4b7); }\n.wtt-exam .ex-atlas [data-level=warn] { color: light-dark(#99500a, #ffbc68); }\n.wtt-exam .ex-atlas [data-level=idle] { color: var(--ex-muted); }\n.wtt-exam :is(.ex-node,.ex-chapter):enabled:hover { background: color-mix(in srgb, var(--ex-brand) 6%, transparent); }\n.wtt-exam .ex-node[aria-current] { color: var(--ex-brand); background: var(--atlas-tint); font-weight: 600; }\n@container atlas (width > 720px) {\n  .wtt-exam .ex-atlas[data-folded=true] { grid-template-columns: minmax(0,1fr); }\n  .wtt-exam .ex-atlas[data-folded=true] .ex-course-index { display: none; }\n}\n.wtt-exam .ex-reader {\n  min-width: 0; overflow: auto; display: grid; grid-template-rows: auto auto minmax(240px,1fr);\n  --read-pad: clamp(20px, 2cqw, 34px); container: lesson / inline-size;\n}\n.wtt-exam .ex-reader:focus { outline: none; }\n.wtt-exam .ex-route { flex-wrap: nowrap; margin: 0; padding: 15px var(--read-pad) 0; }\n.wtt-exam .ex-directory-toggle { display: inline-flex; align-items: center; gap: 6px; padding: 0; flex: none; color: var(--ex-muted); }\n.wtt-exam .ex-route > small { margin-right: auto; padding-left: 12px; border-left: 1px solid var(--ex-line); font-size: 14px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }\n.wtt-exam .ex-route > div { flex: none; }\n.wtt-exam .ex-route button:not(.ex-link) { font-size: 20px; min-width: 32px; height: 32px; }\n.wtt-exam .ex-reading-head {\n  display: flex; flex-wrap: wrap; gap: 14px; align-items: center; justify-content: space-between;\n  padding: 14px var(--read-pad) 20px; border-bottom: 1px solid var(--ex-line);\n}\n.wtt-exam .ex-reading-title { flex: 1 1 265px; min-width: 0; }\n.wtt-exam .ex-reading-title h2 { font-size: clamp(23px,2.5cqw,28px); line-height: 1.4; text-wrap: pretty; }\n.wtt-exam .ex-reading-title small { display: flex; flex-wrap: wrap; gap: 2px 14px; margin-top: 6px; font-size: 14px; }\n.wtt-exam .ex-reading-head button { height: 39px; padding-inline: 15px; border-radius: 9px; font: inherit; font-size: 15px; font-weight: 550; }\n.wtt-exam .ex-reading-head button[aria-expanded] { min-width: 7.6em; }\n.wtt-exam .ex-reading-head button:last-child:not([aria-expanded]) { background: var(--atlas-blue); color: white; border: 1px solid transparent; }\n.wtt-exam .ex-reading-head button:last-child:hover { filter: brightness(1.12); }\n.wtt-exam .ex-panes { min-height: 0; display: grid; grid-template-columns: minmax(0,1fr); grid-template-rows: minmax(0,1fr); }\n.wtt-exam .ex-original, .wtt-exam .ex-lesson-text { min-width: 0; overflow: auto; padding: 22px var(--read-pad) 36px; }\n.wtt-exam .ex-original > *, .wtt-exam .ex-lesson-text > * { max-width: 790px; margin-inline: auto; }\n.wtt-exam .ex-original .ex-synopsis { font-size: 17px; line-height: 1.8; padding-left: 16px; border-left: 3px solid var(--ex-brand); margin-bottom: 24px; }\n.wtt-exam .ex-reader .ex-markdown, .wtt-exam .ex-reader .ex-markdown :is(p, li) { font-size: 16px; line-height: 1.85; }\n.wtt-exam .ex-reader .ex-markdown table :is(th, td) { font-size: 14px; }\n.wtt-exam .ex-reading h3 { font-size: 17px; margin: 0 0 12px; }\n.wtt-exam .ex-reading > div + div { margin-top: 22px; }\n.wtt-exam .ex-reading > div > small { margin-top: 10px; }\n.wtt-exam .ex-reader .ex-explainer-body {\n  grid-template-rows: auto minmax(0,1fr); grid-template-columns: minmax(0,1fr); gap: 0; padding: 0; border: 0;\n  border-radius: 0; background: color-mix(in srgb,var(--ex-brand) 3%,var(--ex-bg));\n}\n.wtt-exam .ex-explainer-body { min-height: 0; min-width: 0; container: explanation / inline-size; }\n.wtt-exam .ex-reader .ex-explainer-body { container-type: size; }\n.wtt-exam .ex-reader .ex-version-list { max-height: min(230px, 100cqh - 104px); }\n.wtt-exam .ex-explainer-body[hidden] { display: none; }\n.wtt-exam .ex-lesson-tools { position: relative; display: grid; grid-template-columns: 1fr auto; gap: 8px; align-items: center; font-size: 14px; }\n.wtt-exam .ex-reader .ex-lesson-tools { margin: 0 var(--read-pad); padding: 15px 0; border-bottom: 1px solid var(--ex-line); }\n.wtt-exam .ex-lesson-tools strong { font-size: 16px; margin-right: auto; }\n.wtt-exam .ex-lesson-tools .ex-switch { flex-wrap: nowrap; grid-column: 1 / -1; }\n.wtt-exam .ex-lesson-tools .ex-switch button { padding: 4px 8px; font-size: 14px; }\n.wtt-exam .ex-lesson-tools .ex-switch [aria-pressed=true] { color: var(--ex-brand); }\n.wtt-exam .ex-regenerate { display: inline-flex; align-items: center; gap: 4px; color: var(--ex-muted); padding: 6px 0 6px 4px; }\n.wtt-exam .ex-version-tools { display: flex; align-items: center; gap: 16px; }\n.wtt-exam .ex-versions { padding: 6px 0; }\n.wtt-exam .ex-versions[data-single=true], .wtt-exam .ex-versions span + span,\n.wtt-exam .ex-version-list .ex-inside { display: none; }\n.wtt-exam .ex-version-list {\n  position: absolute; z-index: 2; right: 0; top: calc(100% - 4px); width: min(100%, 310px);\n  max-height: min(230px, 30vh); overflow: auto; overscroll-behavior: contain;\n  padding: 5px; border-radius: 11px; border: 1px solid var(--ex-line);\n  background: var(--ex-bg); box-shadow: 0 8px 24px #0002;\n}\n.wtt-exam .ex-version-list button { width: 100%; padding: 8px 10px; border-radius: 7px; }\n.wtt-exam .ex-version-list button:not(.ex-regenerate) { display: grid; grid-template-columns: auto 1fr; align-items: center; gap: 2px 8px; }\n.wtt-exam .ex-version-list button:hover, .wtt-exam .ex-version-list button[aria-current] {\n  background: color-mix(in srgb, var(--ex-brand) 10%, transparent); text-decoration: none;\n}\n.wtt-exam .ex-version-list small:nth-child(2) { text-align: right; }\n.wtt-exam .ex-version-list small:last-child { grid-column: 1 / -1; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }\n.wtt-exam .ex-old-version { margin-bottom: 10px; color: light-dark(#99500a, #ffbc68); }\n.wtt-exam .ex-explain-error { grid-column: 1 / -1; display: flex; align-items: center; gap: 10px; width: 100%; color: light-dark(#99301c, #ffa696); }\n.wtt-exam .ex-explain-error span { max-height: 3.4em; overflow: auto; overflow-wrap: anywhere; }\n.wtt-exam .ex-explain-error button { flex: none; }\n@container explanation (max-width: 380px) {\n  .wtt-exam .ex-version-tools > .ex-regenerate, .wtt-exam .ex-versions span:first-child { display: none; }\n  .wtt-exam .ex-versions[data-single=true], .wtt-exam .ex-versions span + span { display: inline; }\n  .wtt-exam .ex-version-list .ex-inside { display: flex; }\n}\n.wtt-exam .ex-lesson-text .ex-markdown > :first-child { margin-top: 0; }\n.wtt-exam .ex-help-tools .ex-lesson-text { padding: 4px 0; }\n.wtt-exam .ex-help-tools .ex-explainer-body {\n  width: 100%; scroll-margin-top: 56px; grid-template-columns: minmax(0,1fr);\n  border: 0; border-radius: 0; border-top: 1px solid var(--ex-line); padding: 12px 0 0;\n}\n.wtt-exam .ex-help-tools .ex-lesson-tools { grid-template-columns: 1fr auto auto; }\n.wtt-exam .ex-help-tools .ex-version-tools { display: contents; }\n@container explanation (min-width: 480px) {\n  .wtt-exam .ex-help-tools .ex-lesson-tools { grid-template-columns: auto 1fr auto auto; gap: 12px; }\n  .wtt-exam .ex-help-tools .ex-switch { grid-area: 1 / 2; }\n}\n.wtt-exam .ex-help-tools .ex-version-list { position: static; grid-column: 1 / -1; width: 100%; box-shadow: none; }\n.wtt-exam .ex-mobile-directory, .wtt-exam .ex-side-close { display: none; }\n@container lesson (min-width: 850px) {\n  .wtt-exam .ex-side-close { display: inline; }\n  .wtt-exam .ex-show-source { display: none; }\n  .wtt-exam .ex-panes[data-compare=true] { grid-template-columns: minmax(0,1.12fr) minmax(405px,1fr); }\n  .wtt-exam .ex-reader .ex-explainer-body { border-left: 1px solid var(--ex-line); }\n}\n@container lesson (width < 850px) {\n  .wtt-exam .ex-panes > * { grid-area: 1 / 1; }\n  .wtt-exam .ex-panes[data-compare=true] .ex-original { visibility: hidden; }\n}\n@container atlas (max-width: 720px) {\n  .wtt-exam .ex-atlas { grid-template-columns: minmax(0,1fr); }\n  .wtt-exam .ex-course-index { border: none; }\n  .wtt-exam .ex-atlas[data-directory=false] .ex-course-index,\n  .wtt-exam .ex-atlas[data-directory=true] .ex-reader { display: none; }\n  .wtt-exam .ex-mobile-directory { display: inline-flex; flex: none; font-size: 14px; }\n  .wtt-exam .ex-directory-toggle { display: none; }\n}\n@container lesson (max-width: 560px) {\n  .wtt-exam .ex-reading-head { gap: 10px; padding-block: 10px 14px; }\n  .wtt-exam .ex-reading-head button { font-size: 14px; padding-inline: 10px; }\n  .wtt-exam .ex-reading-title small { font-size: 13px; gap: 2px 10px; }\n  .wtt-exam .ex-reading-head .ex-actions { gap: 8px; }\n  .wtt-exam .ex-original .ex-synopsis { font-size: 16px; margin-bottom: 16px; }\n  .wtt-exam .ex-reader .ex-lesson-tools { padding: 10px 0; }\n}\n\n/* 图文题与课程 */\n.wtt-exam .ex-formula { white-space:pre-wrap; overflow-wrap:anywhere; min-width:0; }\n.wtt-exam .ex-formula .katex { display:inline-block; vertical-align:middle; max-width:100%; overflow:auto; line-height:1.5; font-size:1.12em; }\n.wtt-exam .ex-formula .katex-display { display:block; text-align:center; margin:8px 0; }\n.wtt-exam .ex-figure { min-width:0; text-align:center; }\n.wtt-exam .ex-figure > button { display:inline-block; max-width:100%; margin:0; padding:0; background:#fff; border:1px solid var(--ex-line); border-radius:10px; position:relative; cursor:zoom-in; overflow:hidden; }\n.wtt-exam .ex-figure > button img { display:block; max-width:100%; width:auto; max-height:clamp(180px,32vh,360px); object-fit:contain; }\n.wtt-exam .ex-figure > button span { position:absolute; right:5px; top:5px; color:#fff; background:#162845b5; border-radius:5px; padding:2px 7px; font-size:12px; }\n.wtt-exam .ex-figure dialog { padding:14px 22px 22px; margin:auto; max-width:94vw; max-height:94vh; background:var(--ex-bg); color:var(--ex-ink); border:0; border-radius:15px; }\n.wtt-exam .ex-figure dialog::backdrop { background:#080f21aa; }\n.wtt-exam .ex-figure dialog button { font:inherit; background:none; border:0; color:var(--ex-brand); cursor:pointer; }\n.wtt-exam .ex-zoom { max-height:76vh; overflow:auto; }\n.wtt-exam .ex-zoom img { display:block; max-width:86vw; max-height:75vh; cursor:zoom-in; }\n.wtt-exam .ex-zoom img[data-zoom=true] { max-width:none; max-height:none; cursor:zoom-out; }\n.wtt-exam .ex-body:has(.ex-math-desk) { max-width:1450px; }\n.wtt-exam .ex-math-desk { display:grid; grid-template-columns:minmax(0,0.95fr) minmax(0,1.05fr); align-items:start; gap:clamp(16px,2.4cqw,36px); }\n.wtt-exam .ex-math-desk > div { min-width:0; gap:13px; }\n.wtt-exam .ex-math-desk > div:first-child { padding:18px; border-radius:12px; background:color-mix(in srgb,var(--ex-brand) 5%,var(--ex-bg)); }\n.wtt-exam .ex-math-desk .ex-row { padding:0; }\n.wtt-exam .ex-math-desk .ex-fields { display:grid; gap:12px; grid-template-columns:1fr 1.5fr; }\n.wtt-exam .ex-math-desk label > select { display:block; width:100%; }\n.wtt-exam .ex-math-desk .ex-actions > :is(select,input,label:not(.ex-check)) { min-width:0; flex:1 1 100px; }\n.wtt-exam .ex-math-desk textarea { min-height:66px; }\n.wtt-exam .ex-crop { position:relative; cursor:crosshair; touch-action:none; user-select:none; }\n.wtt-exam .ex-crop img { display:block; width:100%; }\n.wtt-exam .ex-crop i { position:absolute; border:2px solid #2758ef; background:#2765ff22; }\n.wtt-exam .ex-math-index button { cursor:pointer; background:var(--ex-bg); color:var(--ex-ink); font:inherit; padding:3px 9px; border:1px solid var(--ex-line); border-radius:7px; }\n.wtt-exam .ex-math-index [aria-current=true] { color:var(--ex-brand); border-color:currentColor; }\n.wtt-exam .ex-math-check summary { cursor:pointer; color:var(--ex-brand); }\n.wtt-exam .ex-math-check .ex-stack { padding-top:12px; }\n.wtt-exam .ex-fill input { margin-top:8px; min-height:48px; font-size:18px; }\n@container (min-width:750px) {\n  .wtt-exam .ex-counts { grid-template-columns:repeat(5,minmax(0,1fr)); }\n}\n@container (max-width:800px) {\n  .wtt-exam .ex-math-desk { grid-template-columns:minmax(0,1fr); }\n  .wtt-exam .ex-math-desk > div:first-child { padding:12px; }\n  .wtt-exam .ex-math-desk .ex-fields { grid-template-columns:minmax(0,1fr); }\n}\n@container (min-width:801px) {\n  .wtt-exam .ex-math-desk > div:first-child {\n    position:sticky; top:12px; max-height:calc(100dvh - 100px); overflow:auto; scroll-padding-block:16px;\n  }\n  .wtt-exam .ex-math-desk .ex-math-index {\n    position:sticky; top:0; z-index:1; padding-block:6px; max-height:108px; overflow:auto; background:var(--ex-bg);\n  }\n}\n.wtt-exam .ex-busy:has(button) {\n  position:sticky; top:0; z-index:5; background:var(--ex-bg); border:1px solid var(--ex-line);\n  border-radius:10px; padding:10px 14px; display:flex; justify-content:space-between; align-items:center;\n}\n\n/* Exam navigation stays available until the entire paper is submitted. */\n.wtt-exam .ex-history > .ex-actions { flex: 0 0 auto; gap: 8px; }\n.wtt-exam .ex-cover .ex-practice-link {\n  padding: 8px 15px; border: 1px solid #91acd6; border-radius: 9px; font-size: 16px;\n}\n.wtt-exam .ex-cover .ex-practice-link:hover { background: #ffffff14; text-decoration: none; }\n.wtt-exam .ex-solving > .ex-exam-card {\n  display: grid; grid-template-rows: auto minmax(0,1fr) auto; align-content: stretch;\n}\n.wtt-exam .ex-exam-card .ex-sheet {\n  overflow: auto; align-content: start; grid-template-columns: repeat(auto-fill,minmax(62px,1fr));\n  gap: 10px; padding: 2px; scrollbar-gutter: stable;\n}\n.wtt-exam .ex-exam-card .ex-sheet button {\n  min-height: 58px; flex-direction: column; line-height: 1.15; font-weight: 600;\n  color: var(--ex-muted); border: 1px solid var(--ex-line); background: var(--ex-bg);\n}\n.wtt-exam .ex-exam-card .ex-sheet button span {\n  font-size: 12px; font-weight: 450; max-width: 100%; overflow: hidden; text-overflow: ellipsis;\n}\n.wtt-exam .ex-exam-card .ex-sheet button[data-filled=true] {\n  background: color-mix(in srgb, var(--ex-brand) 10%, var(--ex-bg));\n  color: var(--ex-brand); border-color: color-mix(in srgb, var(--ex-brand) 48%, var(--ex-line));\n}\n.wtt-exam .ex-exam-card .ex-sheet button[aria-current] {\n  color: white; background: #2455ca; border-color: #2455ca;\n}\n.wtt-exam .ex-exam-card .ex-sheet button:is(:hover,:focus-visible) { box-shadow: inset 0 0 0 2px var(--ex-brand); }\n.wtt-exam .ex-exam-card .ex-desk-tools:last-child {\n  padding-top: 14px; border-top: 1px solid var(--ex-line); flex-wrap: wrap;\n}\n.wtt-exam .ex-exam-card .ex-desk-tools:last-child button { height: 44px; min-width: 110px; font-size: 16px; }\n.wtt-exam .ex-exam-nav button { min-width: 0; }\n.wtt-exam .ex-exam-nav button:not(.ex-link) { padding-inline: clamp(12px,2cqw,26px); }\n.wtt-exam .ex-exam-nav button.ex-link { font-size: 14px; }\n.wtt-exam .ex-exam-nav .ex-link:disabled { visibility: hidden; }\n.wtt-exam .ex-hand-in {\n  width: min(400px, 90vw); padding: 24px; border: 1px solid var(--ex-line); border-radius: 14px;\n  background: var(--ex-bg); color: var(--ex-ink); margin: auto; box-shadow: 0 12px 54px #0003;\n}\n.wtt-exam .ex-hand-in::backdrop { background: rgba(14,22,38,.5); }\n.wtt-exam .ex-hand-in h3 { margin: 0; }\n.wtt-exam .ex-hand-in .ex-actions { justify-content: end; margin-top: 20px; }\n@container exam (max-width: 739.99px) {\n  .wtt-exam .ex-solving > .ex-exam-card { grid-template-rows: auto minmax(0,auto) auto; border-top: 1px solid var(--ex-line); padding-top: 16px; gap: 10px; }\n  .wtt-exam .ex-exam-card .ex-sheet { max-height: 196px; grid-template-columns: repeat(auto-fill,minmax(50px,1fr)); gap: 6px; }\n  .wtt-exam .ex-exam-nav { gap: 6px; bottom: 0; }\n  .wtt-exam .ex-exam-nav button { font-size: 14px; }\n}\n@container exam (min-width: 740px) {\n  .wtt-exam .ex-solving > .ex-exam-card { padding-bottom: 13px; }\n  .wtt-exam .ex-exam-card .ex-desk-tools:last-child { padding-top: 13px; align-items: center; }\n}\n";document.head.append(style);return ()=>style.remove()});return plugin.apply(ctx)}}}});