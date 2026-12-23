/* ===== 3쿠션 물리 시뮬레이션 (단순화했지만 물리적으로 일관된 모델) =====
   단위: 다이아몬드 1칸, 초.  공: 위치, 속도(vx,vy), 회전.
   wx, wy : 수평축 회전(구르기·밀어치기·끌어치기), wz : 옆회전(연직축)
   바닥 접촉점 미끄럼 속도 u = (vx - R*wy, vy + R*wx)  */
const PHYS = {
  R: 0.108,
  MU_SLIDE: 0.2,      // 미끄럼 마찰
  MU_ROLL: 0.012,     // 구름 마찰
  G: 9.81/0.3556 * 1, // 다이아몬드 1칸 ≈ 0.3556 m → 약 27.6
  E_CUSH: 0.9,       // 쿠션 반발
  CUSH_SIDE: 0.45,    // 옆회전이 쿠션 반사각에 주는 영향
  SIDE_DECAY: 0.35,   // 옆회전 감소
  BALL_FR: 0.06,      // 공끼리 마찰(회전 전달)
  V0: 12.0,            // 처음 속도 (3레일 정도 힘)
  MAX_T: 9,
  DT: 0.002           // 시간 간격 (키우면 결과가 달라져 0.002 유지)
};
PHYS.G = 9.81/0.3556;

function pClone(b){ return {x:b.x,y:b.y,vx:b.vx,vy:b.vy,wx:b.wx,wy:b.wy,wz:b.wz}; }

/* 당점 → 회전. clock: 시계 방향(12=상단), tips: 팁 수(3팁 ≈ 최대) */
function spinFromTip(tip, dir, v){
  const R=PHYS.R;
  let top=0, side=0;
  if(tip){
    const a=(tip.h/12)*Math.PI*2;
    const amt=Math.min(1,(tip.tips||0)/3.2);
    top = Math.cos(a)*amt;      // + 상단(밀어치기), − 하단(끌어치기)
    side = Math.sin(a)*amt;     // + 오른쪽(3시), − 왼쪽(9시)
  }
  // 굴러갈 때의 회전보다 조금 더 도는 상단이면 밀어치기
  const roll = v/R;
  const wx_roll = -dir.y*roll, wy_roll = dir.x*roll;
  const k = 1 + 1.2*top; // top=1 → 2.2배, top=-1 → -0.2배(역회전)
  // 옆회전: 오른쪽 당점(3시)은 위에서 볼 때 시계 방향(wz<0)
  return {wx: wx_roll*k, wy: wy_roll*k, wz: -side*2.5*roll*0.4, top, side};
}

function stepBall(b, dt, rec){
  const R=PHYS.R;
  const ux = b.vx - R*b.wy, uy = b.vy + R*b.wx;
  const um = Math.hypot(ux,uy);
  if(um > 1e-3){
    const a = PHYS.MU_SLIDE*PHYS.G;
    const ax = -a*ux/um, ay = -a*uy/um;
    // 미끄럼이 이번 단계에 끝나는지
    const tStop = um/(a*3.5);
    const h = Math.min(dt, tStop);
    b.vx += ax*h; b.vy += ay*h;
    b.wx += (5/(2*R))*ay*h; b.wy += -(5/(2*R))*ax*h;
    if(h < dt){ const sp=Math.hypot(b.vx,b.vy); b.wx = -b.vy/R; b.wy = b.vx/R; }
  } else {
    const sp=Math.hypot(b.vx,b.vy);
    if(sp>1e-4){
      const dec=PHYS.MU_ROLL*PHYS.G*dt;
      const f=Math.max(0, sp-dec)/sp;
      b.vx*=f; b.vy*=f;
    } else { b.vx=0; b.vy=0; }
    b.wx = -b.vy/R; b.wy = b.vx/R;
  }
  b.wz *= Math.exp(-PHYS.SIDE_DECAY*dt);
  b.x += b.vx*dt; b.y += b.vy*dt;
}

function speed(b){ return Math.hypot(b.vx,b.vy); }

