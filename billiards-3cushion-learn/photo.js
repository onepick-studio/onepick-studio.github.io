/* ===== 사진 분석 ===== */
const photoCv = $("#photo");
const PHO = { img:null, corners:null, balls:{cue:null,b1:null,b2:null}, scale:1, ox:0, oy:0, clothFound:false };
const PHOTO_BALLS = { cue:{x:5,y:0.45}, b1:{x:7.1,y:1.5}, b2:{x:2.1,y:3.55} };
let photoHas = false;

function loadImageToPhoto(src){
  const im = new Image();
  im.onload = ()=>{ PHO.img = im; detectAll(); };
  im.onerror = ()=>{ $("#photoStatus").textContent = "사진을 열 수 없습니다."; };
  im.src = src;
}
$("#photoFile").onchange = e=>{ const f=e.target.files[0]; if(!f) return; const rd=new FileReader(); rd.onload=()=>loadImageToPhoto(rd.result); rd.readAsDataURL(f); };
$("#samplePhoto").onclick = ()=>loadImageToPhoto(window.SAMPLE_PHOTO);
$("#reDetect").onclick = ()=>{ if(PHO.img) detectAll(); };

function detectAll(){
  const im = PHO.img; const W = Math.min(900, im.width), H = Math.round(im.height * W / im.width);
  const c = document.createElement("canvas"); c.width=W; c.height=H; const g=c.getContext("2d"); g.drawImage(im,0,0,W,H);
  const d = g.getImageData(0,0,W,H).data;
  const isCloth = i => { const r=d[i], gg=d[i+1], b=d[i+2]; const mx=Math.max(r,gg,b), mn=Math.min(r,gg,b);
    // 초록/청록 계열 천
    return gg>60 && gg>r*1.12 && gg>b*1.05 && (mx-mn)>25 || (b>70 && gg>70 && b>r*1.15 && gg>r*1.1 && Math.abs(gg-b)<60); };
  // 천 영역: 가장 큰 덩어리를 찾기 위해 격자로 검사하고 행/열 비율 사용
  const col = new Array(W).fill(0), row = new Array(H).fill(0); let cnt=0;
  for(let y=0;y<H;y+=2) for(let x=0;x<W;x+=2){ if(isCloth((y*W+x)*4)){ col[x]++; row[y]++; cnt++; } }
  PHO.clothFound = cnt > (W*H/4)*0.08;
  let x0=0,x1=W-1,y0=0,y1=H-1;
  if(PHO.clothFound){
    const cmax=Math.max(...col), rmax=Math.max(...row);
    while(x0<W && col[x0] < cmax*0.35) x0++; while(x1>0 && col[x1] < cmax*0.35) x1--;
    while(y0<H && row[y0] < rmax*0.35) y0++; while(y1>0 && row[y1] < rmax*0.35) y1--;
  } else { x0=W*0.08; x1=W*0.92; y0=H*0.1; y1=H*0.9; }
  PHO.corners = [{x:x0,y:y0},{x:x1,y:y0},{x:x1,y:y1},{x:x0,y:y1}];
  // 공 찾기: 천 영역 안에서 색 덩어리
  const inT = (x,y)=> x>=x0-4 && x<=x1+4 && y>=y0-4 && y<=y1+4;
  const cls = i => { const r=d[i], g2=d[i+1], b=d[i+2]; const mx=Math.max(r,g2,b), mn=Math.min(r,g2,b);
    if(isCloth(i)) return null;
    if(mn>165 && mx-mn<45) return "cue";
    if(r>150 && g2>110 && b<120 && r-b>70 && g2-b>40) return "b1";
    if(r>110 && r>g2*1.6 && r>b*1.5) return "b2";
    return null; };
  const seen = new Uint8Array(W*H); const blobs = {cue:[],b1:[],b2:[]};
  for(let y=Math.max(0,y0-4); y<=Math.min(H-1,y1+4); y++) for(let x=Math.max(0,x0-4); x<=Math.min(W-1,x1+4); x++){
    const p=y*W+x; if(seen[p]) continue; const k=cls(p*4); if(!k){ seen[p]=1; continue; }
    // flood fill
    const st=[p]; seen[p]=1; let n=0, sx=0, sy=0, minx=W, maxx=0, miny=H, maxy=0;
    while(st.length){ const q=st.pop(); const qx=q%W, qy=(q-qx)/W; n++; sx+=qx; sy+=qy; if(qx<minx)minx=qx; if(qx>maxx)maxx=qx; if(qy<miny)miny=qy; if(qy>maxy)maxy=qy;
      const nb=[q-1,q+1,q-W,q+W]; for(const t of nb){ if(t<0||t>=W*H||seen[t]) continue; const tx=t%W; if(Math.abs(tx-qx)>1) continue; if(cls(t*4)===k){ seen[t]=1; st.push(t);} else if(!cls(t*4)) seen[t]=1; } }
    const w=maxx-minx+1, h=maxy-miny+1;
    if(n>=18 && w>=5 && h>=5 && w/h<2.2 && h/w<2.2 && n/(w*h)>0.45) blobs[k].push({x:sx/n, y:sy/n, n});
  }
  const found=[];
  for(const k of ["cue","b1","b2"]){ blobs[k].sort((a,b)=>b.n-a.n); PHO.balls[k] = blobs[k][0] || null; if(PHO.balls[k]) found.push(k); }
  PHO.pw=W; PHO.ph=H;
  photoHas = true; photoPathShown = false; photoSelSys = null;
  const names={cue:"흰 공(수구)", b1:"노란 공(1적구)", b2:"빨간 공(2적구)"};
  const miss=["cue","b1","b2"].filter(k=>!PHO.balls[k]).map(k=>names[k]);
  $("#photoStatus").innerHTML = (PHO.clothFound? "당구대 천 영역을 찾았습니다." : "<span class='warn'>천 영역을 확실히 찾지 못해 사진 가운데를 기준으로 잡았습니다. '천 모서리 직접 맞추기'로 맞춰 주세요.</span>")+
    " 찾은 공: "+(found.map(k=>names[k]).join(", ")||"없음")+ (miss.length? " · <span class='warn'>못 찾은 공: "+miss.join(", ")+" → 학습 테이블에서 직접 옮겨 주세요.</span>":"") +
    "<br><span class='muted'>자동 찾기는 조명과 각도에 따라 틀릴 수 있습니다. 표시된 공 위치를 확인해 주세요.</span>";
  applyPhoto();
}

