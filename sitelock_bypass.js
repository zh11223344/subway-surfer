/* site-lock bypass for client review (get_game_files.py) */
(function(){
  var _spoof = "5dd312fa-015f-11ea-ad56-9cb6d0d995f7.gdn.poki.com";
  /* 1. Patch document.URL for checks that read it */
  try {
    Object.defineProperty(document, 'URL', {
      get: function() { return 'https://' + _spoof + '/'; },
      configurable: true
    });
  } catch(e) {}
  /* 2. Block redirects to sitelock pages */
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
  /* 3. Intercept location.href setter */
  try {
    var _hd = Object.getOwnPropertyDescriptor(window.Location.prototype, 'href');
    if (_hd && _hd.set) {
      var _origSet = _hd.set;
      Object.defineProperty(window.Location.prototype, 'href', {
        get: _hd.get,
        set: function(url) {
          if (_blockNav(url)) { console.log('[bypass] blocked href: ' + url); return; }
          _origSet.call(this, url);
        },
        configurable: true, enumerable: true
      });
    }
  } catch(e) {}
  console.log('[site-lock bypass] active - domain: ' + _spoof);
})();
