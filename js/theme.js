// Runs before first paint so the right colours show at once.
(function () { try { var t = JSON.parse(localStorage.getItem('workfit.v1')||'{}').theme; document.documentElement.dataset.theme = t==='orbit'||t==='volt'?t:'slate'; } catch (e) { document.documentElement.dataset.theme = 'slate'; } })();