/* 쿠션 충돌: 쿠션 쪽으로 가는 속도 성분을 뒤집고, 옆회전이 쿠션 방향 속도를 바꿈 */
function cushionHit(b){
  const R=PHYS.R, e=PHYS.E_CUSH;
  let rail=null, nx=0, ny=0;
  if(b.x < R && b.vx < 0){ rail="L"; nx=1; b.x=R; }
  else if(b.x > 8-R && b.vx > 0){ rail="R"; nx=-1; b.x=8-R; }
  else if(b.y < R && b.vy < 0){ rail="B"; ny=1; b.y=R; }
  else if(b.y > 4-R && b.vy > 0){ rail="T"; ny=-1; b.y=4-R; }
  if(!rail) return null;
  const vn = b.vx*nx + b.vy*ny;           // 안쪽 방향 기준: 들어오면 음수
  let tx = -ny, ty = nx;                  // 접선
  const vt = b.vx*tx + b.vy*ty;
  const vn2 = -e*vn;                      // 안쪽으로 나감 (양수)
  // 쿠션 접촉점의 옆방향 미끄럼: 접선 속도 + 옆회전
  // wz>0(반시계)일 때 접선 방향 영향
  const slip = vt - R*b.wz*(nx!==0 ? nx : -ny); 
  let vt2 = vt - PHYS.CUSH_SIDE*slip*0.5;
  // 옆회전 감소
  b.wz *= 0.6;
  b.vx = vn2*nx + vt2*tx;
  b.vy = vn2*ny + vt2*ty;
  // 회전: 쿠션에 맞으면 구르던 상·하단 회전은 일부 줄고, 이후 마찰로 다시 맞춰짐
  b.wx *= 0.8; b.wy *= 0.8;
  return rail;
}

/* 공끼리 충돌. a가 움직이는 공, b가 맞는 공. 같은 질량 탄성 충돌 + 마찰 */
function ballHit(a, b){
  const R=PHYS.R;
  let nx=b.x-a.x, ny=b.y-a.y; const L=Math.hypot(nx,ny)||1; nx/=L; ny/=L;
  const rvx=a.vx-b.vx, rvy=a.vy-b.vy;
  const vn = rvx*nx + rvy*ny;
  if(vn <= 0) return false;
  // 법선 성분 교환
  a.vx -= vn*nx; a.vy -= vn*ny;
  b.vx += vn*nx; b.vy += vn*ny;
  // 접선 방향 마찰: 옆회전이 조금 전달
  const tx=-ny, ty=nx;
  const relT = (a.vx-b.vx)*tx + (a.vy-b.vy)*ty + R*(a.wz+b.wz);
  const jt = -Math.max(-PHYS.BALL_FR*vn, Math.min(PHYS.BALL_FR*vn, relT*0.2));
  a.vx += jt*tx; a.vy += jt*ty;
  b.vx -= jt*tx; b.vy -= jt*ty;
  return true;
}

function distBalls(a,b){ return Math.hypot(a.x-b.x, a.y-b.y); }

/* 샷 시뮬레이션
   B: 배치, dir: 수구 출발 방향, tip: 당점, opt.speed
   결과: 각 공의 궤적, 사건(1적구 충돌, 쿠션, 2적구 충돌, 쫑) */
