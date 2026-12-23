/* ===== 화면 그리기 ===== */
function drawNumbers(ctx, nums, flip){
  if(!nums) return;
  const put=(x,y,t,dx,dy)=>{ const q = flip? flip.back({x,y}) : {x,y};
    let px=PX(q.x), py=PY(q.y);
    // 레일 바깥쪽으로
    const ddx = q.x===0? -1 : q.x===8? 1 : 0; const ddy = q.y===0? 1 : q.y===4? -1 : 0;
    px += ddx*62; py += ddy*62;
    if(ddy!==0) py += ddy*0; 
    ctx.font="700 19px Pretendard, sans-serif"; ctx.textAlign="center"; ctx.textBaseline="middle";
    ctx.fillStyle="#ffe9ad"; ctx.shadowColor="rgba(255,210,100,.7)"; ctx.shadowBlur=6; ctx.fillText(t, px, py); ctx.shadowBlur=0; };
  nums.bottom.forEach(n=>put(n.x,0,n.t)); nums.top.forEach(n=>put(n.x,4,n.t)); nums.right.forEach(n=>put(8,n.y,n.t));
}
function drawScene(cv, B, e, skipBalls){
  const ctx = cv.getContext("2d"); ctx.clearRect(0,0,TW,TH);
  drawTableBase(ctx);
  const shown = (cv && cv.id==="table2") ? photoPathShown : pathShown;
  if(e && e.ok && shown && !placingBalls){
    drawNumbers(ctx, e.numbers, e.flip);
    // 경로
    ctx.save(); ctx.lineJoin="round"; ctx.lineCap="round";
    const pts = e.path.map(p=>[PX(p.x),PY(p.y)]);
    ctx.shadowColor="rgba(255,226,122,.9)"; ctx.shadowBlur=14;
    ctx.strokeStyle="#ffe27a"; ctx.lineWidth=2; ctx.setLineDash([]);
    ctx.beginPath(); pts.forEach((p,i)=> i? ctx.lineTo(p[0],p[1]) : ctx.moveTo(p[0],p[1])); ctx.stroke();
    ctx.shadowBlur=0;
    // 쿠션 접점
    (e.cushions||[]).forEach((p)=>{ ctx.beginPath(); ctx.arc(PX(p.x),PY(p.y),5,0,Math.PI*2); ctx.fillStyle="#fff"; ctx.fill(); ctx.strokeStyle="#c99a3a"; ctx.lineWidth=1.5; ctx.stroke(); });
    ctx.restore();
    // 1적구 두께 표시: 고스트볼 (표시된 두께와 같은 위치)
    if(false){
      const S=window.buildShot(B, e);
      ctx.save(); ctx.beginPath(); ctx.arc(PX(S.G.x),PY(S.G.y),BR,0,Math.PI*2);
      ctx.fillStyle="rgba(255,255,255,.18)"; ctx.fill();
      ctx.setLineDash([5,4]); ctx.strokeStyle="rgba(255,255,255,.9)"; ctx.lineWidth=1.2; ctx.stroke(); ctx.setLineDash([]); ctx.restore();
    }
    placeLabels(ctx, e.labels);
  }
  if(!skipBalls) drawBall(ctx, PX(B.cue.x), PY(B.cue.y), "cue", BR, "");
  if(!skipBalls) drawBall(ctx, PX(B.b1.x), PY(B.b1.y), "b1", BR, "");
  if(!skipBalls) drawBall(ctx, PX(B.b2.x), PY(B.b2.y), "b2", BR, "");
  // 1적구 두께 고스트볼: 공 위에 점선으로 그려 두께가 보이게
  if(e && e.ok && shown && !placingBalls && window.buildShot){
    const S=window.buildShot(B, e);
    ctx.save(); ctx.beginPath(); ctx.arc(PX(S.G.x),PY(S.G.y),BR,0,Math.PI*2);
    ctx.fillStyle="rgba(255,255,255,.16)"; ctx.fill();
    ctx.setLineDash([5,4]); ctx.strokeStyle="rgba(255,255,255,.95)"; ctx.lineWidth=1.4; ctx.stroke(); ctx.setLineDash([]); ctx.restore();
  }
  // 공 이름표
  const nm=[[B.cue,"수구"],[B.b1,"1적구"],[B.b2,"2적구"]];
  nm.forEach(([b,t])=>{ ctx.font="700 17px Pretendard, sans-serif"; ctx.textAlign="center"; ctx.lineWidth=4; ctx.strokeStyle="rgba(0,30,15,.8)"; const yy=PY(b.y)+(b.y<0.6? -BR-12 : BR+20); ctx.strokeText(t,PX(b.x),yy); ctx.fillStyle="#fff"; ctx.fillText(t,PX(b.x),yy); });
  // 워터마크
  ctx.font="600 16px Pretendard, sans-serif"; ctx.textAlign="left"; ctx.fillStyle="rgba(255,240,200,.75)"; ctx.fillText("물리 시뮬레이션 경로 · 수구가 2적구를 맞힐 때까지", M+10, M+PH-12);
}

