/* ===== 공통 ===== */
const $ = (s, r=document)=>r.querySelector(s);
const $$ = (s, r=document)=>Array.from(r.querySelectorAll(s));
const byId = id => SYS.find(s=>s.id===id);
const esc = t => String(t==null?"":t).replace(/[&<>"]/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));

/* 테이블 좌표: x 0..8 (왼쪽→오른쪽), y 0..4 (아래→위), 단위 = 다이아몬드 1칸 */
const BALLS = { cue:{x:6.0,y:0.3}, b1:{x:7.3,y:1.2}, b2:{x:4.5,y:3.7} };
const PRESETS = {
  fh:{cue:{x:6.0,y:0.3}, b1:{x:7.3,y:1.2}, b2:{x:4.5,y:3.7}},
  plus2:{cue:{x:5.0,y:0.4}, b1:{x:7.1,y:1.3}, b2:{x:3.0,y:0.4}},
  open:{cue:{x:3.0,y:0.6}, b1:{x:4.5,y:1.5}, b2:{x:3.0,y:3.3}}
};
let shotMode = "auto";
let selectedSys = null;
// 경로 선은 시스템 버튼을 눌렀을 때만 보여 줍니다 (공 배치 중·배치 뒤에는 숨김)
let pathShown = false, photoPathShown = false, placingBalls = false;

/* ===== 테이블 그리기 ===== */
const TW = 1200, TH = 680;
const M = 92; // 테두리 두께
const PW = TW - 2*M, PH = TH - 2*M;
const U = PW/8;
const PX = x => M + x*U;
const PY = y => M + (4-y)*U;
const BR = U*0.108; // 공 반지름

function rr(ctx,x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}

let clothPattern = null;
function makeCloth(ctx){
  const c = document.createElement("canvas"); c.width=160; c.height=160; const g=c.getContext("2d");
  g.fillStyle="#1c7a4c"; g.fillRect(0,0,160,160);
  for(let i=0;i<2600;i++){ const v=Math.random(); g.fillStyle = v>.5 ? "rgba(255,255,255,"+(Math.random()*0.05)+")" : "rgba(0,0,0,"+(Math.random()*0.07)+")"; g.fillRect(Math.random()*160, Math.random()*160, 1.2, 1.2);}
  return ctx.createPattern(c,"repeat");
}

function drawTableBase(ctx){
  // 바깥 나무 프레임
  const wood = ctx.createLinearGradient(0,0,TW,TH);
  wood.addColorStop(0,"#7a4a26"); wood.addColorStop(.25,"#4a2a15"); wood.addColorStop(.5,"#6b3f1f"); wood.addColorStop(.75,"#3d2210"); wood.addColorStop(1,"#6a3d1d");
  ctx.save(); rr(ctx,6,6,TW-12,TH-12,34); ctx.fillStyle=wood; ctx.fill();
  ctx.lineWidth=3; ctx.strokeStyle="#d9b36a"; ctx.stroke();
  rr(ctx,14,14,TW-28,TH-28,28); ctx.lineWidth=1.2; ctx.strokeStyle="rgba(255,236,180,.55)"; ctx.stroke();
  // 나무결
  ctx.clip();
  for(let i=0;i<70;i++){ ctx.beginPath(); const y=Math.random()*TH; ctx.moveTo(0,y); ctx.bezierCurveTo(TW*.3,y+Math.random()*20-10,TW*.6,y+Math.random()*20-10,TW,y+Math.random()*10-5); ctx.strokeStyle="rgba(0,0,0,"+(Math.random()*.18)+")"; ctx.lineWidth=Math.random()*2+.4; ctx.stroke(); }
  ctx.restore();
  // 광택
  const gloss = ctx.createLinearGradient(0,0,0,TH); gloss.addColorStop(0,"rgba(255,255,255,.18)"); gloss.addColorStop(.12,"rgba(255,255,255,0)"); gloss.addColorStop(1,"rgba(0,0,0,.25)");
  rr(ctx,6,6,TW-12,TH-12,34); ctx.fillStyle=gloss; ctx.fill();

  // 쿠션
  const cushOut = 30;
  const cg = ctx.createLinearGradient(0,M-cushOut,0,M);
  ctx.save();
  rr(ctx, M-cushOut, M-cushOut, PW+2*cushOut, PH+2*cushOut, 10);
  const cushion = ctx.createLinearGradient(0, M-cushOut, 0, M+PH+cushOut);
  cushion.addColorStop(0,"#2aa86c"); cushion.addColorStop(.5,"#1d8a57"); cushion.addColorStop(1,"#12603b");
  ctx.fillStyle=cushion; ctx.fill();
  ctx.restore();

  // 천
  if(!clothPattern) clothPattern = makeCloth(ctx);
  ctx.save();
  ctx.beginPath(); ctx.rect(M,M,PW,PH); ctx.clip();
  const felt = ctx.createRadialGradient(TW/2, TH/2, 80, TW/2, TH/2, PW*.65);
  felt.addColorStop(0,"#2fa86a"); felt.addColorStop(.55,"#1f8a55"); felt.addColorStop(1,"#12603a");
  ctx.fillStyle=felt; ctx.fillRect(M,M,PW,PH);
  ctx.globalAlpha=.55; ctx.fillStyle=clothPattern; ctx.fillRect(M,M,PW,PH); ctx.globalAlpha=1;
  // 조명 반사
  const lamp = ctx.createRadialGradient(TW*.42, TH*.35, 10, TW*.45, TH*.4, PW*.55);
  lamp.addColorStop(0,"rgba(255,255,240,.16)"); lamp.addColorStop(1,"rgba(255,255,255,0)");
  ctx.fillStyle=lamp; ctx.fillRect(M,M,PW,PH);
  // 쿠션 그림자
  const sh = 16;
  let g = ctx.createLinearGradient(0,M,0,M+sh); g.addColorStop(0,"rgba(0,0,0,.38)"); g.addColorStop(1,"rgba(0,0,0,0)"); ctx.fillStyle=g; ctx.fillRect(M,M,PW,sh);
  g = ctx.createLinearGradient(0,M+PH,0,M+PH-sh); g.addColorStop(0,"rgba(0,0,0,.28)"); g.addColorStop(1,"rgba(0,0,0,0)"); ctx.fillStyle=g; ctx.fillRect(M,M+PH-sh,PW,sh);
  g = ctx.createLinearGradient(M,0,M+sh,0); g.addColorStop(0,"rgba(0,0,0,.32)"); g.addColorStop(1,"rgba(0,0,0,0)"); ctx.fillStyle=g; ctx.fillRect(M,M,sh,PH);
  g = ctx.createLinearGradient(M+PW,0,M+PW-sh,0); g.addColorStop(0,"rgba(0,0,0,.32)"); g.addColorStop(1,"rgba(0,0,0,0)"); ctx.fillStyle=g; ctx.fillRect(M+PW-sh,M,sh,PH);
  ctx.restore();
  // 쿠션 날 하이라이트
  ctx.strokeStyle="rgba(255,255,255,.12)"; ctx.lineWidth=2; ctx.strokeRect(M-1,M-1,PW+2,PH+2);

  // 다이아몬드 (자개 느낌)
  const dia = (x,y,rot)=>{ ctx.save(); ctx.translate(x,y); ctx.rotate(rot); const s=9;
    const pg=ctx.createLinearGradient(-s,-s,s,s); pg.addColorStop(0,"#ffffff"); pg.addColorStop(.5,"#f3ead2"); pg.addColorStop(1,"#c9b98f");
    ctx.beginPath(); ctx.moveTo(0,-s*1.25); ctx.lineTo(s*.8,0); ctx.lineTo(0,s*1.25); ctx.lineTo(-s*.8,0); ctx.closePath();
    ctx.fillStyle=pg; ctx.shadowColor="rgba(255,240,200,.8)"; ctx.shadowBlur=6; ctx.fill(); ctx.shadowBlur=0; ctx.lineWidth=1; ctx.strokeStyle="#8c7440"; ctx.stroke(); ctx.restore(); };
  const railMid = cushOut/2;
  for(let i=1;i<=7;i++){ dia(PX(i), M-railMid, 0); dia(PX(i), M+PH+railMid, 0); }
  for(let j=1;j<=3;j++){ dia(M-railMid, PY(j), Math.PI/2); dia(M+PW+railMid, PY(j), Math.PI/2); }
  // 코너 장식 (금속 느낌)
  [[M-cushOut,M-cushOut],[M+PW+cushOut,M-cushOut],[M-cushOut,M+PH+cushOut],[M+PW+cushOut,M+PH+cushOut]].forEach(([x,y])=>{
    const mg=ctx.createRadialGradient(x-4,y-4,2,x,y,16); mg.addColorStop(0,"#fff4cc"); mg.addColorStop(.5,"#d4af55"); mg.addColorStop(1,"#7a5a1e");
    ctx.beginPath(); ctx.arc(x,y,13,0,Math.PI*2); ctx.fillStyle=mg; ctx.fill(); ctx.strokeStyle="#5a4116"; ctx.stroke();
  });
}

const BALL_COLORS = {
  cue:{hi:"#ffffff", mid:"#f4f1e8", edge:"#b9b3a4", dark:"#6f6a5e"},
  b1:{hi:"#fff9c4", mid:"#f6c81e", edge:"#c9920a", dark:"#6e4c03"},
  b2:{hi:"#ffb3a8", mid:"#d9261c", edge:"#8e100b", dark:"#420503"}
};
function drawBall(ctx, x, y, kind, r=BR, label){
  const c = BALL_COLORS[kind];
  // 그림자
  ctx.save(); ctx.beginPath(); ctx.ellipse(x+r*.25, y+r*.45, r*1.15, r*.75, 0, 0, Math.PI*2); ctx.fillStyle="rgba(0,0,0,.35)"; ctx.filter="blur(3px)"; ctx.fill(); ctx.restore();
  const g = ctx.createRadialGradient(x-r*.38, y-r*.42, r*.08, x, y, r*1.05);
  g.addColorStop(0,c.hi); g.addColorStop(.35,c.mid); g.addColorStop(.85,c.edge); g.addColorStop(1,c.dark);
  ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fillStyle=g; ctx.fill();
  // 반사광 (아래쪽 반사)
  const rg = ctx.createRadialGradient(x+r*.35, y+r*.45, 0, x+r*.35, y+r*.45, r*.55);
  rg.addColorStop(0,"rgba(255,255,255,.28)"); rg.addColorStop(1,"rgba(255,255,255,0)");
  ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fillStyle=rg; ctx.fill();
  // 하이라이트
  ctx.save(); ctx.translate(x-r*.38, y-r*.42); ctx.rotate(-.5); ctx.beginPath(); ctx.ellipse(0,0,r*.30,r*.18,0,0,Math.PI*2);
  const hg=ctx.createRadialGradient(0,0,0,0,0,r*.3); hg.addColorStop(0,"rgba(255,255,255,.98)"); hg.addColorStop(1,"rgba(255,255,255,0)"); ctx.fillStyle=hg; ctx.fill(); ctx.restore();
  // 반짝이
  ctx.save(); ctx.translate(x-r*.45, y-r*.5); ctx.strokeStyle="rgba(255,255,255,.9)"; ctx.lineWidth=1.2;
  ctx.beginPath(); ctx.moveTo(-r*.22,0); ctx.lineTo(r*.22,0); ctx.moveTo(0,-r*.22); ctx.lineTo(0,r*.22); ctx.stroke(); ctx.restore();
  if(kind!=="cue"){ ctx.beginPath(); ctx.arc(x+r*.42,y-r*.05,r*.2,0,Math.PI*2); ctx.fillStyle="rgba(255,255,255,.85)"; ctx.fill(); }
  ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.strokeStyle="rgba(0,0,0,.35)"; ctx.lineWidth=1; ctx.stroke();
  if(label){ ctx.font="600 20px Pretendard, sans-serif"; ctx.textAlign="center"; ctx.lineWidth=4; ctx.strokeStyle="rgba(0,40,20,.75)"; ctx.strokeText(label,x,y+r+24); ctx.fillStyle="#fff"; ctx.fillText(label,x,y+r+24); }
}

function labelBox(ctx, x, y, text, color="#fff3b0"){
  ctx.font="700 21px Pretendard, sans-serif"; const w=ctx.measureText(text).width+18;
  ctx.save(); rr(ctx,x-w/2,y-17,w,34,9); ctx.fillStyle="rgba(20,14,4,.82)"; ctx.fill(); ctx.strokeStyle=color; ctx.lineWidth=1.5; ctx.stroke();
  ctx.fillStyle=color; ctx.textAlign="center"; ctx.textBaseline="middle"; ctx.fillText(text,x,y+1); ctx.restore();
}

/* ===== 배치 해석 ===== */
// 좌표계를 돌려서 항상: 첫 쿠션 = 오른쪽 짧은 쿠션, 수구가 아래쪽 긴 쿠션에 가깝게.
function orient(B){
  let p = {cue:{...B.cue}, b1:{...B.b1}, b2:{...B.b2}};
  let flipX=false, flipY=false;
  if(p.b1.x < 4){ flipX=true; for(const k in p) p[k].x = 8-p[k].x; }
  if(p.cue.y > 2){ flipY=true; for(const k in p) p[k].y = 4-p[k].y; }
  return {p, flipX, flipY, back:(q)=>({x: flipX? 8-q.x : q.x, y: flipY? 4-q.y : q.y})};
}
function fhCueNumber(c){ // 양빵당구 45: 코너 50. 장쿠션 출발(50 이하)은 1칸에 5씩, 단쿠션 출발(50 이상)은 1칸에 10씩
  if(c.x >= 4 || c.y < 0.6) return 50 - (8-c.x)*5;
  return 50 + c.y*10;
}
function p2CueNumber(c){ return (8-c.x)*10; } // 오른쪽 코너 0, 왼쪽 코너 80
function arrivalTop(b2){ return (8-b2.x)*10; }
function arrivalBottom(b2){ return (8-b2.x)*10; }

function shotGuess(B){
  if(shotMode!=="auto") return shotMode;
  const C=B.cue, A=B.b1, D=B.b2;
  const nearRail = Math.min(A.x, 8-A.x, A.y, 4-A.y) < 0.35;
  if(nearRail && Math.hypot(A.x-D.x, A.y-D.y) < 1.2) return "뱅크";
  const ux=A.x-C.x, uy=A.y-C.y, L=Math.hypot(ux,uy)||1;
  const vx=D.x-A.x, vy=D.y-A.y, M2=Math.hypot(vx,vy)||1;
  const cos=(ux*vx+uy*vy)/(L*M2);
  if(cos < -0.3) return "뒤돌리기";
  if(cos > 0.6) return "앞돌리기";
  return "옆돌리기";
}

/* ===== 배치에 시스템 적용 ===== */
function layoutEval(id, B){
  const O = orient(B); const p=O.p;
  const shot = shotGuess(B);
  const bankish = shot==="뱅크";
  const r = {id, ok:false, why:"", steps:[], aim:null, arrival:null, path:[], labels:[], numbers:[], score:0};
  const cue=p.cue, b1=p.b1, b2=p.b2;
  const ballFirst = !bankish;
  if(id==="fh" || id==="fhcorr"){
    if(!ballFirst){ r.why="쿠션을 먼저 맞히는 뱅크 모양으로 보여서 공을 먼저 맞히는 이 계산과 맞지 않습니다."; return r; }
    const S = fhCueNumber(cue);
    const A = b2.y >= 2 ? arrivalTop(b2) : arrivalBottom(b2);
    let aim = S - A, note="";
    if(id==="fhcorr"){ const c=corrOf(S); aim += c; note = " (보정값 "+(c>0?"+":"")+fmt(c)+")"; }
    r.steps = ["수구수 = "+fmt(S), "3쿠션수(2적구 자리) = "+fmt(A), (id==="fhcorr"?"1쿠션수 = 수구수 − 3쿠션수 + 보정값"+note:"1쿠션수 = 수구수 − 3쿠션수")+" → "+fmt(S)+" − "+fmt(A)+note+" = "+fmt(aim)];
    if(aim < 0 || aim > 60){ r.why="계산된 1쿠션수 "+fmt(aim)+"가 오른쪽 짧은 쿠션 범위(0~40, 넘어가면 긴 쿠션)를 크게 벗어납니다."; return r; }
    r.ok=true; r.aim=aim; r.arrival=A;
    // 1쿠션 위치: 오른쪽 짧은 쿠션, 아래 코너 0, 위로 10씩
    let aimPt = aim<=40 ? {x:8, y:aim/10} : {x:8-(aim-40)/10, y:4};
    const arrPt = b2.y>=2 ? {x:8-A/10, y:4} : {x:8-A/10, y:0};
    r.path = [cue, b1, aimPt, {x:0, y: aimPt.y + (0-aimPt.x)*(arrPt.y-aimPt.y)/((arrPt.x-aimPt.x)||1)}, arrPt].slice(0,3).concat([arrPt]);
    // 경로: 수구→1적구→1쿠션→(왼쪽 쿠션 근처)→도착
    const leftY = aimPt.y + (0-aimPt.x)*(arrPt.y-aimPt.y)/((arrPt.x-aimPt.x)||1);
    r.path = [cue,b1,aimPt];
    if(leftY>=0 && leftY<=4 && b2.y>=2) r.path.push({x:0,y:leftY});
    r.path.push({x:b2.x,y:b2.y});
    r.labels=[{pt:aimPt, text:"1쿠션 "+fmt(aim)},{pt:{x:b2.x,y:b2.y}, text:"도착 "+fmt(A)}];
    r.numbers = fhNumbers();
  } else if(id==="plus2"){
    if(!ballFirst){ r.why="뱅크 모양이면 코너·뱅크용 플러스투(도착 = 출발 ÷ 2)를 보세요."; return r; }
    const S = p2CueNumber(cue);
    const A = b2.y < 2 ? arrivalBottom(b2) : arrivalTop(b2);
    const aim = A - S;
    r.steps = ["수구수 = "+fmt(S), "3쿠션수(2적구 자리) = "+fmt(A), "1쿠션수 = 3쿠션수 − 수구수 (도착 = 수구수 + 1쿠션수) → "+fmt(A)+" − "+fmt(S)+" = "+fmt(aim)];
    if(S<20 || S>50){ r.why="수구수 "+fmt(S)+"가 자료의 적용 범위(20~50) 밖입니다."+(S<20?" 5~15는 '플러스투 짧은각' 표를 보세요.":""); return r; }
    if(aim<20 || aim>80){ r.why="계산된 1쿠션수 "+fmt(aim)+"가 짧은 쿠션의 1쿠션 범위(20~)를 벗어납니다."; return r; }
    r.ok=true; r.aim=aim; r.arrival=A;
    // 단쿠션 1쿠션수: 첫 반 칸 20, 반 칸마다 10 → y = 0.5 + (aim-20)/20
    const yA = 0.5 + (aim-20)/20;
    const aimPt={x:8,y:Math.min(4,yA)};
    r.path=[cue,b1,aimPt,{x:Math.max(0, 8 - (4-aimPt.y)*1.1), y:4}];
    if(b2.y<2){ r.path.push({x:0, y:2.2}); r.path.push({x:b2.x,y:b2.y}); } else r.path.push({x:b2.x,y:b2.y});
    r.labels=[{pt:aimPt,text:"1쿠션 "+fmt(aim)},{pt:{x:b2.x,y:b2.y},text:"도착 "+fmt(A)}];
    r.numbers = p2Numbers();
  } else if(id==="half"){
    if(!ballFirst){ r.why="공을 먼저 맞히는 옆돌리기용 계산입니다."; return r; }
    const S = fhCueNumber(cue)/10, A = (b2.y>=2? arrivalTop(b2): arrivalBottom(b2))/10;
    const aim = S - A;
    r.steps=["출발값 = "+fmt(S)+" (파이브앤하프 번호를 10으로 나눈 포인트 단위)", "도착 = "+fmt(A), "1쿠션수 = 출발값 − 도착 → "+fmt(S)+" − "+fmt(A)+" = "+fmt(aim)];
    if(aim<0 || aim>6){ r.why="계산된 1쿠션수 "+fmt(aim)+"가 짧은 쿠션 범위를 벗어납니다."; return r; }
    r.ok=true; r.aim=aim;
    const aimPt={x:8,y:Math.min(4,aim)};
    r.path=[cue,b1,aimPt,{x:b2.x,y:b2.y}];
    r.labels=[{pt:aimPt,text:"1쿠션 "+fmt(aim)}];
    r.numbers = fhNumbers(true);
  } else if(id==="two3"){
    const S = fhCueNumber(cue);
    const A = S*2/3;
    r.steps=["수구수 = "+fmt(S), "3쿠션수 = 수구수 × 2/3 → "+fmt(S)+" × 2/3 = "+fmt(A), "1쿠션은 긴 쿠션 코너 쪽(0)"];
    r.ok=true; r.arrival=A;
    r.path=[cue,b1,{x:8,y:0},{x:0,y:1.2},{x:8-(A)/10,y:4}];
    r.labels=[{pt:{x:8-(A)/10,y:4},text:"예상 도착 "+fmt(A)}];
    r.numbers = fhNumbers();
    r.note="이 시스템은 겨냥점을 계산하기보다, 코너 쪽을 쳤을 때 도착하는 곳을 알려 줍니다. 2적구가 예상 도착 근처에 있는지 비교해 보세요.";
  } else if(id==="plus2bank"){
    if(!bankish){ r.why="코너·뱅크용 계산입니다. 지금 배치는 공을 먼저 맞히는 모양으로 보입니다."; return r; }
    r.why="코너·뱅크 번호(−10~20)는 배치에서 자동으로 읽는 기준을 자료에서 확인하지 못해, 시스템 사전의 표로 확인하세요."; return r;
  }
  if(r.ok){
    applyPhysics(r, B, id, O);
  }
  if(false){
    makeThreeCushion(r, p, id);
    r.path = r.path.map(O.back); r.labels = r.labels.map(l=>({...l, pt:O.back(l.pt)}));
    r.cushions = r.cushions.map(O.back);
    r.flip = O;
  }
  return r;
}
function fhNumbers(div10){ const d=div10?10:1; const n={bottom:[], right:[], top:[]};
  for(let x=0;x<=8;x++){ n.bottom.push({x, y:0, t:fmt((50-(8-x)*5)/d)}); n.top.push({x, y:4, t:fmt(((8-x)*10)/d)}); }
  for(let y=0;y<=4;y++) n.right.push({x:8,y,t:fmt(y*10/d)});
  return n; }
function p2Numbers(){ const n={bottom:[], right:[], top:[]};
  for(let x=0;x<=8;x++){ n.bottom.push({x,y:0,t:fmt((8-x)*10)}); n.top.push({x,y:4,t:fmt((8-x)*10)}); }
  for(let y=0;y<=4;y+=0.5) n.right.push({x:8,y,t: y===0?"0":fmt(20+(y-0.5)*20)});
  return n; }

/* 추천 후보 */
const LAYOUT_SYSTEMS = [
  {id:"fh", btn:"파이브앤하프"},
  {id:"fhcorr", btn:"파이브앤하프+보정"},
  {id:"plus2", btn:"플러스투"},
  {id:"half", btn:"하프(무회전)"},
  {id:"two3", btn:"무회전 2/3"},
  {id:"plus2bank", btn:"플러스투 코너·뱅크"}
];
function simplicityOf(id, B){
  const s = byId(id); let v = s.simplicity||3;
  if(id==="fhcorr") v = 3;
  return v;
}
function evaluateAll(B){
  const shot = shotGuess(B);
  return LAYOUT_SYSTEMS.map(ls=>{
    const e = layoutEval(ls.id, B); e.btn = ls.btn; e.sys = byId(ls.id);
    let sc = 0;
    if(e.ok){
      sc = 50 + simplicityOf(ls.id, B)*6;
      const fam = e.sys.fam.join(" ");
      if(shot==="옆돌리기" && /옆돌리기|파이브앤하프/.test(fam)) sc += 10;
      if(shot==="뒤돌리기" && /뒤돌리기|파이브앤하프/.test(fam)) sc += 10;
      if(shot==="앞돌리기" && /앞돌리기|플러스/.test(fam)) sc += 10;
      if(ls.id==="fhcorr"){ const S=fhCueNumber(orient(B).p.cue); if(Math.abs(S-50)<5) sc -= 8; }
      if(ls.id==="half") sc += 4; // 회전이 없어 재현이 쉬움
      if(ls.id==="two3") sc -= 6;
    }
    e.score = sc; return e;
  });
}
function recommend(B){
  const all = evaluateAll(B);
  const ok = all.filter(e=>e.ok).sort((a,b)=>b.score-a.score);
  return {all, best: ok[0]||null, shot: shotGuess(B)};
}

/* ===== 당점 · 두께 ===== */
function tipForFH(S, A){ // 양빵당구 46 표
  if(S<35) return {h:1.5, text:"1시 30분 3팁"};
  if(S<45) return A<20?{h:1.5,text:"1시 30분 3팁"}:{h:2,text:"2시 3팁"};
  if(A<20) return {h:1.5,text:"1시 30분 3팁"};
  if(A<35) return {h:2,text:"2시 3팁"};
  if(A<=50) return {h:2.5,text:"2시 30분 3팁"};
  return {h:3,text:"3시 3팁"};
}
function tipInfo(e, B){
  B = B || BALLS;
  const sys = e.sys || byId(e.id);
  if((e.id==="fh"||e.id==="fhcorr") && e.ok){
    const S = fhCueNumber(orient(B).p.cue); const t = tipForFH(S, e.arrival);
    return {h:t.h, tips:3, text:t.text+" (양빵당구 46 당점 표)", alt:"himusic은 50 출발 기준 2시 반 3팁이라고 적어 자료끼리 다릅니다."};
  }
  if(sys.tip) return {...sys.tip, alt:null};
  return null;
}
function thicknessInfo(e, B){
  B = B || BALLS;
  const sys = e.sys || byId(e.id);
  // 시뮬레이션이 있으면 실제 맞은 두께를 씁니다(문장·그림·고스트볼·물리가 같은 값).
  if(e && e.thSim!=null){ const v=Math.max(0.5, Math.round(e.thSim*2)/2); return {v, text: fmt(v)+"/8", known:false, estimated:true, sim:true, doc: sys.th||null}; }
  if(sys.th) return {v:sys.th, text: fmt(sys.th)+"/8", known:true, estimated:false};
  if(e && e.thSim!=null){ const v=Math.max(0.5, Math.round(e.thSim*2)/2); return {v, text: fmt(v)+"/8", known:false, estimated:true, sim:true}; }
  const est = estimateThickness(e, B);
  return {v:est, text: fmt(est)+"/8", known:false, estimated:true};
}
/* 자료에 두께가 없을 때: 수구→1적구 방향과 1적구→1쿠션 방향이 꺾이는 각도로 추정.
   무회전 충돌 근사(수구는 충돌 뒤 접선 방향으로 나감): 두께 비율 = 1 − cos(꺾인 각). 8등분 단위 반올림. */
function estimateThickness(e, B){
  if(!e || !e.ok || !e.path || e.path.length<3) return 4;
  const cue=B.cue, b1=B.b1, nx=e.path[2];
  const ix=b1.x-cue.x, iy=b1.y-cue.y, ox=nx.x-b1.x, oy=nx.y-b1.y;
  const li=Math.hypot(ix,iy)||1, lo=Math.hypot(ox,oy)||1;
  let c=(ix*ox+iy*oy)/(li*lo); c=Math.max(-1,Math.min(1,c));
  const defl=Math.acos(c);
  let f = defl>=Math.PI/2 ? 1 : 1-Math.cos(defl);
  let v = Math.round(f*8*2)/2;
  return Math.max(1, Math.min(7.5, v));
}
function clockText(h){
  if(h>=12) return "12시";
  const hh=Math.floor(h), m=Math.round((h-hh)*60);
  return m ? hh+"시 "+m+"분" : hh+"시";
}
function shotSentence(e, B){
  const tip = tipInfo(e, B), th = thicknessInfo(e, B);
  let a;
  if(!tip) a = "수구 당점은 이 시스템 자료에 적혀 있지 않고";
  else if(/무회전/.test(tip.text)) a = "수구는 "+clockText(tip.h)+" 방향 "+(tip.tips? fmt(tip.tips)+"팁 ":"")+"(무회전)으로 치고";
  else a = "수구는 "+clockText(tip.h)+" 방향 "+fmt(tip.tips)+"팁으로 치고";
  const b = "1적구는 "+(th.estimated?"약 ":"")+th.text+" 두께로 치면 됩니다.";
  return {text: a+", "+b, tip, th};
}

function drawTipBall(cv, tip){
  const ctx = cv.getContext("2d"); const W=cv.width, H=cv.height; ctx.clearRect(0,0,W,H);
  const cx=W/2, cy=H/2+6, r=W*0.36;
  // 배경
  const bg=ctx.createRadialGradient(cx,cy,r*.5,cx,cy,W*.5); bg.addColorStop(0,"rgba(232,195,106,.12)"); bg.addColorStop(1,"rgba(0,0,0,0)"); ctx.fillStyle=bg; ctx.fillRect(0,0,W,H);
  drawBall(ctx,cx,cy,"cue",r);
  // 시계 눈금
  ctx.strokeStyle="rgba(255,240,200,.55)"; ctx.fillStyle="#f3e2ad"; ctx.font="600 15px Pretendard, sans-serif"; ctx.textAlign="center"; ctx.textBaseline="middle";
  for(let h=1;h<=12;h++){ const a=(h/12)*Math.PI*2 - Math.PI/2; const r1=r*1.12, r2=r*1.2;
    ctx.beginPath(); ctx.moveTo(cx+Math.cos(a)*r1, cy+Math.sin(a)*r1); ctx.lineTo(cx+Math.cos(a)*r2, cy+Math.sin(a)*r2); ctx.stroke();
    ctx.fillText(String(h), cx+Math.cos(a)*r*1.36, cy+Math.sin(a)*r*1.36); }
  ctx.fillStyle="rgba(255,255,255,.55)"; ctx.font="500 12px Pretendard, sans-serif"; ctx.fillText("12시 = 위(상단)", cx, 12);
  if(!tip){ ctx.fillStyle="#ffd2a1"; ctx.font="600 15px Pretendard, sans-serif"; ctx.fillText("자료에 당점 없음", cx, cy); return; }
  const a=(tip.h/12)*Math.PI*2 - Math.PI/2; const d=Math.min(1,(tip.tips||0)/4)*r*0.72;
  const tx=cx+Math.cos(a)*d, ty=cy+Math.sin(a)*d;
  // 팁 자국
  ctx.save(); ctx.shadowColor="#ff4d4d"; ctx.shadowBlur=16;
  const tg=ctx.createRadialGradient(tx-3,ty-3,1,tx,ty,r*.17); tg.addColorStop(0,"#ffd1d1"); tg.addColorStop(.4,"#ff3b3b"); tg.addColorStop(1,"#8a0d0d");
  ctx.beginPath(); ctx.arc(tx,ty,r*.15,0,Math.PI*2); ctx.fillStyle=tg; ctx.fill(); ctx.restore();
  ctx.beginPath(); ctx.arc(tx,ty,r*.2,0,Math.PI*2); ctx.strokeStyle="rgba(255,230,150,.95)"; ctx.lineWidth=2; ctx.stroke();
  // 중심 표시
  ctx.beginPath(); ctx.arc(cx,cy,2.5,0,Math.PI*2); ctx.fillStyle="rgba(0,0,0,.45)"; ctx.fill();
}
function drawThickness(cv, B, th){
  const ctx=cv.getContext("2d"); const W=cv.width, H=cv.height; ctx.clearRect(0,0,W,H);
  // 두께 n/8 = 수구 쪽에서 볼 때 수구가 1적구를 가리는 폭 ÷ 1적구 지름.
  // 4/8 = 절반(하프), 8/8 = 꽉 맞음, 아주 얇으면 초나미.
  // 옆에서 본 그림이 아니라 정면(수구 쪽)에서 본 모습이라, 두 공이 같은 크기로 옆으로 겹칩니다.
  const r=W*0.165, ox=W*0.50, cy=H*0.36;
  const f=Math.max(0, Math.min(1, th.v/8));
  const off=2*r*(1-f);           // 수구 중심이 1적구 중심에서 옆으로 벗어난 거리
  const gx=ox-off;              // 수구(점선)는 왼쪽으로 비껴 맞음
  // 1적구
  drawBall(ctx, ox, cy, "b1", r);
  // 수구: 반투명 + 점선
  ctx.save();
  ctx.beginPath(); ctx.arc(gx, cy, r, 0, Math.PI*2);
  ctx.fillStyle="rgba(255,255,255,.38)"; ctx.fill();
  ctx.setLineDash([5,4]); ctx.strokeStyle="#ffffff"; ctx.lineWidth=1.8; ctx.stroke(); ctx.setLineDash([]);
  ctx.restore();
  // 가려지는 폭: 1적구의 왼쪽 끝 ~ 수구의 오른쪽 끝
  const L=ox-r, Rr=Math.min(ox+r, gx+r);
  const yb=cy+r+16;
  ctx.strokeStyle="rgba(255,255,255,.45)"; ctx.lineWidth=1.2;
  // 1적구 지름 전체 (아래 기준선)
  ctx.beginPath(); ctx.moveTo(ox-r, yb+16); ctx.lineTo(ox+r, yb+16); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ox-r, yb+11); ctx.lineTo(ox-r, yb+21); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ox+r, yb+11); ctx.lineTo(ox+r, yb+21); ctx.stroke();
  ctx.fillStyle="#cfe3d8"; ctx.font="500 11px Pretendard, sans-serif"; ctx.textAlign="center";
  ctx.fillText("1적구 지름", ox, yb+34);
  if(Rr>L+0.5){
    ctx.strokeStyle="#ffe27a"; ctx.lineWidth=5; ctx.lineCap="butt";
    ctx.beginPath(); ctx.moveTo(L, yb); ctx.lineTo(Rr, yb); ctx.stroke();
    // 겹친 폭을 공 위에도 세로 점선으로 표시
    ctx.save(); ctx.setLineDash([3,3]); ctx.strokeStyle="rgba(255,226,122,.9)"; ctx.lineWidth=1.2;
    ctx.beginPath(); ctx.moveTo(L, cy-r-6); ctx.lineTo(L, yb); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(Rr, cy-r-6); ctx.lineTo(Rr, yb); ctx.stroke();
    ctx.restore();
  }
  // 들어오는 방향 표시 (왼쪽에서 오른쪽으로)
  ctx.setLineDash([6,5]); ctx.strokeStyle="rgba(255,255,255,.55)"; ctx.lineWidth=1.2;
  ctx.beginPath(); ctx.moveTo(6, cy); ctx.lineTo(Math.max(6, gx-r-4), cy); ctx.stroke(); ctx.setLineDash([]);
  ctx.font="700 16px Pretendard, sans-serif"; ctx.textAlign="center"; ctx.fillStyle="#fff3cc";
  const name = f>=0.97? "꽉 맞음" : f>=0.7? "두껍게" : Math.abs(f-0.5)<0.07 ? "절반(하프)" : f>=0.45? "절반 정도" : f>=0.25? "얇게" : "아주 얇게(초나미)";
  ctx.fillText((th.known? "두께 " : "약 ")+th.text+" · "+name, W/2, H-24);
  ctx.font="500 12px Pretendard, sans-serif"; ctx.fillStyle="#cfe3d8";
  ctx.fillText("점선 원 = 수구 쪽에서 본 수구 · 노란 막대 = 가리는 폭", W/2, H-7);
}