// 사진 좌표 → 테이블 좌표 (네 모서리 기준 쌍선형 역변환: 사각형이면 정확, 원근은 근사)
function photoToTable(px, py){
  const [tl,tr,br,bl] = PHO.corners;
  // 이분 탐색 대신 반복 역산
  let u=0.5, v=0.5;
  for(let it=0; it<30; it++){
    const top={x:tl.x+(tr.x-tl.x)*u, y:tl.y+(tr.y-tl.y)*u}, bot={x:bl.x+(br.x-bl.x)*u, y:bl.y+(br.y-bl.y)*u};
    const left={x:tl.x+(bl.x-tl.x)*v, y:tl.y+(bl.y-tl.y)*v}, right={x:tr.x+(br.x-tr.x)*v, y:tr.y+(br.y-tr.y)*v};
    const cx=top.x+(bot.x-top.x)*v, cy=top.y+(bot.y-top.y)*v;
    const dxu=(tr.x-tl.x)+((br.x-bl.x)-(tr.x-tl.x))*v, dyu=(tr.y-tl.y)+((br.y-bl.y)-(tr.y-tl.y))*v;
    const dxv=(bl.x-tl.x)+((br.x-tr.x)-(bl.x-tl.x))*u, dyv=(bl.y-tl.y)+((br.y-tr.y)-(bl.y-tl.y))*u;
    const ex=px-cx, ey=py-cy; const det=dxu*dyv-dyu*dxv || 1;
    u += (ex*dyv - ey*dxv)/det; v += (dxu*ey - dyu*ex)/det;
  }
  return {x: Math.max(0.1, Math.min(7.9, u*8)), y: Math.max(0.1, Math.min(3.9, (1-v)*4))};
}
function applyPhoto(){
  for(const k of ["cue","b1","b2"]){ if(PHO.balls[k]) PHOTO_BALLS[k] = photoToTable(PHO.balls[k].x, PHO.balls[k].y); }
  drawPhoto(); renderPhotoSide();
}
function drawPhoto(){
  const cv=photoCv, ctx=cv.getContext("2d");
  if(!PHO.img){ ctx.fillStyle="#050807"; ctx.fillRect(0,0,cv.width,cv.height); ctx.fillStyle="#9fb5ab"; ctx.font="24px Pretendard, sans-serif"; ctx.textAlign="center"; ctx.fillText("사진을 올리거나 '샘플 사진으로 시험'을 누르세요", cv.width/2, cv.height/2); return; }
  const W=PHO.pw, H=PHO.ph; cv.width=W; cv.height=H;
  ctx.drawImage(PHO.img,0,0,W,H);
  const cs=PHO.corners; ctx.beginPath(); cs.forEach((p,i)=> i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y)); ctx.closePath();
  ctx.strokeStyle="#ffe27a"; ctx.lineWidth=3; ctx.shadowColor="#ffe27a"; ctx.shadowBlur=10; ctx.stroke(); ctx.shadowBlur=0;
  if($("#editCorners").checked) cs.forEach((p,i)=>{ ctx.beginPath(); ctx.arc(p.x,p.y,12,0,Math.PI*2); ctx.fillStyle="rgba(255,226,122,.85)"; ctx.fill(); ctx.fillStyle="#222"; ctx.font="bold 13px sans-serif"; ctx.textAlign="center"; ctx.fillText(String(i+1),p.x,p.y+4); });
  const col={cue:"#ffffff", b1:"#ffd21e", b2:"#ff4a3d"}, nm={cue:"수구", b1:"1적구", b2:"2적구"};
  for(const k of ["cue","b1","b2"]){ const b=PHO.balls[k]; if(!b) continue; ctx.beginPath(); ctx.arc(b.x,b.y,16,0,Math.PI*2); ctx.strokeStyle=col[k]; ctx.lineWidth=3; ctx.shadowColor=col[k]; ctx.shadowBlur=12; ctx.stroke(); ctx.shadowBlur=0;
    ctx.font="bold 15px Pretendard, sans-serif"; ctx.textAlign="center"; ctx.lineWidth=3; ctx.strokeStyle="rgba(0,0,0,.7)"; ctx.strokeText(nm[k], b.x, b.y-22); ctx.fillStyle=col[k]; ctx.fillText(nm[k], b.x, b.y-22); }
}
let photoSelSys = null;
function renderPhotoSide(){
  const cv=$("#table2");
  if(!photoHas){ drawScene(cv, PHOTO_BALLS, null); $("#recCard2").innerHTML="<p class='muted'>사진을 올리면 여기에 추천 시스템이 나옵니다.</p>"; $("#result2").innerHTML=""; return; }
  const rec = recommend(PHOTO_BALLS);
  let e = photoSelSys ? rec.all.find(x=>x.id===photoSelSys) : rec.best;
  drawScene(cv, PHOTO_BALLS, e);
  renderRec($("#recCard2"), rec, PHOTO_BALLS);
  const prev = selectedSys; selectedSys = photoSelSys;
  renderResult($("#result2"), e, rec, PHOTO_BALLS);
  selectedSys = prev;
  // 사진 쪽 시스템 버튼
  let bar = $("#photoSysBtns");
  if(!bar){ bar=document.createElement("div"); bar.id="photoSysBtns"; bar.className="sysbtns"; $("#result2").parentNode.insertBefore(bar, $("#result2")); }
  bar.innerHTML="";
  LAYOUT_SYSTEMS.forEach(ls=>{ const ev=rec.all.find(x=>x.id===ls.id); const b=document.createElement("button"); b.className="sysbtn"+(photoSelSys===ls.id?" on":"")+(rec.best&&rec.best.id===ls.id?" rec":"");
    b.innerHTML=esc(ls.btn)+"<small>"+(ev.ok?"적용 가능":"적용 어려움")+"</small>"; b.onclick=()=>{ photoSelSys=ls.id; photoPathShown=true; renderPhotoSide(); }; bar.appendChild(b); });
  const m=document.createElement("button"); m.className="sysbtn"; m.innerHTML="추천 보기<small>자동 추천</small>"; m.onclick=()=>{ photoSelSys=null; photoPathShown=false; renderPhotoSide(); }; bar.appendChild(m);
}
enableDrag($("#table2"), PHOTO_BALLS, renderPhotoSide);