/* 라벨을 쿠션 안쪽으로 두고, 서로 겹치면 아래로 밀어 겹치지 않게 */
function placeLabels(ctx, labels){
  const boxes=[];
  ctx.font="700 21px Pretendard, sans-serif";
  (labels||[]).forEach(l=>{
    const q=l.pt; let x=PX(q.x), y=PY(q.y);
    const w=ctx.measureText(l.text).width+18, h=34;
    if(q.x>7.6) x-=w/2+16; else if(q.x<0.4) x+=w/2+16;
    if(q.y>3.6) y+=36; else if(q.y<0.4) y-=36; else if(q.x>7.6||q.x<0.4) y-=30; else y-=34;
    for(let k=0;k<12;k++){
      const hit=boxes.some(b=> Math.abs(b.x-x) < (b.w+w)/2+6 && Math.abs(b.y-y) < (b.h+h)/2+4);
      if(!hit) break;
      y += 38;
    }
    x=Math.max(M+w/2-60, Math.min(TW-M-w/2+60, x));
    y=Math.max(20, Math.min(TH-20, y));
    boxes.push({x,y,w,h});
    labelBox(ctx,x,y,l.text);
  });
}

/* ===== 배치 화면 ===== */
const tableCv = $("#table");
function currentEval(){
  // 공을 끌고 있는 동안에는 물리 계산을 하지 않고, 손을 뗀 뒤 한 번만 계산합니다.
  if(placingBalls) return {rec:{all:LAYOUT_SYSTEMS.map(ls=>({id:ls.id, btn:ls.btn, ok:false, why:"", sys:byId(ls.id)})), best:null, shot:shotGuess(BALLS), pending:true}, e:null};
  const rec = recommend(BALLS);
  let e = null;
  if(selectedSys) e = rec.all.find(x=>x.id===selectedSys);
  else if(rec.best) e = rec.best;
  return {rec, e};
}
function renderLayout(){
  const {rec, e} = currentEval();
  drawScene(tableCv, BALLS, e);
  // 버튼
  const box = $("#sysbtns"); box.innerHTML="";
  LAYOUT_SYSTEMS.forEach(ls=>{
    const ev = rec.all.find(x=>x.id===ls.id);
    const b=document.createElement("button"); b.className="sysbtn"+(selectedSys===ls.id?" on":"")+(rec.best&&rec.best.id===ls.id?" rec":"");
    b.innerHTML = esc(ls.btn)+"<small>"+(rec.pending?"놓는 중…":ev.ok?"이 배치에 적용 가능":"적용 어려움")+(rec.best&&rec.best.id===ls.id?" · ★ 추천":"")+"</small>";
    b.onclick=()=>{ selectedSys = ls.id; pathShown = true; renderLayout(); };
    box.appendChild(b);
  });
  const more=document.createElement("button"); more.className="sysbtn"; more.innerHTML="추천으로 돌아가기<small>가장 쉬운 시스템 보기</small>"; more.onclick=()=>{selectedSys=null; pathShown=false; renderLayout();}; box.appendChild(more);
  renderRec($("#recCard"), rec, BALLS);
  renderResult($("#result"), e, rec, BALLS);
}
function renderRec(el, rec, B){
  if(rec.pending){ el.innerHTML = '<span class="tag">추천</span><p class="small">공을 놓으면 맞는 시스템을 계산합니다.</p>'; return; }
  const shotTxt = rec.shot + (shotMode==="auto"?" (자동 추정)":" (직접 선택)");
  if(!rec.best){ el.innerHTML = '<span class="tag">추천</span><div class="rec-name">이 배치에 바로 맞는 계산을 찾지 못했습니다</div><p class="small">시스템 사전에서 샷 모양에 맞는 계산법을 찾아보세요. 샷 모양: '+esc(shotTxt)+'</p>'; return; }
  const b = rec.best; const others = rec.all.filter(x=>x.ok && x.id!==b.id).map(x=>x.btn);
  const why = [];
  why.push("지금 배치는 <b>"+esc(shotTxt)+"</b> 모양으로 봅니다.");
  why.push("이 배치에서 계산이 되고, 공식이 <b>"+esc(b.sys.formula)+"</b> 로 간단합니다.");
  if(b.id==="half") why.push("회전 없이 치기 때문에 회전량 차이에서 오는 오차가 적습니다.");
  if(b.id==="fh") why.push("3뱅크, 옆돌리기, 바깥돌리기에 두루 쓰이는 기본 시스템입니다.");
  if(b.id==="plus2") why.push("더하기 한 번이라 쉽고, 수구수가 20~50 범위 안에 있습니다.");
  el.innerHTML = '<span class="tag">★ 가장 쉽고 편한 시스템</span><div class="rec-name">'+esc(b.sys.name)+'</div>'+
    '<p>'+why.join(" ")+'</p>'+
    (others.length?'<p class="small muted">이 배치에 적용 가능한 다른 시스템: '+others.map(esc).join(", ")+'</p>':'')+
    '<p class="small muted">추천은 자료에 적힌 적용 범위와 공식의 단순함, 샷 모양을 기준으로 한 학습용 안내입니다.</p>';
}
function kv(rows){ return '<div class="kv">'+rows.filter(r=>r[1]).map(r=>'<div>'+r[0]+'</div><div>'+r[1]+'</div>').join("")+'</div>'; }
function renderResult(el, e, rec, B){
  if(!e){ el.innerHTML = "<p class='muted'>"+(rec&&rec.pending?"공을 놓으면 계산이 나옵니다.":"시스템 버튼을 누르면 계산이 나옵니다.")+"</p>"; return; }
  const sys = e.sys;
  let html = "<h2>"+(selectedSys? "선택한 시스템: ":"추천 시스템: ")+esc(sys.name)+"</h2>";
  if(!e.ok){
    html += "<p class='warn'>이 배치에는 이 계산을 바로 적용하기 어렵습니다. "+esc(e.why)+"</p>";
    html += kv([["쓰는 경로", esc(sys.path)],["공식", esc(sys.formula)],["예시", esc(sys.ex)],["한계", esc(sys.limits)],["출처", esc(sys.src)]]);
    el.innerHTML = html; ensureInsets(el, e, B); return;
  }
  html += '<div class="formula">'+e.steps.map(esc).join("<br>")+'</div>';
  if(e.note) html += "<p class='small muted'>"+esc(e.note)+"</p>";
  const tip = tipInfo(e, B), th = thicknessInfo(e, B);
  html += kv([["쓰는 경로", esc(sys.path)],["번호 읽기", esc(sys.num)],["공식", esc(sys.formula)],["당점", tip? esc(tip.text)+(tip.alt?"<br><span class='warn small'>"+esc(tip.alt)+"</span>":"") : "자료에 당점이 적혀 있지 않음"],
    ["두께", th.known? esc(th.text)+" (자료)" : "약 "+esc(th.text)+" (자료에 두께가 없어 배치로 계산한 추정)"],["한계", esc(sys.limits)],["출처", esc(sys.src)]]);
  html += '<div class="shotline">'+esc(shotSentence(e, B).text)+(th.estimated?'<div class="small">두께는 자료에 정해진 값이 없어, 수구가 1적구에 들어와 1쿠션으로 꺾이는 각도로 계산한 <b>추정값</b>입니다.</div>':'<div class="small">두께는 자료에 적힌 값입니다.</div>')+'</div>';
  html += '<div class="inset"><div class="box"><canvas class="tipcv" width="240" height="240"></canvas><div class="cap">수구 당점</div><div class="sub">'+(tip?esc(tip.text):"자료에 없음")+'</div></div>'+
          '<div class="box"><canvas class="thcv" width="300" height="240"></canvas><div class="cap">1적구 두께</div><div class="sub">'+(th.known? esc(th.text): "약 "+esc(th.text)+" (추정)")+'</div></div></div>';
  html += '<p class="small muted">빨간 점 = 큐 끝이 수구에 닿는 곳. 중심에서 멀수록 회전이 큽니다(3팁 ≈ 옆 끝 쪽). 그림의 위치는 시계 방향과 팁 수를 보기 쉽게 옮긴 것입니다.</p>';
  el.innerHTML = html;
  drawTipBall($(".tipcv", el), tip);
  drawThickness($(".thcv", el), B, th);
  showKiss(el, e, B);
}
function showKiss(el, e, B){
  if(!window.kissAdvice || !e || !e.ok) return;
  const k = kissAdvice(B, e);
  const d = document.createElement("div");
  if(k && k.risk){
    d.className = "kiss warn-kiss";
    d.innerHTML = "<b>⚠ "+esc(k.text)+"</b><div class='small'>당구대 위의 빨간 ✕ 표시가 쫑이 날 수 있는 자리입니다. 이 조정값은 자료에 나온 규칙이 아니라 배치와 경로로 계산한 <b>추정</b>입니다.</div>";
  } else {
    d.className = "kiss ok-kiss";
    d.innerHTML = "쫑 확인: 이 배치와 경로에서는 수구가 1적구를 다시 맞히거나 1적구가 2적구와 부딪히는 위험이 보이지 않습니다. <span class='small'>(교육용 경로로 확인한 추정)</span>";
  }
  const line = el.querySelector(".shotline");
  if(line) line.insertAdjacentElement("afterend", d); else el.appendChild(d);
}
function ensureInsets(el, e, B){
  B = B || BALLS;
  const sys = e.sys; const tip = tipInfo(e, B), th = thicknessInfo(e, B);
  el.insertAdjacentHTML("beforeend", '<div class="shotline">'+esc(shotSentence(e, B).text)+(th.estimated?'<div class="small">두께는 자료에 정해진 값이 없어 배치로 계산한 <b>추정값</b>입니다. 이 배치에는 이 시스템을 바로 적용하기 어려워 참고용입니다.</div>':'')+'</div>');
  el.insertAdjacentHTML("beforeend", '<div class="inset"><div class="box"><canvas class="tipcv" width="240" height="240"></canvas><div class="cap">수구 당점</div><div class="sub">'+(tip?esc(tip.text):"자료에 없음")+'</div></div>'+
          '<div class="box"><canvas class="thcv" width="300" height="240"></canvas><div class="cap">1적구 두께</div><div class="sub">'+(th.known? esc(th.text): "약 "+esc(th.text)+" (추정)")+'</div></div></div>');
  drawTipBall($(".tipcv", el), tip);
  drawThickness($(".thcv", el), BALLS, th);
}

