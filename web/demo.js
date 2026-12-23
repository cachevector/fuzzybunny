// A JavaScript copy of the scorers in src/scorers.cpp, for the homepage demo.
var FB = (function () {
  function norm(s) { return s.replace(/[\x00-\x7f]/g, function (c) { return /[a-z0-9\s]/i.test(c) ? c.toLowerCase() : ''; }); }
  function words(s) { return s.split(/[ \t\n\r]+/).filter(Boolean); }
  function uniq(a) { return Array.from(new Set(a)).sort(); }

  function levenshtein(a, b) {
    a = Array.from(a); b = Array.from(b);
    if (!a.length && !b.length) return 1;
    if (!a.length || !b.length) return 0;
    var prev = a.map(function (_, i) { return i + 1; });
    prev.unshift(0);
    for (var j = 1; j <= b.length; j++) {
      var cur = [j];
      for (var i = 1; i <= a.length; i++) {
        cur[i] = Math.min(prev[i] + 1, cur[i - 1] + 1, prev[i - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      prev = cur;
    }
    return 1 - prev[a.length] / Math.max(a.length, b.length);
  }
  function partial(a, b) {
    var x = Array.from(a), y = Array.from(b), best = 0;
    if (x.length > y.length) { var t = x; x = y; y = t; }
    if (!x.length) return y.length ? 0 : 1;
    for (var i = 0; i <= y.length - x.length; i++) best = Math.max(best, levenshtein(x, y.slice(i, i + x.length)));
    return best;
  }
  function byWords(fn) {
    return function (a, b) {
      a = words(a); b = words(b);
      if (!a.length && !b.length) return 1;
      return a.length && b.length ? fn(a, b) : 0;
    };
  }
  var jaccard = byWords(function (a, b) {
    var A = uniq(a), B = uniq(b), both = A.filter(function (w) { return B.includes(w); }).length;
    return both / (A.length + B.length - both);
  });
  var token_sort = byWords(function (a, b) { return levenshtein(a.sort().join(' '), b.sort().join(' ')); });
  var token_set = byWords(function (a, b) {
    var A = uniq(a), B = uniq(b);
    var both = A.filter(function (w) { return B.includes(w); });
    var x = both.concat(A.filter(function (w) { return !B.includes(w); })).join(' ');
    var y = both.concat(B.filter(function (w) { return !A.includes(w); })).join(' ');
    both = both.join(' ');
    return Math.max(levenshtein(both, x), levenshtein(both, y), levenshtein(x, y));
  });
  function wratio(a, b) {
    var m = Array.from(a).length, n = Array.from(b).length;
    var scale = Math.max(m, n) / (m && n ? Math.min(m, n) : 1) > 1.5 ? 0.9 : 1;
    return Math.max(levenshtein(a, b), partial(a, b) * scale, token_sort(a, b), token_set(a, b));
  }
  var scorers = { levenshtein: levenshtein, jaccard: jaccard, token_sort: token_sort, token_set: token_set, wratio: wratio };
  return {
    rank: function (q, list, scorer) {
      if (!q) return [];
      return list.map(function (c) { return [c, scorers[scorer](norm(q), norm(c))]; })
        .sort(function (a, b) { return b[1] - a[1] || (a[0] < b[0] ? -1 : 1); });
    }
  };
})();

if (typeof document !== 'undefined') (function () {
  var names = ['John Smith', 'Smith, Jon', 'Jane Smythe', 'Joan Smithers', 'Jonathan Smith-Reyes', 'Maria Lopez'];
  var q = document.getElementById('q'), s = document.getElementById('s'), out = document.getElementById('out');
  function draw() {
    var rows = FB.rank(q.value, names, s.value);
    out.textContent = '';
    if (!rows.length) { out.textContent = 'Type a name to rank the list.'; return; }
    rows.forEach(function (r) {
      var li = document.createElement('li'), bar = document.createElement('i');
      bar.style.width = r[1] * 100 + '%';
      li.appendChild(bar);
      [r[0], r[1].toFixed(2)].forEach(function (t) { var e = document.createElement('span'); e.textContent = t; li.appendChild(e); });
      out.appendChild(li);
    });
  }
  q.addEventListener('input', draw);
  s.addEventListener('change', draw);
  draw();
})();
if (typeof module !== 'undefined') module.exports = FB;
