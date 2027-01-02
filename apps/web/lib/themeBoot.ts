export const WEB_THEME_BOOT_SCRIPT = `(function(){try{
  var raw = localStorage.getItem('ae-web-theme-colors');
  if (!raw) return;
  var c = JSON.parse(raw);
  if (!c || !c.bg || !c.ink || !c.accent) return;
  var r = document.documentElement;
  function lum(color){
    var hex = String(color || '').trim().replace(/^#/, '');
    if (!/^[0-9a-fA-F]{3}([0-9a-fA-F]{3})?$/.test(hex)) return null;
    if (hex.length === 3) hex = hex.split('').map(function(ch){ return ch + ch; }).join('');
    var n = parseInt(hex, 16);
    var red = ((n >> 16) & 255) / 255;
    var green = ((n >> 8) & 255) / 255;
    var blue = (n & 255) / 255;
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  }
  if (c.bg) { r.style.setProperty('--background', c.bg); r.style.backgroundColor = c.bg; }
  if (c.surface) { r.style.setProperty('--card', c.surface); r.style.setProperty('--popover', c.surface); }
  if (c.ink) { r.style.setProperty('--foreground', c.ink); r.style.setProperty('--card-foreground', c.ink); r.style.setProperty('--popover-foreground', c.ink); r.style.color = c.ink; }
  if (c.muted) r.style.setProperty('--muted-foreground', c.muted);
  if (c.border) { r.style.setProperty('--border', c.border); r.style.setProperty('--input', c.border); }
  if (c.accent) {
    r.style.setProperty('--primary', c.accent);
    r.style.setProperty('--ring', c.accent);
    var accentLum = lum(c.accent);
    r.style.setProperty('--primary-foreground', accentLum !== null && accentLum < 0.42 ? '#ffffff' : '#09090b');
  }
  var bgLum = lum(c.bg);
  var light = bgLum !== null && bgLum > 0.42;
  r.classList.toggle('dark', !light);
  r.style.colorScheme = light ? 'light' : 'dark';
  var href = '/favicon.ico';
  var type = 'image/x-icon';
  var head = document.head;
  if (!head) return;
  var links = head.querySelectorAll('link[rel="icon"],link[rel="shortcut icon"],link[rel="apple-touch-icon"]');
  if (!links.length) {
    ['icon','shortcut icon','apple-touch-icon'].forEach(function(rel){
      var link = document.createElement('link');
      link.rel = rel;
      head.appendChild(link);
    });
    links = head.querySelectorAll('link[rel="icon"],link[rel="shortcut icon"],link[rel="apple-touch-icon"]');
  }
  for (var i = 0; i < links.length; i++) {
    links[i].setAttribute('type', type);
    links[i].setAttribute('href', href);
    links[i].setAttribute('data-dynamic-theme', 'true');
  }
}catch(e){}})();`;
