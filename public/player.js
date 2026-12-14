'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const songs = [
    {file: 'last-christmas', title: 'Last Christmas', artist: 'Taylor Swift'},
    {file: 'all-i-want', title: 'All I Want for Christmas Is You', artist: 'Mariah Carey'},
    {file: 'snowman', title: 'Snowman', artist: 'Sia'}
  ];
  const player = $('music'), media = $('recording'), play = $('play');
  const title = $('trackTitle'), slider = $('position');
  // Pointer type distinguishes a mouse from a tap even on hybrid devices.
  const toggle=$('musicToggle'), details=$('musicDetails');
  let closeTimer, dragging=false, inside=false;
  function expand(open){
    clearTimeout(closeTimer);
    if(open===!details.inert)return;
    details.inert=!open;
    toggle.setAttribute('aria-expanded',String(open));
    i18n.label(toggle,open?'closeMusic':'openMusic');
    if(open)fitTitle();
  }
  function leave(){
    clearTimeout(closeTimer);
    if(!dragging&&!inside)closeTimer=setTimeout(()=>expand(false),230);
  }
  player.addEventListener('pointerenter',e=>{
    if(e.pointerType!=='mouse')return;
    inside=true;expand(true);
  });
  player.addEventListener('pointerleave',e=>{
    if(e.pointerType!=='mouse')return;
    inside=false;leave();
  });
  toggle.addEventListener('click',()=>expand(details.inert));
  toggle.addEventListener('keydown',e=>{
    if(e.key==='ArrowDown'){
      e.preventDefault();expand(true);play.focus({preventScroll:true});
    }
  });
  player.addEventListener('focusout',e=>{
    if(!player.contains(e.relatedTarget)&&!inside)expand(false);
  });
  document.addEventListener('pointerdown',e=>{
    if(!player.contains(e.target))expand(false);
    else if(e.target===slider&&e.pointerType==='mouse')dragging=true;
  },true);
  function releaseSlider(){
    if(dragging){dragging=false;leave()}
  }
  document.addEventListener('pointerup',releaseSlider,true);
  document.addEventListener('pointercancel',releaseSlider,true);
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!details.inert){
      if(player.contains(document.activeElement))toggle.focus({preventScroll:true});
      expand(false);
    }
  });

  let queue = [], cursor = -1, attempt = 0;
  const failed = new Set();
  const arrival = $('arrival'), world = $('world');
  let firstVisit = true;
  function offerCard() {
    firstVisit = false;
    expand(false);
    world.inert = true;
    world.classList.add('sealed');
    arrival.hidden = false;
    window.backdrop?.();
    window.paintChristmasCard?.();
  }
  $('openCard').addEventListener('click', () => {
    // This call must stay in the real click handler, before animation or async work.
    arrival.classList.add('opening');
    resume();
    $('openCard').disabled = true;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    function reveal() {
      arrival.hidden = true;
      world.classList.remove('sealed');
      world.inert = false;
      window.backdrop?.();
      if (!reduce) {
        world.classList.add('unwrapping');
        window.lightTree?.();
        setTimeout(() => world.classList.remove('unwrapping'), 1400);
      }
      $('scene').focus({preventScroll:true});
    }
    if (reduce) reveal();
    else setTimeout(reveal, 810);
  }, {once: true});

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
    const progress = (total ? now / total * 100 : 0) + '%';
    slider.style.setProperty('--played', progress);
    player.style.setProperty('--progress', progress);
    slider.setAttribute('aria-valuetext', clock(now) + ' / ' + clock(total));
    slider.title = clock(now) + ' / ' + clock(total);
    $('elapsed').textContent = clock(now);
  }
  function reflect() {
    const active = !media.paused && !media.ended && !media.error;
    player.classList.toggle('playing', active);
    i18n.label(play, media.error ? 'retry' : active ? 'pause' : 'play');
  }
  function loadSong(song) {
    title.classList.remove('marquee');
    title.textContent = song.title;
    title.parentElement.title = song.title;
    $('artist').textContent = song.artist;
    fitTitle();
    if ('mediaSession' in navigator && 'MediaMetadata' in window) {
      navigator.mediaSession.metadata = new MediaMetadata({title: song.title, artist: song.artist});
    }
    media.src = 'music/' + song.file + '.m4a';
    position();
    if (arrival.hidden || arrival.classList.contains('opening')) start();
  }
  function skipFailed() {
    if (!media.error || failed.has(queue[cursor])) return;
    failed.add(queue[cursor]);
    if (failed.size === songs.length) {
      attempt++;
      reflect();
      window.notice?.('loadError');
      return;
    }
    move(1);
  }
  async function start() {
    const id = ++attempt;
    try {
      await media.play();
    } catch (err) {
      if (id !== attempt) return;
      if (err.name === 'NotAllowedError') {
        media.autoplay = false;
        if (firstVisit) offerCard();
      } else if (media.error) {
        skipFailed();
      } else if (err.name !== 'AbortError') {
        window.notice?.('musicUnavailable');
      }
      reflect();
    }
  }
  function pause() {
    firstVisit = false;
    ++attempt;
    media.autoplay = false;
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
    firstVisit = false;
    window.closePalette?.();
    failed.clear();
    move(step);
  }
  $('previous').onclick = () => change(-1);
  $('next').onclick = () => change(1);
  play.onclick = () => {
    window.closePalette?.();
    if (media.paused || media.error) resume();
    else pause();
  };
  slider.oninput = () => {
    media.currentTime = Number(slider.value);
    position();
  };
  for (const event of ['timeupdate', 'durationchange', 'loadedmetadata']) {
    media.addEventListener(event, position);
  }
  for (const event of ['play', 'pause', 'playing']) media.addEventListener(event, reflect);
  media.addEventListener('playing', () => {
    firstVisit = false;
    failed.clear();
  });
  media.addEventListener('ended', () => move(1));
  media.addEventListener('error', skipFailed);

  if ('mediaSession' in navigator) {
    for (const [action, fn] of Object.entries({
      play: resume, pause, nexttrack: () => change(1), previoustrack: () => change(-1)
    })) {
      try { navigator.mediaSession.setActionHandler(action, fn); } catch {}
    }
  }
  try { media.volume = 0.62; } catch {} // Some phones use only the hardware volume.
  // An explicit preview link lets the sender see the card on autoplay-enabled devices.
  if (new URLSearchParams(location.search).get('card') === '1') {
    media.autoplay = false;
    offerCard();
  }
  move(1);
})();