function simulateShot(B, dir, tip, opt){
  opt = opt||{};
  const R=PHYS.R;
  const v0 = opt.speed || PHYS.V0;
  const mk=(p)=>({x:p.x,y:p.y,vx:0,vy:0,wx:0,wy:0,wz:0});
  const cue=mk(B.cue), b1=mk(B.b1), b2=mk(B.b2);
  cue.vx=dir.x*v0; cue.vy=dir.y*v0;
  const sp=spinFromTip(tip, dir, v0);
  cue.wx=sp.wx; cue.wy=sp.wy; cue.wz=sp.wz;
  const dt=PHYS.DT;
  const out={cue:[], b1:[], b2:[], events:[], hitB1:false, hitB2:false, cushionsBeforeB2:0, cushionsBeforeB1:0,
             cushions:[], b1Dir:null, cueAfter:null, cueBefore:null, kiss:null, G:null, thickness:null, spin:sp, tHit1:null, tHit2:null, endT:0};
  const push=(arr,b,t)=>{ const l=arr[arr.length-1]; if(!l || Math.hypot(l.x-b.x,l.y-b.y)>0.02) arr.push({x:b.x,y:b.y,t}); };
  push(out.cue,cue,0); push(out.b1,b1,0); push(out.b2,b2,0);
  let t=0, b1sep=false, cueSep1=false, after2=0;
  let still=0;
  while(t < PHYS.MAX_T){
    t+=dt;
    const pc={x:cue.x,y:cue.y};
    stepBall(cue,dt); 
    if(out.hitB1) stepBall(b1,dt);
    if(out.hitB2) stepBall(b2,dt);
    // 쿠션
    for(const [b,name] of [[cue,"cue"],[b1,"b1"],[b2,"b2"]]){
      if(name==="b1" && !out.hitB1) continue;
      if(name==="b2" && !out.hitB2) continue;
      const rail=cushionHit(b);
      if(rail){
        out.events.push({type:"cushion", ball:name, rail, x:b.x, y:b.y, t});
        if(name==="cue"){
          if(out.hitB1 && !out.hitB2) { out.cushionsBeforeB2++; out.cushions.push({x:b.x,y:b.y,rail,t}); }
          else if(!out.hitB1) out.cushionsBeforeB1++;
        }
      }
    }
    // 수구 - 1적구
    if(!out.hitB1 && distBalls(cue,b1) <= 2*R + 1e-6){
      // 접촉 순간으로 되돌리기
      const before={x:cue.vx,y:cue.vy};
      out.cueBefore = before;
      out.G={x:cue.x,y:cue.y};
      const inc=Math.hypot(before.x,before.y)||1;
      let nx=b1.x-cue.x, ny=b1.y-cue.y; const L=Math.hypot(nx,ny)||1; nx/=L; ny/=L;
      const cosphi=Math.max(-1,Math.min(1,(before.x*nx+before.y*ny)/inc));
      const phi=Math.acos(cosphi);
      out.thickness = Math.max(0, 8*(1-Math.sin(phi)));
      if(ballHit(cue,b1)){
        out.hitB1=true; out.tHit1=t;
        out.b1Dir={x:b1.vx,y:b1.vy};
        out.events.push({type:"hit1", x:cue.x, y:cue.y, t});
        push(out.cue,cue,t);
      }
    } else if(!out.hitB1 && distBalls(cue,b2) <= 2*R + 1e-6){
      // 2적구를 먼저 맞음
      out.hitB2First=true; break;
    }
    if(out.hitB1 && !out.cueAfter && t >= out.tHit1 + 0.05){ out.cueAfter={x:cue.vx,y:cue.vy}; }
    // 수구 - 2적구
    if(out.hitB1 && !out.hitB2 && distBalls(cue,b2) <= 2*R+1e-6){
      const cv={x:cue.vx,y:cue.vy};
      if(ballHit(cue,b2)){
        out.hitB2=true; out.tHit2=t;
        out.events.push({type:"hit2", x:cue.x, y:cue.y, t, cushions: out.cushionsBeforeB2});
        push(out.cue,cue,t);
      }
    }
    // 쫑: 1적구를 맞은 뒤 수구가 1적구와 다시 부딪힘 / 1적구가 2적구와 부딪힘
    if(out.hitB1 && !out.kiss){
      const d1=distBalls(cue,b1);
      if(d1 > 2*R*1.15) cueSep1=true;
      if(cueSep1 && d1 <= 2*R+1e-4 && !(out.hitB2)){ out.kiss={type:"cue-b1", pt:{x:(cue.x+b1.x)/2,y:(cue.y+b1.y)/2}, t}; }
      const d2=distBalls(b1,b2);
      if(d2 > 2*R*1.15 || out.hitB2) b1sep = b1sep || d2>2*R*1.15;
      if(d2 <= 2*R+1e-4 && !out.b1b2hit && (b1sep || out.hitB2===false && false)){
        // 1적구가 2적구에 닿음 (수구가 2적구를 맞히기 전에)
        if(!out.hitB2 && b1sep){ out.kiss={type:"b1-b2", pt:{x:(b1.x+b2.x)/2,y:(b1.y+b2.y)/2}, t}; }
      }
      if(!out.hitB2 && d2 <= 2*R+1e-4 && Math.hypot(b1.vx,b1.vy)>0.05 && b1sep){ out.kiss={type:"b1-b2", pt:{x:(b1.x+b2.x)/2,y:(b1.y+b2.y)/2}, t}; }
    }
    push(out.cue,cue,t); if(out.hitB1) push(out.b1,b1,t); if(out.hitB2) push(out.b2,b2,t);
    if(out.hitB2){ after2 += dt; if(after2 > 1.2) break; }
    const moving = speed(cue)+ (out.hitB1?speed(b1):0) + (out.hitB2?speed(b2):0);
    if(moving < 0.03){ still++; if(still>10) break; } else still=0;
    if(!out.hitB1 && t>4) break;
  }
  out.endT=t;
  if(!out.cueAfter && out.hitB1) out.cueAfter={x:cue.vx,y:cue.vy};
  // 마지막 점
  push(out.cue,cue,t);
  return out;
}

/* ===== 시뮬레이션 캐시 =====
   같은 배치·같은 방향·같은 당점·같은 힘이면 다시 계산하지 않습니다.
   결과는 읽기 전용으로만 씁니다. */
const SIM_CACHE = new Map();
let SIM_COUNT = 0;
function simKey(B, dir, tip, speed){
  const f=(v)=>Math.round(v*1e6)/1e6;
  return [f(B.cue.x),f(B.cue.y),f(B.b1.x),f(B.b1.y),f(B.b2.x),f(B.b2.y),f(dir.x),f(dir.y),tip?tip.h:'n',tip?tip.tips:'n',speed||PHYS.V0].join(',');
}
function simulateCached(B, dir, tip, opt){
  const key=simKey(B, dir, tip, opt && opt.speed);
  let s=SIM_CACHE.get(key);
  if(s) return s;
  s=simulateShot(B, dir, tip, opt);
  SIM_COUNT++;
  if(SIM_CACHE.size>6000) SIM_CACHE.clear();
  SIM_CACHE.set(key, s);
  return s;
}
