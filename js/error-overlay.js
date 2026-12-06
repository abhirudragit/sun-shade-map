// Shows a clear message instead of a blank page when something can't load.
// A classic (non-module) script loaded in <head>, so it can catch failures in the
// libraries and modules that load after it. Exposes window.showErr(title, detail).
(function () {
  function hint() {
    var framed = false;
    try { framed = window.top !== window.self; } catch (e) { framed = true; }
    if (location.protocol === 'file:') {
      return '<p><b>This page needs to be served, not opened as a file.</b> Its scripts are ES modules, which browsers block on file:// pages. ' +
        'Run <code>npm start</code> (or <code>python3 -m http.server</code>) in the project folder and open the address it prints.</p>';
    }
    if (framed) {
      return '<p><b>It looks like this is open inside a preview window.</b> Previews block live map data. Open it directly in Chrome, Safari, Edge or Firefox.</p>';
    }
    return '<p>Check that you\'re online and that nothing (a firewall, an ad-blocker or a work network) is blocking ' +
      '<b>unpkg.com</b> or <b>tiles.openfreemap.org</b>, then reload.</p>';
  }

  window.showErr = function (title, detail) {
    var el = document.getElementById('err');
    if (!el || !el.hidden) return;
    el.innerHTML = '<h2></h2><p class="d"><code></code></p>' + hint();
    el.querySelector('h2').textContent = title;
    el.querySelector('.d code').textContent = detail || '';
    el.hidden = false;
  };

  window.addEventListener('error', function (e) {
    var t = e.target;
    if (t && (t.tagName === 'SCRIPT' || t.tagName === 'LINK')) {
      window.showErr("The map couldn't start", 'Failed to load ' + (t.src || t.href));
    } else if (e.message) {
      window.showErr('Something went wrong', e.message);
    }
  }, true);
})();
