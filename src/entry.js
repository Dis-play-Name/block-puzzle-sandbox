function menu(routes) {
  const start = document.querySelector('#startBtn');
  const row = document.createElement('div');
  row.style.display = 'flex';
  row.style.gap = '8px';
  const buttons = routes.slice(1).map((url, i) => {
    const b = document.createElement('button');
    b.className = 'secondary';
    b.type = 'button';
    b.onclick = () => (location.href = url);
    row.append(b);
    return b;
  });
  const note = document.createElement('small');
  note.style.display = 'block';
  note.style.marginTop = '12px';
  function update() {
    const ko = document.documentElement.lang === 'ko';
    note.textContent = ko ? '비공식 팬 모드' : 'Unofficial fan modes';
    buttons.forEach(
      (b, i) => (b.textContent = (ko ? ['무제한', '샌드박스'] : ['Unlimited', 'Sandbox'])[i]),
    );
  }
  start.after(note, row);
  update();
  new MutationObserver(update).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['lang'],
  });
}