/* ===== 3쿠션 경로 보정 =====
   3쿠션은 2적구를 맞히기 전에 쿠션을 3번 이상 맞혀야 합니다.
   시스템의 1쿠션 겨냥점은 그대로 두고, 쿠션이 3번이 안 되는 개념 경로에 2·3쿠션을 이어 붙입니다.
   도착(3쿠션) 자리는 시스템이 계산한 3쿠션수 자리를 씁니다. 경로는 교육용 개념도입니다. */
function railOf(q){
  const e=0.03;
  if(q.x<=e) return "L"; if(q.x>=8-e) return "R"; if(q.y<=e) return "B"; if(q.y>=4-e) return "T";
  return null;
}
function makeThreeCushion(r, p, id){
  const b2=p.b2;
  const cush=[];
  for(let i=2;i<r.path.length;i++){ const q=r.path[i]; if(railOf(q)) cush.push(i); }
  const top = b2.y>=2;
  const A = (r.arrival!=null) ? r.arrival : (8-b2.x)*10;
  // 3쿠션(도착) 자리: 2적구가 있는 쪽 긴 쿠션
  let third = top ? {x:Math.max(0.3,Math.min(7.7, 8-A/10)), y:4} : {x:Math.max(0.3,Math.min(7.7, 8-A/10)), y:0};
  let pts;
  const c1 = r.path[2];
  if(cush.length>=3){
    pts = r.path.slice(0);
    // 마지막이 쿠션(예상 도착)이면 그 뒤 2적구로 이어 줌
    const last=pts[pts.length-1];
    if(Math.hypot(last.x-b2.x,last.y-b2.y)>0.05) pts.push({x:b2.x,y:b2.y});
  } else {
    if(top){
      // 1쿠션(오른쪽 짧은 쿠션) → 2쿠션(왼쪽 짧은 쿠션) → 3쿠션(위 긴 쿠션) → 2적구
      let y2;
      if(cush.length>=2 && railOf(r.path[cush[1]])==="L") y2 = r.path[cush[1]].y;
      else y2 = c1.y + (0-c1.x)*(4-c1.y)/((third.x-c1.x)||1);
      y2 = Math.max(0.4, Math.min(3.6, y2));
      pts=[r.path[0], r.path[1], c1, {x:0,y:y2}, third];
    } else {
      // 1쿠션 → 2쿠션(위 긴 쿠션) → 3쿠션(왼쪽 짧은 쿠션) → 아래쪽 2적구
      let t2 = (cush.length>=2 && railOf(r.path[cush[1]])==="T") ? r.path[cush[1]] : {x:Math.max(0.6, 8-(4-c1.y)*1.1), y:4};
      let y3 = 2.2;
      if(cush.length>=3) y3 = r.path[cush[2]].y;
      // 왼쪽 쿠션에서 2적구로 가는 선이 자연스럽게
      pts=[r.path[0], r.path[1], c1, t2, {x:0,y:y3}];
    }
    pts.push({x:b2.x,y:b2.y});
  }
  r.path = pts;
  const cs=[];
  for(let i=2;i<pts.length;i++){ if(railOf(pts[i])) cs.push(pts[i]); }
  r.cushions = cs.slice(0, Math.max(3, cs.length));
  // 라벨: 쿠션 번호 + 기존 숫자
  const numLab = (r.labels||[]).find(l=>/^1쿠션/.test(l.text));
  const arrLab = (r.labels||[]).find(l=>/도착/.test(l.text));
  const labs=[];
  r.cushions.forEach((q,i)=>{
    let t=(i+1)+"쿠션";
    if(i===0 && numLab) t += " "+numLab.text.replace(/^1쿠션\s*/,"");
    if(i===2 && arrLab && id!=="two3") t += " · "+arrLab.text;
    if(i===2 && arrLab && id==="two3") t += " · "+arrLab.text;
    labs.push({pt:q, text:t, cush:i+1});
  });
  r.labels = labs;
}


