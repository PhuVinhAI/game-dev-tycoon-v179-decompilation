var TechTycoon = {};
{
  const fs = PlatformShim.hasNode && PlatformShim.hasNode() ? require("fs") : null;

  //dont' go more than one level deep.
  TechTycoon.eventKeys = {
    gameplay: {
      afterGameReview: "gameplay.afterGameReview", //{ company, game, reviews}
      beforeGameReview: "gameplay.beforeGameReview", //{ company, game}
      afterReleaseGame: "gameplay.afterReleaseGame", //{company, game}
      beforeReleaseGame: "gameplay.beforeReleaseGame", //{company, game}
      contractFinished: "gameplay.contractFinished", //{company, contract}
      contractStarted: "gameplay.contractStarted", //{company, contract}
      engineFinished: "gameplay.engineFinished", //{company, engine}
      engineStarted: "gameplay.engineStarted", //{company}
      featureFinished: "gameplay.featureFinished", //{company, feature}
      gameDefinitionCanceled: "gameplay.gameDefinitionCanceled", //{company}
      researchCompleted: "gameplay.researchCompleted", //{company, researchItem}
      researchStarted: "gameplay.researchStarted", //{company, researchItem}
      releaseScheduled: "gameplay.releaseScheduled", //{company, game, releasePlan}
      salesCalculated: "gameplay.salesCalculated", //{company, game}
      trainingFinished: "gameplay.trainingFinished", //{staff, training}
      weekProceeded: "gameplay.weekProceeded", //{company}
      staffApplicantsGenerated: "gameplay.staffApplicantsGenerated", //{applicants, settings, rng}
      staffHired: "gameplay.staffHired", //{character, applicant}
      staffFired: "gameplay.staffFired", //{character}
    },
    ui: {
      dialogOpen: "ui.dialogOpen",
      dialogClose: "ui.dialogClose",
      contextMenuShowing: "ui.contextMenuShowing",
      beforeShowingNotification: "ui.beforeShowingNotification",
    },
    saves: {
      saving: "saves.saving",
      loading: "saves.loading",
      loaded: "saves.loaded",
      newGame: "saves.newGame",
    },
    mod: {
      loaded: "mod.loaded",
      loadError: "mod.loadError",
      allLoaded: "mod.allLoaded",
    },
  };
  const _subscribers = {};

  const getSubscribers = function (key) {
    if (!_subscribers.hasOwnProperty(key)) {
      _subscribers[key] = [];
    }
    return _subscribers[key];
  };

  TechTycoon.on = function (key, handler) {
    getSubscribers(key).push(handler);
  };

  TechTycoon.off = function (key, handler) {
    getSubscribers(key).remove(handler);
  };

  TechTycoon.fire = function (obj, key, data) {
    const subs = getSubscribers(key).slice();
    for (let i = 0; i < subs.length; i++) {
      if (subs[i] != null) {
        try {
          subs[i].call(obj, data);
        } catch (e) {
          Logger.LogWarning("TechTycoon event handler error", e);
        }
      }
    }
  };

  let _scriptsToLoad = 0;
  const _androidModScriptStack = [];
  const _androidModScriptSources = {};

  const isAndroidModRuntime = function () {
    return !!(PlatformShim.IS_MOBILE_WEBVIEW && window.AndroidModBridge);
  };

  const normalizePath = function (path) {
    return (path || "").replace(/\\/g, "/").replace(/\/\.\//g, "/");
  };

  const dirname = function (path) {
    path = normalizePath(path);
    const index = path.lastIndexOf("/");
    return 0 <= index ? path.substr(0, index) : "";
  };

  const toAndroidModScriptPath = function (scriptFile) {
    scriptFile = normalizePath(scriptFile);
    if (/^[a-z]+:\/\//i.test(scriptFile) || scriptFile.startsWith("/")) return scriptFile;
    if (scriptFile.startsWith("./")) scriptFile = scriptFile.substr(2);
    const currentScript = document.currentScript;
    let baseFolder =
      currentScript && currentScript.getAttribute
        ? currentScript.getAttribute("data-android-mod-dir")
        : "";
    baseFolder ||
      (baseFolder = _androidModScriptStack.length
        ? _androidModScriptStack[_androidModScriptStack.length - 1]
        : "");
    return baseFolder ? baseFolder + "/" + scriptFile : scriptFile;
  };

  const installAndroidModRequireShim = function () {
    if (!isAndroidModRuntime() || window.__gdtAndroidModRequireInstalled) return;
    window.__gdtAndroidModRequireInstalled = true;
    const nodeRequire =
      "function" == typeof window.require
        ? window.require
        : "function" == typeof require
          ? require
          : null;
    const bridge = window.AndroidModBridge;
    const pathShim = {
      dirname: dirname,
      resolve: function () {
        const parts = [];
        for (let i = 0; i < arguments.length; i++) {
          let part = normalizePath(arguments[i]);
          if (part) parts.push(part);
        }
        const joined = parts.join("/");
        const resolved = [];
        const absolute = joined.charAt(0) == "/";
        joined.split("/").forEach((part) => {
          if (!part || part == ".") return;
          if (part == "..") resolved.pop();
          else resolved.push(part);
        });
        return (absolute ? "/" : "") + resolved.join("/");
      },
      join: function () {
        return pathShim.resolve.apply(pathShim, arguments);
      },
    };
    const fsShim = {
      existsSync: function (path) {
        return bridge.fileExists && bridge.fileExists(path);
      },
      readFile: function (path, options, callback) {
        if ("function" == typeof options) {
          callback = options;
        }
        try {
          callback && callback(null, bridge.readTextFile(path));
        } catch (e) {
          callback && callback(e);
        }
      },
      readFileSync: function (path) {
        return bridge.readTextFile(path);
      },
    };
    const processShim = {
      platform: "android",
      execPath: "",
      versions: {},
      cwd: function () {
        return "";
      },
      env: {},
    };
    const nwGuiShim = {
      Shell: {
        openExternal: function (url) {
          return false;
        },
      },
      Window: {
        get: function () {
          return {
            reload: function () {
              window.location.reload();
            },
            toggleFullscreen: function () {},
            isFullscreen: true,
          };
        },
      },
      App: {
        closeAllWindows: function () {
          window.close && window.close();
        },
      },
    };
    window.require = function (moduleName) {
      if (moduleName == "fs") return fsShim;
      if (moduleName == "path") return pathShim;
      if (moduleName == "nw.gui") return nwGuiShim;
      if (nodeRequire) return nodeRequire(moduleName);
      throw new Error('Android WebView không hỗ trợ require("' + moduleName + '")');
    };
    window.fs = fsShim;
    window.path = pathShim;
    window.process = processShim;
    if ("undefined" != typeof globalThis) {
      globalThis.require = window.require;
      globalThis.fs = fsShim;
      globalThis.path = pathShim;
      globalThis.process = processShim;
    }
  };

  const getAndroidScriptSource = function (scriptPath) {
    if (!_androidModScriptSources.hasOwnProperty(scriptPath)) {
      _androidModScriptSources[scriptPath] = window.AndroidModBridge.readTextFile(scriptPath);
    }
    return _androidModScriptSources[scriptPath];
  };

  const isAndroidFileUrl = function (value) {
    return "string" == typeof value && value.indexOf("file://") == 0;
  };

  const androidFileUrlToPath = function (url) {
    return decodeURIComponent(url.replace(/^file:\/\//, ""));
  };

  const pathToAndroidFileUrl = function (path) {
    return (
      "file://" +
      normalizePath(path)
        .split("/")
        .map((part, index) => {
          return index == 0 && part == "" ? "" : encodeURIComponent(part);
        })
        .join("/")
    );
  };

  const resolveAndroidAssetPath = function (assetPath, cssPath) {
    assetPath = normalizePath(assetPath);
    if (isAndroidFileUrl(assetPath)) return androidFileUrlToPath(assetPath);
    if (assetPath.charAt(0) == "/") return assetPath;
    if (/^[a-z]+:/i.test(assetPath) || assetPath.indexOf("data:") == 0 || assetPath.indexOf("#") == 0)
      return "";
    return pathShimResolve(dirname(cssPath), assetPath);
  };

  const pathShimResolve = function () {
    const parts = [];
    for (let i = 0; i < arguments.length; i++) {
      let part = normalizePath(arguments[i]);
      if (part) parts.push(part);
    }
    const joined = parts.join("/");
    const resolved = [];
    const absolute = joined.charAt(0) == "/";
    joined.split("/").forEach((part) => {
      if (!part || part == ".") return;
      if (part == "..") resolved.pop();
      else resolved.push(part);
    });
    return (absolute ? "/" : "") + resolved.join("/");
  };

  const rewriteAndroidCssUrls = function (cssText, cssPath) {
    return cssText.replace(/url\((['"]?)([^'")]+)\1\)/g, function (match, quote, assetPath) {
      const resolvedPath = resolveAndroidAssetPath(assetPath, cssPath);
      if (!resolvedPath) return match;
      const dataUrl = window.AndroidModBridge.readFileAsDataUrl(resolvedPath);
      return dataUrl ? 'url("' + dataUrl + '")' : match;
    });
  };

  const androidFileUrlToDataUrl = function (url) {
    if (!isAndroidModRuntime() || !isAndroidFileUrl(url)) return url;
    return window.AndroidModBridge.readFileAsDataUrl(androidFileUrlToPath(url)) || url;
  };

  const installAndroidModAssetShim = function () {
    if (!isAndroidModRuntime() || window.__gdtAndroidModAssetShimInstalled || !window.jQuery) return;
    window.__gdtAndroidModAssetShimInstalled = true;
    const $ = window.jQuery;
    const originalAppend = $.fn.append;
    const originalPrepend = $.fn.prepend;
    const originalAfter = $.fn.after;
    const originalBefore = $.fn.before;
    const originalReplaceWith = $.fn.replaceWith;
    const originalAppendTo = $.fn.appendTo;
    const originalPrependTo = $.fn.prependTo;
    const originalInsertAfter = $.fn.insertAfter;
    const originalInsertBefore = $.fn.insertBefore;
    const originalHtml = $.fn.html;
    const originalAttr = $.fn.attr;
    const originalCss = $.fn.css;
    const originalSetAttribute = window.Element && window.Element.prototype.setAttribute;

    function rewriteHtml(html) {
      if ("string" != typeof html || html.indexOf("file://") < 0) return html;
      return html
        .replace(
          /<link\b([^>]*?)href=(['"])(file:\/\/[^'"]+)\2([^>]*)>/gi,
          function (match, before, quote, href) {
            const cssPath = androidFileUrlToPath(href);
            const cssText = window.AndroidModBridge.readTextFile(cssPath);
            return cssText
              ? '<style data-android-mod-css="' +
                  cssPath.replace(/"/g, "&quot;") +
                  '">' +
                  rewriteAndroidCssUrls(cssText, cssPath) +
                  "</style>"
              : "";
          }
        )
        .replace(/\b(src|href)=(['"])(file:\/\/[^'"]+)\2/gi, function (match, attrName, quote, href) {
          return attrName + "=" + quote + androidFileUrlToDataUrl(href) + quote;
        });
    }

    function rewriteNodeTree(node) {
      if (!node) return node;
      if (node.jquery) {
        node.each(function () {
          rewriteNodeTree(this);
        });
        return node;
      }
      if (node.nodeType != 1) return node;
      if (node.getAttribute) {
        const src = node.getAttribute("src");
        const href = node.getAttribute("href");
        if (isAndroidFileUrl(src)) node.setAttribute("src", androidFileUrlToDataUrl(src));
        if (isAndroidFileUrl(href)) node.setAttribute("href", androidFileUrlToDataUrl(href));
      }
      for (let child = node.firstElementChild; child; child = child.nextElementSibling)
        rewriteNodeTree(child);
      return node;
    }

    function rewriteArgs(args) {
      for (let i = 0; i < args.length; i++)
        args[i] = "string" == typeof args[i] ? rewriteHtml(args[i]) : rewriteNodeTree(args[i]);
      return args;
    }

    $.fn.append = function () {
      return originalAppend.apply(this, rewriteArgs(Array.prototype.slice.call(arguments)));
    };
    $.fn.prepend = function () {
      return originalPrepend.apply(this, rewriteArgs(Array.prototype.slice.call(arguments)));
    };
    $.fn.after = function () {
      return originalAfter.apply(this, rewriteArgs(Array.prototype.slice.call(arguments)));
    };
    $.fn.before = function () {
      return originalBefore.apply(this, rewriteArgs(Array.prototype.slice.call(arguments)));
    };
    $.fn.replaceWith = function () {
      return originalReplaceWith.apply(this, rewriteArgs(Array.prototype.slice.call(arguments)));
    };
    $.fn.appendTo = function () {
      rewriteNodeTree(this);
      return originalAppendTo.apply(this, arguments);
    };
    $.fn.prependTo = function () {
      rewriteNodeTree(this);
      return originalPrependTo.apply(this, arguments);
    };
    $.fn.insertAfter = function () {
      rewriteNodeTree(this);
      return originalInsertAfter.apply(this, arguments);
    };
    $.fn.insertBefore = function () {
      rewriteNodeTree(this);
      return originalInsertBefore.apply(this, arguments);
    };
    $.fn.html = function (value) {
      if (arguments.length == 1 && "string" == typeof value)
        return originalHtml.call(this, rewriteHtml(value));
      return originalHtml.apply(this, arguments);
    };
    $.fn.attr = function (name, value) {
      if (arguments.length == 2 && (name == "src" || name == "href") && isAndroidFileUrl(value)) {
        value = androidFileUrlToDataUrl(value);
      }
      return originalAttr.apply(this, arguments.length == 2 ? [name, value] : arguments);
    };
    if (originalSetAttribute) {
      window.Element.prototype.setAttribute = function (name, value) {
        if ((name == "src" || name == "href") && isAndroidFileUrl(value))
          value = androidFileUrlToDataUrl(value);
        return originalSetAttribute.call(this, name, value);
      };
    }
    $.fn.css = function (name, value) {
      if ("object" == typeof name) {
        for (let key in name) {
          if (name.hasOwnProperty(key) && /image/i.test(key) && "string" == typeof name[key])
            name[key] = rewriteAndroidCssUrls(name[key], ModSupport.androidModsRoot || "");
        }
      } else if (arguments.length == 2 && /image/i.test(name) && "string" == typeof value) {
        value = rewriteAndroidCssUrls(value, ModSupport.androidModsRoot || "");
      }
      return originalCss.apply(this, arguments.length == 2 ? [name, value] : arguments);
    };
  };

  const loadAndroidScripts = function (scriptFiles, ready, error) {
    installAndroidModRequireShim();
    installAndroidModAssetShim();
    if (!Array.isArray(scriptFiles)) scriptFiles = [scriptFiles];
    if (0 == scriptFiles.length) {
      ready && ready();
      return;
    }
    let index = 0;
    const loadNext = function () {
      if (index >= scriptFiles.length) {
        ready && ready();
        return;
      }
      const scriptPath = toAndroidModScriptPath(scriptFiles[index++]);
      const scriptDir = dirname(scriptPath);
      _androidModScriptStack.push(scriptDir);
      try {
        const source = getAndroidScriptSource(scriptPath);
        if (!source) throw new Error("Không đọc được file script: " + scriptPath);
        const script = document.createElement("script");
        script.async = false;
        script.setAttribute("data-android-mod-dir", scriptDir);
        script.text = source + "\n//# sourceURL=" + window.AndroidModBridge.toFileUrl(scriptPath);
        document.head.appendChild(script);
        _androidModScriptStack.pop();
        loadNext();
      } catch (e) {
        _androidModScriptStack.pop();
        Logger.LogModError(
          "Could not load mod script: {0}".format(scriptPath),
          e,
          "Could not load mod script: {0}".format(scriptPath)
        );
        if (error) error(e);
        else
          Logger.LogModError(
            "Could not load mod one of the scripts {0} is missing or invalid!".format(scriptPath),
            e,
            "Could not load mod one of the scripts {0} is missing or invalid!".format(scriptPath)
          );
      }
    };
    loadNext();
  };

  TechTycoon.loadJs = function (scriptFiles, ready, error) {
    let searchString;

    if (isAndroidModRuntime()) {
      _scriptsToLoad++;
      loadAndroidScripts(
        scriptFiles,
        function () {
          _scriptsToLoad--;
          if (_scriptsToLoad == 0) {
            TechTycoon.fire(this, TechTycoon.eventKeys.mod.loaded);
          }
          ready && ready();
        },
        function () {
          _scriptsToLoad--;
          if (_scriptsToLoad == 0) {
            TechTycoon.fire(this, TechTycoon.eventKeys.mod.loadError);
          }
          error && error();
        }
      );
      return;
    }
    if (PlatformShim.ISWIN8 || !PlatformShim.hasNode || !PlatformShim.hasNode()) {
      if (ready) {
        ready();
      }
      return;
    }
    function acquireProperJsFileLocation(f, b) {
      let curScript = f.replace("/./", "/");
      let curPath = "";

      if (fs.existsSync(f)) {
        return f;
      }

      if (
        curScript.startsWith("./mods/") ||
        curScript.startsWith("/mods/") ||
        curScript.startsWith("mods/")
      ) {
        curScript = curScript.replace(/^((.\/mods\/)|(\/mods\/)|(mods\/))(.*?)\//gm, "$5/");

        if (curScript.startsWith("./")) {
          curScript = curScript.substring(2);
        }

        curPath = b + "/mods/" + curScript;

        if (!fs.existsSync(curPath)) {
          curPath = b + "/" + curScript;

          if (!fs.existsSync(curPath)) {
            curScript = f.replace("/./", "/");
            curScript = curScript.replace(/^((.\/mods\/)|(\/mods\/)|(mods\/))(.*?)\//gm, "");

            curPath = b + "/" + curScript;
          }
        }

        return curPath;
      } else {
        const curCwd = b.replaceAll("\\", "/");
        if (curScript.startsWith(curCwd)) {
          curPath = curScript;
        } else {
          curPath = b + "/" + curScript;
        }
        return curPath;
      }
    }

    let cwd = PlatformShim.getScriptPath(false);
    if (cwd == "") {
      const path = require("path");
      cwd = PlatformShim.getAppRoot ? PlatformShim.getAppRoot() : path.dirname(process.execPath);
      if (!PlatformShim.getAppRoot) {
        searchString = "/Contents/Frameworks/node-webkit";
        if (cwd.lastIndexOf(searchString) > -1) {
          cwd = cwd.substr(0, cwd.lastIndexOf(searchString)) + "/Contents/Resources/app.nw";
        }
      }
    }
    cwd = cwd.replaceAll("\\", "/");
    if (!cwd.startsWith("/") && cwd.length > 1 && cwd[1] != ":") cwd = "/" + cwd;
    searchString = "/Contents/Resources/app.nw/";
    if (cwd.lastIndexOf(searchString) > -1) {
      cwd = cwd.substr(
        cwd.lastIndexOf(searchString) + searchString.length,
        cwd.length - (cwd.lastIndexOf(searchString) + searchString.length)
      );
    }

    if (Array.isArray(scriptFiles)) {
      for (let i = 0; i < scriptFiles.length; i++) {
        scriptFiles[i] = acquireProperJsFileLocation(scriptFiles[i], cwd);
      }
    } else {
      scriptFiles = [acquireProperJsFileLocation(scriptFiles, cwd)];
    }

    _scriptsToLoad++;
    requireLoad(
      scriptFiles,
      function () {
        _scriptsToLoad--;
        if (_scriptsToLoad == 0) {
          TechTycoon.fire(this, TechTycoon.eventKeys.mod.loaded);
        }
        if (ready) {
          ready();
        }
      },
      function () {
        Logger.LogModError(
          "Could not load mod one of the scripts {0} is missing or invalid!".format(scriptFiles),
          undefined,
          "Could not load mod one of the scripts {0} is missing or invalid!".format(scriptFiles)
        );
        _scriptsToLoad--;
        if (_scriptsToLoad == 0) {
          TechTycoon.fire(this, TechTycoon.eventKeys.mod.loadError);
        }
        if (error) {
          error();
        }
      }
    );
  };

  TechTycoon.getRelativePath = function () {
    const currentScript = document.currentScript;
    if (
      isAndroidModRuntime() &&
      currentScript &&
      currentScript.getAttribute &&
      currentScript.getAttribute("data-android-mod-dir")
    ) {
      return currentScript.getAttribute("data-android-mod-dir");
    }
    if (isAndroidModRuntime() && _androidModScriptStack.length) {
      return _androidModScriptStack[_androidModScriptStack.length - 1];
    }
    let cwd = PlatformShim.getScriptPath(false);
    if (!cwd.startsWith("/") && cwd.length > 1 && cwd[1] != ":") cwd = "/" + cwd;
    return cwd;
  };

  TechTycoon.addSettingsTab = function (text, content) {
    const id = GameManager.getGUID();
    const panel = $(document.createElement("div"));
    panel.attr({ id: id });
    panel.css({ width: "100%", height: "auto", display: "block" });
    panel.append(content);

    const tabs = $("#tabs").tabs();
    tabs.tabs("add", "#" + id, text);
    tabs.tabs("refresh");
    tabs.tabs("select", 0);

    $("#" + id).append(panel);

    return panel;
  };

  //UltimateLib introduced tabs in the settings menu but since v1.6 we have our own tabs.
  //for mod compatibility we rewire the ultimate lib tabs (if installed) to use ours instead.
  const ultimateLibFix = function () {
    if (typeof UltimateLib != "undefined" && UltimateLib.Configuration) {
      //ultimatelib is already initialized but just in case nuke the init function
      UltimateLib.Configuration.init = function () {};

      //we need to 'un-nest' the settings panel from the ultimate lib modifications.
      const ultimateLibTabs = $("#UltimateLibConfigurationTabsList");
      const mainContent = $("#UltimateLibConfigurationDefaultTabPanel");
      const children = mainContent.children();
      ultimateLibTabs.remove();

      const tabs = $("#tabs");
      children.appendTo($("#settingsPanel"));
      $("#UltimateLibConfigurationTabs").remove();

      tabs.tabs("refresh");
      tabs.tabs("select", 0);
      //by now, we restored the original game content to our main settingsPanel and removed the ultimate lib custom tabs.
      //now we hook the addTab feature to add any modded content to the vanilla games panels.
      UltimateLib.Configuration.addTab = function (name, text, content) {
        TechTycoon.addSettingsTab(text, content);
      };
      TechTycoon.off(TechTycoon.eventKeys.mod.loaded, ultimateLibFix);
    }
  };

  TechTycoon.on(TechTycoon.eventKeys.mod.loaded, ultimateLibFix);
}
