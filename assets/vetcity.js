(() => {
  const english = document.documentElement.lang === 'en';
  const images = [...document.querySelectorAll('article img')];
  const dialog = document.createElement('dialog');
  dialog.className = 'viewer';
  dialog.setAttribute('aria-label', (english ? 'Gallery — ' : 'Макеты — ') + document.querySelector('article h1').textContent);
  dialog.innerHTML = `
    <header>
      <button aria-label="${english ? 'Previous image' : 'Предыдущее изображение'}">←</button>
      <output></output>
      <button aria-label="${english ? 'Next image' : 'Следующее изображение'}">→</button>
      <button aria-label="${english ? 'Zoom out' : 'Уменьшить'}">−</button>
      <button class="fit" aria-label="${english ? 'Fit to window' : 'Вписать в окно'}"></button>
      <button aria-label="${english ? 'Zoom in' : 'Увеличить'}">+</button>
    </header>
    <button class="dismiss" autofocus aria-label="${english ? 'Close' : 'Закрыть'}">×</button>
    <section><img alt=""></section>`;
  document.body.append(dialog);
  const [prev, next, minus, fit, plus, close] = dialog.querySelectorAll('button');
  const frame = dialog.querySelector('section');
  const photo = frame.firstElementChild;
  let current = 0;
  let scale = 1;

  function zoom(value, x = frame.clientWidth / 2, y = frame.clientHeight / 2) {
    const rect = photo.getBoundingClientRect();
    const box = frame.getBoundingClientRect();
    const anchorX = rect.width ? (box.left + x - rect.left) / rect.width : .5;
    const anchorY = rect.height ? (box.top + y - rect.top) / rect.height : .5;
    scale = Math.max(1, Math.min(8, value));
    const source = images[current];
    const ratio = Number(source.getAttribute('width')) / Number(source.getAttribute('height'));
    const width = Math.min(frame.clientWidth, frame.clientHeight * ratio) * scale;
    photo.style.width = width + 'px';
    photo.style.height = width / ratio + 'px';
    frame.scrollLeft = anchorX * width - x;
    frame.scrollTop = anchorY * width / ratio - y;
    photo.style.cursor = scale === 1 ? 'zoom-in' : 'zoom-out';
    fit.textContent = Math.round(scale * 100) + '%';
    minus.disabled = scale === 1;
    plus.disabled = scale === 8;
  }

  function show(index) {
    current = (index + images.length) % images.length;
    const img = images[current];
    dialog.style.setProperty('--ratio', img.getAttribute('width') / img.getAttribute('height'));
    photo.alt = images[current].alt;
    photo.src = img.currentSrc || img.src;
    dialog.querySelector('output').textContent = (current + 1) + ' / ' + images.length;
    if (!dialog.open) dialog.showModal();
    zoom(1);
  }

  images.forEach((img, index) => {
    const open = document.createElement('button');
    open.className = index > 0 && index < (location.pathname.includes('/vetapp/') ? 8 : location.pathname.includes('/scuter/') ? 4 : 0) ? 'vet-open data' : 'vet-open';
    open.setAttribute('aria-label', (english ? 'Expand — ' : 'Увеличить — ') + img.alt);
    open.setAttribute('aria-haspopup', 'dialog');
    const media = img.closest("picture") || img;
    media.before(open);
    open.append(media);
    open.onclick = () => show(index);
  });
  prev.onclick = () => show(current - 1);
  next.onclick = () => show(current + 1);
  close.onclick = () => dialog.close();
  minus.onclick = () => zoom(scale / 2);
  plus.onclick = () => zoom(scale * 2);
  fit.onclick = () => zoom(1);
  photo.onclick = event => {
    const box = frame.getBoundingClientRect();
    zoom(scale === 1 ? 3 : 1, event.clientX - box.left, event.clientY - box.top);
  };
  dialog.onclick = event => {
    if (event.target === dialog) dialog.close();
  };
  frame.onclick = event => {
    if (event.target === frame) dialog.close();
  };
  dialog.onkeydown = event => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const button = {ArrowLeft: prev, ArrowRight: next, '+': plus, '=': plus, '-': minus, '0': fit}[event.key];
    if (button) {
      event.preventDefault();
      button.click();
    }
  };
  window.addEventListener('resize', () => {
    if (dialog.open) zoom(1);
  });
})();
