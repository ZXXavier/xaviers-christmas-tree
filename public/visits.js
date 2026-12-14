'use strict';
(()=>{
  const key='xavier.visits.off', dialog=document.getElementById('visitPrivacy');
  const toggle=document.getElementById('visitToggle'),state=document.getElementById('visitState');
  const blocked=()=>navigator.globalPrivacyControl===true||navigator.doNotTrack==='1'||window.doNotTrack==='1';
  function disabled(){
    try{return localStorage.getItem(key)==='1'}catch{return true}
  }
  function describe(){
    const off=disabled();
    state.textContent=i18n.text(blocked()?'visitBlocked':off?'visitOff':'visitOn');
    toggle.hidden=blocked();
    toggle.textContent=i18n.text(off?'visitEnable':'visitDisable');
  }
  document.getElementById('visitInfo').onclick=()=>{describe();dialog.showModal()};
  toggle.onclick=()=>{
    try{if(disabled())localStorage.removeItem(key);else localStorage.setItem(key,'1')}catch{}
    describe();
  };
  function record(){
    if(document.visibilityState!=='visible'||document.prerendering)return;
    document.removeEventListener('visibilitychange',record);
    document.removeEventListener('prerenderingchange',record);
    if(location.origin!=='https://christmas.zhangxiaxu.com'||!['/','/index.html'].includes(location.pathname)||blocked()||disabled())return;
    const page=new URLSearchParams(location.search).get('card')==='1'?'card':'tree';
    fetch('/api/visit',{method:'POST',cache:'no-store',credentials:'omit',referrerPolicy:'strict-origin',
      headers:{'Content-Type':'application/json'},body:JSON.stringify({page}),keepalive:true}).catch(()=>{});
  }
  document.addEventListener('visibilitychange',record);
  document.addEventListener('prerenderingchange',record);
  record();
})();