/* 드래그 */
function enableDrag(cv, B, after){
  let drag=null;
  const pos = ev=>{ const r=cv.getBoundingClientRect(); const sx=TW/r.width, sy=TH/r.height; const px=(ev.clientX-r.left)*sx, py=(ev.clientY-r.top)*sy; return {x:(px-M)/U, y:4-(py-M)/U}; };
  cv.addEventListener("pointerdown", ev=>{ const p=pos(ev); let best=null, bd=0.45;
    for(const k of ["cue","b1","b2"]){ const d=Math.hypot(B[k].x-p.x,B[k].y-p.y); if(d<bd){bd=d; best=k;} }
    if(best){ drag=best; cv.setPointerCapture(ev.pointerId); placingBalls=true; if(cv.id==="table2") photoPathShown=false; else pathShown=false; after(); } });
  cv.addEventListener("pointermove", ev=>{ if(!drag) return; const p=pos(ev); const m=0.0;
    B[drag].x=Math.max(m,Math.min(8-m,p.x)); B[drag].y=Math.max(m,Math.min(4-m,p.y)); after(); });
  const end=()=>{ if(drag){ drag=null; placingBalls=false; after(); } }; cv.addEventListener("pointerup", end); cv.addEventListener("pointercancel", end);
}
enableDrag(tableCv, BALLS, renderLayout);
$$("[data-preset]").forEach(b=> b.onclick=()=>{ const p=PRESETS[b.dataset.preset]; for(const k in p) BALLS[k]={...p[k]}; selectedSys=null; pathShown=false; renderLayout(); });
$("#shotSel").onchange = ev=>{ shotMode = ev.target.value; renderLayout(); };
// 경로가 숨어 있을 때 안내
(function(){ const w=tableCv.parentNode; const n=document.createElement("div"); n.id="pathHint"; n.className="small muted"; n.style.marginTop="6px"; w.parentNode.insertBefore(n, w.nextSibling); })();
function updateShotType(){
  let n=document.getElementById("shotType");
  if(!n){ n=document.createElement("div"); n.id="shotType"; n.className="shottype"; const h=document.getElementById("pathHint"); h.parentNode.insertBefore(n, h); }
  const t=shotTypesOf(BALLS);
  n.innerHTML = "이 배치의 샷 모양: <b>"+t.list.map(esc).join("</b> 또는 <b>")+"</b>"+(t.list.length>1?" <span class='small'>(두 가지 모두 가능한 경계 배치)</span>":"")+(t.bank?" <span class='small'>· 1적구가 쿠션 가까이에 붙어 있어 뱅크(쿠션 먼저)도 생각할 수 있습니다.</span>":"")+" <span class='small'>(수구→1적구 방향과 1적구→2적구 방향의 각도 약 "+Math.round(t.ang)+"°)</span>";
}
function updatePathHint(){ const n=$("#pathHint"); if(n) n.textContent = (pathShown && !placingBalls) ? "" : "공을 원하는 자리에 놓은 뒤, 아래 시스템 버튼을 누르면 3쿠션 경로가 나옵니다."; }
const _rl = renderLayout; renderLayout = function(){ _rl(); updatePathHint(); updateShotType(); };

/* 탭 */
$$("#tabs button").forEach(b=> b.onclick=()=>{ $$("#tabs button").forEach(x=>x.classList.toggle("on",x===b)); $$(".view").forEach(v=>v.classList.toggle("on", v.id==="v-"+b.dataset.v)); if(b.dataset.v==="photo") renderPhotoSide(); });
