window.__ModuleLoader__.load({id:"@wtt/dsh-knowledge",factory:(require)=>{const module={exports:{}};const exports=module.exports;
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
var import_react2 = __toESM(require("react"), 1);
var import_dsh_client_ui_primitives = require("@deepseek-ai/dsh-client-ui-primitives");

// src/records.jsx
var import_react = __toESM(require("react"), 1);

// src/structured.mjs
var types = [
  "\u4EBA\u7269",
  "\u5BA2\u6237",
  "\u7EC4\u7EC7",
  "\u9879\u76EE",
  "\u4E8B\u4EF6",
  "\u4E8B\u5B9E",
  "\u7ECF\u9A8C",
  "\u504F\u597D"
];

// src/records.jsx
var import_jsx_runtime = require("react/jsx-runtime");
var names = {
  "wtt-bot": "WTT Bot",
  "wtt-creation-workbench": "\u521B\u4F5C\u5DE5\u4F5C\u53F0",
  "wtt-course-exam": "\u9898\u5E93",
  "wtt-wanalysis": "\u80A1\u7968\u5206\u6790"
};
var empty = {
  title: "",
  type: "\u9879\u76EE",
  body: "",
  fields: {},
  links: [],
  plugins: []
};
function Records({ call, Btn: Btn2, Input: Input2 }) {
  const [rows, set] = (0, import_react.useState)({ total: 0, items: [] }), [error, fail] = (0, import_react.useState)(""), [draft, edit] = (0, import_react.useState)(null), [query, search] = (0, import_react.useState)(""), [offset, page] = (0, import_react.useState)(0), [busy, wait] = (0, import_react.useState)(false), [round, reload] = (0, import_react.useState)(0);
  (0, import_react.useEffect)(() => {
    let current = true;
    const timer = setTimeout(
      () => call("records", { query, offset }).then(
        (r) => {
          if (!current) return;
          if (offset && offset >= r.total) page(Math.max(0, offset - 50));
          set(r);
        },
        (e) => {
          if (current) fail(e.message);
        }
      ),
      120
    );
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [query, offset, round]);
  const start = (row) => {
    fail("");
    edit({
      ...row,
      attrs: Object.entries(row.fields).map(([k, v]) => k + "=" + v).join("\n"),
      targets: row.links.join(", ")
    });
  };
  const patch = (values) => edit({ ...draft, ...values });
  async function save(action, row, extra = {}) {
    if (busy) return;
    wait(true);
    fail("");
    try {
      const data = {
        id: row.id,
        updated: row.updated,
        confirmed: true,
        ...extra
      };
      if (action === "recordSave") {
        const fields = /* @__PURE__ */ Object.create(null);
        for (const line of draft.attrs.split("\n").filter((s) => s.trim())) {
          const pos = line.indexOf("="), key = line.slice(0, pos).trim();
          if (pos < 1 || !key || Object.hasOwn(fields, key))
            throw Error("\u6BCF\u884C\u586B\u5199\u4E00\u4E2A\u4E0D\u91CD\u590D\u7684\u5C5E\u6027\uFF0C\u4F8B\u5982 \u884C\u4E1A=\u6559\u80B2");
          fields[key] = line.slice(pos + 1).trim();
        }
        if (row.plugins.length && !confirm("\u4FDD\u5B58\u4FEE\u6539\u540E\u4F1A\u6536\u56DE\u6B64\u6761\u8D44\u6599\u7684\u6240\u6709\u5171\u4EAB\u6388\u6743\uFF0C\u786E\u5B9A\u4FDD\u5B58\uFF1F"))
          return;
        Object.assign(data, {
          title: row.title,
          type: row.type,
          body: row.body,
          fields,
          links: row.targets.split(/[,，、\s]+/).filter(Boolean).map(Number)
        });
      }
      await call(action, data);
      if (action === "recordSave") {
        edit(null);
        page(0);
        search("");
      }
      reload((v) => v + 1);
    } catch (e) {
      fail(e.message);
    } finally {
      wait(false);
    }
  }
  function grant(row, plugin, enabled) {
    if (!confirm(
      (enabled ? "\u5141\u8BB8" : "\u505C\u6B62\u5141\u8BB8") + "\u300C" + (names[plugin] || plugin) + "\u300D\u8BFB\u53D6\u672C\u5DE5\u4F5C\u533A\u7684\u300C" + row.title + "\u300D\u53CA\u5176\u5C5E\u6027\uFF1F"
    ))
      return;
    save("recordGrant", row, { plugin, enabled });
  }
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("fieldset", { disabled: busy, className: "kb-records", children: [
    error && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { role: "alert", children: error }),
    draft ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: draft.id ? "\u7F16\u8F91\u8D44\u6599" : "\u65B0\u5EFA\u79C1\u6709\u8D44\u6599" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { children: [
        "\u7C7B\u578B",
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          "select",
          {
            value: draft.type,
            onChange: (e) => patch({ type: e.target.value }),
            children: types.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: t }, t))
          }
        )
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { children: [
        "\u6807\u9898",
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          Input2,
          {
            value: draft.title,
            maxLength: 100,
            onChange: (e) => patch({ title: e.target.value })
          }
        )
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { children: [
        "\u5185\u5BB9",
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          "textarea",
          {
            rows: 5,
            value: draft.body,
            maxLength: 4e3,
            onChange: (e) => patch({ body: e.target.value })
          }
        )
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { children: [
        "\u5C5E\u6027",
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          "textarea",
          {
            rows: 3,
            placeholder: "\u6BCF\u884C\u4E00\u9879\uFF0C\u5982 \u884C\u4E1A=\u6559\u80B2",
            value: draft.attrs,
            onChange: (e) => patch({ attrs: e.target.value })
          }
        )
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { children: [
        "\u5173\u8054\u8D44\u6599\u7F16\u53F7",
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          Input2,
          {
            placeholder: "\u540C\u4E00\u5DE5\u4F5C\u533A\u7684\u7F16\u53F7\uFF0C\u7528\u9017\u53F7\u5206\u5F00",
            value: draft.targets,
            onChange: (e) => patch({ targets: e.target.value })
          }
        )
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "kb-row", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          Btn2,
          {
            primary: true,
            disabled: !draft.title.trim() || !draft.body.trim(),
            onClick: () => save("recordSave", draft),
            children: "\u4FDD\u5B58\u8D44\u6599"
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Btn2, { onClick: () => edit(null), children: "\u53D6\u6D88" })
      ] })
    ] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "kb-row", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          Input2,
          {
            "aria-label": "\u641C\u7D22\u7ED3\u6784\u5316\u8D44\u6599",
            value: query,
            placeholder: "\u641C\u7D22\u6807\u9898\u3001\u5185\u5BB9\u6216\u5C5E\u6027",
            onChange: (e) => {
              search(e.target.value);
              page(0);
            }
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Btn2, { primary: true, onClick: () => start(empty), children: "\u65B0\u5EFA\u8D44\u6599" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          Btn2,
          {
            onClick: () => {
              fail("");
              reload((n) => n + 1);
            },
            children: "\u5237\u65B0"
          }
        )
      ] }),
      !rows.total && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: query ? "\u6CA1\u6709\u5339\u914D\u7684\u8D44\u6599" : "\u53EF\u65B0\u5EFA\u4EBA\u7269\u3001\u9879\u76EE\u6216\u7ECF\u9A8C\u3002\u65B0\u8D44\u6599\u4EC5\u81EA\u5DF1\u53EF\u89C1\u3002" }),
      rows.items.map((row) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("small", { children: [
          "#",
          row.id,
          " \xB7 ",
          row.type,
          " \xB7",
          " ",
          row.source === "panel" ? "\u624B\u52A8\u521B\u5EFA" : "\u6765\u81EA WTT Bot",
          " \xB7",
          " ",
          row.plugins.length ? "\u5DF2\u6388\u6743 " + row.plugins.length + " \u4E2A\u63D2\u4EF6" : "\u79C1\u6709"
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: row.title }),
        row.title !== row.body && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { whiteSpace: "pre-wrap" }, children: row.body }),
        Object.entries(row.fields).map(([k, v]) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: k }),
          "\u3000",
          v
        ] }, k)),
        row.links.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("small", { children: [
          "\u5173\u8054\u8D44\u6599\u3000",
          row.links.map((n) => "#" + n).join("\u3001")
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "kb-row", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Btn2, { onClick: () => start(row), children: "\u7F16\u8F91" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            Btn2,
            {
              onClick: () => {
                if (confirm("\u5220\u9664\u300C" + row.title + "\u300D\u5E76\u64A4\u9500\u6240\u6709\u5171\u4EAB\uFF1F"))
                  save("recordDelete", row);
              },
              children: "\u5220\u9664"
            }
          )
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("details", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("summary", { children: "\u63D2\u4EF6\u6388\u6743" }),
          row.plugins.map((id2) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "kb-row", children: [
            names[id2] || id2,
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Btn2, { onClick: () => grant(row, id2, false), children: "\u64A4\u9500\u6388\u6743" })
          ] }, id2)),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
            "form",
            {
              className: "kb-row",
              onSubmit: (e) => {
                e.preventDefault();
                const id2 = e.currentTarget.elements.recipient.value.trim();
                if (row.plugins.includes(id2)) fail("\u5DF2\u6388\u6743\u8BE5\u63D2\u4EF6");
                else if (id2) grant(row, id2, true);
              },
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                  "input",
                  {
                    name: "recipient",
                    list: "kb-plugins",
                    required: true,
                    "aria-label": "\u8C03\u7528\u63D2\u4EF6\u6807\u8BC6",
                    placeholder: "\u9009\u62E9\u6216\u8F93\u5165\u63D2\u4EF6\u6807\u8BC6"
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Btn2, { onClick: (e) => e.currentTarget.form.requestSubmit(), children: "\u6388\u6743\u8BFB\u53D6" })
              ]
            },
            row.updated
          )
        ] })
      ] }, row.id)),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("datalist", { id: "kb-plugins", children: Object.entries(names).map(([id2, name2]) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: id2, children: name2 }, id2)) }),
      rows.total > 50 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "kb-row", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Btn2, { disabled: !offset, onClick: () => page(offset - 50), children: "\u4E0A\u4E00\u9875" }),
        offset + 1,
        "\u2013",
        offset + rows.items.length,
        " / ",
        rows.total,
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          Btn2,
          {
            disabled: offset + 50 >= rows.total,
            onClick: () => page(offset + 50),
            children: "\u4E0B\u4E00\u9875"
          }
        )
      ] })
    ] })
  ] });
}

