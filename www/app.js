(() => {
  // node_modules/@capacitor/core/dist/index.js
  var ExceptionCode;
  (function(ExceptionCode2) {
    ExceptionCode2["Unimplemented"] = "UNIMPLEMENTED";
    ExceptionCode2["Unavailable"] = "UNAVAILABLE";
  })(ExceptionCode || (ExceptionCode = {}));
  var CapacitorException = class extends Error {
    constructor(message, code, data) {
      super(message);
      this.message = message;
      this.code = code;
      this.data = data;
    }
  };
  var getPlatformId = (win) => {
    var _a, _b;
    if (win === null || win === void 0 ? void 0 : win.androidBridge) {
      return "android";
    } else if ((_b = (_a = win === null || win === void 0 ? void 0 : win.webkit) === null || _a === void 0 ? void 0 : _a.messageHandlers) === null || _b === void 0 ? void 0 : _b.bridge) {
      return "ios";
    } else {
      return "web";
    }
  };
  var createCapacitor = (win) => {
    const capCustomPlatform = win.CapacitorCustomPlatform || null;
    const cap = win.Capacitor || {};
    const Plugins = cap.Plugins = cap.Plugins || {};
    const getPlatform = () => {
      return capCustomPlatform !== null ? capCustomPlatform.name : getPlatformId(win);
    };
    const isNativePlatform = () => getPlatform() !== "web";
    const isPluginAvailable = (pluginName) => {
      const plugin = registeredPlugins.get(pluginName);
      if (plugin === null || plugin === void 0 ? void 0 : plugin.platforms.has(getPlatform())) {
        return true;
      }
      if (getPluginHeader(pluginName)) {
        return true;
      }
      return false;
    };
    const getPluginHeader = (pluginName) => {
      var _a;
      return (_a = cap.PluginHeaders) === null || _a === void 0 ? void 0 : _a.find((h) => h.name === pluginName);
    };
    const handleError = (err) => win.console.error(err);
    const registeredPlugins = /* @__PURE__ */ new Map();
    const registerPlugin2 = (pluginName, jsImplementations = {}) => {
      const registeredPlugin = registeredPlugins.get(pluginName);
      if (registeredPlugin) {
        console.warn(`Capacitor plugin "${pluginName}" already registered. Cannot register plugins twice.`);
        return registeredPlugin.proxy;
      }
      const platform = getPlatform();
      const pluginHeader = getPluginHeader(pluginName);
      let jsImplementation;
      const loadPluginImplementation = async () => {
        if (!jsImplementation && platform in jsImplementations) {
          jsImplementation = typeof jsImplementations[platform] === "function" ? jsImplementation = await jsImplementations[platform]() : jsImplementation = jsImplementations[platform];
        } else if (capCustomPlatform !== null && !jsImplementation && "web" in jsImplementations) {
          jsImplementation = typeof jsImplementations["web"] === "function" ? jsImplementation = await jsImplementations["web"]() : jsImplementation = jsImplementations["web"];
        }
        return jsImplementation;
      };
      const createPluginMethod = (impl, prop) => {
        var _a, _b;
        if (pluginHeader) {
          const methodHeader = pluginHeader === null || pluginHeader === void 0 ? void 0 : pluginHeader.methods.find((m) => prop === m.name);
          if (methodHeader) {
            if (methodHeader.rtype === "promise") {
              return (options) => cap.nativePromise(pluginName, prop.toString(), options);
            } else {
              return (options, callback) => cap.nativeCallback(pluginName, prop.toString(), options, callback);
            }
          } else if (impl) {
            return (_a = impl[prop]) === null || _a === void 0 ? void 0 : _a.bind(impl);
          }
        } else if (impl) {
          return (_b = impl[prop]) === null || _b === void 0 ? void 0 : _b.bind(impl);
        } else {
          throw new CapacitorException(`"${pluginName}" plugin is not implemented on ${platform}`, ExceptionCode.Unimplemented);
        }
      };
      const createPluginMethodWrapper = (prop) => {
        let remove;
        const wrapper = (...args) => {
          const p = loadPluginImplementation().then((impl) => {
            const fn = createPluginMethod(impl, prop);
            if (fn) {
              const p2 = fn(...args);
              remove = p2 === null || p2 === void 0 ? void 0 : p2.remove;
              return p2;
            } else {
              throw new CapacitorException(`"${pluginName}.${prop}()" is not implemented on ${platform}`, ExceptionCode.Unimplemented);
            }
          });
          if (prop === "addListener") {
            p.remove = async () => remove();
          }
          return p;
        };
        wrapper.toString = () => `${prop.toString()}() { [capacitor code] }`;
        Object.defineProperty(wrapper, "name", {
          value: prop,
          writable: false,
          configurable: false
        });
        return wrapper;
      };
      const addListener = createPluginMethodWrapper("addListener");
      const removeListener = createPluginMethodWrapper("removeListener");
      const addListenerNative = (eventName, callback) => {
        const call = addListener({ eventName }, callback);
        const remove = async () => {
          const callbackId = await call;
          removeListener({
            eventName,
            callbackId
          }, callback);
        };
        const p = new Promise((resolve) => call.then(() => resolve({ remove })));
        p.remove = async () => {
          console.warn(`Using addListener() without 'await' is deprecated.`);
          await remove();
        };
        return p;
      };
      const proxy = new Proxy({}, {
        get(_, prop) {
          switch (prop) {
            // https://github.com/facebook/react/issues/20030
            case "$$typeof":
              return void 0;
            case "toJSON":
              return () => ({});
            case "addListener":
              return pluginHeader ? addListenerNative : addListener;
            case "removeListener":
              return removeListener;
            default:
              return createPluginMethodWrapper(prop);
          }
        }
      });
      Plugins[pluginName] = proxy;
      registeredPlugins.set(pluginName, {
        name: pluginName,
        proxy,
        platforms: /* @__PURE__ */ new Set([...Object.keys(jsImplementations), ...pluginHeader ? [platform] : []])
      });
      return proxy;
    };
    if (!cap.convertFileSrc) {
      cap.convertFileSrc = (filePath) => filePath;
    }
    cap.getPlatform = getPlatform;
    cap.handleError = handleError;
    cap.isNativePlatform = isNativePlatform;
    cap.isPluginAvailable = isPluginAvailable;
    cap.registerPlugin = registerPlugin2;
    cap.Exception = CapacitorException;
    cap.DEBUG = !!cap.DEBUG;
    cap.isLoggingEnabled = !!cap.isLoggingEnabled;
    return cap;
  };
  var initCapacitorGlobal = (win) => win.Capacitor = createCapacitor(win);
  var Capacitor = /* @__PURE__ */ initCapacitorGlobal(typeof globalThis !== "undefined" ? globalThis : typeof self !== "undefined" ? self : typeof window !== "undefined" ? window : typeof global !== "undefined" ? global : {});
  var registerPlugin = Capacitor.registerPlugin;
  var WebPlugin = class {
    constructor() {
      this.listeners = {};
      this.retainedEventArguments = {};
      this.windowListeners = {};
    }
    addListener(eventName, listenerFunc) {
      let firstListener = false;
      const listeners = this.listeners[eventName];
      if (!listeners) {
        this.listeners[eventName] = [];
        firstListener = true;
      }
      this.listeners[eventName].push(listenerFunc);
      const windowListener = this.windowListeners[eventName];
      if (windowListener && !windowListener.registered) {
        this.addWindowListener(windowListener);
      }
      if (firstListener) {
        this.sendRetainedArgumentsForEvent(eventName);
      }
      const remove = async () => this.removeListener(eventName, listenerFunc);
      const p = Promise.resolve({ remove });
      return p;
    }
    async removeAllListeners() {
      this.listeners = {};
      for (const listener in this.windowListeners) {
        this.removeWindowListener(this.windowListeners[listener]);
      }
      this.windowListeners = {};
    }
    notifyListeners(eventName, data, retainUntilConsumed) {
      const listeners = this.listeners[eventName];
      if (!listeners) {
        if (retainUntilConsumed) {
          let args = this.retainedEventArguments[eventName];
          if (!args) {
            args = [];
          }
          args.push(data);
          this.retainedEventArguments[eventName] = args;
        }
        return;
      }
      listeners.forEach((listener) => listener(data));
    }
    hasListeners(eventName) {
      var _a;
      return !!((_a = this.listeners[eventName]) === null || _a === void 0 ? void 0 : _a.length);
    }
    registerWindowListener(windowEventName, pluginEventName) {
      this.windowListeners[pluginEventName] = {
        registered: false,
        windowEventName,
        pluginEventName,
        handler: (event) => {
          this.notifyListeners(pluginEventName, event);
        }
      };
    }
    unimplemented(msg = "not implemented") {
      return new Capacitor.Exception(msg, ExceptionCode.Unimplemented);
    }
    unavailable(msg = "not available") {
      return new Capacitor.Exception(msg, ExceptionCode.Unavailable);
    }
    async removeListener(eventName, listenerFunc) {
      const listeners = this.listeners[eventName];
      if (!listeners) {
        return;
      }
      const index = listeners.indexOf(listenerFunc);
      this.listeners[eventName].splice(index, 1);
      if (!this.listeners[eventName].length) {
        this.removeWindowListener(this.windowListeners[eventName]);
      }
    }
    addWindowListener(handle) {
      window.addEventListener(handle.windowEventName, handle.handler);
      handle.registered = true;
    }
    removeWindowListener(handle) {
      if (!handle) {
        return;
      }
      window.removeEventListener(handle.windowEventName, handle.handler);
      handle.registered = false;
    }
    sendRetainedArgumentsForEvent(eventName) {
      const args = this.retainedEventArguments[eventName];
      if (!args) {
        return;
      }
      delete this.retainedEventArguments[eventName];
      args.forEach((arg) => {
        this.notifyListeners(eventName, arg);
      });
    }
  };
  var encode = (str) => encodeURIComponent(str).replace(/%(2[346B]|5E|60|7C)/g, decodeURIComponent).replace(/[()]/g, escape);
  var decode = (str) => str.replace(/(%[\dA-F]{2})+/gi, decodeURIComponent);
  var CapacitorCookiesPluginWeb = class extends WebPlugin {
    async getCookies() {
      const cookies = document.cookie;
      const cookieMap = {};
      cookies.split(";").forEach((cookie) => {
        if (cookie.length <= 0)
          return;
        let [key2, value] = cookie.replace(/=/, "CAP_COOKIE").split("CAP_COOKIE");
        key2 = decode(key2).trim();
        value = decode(value).trim();
        cookieMap[key2] = value;
      });
      return cookieMap;
    }
    async setCookie(options) {
      try {
        const encodedKey = encode(options.key);
        const encodedValue = encode(options.value);
        const expires = options.expires ? `; expires=${options.expires.replace("expires=", "")}` : "";
        const path = (options.path || "/").replace("path=", "");
        const domain = options.url != null && options.url.length > 0 ? `domain=${options.url}` : "";
        document.cookie = `${encodedKey}=${encodedValue || ""}${expires}; path=${path}; ${domain};`;
      } catch (error) {
        return Promise.reject(error);
      }
    }
    async deleteCookie(options) {
      try {
        document.cookie = `${options.key}=; Max-Age=0`;
      } catch (error) {
        return Promise.reject(error);
      }
    }
    async clearCookies() {
      try {
        const cookies = document.cookie.split(";") || [];
        for (const cookie of cookies) {
          document.cookie = cookie.replace(/^ +/, "").replace(/=.*/, `=;expires=${(/* @__PURE__ */ new Date()).toUTCString()};path=/`);
        }
      } catch (error) {
        return Promise.reject(error);
      }
    }
    async clearAllCookies() {
      try {
        await this.clearCookies();
      } catch (error) {
        return Promise.reject(error);
      }
    }
  };
  var CapacitorCookies = registerPlugin("CapacitorCookies", {
    web: () => new CapacitorCookiesPluginWeb()
  });
  var readBlobAsBase64 = async (blob) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const base64String = reader.result;
      resolve(base64String.indexOf(",") >= 0 ? base64String.split(",")[1] : base64String);
    };
    reader.onerror = (error) => reject(error);
    reader.readAsDataURL(blob);
  });
  var normalizeHttpHeaders = (headers = {}) => {
    const originalKeys = Object.keys(headers);
    const loweredKeys = Object.keys(headers).map((k) => k.toLocaleLowerCase());
    const normalized = loweredKeys.reduce((acc, key2, index) => {
      acc[key2] = headers[originalKeys[index]];
      return acc;
    }, {});
    return normalized;
  };
  var buildUrlParams = (params, shouldEncode = true) => {
    if (!params)
      return null;
    const output = Object.entries(params).reduce((accumulator, entry) => {
      const [key2, value] = entry;
      let encodedValue;
      let item;
      if (Array.isArray(value)) {
        item = "";
        value.forEach((str) => {
          encodedValue = shouldEncode ? encodeURIComponent(str) : str;
          item += `${key2}=${encodedValue}&`;
        });
        item.slice(0, -1);
      } else {
        encodedValue = shouldEncode ? encodeURIComponent(value) : value;
        item = `${key2}=${encodedValue}`;
      }
      return `${accumulator}&${item}`;
    }, "");
    return output.substr(1);
  };
  var buildRequestInit = (options, extra = {}) => {
    const output = Object.assign({ method: options.method || "GET", headers: options.headers }, extra);
    const headers = normalizeHttpHeaders(options.headers);
    const type = headers["content-type"] || "";
    if (typeof options.data === "string") {
      output.body = options.data;
    } else if (type.includes("application/x-www-form-urlencoded")) {
      const params = new URLSearchParams();
      for (const [key2, value] of Object.entries(options.data || {})) {
        params.set(key2, value);
      }
      output.body = params.toString();
    } else if (type.includes("multipart/form-data") || options.data instanceof FormData) {
      const form = new FormData();
      if (options.data instanceof FormData) {
        options.data.forEach((value, key2) => {
          form.append(key2, value);
        });
      } else {
        for (const key2 of Object.keys(options.data)) {
          form.append(key2, options.data[key2]);
        }
      }
      output.body = form;
      const headers2 = new Headers(output.headers);
      headers2.delete("content-type");
      output.headers = headers2;
    } else if (type.includes("application/json") || typeof options.data === "object") {
      output.body = JSON.stringify(options.data);
    }
    return output;
  };
  var CapacitorHttpPluginWeb = class extends WebPlugin {
    /**
     * Perform an Http request given a set of options
     * @param options Options to build the HTTP request
     */
    async request(options) {
      const requestInit = buildRequestInit(options, options.webFetchExtra);
      const urlParams = buildUrlParams(options.params, options.shouldEncodeUrlParams);
      const url = urlParams ? `${options.url}?${urlParams}` : options.url;
      const response = await fetch(url, requestInit);
      const contentType = response.headers.get("content-type") || "";
      let { responseType = "text" } = response.ok ? options : {};
      if (contentType.includes("application/json")) {
        responseType = "json";
      }
      let data;
      let blob;
      switch (responseType) {
        case "arraybuffer":
        case "blob":
          blob = await response.blob();
          data = await readBlobAsBase64(blob);
          break;
        case "json":
          data = await response.json();
          break;
        case "document":
        case "text":
        default:
          data = await response.text();
      }
      const headers = {};
      response.headers.forEach((value, key2) => {
        headers[key2] = value;
      });
      return {
        data,
        headers,
        status: response.status,
        url: response.url
      };
    }
    /**
     * Perform an Http GET request given a set of options
     * @param options Options to build the HTTP request
     */
    async get(options) {
      return this.request(Object.assign(Object.assign({}, options), { method: "GET" }));
    }
    /**
     * Perform an Http POST request given a set of options
     * @param options Options to build the HTTP request
     */
    async post(options) {
      return this.request(Object.assign(Object.assign({}, options), { method: "POST" }));
    }
    /**
     * Perform an Http PUT request given a set of options
     * @param options Options to build the HTTP request
     */
    async put(options) {
      return this.request(Object.assign(Object.assign({}, options), { method: "PUT" }));
    }
    /**
     * Perform an Http PATCH request given a set of options
     * @param options Options to build the HTTP request
     */
    async patch(options) {
      return this.request(Object.assign(Object.assign({}, options), { method: "PATCH" }));
    }
    /**
     * Perform an Http DELETE request given a set of options
     * @param options Options to build the HTTP request
     */
    async delete(options) {
      return this.request(Object.assign(Object.assign({}, options), { method: "DELETE" }));
    }
  };
  var CapacitorHttp = registerPlugin("CapacitorHttp", {
    web: () => new CapacitorHttpPluginWeb()
  });

  // core.mjs
  function merge(local, remote) {
    const result = structuredClone(local);
    const date = /^\d{4}-\d{2}-\d{2}$/;
    const check = (ok) => {
      if (!ok) throw Error("\u8FDC\u7AEF\u6570\u636E\u683C\u5F0F\u5F02\u5E38\uFF0C\u5DF2\u505C\u6B62\u540C\u6B65");
    };
    check(remote?.version === 1 && Array.isArray(remote.tasks));
    for (const t of remote.tasks) {
      check(/^[a-f0-9-]{36}$/.test(t?.id) && typeof t.name === "string" && date.test(t.start) && t.days && typeof t.days === "object" && !Array.isArray(t.days));
      let item = result.tasks.find((x) => x.id === t.id);
      if (!item) {
        item = { id: t.id, name: t.name, start: t.start, days: {} };
        result.tasks.push(item);
      }
      for (const [day, v] of Object.entries(t.days)) {
        check(date.test(day) && Number.isSafeInteger(v?.time) && typeof v.done === "boolean");
        const old = item.days[day];
        if (!old || v.time > old.time || v.time === old.time && !v.done) item.days[day] = v;
      }
    }
    return result;
  }
  async function sync(local, send) {
    for (let i = 0; i < 3; i++) {
      const r = await send("GET", {});
      if (![200, 404].includes(r.status)) throw Error("\u8BFB\u53D6\u5931\u8D25 HTTP " + r.status);
      const fresh = r.status === 404;
      const next = fresh ? local : merge(local, typeof r.data === "string" ? JSON.parse(r.data) : r.data);
      const tag = Object.entries(r.headers).find(([k]) => k.toLowerCase() === "etag")?.[1];
      if (!fresh && (!tag || tag.startsWith("W/"))) throw Error("\u670D\u52A1\u5668\u672A\u63D0\u4F9B\u5F3A ETag\uFF0C\u5DF2\u6682\u505C\u5199\u5165");
      const put = await send("PUT", fresh ? { "If-None-Match": "*" } : { "If-Match": tag }, JSON.stringify(next));
      if ([200, 201, 204].includes(put.status)) return next;
      if (put.status !== 412) throw Error("\u5199\u5165\u5931\u8D25 HTTP " + put.status);
    }
    throw Error("\u53E6\u4E00\u53F0\u8BBE\u5907\u6B63\u5728\u66F4\u65B0\uFF0C\u8BF7\u91CD\u8BD5");
  }

  // app.js
  var $ = (id) => document.getElementById(id);
  var pad = (n) => String(n).padStart(2, "0");
  var key = (d) => [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join("-");
  var now = () => key(/* @__PURE__ */ new Date());
  var selected = now();
  var focusId = null;
  var state = JSON.parse(localStorage.daysdone || '{"version":1,"tasks":[]}');
  function save(next) {
    try {
      localStorage.daysdone = JSON.stringify(next);
    } catch {
      alert("\u672C\u5730\u4FDD\u5B58\u5931\u8D25\uFF0C\u8BF7\u68C0\u67E5\u53EF\u7528\u7A7A\u95F4");
      return;
    }
    state = next;
    render();
  }
  function button(label, fn) {
    const b = document.createElement("button");
    b.textContent = label;
    b.onclick = fn;
    return b;
  }
  function render() {
    const [y, m, d] = selected.split("-").map(Number);
    const focus = state.tasks.find((t) => t.id === focusId);
    const start = new Date(y, m - 1, 1);
    const count = new Date(y, m, 0).getDate();
    $("month").textContent = y + " \u5E74 " + m + " \u6708";
    $("scope").textContent = focus ? "\u2039 \u6240\u6709\u4EFB\u52A1\u3000/\u3000" + focus.name : "\u6240\u6709\u4EFB\u52A1";
    $("scope").disabled = !focus;
    $("calendar").replaceChildren();
    for (const w of "\u4E00\u4E8C\u4E09\u56DB\u4E94\u516D\u65E5") {
      const el = document.createElement("small");
      el.textContent = w;
      $("calendar").append(el);
    }
    let total = 0, finished = 0;
    for (let i = 1; i <= count; i++) {
      const date = key(new Date(y, m - 1, i));
      const tasks = (focus ? [focus] : state.tasks).filter((t) => t.start <= date);
      const done = tasks.filter((t) => t.days[date]?.done).length;
      const b = button(i, () => {
        selected = date;
        render();
      });
      if (i === 1) b.style.gridColumnStart = (start.getDay() + 6) % 7 + 1;
      if (date > now()) b.disabled = true;
      else if (tasks.length) {
        total++;
        if (done === tasks.length) finished++;
        b.className = done === tasks.length ? "full" : done ? "part" : "none";
        b.title = done + " / " + tasks.length;
      }
      if (date === selected) b.classList.add("selected");
      if (date === now()) b.classList.add("current");
      $("calendar").append(b);
    }
    $("summary").textContent = "\u672C\u6708\u5B8C\u6210 " + finished + " / " + total + " \u5929";
    const active = state.tasks.filter((t) => t.start <= selected);
    $("day").textContent = (selected === now() ? "\u4ECA\u5929 \xB7 " : "") + m + " \u6708 " + d + " \u65E5\u3000" + active.filter((t) => t.days[selected]?.done).length + "/" + active.length;
    $("list").replaceChildren();
    if (!active.length) $("list").textContent = "\u8FD9\u4E00\u5929\u8FD8\u6CA1\u6709\u4EFB\u52A1\uFF0C\u70B9\u51FB\u300C\u65B0\u5EFA\u4EFB\u52A1\u300D\u5F00\u59CB\u8BB0\u5F55\u3002";
    for (const t of active) {
      const row = document.createElement("article");
      const old = t.days[selected];
      const tick = button(old?.done ? "\u2713" : "", () => {
        const next = structuredClone(state);
        next.tasks.find((x) => x.id === t.id).days[selected] = { done: !old?.done, time: Math.max(Date.now(), (old?.time || 0) + 1) };
        save(next);
      });
      tick.className = "tick";
      tick.setAttribute("aria-label", "\u5B8C\u6210 " + t.name);
      tick.setAttribute("aria-pressed", !!old?.done);
      const toggle = () => {
        focusId = focusId === t.id ? null : t.id;
        render();
      };
      row.className = (old?.done ? "done " : "") + (focusId === t.id ? "focused" : "");
      row.append(tick, button(t.name, toggle), button(focusId === t.id ? "\u9000\u51FA\u7B5B\u9009" : "\u67E5\u770B\u65E5\u5386 \u203A", toggle));
      $("list").append(row);
    }
  }
  for (const [id, delta] of [["prev", -1], ["next", 1]]) $(id).onclick = () => {
    const [y, m] = selected.split("-").map(Number);
    selected = key(new Date(y, m - 1 + delta, 1));
    if (selected > now()) selected = now();
    render();
  };
  $("today").onclick = () => {
    selected = now();
    render();
  };
  $("scope").onclick = () => {
    focusId = null;
    render();
  };
  $("add").onclick = () => {
    $("from").textContent = "\u4ECE " + selected + " \u8D77\uFF0C\u6BCF\u5929\u91CD\u590D";
    $("name").value = "";
    $("create").showModal();
  };
  $("newTask").onsubmit = (e) => {
    e.preventDefault();
    const name = $("name").value.trim();
    if (!name) return;
    save({ ...state, tasks: [...state.tasks, { name, start: selected, id: crypto.randomUUID(), days: {} }] });
    $("create").close();
  };
  for (const b of document.querySelectorAll("[type=button]")) b.onclick = () => b.closest("dialog").close();
  for (const id of ["url", "user"]) $(id).value = localStorage[id] || "";
  $("cloud").onclick = () => $("settings").showModal();
  $("sync").onsubmit = async (e) => {
    e.preventDefault();
    const submit = $("sync").querySelector(".primary");
    submit.disabled = true;
    $("status").textContent = "\u6B63\u5728\u540C\u6B65\u2026";
    try {
      const dir = new URL($("url").value);
      if (dir.protocol !== "https:" || dir.username || dir.password || dir.search || dir.hash) throw Error("\u8BF7\u8F93\u5165 HTTPS \u76EE\u5F55\u5730\u5740");
      localStorage.url = dir.href;
      localStorage.user = $("user").value;
      const url = dir.href.replace(/\/?$/, "/") + "daysdone-v1.json";
      const auth = "Basic " + btoa(String.fromCharCode(...new TextEncoder().encode(localStorage.user + ":" + $("pass").value)));
      const next = await sync(state, (method, headers, data) => {
        const opts = { url, method, data, headers: { Authorization: auth, "Content-Type": "text/plain; charset=utf-8", ...headers }, responseType: "text", disableRedirects: true, connectTimeout: 15e3, readTimeout: 2e4 };
        return window.dav ? window.dav(opts) : CapacitorHttp.request(opts);
      });
      save(merge(state, next));
      $("status").textContent = "\u540C\u6B65\u6210\u529F \xB7 " + (/* @__PURE__ */ new Date()).toLocaleString();
    } catch (err) {
      $("status").textContent = "\u540C\u6B65\u5931\u8D25 \xB7 " + err.message;
    } finally {
      submit.disabled = false;
    }
  };
  render();
  var lastDay = now();
  function checkDate() {
    const today = now();
    if (lastDay === today) return;
    if (selected === lastDay) selected = today;
    lastDay = today;
    render();
  }
  setInterval(checkDate, 3e4);
  document.addEventListener("visibilitychange", checkDate);
})();
/*! Bundled license information:

@capacitor/core/dist/index.js:
  (*! Capacitor: https://capacitorjs.com/ - MIT License *)
*/
