/* 주소 뒤 # 값으로 화면 상태를 여는 기능 (스크린샷·바로가기용) */
(function(){
  const h = decodeURIComponent(location.hash.replace(/^#/, ""));
  if(!h) return;
  const parts = h.split("&"); const kv = {};
  parts.forEach(p=>{ const [k,v]=p.split("="); kv[k]=v; });
  if(kv.view){ const b=$('#tabs button[data-v="'+kv.view+'"]'); if(b) b.click(); }
  if(kv.preset && PRESETS[kv.preset]){ const p=PRESETS[kv.preset]; for(const k in p) BALLS[k]={...p[k]}; }
  if(kv.sys){ selectedSys = kv.sys; pathShown = true; }
  renderLayout();
  if(kv.view==="library" && kv.open){ const s=byId(kv.open); if(s) showDetail(s); }
  if(kv.view==="photo" && kv.sample){ $("#samplePhoto").click(); }
  if(kv.view==="practice" && kv.answer){ setTimeout(()=>{ $("#pracA").value = kv.answer; pracCheck(); }, 50); }
})();
