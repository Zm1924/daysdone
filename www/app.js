(() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __esm = (fn, res, err) => function __init() {
    if (err) throw err[0];
    try {
      return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
    } catch (e) {
      throw err = [e], e;
    }
  };
  var __export = (target2, all) => {
    for (var name in all)
      __defProp(target2, name, { get: all[name], enumerable: true });
  };

  // core.mjs
  function statistics(task) {
    const dates = Object.keys(task.days).filter((d) => task.days[d].done).sort();
    let streak = 0, longest = 0, gap = 0, from = "", to = "", previous;
    for (const [i, date] of dates.entries()) {
      const day = Date.parse(date + "T00:00:00Z") / 864e5;
      const distance = day - previous;
      gap = Math.max(gap, previous === void 0 ? 0 : distance - 1);
      streak = distance === 1 ? streak + 1 : 1;
      if (streak > longest) {
        longest = streak;
        from = dates[i - streak + 1];
        to = date;
      }
      previous = day;
    }
    return { count: dates.length, first: dates[0], last: dates.at(-1), longest, from, to, gap };
  }
  function deleteTask(state2, id) {
    if (!state2.tasks.some((t) => t.id === id)) return state2;
    return { ...state2, tasks: state2.tasks.filter((t) => t.id !== id), deletedIds: [...state2.deletedIds || [], id] };
  }
  function merge(local, remote) {
    const result = structuredClone(local);
    const date = /^\d{4}-\d{2}-\d{2}$/;
    const check = (ok) => {
      if (!ok) throw Error("\u8FDC\u7AEF\u6570\u636E\u683C\u5F0F\u5F02\u5E38\uFF0C\u5DF2\u505C\u6B62\u540C\u6B65");
    };
    check(remote?.version === 1 && Array.isArray(remote.tasks));
    check(remote.deletedIds === void 0 || Array.isArray(remote.deletedIds));
    const deleted = /* @__PURE__ */ new Set([...local.deletedIds || [], ...remote.deletedIds || []]);
    for (const id of deleted) check(typeof id === "string" && /^[a-f0-9-]{36}$/.test(id));
    if (deleted.size) {
      result.deletedIds = [...deleted].sort();
      result.tasks = result.tasks.filter((t) => !deleted.has(t.id));
    }
    for (const t of remote.tasks) {
      if (deleted.has(t?.id)) continue;
      check(/^[a-f0-9-]{36}$/.test(t?.id) && typeof t.name === "string" && date.test(t.start) && t.days && typeof t.days === "object" && !Array.isArray(t.days));
      let item = result.tasks.find((x) => x.id === t.id);
      if (!item) {
        item = { id: t.id, name: t.name, start: t.start, days: {} };
        result.tasks.push(item);
      }
      if (t.start < item.start) item.start = t.start;
      for (const field of ["group", "note"]) {
        if (t[field] === void 0) continue;
        const value = t[field], old = item[field];
        check(Number.isSafeInteger(value?.time) && typeof value.value === "string");
        if (!old || value.time > old.time || value.time === old.time && value.value > old.value) item[field] = value;
      }
      for (const [day, v] of Object.entries(t.days)) {
        check(date.test(day) && Number.isSafeInteger(v?.time) && typeof v.done === "boolean");
        check(v.note === void 0 || typeof v.note === "string");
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
  var init_core = __esm({
    "core.mjs"() {
    }
  });

  // node_modules/@capacitor/core/dist/index.js
  var ExceptionCode, CapacitorException, getPlatformId, createCapacitor, initCapacitorGlobal, Capacitor, registerPlugin, WebPlugin, encode, decode, CapacitorCookiesPluginWeb, CapacitorCookies, readBlobAsBase64, normalizeHttpHeaders, buildUrlParams, buildRequestInit, CapacitorHttpPluginWeb, CapacitorHttp;
  var init_dist = __esm({
    "node_modules/@capacitor/core/dist/index.js"() {
      (function(ExceptionCode2) {
        ExceptionCode2["Unimplemented"] = "UNIMPLEMENTED";
        ExceptionCode2["Unavailable"] = "UNAVAILABLE";
      })(ExceptionCode || (ExceptionCode = {}));
      CapacitorException = class extends Error {
        constructor(message, code, data) {
          super(message);
          this.message = message;
          this.code = code;
          this.data = data;
        }
      };
      getPlatformId = (win) => {
        var _a, _b;
        if (win === null || win === void 0 ? void 0 : win.androidBridge) {
          return "android";
        } else if ((_b = (_a = win === null || win === void 0 ? void 0 : win.webkit) === null || _a === void 0 ? void 0 : _a.messageHandlers) === null || _b === void 0 ? void 0 : _b.bridge) {
          return "ios";
        } else {
          return "web";
        }
      };
      createCapacitor = (win) => {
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
      initCapacitorGlobal = (win) => win.Capacitor = createCapacitor(win);
      Capacitor = /* @__PURE__ */ initCapacitorGlobal(typeof globalThis !== "undefined" ? globalThis : typeof self !== "undefined" ? self : typeof window !== "undefined" ? window : typeof global !== "undefined" ? global : {});
      registerPlugin = Capacitor.registerPlugin;
      WebPlugin = class {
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
      encode = (str) => encodeURIComponent(str).replace(/%(2[346B]|5E|60|7C)/g, decodeURIComponent).replace(/[()]/g, escape);
      decode = (str) => str.replace(/(%[\dA-F]{2})+/gi, decodeURIComponent);
      CapacitorCookiesPluginWeb = class extends WebPlugin {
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
      CapacitorCookies = registerPlugin("CapacitorCookies", {
        web: () => new CapacitorCookiesPluginWeb()
      });
      readBlobAsBase64 = async (blob) => new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const base64String = reader.result;
          resolve(base64String.indexOf(",") >= 0 ? base64String.split(",")[1] : base64String);
        };
        reader.onerror = (error) => reject(error);
        reader.readAsDataURL(blob);
      });
      normalizeHttpHeaders = (headers = {}) => {
        const originalKeys = Object.keys(headers);
        const loweredKeys = Object.keys(headers).map((k) => k.toLocaleLowerCase());
        const normalized = loweredKeys.reduce((acc, key2, index) => {
          acc[key2] = headers[originalKeys[index]];
          return acc;
        }, {});
        return normalized;
      };
      buildUrlParams = (params, shouldEncode = true) => {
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
      buildRequestInit = (options, extra = {}) => {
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
      CapacitorHttpPluginWeb = class extends WebPlugin {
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
      CapacitorHttp = registerPlugin("CapacitorHttp", {
        web: () => new CapacitorHttpPluginWeb()
      });
    }
  });

  // node_modules/@capacitor/app/dist/esm/definitions.js
  var init_definitions = __esm({
    "node_modules/@capacitor/app/dist/esm/definitions.js"() {
    }
  });

  // node_modules/@capacitor/app/dist/esm/web.js
  var web_exports = {};
  __export(web_exports, {
    AppWeb: () => AppWeb
  });
  var AppWeb;
  var init_web = __esm({
    "node_modules/@capacitor/app/dist/esm/web.js"() {
      init_dist();
      AppWeb = class extends WebPlugin {
        constructor() {
          super();
          this.handleVisibilityChange = () => {
            const data = {
              isActive: document.hidden !== true
            };
            this.notifyListeners("appStateChange", data);
            if (document.hidden) {
              this.notifyListeners("pause", null);
            } else {
              this.notifyListeners("resume", null);
            }
          };
          document.addEventListener("visibilitychange", this.handleVisibilityChange, false);
        }
        exitApp() {
          throw this.unimplemented("Not implemented on web.");
        }
        async getInfo() {
          throw this.unimplemented("Not implemented on web.");
        }
        async getLaunchUrl() {
          return { url: "" };
        }
        async getState() {
          return { isActive: document.hidden !== true };
        }
        async minimizeApp() {
          throw this.unimplemented("Not implemented on web.");
        }
        async toggleBackButtonHandler() {
          throw this.unimplemented("Not implemented on web.");
        }
      };
    }
  });

  // node_modules/@capacitor/app/dist/esm/index.js
  var App;
  var init_esm = __esm({
    "node_modules/@capacitor/app/dist/esm/index.js"() {
      init_dist();
      init_definitions();
      App = registerPlugin("App", {
        web: () => Promise.resolve().then(() => (init_web(), web_exports)).then((m) => new m.AppWeb())
      });
    }
  });

  // app.js
  var app_exports = {};
  function save(next) {
    try {
      localStorage.daysdone = JSON.stringify(next);
    } catch {
      alert("\u672C\u5730\u4FDD\u5B58\u5931\u8D25\uFF0C\u8BF7\u68C0\u67E5\u53EF\u7528\u7A7A\u95F4");
      return;
    }
    state = next;
    if (focusId && !state.tasks.some((t) => t.id === focusId)) focusId = null;
    render();
    return true;
  }
  function button(label, fn) {
    const b = document.createElement("button");
    b.textContent = label;
    b.onclick = fn;
    return b;
  }
  function notify(msg) {
    clearTimeout(timer);
    $("toast").textContent = msg;
    $("toast").hidden = false;
    timer = setTimeout(() => $("toast").hidden = true, 3500);
  }
  function show(id, reverse = false) {
    page = id;
    $("home").hidden = id !== "home";
    $("sub").hidden = id === "home";
    for (const p of ["themes", "stats", "detail", "options", "prefs", "settings"]) $(p).hidden = p !== id;
    $("title").textContent = { themes: "\u4E3B\u9898", stats: "\u7EDF\u8BA1", options: "\u83DC\u5355", prefs: "\u8BBE\u7F6E", settings: "\u8FDE\u63A5 WebDAV", detail: selected }[id] || "";
    render();
    enter($(id === "home" ? "home" : "sub"), reverse ? -18 : 18);
    window.scrollTo(0, 0);
  }
  function back() {
    if ($("confirmDelete").open) $("confirmDelete").close();
    else if (!$("knownGroups").hidden) closeGroups();
    else if ($("create").open) $("create").close();
    else if (page === "home") App.minimizeApp();
    else show(["themes", "stats", "prefs", "settings"].includes(page) ? "options" : "home", true);
  }
  function applyTheme(name) {
    document.documentElement.dataset.theme = name;
    for (const option of palettes) option.setAttribute("aria-pressed", option.dataset.palette === name);
  }
  function element(tag, text) {
    const el = document.createElement(tag);
    el.textContent = text;
    return el;
  }
  function enter(el, x = 16) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (window.innerWidth <= 520) x = Math.sign(x) * 10;
    el.getAnimations().forEach((a) => a.cancel());
    el.animate([{ opacity: 0.35, transform: "translateX(" + x + "px)" }, { opacity: 1, transform: "none" }], { duration: 240, easing: "cubic-bezier(.2,.8,.2,1)" });
  }
  function renderStats() {
    const root = $("stats");
    root.replaceChildren(element("p", state.tasks.length ? "\u6309\u5B9E\u9645\u8BB0\u5F55\u65E5\u671F\u7EDF\u8BA1\u3002\u6700\u957F\u7A7A\u7F3A\u53EA\u8BA1\u7B97\u4E24\u6B21\u8BB0\u5F55\u4E4B\u95F4\u7684\u7A7A\u767D\u5929\u6570\u3002" : "\u8BB0\u4E0B\u7B2C\u4E00\u4EF6\u4E8B\u540E\uFF0C\u8FD9\u91CC\u4F1A\u663E\u793A\u4EFB\u52A1\u7EDF\u8BA1\u3002"));
    for (const t of state.tasks) {
      const s = statistics(t);
      const card = document.createElement("section");
      const heading = document.createElement("div");
      heading.className = "line";
      heading.append(element("strong", t.name), element("small", t.group?.value || "\u672A\u5206\u7EC4"));
      card.append(heading);
      const grid = document.createElement("dl");
      for (const [label, value] of [["\u5B8C\u6210\u6B21\u6570", s.count + " \u6B21"], ["\u6700\u957F\u8FDE\u7EED", s.longest + " \u5929"], ["\u6700\u957F\u7A7A\u7F3A", s.gap + " \u5929"], ["\u9996\u6B21\u8BB0\u5F55", s.first || "\u2014"], ["\u6700\u540E\u8BB0\u5F55", s.last || "\u2014"]]) {
        const cell = document.createElement("div");
        cell.append(element("dt", label), element("dd", value));
        grid.append(cell);
      }
      card.append(grid);
      if (s.longest) card.append(element("p", "\u6700\u957F\u8FDE\u7EED\u65E5\u671F\u3000" + s.from + (s.from === s.to ? "" : " \u81F3 " + s.to)));
      root.append(card);
    }
  }
  function renderTasks(tasks) {
    for (const id of ["groups", "tasks"]) $(id).setAttribute("aria-pressed", view === id);
    const list = $("list");
    list.replaceChildren();
    if (!tasks.length) list.textContent = "\u4ECA\u5929\u505A\u4E86\u4EC0\u4E48\uFF1F\u8BB0\u4E0B\u7B2C\u4E00\u4EF6\u4E8B\u5427\u3002";
    const groups = /* @__PURE__ */ new Map();
    for (const t of tasks) {
      const group = t.group?.value || "\u672A\u5206\u7EC4";
      if (!groups.has(group)) groups.set(group, []);
      groups.get(group).push(t);
    }
    function addRow(t) {
      const row = document.createElement("article");
      const toggle = () => {
        focusId = focusId === t.id ? null : t.id;
        render();
        enter($("calendar"));
        window.scrollTo(0, 0);
      };
      if (focusId === t.id) row.className = "focused";
      const name = button(t.name, toggle);
      if (view === "tasks" && t.group?.value) name.append(element("small", t.group.value));
      if (t.note?.value) name.append(element("p", t.note.value));
      row.append(name, button("\u7F16\u8F91", () => openRecord(null, t)), button(focusId === t.id ? "\u5168\u90E8\u8BB0\u5F55" : "\u67E5\u770B\u65E5\u5386 \u203A", toggle));
      list.append(row);
    }
    if (view === "tasks") return tasks.forEach(addRow);
    for (const [name, members] of groups) {
      const header = button((folded.has(name) ? "\u25B8  " : "\u25BE  ") + name + "\u3000" + members.length, () => {
        if (folded.has(name)) folded.delete(name);
        else folded.add(name);
        renderTasks(tasks);
      });
      header.className = "groupTitle";
      header.setAttribute("aria-expanded", !folded.has(name));
      list.append(header);
      if (!folded.has(name)) members.forEach(addRow);
    }
  }
  function render() {
    if (page === "stats") return renderStats();
    if (page === "detail") {
      const items = state.tasks.filter((t) => t.days[selected]?.done).sort((a, b) => b.days[selected].time - a.days[selected].time);
      $("entries").replaceChildren();
      if (!items.length) $("entries").textContent = "\u8FD9\u5929\u8FD8\u6CA1\u6709\u8BB0\u5F55\u3002";
      for (const t of items) {
        const row = document.createElement("article");
        const label = document.createElement("span");
        label.textContent = t.name;
        if (t.note?.value) label.append(element("small", t.note.value));
        if (t.days[selected].note) label.append(element("p", t.days[selected].note));
        row.append(label, button("\u5907\u6CE8", () => openRecord(selected, t)), button("\u64A4\u9500\u8BB0\u5F55", () => {
          const next = structuredClone(state);
          next.tasks.find((x) => x.id === t.id).days[selected] = { done: false, time: Math.max(Date.now(), t.days[selected].time + 1) };
          save(next);
        }));
        $("entries").append(row);
      }
      return;
    }
    if (page !== "home") return;
    const week = Number($("week").value);
    $("next").disabled = selected.slice(0, 7) >= now().slice(0, 7);
    const [y, m] = selected.split("-").map(Number);
    const focus = state.tasks.find((t) => t.id === focusId);
    const start2 = new Date(y, m - 1, 1);
    const count = new Date(y, m, 0).getDate();
    $("month").textContent = y + " \u5E74 " + m + " \u6708";
    $("scope").textContent = focus ? "\u2039 \u5168\u90E8\u8BB0\u5F55\u3000/\u3000" + focus.name : "\u5168\u90E8\u8BB0\u5F55";
    $("scope").disabled = !focus;
    $("calendar").replaceChildren();
    for (const w of week ? "\u4E00\u4E8C\u4E09\u56DB\u4E94\u516D\u65E5" : "\u65E5\u4E00\u4E8C\u4E09\u56DB\u4E94\u516D") {
      const el = document.createElement("small");
      el.textContent = w;
      $("calendar").append(el);
    }
    for (let i = 1; i <= count; i++) {
      const date = key(new Date(y, m - 1, i));
      const n = (focus ? [focus] : state.tasks).filter((t) => t.days[date]?.done).length;
      const b = button(i, () => {
        selected = date;
        show("detail");
      });
      if (i === 1) b.style.gridColumnStart = (start2.getDay() - week + 7) % 7 + 1;
      b.disabled = date > now();
      b.setAttribute("aria-label", date + "\uFF0C" + n + " \u6761\u8BB0\u5F55");
      if (n && $("marker").value !== "off") {
        b.dataset.mark = $("marker").value === "dot" ? "" : n;
        b.className = $("marker").value;
      }
      if (date === selected) b.classList.add("selected");
      if (date === now()) b.classList.add("current");
      $("calendar").append(b);
    }
    const tasks = [...state.tasks];
    const latest = (t) => Object.keys(t.days).filter((d) => t.days[d].done).sort().pop() || "";
    if ($("order").value === "recent") tasks.sort((a, b) => latest(b).localeCompare(latest(a)));
    if ($("order").value === "name") tasks.sort((a, b) => a.name.localeCompare(b.name, "zh"));
    renderTasks(tasks);
  }
  function closeGroups() {
    groupList.hidden = true;
    groupInput.setAttribute("aria-expanded", "false");
    groupInput.removeAttribute("aria-activedescendant");
    activeGroup = -1;
  }
  function highlightGroup(index) {
    activeGroup = index;
    const el = groupList.children[index];
    for (const option of groupList.children) option.classList.toggle("highlight", option === el);
    groupInput.setAttribute("aria-activedescendant", el.id);
    el.scrollIntoView({ block: "nearest" });
  }
  function openGroups(filter = "") {
    closeGroups();
    groupList.replaceChildren();
    const names = new Set(state.tasks.map((t) => t.group?.value).filter(Boolean));
    for (const name of ["", ...names]) {
      if (filter && !name.toLowerCase().includes(filter.toLowerCase())) continue;
      const option = element("div", name || "\u672A\u5206\u7EC4");
      option.id = "group-option-" + groupList.childElementCount;
      option.setAttribute("role", "option");
      option.setAttribute("aria-selected", name === groupInput.value);
      option.onclick = () => {
        groupInput.value = name;
        closeGroups();
        groupInput.focus();
      };
      groupList.append(option);
    }
    if (!groupList.childElementCount) return;
    groupList.hidden = false;
    groupInput.setAttribute("aria-expanded", "true");
    groupList.scrollIntoView({ block: "nearest" });
  }
  function fillTask(t) {
    closeGroups();
    $("group").value = t?.group?.value || "";
    $("note").value = t?.note?.value || "";
    initial = { group: $("group").value, note: $("note").value };
  }
  function openRecord(date, t = null) {
    $("name").setCustomValidity("");
    target = date;
    editing = t?.id;
    $("deleteTask").hidden = !editing || !!date;
    $("from").textContent = t ? date ? "\u7F16\u8F91\u5F53\u5929\u5907\u6CE8 \xB7 " + date : "\u7F16\u8F91\u4EFB\u52A1" : "\u8BB0\u4E00\u4EF6\u4E8B \xB7 " + date;
    $("submitRecord").textContent = t ? "\u4FDD\u5B58\u4FEE\u6539" : "\u4FDD\u5B58\u8BB0\u5F55";
    $("name").value = t?.name || "";
    $("name").readOnly = !!t;
    $("choices").replaceChildren();
    closeGroups();
    $("groupLabel").hidden = $("noteLabel").hidden = !!(date && t);
    $("dailyLabel").hidden = !date;
    $("daily").value = t?.days[date]?.note || "";
    fillTask(t);
    if (!t) for (const x of state.tasks.filter((x2) => !x2.days[date]?.done)) {
      const choice = button(x.name, () => {
        $("name").value = x.name;
        fillTask(x);
        $("daily").focus();
      });
      choice.type = "button";
      $("choices").append(choice);
    }
    $("create").showModal();
    if (t) $(date ? "daily" : "group").focus();
  }
  function checkDate() {
    const today = now();
    if (lastDay === today) return;
    if (page !== "detail" && selected === lastDay) selected = today;
    lastDay = today;
    render();
  }
  var $, pad, key, now, selected, focusId, state, page, timer, target, palettes, view, folded, editing, initial, groupInput, groupList, activeGroup, lastDay;
  var init_app = __esm({
    "app.js"() {
      init_dist();
      init_core();
      init_esm();
      init_dist();
      $ = (id) => document.getElementById(id);
      pad = (n) => String(n).padStart(2, "0");
      key = (d) => [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join("-");
      now = () => key(/* @__PURE__ */ new Date());
      selected = now();
      focusId = null;
      state = JSON.parse(localStorage.daysdone || '{"version":1,"tasks":[]}');
      if (Capacitor.getPlatform() === "android") document.documentElement.classList.add("android");
      page = "home";
      if (Capacitor.isNativePlatform()) App.addListener("backButton", back);
      $("back").onclick = back;
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && !$("create").open && page !== "home") back();
      });
      $("themeMenu").onclick = () => show("themes");
      palettes = document.querySelectorAll("[data-palette]");
      applyTheme(localStorage.theme || "green");
      for (const option of palettes) option.onclick = () => {
        localStorage.theme = option.dataset.palette;
        applyTheme(localStorage.theme);
      };
      $("statistics").onclick = () => show("stats");
      $("menu").onclick = () => show("options");
      $("connect").onclick = () => show("settings");
      $("preferences").onclick = () => show("prefs");
      for (const el of document.querySelectorAll("select")) {
        el.value = localStorage.getItem("pref." + el.id) || el.value;
        el.onchange = () => localStorage.setItem("pref." + el.id, el.value);
      }
      view = localStorage.taskView === "groups" ? "groups" : "tasks";
      folded = /* @__PURE__ */ new Set();
      for (const id of ["groups", "tasks"]) $(id).onclick = () => {
        view = id;
        localStorage.taskView = id;
        render();
        enter($("list"), id === "groups" ? -12 : 12);
      };
      for (const [id, delta] of [["prev", -1], ["next", 1]]) $(id).onclick = () => {
        const [y, m] = selected.split("-").map(Number);
        selected = key(new Date(y, m - 1 + delta, 1));
        if (selected > now()) selected = now();
        render();
        enter($("calendar"), delta * 15);
      };
      $("today").onclick = () => {
        selected = now();
        render();
      };
      $("scope").onclick = () => {
        focusId = null;
        render();
      };
      groupInput = $("group");
      groupList = $("knownGroups");
      activeGroup = -1;
      $("toggleGroup").onclick = () => {
        groupInput.focus();
        if (groupList.hidden) openGroups();
        else closeGroups();
      };
      groupInput.onclick = () => openGroups();
      groupInput.oninput = () => openGroups(groupInput.value.trim());
      groupInput.onkeydown = (e) => {
        if (e.key === "Escape" && !groupList.hidden) {
          e.preventDefault();
          closeGroups();
        }
        if (e.isComposing) return;
        if (["ArrowDown", "ArrowUp"].includes(e.key)) {
          e.preventDefault();
          if (groupList.hidden) openGroups();
          const n = groupList.childElementCount;
          highlightGroup(e.key === "ArrowDown" ? (activeGroup + 1) % n : activeGroup <= 0 ? n - 1 : activeGroup - 1);
        }
        if (e.key === "Enter" && activeGroup >= 0) {
          e.preventDefault();
          groupList.children[activeGroup].click();
        }
        if (e.key === "Tab") closeGroups();
      };
      document.addEventListener("pointerdown", (e) => {
        if (!e.target.closest(".picker")) closeGroups();
      });
      $("create").addEventListener("close", closeGroups);
      $("name").oninput = () => {
        const name = $("name").value.trim();
        $("name").setCustomValidity("");
        const t = state.tasks.find((x) => x.name === name);
        if (t || initial.group || initial.note) fillTask(t);
      };
      $("add").onclick = () => openRecord(now());
      $("record").onclick = () => openRecord(selected);
      $("cancel").onclick = () => $("create").close();
      $("deleteTask").onclick = () => {
        const t = state.tasks.find((x) => x.id === editing);
        if (!t || target) return;
        $("deleteWarning").textContent = "\u5C06\u5220\u9664\u300C" + t.name + "\u300D\u53CA\u5176\u5168\u90E8 " + statistics(t).count + " \u6761\u8BB0\u5F55\u548C\u5907\u6CE8\u3002";
        $("confirmDelete").showModal();
      };
      $("keepTask").onclick = () => $("confirmDelete").close();
      $("removeTask").onclick = () => {
        if (!editing || target) return;
        if (save(deleteTask(state, editing))) {
          $("confirmDelete").close();
          $("create").close();
          notify("\u4EFB\u52A1\u5DF2\u5220\u9664");
        }
      };
      $("newTask").onsubmit = (e) => {
        e.preventDefault();
        const name = $("name").value.trim();
        const next = structuredClone(state);
        let t = next.tasks.find((x) => editing ? x.id === editing : x.name === name);
        if (editing && !t) {
          $("create").close();
          notify("\u8BE5\u4EFB\u52A1\u5DF2\u5728\u5176\u4ED6\u8BBE\u5907\u5220\u9664");
          return;
        }
        if (!name || !editing && t?.days[target]?.done) {
          $("name").setCustomValidity(name ? "\u8FD9\u4E00\u5929\u5DF2\u7ECF\u8BB0\u5F55\u8FC7\u4E86\uFF0C\u8BF7\u5728\u65E5\u671F\u8BE6\u60C5\u4E2D\u7F16\u8F91\u3002" : "\u8BF7\u8F93\u5165\u4EFB\u52A1\u540D");
          $("name").reportValidity();
          return;
        }
        if (!t) {
          t = { id: crypto.randomUUID(), name, start: target, days: {} };
          next.tasks.push(t);
        }
        if (!editing || !target) for (const field of ["group", "note"]) {
          const value = $(field).value.trim();
          if (value !== initial[field]) t[field] = { value, time: Math.max(Date.now(), (t[field]?.time || 0) + 1) };
        }
        if (target) {
          const old = t.days[target];
          if (editing && !old?.done) {
            $("create").close();
            notify("\u8BB0\u5F55\u5DF2\u64A4\u9500");
            return;
          }
          if (t.start > target) t.start = target;
          t.days[target] = { done: true, note: $("daily").value.trim(), time: Math.max(Date.now(), (old?.time || 0) + 1) };
          if (page === "home") {
            selected = target;
            focusId = null;
          }
        }
        if (save(next)) {
          $("create").close();
          notify((editing ? "\u5DF2\u66F4\u65B0 \xB7 " : "\u5DF2\u8BB0\u5F55 \xB7 ") + name);
        }
      };
      for (const id of ["url", "user"]) $(id).value = localStorage[id] || "";
      $("cloud").onclick = async () => {
        const cloud = $("cloud");
        cloud.disabled = true;
        const spin = cloud.querySelector("svg").animate([{ transform: "rotate(0deg)" }, { transform: "rotate(360deg)" }], { duration: 550, easing: "ease-in-out" });
        const ready = $("sync").checkValidity();
        if (ready) $("sync").requestSubmit();
        await spin.finished;
        cloud.disabled = false;
        if (!ready && page === "home") show("settings");
      };
      $("sync").onsubmit = async (e) => {
        e.preventDefault();
        const submit = $("sync").querySelector(".primary");
        if (submit.disabled) return;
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
          if (!save(merge(state, next))) throw Error("\u672C\u5730\u4FDD\u5B58\u5931\u8D25");
          $("status").textContent = "\u540C\u6B65\u6210\u529F \xB7 " + (/* @__PURE__ */ new Date()).toLocaleString();
        } catch (err) {
          $("status").textContent = "\u540C\u6B65\u5931\u8D25 \xB7 " + err.message;
        } finally {
          submit.disabled = false;
          if (page !== "settings") notify($("status").textContent);
        }
      };
      render();
      lastDay = now();
      setInterval(checkDate, 3e4);
      document.addEventListener("visibilitychange", checkDate);
    }
  });

  // desktop.js
  init_core();
  var invoke = window.__TAURI__?.core.invoke;
  if (invoke) {
    const dialog = document.getElementById("create");
    dialog.addEventListener("beforetoggle", (event) => {
      if (event.newState !== "open") return;
      dialog.closedBy = document.getElementById("groupLabel").hidden ? "closerequest" : "any";
      dialog.classList.toggle("task-motion", dialog.closedBy === "any");
    });
    window.dav = (opts) => invoke("dav", { opts }).catch((error) => {
      throw new Error(String(error));
    });
    document.getElementById("github").onclick = (event) => {
      event.preventDefault();
      invoke("open_project").catch(() => alert("\u65E0\u6CD5\u6253\u5F00\u9879\u76EE\u4ED3\u5E93"));
    };
  }
  async function start() {
    if (invoke && !localStorage.getItem("legacyImported")) {
      try {
        const raw = await invoke("legacy_data");
        if (raw) {
          const old = JSON.parse(raw);
          if (old.daysdone) {
            const data = merge(JSON.parse(localStorage.daysdone || '{"version":1,"tasks":[]}'), JSON.parse(old.daysdone));
            localStorage.daysdone = JSON.stringify(data);
          }
          for (const key2 of ["theme", "taskView", "pref.week", "pref.order", "pref.marker", "url", "user"]) {
            if (typeof old[key2] === "string" && localStorage.getItem(key2) === null) localStorage.setItem(key2, old[key2]);
          }
          localStorage.legacyImported = "1";
        }
      } catch {
        alert("\u65E7\u7248\u6570\u636E\u5BFC\u5165\u5931\u8D25\u3002\u65E7\u7248\u6570\u636E\u4ECD\u4FDD\u7559\uFF0C\u8BF7\u68C0\u67E5\u8FC1\u79FB\u6587\u4EF6\u3002");
      }
    }
    await Promise.resolve().then(() => (init_app(), app_exports));
  }
  start();
})();
/*! Bundled license information:

@capacitor/core/dist/index.js:
  (*! Capacitor: https://capacitorjs.com/ - MIT License *)
*/
