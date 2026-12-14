'use strict';
// English is the default on first visit, regardless of the device locale.
const i18n = (() => {
  const strings = {
    visitLink: ["Privacy · IP & city", "隐私 · IP 与城市"],
    visitTitle: ["Visitor privacy", "访问隐私"],
    visitData: ["For traffic statistics, the site owner can see your IP address, approximate city and region, device type, time and entry page for 7 days. Cloudflare estimates your city from your network. No GPS is used.", "站主为统计访问量，可查看近 7 天的 IP 地址、估算城市和地区、设备类型、时间及入口页面。城市由 Cloudflare 根据网络估算，不使用 GPS。"],
    visitDetails: ["Visit details are cleared on the next visit or dashboard update after 7 days. The total count remains. Separately, when you post a public wish, even anonymously or with visit logging off, the owner can see the posting IP and estimated city until the wish is removed. Private wishes stay on your device.", "访问明细满 7 天后在下一次访问或后台更新时清理，保留累计次数。公开许愿时，即使匿名或关闭访问统计，站主仍可查看随心愿保存的发布 IP 和估算城市，直至心愿撤回或删除。私密心愿只留在本机。"],
    visitOn: ["Visit logging is on. Changes apply to future visits in this browser.", "访问统计已开启。更改对本浏览器之后的访问生效。"],
    visitOff: ["Visit logging is off for this browser.", "本浏览器已关闭访问统计。"],
    visitBlocked: ["Your browser’s privacy settings have disabled visit logging.", "浏览器的隐私设置已关闭访问统计。"],
    visitDisable: ["Turn off visit logging", "关闭访问统计"],
    visitEnable: ["Turn on visit logging", "开启访问统计"],
    wishMode: ["Wish options", "许愿选项"],
    privateTab: ["Private", "仅自己"],
    shareTab: ["Share", "公开挂上"],
    readTab: ["Read wishes", "读心愿"],
    publicTotal: ["Total public wishes", "公开心愿总数"],
    publicIntro: ["What would you like to share?", "写一句想让大家看到的心愿"],
    signature: ["Nickname (optional)", "昵称（选填）"],
    anonymous: ["Anonymous", "匿名"],
    publicInfo: ["Your wish and nickname go public immediately. Only the owner can see the IP and estimated city saved with your wish until it’s removed, even if you post anonymously. Withdraw here before clearing site data.", "心愿和昵称会立即公开。即使匿名，发布 IP 和估算城市也会随心愿保存，仅站主可见，撤回或删除时一并清除。请在清除网站数据前用本浏览器撤回。"],
    publish: ["Post publicly", "公开挂到树上"],
    yours: ["Your public wish", "你公开挂上的心愿"],
    withdraw: ["Withdraw wish", "撤回公开心愿"],
    sure: ["Remove this wish for everyone?", "确定要从大家的树上撤回这条心愿吗？"],
    keep: ["Keep", "保留"],
    yesRemove: ["Yes, withdraw", "确认撤回"],
    noWishes: ["No public wishes yet. Be the first to hang one.", "还没有公开心愿，来挂上第一封吧。"],
    newer: ["Newer wish", "上一封心愿"],
    older: ["Older wish", "下一封心愿"],
    fromTree: ["From the tree", "来自许愿树"],
    toShare: ["Share a wish", "我也要许愿"],
    publicDone: ["Your wish is on the tree for everyone to read.", "已挂上信封，大家都能读到你的心愿了"],
    withdrawn: ["Your public wish has been withdrawn.", "你的公开心愿已撤回"],
    checking: ["Loading wishes…", "正在读取心愿……"],
    retryPublic: ["Try again", "重新加载"],
    posting: ["Hanging your wish…", "正在挂上心愿……"],
    removing: ["Withdrawing your wish…", "正在撤回心愿……"],
    slow: ["Please wait a little before posting again.", "请稍后再试。同一网络每 30 秒最多 1 条，10 分钟最多 5 条。"],
    invalid: ["Please enter a wish of up to 60 characters.", "请输入不超过 60 个字符的心愿。"],
    filtered: ["Please remove links, contact details and repeated characters.", "请去掉网址、联系方式或大量重复字符。"],
    offline: ["Couldn’t reach the tree. Please try again.", "暂时无法连接许愿树，请稍后重试。"],
    storage: ["Allow site storage to keep your withdrawal key, or make a private wish.", "浏览器需要保存撤回凭证，请允许网站存储，或选择仅自己可见。"],
    already: ["You already have a public wish. Withdraw it before posting a new one.", "你已挂过一条公开心愿，撤回后可以重新发布。"],
    readLetters: ["Read wishes", "读心愿"],
    missing: ["This wish is no longer on the tree.", "这条心愿已不在树上。"],
    greeting: ["Merry Christmas", "圣诞快乐"],
    greetingCard: ["Merry Christmas · Xavier", "圣诞快乐 · Xavier"],
    tree: ["Interactive Christmas tree. Drag or use the arrow keys to rotate. Pinch or scroll to zoom. Tap the star for fireworks.", "互动圣诞树。拖动或按左右键旋转，双指、滚轮或加减键缩放，轻触树枝点亮灯光，轻触树顶星星让星光绽放。"],
    openMusic: ["Show music player", "展开音乐播放器"],
    closeMusic: ["Hide music player", "收起音乐播放器"],
    music: ["Christmas music on shuffle", "圣诞音乐 · 随机播放"],
    seek: ["Song position", "歌曲进度"],
    prev: ["Previous track", "上一首"],
    play: ["Play music", "播放音乐"],
    next: ["Next track", "下一首"],
    settings: ["Scene controls", "场景设置"],
    snowOff: ["Turn off snow", "关闭飘雪"],
    full: ["Full screen", "全屏欣赏"],
    actions: ["Tree activities", "圣诞树互动"],
    palette: ["Choose a color theme", "选择灯光主题"],
    unwrap: ["Open the card, play music and light up the tree", "拆开贺卡，播放音乐并点亮圣诞树"],
    close: ["Close", "关闭"],
    picture: ["Christmas photo", "圣诞留影"],
    rotate: ["Drag to rotate", "拖动旋转"],
    zoom: ["Scroll to zoom", "滚轮缩放"],
    touch: ["Tap to light up", "轻触点亮"],
    theme: ["Themes", "换装"],
    spark: ["Fireworks", "绽放"],
    wish: ["Wish", "许愿"],
    photo: ["Photo", "拍照"],
    open: ["Open card", "拆开贺卡"],
    wishTitle: ["A Christmas Wish", "圣诞星愿"],
    write: ["Write a wish to hang on the tree.", "写下心愿，把它挂在圣诞树上。"],
    hang: ["Hang my wish", "挂上心愿"],
    privacy: ["Your wish stays in this browser.", "心愿仅保存在此浏览器中"],
    remove: ["Remove", "摘下"],
    edit: ["Edit wish", "改写心愿"],
    retake: ["Retake", "重拍"],
    save: ["Save photo", "保存照片"],
    saveTouch: ["You can also press and hold the photo to save it.", "也可以长按照片保存到相册"],
    title: ["Xavier’s Christmas Tree", "Xavier 的圣诞树"],
    pause: ["Pause music", "暂停音乐"],
    retry: ["Retry playback", "重新播放"],
    musicUnavailable: ["Music is unavailable right now.", "音乐暂时无法播放"],
    loadError: ["Couldn’t load the music.", "音乐加载失败"],
    snowOn: ["Turn on snow", "开启飘雪"],
    exit: ["Exit full screen", "退出全屏"],
    pinch: ["Pinch to zoom", "双指缩放"],
    ruby: ["Cranberry", "鎏金红"],
    ice: ["Frost", "冰雪蓝"],
    rose: ["Rose", "玫瑰粉"],
    northern: ["Aurora", "极光紫"],
    letter: ["This Christmas, I wish…", "这个圣诞，我希望……"],
    needWish: ["Please write a wish.", "请写下你的心愿"],
    temporary: ["Your wish is only visible until you close this page.", "本次心愿仅在页面打开期间可见"],
    saved: ["Tap the heart to read your wish.", "轻触树上的爱心，重温心愿"],
    once: ["Your wish will stay until you close this page.", "心愿已挂上，仅在本次打开时保留"],
    gone: ["Wish removed.", "已摘下心愿"],
    alt: ["My Christmas tree", "我的圣诞树照片"],
    saveMouse: ["You can also right-click the photo to save it.", "也可以右键点击照片，选择“图片另存为”"],
    gift0: ["Sweet dreams tonight. A surprise tomorrow.", "愿你今夜好梦，明早有惊喜"],
    gift1: ["May every snowfall bring good news.", "愿每一场雪，都带来好消息"],
    gift2: ["May the ones you miss find their way home.", "愿你想见的人，刚好也想见你"],
    gift3: ["Here’s to a bright new year.", "愿你新的一年，自由又闪亮"],
    gift4: ["Merry Christmas! May the world be kind to you.", "圣诞快乐，愿你被温柔以待"],
  };
  const pref = 'xavier.christmas.language';
  let chinese = false;
  try { chinese = localStorage.getItem(pref) === 'zh'; } catch {}
  const text = key => strings[key]?.[chinese ? 1 : 0] ?? key;
  let wishTotal;
  function setWishTotal(total) {
    if (!Number.isSafeInteger(total) || total < 0) return;
    wishTotal = total;
    const number = total.toLocaleString(chinese ? 'zh-CN' : 'en-US');
    const description = text('publicTotal') + ' ' + number;
    document.querySelectorAll('.wish-total').forEach(badge => {
      badge.textContent = number;
      badge.hidden = false;
      const button = badge.parentElement;
      button.classList.toggle('long-total', total >= 1000);
      button.title = description;
      button.setAttribute('aria-label', text('readTab') + ', ' + description);
    });
  }
  const label = (el, key) => {
    el.dataset.label = key;
    el.setAttribute('aria-label', text(key));
    if (el.hasAttribute('title')) el.title = text(key);
  };
  const touch = navigator.maxTouchPoints > 0 || matchMedia('(pointer:coarse)').matches;
  document.querySelector('#scaleHint span').dataset.text = touch ? 'pinch' : 'zoom';
  document.querySelector('#saveHint span').dataset.text = touch ? 'saveTouch' : 'saveMouse';
  function refresh() {
    document.documentElement.lang = chinese ? 'zh-CN' : 'en';
    document.title = text('title');
    document.getElementById('world').setAttribute('aria-label', document.title);
    document.querySelectorAll('[data-text]').forEach(el => { el.textContent = text(el.dataset.text); });
    document.querySelectorAll('[data-label]').forEach(el => label(el, el.dataset.label));
    setWishTotal(wishTotal);
    document.getElementById('card').alt = text('alt');
    const letter = document.getElementById('letter');
    letter.placeholder = text('letter');
    document.getElementById('publicLetter').placeholder=text('letter');
    document.getElementById('nickname').placeholder=text('anonymous');
    if (letter.validity.customError) letter.setCustomValidity(text('needWish'));
    document.querySelectorAll('.lang-switch').forEach(btn => {
      btn.lang = chinese ? 'en' : 'zh-CN';
      btn.querySelector('span').textContent = chinese ? 'EN' : '中文';
      btn.title = chinese ? 'Switch to English' : '切换至中文';
      btn.setAttribute('aria-label', btn.title);
    });
  }
  document.querySelectorAll('.lang-switch').forEach(btn => btn.onclick = () => {
    chinese = !chinese;
    try { localStorage.setItem(pref, chinese ? 'zh' : 'en'); } catch {}
    refresh();
    window.resize?.();
  });
  refresh();
  return { text, label, setWishTotal };
})();