/* ===== 시스템 → 물리 시뮬레이션 =====
   시스템은 1쿠션 겨냥점과 당점(회전)만 정합니다. 그 다음 여러 방향으로 쳐서
   실제로 1쿠션 겨냥점 근처를 지나고, 쿠션을 3번 이상 맞은 뒤 2적구에 닿는 샷을 찾습니다.
   그런 샷이 없으면 이 배치에는 그 시스템이 맞지 않는다고 표시합니다. 경로를 억지로 휘게 하지 않습니다. */
function tipForSystem(id, r, B){
  const sys = byId(id);
  if(id==="fh" || id==="fhcorr"){
    const S = fhCueNumber(orient(B).p.cue); const t = tipForFH(S, r.arrival);
    return {h:t.h, tips:3, text:t.text};
  }
  if(sys && sys.tip) return {...sys.tip};
  return {h:12, tips:1, text:"무회전(상단)"};
}

function applyPhysics(r, B, id, O){
  const aimO = r.path[2];
  const aimPt = O.back(aimO);
  r.aimPt = aimPt;
  r.flip = O;
  const tip = tipForSystem(id, r, B);
  r.tipUsed = tip;
  const base = Math.atan2(B.b1.y-B.cue.y, B.b1.x-B.cue.x);
  const sims = new Map(); // deg -> sim (이번 시스템 평가 안에서 재사용)
  const run=(deg, speed)=>{
    const k=deg.toFixed(3)+'|'+(speed||PHYS.V0);
    if(sims.has(k)) return sims.get(k);
    const a = base + deg*Math.PI/180;
    const s = simulateCached(B, {x:Math.cos(a), y:Math.sin(a)}, tip, speed?{speed}:undefined);
    sims.set(k, s);
    return s;
  };
  const usable=(s)=> s.hitB1 && !s.cushionsBeforeB1 && s.cushions.length;
  const success=(s)=> usable(s) && s.hitB2 && s.cushionsBeforeB2>=3;
  const speeds = [PHYS.V0, 16, 9];
  let best=null, bestAny=null;
  for(const speed of speeds){
    const cands=[];
    const consider=(deg)=>{
      const s=run(deg, speed);
      if(!usable(s)) return;
      const c1=s.cushions[0];
      const d=Math.hypot(c1.x-aimPt.x, c1.y-aimPt.y);
      const rec={deg, s, d, speed};
      if(!bestAny || d<bestAny.d) bestAny=rec;
      if(success(s)) cands.push(rec);
    };
    // 1단계: 1도 간격으로 대략 찾기
    for(let deg=-35; deg<=35; deg+=1) consider(deg);
    // 2단계: 성공한 곳과 겨냥점에 가까운 곳 주변만 0.25도 간격으로 다시 보기
    const centers=cands.map(c=>c.deg);
    if(bestAny) centers.push(bestAny.deg);
    const seen=new Set();
    for(const cdeg of centers){
      for(let k=-3;k<=3;k++){
        const deg=Math.round((cdeg+k*0.25)*4)/4;
        if(deg<-36||deg>36||seen.has(deg)) continue;
        seen.add(deg);
        consider(deg);
      }
    }
    for(const c of cands){ if(!best || c.d<best.d || (c.d===best.d && c.speed===PHYS.V0 && best.speed!==PHYS.V0)) best=c; }
    if(best && best.d<=0.9) break; // 기본 힘으로 되면 다른 힘은 보지 않음
  }
  const TOL = 0.9;
  if(!best || best.d > TOL){
    r.ok=false; r.path=[]; r.labels=[]; r.cushions=[];
    if(best && best.d > TOL) r.why = "이 시스템의 1쿠션 겨냥점("+fmt(r.aim)+")으로 치면, 물리 계산상 쿠션 3번 뒤 2적구에 닿는 길이 나오지 않습니다. 가장 가까운 1쿠션도 겨냥점에서 "+fmt(Math.round(best.d*10)/10)+"칸 떨어집니다.";
    else if(bestAny) r.why = "이 시스템의 당점과 1쿠션 겨냥으로 물리 계산을 해 보면, 쿠션을 3번 이상 맞고 2적구에 닿는 샷이 나오지 않습니다.";
    else r.why = "수구가 1적구를 먼저 맞고 쿠션으로 가는 샷을 찾지 못했습니다.";
    r.simFail = true;
    return;
  }
  const s = best.s;
  r.sim = s;
  r.deg = best.deg;
  r.speed = best.speed;
  // 경로: 수구 궤적 중 2적구를 맞힐 때까지만 (그 뒤의 튕김은 그리지 않음)
  const tEnd = s.tHit2!=null ? s.tHit2 : s.endT;
  r.path = s.cue.filter(p=>p.t<=tEnd+1e-9).map(p=>({x:p.x,y:p.y}));
  r.cushions = s.cushions.filter(c=>c.t<=tEnd+1e-9).map(c=>({x:c.x,y:c.y,rail:c.rail}));
  r.thSim = s.thickness;
  const numLab = (r.labels||[]).find(l=>/^1쿠션/.test(l.text));
  const arrLab = (r.labels||[]).find(l=>/도착/.test(l.text));
  r.labels = r.cushions.slice(0,3).map((q,i)=>{
    let t=(i+1)+"쿠션";
    if(i===0 && numLab) t += " "+numLab.text.replace(/^1쿠션\s*/,"");
    if(i===2 && arrLab) t += " · "+arrLab.text;
    return {pt:q, text:t};
  });
  r.route = r.cushions.map(c=>({R:"단",L:"단",T:"장",B:"장"}[c.rail])).slice(0,3).join("");
}