// 사진 위에서 공/모서리 끌기
(()=>{
  const cv=photoCv; let drag=null;
  const pos=ev=>{ const r=cv.getBoundingClientRect(); return {x:(ev.clientX-r.left)*cv.width/r.width, y:(ev.clientY-r.top)*cv.height/r.height}; };
  cv.addEventListener("pointerdown", ev=>{ if(!PHO.img) return; const p=pos(ev);
    if($("#editCorners").checked){ let bi=-1, bd=30; PHO.corners.forEach((c,i)=>{ const d=Math.hypot(c.x-p.x,c.y-p.y); if(d<bd){bd=d; bi=i;} }); if(bi>=0){ drag={type:"c", i:bi}; cv.setPointerCapture(ev.pointerId); return; } }
    let bk=null, bd=34; for(const k of ["cue","b1","b2"]){ const b=PHO.balls[k]; if(!b) continue; const d=Math.hypot(b.x-p.x,b.y-p.y); if(d<bd){bd=d; bk=k;} }
    if(bk){ drag={type:"b", k:bk}; cv.setPointerCapture(ev.pointerId); }
    else { // 못 찾은 공이 있으면 클릭한 곳에 놓기
      const miss=["cue","b1","b2"].find(k=>!PHO.balls[k]); if(miss){ PHO.balls[miss]={x:p.x,y:p.y}; drag={type:"b",k:miss}; applyPhoto(); } }
  });
  cv.addEventListener("pointermove", ev=>{ if(!drag) return; const p=pos(ev); if(drag.type==="c") PHO.corners[drag.i]=p; else PHO.balls[drag.k]={x:p.x,y:p.y}; applyPhoto(); });
  cv.addEventListener("pointerup", ()=>drag=null);
  $("#editCorners").onchange=drawPhoto;
})();

/* ===== 시작 ===== */
libInit(); basicsInit(); pracInit(); renderLayout(); drawPhoto();
