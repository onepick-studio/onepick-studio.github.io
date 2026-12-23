// 공식 계산기. 문서에 적힌 공식만 사용.
window.fmt = function(n){ if(!isFinite(n)) return "-"; n = Math.round(n*100)/100; return String(n); };
window.CORR = {30:-5,40:-2.5,50:0,60:2.5,70:5,80:7.5,90:10};
window.corrOf = function(c){
  const ks = [30,40,50,60,70,80,90];
  if(c<=30) return -5; if(c>=90) return 10;
  for(let i=0;i<ks.length-1;i++){ const a=ks[i], b=ks[i+1]; if(c>=a && c<=b){ return CORR[a] + (CORR[b]-CORR[a])*(c-a)/(b-a); } }
  return 0;
};
const sg = (c)=> (c<0? "− "+fmt(-c) : "+ "+fmt(c));
window.CALC = {
fh:(v)=>({val:v.cue-v.arr, text:fmt(v.cue)+" − "+fmt(v.arr)+" = "+fmt(v.cue-v.arr)}),
fhcorr:(v)=>{const c=corrOf(v.cue); const r=v.cue-v.arr+c; return {val:r, text:fmt(v.cue)+" − "+fmt(v.arr)+" "+sg(c)+" = "+fmt(r), note:"보정값 "+(c>0?"+":c<0?"−":"")+fmt(Math.abs(c))+" (수구 출발 "+fmt(v.cue)+")"};},
fhnospin:(v)=>{const r=(v.cue-v.arr)/2; return {val:r, text:"("+fmt(v.cue)+" − "+fmt(v.arr)+") ÷ 2 = "+fmt(r)};},
fhcorner:(v)=>{const c=v.cue; let corr=0, note="50 전후는 보정 없음";
  const LO={45:-1.5,40:-2.5,35:-3.75,30:-5}, HI={60:2.5,65:3.5,70:5,80:7.5,90:10,100:10};
  const interp=(T,x)=>{const ks=Object.keys(T).map(Number).sort((a,b)=>a-b); if(x<=ks[0]) return T[ks[0]]; if(x>=ks[ks.length-1]) return T[ks[ks.length-1]];
    for(let i=0;i<ks.length-1;i++){ if(x>=ks[i]&&x<=ks[i+1]) return T[ks[i]]+(T[ks[i+1]]-T[ks[i]])*(x-ks[i])/(ks[i+1]-ks[i]); }};
  if(c<=45){corr=interp(LO,c); note="45 이하 출발 보정 (양빵당구 49 표)";}
  else if(c>=60){corr=interp(HI,c); note="60 이상 출발 보정 (양빵당구 50 표)";}
  const r=c-20+corr; return {val:r, text:fmt(c)+" − 20 "+sg(corr)+" = "+fmt(r), note:note};},
fh4tip:(v)=>{const base=v.cue-v.aim; const add=v.cue<=27.5?7.5:5; return {val:base+add, text:"("+fmt(v.cue)+" − "+fmt(v.aim)+") + "+add+" = "+fmt(base+add)};},
fhminus10:(v)=>{const r=v.cue-v.aim-10; return {val:r, text:fmt(v.cue)+" − "+fmt(v.aim)+" − 10 = "+fmt(r)};},
sub:(v)=>{const a=v.cue, b=v.arr!==undefined?v.arr:v.aim; const r=a-b; return {val:r, text:fmt(a)+" − "+fmt(b)+" = "+fmt(r)};},
rsub:(v)=>{const r=v.arr-v.cue; return {val:r, text:fmt(v.arr)+" − "+fmt(v.cue)+" = "+fmt(r)};},
add:(v)=>{const a=v.cue, b=v.arr!==undefined?v.arr:v.aim; const r=a+b; return {val:r, text:fmt(a)+" + "+fmt(b)+" = "+fmt(r)};},
addk:(v)=>{const r=v.cue+CALC_K; return {val:r, text:fmt(v.cue)+" + "+CALC_K+" = "+fmt(r)};},
plus2:(v)=>{const r=v.cue+v.aim; return {val:r, text:fmt(v.cue)+" + "+fmt(v.aim)+" = "+fmt(r)};},
plus2short:(v)=>{const T={5:[[20,25],[25,30],[30,35]],10:[[20,30],[27.5,37.5],[35,45]],15:[[20,35],[30,45],[40,55]]}; const row=T[v.cue]; if(!row) return {val:NaN, text:"수구수는 5, 10, 15 중에서 골라 주세요."}; const f=row.find(p=>p[0]===v.aim); return f?{val:f[1], text:"수구 "+fmt(v.cue)+", 1쿠션 "+fmt(v.aim)+" → 도착 "+fmt(f[1])+" (표)"}:{val:NaN, text:"표에 있는 1쿠션수: "+row.map(p=>p[0]).join(", ")};},
half:(v)=>({val:v.cue/2, text:fmt(v.cue)+" ÷ 2 = "+fmt(v.cue/2)}),
halfside:(v)=>{const r=v.cue-v.aim; return {val:r, text:fmt(v.cue)+" − "+fmt(v.aim)+" = "+fmt(r)};},
two3:(v)=>{const r=v.cue*2/3; return {val:r, text:fmt(v.cue)+" × 2/3 = "+fmt(r)};},
mul:(v)=>{const a=v.d!==undefined?v.d:v.cue; return {val:a*CALC_K, text:fmt(a)+" × "+CALC_K+" = "+fmt(a*CALC_K)};},
mul2:(v)=>{const a=v.cue!==undefined?v.cue:v.arr; const b=v.cue!==undefined?v.arr:v.cue; const r=a*b; return {val:r, text:fmt(a)+" × "+fmt(b)+" = "+fmt(r)};},
div:(v)=>{const a=v.cue!==undefined?v.cue:v.d; const r=a/CALC_K; return {val:r, text:fmt(a)+" ÷ "+CALC_K+" = "+fmt(r)};},
sum3:(v)=>{const r=v.a+v.b+v.c; return {val:r, text:fmt(v.a)+" + "+fmt(v.b)+" + "+fmt(v.c)+" = "+fmt(r)};},
sys03:(v)=>{const d=v.b-v.cue; const r=3+d; return {val:r, text:fmt(v.b)+" − "+fmt(v.cue)+" = "+fmt(d)+" → "+fmt(r)+"칸 기울기"};},
ksub:(v)=>({val:CALC_K-v.s, text:CALC_K+" − "+fmt(v.s)+" = "+fmt(CALC_K-v.s)}),
same:(v)=>({val:v.s, text:"기울기 "+fmt(v.s)+" → 도착 "+fmt(v.s)}),
fm15:(v)=>{const r=v.arr-15-v.cue; return {val:r, text:fmt(v.arr)+" − 15 − "+fmt(v.cue)+" = "+fmt(r)};},
avg:(v)=>{const r=(v.cue+v.arr)/2; return {val:r, text:"("+fmt(v.cue)+" + "+fmt(v.arr)+") ÷ 2 = "+fmt(r)};},
revfh:(v)=>{const r=v.cue-v.arr+v.c; return {val:r, text:fmt(v.cue)+" − "+fmt(v.arr)+" + "+fmt(v.c)+" = "+fmt(r)};},
umbrella:(v)=>{const r=v.cue-v.arr-v.b2; return {val:r, text:fmt(v.cue)+" − "+fmt(v.arr)+" − "+fmt(v.b2)+" = "+fmt(r)+" (영어 글)", note:"국내 글: "+fmt(v.cue)+" − "+fmt(v.arr)+" = "+fmt(v.cue-v.arr)};},
joy:(v)=>{ if(v.cue<=35){const r=(v.cue+35)/2; return {val:r, text:"("+fmt(v.cue)+" + 35) ÷ 2 = "+fmt(r)};} if(v.cue>=50){const r=40+(v.cue-50)/4; return {val:r, text:"40 + ("+fmt(v.cue)+" − 50) ÷ 4 = "+fmt(r)};} return {val:NaN, text:"자료에는 수구 35 이하와 50 이상 공식만 있습니다."}; }
};
window.CALC_K = 0;
window.runCalc = function(sys, vals){
  if(!sys.calc) return null;
  CALC_K = sys.calc.k || 0;
  return CALC[sys.calc.type](vals);
};