/* ===== 샷 모양 판별 =====
   수구→1적구 방향과 1적구→2적구 방향을 비교합니다.
   2적구가 진행 방향 앞쪽에 있으면 앞돌리기(오마시), 옆쪽이면 제각돌리기(옆돌리기), 뒤쪽이면 뒤돌리기(우라).
   경계 근처면 가능한 모양을 함께 보여 줍니다. */
function shotTypesOf(B){
  const C=B.cue, A=B.b1, D=B.b2;
  const ux=A.x-C.x, uy=A.y-C.y, L=Math.hypot(ux,uy)||1;
  const vx=D.x-A.x, vy=D.y-A.y, M2=Math.hypot(vx,vy)||1;
  const cos=Math.max(-1,Math.min(1,(ux*vx+uy*vy)/(L*M2)));
  const ang=Math.acos(cos)*180/Math.PI;
  const names={f:"앞돌리기(오마시)", s:"제각돌리기(옆돌리기)", b:"뒤돌리기(우라)"};
  let main = ang<60 ? "f" : ang<=120 ? "s" : "b";
  const list=[main];
  if(Math.abs(ang-60)<=12){ if(main!=="f") list.push("f"); if(main!=="s") list.push("s"); }
  if(Math.abs(ang-120)<=12){ if(main!=="b") list.push("b"); if(main!=="s") list.push("s"); }
  const nearRail = Math.min(A.x, 8-A.x, A.y, 4-A.y) < 0.35;
  const bank = nearRail && Math.hypot(A.x-D.x, A.y-D.y) < 1.2;
  return {ang, list: list.map(k=>names[k]), bank};
}
