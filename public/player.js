'use strict';
(() => {
  const songs = [
    {file: 'last-christmas', title: 'Last Christmas', artist: 'Taylor Swift', label: '#9f293b'},
    {file: 'all-i-want', title: 'All I Want for Christmas Is You', artist: 'Mariah Carey', label: '#176650'},
    {file: 'snowman', title: 'Snowman', artist: 'Sia', label: '#37659b'}
  ];
  const player = $('music'), media = $('recording'), play = $('play');
  const title = $('trackTitle'), slider = $('position');
  let queue = [], cursor = -1, attempt = 0, needsTap = false;
  const failed = new Set();
  const tapHint = '轻触页面，播放圣诞音乐';

  // Randomize complete rounds. Never start a round with the last track of the previous one.
  function round(last) {
    const list = songs.slice();
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    if (list.length > 1 && list[0] === last) {
      const j = 1 + Math.floor(Math.random() * (list.length - 1));
      [list[0], list[j]] = [list[j], list[0]];
    }
    return list;
  }
  function advance(step) {
    if (cursor + step >= queue.length) {
      queue.push(...round(queue[cursor]));
      if (queue.length > songs.length * 3) {
        queue.splice(0, songs.length);
        cursor -= songs.length;
      }
    } else if (cursor + step < 0) {
      queue.unshift(...round(queue[0]).reverse());
      cursor += songs.length;
    }
    cursor += step;
  }
  function move(step) {
    do { advance(step); } while (failed.has(queue[cursor]));
    loadSong(queue[cursor]);
  }
  function fitTitle() {
    const overflow = title.offsetWidth - title.parentElement.clientWidth;
    title.style.setProperty('--scroll', -Math.max(0, overflow) + 'px');
    title.classList.toggle('marquee', overflow > 1);
  }
  new ResizeObserver(fitTitle).observe(title.parentElement);

  function clock(seconds) {
    const s = Math.floor(seconds);
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }
  function position() {
    const total = Number.isFinite(media.duration) ? media.duration : 0;
    const now = Math.min(media.currentTime || 0, total);
    slider.disabled = !total;
    slider.max = total || 1;
    slider.value = now;
    slider.style.setProperty('--played', (total ? now / total * 100 : 0) + '%');
    slider.setAttribute('aria-valuetext', clock(now) + ' / ' + clock(total));
    slider.title = clock(now) + ' / ' + clock(total);
    $('elapsed').textContent = clock(now);
  }
  function reflect() {
    const active = !media.paused && !media.ended && !media.error;
    player.classList.toggle('playing', active);
    play.title = media.error ? '重新播放' : active ? '暂停音乐' : '播放音乐';
    play.setAttribute('aria-label', play.title);
  }
  function loadSong(song) {
    title.classList.remove('marquee');
    title.textContent = song.title;
    title.parentElement.title = song.title;
    $('artist').textContent = song.artist;
    player.style.setProperty('--label', song.label);
    fitTitle();
    if ('mediaSession' in navigator && 'MediaMetadata' in window) {
      navigator.mediaSession.metadata = new MediaMetadata({title: song.title, artist: song.artist});
    }
    media.src = 'music/' + song.file + '.m4a';
    position();
    start();
  }
  function skipFailed() {
    if (!media.error || failed.has(queue[cursor])) return;
    failed.add(queue[cursor]);
    if (failed.size === songs.length) {
      attempt++;
      needsTap = false;
      reflect();
      notice('音乐加载失败，轻点播放重试');
      return;
    }
    move(1);
  }
  async function start() {
    const id = ++attempt;
    if (needsTap && $('note').textContent === tapHint) {
      $('note').classList.remove('show');
      if (!cue && $('colors').hidden) $('hint').classList.remove('hidden');
    }
    needsTap = false;
    try {
      await media.play();
    } catch (err) {
      if (id !== attempt) return;
      if (err.name === 'NotAllowedError') {
        needsTap = true;
        notice(tapHint);
      } else if (media.error) {
        skipFailed();
      } else if (err.name !== 'AbortError') {
        notice('轻点播放，重试音乐');
      }
      reflect();
    }
  }
  function pause() {
    ++attempt;
    needsTap = false;
    media.pause();
    reflect();
  }
  function resume() {
    if (media.error) {
      failed.clear();
      loadSong(queue[cursor]);
    } else start();
  }
  function change(step) {
    closePalette();
    failed.clear();
    move(step);
  }
  $('previous').onclick = () => change(-1);
  $('next').onclick = () => change(1);
  play.onclick = () => {
    closePalette();
    if (media.paused || media.error) resume();
    else pause();
  };
  slider.oninput = () => {
    media.currentTime = Number(slider.value);
    if (needsTap) start();
    position();
  };
  for (const event of ['timeupdate', 'durationchange', 'loadedmetadata']) {
    media.addEventListener(event, position);
  }
  for (const event of ['play', 'pause', 'playing']) media.addEventListener(event, reflect);
  media.addEventListener('playing', () => { failed.clear(); needsTap = false; });
  media.addEventListener('ended', () => move(1));
  media.addEventListener('error', skipFailed);

  // Retry only a blocked autoplay attempt, never a deliberate pause.
  function unlock(event) {
    if (!needsTap || event.target.closest('#music button, #music input')) return;
    if (event.type === 'keydown' && !['Enter', ' '].includes(event.key)) return;
    if (event.type === 'pointerup' && event.button !== 0) return;
    start();
  }
  for (const event of ['pointerup', 'click', 'keydown']) document.addEventListener(event, unlock, true);
  if ('mediaSession' in navigator) {
    for (const [action, fn] of Object.entries({
      play: resume, pause, nexttrack: () => change(1), previoustrack: () => change(-1)
    })) {
      try { navigator.mediaSession.setActionHandler(action, fn); } catch {}
    }
  }
  try { media.volume = 0.62; } catch {} // Some phones use only the hardware volume.
  move(1);
})();
