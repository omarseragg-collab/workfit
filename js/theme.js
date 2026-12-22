// Runs before first paint so the right colours show at once.
(function () { try { var s = JSON.parse(localStorage.getItem('repmap.v1')||'{}'), t = s.theme||'slate'; if (t==='auto') t = matchMedia('(prefers-color-scheme:dark)').matches?'slate':'light'; document.documentElement.dataset.theme = t; } catch (e) { document.documentElement.dataset.theme = 'slate'; } })();
