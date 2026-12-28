/*
 * SDMind: layout, dragging and locking for the mind map editor (52).
 * A node is {id, parent, text, color, dx, dy, lock, pin}. parent '' is a main branch.
 * dx, dy move a branch and everything on it. pin [x, y] fixes a locked branch end in place,
 * so adding, deleting or dragging other branches does not move it.
 * Main branches run clockwise from the upper right.
 */
(function (root) {
  "use strict";
  var SD = root.SDMind = root.SDMind || {};
  var ROW = 46, GAP = 22, FIRST = 210;

  function kids(nodes, id) { return nodes.filter(function (n) { return (n.parent || '') === id; }); }
  function subtree(nodes, id) {
    var out = [id];
    for (var i = 0; i < out.length; i++) kids(nodes, out[i]).forEach(function (n) { if (out.indexOf(n.id) < 0) out.push(n.id); });
    return out;
  }
  function byId(nodes, id) { return nodes.filter(function (n) { return n.id === id; })[0]; }
  /* the id of the locked branch this node sits on, or '' */
  function lockedBy(nodes, id) {
    var seen = {}, n = byId(nodes, id);
    while (n && !seen[n.id]) { if (n.lock) return n.id; seen[n.id] = 1; n = byId(nodes, n.parent); }
    return '';
  }
  function width(text) { return Math.max(96, Math.round(String(text || '').length * 8) + 50); }

  /* returns {id: {x, y (branch end), sx, sy (branch start), dir, depth, order, color, w}} */
  function layout(nodes, palette) {
    var mains = kids(nodes, ''), out = {}, leaves = {}, used = {};
    function count(n) {
      if (used[n.id]) return 1; used[n.id] = 1;
      var k = kids(nodes, n.id);
      return leaves[n.id] = k.length ? k.reduce(function (s, c) { return s + count(c); }, 0) : 1;
    }
    var total = mains.reduce(function (s, m) { return s + count(m); }, 0);
    /* the first branches go down the right side until it holds half of the leaves */
    var right = [], left = [], run = 0;
    mains.forEach(function (m) { if (!left.length && (run + leaves[m.id] / 2 <= total / 2 || !right.length)) { right.push(m); run += leaves[m.id]; } else left.push(m); });

    function side(list, dir) {
      var h = list.reduce(function (s, m) { return s + leaves[m.id] * ROW + GAP; }, -GAP), top = -h / 2;
      /* clockwise: the right side reads downwards, the left side upwards */
      var order = dir > 0 ? list : list.slice().reverse(), base = {};
      function rows(n, y0) {
        var k = kids(nodes, n.id), y = y0;
        if (dir < 0) k = k.slice().reverse();
        k.forEach(function (c) { rows(c, y); y += leaves[c.id] * ROW; });
        base[n.id] = k.length ? (base[k[0].id] + base[k[k.length - 1].id]) / 2 : y0 + ROW / 2;
      }
      order.forEach(function (m) { rows(m, top); top += leaves[m.id] * ROW + GAP; });
      return base;
    }
    var baseY = side(right, 1), leftY = side(left, -1);
    Object.keys(leftY).forEach(function (k) { baseY[k] = leftY[k]; });

    function place(n, i, sx, sy, dir, depth, color, ox, oy) {
      if (out[n.id]) return;
      var c = n.color || color, w = width(n.text), parentBaseY = depth ? baseY[n.parent] : 0;
      var reach = depth ? w + 40 : Math.max(FIRST, w + 90);
      ox += +n.dx || 0; oy += +n.dy || 0;
      var x = sx + dir * reach + ox, y = depth ? sy + baseY[n.id] - parentBaseY + (+n.dy || 0) : baseY[n.id] + oy;
      if (depth) x = sx + dir * reach + (+n.dx || 0);
      if (n.pin) { x = n.pin[0]; y = n.pin[1]; }
      /* a branch dragged across its parent turns to face the other way */
      var d = x >= sx ? 1 : -1;
      out[n.id] = { x: x, y: y, sx: sx, sy: sy, dir: d, depth: depth, order: i + 1, color: c, w: w };
      kids(nodes, n.id).forEach(function (k, j) { place(k, j, x, y, d, depth + 1, c, 0, 0); });
    }
    mains.forEach(function (m, i) {
      var dir = right.indexOf(m) >= 0 ? 1 : -1;
      place(m, i, 0, 0, dir, 0, palette[i % palette.length], 0, 0);
    });
    return out;
  }

  /* move one branch by (mx, my); locked branches inside it keep their pins */
  function move(nodes, id, mx, my) {
    if (lockedBy(nodes, id)) return null;
    return nodes.map(function (n) { return n.id === id ? Object.assign({}, n, { dx: Math.round((+n.dx || 0) + mx), dy: Math.round((+n.dy || 0) + my) }) : n; });
  }
  function lock(nodes, id, palette) {
    var at = layout(nodes, palette), set = subtree(nodes, id);
    return nodes.map(function (n) {
      if (set.indexOf(n.id) < 0 || !at[n.id]) return n;
      var m = Object.assign({}, n, { pin: [at[n.id].x, at[n.id].y] });
      if (n.id === id) m.lock = true;
      return m;
    });
  }
  /* release the pins and keep every branch where it is */
  function unlock(nodes, id, palette) {
    var at = layout(nodes, palette), set = subtree(nodes, id);
    var out = nodes.map(function (n) {
      if (set.indexOf(n.id) < 0) return n;
      var m = Object.assign({}, n); delete m.pin; delete m.lock; return m;
    });
    /* parents first, so each child is corrected against its final parent */
    set.forEach(function (i) {
      var now = layout(out, palette)[i], was = at[i];
      if (!now || !was) return;
      out = out.map(function (n) { return n.id === i ? Object.assign({}, n, { dx: Math.round((+n.dx || 0) + was.x - now.x), dy: Math.round((+n.dy || 0) + was.y - now.y) }) : n; });
    });
    return out;
  }

  SD.kids = kids; SD.subtree = subtree; SD.lockedBy = lockedBy; SD.layout = layout; SD.move = move; SD.lock = lock; SD.unlock = unlock;
  if (typeof module !== "undefined" && module.exports) module.exports = SD;
})(typeof window !== "undefined" ? window : globalThis);