// src/assets/wattter-agent.png
var wattter_agent_default = "data:image/png;base64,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";

// src/client.jsx
var import_jsx_runtime2 = require("react/jsx-runtime");
var id = "wtt-knowledge";
var title = "WTT \u8BB0\u5FC6\u77E5\u8BC6\u5E93";
var name = id + "-client";
var inject = ["slots", "layout", "locale"];
var Brand = () => /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
  "img",
  {
    src: wattter_agent_default,
    width: 18,
    height: 18,
    alt: "",
    style: { width: 18, height: 18, flex: "none" }
  }
);
var Btn = ({ primary, children, ...p }) => /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
  import_dsh_client_ui_primitives.Button,
  {
    type: "button",
    size: "sm",
    variant: primary ? "primary" : "outline",
    ...p,
    children
  }
);
var icons = {
  next: "M9 6l6 6-6 6",
  folder: "M3 7V5a1 1 0 011-1h5l2 3h9a1 1 0 011 1v10a2 2 0 01-2 2H5a2 2 0 01-2-2V7z M3 10h18",
  book: "M5 19V5a2 2 0 012-2h12v14H7a2 2 0 000 4h12 M17 17v4 M9 8h6",
  note: "M9 18h6m-5 3h4M8 15c0-3-3-3-3-7a7 7 0 0114 0c0 4-3 4-3 7H8z M12 15V9",
  search: "M18 10a7.5 7.5 0 11-15 0 7.5 7.5 0 0115 0z M16 16l5 5",
  upload: "M12 16V3m-5 5 5-5 5 5M4 14v5a1 1 0 001 1h14a1 1 0 001-1v-5"
};
function Icon({ type }) {
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
    "svg",
    {
      width: "20",
      height: "20",
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "1.7",
      strokeLinejoin: "round",
      strokeLinecap: "round",
      "aria-hidden": true,
      children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("path", { d: icons[type] })
    }
  );
}
async function api(scope, action, fields = {}, signal) {
  const res = await fetch(new URL("api/wtt-knowledge", document.baseURI), {
    method: "POST",
    signal,
    headers: { "content-type": "application/json", "x-wtt-knowledge": "1" },
    body: JSON.stringify({ ...fields, scope, action })
  });
  const value = await res.json();
  if (!res.ok) throw Error(value.error || "\u8BF7\u6C42\u5931\u8D25");
  return value;
}
function file64(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result.split(",")[1]);
    r.onerror = () => reject(Error("\u8BFB\u53D6\u6587\u4EF6\u5931\u8D25"));
    r.readAsDataURL(file);
  });
}
function updatedAt(timestamp) {
  return new Date(timestamp).toLocaleString("zh-CN", {
    dateStyle: "medium",
    timeStyle: "short"
  });
}
function sourceLine(h) {
  return h.page ? "\u7B2C " + h.page + " \u9875" : "\u7B2C " + h.first + (h.first === h.last ? "" : "\u2013" + h.last) + " \u884C";
}
function DirectoryPicker({ renderFactorySlot, onPicked, onError }) {
  const [open, setOpen] = (0, import_react2.useState)(false);
  if (!renderFactorySlot) return null;
  const props = {
    open,
    busy: false,
    onPicked: (path) => {
      setOpen(false);
      onPicked(path);
    },
    onCancel: () => setOpen(false),
    onError: (message) => {
      setOpen(false);
      onError(message);
    }
  };
  const fallback = renderFactorySlot("directory.browser", props, { fallback: null });
  const picker = globalThis.dshDesktop ? renderFactorySlot("directory.browser.native", props, { fallback }) : fallback;
  if (!picker) return null;
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Btn, { onClick: () => setOpen(true), children: "\u9009\u62E9\u6587\u4EF6\u5939" }),
    open && picker
  ] });
}
function Pagination({ offset, count, onPage }) {
  if (count <= 100) return null;
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "kb-row kb-pages", children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Btn, { disabled: !offset, onClick: () => onPage(offset - 100), children: "\u4E0A\u4E00\u9875" }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("small", { children: [
      offset / 100 + 1,
      " / ",
      Math.ceil(count / 100)
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
      Btn,
      {
        disabled: offset + 100 >= count,
        onClick: () => onPage(offset + 100),
        children: "\u4E0B\u4E00\u9875"
      }
    )
  ] });
}
var formats = ".txt,.md,.mdx,.markdown,.pdf,.docx,.doc,.xlsx,.xls,.ppt,.pptx";
function Help({ title: title2, children }) {
  const [open, setOpen] = (0, import_react2.useState)(false);
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
      "button",
      {
        type: "button",
        className: "kb-help",
        "aria-label": title2,
        "aria-haspopup": "dialog",
        "aria-expanded": open,
        onClick: () => setOpen(true),
        children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { "aria-hidden": "true", children: "?" })
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
      import_dsh_client_ui_primitives.Modal,
      {
        open,
        title: title2,
        closeLabel: "\u5173\u95ED\u8BF4\u660E",
        onClose: () => setOpen(false),
        className: "wtt-kb-popup",
        contentClassName: "kb-scroll",
        children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "kb-guide", children })
      }
    )
  ] });
}
function Entry({ icon, title: title2, description, onClick }) {
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { type: "button", className: "kb-entry", onClick, children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("i", { children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Icon, { type: icon }) }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("strong", { children: title2 }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("small", { children: description })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Icon, { type: "next" })
  ] });
}
function LibraryEditor({
  form,
  edit,
  save,
  scopeName,
  targets,
  busy,
  error,
  fail,
  renderFactorySlot
}) {
  const { mode, target, files = [] } = form;
  const move = mode === "move", wiki = mode === "wiki" || move, note = mode === "note";
  const picker = (0, import_react2.useRef)(null);
  const update = (patch) => {
    fail("");
    edit({ ...form, ...patch });
  };
  const close = () => {
    if (!busy) {
      fail("");
      edit(null);
    }
  };
  const heading = note ? form.id ? "\u7F16\u8F91\u8BB0\u5FC6" : "\u6DFB\u52A0\u8BB0\u5FC6" : move ? "\u66F4\u6539 Wiki \u6587\u4EF6\u5939" : wiki ? "\u8FDE\u63A5\u5DF2\u6709 Wiki" : "\u5BFC\u5165\u672C\u5730\u6587\u4EF6";
  const submit = note ? "\u4FDD\u5B58\u8BB0\u5FC6" : move ? "\u6838\u5BF9\u5E76\u66F4\u65B0" : wiki ? "\u8FDE\u63A5\u5E76\u540C\u6B65" : !files.length ? target ? "\u5BFC\u5165\u6587\u4EF6" : "\u521B\u5EFA\u7A7A\u8D44\u6599\u5E93" : (target ? "\u5BFC\u5165" : "\u521B\u5EFA\u5E76\u5BFC\u5165") + " " + files.length + " \u4EFD";
  const setRoot = (root, picked = false) => {
    const folder = (s) => (s || "").split(/[\\/]/).filter(Boolean).at(-1)?.slice(0, 100) || "";
    const next = {
      ...form,
      root,
      name: !form.name || form.name === folder(form.root) ? folder(root) : form.name
    };
    update(next);
    if (picked && !move && globalThis.dshDesktop) void save(null, next);
  };
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
    import_dsh_client_ui_primitives.Modal,
    {
      open: true,
      title: heading,
      className: "wtt-kb-popup",
      contentClassName: "kb-scroll",
      closeLabel: "\u5173\u95ED",
      onClose: close,
      description: "\u4F7F\u7528\u8303\u56F4 \xB7 " + scopeName,
      footer: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Btn, { disabled: !!busy, onClick: close, children: "\u53D6\u6D88" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
          Btn,
          {
            primary: true,
            type: "submit",
            form: "wtt-kb-editor",
            disabled: !!busy || !!target && !files.length,
            children: submit
          }
        )
      ] }),
      children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("form", { id: "wtt-kb-editor", onSubmit: save, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("fieldset", { disabled: !!busy, className: "kb-fields", children: [
        note ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("label", { children: [
          "\u8BB0\u5FC6\u5185\u5BB9",
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
            "textarea",
            {
              "data-modal-autofocus": true,
              required: true,
              maxLength: 1200,
              placeholder: "\u4F8B\u5982\uFF0C\u5199\u5468\u62A5\u65F6\u5148\u5217\u7ED3\u8BBA\uFF0C\u518D\u5199\u8FDB\u5C55\u548C\u98CE\u9669\u3002",
              value: form.body,
              onChange: (e) => update({ body: e.target.value })
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("small", { children: [
            "\u8BF7\u52FF\u586B\u5199\u5BC6\u7801\u6216\u5BC6\u94A5\u3002",
            form.body.length,
            " / 1200"
          ] })
        ] }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
          wiki ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_jsx_runtime2.Fragment, { children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "kb-field", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("label", { htmlFor: "wtt-kb-path", children: "Wiki \u6587\u4EF6\u5939" }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "kb-folder", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                import_dsh_client_ui_primitives.Input,
                {
                  id: "wtt-kb-path",
                  "data-modal-autofocus": true,
                  required: true,
                  placeholder: "\u7C98\u8D34\u6587\u4EF6\u5939\u7684\u5B8C\u6574\u8DEF\u5F84",
                  value: form.root || "",
                  onChange: (e) => setRoot(e.target.value)
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                DirectoryPicker,
                {
                  renderFactorySlot,
                  onError: fail,
                  onPicked: (path) => setRoot(path, true)
                }
              )
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("small", { children: move ? "\u8BF7\u9009\u62E9\u79FB\u52A8\u540E\u7684\u6587\u4EF6\u5939\uFF0C\u4FDD\u7559\u6587\u6863\u5185\u5BB9\u548C\u76F8\u5BF9\u8DEF\u5F84\u3002" : "\u63D2\u4EF6\u4ECE index.md \u627E\u5230\u6587\u6863\uFF0C\u6BCF\u4E24\u5206\u949F\u68C0\u67E5\u66F4\u65B0\uFF0C\u4E0D\u6539\u52A8\u539F\u6587\u4EF6\u3002" }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("details", { className: "kb-path-help", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("summary", { children: "\u8BE5\u9009\u54EA\u4E2A\u6587\u4EF6\u5939\uFF1F" }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("small", { children: "\u9009\u62E9\u5305\u542B\u4EE5\u4E0B\u4EFB\u4E00\u7D22\u5F15\u7684\u6587\u4EF6\u5939\u3002\u53EA\u6709\u96F6\u6563\u6587\u4EF6\u65F6\uFF0C\u8BF7\u7528\u300C\u5BFC\u5165\u672C\u5730\u6587\u4EF6\u300D\u3002" }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("code", { children: [
                "index.md",
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("br", {}),
                "indexes/index.md",
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("br", {}),
                "wiki/index.md",
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("br", {}),
                "wiki/indexes/index.md"
              ] })
            ] })
          ] }) }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "kb-field", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                "input",
                {
                  ref: picker,
                  type: "file",
                  multiple: true,
                  hidden: true,
                  accept: formats,
                  onChange: (e) => {
                    if (e.target.files.length)
                      update({ files: [...e.target.files] });
                    e.target.value = "";
                  }
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
                "button",
                {
                  "data-modal-autofocus": true,
                  type: "button",
                  className: "kb-pick-files",
                  onClick: () => picker.current.click(),
                  children: [
                    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Icon, { type: "upload" }),
                    files.length ? "\u91CD\u65B0\u9009\u62E9\u6587\u4EF6" : "\u9009\u62E9\u6587\u4EF6\uFF08\u53EF\u591A\u9009\uFF09"
                  ]
                }
              ),
              !!files.length && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("small", { className: "kb-selected", children: files.map((f) => f.name).join("\u3001") }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("small", { children: "PDF\u3001Word\u3001Excel\u3001PPT\u3001Markdown\u3001TXT\uFF0C\u6BCF\u4EFD\u6700\u591A 20 MiB\u3002\u626B\u63CF\u4EF6\u8BF7\u5148\u8BC6\u522B\u6587\u5B57\u3002\u8D44\u6599\u5E93\u4F1A\u5728\u672C\u673A\u4FDD\u5B58\u526F\u672C\u3002" })
            ] }),
            !!targets.length && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("label", { children: [
              "\u5BFC\u5165\u5230",
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
                "select",
                {
                  value: target || "",
                  onChange: (e) => update({ target: e.target.value }),
                  children: [
                    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: "", children: "\u65B0\u5EFA\u8D44\u6599\u5E93" }),
                    targets.map((l) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("option", { value: l.id, children: [
                      l.name,
                      !l.enabled ? "\uFF08\u5DF2\u505C\u7528\uFF09" : ""
                    ] }, l.id))
                  ]
                }
              )
            ] })
          ] }),
          !move && !target && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("label", { children: [
            "\u8D44\u6599\u5E93\u540D\u79F0",
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
              import_dsh_client_ui_primitives.Input,
              {
                required: true,
                maxLength: 100,
                placeholder: wiki ? "\u9ED8\u8BA4\u4F7F\u7528\u6587\u4EF6\u5939\u540D\u79F0" : "\u4F8B\u5982\uFF0C\u4EA7\u54C1\u624B\u518C",
                value: form.name || "",
                onChange: (e) => update({ name: e.target.value })
              }
            )
          ] })
        ] }),
        busy && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("small", { role: "status", children: busy }),
        error && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { role: "alert", children: error })
      ] }) })
    }
  );
}
function App({ renderFactorySlot, botTarget }) {
  const [readyScope, loaded] = (0, import_react2.useState)(null), [scope, select] = (0, import_react2.useState)(""), [data, show] = (0, import_react2.useState)({ libraries: [], notes: [], workspaces: [] });
  const [tab, change] = (0, import_react2.useState)("\u8D44\u6599\u5E93"), [form, edit] = (0, import_react2.useState)(null), [busy, wait] = (0, import_react2.useState)(""), [error, fail] = (0, import_react2.useState)(""), [notice, tell] = (0, import_react2.useState)("");
  const [active, choose] = (0, import_react2.useState)(null), [docs, list] = (0, import_react2.useState)([]), [offset, page] = (0, import_react2.useState)(0), [query, ask] = (0, import_react2.useState)(""), [result, answer] = (0, import_react2.useState)(null), [view, preview] = (0, import_react2.useState)(null);
  const searching = (0, import_react2.useRef)(null);
  const dialog = (0, import_react2.useRef)(null);
  const lib = data.libraries.find((l) => l.id === active);
  const call = (action, fields, signal) => api(scope, action, fields, signal);
  const options = data.workspaces.filter((w) => w.id !== scope);
  const available = lib ? [
    ...options,
    ...lib.recipients.filter((id2) => !options.some((w) => w.id === id2)).map((id2) => ({ id: id2, title: "\u5DF2\u79FB\u9664\u7684\u9879\u76EE " + id2.slice(0, 6) }))
  ] : [];
  function cancelSearch() {
    const current = searching.current;
    if (!current) return;
    current.controller.abort();
    call("cancel", { requestId: current.requestId }).catch(() => {
    });
  }
  (0, import_react2.useEffect)(() => () => cancelSearch(), [scope]);
  async function run(fn, label = "\u5904\u7406\u4E2D\u2026") {
    if (busy) return;
    wait(label);
    fail("");
    tell("");
    try {
      await fn();
    } catch (e) {
      if (e.name === "AbortError") tell("\u5DF2\u53D6\u6D88\u641C\u7D22");
      else fail(e.message);
    } finally {
      wait("");
    }
  }
  async function refresh(key = active, at = offset, noteOffset = tab === "\u8BB0\u5FC6" ? data.noteOffset : 0) {
    const catalog = await call("status", { noteOffset });
    const selected = catalog.libraries.find((l) => l.id === key);
    show(catalog);
    choose(selected?.id ?? null);
    const pos = selected ? Math.max(0, Math.min(Math.floor((selected.count - 1) / 100) * 100, at)) : 0;
    page(pos);
    list(selected ? await call("list", { lib: key, offset: pos }) : []);
  }
  function reset() {
    answer(null);
    ask("");
    edit(null);
    choose(null);
    preview(null);
    page(0);
    fail("");
    tell("");
  }
  (0, import_react2.useEffect)(() => {
    let live = true;
    api(scope || "*", "status").then((x) => {
      if (!live) return;
      if (!scope && x.workspaces.length === 1) {
        select(x.workspaces[0].id);
        return;
      }
      loaded(scope);
      show(scope ? x : { ...x, libraries: [], notes: [], noteCount: 0 });
    }).catch((e) => {
      if (live) fail(e.message);
    });
    return () => {
      live = false;
    };
  }, [scope]);
  (0, import_react2.useEffect)(() => {
    if (view) dialog.current?.showModal();
  }, [view]);
  const visit = (0, import_react2.useRef)(null);
  (0, import_react2.useEffect)(() => {
    if (!botTarget?.lib || visit.current === botTarget.ticket || readyScope === null || busy) return;
    visit.current = botTarget.ticket;
    if (form) {
      fail("\u8BF7\u5148\u4FDD\u5B58\u5F53\u524D\u7F16\u8F91\uFF0C\u518D\u67E5\u770B\u8D44\u6599\u3002");
      return;
    }
    run(async () => {
      const { workspace, lib: lib2, path, hash } = botTarget;
      const local = await api(workspace, "status");
      const target = local.libraries.some((l) => l.id === lib2) ? workspace : "*";
      const catalog = target === workspace ? local : await api("*", "status");
      const library = catalog.libraries.find((l) => l.id === lib2);
      if (!library?.enabled || library.offline) throw Error("\u6B64\u8D44\u6599\u5E93\u5DF2\u64A4\u6743\u3001\u505C\u7528\u6216\u79BB\u7EBF\u3002");
      const doc = path ? await api(target, "preview", { lib: lib2, path, hash }) : null;
      if (doc && doc.hash !== hash) throw Error("\u539F\u6587\u7248\u672C\u5DF2\u6539\u53D8\uFF0C\u8BF7\u91CD\u65B0\u68C0\u7D22\u3002");
      const rows = await api(target, "list", { lib: lib2, offset: 0 });
      if (visit.current !== botTarget.ticket) return;
      reset();
      change("\u8D44\u6599\u5E93");
      select(target);
      loaded(target);
      show(catalog);
      choose(lib2);
      list(rows);
      if (doc) preview({ ...doc, lib: lib2, hit: botTarget });
    });
  }, [botTarget, readyScope, busy]);
  function start(next) {
    fail("");
    tell("");
    edit(next);
  }
  async function save(e, selected) {
    e?.preventDefault();
    const input = selected || form;
    await run(
      async () => {
        if (input.mode === "note") {
          if (!input.body.trim()) throw Error("\u8BF7\u586B\u5199\u8981\u4FDD\u5B58\u7684\u5185\u5BB9");
          if (scope === "*" && !confirm("\u4FDD\u5B58\u4E3A\u5168\u5C40\u8BB0\u5FC6\uFF1F\u6240\u6709\u9879\u76EE\u90FD\u53EF\u4EE5\u68C0\u7D22\u8FD9\u6761\u5185\u5BB9\u3002"))
            return;
          await call("remember", {
            id: input.id,
            body: input.body,
            previous: input.previous
          });
          change("\u8BB0\u5FC6");
          await refresh(null, 0, 0);
          tell("\u8BB0\u5FC6\u5DF2\u4FDD\u5B58");
        } else if (input.mode === "move") {
          await call("relocate", { lib: active, root: input.root });
          await refresh(active, 0);
          tell("\u5DF2\u66F4\u65B0 Wiki \u4F4D\u7F6E");
        } else {
          if (!input.target && !input.name?.trim())
            throw Error("\u8BF7\u586B\u5199\u8D44\u6599\u5E93\u540D\u79F0");
          if (input.mode === "wiki" && !input.root?.trim())
            throw Error("\u8BF7\u9009\u62E9 Wiki \u6587\u4EF6\u5939");
          const key = input.target ? Number(input.target) : (await call("create", {
            name: input.name,
            root: input.root?.trim()
          })).id;
          change("\u8D44\u6599\u5E93");
          edit(null);
          if (input.files?.length) await upload(key, input.files);
          else {
            await refresh(key, 0);
            tell(input.mode === "wiki" ? "Wiki \u5DF2\u8FDE\u63A5" : "\u8D44\u6599\u5E93\u5DF2\u521B\u5EFA");
          }
        }
        edit(null);
        answer(null);
        ask("");
      },
      input.mode === "wiki" ? "\u6B63\u5728\u8BFB\u53D6\u76EE\u5F55\u3001\u5EFA\u7ACB\u7D22\u5F15\u2026" : input.mode === "move" ? "\u6838\u5BF9\u7D22\u5F15\u548C\u539F\u4EF6\u2026" : "\u4FDD\u5B58\u4E2D\u2026"
    );
  }
  async function upload(key, files) {
    const errors = [];
    let added = 0, skipped = 0;
    for (const [i, f] of files.entries()) {
      wait("\u5BFC\u5165 " + (i + 1) + " / " + files.length + " \xB7 " + f.name);
      try {
        if (f.size > 20971520) throw Error("\u8D85\u8FC7 20 MiB");
        const same = (await call("list", { lib: key, filter: f.name })).find(
          (d) => d.path === f.name
        );
        if (same && !confirm("\u66FF\u6362\u300C" + f.name + "\u300D\u5728\u672C\u5E93\u4E2D\u7684\u526F\u672C\uFF1F")) {
          skipped++;
          continue;
        }
        const r = await call("upload", {
          lib: key,
          filename: f.name,
          content: await file64(f),
          replace: same?.hash
        });
        if (r.unchanged) skipped++;
        else added++;
      } catch (e) {
        errors.push(f.name + " \xB7 " + e.message);
      }
    }
    await refresh(key, 0);
    answer(null);
    tell("\u5DF2\u5BFC\u5165 " + added + " \u4EFD\uFF0C\u8DF3\u8FC7 " + skipped + " \u4EFD");
    if (errors.length)
      fail(
        errors.length + " \u4EFD\u5BFC\u5165\u5931\u8D25\uFF0C\u53EF\u91CD\u65B0\u9009\u62E9\u6587\u4EF6\u3002\n" + errors.join("\n")
      );
  }
  function open(h) {
    return run(async () => {
      const doc = await call("preview", {
        lib: h.lib ?? active,
        path: h.path,
        hash: h.hash
      });
      preview({ ...doc, lib: h.lib ?? active, hit: h });
    });
  }
  function mutate(action, fields, key = active) {
    run(
      async () => {
        await call(action, fields);
        if (action === "sync") tell("\u5DF2\u68C0\u67E5 Wiki \u66F4\u65B0");
        answer(null);
        await refresh(key, 0);
      },
      action === "sync" ? "\u6B63\u5728\u540C\u6B65\u2026" : "\u66F4\u65B0\u4E2D\u2026"
    );
  }
  const newNote = () => start({ mode: "note", body: "" });
  function search(e) {
    e.preventDefault();
    if (!query.trim()) {
      answer(null);
      return;
    }
    run(async () => {
      const requestId = crypto.randomUUID(), controller = new AbortController();
      searching.current = { requestId, controller };
      try {
        const r = await call(
          "search",
          { q: query, requestId, ...lib ? { lib: active } : {} },
          controller.signal
        );
        if (!controller.signal.aborted) answer(r);
      } finally {
        searching.current = null;
      }
    }, "\u641C\u7D22\u4E2D\u2026");
  }
  const scopeName = scope === "*" ? "\u6240\u6709\u9879\u76EE" : data.workspaces.find((w) => w.id === scope)?.title || "\u5F53\u524D\u9879\u76EE";
  const targets = data.libraries.filter((l) => !l.root && !l.shared);
  const memory = tab === "\u8BB0\u5FC6";
  const home = !lib && !memory;
  const clearSearch = () => {
    fail("");
    answer(null);
    ask("");
  };
  const notes = result?.notes ?? data.notes;
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("main", { className: "wtt-kb", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "kb-inner", children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("header", { children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "kb-row", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("img", { src: wattter_agent_default, width: "32", height: "32", alt: "" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h1", { children: title })
      ] }),
      scope && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "kb-row kb-scope", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("label", { htmlFor: "kb-scope", children: "\u4F7F\u7528\u8303\u56F4" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
          "select",
          {
            id: "kb-scope",
            "aria-label": "\u8D44\u6599\u4E0E\u8BB0\u5FC6\u8303\u56F4",
            value: scope,
            disabled: !!busy,
            onChange: (e) => {
              if (e.target.value === scope) return;
              loaded(null);
              reset();
              change("\u8D44\u6599\u5E93");
              select(e.target.value);
              show({
                ...data,
                libraries: [],
                notes: [],
                noteCount: 0,
                noteOffset: 0,
                capture: false
              });
            },
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: "*", children: "\u5168\u5C40 \xB7 \u6240\u6709\u9879\u76EE" }),
              data.workspaces.map((w) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("option", { value: w.id, title: w.path, children: [
                "\u9879\u76EE \xB7 ",
                w.title
              ] }, w.id))
            ]
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(Help, { title: "\u4F7F\u7528\u8303\u56F4\u600E\u4E48\u9009\uFF1F", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("p", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("b", { children: "\u5168\u5C40" }),
            "\u3000\u6240\u6709\u9879\u76EE\u7684\u5BF9\u8BDD\u90FD\u80FD\u4F7F\u7528\uFF0C\u9002\u5408\u4E2A\u4EBA\u504F\u597D\u3001\u901A\u7528\u624B\u518C\u3002"
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("p", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("b", { children: "\u9879\u76EE" }),
            "\u9002\u5408\u9879\u76EE\u8981\u6C42\u548C\u5185\u90E8\u8D44\u6599\u3002\u53EF\u5355\u72EC\u5171\u4EAB\u8D44\u6599\u5E93\uFF0C\u8BB0\u5FC6\u53EA\u5728\u672C\u9879\u76EE\u4F7F\u7528\u3002"
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { children: "\u8FD9\u91CC\u51B3\u5B9A\u4F60\u5728\u9762\u677F\u91CC\u67E5\u770B\u548C\u4FDD\u5B58\u7684\u5185\u5BB9\u3002\u804A\u5929\u65F6\uFF0CDSH \u6839\u636E\u5DE5\u4F5C\u76EE\u5F55\u8BC6\u522B\u9879\u76EE\uFF0C\u627E\u4E0D\u5230\u9879\u76EE\u65F6\u53EA\u67E5\u5168\u5C40\u3002" })
        ] })
      ] })
    ] }),
    !scope && error && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { role: "alert", children: error }),
    !scope && !error && readyScope === "" && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h2", { className: "kb-pick", children: "\u54EA\u4E9B\u9879\u76EE\u53EF\u4EE5\u4F7F\u7528\u8FD9\u4E9B\u5185\u5BB9\uFF1F" }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "kb-grid", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { className: "kb-card kb-item", onClick: () => select("*"), children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("i", { children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Icon, { type: "book" }) }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("strong", { children: "\u5168\u5C40 \xB7 \u6240\u6709\u9879\u76EE" }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("small", { children: "\u901A\u7528\u624B\u518C\u3001\u4E2A\u4EBA\u504F\u597D" })
        ] }),
        !data.workspaces.length && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Btn, { onClick: () => run(async () => {
          const status = await api("*", "status");
          show(status);
        }), children: "\u5728 DSH \u521B\u5EFA\u5DE5\u4F5C\u533A\u540E\u5237\u65B0" }),
        data.workspaces.map((w) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
          "button",
          {
            className: "kb-card kb-item",
            onClick: () => select(w.id),
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("i", { children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Icon, { type: "folder" }) }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("strong", { children: [
                "\u9879\u76EE \xB7 ",
                w.title
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("small", { children: w.path })
            ]
          },
          w.id
        ))
      ] })
    ] }),
    busy === "\u641C\u7D22\u4E2D\u2026" && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "kb-row kb-between", role: "status", children: [
      "\u6B63\u5728\u641C\u7D22",
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Btn, { onClick: cancelSearch, children: "\u53D6\u6D88\u641C\u7D22" })
    ] }),
    scope && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("fieldset", { disabled: !!busy || readyScope !== scope, children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("nav", { children: [
        ["\u8D44\u6599\u5E93", "\u8BB0\u5FC6", "\u7ED3\u6784\u5316\u8D44\u6599"].map((t) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
          "button",
          {
            "aria-pressed": tab === t,
            onClick: () => {
              reset();
              change(t);
              run(() => refresh(null, 0, 0));
            },
            children: [
              t,
              t !== "\u7ED3\u6784\u5316\u8D44\u6599" && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("small", { children: t === "\u8D44\u6599\u5E93" ? data.libraries.length : data.noteCount || 0 })
            ]
          },
          t
        )),
        tab !== "\u7ED3\u6784\u5316\u8D44\u6599" && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "kb-setting", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "kb-setting-title", children: [
              "\u5BF9\u8BDD\u65F6\u81EA\u52A8\u67E5\u8D44\u6599\u548C\u8BB0\u5FC6",
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(Help, { title: "\u5BF9\u8BDD\u65F6\u4F1A\u67E5\u54EA\u4E9B\u5185\u5BB9\uFF1F", children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { children: "\u5F00\u542F\u540E\uFF0C\u6240\u6709\u9879\u76EE\u7684 DSH \u5BF9\u8BDD\u90FD\u4F1A\u6309\u95EE\u9898\u67E5\u627E\u5168\u5C40\u3001\u672C\u9879\u76EE\u548C\u5171\u4EAB\u7ED9\u672C\u9879\u76EE\u7684\u5185\u5BB9\u3002" }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { children: "\u6700\u591A\u5C06 4 \u4EFD\u8D44\u6599\u7684\u7247\u6BB5\u548C 3 \u6761\u8BB0\u5FC6\u53D1\u7ED9\u5F53\u524D\u6A21\u578B\u3002\u6CA1\u6709\u5339\u914D\u6216\u67E5\u627E\u8D85\u65F6\u5C31\u8DF3\u8FC7\u3002\u8FD9\u4E2A\u5F00\u5173\u53EA\u67E5\u627E\u5185\u5BB9\uFF0C\u4E0D\u4F1A\u628A\u804A\u5929\u5199\u5165\u8BB0\u5FC6\u3002" }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("p", { children: [
                  "\u5173\u95ED\u540E\u4ECD\u53EF\u5728\u8FD9\u91CC\u641C\u7D22\uFF0C\u5386\u53F2\u5BF9\u8BDD\u4FDD\u7559\u5DF2\u6709\u5F15\u7528\u3002\u5728 DSH \u539F\u751F\u5BF9\u8BDD\u91CC\u4E5F\u53EF\u4EE5\u8F93\u5165 ",
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("code", { children: "/wtt-search \u5173\u952E\u8BCD" }),
                  "\u3002"
                ] })
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("small", { children: [
              "\u6240\u6709\u9879\u76EE \xB7",
              " ",
              data.auto ? "\u76F8\u5173\u5185\u5BB9\u4F1A\u53D1\u9001\u7ED9\u5F53\u524D\u6A21\u578B" : "\u5DF2\u5173\u95ED\uFF0C\u53EF\u624B\u52A8\u641C\u7D22"
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
            import_dsh_client_ui_primitives.Switch,
            {
              label: "\u5BF9\u8BDD\u65F6\u81EA\u52A8\u67E5\u8D44\u6599\u548C\u8BB0\u5FC6",
              checked: !!data.auto,
              onChange: (enabled) => {
                if (!enabled || confirm(
                  "\u4E3A\u6240\u6709\u9879\u76EE\u5F00\u542F\u81EA\u52A8\u67E5\u627E\uFF1F\n\n\u6BCF\u6B21\u63D0\u95EE\u65F6\uFF0C\u5339\u914D\u7684\u5168\u5C40\u3001\u672C\u9879\u76EE\u548C\u5171\u4EAB\u8D44\u6599\u7247\u6BB5\u53CA\u8BB0\u5FC6\u4F1A\u53D1\u9001\u7ED9\u5F53\u524D\u5BF9\u8BDD\u6A21\u578B\u3002"
                ))
                  mutate("auto", { enabled });
              }
            }
          )
        ] })
      ] }),
      tab === "\u7ED3\u6784\u5316\u8D44\u6599" ? scope === "*" ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { children: "\u8BF7\u9009\u62E9\u5177\u4F53\u5DE5\u4F5C\u533A\u7BA1\u7406\u7ED3\u6784\u5316\u8D44\u6599\u3002" }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Records, { call, Btn, Input: import_dsh_client_ui_primitives.Input }, scope) : /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
        home && !result && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "kb-entries", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
            Entry,
            {
              icon: "folder",
              title: "\u8FDE\u63A5\u5DF2\u6709 Wiki",
              description: "\u9009\u62E9\u542B index.md \u7684\u6587\u4EF6\u5939\uFF0C\u539F\u6587\u4EF6\u53EA\u8BFB",
              onClick: () => start({ mode: "wiki" })
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
            Entry,
            {
              icon: "upload",
              title: "\u5BFC\u5165\u672C\u5730\u6587\u4EF6",
              description: "\u628A PDF\u3001Word\u3001\u8868\u683C\u7B49\u5B58\u5165\u65B0\u5E93\u6216\u5DF2\u6709\u5E93",
              onClick: () => start({ mode: "new" })
            }
          )
        ] }),
        memory && !result && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "kb-row kb-between", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h2", { children: scope === "*" ? "\u901A\u7528\u504F\u597D" : "\u9879\u76EE\u8981\u6C42\u4E0E\u504F\u597D" }),
              scope === "*" && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("small", { children: "\u60F3\u5728\u5BF9\u8BDD\u91CC\u4FDD\u5B58\u8BB0\u5FC6\uFF1F\u5148\u5728\u300C\u4F7F\u7528\u8303\u56F4\u300D\u9009\u62E9\u5177\u4F53\u9879\u76EE\u3002" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Btn, { primary: true, onClick: newNote, children: "\uFF0B \u6DFB\u52A0\u8BB0\u5FC6" })
          ] }),
          scope !== "*" && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "kb-setting kb-capture", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "kb-setting-title", children: [
                "\u7528\u300C\u8BB0\u4F4F\uFF1A\u300D\u4FDD\u5B58\u9879\u76EE\u8BB0\u5FC6",
                /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(Help, { title: "\u600E\u6837\u4ECE\u5BF9\u8BDD\u4FDD\u5B58\u8BB0\u5FC6\uFF1F", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { children: "\u5F00\u542F\u540E\uFF0C\u5728\u672C\u9879\u76EE\u7684 DSH \u6216\u5C0F\u74E6\u5BF9\u8BDD\u91CC\u5355\u72EC\u53D1\u4E00\u884C\uFF0C\u4F8B\u5982\u300C\u8BB0\u4F4F\uFF1A\u6240\u6709\u62A5\u4EF7\u90FD\u7528\u4EBA\u6C11\u5E01\u300D\u3002" }),
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { children: "\u666E\u901A\u6D88\u606F\u4E0D\u4F1A\u53D8\u6210\u8BB0\u5FC6\u3002\u4E34\u65F6\u8981\u6C42\u3001\u8DE8\u9879\u76EE\u8981\u6C42\u548C\u7591\u4F3C\u5BC6\u94A5\u7B49\u4F1A\u8DF3\u8FC7\u3002\u8BF7\u5728\u8FD9\u91CC\u6838\u5BF9\u4FDD\u5B58\u7ED3\u679C\uFF0C\u5173\u95ED\u6B64\u9879\u4F1A\u4FDD\u7559\u5DF2\u6709\u8BB0\u5FC6\u3002" }),
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("p", { children: [
                    "DSH \u539F\u751F\u9879\u76EE\u5BF9\u8BDD\u8FD8\u53EF\u4EE5\u76F4\u63A5\u4F7F\u7528",
                    " ",
                    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("code", { children: "/wtt-remember \u5185\u5BB9" }),
                    "\uFF0C\u65E0\u9700\u5F00\u542F\u6B64\u9879\u3002"
                  ] })
                ] })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("small", { children: "\u4EC5\u672C\u9879\u76EE \xB7 \u5355\u72EC\u53D1\u9001\u4E00\u884C\uFF0C\u5982\u300C\u8BB0\u4F4F\uFF1A\u5468\u62A5\u5148\u5199\u7ED3\u8BBA\u300D" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
              import_dsh_client_ui_primitives.Switch,
              {
                checked: !!data.capture,
                label: "\u7528\u300C\u8BB0\u4F4F\uFF1A\u300D\u4FDD\u5B58\u9879\u76EE\u8BB0\u5FC6",
                onChange: (enabled) => mutate("capture", { enabled })
              }
            )
          ] })
        ] }),
        lib && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { className: "kb-back", onClick: reset, children: "\u2190 \u8FD4\u56DE\u8D44\u6599\u5E93" }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "kb-row kb-between", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h2", { children: lib.name }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("small", { children: [
                lib.root ? "\u672C\u5730 Wiki" : "\u5BFC\u5165\u6587\u4EF6",
                " \xB7 ",
                lib.count,
                " \u4EFD",
                lib.shared ? " \xB7 \u6765\u81EA\u5176\u4ED6\u9879\u76EE\uFF0C\u53EA\u8BFB" : "",
                !lib.enabled ? " \xB7 \u5DF2\u6682\u505C\u68C0\u7D22\u548C\u5171\u4EAB" : ""
              ] })
            ] }),
            !lib.shared && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "kb-row", children: [
              lib.root ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                Btn,
                {
                  primary: true,
                  onClick: () => mutate("sync", { lib: active }),
                  children: "\u7ACB\u5373\u540C\u6B65"
                }
              ) : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                Btn,
                {
                  primary: true,
                  onClick: () => start({ mode: "new", target: String(active) }),
                  children: "\u5BFC\u5165\u6587\u4EF6"
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                Btn,
                {
                  onClick: () => {
                    if (!lib.enabled || confirm(
                      "\u6682\u505C\u300C" + lib.name + "\u300D\u7684\u68C0\u7D22\u548C\u5171\u4EAB\uFF1F\u4FDD\u7559\u5E93\u5185\u8D44\u6599\uFF0C\u53EF\u968F\u65F6\u6062\u590D\u3002"
                    ))
                      mutate("enabled", {
                        lib: active,
                        enabled: !lib.enabled
                      });
                  },
                  children: lib.enabled ? "\u6682\u505C\u4F7F\u7528" : "\u6062\u590D\u4F7F\u7528"
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                Btn,
                {
                  variant: "ghost",
                  onClick: () => {
                    if (confirm(
                      lib.root ? "\u65AD\u5F00\u300C" + lib.name + "\u300D\u5E76\u6E05\u9664\u672C\u5730\u7D22\u5F15\uFF1F\u539F\u6587\u4EF6\u4F1A\u4FDD\u7559\u3002" : "\u5220\u9664\u300C" + lib.name + "\u300D\u53CA\u5176\u4E2D\u6240\u6709\u5BFC\u5165\u526F\u672C\uFF1F\u539F\u6587\u4EF6\u4F1A\u4FDD\u7559\uFF0C\u5220\u9664\u540E\u65E0\u6CD5\u6062\u590D\u672C\u5E93\u3002"
                    ))
                      mutate("remove", { lib: active }, null);
                  },
                  children: lib.root ? "\u65AD\u5F00\u8FDE\u63A5" : "\u5220\u9664\u8D44\u6599\u5E93"
                }
              )
            ] })
          ] }),
          lib.offline && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { role: "alert", children: lib.shared ? "\u6765\u6E90\u4E0D\u53EF\u7528\uFF0C\u8BF7\u8054\u7CFB\u5171\u4EAB\u65B9\u540C\u6B65\u8D44\u6599\u3002" : "\u627E\u4E0D\u5230\u539F\u7D22\u5F15\u6216\u6587\u4EF6\u5DF2\u53D8\u52A8\u3002\u8BF7\u5148\u540C\u6B65\uFF0C\u76EE\u5F55\u5DF2\u79FB\u52A8\u65F6\u8BF7\u66F4\u6539\u6587\u4EF6\u5939\u3002" }),
          lib.root && !lib.shared && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("details", { className: "kb-meta", open: lib.offline, children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("summary", { children: [
              "\u540C\u6B65\u8BE6\u60C5 \xB7",
              " ",
              lib.updated ? updatedAt(lib.updated) : "\u7B49\u5F85\u9996\u6B21\u540C\u6B65"
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "kb-row", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { children: [
                lib.root,
                "/",
                lib.summary.indexRel
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Btn, { onClick: () => start({ mode: "move", root: "" }), children: "\u66F4\u6539\u6587\u4EF6\u5939" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("small", { children: "\u542F\u7528\u65F6\u6BCF\u4E24\u5206\u949F\u68C0\u67E5\u4E00\u6B21\u53D8\u5316\uFF0C\u4E0D\u4F1A\u6539\u5199\u539F\u6587\u4EF6\u3002" })
          ] }, lib.id),
          lib.summary.missing?.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("details", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("summary", { children: [
              "\u65E0\u6CD5\u6253\u5F00\u7684\u94FE\u63A5 \xB7 ",
              lib.summary.missing.length
            ] }),
            lib.summary.missing.join("\u3001")
          ] }),
          lib.summary.failed > 0 && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("details", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("summary", { children: [
              lib.summary.failed,
              " \u4EFD\u672A\u5BFC\u5165"
            ] }),
            lib.summary.errors.join("\u3001")
          ] })
        ] }),
        lib && scope !== "*" && !lib.shared && available.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("details", { className: "kb-share", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("summary", { children: [
            "\u5171\u4EAB\u7ED9\u5176\u4ED6\u9879\u76EE",
            lib.recipients.length ? " \xB7 " + lib.recipients.length : ""
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("small", { children: "\u52FE\u9009\u540E\uFF0C\u5BF9\u65B9\u53EF\u67E5\u770B\u6B64\u5E93\u548C\u540E\u7EED\u66F4\u65B0\u3002\u53D6\u6D88\u52FE\u9009\u5373\u53EF\u64A4\u9500\uFF0C\u8BB0\u5FC6\u4E0D\u4F1A\u5171\u4EAB\u3002" }),
          available.map((w) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("label", { title: w.path, children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
              "input",
              {
                type: "checkbox",
                checked: lib.recipients.includes(w.id),
                onChange: (e) => {
                  const enabled = e.target.checked;
                  if (!enabled || confirm(
                    "\u5141\u8BB8\u300C" + w.title + "\u300D\u68C0\u7D22\u548C\u9884\u89C8\u6B64\u5E93\u7684\u5168\u90E8\u8D44\u6599\u53CA\u540E\u7EED\u66F4\u65B0\uFF1F\u5F00\u542F\u5BF9\u8BDD\u81EA\u52A8\u67E5\u627E\u540E\uFF0C\u76F8\u5173\u5185\u5BB9\u4F1A\u53D1\u9001\u7ED9\u5F53\u524D\u6A21\u578B\u3002"
                  ))
                    mutate("share", {
                      lib: active,
                      target: w.id,
                      enabled
                    });
                }
              }
            ),
            w.title,
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("small", { children: w.path })
          ] }, w.id))
        ] }, lib.id),
        form && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
          LibraryEditor,
          {
            ...{
              form,
              edit,
              save,
              scopeName,
              targets,
              busy,
              error,
              fail,
              renderFactorySlot
            }
          }
        ),
        (lib && lib.enabled && !lib.offline && lib.count > 0 || !lib && (home && data.libraries.length > 0 || data.noteCount > 0)) && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("form", { className: "kb-find", onSubmit: search, children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Icon, { type: "search" }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
            "input",
            {
              maxLength: 2e3,
              type: "search",
              "aria-label": memory ? "\u641C\u7D22\u8BB0\u5FC6" : "\u641C\u7D22\u8D44\u6599",
              placeholder: lib ? "\u5728\u8FD9\u4E2A\u8D44\u6599\u5E93\u4E2D\u641C\u7D22\u6807\u9898\u6216\u6B63\u6587" : memory ? "\u641C\u7D22\u8BB0\u5FC6\u4E2D\u7684\u5173\u952E\u8BCD" : "\u641C\u7D22" + (scope === "*" ? "\u5168\u5C40" : "\u672C\u9879\u76EE") + "\u8D44\u6599\u548C\u8BB0\u5FC6",
              value: query,
              onChange: (e) => {
                ask(e.target.value);
                answer(null);
              }
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Btn, { type: "submit", children: "\u641C\u7D22" })
        ] }),
        !form && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { role: "status", children: busy === "\u641C\u7D22\u4E2D\u2026" ? "" : busy || notice }),
          error && !view && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { role: "alert", children: error })
        ] }),
        result ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "kb-row kb-between", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("h3", { children: [
              "\u641C\u7D22\u7ED3\u679C \xB7",
              " ",
              (!memory ? result.hits.length : 0) + result.notes.length
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Btn, { onClick: clearSearch, children: "\u6E05\u9664\u641C\u7D22" })
          ] }),
          (memory || !result.hits.length) && !result.notes.length && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { children: "\u6CA1\u6709\u5339\u914D\u7684\u5185\u5BB9\u3002\u8BD5\u8BD5\u539F\u6587\u91CC\u7684\u5173\u952E\u8BCD\u6216\u7F16\u53F7\uFF0C\u6216\u5207\u6362\u4F7F\u7528\u8303\u56F4\u3002" }),
          !memory && result.hits.map((h) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
            "button",
            {
              className: "kb-item kb-card",
              onClick: () => open(h),
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("strong", { children: h.title }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("small", { children: [
                  h.library,
                  " \xB7 ",
                  h.path,
                  " \xB7 ",
                  sourceLine(h)
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: h.body.slice(0, 260) })
              ]
            },
            h.doc
          ))
        ] }) : null,
        home && !result && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
          data.libraries.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h3", { className: "kb-list-title", children: "\u5DF2\u6DFB\u52A0\u7684\u8D44\u6599\u5E93" }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "kb-empty", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Icon, { type: "book" }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("strong", { children: "\u8FD8\u6CA1\u6709\u8D44\u6599\u5E93" }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("small", { children: "\u6DFB\u52A0\u8D44\u6599\u540E\uFF0C\u53EF\u6309\u5173\u952E\u8BCD\u641C\u7D22\u5E76\u67E5\u770B\u539F\u6587\u3002" }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Btn, { variant: "ghost", onClick: newNote, children: "\u53EA\u60F3\u8BB0\u4E0B\u504F\u597D\uFF1F\u6DFB\u52A0\u8BB0\u5FC6" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "kb-grid kb-libraries", children: data.libraries.map((l) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
            "button",
            {
              className: "kb-card kb-item",
              onClick: () => run(() => refresh(l.id, 0)),
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("i", { children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Icon, { type: l.root ? "folder" : "book" }) }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("strong", { children: l.name }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("small", { children: [
                  l.root ? "Wiki \xB7 \u53EA\u8BFB\u540C\u6B65" : "\u6587\u4EF6\u526F\u672C",
                  " \xB7 ",
                  l.count,
                  " \u4EFD",
                  l.shared && " \xB7 \u5176\u4ED6\u9879\u76EE\u5171\u4EAB",
                  !!l.recipients.length && " \xB7 \u5DF2\u5171\u4EAB\u7ED9 " + l.recipients.length + " \u4E2A\u9879\u76EE",
                  l.offline && " \xB7 \u5F85\u540C\u6B65",
                  !l.enabled && " \xB7 \u5DF2\u505C\u7528"
                ] })
              ]
            },
            l.id
          )) })
        ] }),
        memory && !result && !notes.length && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "kb-empty", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Icon, { type: "note" }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("strong", { children: "\u8FD8\u6CA1\u6709\u4FDD\u5B58\u8BB0\u5FC6" }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("small", { children: scope === "*" ? "\u8BD5\u8BD5\u6DFB\u52A0\u300C\u5148\u7ED9\u7ED3\u8BBA\uFF0C\u518D\u5217\u4F9D\u636E\u300D\uFF0C\u6240\u6709\u9879\u76EE\u90FD\u80FD\u4F7F\u7528\u3002" : "\u8BD5\u8BD5\u6DFB\u52A0\u300C\u672C\u9879\u76EE\u7684\u62A5\u4EF7\u7EDF\u4E00\u7528\u4EBA\u6C11\u5E01\u300D\u3002" })
        ] }),
        (memory || result) && notes.map((n) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("article", { className: "kb-card", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "kb-text", children: n.body }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "kb-row kb-between", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("small", { children: [
              result && "\u8BB0\u5FC6 \xB7 ",
              n.origin === "chat" ? "\u5BF9\u8BDD \xB7 " : n.origin === "command" ? "\u547D\u4EE4 \xB7 " : "\u624B\u52A8\u6DFB\u52A0 \xB7 ",
              updatedAt(n.updated)
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "kb-row", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                Btn,
                {
                  onClick: () => start({
                    mode: "note",
                    id: n.id,
                    previous: n.body,
                    body: n.body
                  }),
                  children: "\u7F16\u8F91"
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                Btn,
                {
                  onClick: () => {
                    if (confirm(
                      "\u5220\u9664\u8FD9\u6761\u8BB0\u5FC6\uFF1F\u5220\u9664\u540E\u65E0\u6CD5\u6062\u590D\uFF0C\u5386\u53F2\u5BF9\u8BDD\u4E2D\u7684\u5185\u5BB9\u4F1A\u4FDD\u7559\u3002"
                    ))
                      mutate("forget", { id: n.id });
                  },
                  children: "\u5220\u9664"
                }
              )
            ] })
          ] })
        ] }, n.id)),
        memory && !result && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
          Pagination,
          {
            offset: data.noteOffset,
            count: data.noteCount || 0,
            onPage: (at) => run(() => refresh(null, 0, at))
          }
        ),
        lib && !result && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
          !lib.count && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { children: lib.root ? "\u5C1A\u65E0\u53EF\u9884\u89C8\u7684\u6587\u6863\uFF0C\u8BF7\u68C0\u67E5 Wiki \u7D22\u5F15\u4E2D\u7684\u94FE\u63A5\u3002" : lib.shared ? "\u5171\u4EAB\u65B9\u5C1A\u672A\u5BFC\u5165\u6587\u4EF6\u3002" : "\u70B9\u51FB\u300C\u5BFC\u5165\u6587\u4EF6\u300D\u6DFB\u52A0\u7B2C\u4E00\u4EFD\u8D44\u6599\u3002" }),
          docs.map((d) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "kb-row kb-doc", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { onClick: () => open(d), children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("strong", { children: d.title }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("small", { children: [
                d.path,
                lib.root && !d.linked && " \xB7 \u672A\u5217\u5165\u7D22\u5F15"
              ] })
            ] }),
            !lib.root && !lib.shared && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
              Btn,
              {
                onClick: () => {
                  if (confirm(
                    "\u79FB\u9664\u300C" + d.path + "\u300D\u7684\u672C\u5E93\u526F\u672C\uFF1F\u539F\u6587\u4EF6\u4F1A\u4FDD\u7559\u3002"
                  ))
                    mutate("forgetFile", {
                      lib: active,
                      doc: d.id,
                      hash: d.hash
                    });
                },
                children: "\u79FB\u9664"
              }
            )
          ] }, d.id)),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
            Pagination,
            {
              offset,
              count: lib.count,
              onPage: (at) => run(() => refresh(active, at))
            }
          )
        ] })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
      "dialog",
      {
        "aria-label": "\u8D44\u6599\u539F\u6587",
        ref: dialog,
        onClose: () => {
          preview(null);
          fail("");
        },
        children: view && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("header", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h2", { children: view.title }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Btn, { onClick: () => dialog.current.close(), children: "\u5173\u95ED" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("small", { children: [
            view.path,
            /\.(?:docx?|xlsx?|pptx?)$/i.test(view.path) && " \xB7 \u6309 Office \u8F6C\u6362\u540E\u7684 PDF \u6807\u9875"
          ] }),
          view.hit.first && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("blockquote", { children: [
            sourceLine(view.hit),
            " \xB7 ",
            view.hit.body
          ] }),
          !!view.links.length && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("details", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("summary", { children: [
              "\u5173\u8054\u6587\u6863 \xB7 ",
              view.links.length
            ] }),
            view.links.map((path) => /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
              "button",
              {
                onClick: () => open({ path, lib: view.lib }),
                children: path
              },
              path
            ))
          ] }),
          error && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { role: "alert", children: error }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("pre", { children: view.source })
        ] })
      }
    )
  ] }) });
}
function apply(ctx) {
  ctx.slots.inject(
    "main",
    () => ctx.slots.register({ name: "main", key: id }, App)
  );
  ctx.slots.inject(
    "sidebar.panellist",
    () => ctx.slots.register(
      { name: "sidebar.panellist", id, order: 14, label: title },
      Brand
    )
  );
}

