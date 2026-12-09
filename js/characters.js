/* ตัวละครการ์ตูน 3 มิติแบบนุ่มนวล วาดด้วย SVG (ออกแบบใหม่ทั้งหมด)
   charSVG({ kind, expr, size })
   kind: boy | girl | grandma | cust1..cust6
   expr: happy | smile | worried | wow | sad | think */
(function (root) {
  'use strict';
  var uid = 0;

  var PRESETS = {
    boy: { skin: '#f3c9a5', skinDark: '#d99b74', hair: '#2b1d16', hairHi: '#5b4030', style: 'spiky', shirt: '#ff6f91', apron: '#ffffff', eye: '#4a2f1f' },
    girl: { skin: '#f6d0b1', skinDark: '#dfa57e', hair: '#3a2418', hairHi: '#6e4a35', style: 'pigtails', shirt: '#ff8fab', apron: '#fff6d6', eye: '#3d2416', bow: '#ff4f81' },
    grandma: { skin: '#efc6a6', skinDark: '#cf9a76', hair: '#d9d9e3', hairHi: '#ffffff', style: 'bun', shirt: '#8e7dd8', apron: '#ffe7a3', eye: '#3b2a22', glasses: true },
    cust1: { skin: '#e9b48f', skinDark: '#c98a64', hair: '#1f1f2e', hairHi: '#444466', style: 'short', shirt: '#4fc3f7', eye: '#2c1d14' },
    cust2: { skin: '#f7d6bd', skinDark: '#e0ad8a', hair: '#8a4b2a', hairHi: '#b9744d', style: 'bob', shirt: '#ffd54f', eye: '#3b2416' },
    cust3: { skin: '#c98d68', skinDark: '#a46a4a', hair: '#141414', hairHi: '#3a3a3a', style: 'spiky', shirt: '#81c784', eye: '#20140e' },
    cust4: { skin: '#f1c7a2', skinDark: '#d39c76', hair: '#5a3b8c', hairHi: '#8b6bc0', style: 'pigtails', shirt: '#f48fb1', eye: '#2e1f40', bow: '#7e57c2' },
    cust5: { skin: '#deae88', skinDark: '#bd8763', hair: '#9e9e9e', hairHi: '#d0d0d0', style: 'short', shirt: '#a1887f', eye: '#33241a', glasses: true },
    cust6: { skin: '#f8dcc4', skinDark: '#e3b391', hair: '#e0a84f', hairHi: '#f5cf86', style: 'bob', shirt: '#9575cd', eye: '#4a3020' }
  };

  function mouth(expr) {
    switch (expr) {
      case 'happy': return '<path d="M84 128 Q100 150 116 128 Q100 136 84 128 Z" fill="#7a2a2a"/><path d="M90 136 Q100 144 110 136 Q100 139 90 136Z" fill="#ff8a8a"/>';
      case 'wow': return '<ellipse cx="100" cy="134" rx="8" ry="10" fill="#7a2a2a"/><ellipse cx="100" cy="139" rx="5" ry="4" fill="#ff8a8a"/>';
      case 'worried': return '<path d="M88 136 Q94 130 100 134 Q106 138 112 132" stroke="#7a2a2a" stroke-width="3.5" fill="none" stroke-linecap="round"/>';
      case 'sad': return '<path d="M88 138 Q100 126 112 138" stroke="#7a2a2a" stroke-width="3.5" fill="none" stroke-linecap="round"/>';
      case 'think': return '<path d="M92 134 L110 131" stroke="#7a2a2a" stroke-width="3.5" fill="none" stroke-linecap="round"/>';
      default: return '<path d="M86 128 Q100 142 114 128" stroke="#7a2a2a" stroke-width="3.5" fill="none" stroke-linecap="round"/>';
    }
  }
  function brows(expr, c) {
    var l, r;
    if (expr === 'worried' || expr === 'sad') { l = 'M66 80 Q76 72 86 78'; r = 'M114 78 Q124 72 134 80'; }
    else if (expr === 'wow') { l = 'M66 72 Q76 64 86 70'; r = 'M114 70 Q124 64 134 72'; }
    else if (expr === 'think') { l = 'M66 78 Q76 74 86 78'; r = 'M114 72 Q124 68 134 74'; }
    else { l = 'M66 78 Q76 72 86 76'; r = 'M114 76 Q124 72 134 78'; }
    return '<path d="' + l + '" stroke="' + c + '" stroke-width="5" fill="none" stroke-linecap="round"/><path d="' + r + '" stroke="' + c + '" stroke-width="5" fill="none" stroke-linecap="round"/>';
  }
  function eye(cx, cy, p, id, expr) {
    var ry = expr === 'happy' ? 12 : 15;
    if (expr === 'happy') {
      return '<path d="' + 'M' + (cx - 11) + ' ' + (cy + 2) + ' Q' + cx + ' ' + (cy - 12) + ' ' + (cx + 11) + ' ' + (cy + 2) + '" stroke="' + p.eye + '" stroke-width="5" fill="none" stroke-linecap="round"/>';
    }
    return '<ellipse cx="' + cx + '" cy="' + cy + '" rx="12" ry="' + ry + '" fill="#fff"/>' +
      '<ellipse cx="' + cx + '" cy="' + (cy + 2) + '" rx="8.5" ry="' + (ry - 4) + '" fill="url(#' + id + 'iris)"/>' +
      '<ellipse cx="' + cx + '" cy="' + (cy + 3) + '" rx="4.5" ry="5.5" fill="#120a06"/>' +
      '<circle cx="' + (cx - 3.5) + '" cy="' + (cy - 3) + '" r="3.4" fill="#fff"/>' +
      '<circle cx="' + (cx + 3.5) + '" cy="' + (cy + 5) + '" r="1.6" fill="#fff" opacity=".85"/>';
  }

  function hairBack(p, id) {
    var g = 'url(#' + id + 'hair)';
    if (p.style === 'bob') return '<path d="M38 100 Q34 40 100 30 Q166 40 162 100 L160 140 Q150 150 140 138 L60 138 Q50 150 40 140 Z" fill="' + g + '"/>';
    if (p.style === 'pigtails') return '<ellipse cx="36" cy="112" rx="16" ry="26" fill="' + g + '"/><ellipse cx="164" cy="112" rx="16" ry="26" fill="' + g + '"/>' +
      '<circle cx="44" cy="88" r="7" fill="' + (p.bow || '#ff4f81') + '"/><circle cx="156" cy="88" r="7" fill="' + (p.bow || '#ff4f81') + '"/>';
    if (p.style === 'bun') return '<circle cx="100" cy="30" r="22" fill="' + g + '"/><ellipse cx="94" cy="24" rx="8" ry="5" fill="#fff" opacity=".5"/>';
    return '';
  }
  function hairFront(p, id) {
    var g = 'url(#' + id + 'hair)';
    switch (p.style) {
      case 'spiky': return '<path d="M40 92 Q36 44 70 34 L74 22 L88 32 L98 16 L108 32 L122 22 L126 36 Q164 46 160 92 Q150 66 128 62 Q112 70 100 58 Q86 70 70 62 Q52 66 40 92Z" fill="' + g + '"/>';
      case 'pigtails': return '<path d="M40 96 Q38 38 100 34 Q162 38 160 96 Q150 64 120 58 Q104 74 86 60 Q60 62 40 96Z" fill="' + g + '"/>';
      case 'bob': return '<path d="M40 100 Q40 40 100 36 Q160 40 160 100 Q152 70 132 64 Q116 76 100 62 Q84 76 68 64 Q48 70 40 100Z" fill="' + g + '"/>';
      case 'bun': return '<path d="M42 92 Q42 46 100 44 Q158 46 158 92 Q148 70 126 64 Q100 74 74 64 Q52 70 42 92Z" fill="' + g + '"/>';
      default: return '<path d="M42 90 Q40 42 100 38 Q160 42 158 90 Q146 64 120 60 Q100 66 80 60 Q54 64 42 90Z" fill="' + g + '"/>';
    }
  }

  function charSVG(opt) {
    opt = opt || {};
    var p = PRESETS[opt.kind] || PRESETS.boy;
    var expr = opt.expr || 'smile';
    var id = 'c' + (++uid) + '_';
    var size = opt.size || 120;
    var full = opt.full !== false;
    var vb = full ? '0 0 200 250' : '0 0 200 190';
    var h = full ? size * 1.25 : size * 0.95;
    var s = '<svg class="char ' + (opt.cls || '') + '" viewBox="' + vb + '" width="' + size + '" height="' + h + '" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '<defs>' +
      '<radialGradient id="' + id + 'skin" cx="38%" cy="32%" r="75%"><stop offset="0" stop-color="#fff3e6"/><stop offset=".35" stop-color="' + p.skin + '"/><stop offset="1" stop-color="' + p.skinDark + '"/></radialGradient>' +
      '<radialGradient id="' + id + 'iris" cx="45%" cy="35%" r="70%"><stop offset="0" stop-color="#c58b5a"/><stop offset="1" stop-color="' + p.eye + '"/></radialGradient>' +
      '<linearGradient id="' + id + 'hair" x1="0" y1="0" x2="0.3" y2="1"><stop offset="0" stop-color="' + p.hairHi + '"/><stop offset=".55" stop-color="' + p.hair + '"/><stop offset="1" stop-color="' + p.hair + '"/></linearGradient>' +
      '<radialGradient id="' + id + 'shirt" cx="40%" cy="25%" r="85%"><stop offset="0" stop-color="#ffffff" stop-opacity=".55"/><stop offset=".3" stop-color="' + p.shirt + '"/><stop offset="1" stop-color="' + p.shirt + '" stop-opacity="1"/></radialGradient>' +
      '<radialGradient id="' + id + 'shadow"><stop offset="0" stop-color="#000" stop-opacity=".28"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>' +
      '</defs>';
    if (full) s += '<ellipse cx="100" cy="240" rx="62" ry="9" fill="url(#' + id + 'shadow)"/>';
    s += '<g class="bob">';
    if (full) {
      s += '<path d="M48 250 Q46 178 100 172 Q154 178 152 250 Z" fill="url(#' + id + 'shirt)"/>' +
        '<path d="M48 250 Q46 178 100 172 Q154 178 152 250 Z" fill="none" stroke="#000" stroke-opacity=".08" stroke-width="2"/>';
      if (p.apron) s += '<path d="M72 250 L74 196 Q100 204 126 196 L128 250 Z" fill="' + p.apron + '" opacity=".95"/><path d="M88 214 h24" stroke="#ff6f91" stroke-width="4" stroke-linecap="round"/>';
      s += '<ellipse cx="46" cy="222" rx="13" ry="22" fill="url(#' + id + 'shirt)" transform="rotate(14 46 222)"/>' +
        '<ellipse cx="154" cy="222" rx="13" ry="22" fill="url(#' + id + 'shirt)" transform="rotate(-14 154 222)"/>' +
        '<circle cx="42" cy="242" r="10" fill="url(#' + id + 'skin)"/><circle cx="158" cy="242" r="10" fill="url(#' + id + 'skin)"/>' +
        '<rect x="88" y="160" width="24" height="18" rx="8" fill="' + p.skinDark + '"/>';
    }
    s += hairBack(p, id) +
      '<ellipse cx="38" cy="104" rx="11" ry="15" fill="' + p.skinDark + '"/><ellipse cx="162" cy="104" rx="11" ry="15" fill="' + p.skinDark + '"/>' +
      '<ellipse cx="100" cy="102" rx="62" ry="64" fill="url(#' + id + 'skin)"/>' +
      '<ellipse cx="72" cy="122" rx="12" ry="7" fill="#ff7d7d" opacity=".35"/><ellipse cx="128" cy="122" rx="12" ry="7" fill="#ff7d7d" opacity=".35"/>' +
      eye(78, 100, p, id, expr) + eye(122, 100, p, id, expr) +
      brows(expr, p.style === 'bun' ? '#9a9aa8' : p.hair) +
      '<ellipse cx="100" cy="116" rx="6" ry="4.5" fill="' + p.skinDark + '" opacity=".8"/><ellipse cx="98" cy="114.5" rx="2.2" ry="1.4" fill="#fff" opacity=".7"/>' +
      mouth(expr) + hairFront(p, id);
    if (p.glasses) s += '<g fill="none" stroke="#5b4a3a" stroke-width="3"><circle cx="78" cy="100" r="17"/><circle cx="122" cy="100" r="17"/><path d="M95 100 h10"/></g>';
    s += '<ellipse cx="74" cy="66" rx="16" ry="7" fill="#fff" opacity=".18" transform="rotate(-20 74 66)"/>';
    s += '</g></svg>';
    return s;
  }

  root.charSVG = charSVG;
  root.CHAR_PRESETS = PRESETS;
})(this);
