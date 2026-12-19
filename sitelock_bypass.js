/* site-lock bypass for client review (get_game_files.py) */
(function(){
  var _spoof = "5dd312fa-015f-11ea-ad56-9cb6d0d995f7.gdn.poki.com";
  try {
    Object.defineProperty(document, 'URL', {
      get: function() { return 'https://' + _spoof + '/'; },
      configurable: true
    });
  } catch(e) {}
  console.log('[site-lock bypass] domain check will see: ' + _spoof);
})();
