/* ===== 치는 장면 애니메이션 (교육용 개념 경로를 따라 공이 굴러가는 모습) ===== */
(function(){
const RU = BR/U; // 공 반지름 (테이블 단위)
const B1_SPEED=1.7, B2_SPEED=1.5;
const AIM_T=0.9, PULL_T=0.8, FWD_T=0.16, FOLLOW_T=0.35, ROLL_SPEED=2.3;
function nv(x,y){const L=Math.hypot(x,y)||1; return {x:x/L,y:y/L};}
function clampBall(p){ return {x:Math.max(RU,Math.min(8-RU,p.x)), y:Math.max(RU,Math.min(4-RU,p.y))}; }


/* 쿠션 반사 경로: 공 중심이 쿠션에서 반지름만큼 떨어진 선에서 입사각=반사각으로 튕김 */
function traceBounces(start, dir, maxLen, maxB){
  const pts=[{x:start.x,y:start.y}];
  let p={x:start.x,y:start.y}, d={x:dir.x,y:dir.y}, left=maxLen, b=0;
  const lo=RU, hiX=8-RU, hiY=4-RU;
  while(left>1e-6 && b<=maxB){
    let tBest=Infinity, axis=null;
    if(d.x>1e-9){ const t=(hiX-p.x)/d.x; if(t<tBest){tBest=t;axis="x";} }
    if(d.x<-1e-9){ const t=(lo-p.x)/d.x; if(t<tBest){tBest=t;axis="x";} }
    if(d.y>1e-9){ const t=(hiY-p.y)/d.y; if(t<tBest){tBest=t;axis="y";} }
    if(d.y<-1e-9){ const t=(lo-p.y)/d.y; if(t<tBest){tBest=t;axis="y";} }
    if(tBest>=left || !isFinite(tBest)){ pts.push({x:p.x+d.x*left,y:p.y+d.y*left}); break; }
    p={x:p.x+d.x*tBest, y:p.y+d.y*tBest}; pts.push({x:p.x,y:p.y}); left-=tBest; b++;
    if(b>maxB) break;
    d = axis==="x" ? {x:-d.x,y:d.y} : {x:d.x,y:-d.y};
    p={x:p.x+d.x*1e-6, y:p.y+d.y*1e-6};
  }
  const segs=[]; let total=0;
  for(let i=1;i<pts.length;i++){ const L=Math.hypot(pts[i].x-pts[i-1].x, pts[i].y-pts[i-1].y); segs.push(L); total+=L; }
  return {pts, segs, total};
}
function posOn(P, dist){
  let d=Math.max(0,dist);
  if(!P.segs.length) return {p:P.pts[0], dir:{x:1,y:0}};
  for(let i=0;i<P.segs.length;i++){
    if(d<=P.segs[i] || i===P.segs.length-1){ const f=P.segs[i]? Math.min(1,d/P.segs[i]):1; const a=P.pts[i], b=P.pts[i+1];
      return {p:{x:a.x+(b.x-a.x)*f, y:a.y+(b.y-a.y)*f}, dir:nv(b.x-a.x,b.y-a.y)}; }
    d-=P.segs[i];
  }
}


/* 쫑(키스) 위험: 1적구를 맞은 뒤 수구가 1적구와 다시 부딪히거나, 1적구가 2적구와 부딪히는 경우 */
function detectKiss(S){
  if(!S.ok) return null;
  const hitDist=S.segs[0], R2=2*RU*0.96;
  let separated=false;
  const cueEndDist = S.total - hitDist;
  const maxAfter = Math.max(cueEndDist, S.b1path.total/B1_SPEED) + 0.5;
  for(let after=0; after<=maxAfter; after+=0.03){
    const cue = along(S, hitDist + Math.min(after, cueEndDist)).p;
    const b1d = Math.min(S.b1path.total, after*B1_SPEED);
    const b1 = posOn(S.b1path, b1d).p;
    const d = Math.hypot(cue.x-b1.x, cue.y-b1.y);
    if(d > R2*1.2) separated=true;
    // 수구가 2적구에 도착한 뒤에는 2적구를 맞히는 것이 목적이므로 수구-1적구 재충돌만 그 전까지만 봄
    if(separated && d < R2 && after < cueEndDist + 0.3) return {type:"cue-b1", pt:{x:(cue.x+b1.x)/2, y:(cue.y+b1.y)/2}, after};
    const b2 = posOn(S.b2path, Math.min(S.b2path.total, Math.max(0, after-cueEndDist)*B2_SPEED)).p;
    const d2 = Math.hypot(b1.x-b2.x, b1.y-b2.y);
    if(d2 < R2 && b1d > R2*0.4) return {type:"b1-b2", pt:{x:(b1.x+b2.x)/2, y:(b1.y+b2.y)/2}, after};
  }
  return null;
}
function altSimForThickness(B, e, thv){
  if(!e.sim || e.deg==null) return null;
  const tip = e.tipUsed || tipInfo(e, B);
  const base = Math.atan2(B.b1.y-B.cue.y, B.b1.x-B.cue.x);
  let best=null;
  for(let d=-35; d<=35; d+=0.5){
    const a=base + d*Math.PI/180;
    const s=(typeof simulateCached==="function"?simulateCached:simulateShot)(B,{x:Math.cos(a),y:Math.sin(a)},tip, e.speed?{speed:e.speed}:undefined);
    if(!s.hitB1 || s.cushionsBeforeB1>0) continue;
    const diff=Math.abs(s.thickness-thv);
    if(diff<0.3 && (!best || diff<best.diff)) best={s, diff};
  }
  return best ? best.s : null;
}
const KISS_CACHE = new Map();
function kissAdvice(B, e){
  const key=bkey(B, e, null);
  if(KISS_CACHE.has(key)) return KISS_CACHE.get(key);
  const res=kissAdviceRaw(B, e);
  if(KISS_CACHE.size>400) KISS_CACHE.clear();
  KISS_CACHE.set(key, res);
  return res;
}
function kissAdviceRaw(B, e){
  const S = buildShot(B, e);
  if(!S.ok) return null;
  const k = (e && e.sim) ? (e.sim.kiss ? {type:e.sim.kiss.type, pt:e.sim.kiss.pt} : null) : detectKiss(S);
  if(!k) return {risk:false, S};
  const cur = S.th.v;
  let best=null;
  for(let v=1; v<=7.5; v+=0.5){
    if(Math.abs(v-cur)<0.01) continue;
    const S2 = buildShot(B, e, v);
    const kk = (e && e.sim) ? (S2.sim ? S2.sim.kiss : true) : detectKiss(S2);
    if(!kk){ if(!best || Math.abs(v-cur)<Math.abs(best-cur)) best=v; }
  }
  const tip = S.tip;
  let tipTxt;
  if(tip){
    const t0 = tip.tips||0;
    const nt = t0>=3 ? t0-1 : t0+1;
    tipTxt = "회전을 "+fmt(t0)+"팁에서 "+fmt(nt)+"팁으로";
  } else tipTxt = "회전을 1팁 정도";
  const what = k.type==="cue-b1" ? "수구가 1적구를 다시 맞힐" : "1적구가 2적구와 부딪힐";
  let text;
  if(best!=null) text = "쫑이 날 수 있어요("+what+" 수 있음). 1적구를 약 "+fmt(best)+"/8 두께로 치고, "+tipTxt+" 바꾸면 피할 수 있습니다.";
  else text = "쫑이 날 수 있어요("+what+" 수 있음). 두께를 바꿔도 피하기 어려운 배치라, "+tipTxt+" 바꾸거나 다른 시스템을 골라 보세요.";
  return {risk:true, kiss:k, S, best, text, estimate:true};
}
window.kissAdvice = kissAdvice;
window.buildShot = buildShot;

function mkPath(pts){ const segs=[]; let total=0; for(let i=1;i<pts.length;i++){ const L=Math.hypot(pts[i].x-pts[i-1].x, pts[i].y-pts[i-1].y); segs.push(L); total+=L; } return {pts, segs, total}; }
/* 물리 시뮬레이션 결과를 애니메이션용으로 바꿈 */
function buildShotSim(B, e, sim){
  const cue={...B.cue}, b1={...B.b1}, b2={...B.b2};
  const th = e.thSim!=null ? {v:Math.round(e.thSim*2)/2, text: fmt(Math.round(e.thSim*2)/2)+"/8", known:false, estimated:true} : thicknessInfo(e, B);
  const tip = tipInfo(e, B);
  const tEnd = sim.tHit2!=null ? sim.tHit2 : sim.endT;
  const cuePts = sim.cue.filter(p=>p.t<=tEnd+1e-9);
  const G = sim.G || b1;
  // 수구 경로: 출발 → 1적구 맞는 순간 → … → 2적구
  const pts=[{x:cue.x,y:cue.y}];
  let hitIdx=0;
  cuePts.forEach(p=>{ pts.push({x:p.x,y:p.y}); });
  // 1적구를 맞은 지점의 인덱스
  let best=1e9; for(let i=0;i<pts.length;i++){ const d=Math.abs((cuePts[Math.max(0,i-1)]||cuePts[0]).t - sim.tHit1); }
  let hi=1; for(let i=0;i<cuePts.length;i++){ if(cuePts[i].t>=sim.tHit1-1e-9){ hi=i+1; break; } }
  const P0=mkPath(pts);
  // 누적 거리에서 1적구 충돌 거리
  let hitDist=0; for(let i=0;i<hi-1 && i<P0.segs.length;i++) hitDist+=P0.segs[i];
  const b1pts = sim.b1.map(p=>({x:p.x,y:p.y}));
  const b2pts = sim.b2.length? sim.b2.map(p=>({x:p.x,y:p.y})) : [{x:b2.x,y:b2.y}];
  const aim = nv(G.x-cue.x, G.y-cue.y);
  return {ok:true, cue, b1, b2, G, pts:P0.pts, segs:P0.segs, total:P0.total, tip, th, aim, path:P0.pts,
    b1path: mkPath(b1pts.length?b1pts:[{x:b1.x,y:b1.y}]), b2path: mkPath(b2pts), hit2:null,
    hitDist, sim, tHit1: sim.tHit1, cushions: sim.cushions};
}
const BUILD_CACHE = new Map();
function bkey(B, e, th){ const f=v=>Math.round(v*1e4)/1e4; return [f(B.cue.x),f(B.cue.y),f(B.b1.x),f(B.b1.y),f(B.b2.x),f(B.b2.y), e?e.id:'-', e?e.deg:'-', e?e.speed:'-', e&&e.sim?1:0, th==null?'':th].join(','); }
function buildShot(B, e, thOverride){
  const key=bkey(B, e, thOverride);
  if(BUILD_CACHE.has(key)) return BUILD_CACHE.get(key);
  const S=buildShotRaw(B, e, thOverride);
  if(BUILD_CACHE.size>400) BUILD_CACHE.clear();
  BUILD_CACHE.set(key, S);
  return S;
}
function buildShotRaw(B, e, thOverride){
  if(e && e.ok && e.sim && !thOverride) return buildShotSim(B, e, e.sim);
  if(e && e.ok && e.sim && thOverride){
    // 두께를 바꾼 가정: 같은 시스템에서 출발 방향을 바꿔 그 두께가 되는 시뮬레이션을 찾음
    const alt = altSimForThickness(B, e, thOverride);
    if(alt) return buildShotSim(B, {...e, thSim: alt.thickness}, alt);
  }
  const cue={...B.cue}, b1={...B.b1}, b2={...B.b2};
  const ok = e && e.ok && e.path && e.path.length>=3;
  const th = thOverride ? {v:thOverride, text: fmt(thOverride)+"/8", known:false, estimated:true} : (ok ? thicknessInfo(e, B) : {v:4, known:false});
  const tip = ok ? tipInfo(e, B) : null;
  const t = Math.max(0.125, Math.min(1, th.v/8));
  const path = ok ? e.path.map(p=>({x:p.x,y:p.y})) : [cue, b1];
  // 1쿠션(충돌 뒤 첫 쿠션) 방향
  const next = ok ? path[2] : b1;
  const w = ok ? nv(next.x-b1.x, next.y-b1.y) : nv(b1.x-cue.x, b1.y-cue.y);
  const inc = nv(b1.x-cue.x, b1.y-cue.y);
  const off = 2*RU*(1-t);
  const along = Math.sqrt(Math.max(0, 4*RU*RU - off*off));
  const perp = {x:-w.y, y:w.x};
  const cands=[1,-1].map(s=>({x:b1.x - w.x*along + perp.x*off*s, y:b1.y - w.y*along + perp.y*off*s}));
  const align=g=>{const a=nv(g.x-cue.x,g.y-cue.y); return a.x*inc.x+a.y*inc.y;};
  const G = off<1e-4 ? {x:b1.x-w.x*2*RU, y:b1.y-w.y*2*RU} : (align(cands[0])>=align(cands[1]) ? cands[0] : cands[1]);
  // 수구 경로: 수구 → 고스트볼 → 1쿠션 → … → 2적구 앞
  const pts=[cue, G];
  if(ok){ for(let i=2;i<path.length;i++) pts.push(path[i]); }
  const last = pts[pts.length-1];
  if(ok && pts.length>=2){
    const prev = pts[pts.length-2];
    const d = nv(last.x-prev.x, last.y-prev.y);
    // 2적구에 닿기 직전에서 멈춤
    if(Math.hypot(last.x-b2.x,last.y-b2.y) < 2.2*RU){ pts[pts.length-1] = {x:b2.x - d.x*2*RU, y:b2.y - d.y*2*RU}; }
  }
  const segs=[]; let total=0;
  for(let i=1;i<pts.length;i++){ const L=Math.hypot(pts[i].x-pts[i-1].x, pts[i].y-pts[i-1].y); segs.push(L); total+=L; }
  const b1dir = nv(b1.x-G.x, b1.y-G.y);
  const arr = pts.length>=2 ? nv(pts[pts.length-1].x-pts[pts.length-2].x, pts[pts.length-1].y-pts[pts.length-2].y) : w;
  // 1적구 경로: 두께에 따른 접촉선(고스트볼 → 1적구) 방향으로 나가 쿠션에 튕김
  const b1path = traceBounces(b1, b1dir, 7.5, 3);
  // 2적구 경로: 수구가 도착하는 방향으로 맞는다고 보고, 살짝 비껴 맞으면(접촉 오차) 그만큼 옆으로
  const hit2 = ok ? pts[pts.length-1] : null;
  let b2dir = arr;
  if(hit2 && Math.hypot(b2.x-hit2.x, b2.y-hit2.y) > 1e-3) b2dir = nv(b2.x-hit2.x, b2.y-hit2.y);
  const b2path = traceBounces(b2, b2dir, 4.5, 2);
  return {ok, cue, b1, b2, G, pts, segs, total, b1dir, arr, tip, th, aim: nv(G.x-cue.x, G.y-cue.y), path, b1path, b2path, hit2};
}
function along(S, dist){
  let d=dist;
  for(let i=0;i<S.segs.length;i++){
    if(d<=S.segs[i] || i===S.segs.length-1){ const f=S.segs[i]? Math.min(1,d/S.segs[i]):1; const a=S.pts[i], b=S.pts[i+1];
      return {p:{x:a.x+(b.x-a.x)*f, y:a.y+(b.y-a.y)*f}, dir:nv(b.x-a.x,b.y-a.y), seg:i}; }
    d-=S.segs[i];
  }
  return {p:S.pts[0], dir:S.aim, seg:0};
}
function distToSegEnd(S, k){ let d=0; for(let i=0;i<=k && i<S.segs.length;i++) d+=S.segs[i]; return d; }

/* 회전 무늬가 있는 공 */
function drawRollBall(ctx, x, y, kind, rot, axis, r){
  drawBall(ctx, x, y, kind, r);
  ctx.save(); ctx.beginPath(); ctx.arc(x,y,r*0.97,0,Math.PI*2); ctx.clip();
  const ang = Math.atan2(axis.y, axis.x);
  // 굴러가는 띠 무늬 (회전이 잘 보이도록)
  const band = kind==="cue" ? "rgba(210,40,40,.55)" : kind==="b1" ? "rgba(120,70,0,.55)" : "rgba(255,255,255,.6)";
  const off = Math.sin(rot) * r*0.75;
  ctx.save(); ctx.translate(x + axis.x*off, y + axis.y*off); ctx.rotate(ang + Math.PI/2);
  ctx.beginPath(); ctx.ellipse(0, 0, r*0.95*Math.max(0.25, Math.abs(Math.cos(rot))), r*0.95, 0, 0, Math.PI*2);
  ctx.strokeStyle = band; ctx.lineWidth = r*0.16; ctx.stroke(); ctx.restore();
  const marks = kind==="cue" ? ["#c41212","#1d4fa8"] : kind==="b1" ? ["#ffffff","#5a3a00"] : ["#ffffff","#3a0202"];
  for(let k=0;k<2;k++){
    const a = rot + k*Math.PI;
    const sn = Math.sin(a), c = Math.cos(a);
    if(c < -0.1) continue;
    const px = x + axis.x * sn * r*0.6, py = y + axis.y * sn * r*0.6;
    const rr2 = r*0.27*Math.max(0.3, c);
    ctx.beginPath(); ctx.ellipse(px, py, rr2, rr2*Math.max(0.35,c), ang, 0, Math.PI*2);
    ctx.fillStyle = marks[k]; ctx.globalAlpha = 0.65+0.35*Math.max(0,c); ctx.fill(); ctx.globalAlpha=1;
    ctx.lineWidth=1; ctx.strokeStyle="rgba(0,0,0,.35)"; ctx.stroke();
  }
  ctx.restore();
}

function drawCue(ctx, S, gap, flash){
  // 화면 좌표에서 조준 방향
  const cx=PX(S.cue.x), cy=PY(S.cue.y);
  const dx=S.aim.x, dy=-S.aim.y; // 화면 y는 아래가 +
  const tipD = BR + gap;
  let len = U*2.6;
  // 캔버스 밖으로 나가지 않게 길이 줄이기
  for(let k=0;k<40;k++){ const ex=cx-dx*(tipD+len), ey=cy-dy*(tipD+len); if(ex>14 && ex<TW-14 && ey>10 && ey<TH-10) break; len*=0.92; }
  const tx = cx - dx*tipD, ty = cy - dy*tipD; // 팁 끝
  const bx = tx - dx*len, by = ty - dy*len;
  const nx=-dy, ny=dx;
  const wTip=BR*0.22, wButt=BR*0.62;
  ctx.save();
  // 그림자
  ctx.beginPath(); ctx.moveTo(tx+6,ty+8); ctx.lineTo(bx+6,by+8); ctx.strokeStyle="rgba(0,0,0,.35)"; ctx.lineWidth=wButt*1.6; ctx.lineCap="round"; ctx.stroke();
  const g=ctx.createLinearGradient(tx+nx*wButt, ty+ny*wButt, tx-nx*wButt, ty-ny*wButt);
  g.addColorStop(0,"#f3d9a4"); g.addColorStop(.45,"#c8904a"); g.addColorStop(1,"#6e4418");
  ctx.beginPath();
  ctx.moveTo(tx+nx*wTip, ty+ny*wTip); ctx.lineTo(bx+nx*wButt, by+ny*wButt);
  ctx.lineTo(bx-nx*wButt, by-ny*wButt); ctx.lineTo(tx-nx*wTip, ty-ny*wTip); ctx.closePath();
  ctx.fillStyle=g; ctx.fill(); ctx.strokeStyle="rgba(40,20,5,.6)"; ctx.lineWidth=1.2; ctx.stroke();
  // 손잡이 부분 (뒤쪽 1/3, 어두운 랩)
  const wx0=tx-dx*len*0.62, wy0=ty-dy*len*0.62;
  const wMid=wTip+(wButt-wTip)*0.62;
  ctx.beginPath(); ctx.moveTo(wx0+nx*wMid, wy0+ny*wMid); ctx.lineTo(bx+nx*wButt, by+ny*wButt); ctx.lineTo(bx-nx*wButt, by-ny*wButt); ctx.lineTo(wx0-nx*wMid, wy0-ny*wMid); ctx.closePath();
  const wg=ctx.createLinearGradient(0,0,TW,TH); wg.addColorStop(0,"#2b2b30"); wg.addColorStop(.5,"#0d0d10"); wg.addColorStop(1,"#3a3a42");
  ctx.fillStyle="#17171b"; ctx.fill();
  // 금색 링
  for(const f of [0.60,0.66]){ const rx=tx-dx*len*f, ry=ty-dy*len*f, ww=wTip+(wButt-wTip)*f;
    ctx.beginPath(); ctx.moveTo(rx+nx*ww, ry+ny*ww); ctx.lineTo(rx-nx*ww, ry-ny*ww); ctx.strokeStyle="#e8c36a"; ctx.lineWidth=3; ctx.stroke(); }
  // 페럴과 팁
  const fx=tx-dx*BR*0.35, fy=ty-dy*BR*0.35;
  ctx.beginPath(); ctx.moveTo(tx,ty); ctx.lineTo(fx,fy); ctx.strokeStyle="#f4efe2"; ctx.lineWidth=wTip*2; ctx.stroke();
  ctx.beginPath(); ctx.arc(tx-dx*BR*0.05, ty-dy*BR*0.05, wTip*0.95, 0, Math.PI*2); ctx.fillStyle="#4a7fb5"; ctx.fill();
  if(flash>0){ ctx.beginPath(); ctx.arc(cx-dx*BR*0.9, cy-dy*BR*0.9, BR*1.2*flash+BR*0.3, 0, Math.PI*2); const fg=ctx.createRadialGradient(cx,cy,0,cx,cy,BR*1.6); fg.addColorStop(0,"rgba(255,245,190,"+(0.9*flash)+")"); fg.addColorStop(1,"rgba(255,220,120,0)"); ctx.fillStyle=fg; ctx.fill(); }
  ctx.restore();
}

function drawArrow(ctx, S){
  const cx=PX(S.cue.x), cy=PY(S.cue.y), gx=PX(S.G.x), gy=PY(S.G.y);
  const d=nv(gx-cx, gy-cy);
  const sx=cx+d.x*BR*1.3, sy=cy+d.y*BR*1.3, ex=gx-d.x*BR*1.1, ey=gy-d.y*BR*1.1;
  if(Math.hypot(ex-sx,ey-sy)<10) return;
  ctx.save(); ctx.setLineDash([12,9]); ctx.strokeStyle="#8fffe0"; ctx.lineWidth=2; ctx.shadowColor="#8fffe0"; ctx.shadowBlur=6;
  ctx.beginPath(); ctx.moveTo(sx,sy); ctx.lineTo(ex,ey); ctx.stroke(); ctx.setLineDash([]);
  ctx.beginPath(); ctx.moveTo(ex+d.x*16, ey+d.y*16); ctx.lineTo(ex-d.y*9, ey+d.x*9); ctx.lineTo(ex+d.y*9, ey-d.x*9); ctx.closePath(); ctx.fillStyle="#8fffe0"; ctx.fill();
  ctx.restore();
  const mx=(sx+ex)/2, my=(sy+ey)/2;
  labelBox(ctx, mx - d.y*34, my + d.x*34, "치는 방향", "#8fffe0");
}

/* 한 장면 그리기. time: 애니메이션 시간(초) */
function drawFrame(cv, B, e, time){
  const S = buildShot(B, e);
  const ctx = cv.getContext("2d");
  drawScene(cv, B, e && e.ok ? e : null, true);
  const shownNow = (cv.id==="table2") ? photoPathShown : pathShown;
  // 기존 공 위를 덮기 위해 다시 그림: 경로/번호는 유지
  const tHit = AIM_T + PULL_T + FWD_T;
  const rollStart = tHit;
  const rollDur = S.total / ROLL_SPEED;
  let phase, gap = BR*0.45, flash=0;
  if(time < AIM_T){ phase="aim"; }
  else if(time < AIM_T+PULL_T){ phase="pull"; const f=(time-AIM_T)/PULL_T; gap = BR*(0.45 + 1.5*Math.sin(f*Math.PI/2)); }
  else if(time < tHit){ phase="strike"; const f=(time-(AIM_T+PULL_T))/FWD_T; gap = BR*1.95*(1-f*f); }
  else { phase="roll"; const f=Math.min(1,(time-tHit)/FOLLOW_T); gap = BR*0.0 + BR*0.9*f*0; }
  // 경로 위 고스트볼 (두께)
  if(S.ok && phase!=="roll" && shownNow && !placingBalls){
    ctx.save(); ctx.beginPath(); ctx.arc(PX(S.G.x),PY(S.G.y),BR,0,Math.PI*2); ctx.setLineDash([6,5]); ctx.strokeStyle="rgba(255,255,255,.85)"; ctx.lineWidth=1.2; ctx.stroke(); ctx.restore();
    drawArrow(ctx, S);
  }
  if(S.ok && shownNow && !placingBalls){
    const KA = kissAdvice(B, e);
    if(KA && KA.risk){
      const q=KA.kiss.pt;
      ctx.save(); ctx.beginPath(); ctx.arc(PX(q.x),PY(q.y),BR*1.9,0,Math.PI*2); ctx.strokeStyle="#ff3b3b"; ctx.lineWidth=2.5; ctx.setLineDash([8,6]); ctx.shadowColor="#ff3b3b"; ctx.shadowBlur=16; ctx.stroke(); ctx.setLineDash([]);
      ctx.font="900 26px Pretendard, sans-serif"; ctx.textAlign="center"; ctx.fillStyle="#ff4d4d"; ctx.fillText("✕", PX(q.x), PY(q.y)+9); ctx.restore();
      labelBox(ctx, Math.min(TW-M-60, Math.max(M+60, PX(q.x))), PY(q.y) - BR*1.9 - 22 < M ? PY(q.y)+BR*1.9+24 : PY(q.y)-BR*1.9-22, "쫑 위험", "#ff8a8a");

    }
  }
  let cueP={...S.cue}, cueRot=0, cueAxis={x:1,y:0};
  let b1P={...S.b1}, b1Rot=0, b1Axis={x:1,y:0};
  let b2P={...S.b2}, b2Rot=0, b2Axis={x:1,y:0};
  let b1Travel=0, b2Travel=0;
  let status="치기 전: 큐가 수구를 겨냥하고 있습니다";
  const trail=[];
  if(phase==="pull") status="큐를 뒤로 당기는 중 (백스트로크)";
  if(phase==="strike") status="스트로크: 수구의 당점을 칩니다";
  if(phase==="roll"){
    const rt = time - rollStart;
    const dist = Math.min(S.total, rt*ROLL_SPEED);
    const a = along(S, dist);
    cueP=a.p; cueRot = dist*U/BR; cueAxis={x:a.dir.x, y:-a.dir.y};
    for(let d=0; d<dist; d+=0.08) trail.push(along(S,d).p);
    trail.push(cueP);
    const hitDist = S.hitDist!=null ? S.hitDist : S.segs[0];
    if(dist >= hitDist){
      const after = dist - hitDist;
      const travel = Math.min(1.6, after*0.55) * (1 - Math.min(1, after/6)*0.0);
      const ease = 1-Math.pow(1-Math.min(1, after/3.0),2);
      const mv = Math.min(1.8, 1.8*ease);
      const bd = Math.min(S.b1path.total, after*B1_SPEED);
      const bp = posOn(S.b1path, bd);
      b1P = bp.p; b1Rot = bd*U/BR; b1Axis={x:bp.dir.x, y:-bp.dir.y};
      b1Travel = bd;
      flash = Math.max(0, 1 - after/0.25);
      status = a.seg<=1 ? "수구가 1적구를 "+(S.th.known? S.th.text+" 두께로 ":"")+"맞고 1쿠션으로 갑니다" : "수구가 쿠션을 맞고 굴러갑니다";
    } else status="수구가 1적구를 향해 굴러갑니다";
    if(dist >= S.total-1e-6){
      const over = rt - S.total/ROLL_SPEED;
      const ease = 1-Math.pow(1-Math.min(1, over/1.2),2);
      if(S.ok){
        const d2 = Math.min(S.b2path.total, over*B2_SPEED);
        const q2 = posOn(S.b2path, d2);
        b2P = q2.p; b2Rot = d2*U/BR; b2Axis={x:q2.dir.x, y:-q2.dir.y};
        b2Travel = d2;
      }
      status = S.ok ? "수구가 2적구를 맞히고, 2적구도 굴러갑니다" : "이 시스템 경로가 없어 1적구까지만 보여 줍니다";
    }
  }
  // 지나온 자취
  if(trail.length>1){ ctx.save(); ctx.lineCap="round"; ctx.strokeStyle="rgba(143,255,224,.40)"; ctx.lineWidth=1.4;
    ctx.beginPath(); trail.forEach((p,i)=> i? ctx.lineTo(PX(p.x),PY(p.y)) : ctx.moveTo(PX(p.x),PY(p.y))); ctx.stroke(); ctx.restore(); }
  const objTrail=(P, dist, color)=>{ if(dist<=0.02) return; ctx.save(); ctx.lineCap="round"; ctx.strokeStyle=color; ctx.lineWidth=1.6;
    ctx.beginPath(); let first=true; for(let d=0; d<dist; d+=0.08){ const q=posOn(P,d).p; first? ctx.moveTo(PX(q.x),PY(q.y)) : ctx.lineTo(PX(q.x),PY(q.y)); first=false; } const q=posOn(P,dist).p; ctx.lineTo(PX(q.x),PY(q.y)); ctx.stroke(); ctx.restore(); };
  // 1적구·2적구가 가는 길(자취)은 화면이 지저분해져서 그리지 않습니다. 적구는 맞으면 그대로 굴러갑니다.
  // 공 (장면 위 다시)
  drawRollBall(ctx, PX(b1P.x), PY(b1P.y), "b1", b1Rot, b1Axis, BR);
  drawRollBall(ctx, PX(b2P.x), PY(b2P.y), "b2", b2Rot, b2Axis, BR);
  if(phase!=="roll" || (time-rollStart)*ROLL_SPEED < 0.02){
    drawCue(ctx, S, gap, 0);
  } else if(time - tHit < 0.5){
    drawCue(ctx, S, BR*0.0 + (time-tHit)*BR*0.6, 0);
  }
  drawRollBall(ctx, PX(cueP.x), PY(cueP.y), "cue", cueRot, cueAxis, BR);
  if(phase==="strike" && gap < BR*0.3) flash=1;
  if(flash>0 && phase!=="roll"){ ctx.save(); ctx.beginPath(); ctx.arc(PX(S.cue.x)-S.aim.x*BR, PY(S.cue.y)+S.aim.y*BR, BR*1.3, 0, Math.PI*2); ctx.fillStyle="rgba(255,240,170,"+(0.55*flash)+")"; ctx.fill(); ctx.restore(); }
  // 충돌 섬광 (1적구)
  if(phase==="roll"){ const after=(time-rollStart)*ROLL_SPEED - (S.hitDist!=null ? S.hitDist : S.segs[0]); if(after>=0 && after<0.3){ ctx.save(); const q={x:(S.G.x+S.b1.x)/2, y:(S.G.y+S.b1.y)/2}; ctx.beginPath(); ctx.arc(PX(q.x),PY(q.y),BR*(0.6+after*3),0,Math.PI*2); ctx.fillStyle="rgba(255,250,210,"+(0.8-after*2.5)+")"; ctx.fill(); ctx.restore(); } }
  // 상태 표시
  const tipTxt = S.tip ? " · 당점 "+S.tip.text.split(" (")[0] : "";
  const full = status + (phase!=="roll"? tipTxt:"") + (S.ok && phase!=="roll" ? " · 두께 "+(S.th.estimated?"약 ":"")+S.th.text : "");
  labelBox(ctx, TW/2, TH-40, full, "#ffe9ad");
  if(S.ok && shownNow && !placingBalls){
    const n = cushionCount(S, phase==="roll" ? Math.min(S.total, (time-rollStart)*ROLL_SPEED) : 0);
    labelBox(ctx, M+78, M+30, "쿠션 "+n+" / 3", n>=3 ? "#9dffb0" : "#ffe9ad");
  }
  const cueEnd = S.total/ROLL_SPEED; const objEnd = Math.max(cueEnd + S.b2path.total/B2_SPEED, (S.hitDist!=null ? S.hitDist : (S.segs[0]||0))/ROLL_SPEED + S.b1path.total/B1_SPEED);
  return {S, end: tHit + Math.max(cueEnd + 1.4, objEnd + 0.6), tHit};
}

/* 수구가 1적구를 맞은 뒤 지금까지 맞힌 쿠션 수 */
function cushionCount(S, dist){
  if(S.sim && S.cushions){
    // 시뮬레이션이 기록한 쿠션 충돌 시각으로 셉니다 (쿠션 근처 점이 여러 개여도 한 번만)
    const hitDist = S.hitDist!=null ? S.hitDist : S.segs[0];
    const tHit = S.tHit1!=null ? S.tHit1 : 0;
    const span = Math.max(1e-6, S.total - hitDist);
    const tEnd = S.sim.tHit2!=null ? S.sim.tHit2 : S.sim.endT;
    const tNow = tHit + Math.max(0, dist - hitDist)/span * Math.max(0, tEnd - tHit);
    let n=0;
    for(const c of S.cushions){ if(c.t<=tNow+1e-6 && c.t<=tEnd+1e-6) n++; }
    return n;
  }
  let n=0, prevOn=false;
  for(let i=1;i<S.pts.length-1;i++){
    const q=S.pts[i];
    const onRail = q.x<=RU+0.03||q.x>=8-RU-0.03||q.y<=RU+0.03||q.y>=4-RU-0.03;
    if(i>=2 && onRail && !prevOn && dist >= distToSegEnd(S, i-1)-1e-6) n++;
    prevOn = onRail;
  }
  return n;
}

/* 플레이어 */
function makePlayer(cv, getState, bar){
  const P = {time:0, playing:false, speed:1, last:0, raf:0, end:10, key:""};
  const btn=(cls,txt)=>{const b=document.createElement("button"); b.className="btn animbtn "+cls; b.textContent=txt; bar.appendChild(b); return b;};
  const bPlay=btn("gold","▶ 치기"), bReplay=btn("","↻ 다시 보기"), bPause=btn("","⏸ 일시정지");
  const sp=document.createElement("span"); sp.className="small speed"; sp.innerHTML="속도 "; bar.appendChild(sp);
  [0.5,1,2].forEach(v=>{ const b=document.createElement("button"); b.className="chip spd"+(v===1?" on":""); b.textContent=v+"배"; b.onclick=()=>{P.speed=v; bar.querySelectorAll(".spd").forEach(x=>x.classList.toggle("on",x===b));}; bar.appendChild(b); });
  const note=document.createElement("div"); note.className="small muted animnote"; note.textContent="애니메이션은 선택한 시스템의 당점과 두께로 물리 계산한 경로를 따라 공이 굴러가는 모습입니다. 경로 선은 수구가 2적구를 맞힐 때까지만 그립니다."; bar.parentNode.insertBefore(note, bar.nextSibling);
  function frame(ts){
    if(P.playing){ const dt=P.last? (ts-P.last)/1000 : 0; P.last=ts; P.time += dt*P.speed; }
    const st=getState();
    const r=drawFrame(cv, st.B, st.e, P.time);
    P.end=r.end;
    if(P.playing && P.time>=P.end){ P.playing=false; P.time=P.end; drawFrame(cv, st.B, st.e, P.time); bPause.textContent="⏸ 일시정지"; }
    P.raf=requestAnimationFrame(frame);
  }
  function start(){ P.last=0; P.playing=true; bPause.textContent="⏸ 일시정지"; }
  bPlay.onclick=()=>{ if(P.time>=P.end) P.time=0; start(); };
  bReplay.onclick=()=>{ P.time=0; start(); };
  bPause.onclick=()=>{ if(P.playing){ P.playing=false; bPause.textContent="▶ 계속"; } else { if(P.time>=P.end) P.time=0; start(); } };
  P.reset=()=>{ P.playing=false; P.time=0; P.last=0; bPause.textContent="⏸ 일시정지"; };
  P.seek=(t,play)=>{ P.time=t; P.playing=!!play; P.last=0; };
  P.loop=()=>{ if(!P.raf) P.raf=requestAnimationFrame(frame); };
  cv.addEventListener("pointerdown", ()=>{ P.reset(); });
  return P;
}

const players = {};
function controlsBar(afterEl, id){
  let bar=document.getElementById(id);
  if(!bar){ bar=document.createElement("div"); bar.id=id; bar.className="row animbar"; afterEl.parentNode.insertBefore(bar, afterEl.nextSibling); }
  return bar;
}
window.addEventListener("DOMContentLoaded", ()=>{});
function initAnim(){
  const wrap1 = tableCv.parentNode;
  const bar1 = controlsBar(wrap1, "animBar1");
  players.main = makePlayer(tableCv, ()=>{ const {e}=currentEval(); return {B:BALLS, e}; }, bar1);
  const cv2=$("#table2");
  const bar2 = controlsBar(cv2.parentNode, "animBar2");
  players.photo = makePlayer(cv2, ()=>{
    if(!photoHas) return {B:PHOTO_BALLS, e:null};
    const rec=recommend(PHOTO_BALLS); return {B:PHOTO_BALLS, e: photoSelSys ? rec.all.find(x=>x.id===photoSelSys) : rec.best};
  }, bar2);
  // 배치가 바뀌면 처음으로
  const origRender = renderLayout;
  renderLayout = function(){ origRender(); players.main.reset(); };
  const origPhoto = renderPhotoSide;
  renderPhotoSide = function(){ origPhoto(); players.photo.reset(); };
  [players.main, players.photo].forEach(p=>{ p.loop(); });
  // 버튼/프리셋은 이전 renderLayout을 참조하므로 다시 연결
  $$("#sysbtns").forEach(()=>{});
  window.ANIM = players;
  const h = decodeURIComponent(location.hash.replace(/^#/, ""));
  const m = /(?:^|&)anim=([a-z]+)/.exec(h);
  if(m){ setTimeout(()=>{ applyAnimHash(m[1]); }, 60); }
}
function applyAnimHash(which){
  const p = document.querySelector("#v-photo.on") ? players.photo : players.main;
  const st = p===players.main ? (()=>{const {e}=currentEval(); return {B:BALLS,e};})() : null;
  let tHit = AIM_T+PULL_T+FWD_T, total=6;
  if(st){ const S=buildShot(st.B, st.e); total=S.total/ROLL_SPEED; }
  const map={ aim: AIM_T*0.5, pull: AIM_T+PULL_T*0.85, strike: tHit-0.01, roll: tHit + total*0.55, end: tHit+total+1.2 };
  p.seek(map[which]!=null? map[which] : 0, false);
}
window.ANIM_INIT = initAnim;
initAnim();
})();
