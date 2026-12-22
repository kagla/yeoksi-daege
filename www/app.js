// 문의를 화면 이동 없이 보낸다. 실패하면 쓴 내용이 그대로 남는다.
(function () {
  var form = document.getElementById('form'), say = document.getElementById('say'), done = document.getElementById('done');
  if (!form || !window.fetch || !window.AbortController) return;
  var button = form.querySelector('button'), label = button.textContent, busy = false;

  // 같은 문의를 다시 눌러도 메일이 두 통 가지 않게 하는 표. 내용을 고치면 새로 만든다.
  function newToken() {
    var bytes = crypto.getRandomValues(new Uint8Array(16));
    form.elements.token.value = Array.from(bytes, function (b) { return b.toString(16).padStart(2, '0'); }).join('');
  }
  newToken();
  form.addEventListener('input', function () { if (!busy) newToken(); });

  function fail(message) {
    say.textContent = message + ' 쓰신 내용은 그대로 있습니다.';
    say.hidden = false;
    say.scrollIntoView({ block: 'nearest' });
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    if (busy) return;
    var body = new FormData(form), stop = new AbortController();
    var timer = setTimeout(function () { stop.abort(); }, 80000);
    busy = true; button.disabled = true; button.textContent = '보내는 중입니다'; say.hidden = true;
    form.querySelectorAll('input,textarea,select').forEach(function (el) { el.disabled = true; });
    fetch(form.getAttribute('action'), { method: 'POST', body: body, headers: { Accept: 'application/json' }, signal: stop.signal })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (data.ok !== true || !data.number) { fail(data.message || '보내지 못했습니다.'); return; }
        document.getElementById('number').textContent = data.number;
        form.reset(); newToken(); form.hidden = true; done.hidden = false; done.focus();
      })
      .catch(function () { fail('접수됐는지 확인하지 못했습니다. 다시 보내기를 눌러주세요. 이미 접수됐다면 두 번 가지 않습니다.'); })
      .finally(function () {
        clearTimeout(timer); busy = false; button.disabled = false; button.textContent = say.hidden ? label : '다시 보내기';
        form.querySelectorAll('input,textarea,select').forEach(function (el) { el.disabled = false; });
      });
  });
  document.getElementById('again').addEventListener('click', function () { done.hidden = true; form.hidden = false; form.elements.name.focus(); });
})();

// 대게 고르기와 3D 항구. 글자를 먼저 보여준 뒤에 3D를 불러오고, 문제가 생기면 사진으로 바꾼다.
(function () {
  var STATE = { steam: '찌는 중입니다', open: '뚜껑을 엽니다', plate: '상에 올리는 중', done: '상에 올렸습니다' }, COUNT = ['한 마리', '두 마리', '세 마리', '네 마리', '다섯 마리', '여섯 마리'];
  // 크기마다 한 사람이 먹는 마릿수. 이 값으로 몇 분이 드시기 좋은지 적는다.
  var EACH = { 1: 1, 2: 0.67, 3: 0.5, 4: 1.5 };
  var root = document.documentElement, $ = function (id) { return document.getElementById(id); };
  var scene = null, want = { kind: 2, count: 3, rice: true }, list = {}, bap = 0, filled = '';

  // 시세표에서 사진 번호가 있는 게의 이름과 값을 읽는다. 첫 화면에는 1번부터 4번까지 쓴다.
  window.refreshPicks = function () {
    list = {}; document.querySelectorAll('#plates article').forEach(function (a) { list[a.dataset.n] = { name: a.querySelector('h3').textContent, price: Number(a.dataset.price) || 0 }; });
    bap = 0; document.querySelectorAll('#side li').forEach(function (l) { var n = Number(l.querySelector('span').textContent.replace(/\D/g, '')); if (n && l.querySelector('b').textContent.trim() === '게딱지밥') bap = n; });
    var on = Object.keys(list).filter(function (n) { return n <= 4 && list[n].price; }).map(Number), box = $('kind4');
    $('pick').hidden = !on.length; if (!on.length) return;
    if (on.indexOf(want.kind) < 0) want.kind = on[0];
    $('rice').hidden = !bap; if (!bap) want.rice = false;
    box.textContent = '';
    on.forEach(function (n) { var b = document.createElement('button'), s = document.createElement('span'), p = document.createElement('b'); b.type = 'button'; b.dataset.kind4 = n; s.textContent = list[n].name; p.textContent = list[n].price.toLocaleString('ko-KR'); b.appendChild(s); b.appendChild(p); box.appendChild(b); });
    draw(); serve(true);
  };
  function won(n) { return n.toLocaleString('ko-KR') + '원'; }
  function name() { return list[want.kind].name + ' ' + COUNT[want.count - 1] + (want.rice ? ', 게딱지밥' : ''); }
  function price() { return (list[want.kind].price + (want.rice ? bap : 0)) * want.count; }
  function serve(first) { if (scene) scene.serve({ kind: want.kind, count: want.count, rice: want.rice }, first); }
  function draw() {
    document.querySelectorAll('#kind4 button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.kind4 === String(want.kind))); });
    $('many').textContent = COUNT[want.count - 1]; $('less').disabled = want.count === 1; $('plus').disabled = want.count === COUNT.length;
    var eat = Math.max(1, Math.round(want.count / EACH[want.kind])); $('advice').textContent = eat === 1 ? '한 분이 드시기 좋습니다' : eat + '명쯤 드시기 좋습니다';
    $('rice').setAttribute('aria-pressed', String(want.rice)); $('what').textContent = name(); $('sum').textContent = '약 ' + won(price());
  }
  $('kind4').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { want.kind = Number(b.dataset.kind4); draw(); serve(); } });
  $('less').addEventListener('click', function () { if (want.count > 1) { want.count--; draw(); serve(); } }); $('plus').addEventListener('click', function () { if (want.count < COUNT.length) { want.count++; draw(); serve(); } });
  $('rice').addEventListener('click', function () { want.rice = !want.rice; draw(); serve(); });
  $('book').addEventListener('click', function () {
    var box = $('form').elements.message, text = name() + ', 약 ' + won(price()) + ' (그날 시세로 확인)\n';
    if (filled && box.value.indexOf(filled) === 0) box.value = box.value.slice(filled.length);
    filled = text; box.value = text + box.value; box.dispatchEvent(new Event('input', { bubbles: true }));
    $('ask').scrollIntoView(); $('form').elements.name.focus({ preventScroll: true });
  });
  $('form').addEventListener('reset', function () { filled = ''; });

  // 대게 철 표에서 이번 달에 표시한다.
  var now = document.querySelector('.months [data-m="' + (new Date().getMonth() + 1) + '"]'); if (now) now.classList.add('here');

  // 드시는 방법을 누르면 양식에 적힌다.
  var kind = $('kind');
  function ways() { document.querySelectorAll('.ways button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.kind === kind.value)); }); }
  $('way').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { kind.value = b.dataset.kind; kind.dispatchEvent(new Event('input', { bubbles: true })); ways(); $('ask').scrollIntoView(); } });
  kind.addEventListener('change', ways);

  function flat() { scene = null; root.classList.remove('d3'); $('state').textContent = '주문받고 찝니다'; }
  window.refreshPicks();
  if (!root.classList.contains('d3')) return;
  function load() {
    var font = document.fonts ? Promise.race([document.fonts.load('400 80px "East Sea Dokdo"', '첫배대게오늘시세'), new Promise(function (ok) { setTimeout(ok, 2500); })]) : Promise.resolve();
    font.catch(function () {}).then(function () { return import('./scene.js'); }).then(function (m) {
      return m.start($('cv'), { sign: $('cv').dataset.sign, still: matchMedia('(prefers-reduced-motion: reduce)').matches, onLost: flat, onState: function (s) { $('state').textContent = STATE[s]; } });
    }).then(function (s) { scene = s; serve(true); $('cv').classList.add('on'); }).catch(flat);
  }
  if (document.readyState === 'complete') load(); else addEventListener('load', load);
})();

