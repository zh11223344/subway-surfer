window.__standinSDKs = ["poki"];
/* Offline stand-in for game-publisher SDKs (Poki, CrazyGames, GameDistribution, GameMonetize).
   Injected by get_game_files.py "play --sdk-standin" ONLY for games the user confirmed belong to their
   client. It answers the SDK calls a game makes so it can run offline: init succeeds, adverts are
   reported as finished (no advert is shown), rewarded videos count as watched. Every call is logged
   to the console with the prefix [offline stand-in]. */
(function () {
  if (window.__offlineStandin) return;
  window.__offlineStandin = true;
  var want = (window.__standinSDKs || ["poki", "crazygames", "gamedistribution", "gamemonetize"]);
  var P = function (v) { return Promise.resolve(v); };
  var noop = function () {};
  var log = function () {
    try { console.info.apply(console, ["[offline stand-in]"].concat([].slice.call(arguments))); } catch (e) {}
  };
  var param = function (n) { try { return new URLSearchParams(location.search).get(n); } catch (e) { return null; } };
  var later = function (f) { setTimeout(function () { try { f(); } catch (e) { console.error(e); } }, 0); };
  /* unknown functions: log and return a resolved promise, so newer SDK calls do not crash the game */
  function soft(base, label) {
    if (typeof Proxy === "undefined") return base;
    return new Proxy(base, {
      get: function (t, k) {
        if (k in t) return t[k];
        if (typeof k !== "string" || k === "then" || k === "toJSON") return undefined;
        return function () { log(label + "." + k + "()"); return P(); };
      }
    });
  }

  /* Block dynamic loading of publisher SDK scripts (they contain sitelocks) */
  if (want.length > 0) {
    var _origCreate = document.createElement.bind(document);
    var _blockPatterns = [/poki-sdk/i, /game-cdn\.poki\.com/i, /crazygames-sdk/i, /gamedistribution/i, /gamemonetize/i];
    document.createElement = function(tag) {
      var el = _origCreate(tag);
      if (tag.toLowerCase() === "script") {
        var _origSetAttr = el.setAttribute.bind(el);
        el.setAttribute = function(name, value) {
          if (name.toLowerCase() === "src" && _blockPatterns.some(function(p) { return p.test(value); })) {
            log("blocked SDK script load: " + value);
            return; // don't set src - script won't load
          }
          return _origSetAttr(name, value);
        };
        // Also intercept direct .src assignment
        try {
          var _srcDesc = Object.getOwnPropertyDescriptor(HTMLScriptElement.prototype, "src");
          if (_srcDesc) {
            Object.defineProperty(el, "src", {
              get: _srcDesc.get ? _srcDesc.get.bind(el) : function() { return el.getAttribute("src") || ""; },
              set: function(v) {
                if (_blockPatterns.some(function(p) { return p.test(v); })) {
                  log("blocked SDK script src: " + v);
                  return;
                }
                _srcDesc.set.call(el, v);
              },
              configurable: true
            });
          }
        } catch(e) {}
      }
      return el;
    };
  }

  /* ---------------- Poki ---------------- */
  if (want.indexOf("poki") >= 0) {
    window.PokiSDK = soft({
      init: function () { log("PokiSDK.init"); return P(); },
      setDebug: noop, setDebugTouchOverlayController: noop,
      gameLoadingStart: noop, gameLoadingFinished: noop, gameLoadingProgress: noop,
      gameplayStart: noop, gameplayStop: noop, happyTime: noop, customEvent: noop, measure: noop,
      roundStart: noop, roundEnd: noop,
      commercialBreak: function (onStart) {
        log("PokiSDK.commercialBreak -> skipped");
        if (typeof onStart === "function") { try { onStart(); } catch (e) {} }
        return P();
      },
      rewardedBreak: function (opt) {
        log("PokiSDK.rewardedBreak -> counted as watched");
        var onStart = typeof opt === "function" ? opt : (opt && opt.onStart);
        if (typeof onStart === "function") { try { onStart(); } catch (e) {} }
        return P(true);
      },
      displayAd: noop, destroyAd: noop, setPlayerAge: noop, enableEventTracking: noop, logError: noop,
      getURLParam: function (n) { return param(n) || param("gd" + n) || ""; },
      getLanguage: function () { return (navigator.language || "en").slice(0, 2); },
      isAdBlocked: function () { return false; },
      shareableURL: function () { return P(location.href); },
      getLeaderboard: function () { return P([]); }, sendHighscore: noop,
      getSharableURL: function () { return P(location.href); }
    }, "PokiSDK");
    // Freeze so the bootstrap SDK can't overwrite our standin
    try {
      Object.defineProperty(window, "PokiSDK", {
        value: window.PokiSDK,
        writable: false,
        configurable: false
      });
    } catch(e) {}
  }

  /* ---------------- CrazyGames (SDK v3 and v2) ---------------- */
  if (want.indexOf("crazygames") >= 0) {
    var store = {};
    var cg = {
      init: function () { log("CrazyGames.SDK.init"); return P(); },
      environment: "local", isQaTool: false,
      ad: {
        requestAd: function (type, cb) {
          log("CrazyGames ad '" + type + "' -> skipped");
          cb = cb || {};
          if (cb.adStarted) { try { cb.adStarted(); } catch (e) {} }
          later(function () { if (cb.adFinished) cb.adFinished(); });
          return P();
        },
        hasAdblock: function () { return P(false); },
        addAdblockPopupListener: noop, removeAdblockPopupListener: noop
      },
      banner: soft({ requestBanner: function () { return P(); }, requestResponsiveBanner: function () { return P(); },
                     requestOverlayBanners: noop, clearBanner: noop, clearAllBanners: noop }, "CrazyGames.banner"),
      game: soft({ gameplayStart: noop, gameplayStop: noop, loadingStart: noop, loadingStop: noop, happytime: noop,
                   inviteLink: function () { return location.href; }, showInviteButton: function () { return location.href; },
                   hideInviteButton: noop, getInviteParam: function (n) { return param(n); },
                   settings: { disableChat: false, muteAudio: false }, isInstantJoin: false,
                   addSettingsChangeListener: noop, removeSettingsChangeListener: noop }, "CrazyGames.game"),
      user: soft({ isUserAccountAvailable: false, getUser: function () { return P(null); },
                   getUserToken: function () { return P(null); }, getXsollaUserToken: function () { return P(null); },
                   showAuthPrompt: function () { return P(null); }, showAccountLinkPrompt: function () { return P({}); },
                   addAuthListener: noop, removeAuthListener: noop, addScore: noop,
                   systemInfo: { countryCode: "US", locale: "en-US", device: { type: "desktop" }, os: {}, browser: {} } },
                 "CrazyGames.user"),
      data: {
        getItem: function (k) { try { return localStorage.getItem("cg_" + k); } catch (e) { return store[k] || null; } },
        setItem: function (k, v) { try { localStorage.setItem("cg_" + k, v); } catch (e) { store[k] = String(v); } },
        removeItem: function (k) { try { localStorage.removeItem("cg_" + k); } catch (e) { delete store[k]; } },
        clear: noop, syncUnityGameData: noop
      },
      analytics: soft({}, "CrazyGames.analytics")
    };
    window.CrazyGames = window.CrazyGames || {};
    window.CrazyGames.SDK = soft(cg, "CrazyGames.SDK");
    var listeners = {};
    var v2 = soft({
      init: noop,
      addEventListener: function (n, f) { (listeners[n] = listeners[n] || []).push(f); },
      removeEventListener: function (n, f) { listeners[n] = (listeners[n] || []).filter(function (x) { return x !== f; }); },
      requestAd: function (type) {
        log("CrazySDK v2 ad '" + type + "' -> skipped");
        (listeners.adStarted || []).forEach(function (f) { try { f(); } catch (e) {} });
        later(function () { (listeners.adFinished || []).forEach(function (f) { f(); }); });
      },
      hasAdblock: function () { later(function () { (listeners.adblockDetectionExecuted || []).forEach(function (f) { f({ hasAdblock: false }); }); }); },
      gameplayStart: noop, gameplayStop: noop, happytime: noop, sdkGameLoadingStart: noop, sdkGameLoadingStop: noop,
      requestBanner: noop, clearBanner: noop, clearAllBanners: noop
    }, "CrazySDK");
    window.CrazyGames.CrazySDK = { getInstance: function () { return v2; } };
  }

  /* ---------------- GameDistribution ---------------- */
  if (want.indexOf("gamedistribution") >= 0) {
    var gdFire = function (name) {
      var o = window.GD_OPTIONS;
      if (o && typeof o.onEvent === "function") { try { o.onEvent({ name: name, message: "offline stand-in", status: "success" }); } catch (e) { console.error(e); } }
    };
    window.gdsdk = soft({
      showAd: function (type) {
        log("gdsdk.showAd(" + (type || "interstitial") + ") -> skipped");
        gdFire("SDK_GAME_PAUSE");
        return new Promise(function (res) { setTimeout(function () { gdFire("SDK_GAME_START"); if (type === "rewarded") gdFire("SDK_REWARDED_WATCH_COMPLETE"); res(); }, 10); });
      },
      preloadAd: function () { return P(); }, cancelAd: function () { return P(); },
      openConsole: noop, AdType: { Interstitial: "interstitial", Rewarded: "rewarded", Display: "display" }
    }, "gdsdk");
    var gdReady = function () { gdFire("SDK_READY"); gdFire("SDK_GAME_START"); };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { later(gdReady); });
    else later(gdReady);
  }

  /* ---------------- GameMonetize ---------------- */
  if (want.indexOf("gamemonetize") >= 0) {
    var gmFire = function (name) {
      var o = window.SDK_OPTIONS;
      if (o && typeof o.onEvent === "function") { try { o.onEvent({ name: name, message: "offline stand-in", status: "success" }); } catch (e) { console.error(e); } }
    };
    window.sdk = window.sdk || soft({
      showBanner: function () { log("gamemonetize sdk.showBanner -> skipped"); gmFire("SDK_GAME_PAUSE"); later(function () { gmFire("SDK_GAME_START"); }); }
    }, "gamemonetize sdk");
    var gmReady = function () { gmFire("SDK_READY"); gmFire("SDK_GAME_START"); };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { later(gmReady); });
    else later(gmReady);
  }
  log("active for: " + want.join(", "));
})();