const plugin=module.exports;return {...plugin,apply(ctx){ctx.effect(()=>{const node=document.createElement('style');node.textContent=".wtt-kb,\n.wtt-kb-popup {\n  --bg: var(--dsw-alias-bg-base, #fafafa);\n  --paper: var(--dsw-alias-bg-layer-1, #fff);\n  --ink: var(--dsw-alias-label-primary, #1f232a);\n  --dim: var(--dsw-alias-label-secondary, #656c77);\n  --line: var(--dsw-alias-border-l2, #ddd);\n  --blue: var(--dsw-alias-link, #3066c9);\n}\n.wtt-kb {\n  height: 100%;\n  background: var(--bg);\n  color: var(--ink);\n  overflow: auto;\n  container-type: inline-size;\n  font: inherit;\n  font-size: 14px;\n  line-height: 1.6;\n}\n.wtt-kb * {\n  box-sizing: border-box;\n}\n.wtt-kb .kb-inner {\n  max-width: 1040px;\n  padding: clamp(16px, 4cqw, 44px);\n  margin: auto;\n  overflow-wrap: anywhere;\n}\n.wtt-kb :is(fieldset, h1, h2, h3) {\n  border: none;\n  padding: 0;\n  margin: 0;\n  min-width: 0;\n}\n.wtt-kb h1 {\n  font-size: 21px;\n  font-weight: 630;\n  letter-spacing: -0.5px;\n}\n.wtt-kb h2 {\n  font-size: 18px;\n}\n.wtt-kb h3 {\n  font-size: 15px;\n}\n.wtt-kb :where(.kb-row, header, nav, .kb-find) {\n  display: flex;\n  gap: 10px;\n  align-items: center;\n  flex-wrap: wrap;\n}\n.wtt-kb :is(.kb-between, header) {\n  justify-content: space-between;\n}\n.wtt-kb nav {\n  margin: 24px 0 22px;\n  align-items: end;\n  border-bottom: 1px solid var(--line);\n  gap: 16px;\n}\n.wtt-kb\n  :where(\n    nav > button,\n    .kb-doc button:first-child,\n    .kb-back,\n    .kb-item,\n    dialog details button\n  ) {\n  background: none;\n  cursor: pointer;\n  font: inherit;\n  color: inherit;\n  border: 0;\n  text-align: left;\n  padding: 0;\n}\n.wtt-kb nav > button {\n  border-bottom: 2px solid transparent;\n  padding: 8px 2px;\n  color: var(--dim);\n}\n.wtt-kb nav button[aria-pressed='true'] {\n  color: var(--blue);\n  border-color: currentColor;\n  font-weight: 600;\n}\n.wtt-kb nav > button small {\n  margin-left: 6px;\n}\n\n.wtt-kb select,\n.wtt-kb-popup :is(select, textarea) {\n  color: inherit;\n  font: inherit;\n  background: var(--paper);\n  border: 1px solid var(--line);\n  border-radius: 9px;\n  padding: 6px 12px;\n  max-width: 100%;\n}\n.wtt-kb-popup textarea {\n  min-height: 112px;\n  resize: vertical;\n}\n.wtt-kb :is(.kb-meta, small, p) {\n  color: var(--dim);\n  font-size: 13px;\n}\n.wtt-kb .kb-meta {\n  margin-block: 8px;\n}\n.wtt-kb .kb-card,\n.wtt-kb .kb-find {\n  background: var(--paper);\n  border: 1px solid var(--line);\n  padding: 20px;\n  border-radius: 14px;\n  margin-top: 14px;\n  width: 100%;\n}\n.wtt-kb .kb-item {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n}\n.wtt-kb .kb-grid {\n  display: grid;\n  gap: 14px;\n  grid-template-columns: repeat(auto-fill, minmax(min(100%, 245px), 1fr));\n  margin-top: 18px;\n}\n.wtt-kb .kb-grid .kb-item {\n  margin: 0;\n  min-height: 144px;\n  gap: 4px;\n}\n.wtt-kb .kb-item:hover {\n  border-color: var(--blue);\n}\n.wtt-kb .kb-item i {\n  background: color-mix(in srgb, var(--blue) 9%, transparent);\n  color: var(--blue);\n  border-radius: 10px;\n  padding: 9px;\n  display: flex;\n  margin-bottom: 12px;\n  align-self: flex-start;\n}\n.wtt-kb .kb-item strong {\n  font-size: 16px;\n}\n.wtt-kb .kb-find {\n  padding: 8px 12px;\n  flex-wrap: nowrap;\n  color: var(--dim);\n  margin-bottom: 20px;\n}\n.wtt-kb .kb-find input {\n  font: inherit;\n  background: none;\n  color: var(--ink);\n  border: none;\n  min-width: 0;\n  flex: 1;\n  outline-offset: 4px;\n}\n.wtt-kb .kb-text,\n.wtt-kb-popup [role='alert'],\n.wtt-kb [role='alert'] {\n  white-space: pre-wrap;\n  margin-bottom: 12px;\n}\n.wtt-kb [role='alert'] {\n  color: var(--dsw-alias-state-error-primary, #ca4230);\n  margin-top: 10px;\n}\n.wtt-kb [role='status']:not(:empty) {\n  padding: 12px 0;\n  color: var(--dim);\n}\n.wtt-kb .kb-back {\n  color: var(--blue);\n  margin-bottom: 14px;\n}\n.wtt-kb .kb-doc {\n  border-bottom: 1px solid var(--line);\n  padding: 12px 0;\n}\n.wtt-kb .kb-doc button:first-child {\n  flex: 1;\n  min-width: 0;\n  overflow-wrap: anywhere;\n}\n.wtt-kb .kb-doc small,\n.wtt-kb dialog details button {\n  display: block;\n}\n.wtt-kb dialog details button,\n.wtt-kb .kb-doc button:first-child:hover {\n  color: var(--blue);\n}\n.wtt-kb dialog {\n  border: 1px solid var(--line);\n  width: min(760px, 94vw);\n  max-height: 84vh;\n  padding: 0 22px 20px;\n  border-radius: 16px;\n  color: var(--ink);\n  background: var(--paper);\n}\n.wtt-kb dialog::backdrop {\n  background: #10152255;\n}\n.wtt-kb dialog header {\n  position: sticky;\n  top: 0;\n  padding: 15px 0;\n  background: var(--paper);\n}\n.wtt-kb pre {\n  font: inherit;\n  white-space: pre-wrap;\n  overflow-wrap: anywhere;\n}\n.wtt-kb blockquote {\n  border-left: 3px solid var(--blue);\n  margin: 16px 0;\n  padding-left: 12px;\n}\n@container (max-width:520px) {\n  .wtt-kb .kb-card {\n    padding: 15px;\n  }\n  .wtt-kb header {\n    gap: 12px;\n  }\n}\n.wtt-kb .kb-share {\n  margin: 14px 0;\n  font-size: 13px;\n}\n.wtt-kb details summary,\n.wtt-kb-popup .kb-path-help summary {\n  cursor: pointer;\n  color: var(--blue);\n}\n.wtt-kb .kb-share label {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 8px;\n  align-items: center;\n  padding: 8px 0;\n  border-bottom: 1px solid var(--line);\n}\n.wtt-kb .kb-pick {\n  margin-top: 36px;\n}\n.wtt-kb .kb-grid button:focus-visible {\n  outline: 2px solid var(--blue);\n  outline-offset: 3px;\n}\n.wtt-kb-popup .kb-folder {\n  display: grid;\n  grid-template-columns: minmax(0, 1fr) auto;\n  align-items: center;\n  gap: 10px;\n}\n.wtt-kb .kb-pages {\n  justify-content: center;\n  margin-block: 14px;\n}\n\n.wtt-kb .kb-scope {\n  gap: 6px;\n  max-width: 100%;\n  flex-wrap: nowrap;\n  color: var(--dim);\n  font-size: 13px;\n}\n.wtt-kb .kb-scope label {\n  flex: none;\n}\n.wtt-kb .kb-scope select {\n  min-width: 0;\n  max-width: min(245px, 50cqw);\n  color: var(--ink);\n  text-overflow: ellipsis;\n}\n\n.wtt-kb .kb-setting {\n  display: flex;\n  align-items: center;\n  gap: 12px;\n  justify-content: space-between;\n  margin-left: auto;\n  padding-bottom: 10px;\n}\n.wtt-kb .kb-setting-title {\n  font-size: 14px;\n  font-weight: 550;\n  display: flex;\n  align-items: center;\n  line-height: 1.4;\n}\n.wtt-kb .kb-setting small {\n  font-size: 12px;\n  display: block;\n}\n.wtt-kb .kb-capture {\n  padding: 12px 0;\n  margin-top: 14px;\n  border-block: 1px solid var(--line);\n}\n.wtt-kb .kb-help {\n  color: var(--dim);\n  font: inherit;\n  cursor: pointer;\n  display: grid;\n  place-items: center;\n  width: 26px;\n  height: 26px;\n  flex: none;\n  background: none;\n  border: none;\n  padding: 0;\n  border-radius: 50%;\n}\n.wtt-kb .kb-help span {\n  display: grid;\n  place-items: center;\n  border: 1.3px solid currentColor;\n  border-radius: 50%;\n  width: 16px;\n  height: 16px;\n  line-height: 1;\n  font-size: 11px;\n  font-weight: 600;\n}\n.wtt-kb .kb-help:hover,\n.wtt-kb .kb-help[aria-expanded='true'] {\n  color: var(--blue);\n  background: color-mix(in srgb, var(--blue) 12%, transparent);\n}\n.wtt-kb .kb-entries {\n  display: grid;\n  grid-template-columns: repeat(2, minmax(0, 1fr));\n  gap: 14px;\n  margin-bottom: 20px;\n}\n.wtt-kb .kb-entry {\n  cursor: pointer;\n  display: flex;\n  align-items: center;\n  gap: 14px;\n  text-align: left;\n  color: inherit;\n  font: inherit;\n  padding: 18px;\n  border: 1px solid color-mix(in srgb, var(--blue) 28%, var(--line));\n  border-radius: 14px;\n  background: color-mix(in srgb, var(--blue) 5%, var(--paper));\n  transition:\n    background 0.14s,\n    border-color 0.14s;\n}\n.wtt-kb .kb-entry i {\n  display: grid;\n  place-items: center;\n  width: 38px;\n  height: 38px;\n  background: color-mix(in srgb, var(--blue) 14%, transparent);\n  border-radius: 11px;\n  color: var(--blue);\n  flex: none;\n}\n.wtt-kb .kb-entry strong {\n  font-size: 16px;\n  display: block;\n  margin-bottom: 2px;\n}\n.wtt-kb .kb-entry > svg {\n  margin-left: auto;\n  flex: none;\n  color: var(--blue);\n  width: 17px;\n}\n.wtt-kb .kb-entry:hover {\n  background: color-mix(in srgb, var(--blue) 10%, var(--paper));\n  border-color: var(--blue);\n}\n.wtt-kb .kb-list-title {\n  margin-top: 24px;\n}\n.wtt-kb .kb-libraries {\n  margin-top: 10px;\n}\n.wtt-kb .kb-libraries .kb-item {\n  min-height: 0;\n  display: grid;\n  grid-template-columns: auto 1fr;\n  column-gap: 12px;\n  row-gap: 2px;\n  padding: 16px;\n  align-content: center;\n}\n.wtt-kb .kb-libraries i {\n  grid-row: span 2;\n  margin: 0;\n  align-self: center;\n  color: var(--dim);\n  background: color-mix(in srgb, var(--dim) 9%, transparent);\n}\n.wtt-kb .kb-libraries .kb-item:hover i {\n  color: var(--blue);\n}\n.wtt-kb .kb-empty {\n  display: grid;\n  justify-items: center;\n  gap: 8px;\n  text-align: center;\n  margin-block: 56px;\n}\n.wtt-kb .kb-empty svg {\n  color: var(--blue);\n  width: 28px;\n  height: 28px;\n}\n.wtt-kb .kb-find:focus-within {\n  border-color: var(--blue);\n}\n.wtt-kb .kb-find input:focus {\n  outline: none;\n}\n.wtt-kb .kb-find input::placeholder {\n  color: var(--dim);\n}\n.wtt-kb .kb-meta[open] > div {\n  margin-top: 8px;\n}\n.wtt-kb :is(.kb-entry, .kb-help, .kb-doc button, .kb-item):focus-visible,\n.wtt-kb-popup .kb-pick-files:focus-visible {\n  outline: 2px solid var(--blue);\n  outline-offset: 2px;\n}\n.wtt-kb-popup[role='dialog'] {\n  max-height: 100%;\n  width: min(480px, 100%);\n  color: var(--ink);\n  overflow-wrap: anywhere;\n  font-size: 14px;\n  line-height: 1.6;\n}\n.wtt-kb-popup .kb-scroll {\n  overflow-y: auto;\n}\n.wtt-kb-popup .kb-guide p {\n  margin: 0;\n}\n.wtt-kb-popup .kb-guide p + p {\n  margin-top: 12px;\n}\n.wtt-kb-popup .kb-guide code {\n  color: var(--blue);\n}\n.wtt-kb-popup .kb-fields {\n  display: grid;\n  gap: 16px;\n  margin: 0;\n  min-width: 0;\n  padding: 0;\n  border: 0;\n}\n.wtt-kb-popup :is(.kb-field, .kb-fields label) {\n  display: flex;\n  min-width: 0;\n  flex-direction: column;\n  gap: 6px;\n}\n.wtt-kb-popup .kb-fields small {\n  color: var(--dim);\n  font-size: 13px;\n}\n.wtt-kb-popup .kb-pick-files {\n  background: color-mix(in srgb, var(--blue) 5%, transparent);\n  color: var(--blue);\n  border: 1px dashed currentColor;\n  border-radius: 10px;\n  padding: 20px 8px;\n  cursor: pointer;\n  font: inherit;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  gap: 10px;\n}\n.wtt-kb-popup .kb-selected {\n  max-height: 96px;\n  overflow: auto;\n}\n.wtt-kb-popup .kb-fields [role='alert'] {\n  color: var(--dsw-alias-state-error-primary, #c84434);\n}\n@container (max-width:740px) {\n  .wtt-kb .kb-entry {\n    padding: 12px;\n    gap: 9px;\n  }\n  .wtt-kb .kb-entry small {\n    font-size: 12px;\n  }\n}\n@container (max-width:650px) {\n  .wtt-kb .kb-entries {\n    grid-template-columns: 1fr;\n    gap: 10px;\n  }\n  .wtt-kb nav {\n    gap: 12px;\n    margin-top: 14px;\n  }\n  .wtt-kb nav .kb-setting {\n    width: 100%;\n    margin: 0;\n    order: -1;\n    padding: 8px 0;\n    border-top: 1px solid var(--line);\n  }\n  .wtt-kb .kb-find {\n    gap: 6px;\n    padding: 8px;\n  }\n  .wtt-kb .kb-find input {\n    font-size: 13px;\n  }\n  .wtt-kb .kb-scope {\n    width: 100%;\n  }\n  .wtt-kb .kb-scope select {\n    flex: 1;\n    max-width: none;\n  }\n}\n@media (max-width: 460px) {\n  .wtt-kb-popup .kb-folder {\n    grid-template-columns: 1fr;\n  }\n}\n\n.wtt-kb-popup .kb-path-help {\n  font-size: 13px;\n}\n.wtt-kb-popup .kb-path-help code {\n  display: block;\n  line-height: 1.65;\n  margin-top: 6px;\n}\n.wtt-kb-popup .kb-scroll {\n  min-height: 0;\n}\n.wtt-kb .kb-doc button:first-child:hover strong {\n  text-decoration: underline;\n}\n.wtt-kb .kb-entry small {\n  display: block;\n}\n.wtt-kb-popup .kb-pick-files:hover {\n  background: color-mix(in srgb, var(--blue) 12%, transparent);\n}\n.wtt-kb .kb-records, .wtt-kb .kb-records section, .wtt-kb .kb-records label {\n  display: grid;\n  min-width: 0;\n  gap: 12px;\n}\n.wtt-kb .kb-records section {\n  border: 1px solid var(--line);\n  border-radius: 12px;\n  padding: 16px;\n  background: var(--paper);\n  overflow-wrap: anywhere;\n}\n.wtt-kb .kb-records summary { cursor: pointer; color: var(--blue); }\n.wtt-kb .kb-records .kb-row { flex-wrap: wrap; }\n.wtt-kb .kb-records :is(input[name=\"recipient\"],textarea,select) {\n  min-width: 0;\n  flex: 1 1 150px;\n  border: 1px solid var(--line);\n  border-radius: 8px;\n  padding: 8px;\n  color: inherit;\n  background: var(--bg);\n  font: inherit;\n}\n";document.head.append(node);return ()=>node.remove()});return plugin.apply(ctx)}}}});