// 엑셀 파일이나 구글 시트에 적은 메뉴와 소식을 보여준다. 읽지 못하면 index.html 에 적힌 내용이 그대로 남는다.
(function () {
  if (!window.fetch) return;
  var last = '';
  // 시트에 적힌 글은 태그로 해석하지 않고 글자로만 넣는다.
  function add(parent, tag, text, name) {
    var el = document.createElement(tag);
    if (text) el.textContent = text;
    if (name) el.className = name;
    parent.appendChild(el);
    return el;
  }
  function drawMenu(items) {
    var plates = document.getElementById('plates'), side = document.getElementById('side'), lists = {};
    plates.textContent = side.textContent = '';
    items.forEach(function (item) {
      var number = /^[\d,]+$/.test(item.price) ? Number(item.price.replace(/,/g, '')) : 0, price = item.soldout ? '품절' : number ? number.toLocaleString('ko-KR') : item.price;
      if (item.photo) {
        var one = add(plates, 'article'), img = add(one, 'img'), text = add(one, 'div');
        one.dataset.n = item.photo; one.dataset.price = item.soldout ? 0 : number;
        img.alt = item.name; img.width = 800; img.height = 600; img.loading = 'lazy';
        img.onerror = function () { img.remove(); };
        img.src = 'dae-' + item.photo + '.jpg';
        add(text, 'h3', item.name); add(text, 'p', item.text); add(one, 'b', price);
        return;
      }
      var key = 'g' + item.group;
      if (!lists[key]) { var part = add(side, 'div'); if (item.group) add(part, 'h3', item.group); lists[key] = add(part, 'ul'); }
      var row = add(lists[key], 'li'); add(row, 'b', item.name); add(row, 'small', item.text); add(row, 'span', price);
    });
    window.refreshPicks();
  }
  function drawNews(items) {
    var section = document.getElementById('news'), box = section.querySelector('.two > div'), notice = document.getElementById('notice'), top = null;
    box.textContent = ''; section.hidden = !items.length;
    document.querySelector('header nav a[href="#news"]').hidden = !items.length;
    items.forEach(function (item) {
      var one = add(box, 'details'), head = add(one, 'summary', item.title);
      if (item.date) add(head, 'span', item.date);
      if (item.text) add(one, 'p', item.text);
      if (item.top && !top) top = { title: item.title, one: one };
    });
    notice.hidden = !top;
    if (top) { notice.textContent = top.title; notice.onclick = function () { top.one.open = true; }; }
  }
  function draw(data) {
    var now = JSON.stringify([data.menu, data.news]);
    if (now !== last) { last = now; if (data.menu) drawMenu(data.menu); if (data.news) drawNews(data.news); }
    return data;
  }
  function read(url) { return fetch(url, { cache: 'no-store' }).then(function (r) { return r.json(); }).then(draw); }
  // 읽어 둔 내용을 먼저 보여준다. 구글 시트를 쓰고 1분이 지난 것이면 시트를 다시 읽는다.
  read('content.php').then(function (data) { if (data.more) return read('content.php?refresh=1'); }).catch(function () {});
})();
