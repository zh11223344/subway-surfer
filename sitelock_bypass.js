/* site-lock bypass for client review (get_game_files.py) */
(function(){
  var _spoof = "5dd312fa-015f-11ea-ad56-9cb6d0d995f7.gdn.poki.com";
  /* Site locks read the page's domain and redirect when it is not an allowed host.
     We spoof the readable domain sources to the game's original host, which IS
     allowed, so the check passes. (location.hostname itself cannot be overridden,
     but document.domain and document.URL can, and most locks read those first.) */
  /* 1. document.domain - read by locks like 'document.domain || location.hostname' */
  try {
    Object.defineProperty(document, 'domain', {
      get: function() { return _spoof; },
      set: function() {},
      configurable: true
    });
  } catch(e) {}
  /* 2. document.URL - read by locks that parse the host out of the URL */
  try {
    Object.defineProperty(document, 'URL', {
      get: function() { return 'https://' + _spoof + '/'; },
      configurable: true
    });
  } catch(e) {}
  /* 3. document.referrer - some locks check the embedding referrer */
  try {
    Object.defineProperty(document, 'referrer', {
      get: function() { return 'https://' + _spoof + '/'; },
      configurable: true
    });
  } catch(e) {}
  /* 4. As a backstop, block any navigation to a sitelock page */
  var _blockNav = function(url) {
    return typeof url === 'string' && /sitelock|site.lock/i.test(url);
  };
  try {
    var _origReplace = window.location.replace.bind(window.location);
    window.location.replace = function(url) {
      if (_blockNav(url)) { console.log('[bypass] blocked redirect: ' + url); return; }
      return _origReplace(url);
    };
  } catch(e) {}
  try {
    var _origAssign = window.location.assign.bind(window.location);
    window.location.assign = function(url) {
      if (_blockNav(url)) { console.log('[bypass] blocked redirect: ' + url); return; }
      return _origAssign(url);
    };
  } catch(e) {}
  try {
    var _origOpen = window.open;
    window.open = function(url) {
      if (_blockNav(url)) { console.log('[bypass] blocked popup: ' + url); return null; }
      return _origOpen.apply(window, arguments);
    };
  } catch(e) {}
  console.log('[site-lock bypass] active - domain spoofed to: ' + _spoof);
})();
