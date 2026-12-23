/* ===== 시스템 사전 ===== */
const FAMS = ["전체","파이브앤하프","플러스","무회전","곱하기","코너","앞돌리기/오마시","뒤돌리기/우라","옆돌리기/하꾸·제각","세워치기","비껴치기","뱅크","더블쿠션","리버스"];
let libFam = "전체", libQ = "";
function libInit(){
  const c = $("#famChips");
  FAMS.forEach(f=>{ const b=document.createElement("button"); b.className="chip"+(f==="전체"?" on":""); b.textContent=f; b.onclick=()=>{ libFam=f; $$("#famChips .chip").forEach(x=>x.classList.toggle("on", x.textContent===f)); libRender(); }; c.appendChild(b); });
  $("#libSearch").oninput = e=>{ libQ = e.target.value.trim().toLowerCase(); libRender(); };
  $("#namedOnly").innerHTML = NAMED_ONLY.map(n=>'<span class="tag2">'+esc(n)+' · 공식 미확인</span>').join("");
  $("#disagree").innerHTML = DISAGREE.map(n=>'<li>'+esc(n)+'</li>').join("");
  libRender();
}
function calcHTML(s){
  if(!s.calc) return "";
  const ins = s.calc.inputs.map(t=>'<label class="small">'+esc(t[1])+' <input type="number" step="any" data-k="'+t[0]+'" value="'+t[2]+'" style="width:90px"></label>').join(" ");
  return '<div class="panel" style="margin-top:10px"><h3>계산해 보기</h3><div class="row">'+ins+' <button class="btn gold calcgo">계산</button></div><div class="formula calcres" style="margin-top:8px"></div></div>';
}
function showDetail(s){
  const d = $("#libDetail"); d.style.display="block";
  d.innerHTML = '<div class="row" style="justify-content:space-between"><h2>'+esc(s.name)+'</h2><button class="btn" id="closeD">닫기</button></div>'+
    '<div>'+s.fam.map(f=>'<span class="tag2">'+esc(f)+'</span>').join("")+'</div>'+
    kv([["쓰는 경로",esc(s.path)],["번호 읽기",esc(s.num)],["공식","<b>"+esc(s.formula)+"</b>"],["예시",esc(s.ex)],["당점·회전",esc(s.spin)],["두께",esc(s.thick)],["한계",esc(s.limits)],["출처",esc(s.src)]])+
    calcHTML(s);
  $("#closeD").onclick=()=>{ d.style.display="none"; };
  const go = $(".calcgo", d);
  const run = ()=>{ const vals={}; $$("input[data-k]", d).forEach(i=> vals[i.dataset.k]=parseFloat(i.value)); const r=runCalc(s, vals); $(".calcres", d).innerHTML = esc(r.text) + (r.note? "<div class='small muted'>"+esc(r.note)+"</div>":""); };
  if(go){ go.onclick=run; run(); }
  d.scrollIntoView({behavior:"smooth", block:"start"});
}
function libRender(){
  const box = $("#libCards"); box.innerHTML="";
  const list = SYS.filter(s=> (libFam==="전체"||s.fam.includes(libFam)) && (!libQ || (s.name+" "+s.formula+" "+s.path+" "+s.fam.join(" ")).toLowerCase().includes(libQ)));
  if(!list.length) box.innerHTML="<p class='muted'>찾는 시스템이 없습니다.</p>";
  list.forEach(s=>{ const c=document.createElement("div"); c.className="card";
    c.innerHTML = "<h3>"+esc(s.name)+"</h3><div>"+s.fam.map(f=>'<span class="tag2">'+esc(f)+'</span>').join("")+"</div><div class='f'>"+esc(s.formula)+"</div><div class='small muted'>"+esc(s.ex)+"</div>"+(s.calc?"":"<div class='small warn'>숫자 입력 계산기 없음 (설명만)</div>");
    c.onclick=()=>showDetail(s); box.appendChild(c); });
}

const BASICS_HTML = "\n  <h2>기초: 3구 당구란?</h2>\n  <p>3구 당구는 <b>구멍이 없는 당구대</b>에서 <b>공 3개</b>로 하는 당구입니다. 국제적으로는 3쿠션 당구라고 부릅니다.</p>\n  <h3>득점 규칙</h3>\n  <ul>\n    <li>내 공(수구)으로 나머지 공 2개를 모두 맞히되, <b>두 번째 공을 맞히기 전에 쿠션에 3번 이상</b> 닿아야 1점입니다.</li>\n    <li>쿠션에 닿는 순서는 상관없고, 같은 쿠션에 두 번 닿아도 2번으로 셉니다.</li>\n    <li>점수를 내면 계속 치고, 실패하거나 반칙하면 차례가 상대에게 넘어갑니다.</li>\n    <li>첫 샷(초구)은 반드시 빨간 공을 먼저 맞혀야 합니다.</li>\n    <li>정해진 점수에 먼저 도달하면 이깁니다. 목표 점수는 대회마다 다릅니다.</li>\n  </ul>\n  <h3>당구대와 공</h3>\n  <table class=\"g\"><tr><th>항목</th><th>내용</th></tr>\n    <tr><td>경기면 크기</td><td>2.84m × 1.42m (국제 규격, 흔히 '10피트 대')</td></tr>\n    <tr><td>다이아몬드</td><td>긴 변을 8등분한 지점마다 표시. 시스템 계산에 씁니다.</td></tr>\n    <tr><td>공</td><td>흰 공, 노란 공, 빨간 공 3개. 선수는 자기 공(흰 공 또는 노란 공)만 칩니다.</td></tr>\n    <tr><td>공 크기</td><td>지름 약 61.5mm, 무게 205~220g</td></tr>\n  </table>\n  <h3>샷 이름: 하꾸·우라·오마시·제각</h3>\n  <table class=\"g\"><tr><th>흔히 부르는 말</th><th>한국어 이름</th><th>뜻</th></tr>\n    <tr><td>하꾸, 하꼬마시</td><td>옆돌리기, 제각돌리기</td><td>1적구의 옆쪽 면을 맞아 옆으로 꺾이는 샷</td></tr>\n    <tr><td>우라, 우라마시</td><td>뒤돌리기, 바깥돌리기</td><td>1적구 뒤쪽(바깥쪽)으로 돌아 나가는 샷</td></tr>\n    <tr><td>오마시, 오오마와시</td><td>앞돌리기</td><td>1적구 앞쪽(안쪽)으로 꺾여 진행하는 샷</td></tr>\n    <tr><td>제각</td><td>옆돌리기(하꾸)와 같음</td><td>위와 같음</td></tr>\n    <tr><td>외각</td><td colspan=\"2\"><b>계산법 이름으로는 확인하지 못했습니다.</b> '바깥각', 즉 뒤돌리기(우라)를 뜻했을 가능성이 있지만 추정입니다.</td></tr>\n    <tr><td>네지마와시</td><td>대회전</td><td>당구대를 크게 한 바퀴 도는 샷</td></tr>\n  </table>\n  <h3>용어 사전</h3>\n  <table class=\"g\"><tr><th>말</th><th>뜻</th></tr>";
const GLOSS = [
["수구","내가 치는 공 (큐볼, 내공)"],["적구","맞혀야 하는 공. 먼저 맞히는 공이 1적구, 나중에 맞히는 공이 2적구"],
["수구수(출발값)","내 공 자리를 쿠션 쪽으로 늘렸을 때 읽히는 숫자"],["1쿠션수","첫 번째로 맞힐 쿠션에서 겨냥하는 숫자"],["3쿠션수","세 번째 쿠션에 도착하는 숫자(2적구가 있는 곳)"],
["당점","큐 팁으로 수구의 어느 지점을 치는지"],["팁","회전량 단위. 3팁이면 옆단 최대 회전에 가까움"],["두께","수구가 1적구를 얼마나 두껍게 맞히는지. 보통 8등분(4/8 = 절반)"],
["기울기","두 점을 이은 선이 테이블 폭을 지나는 동안 옆으로 몇 칸 가는지. 45도면 4칸 기울기"],["무회전(노잉글리시)","옆 회전 없이 치는 것"],
["프레임 포인트 / 레일 포인트","프레임(나무) 위의 점 / 그 점을 쿠션 날 쪽으로 옮긴 가상의 점"],["단 / 장","짧은 쿠션 / 긴 쿠션"],
["단장단, 장단장, 장장단","수구가 맞히는 쿠션 순서"],["뱅크(구멍), 빈쿠션, 가락","공보다 쿠션을 먼저 맞히는 샷"],["걸어치기","적구가 쿠션에서 떨어져 있는 배치를 쿠션 먼저 쳐서 맞히는 샷"],
["다마","당구공"],["다이","당구대"],["라사","당구대 천"],["시네루, 히네리","회전"],["오시","밀어치기"],["히끼","끌어치기"],["맛세이","찍어치기(마세)"],
["쫑","키스(공끼리 부딪힘)"],["기리까시","비껴치기"],["다데","세워치기(길게 치기)"],["떡","프로즌(공이 붙어 있음)"],["삑사리","큐 미스"],["뽀록","행운샷"],
["뱅킹","선공을 정하는 방법"],["애버리지","총 득점 ÷ 이닝 수"],["하이런","한 이닝 최고 연속 득점"],["핸디(수지)","실력에 따라 목표 점수를 다르게 정하는 것"]
];
function basicsInit(){
  $("#basics").innerHTML = BASICS_HTML + GLOSS.map(g=>"<tr><td>"+esc(g[0])+"</td><td>"+esc(g[1])+"</td></tr>").join("") + "</table>";
}

/* ===== 연습 ===== */
const PRAC_IDS = ["fh","plus2","half","two3","fhnospin","sys7","corner5","tokyo","bkan","fslope","dbl","nyb","reflect","bank2mul","base50"];
let pracSys=null, pracVals=null, pracAns=null, pracN=0, pracOk=0;
function pracInit(){
  const c=$("#pracChips");
  PRAC_IDS.forEach((id,i)=>{ const s=byId(id); const b=document.createElement("button"); b.className="chip"+(i===0?" on":""); b.textContent=s.name; b.onclick=()=>{ pracSys=s; $$("#pracChips .chip").forEach(x=>x.classList.toggle("on",x===b)); pracNew(); }; c.appendChild(b); });
  pracSys=byId(PRAC_IDS[0]);
  $("#pracCheck").onclick=pracCheck; $("#pracNext").onclick=pracNew;
  $("#pracHint").onclick=()=>{ $("#pracR").innerHTML="<span class='muted'>공식: </span><b>"+esc(pracSys.formula)+"</b><div class='small muted'>예시: "+esc(pracSys.ex)+"</div>"; };
  $("#pracA").onkeydown=e=>{ if(e.key==="Enter") pracCheck(); };
  pracNew();
}
function rnd(a,b,step){ const n=Math.round((a+Math.random()*(b-a))/step); return n*step; }
function pracNew(){
  const s=pracSys; const v={};
  s.calc.inputs.forEach(t=>{ v[t[0]]=t[2]; });
  const id=s.id;
  if(id==="fh"){ v.cue=rnd(30,70,5); v.arr=rnd(0,Math.min(40,v.cue-5),5); }
  if(id==="plus2"){ v.cue=rnd(20,50,10); v.aim=rnd(20,50,10); }
  if(id==="half"){ v.cue=rnd(3,8,1); v.aim=rnd(0,v.cue-1,1); }
  if(id==="two3"){ v.cue=rnd(1,12,1)*10; }
  if(id==="fhnospin"){ v.cue=rnd(4,9,1)*10; v.arr=rnd(0,3,1)*10; }
  if(id==="sys7"||id==="corner5"){ v.cue=rnd(3,8,1)/2; v.arr=rnd(4,10,1); }
  if(id==="tokyo"||id==="bank2mul"){ v.cue=rnd(3,8,1); v.arr=rnd(3,8,1); }
  if(id==="bkan"){ v.cue=rnd(1,7,1); v.arr=rnd(0,3,1); }
  if(id==="fslope"){ v.s=rnd(0,4,1); }
  if(id==="dbl"){ v.cue=rnd(10,40,1); v.arr=rnd(0,10,1); if((v.cue+v.arr)%2) v.arr++; }
  if(id==="nyb"||id==="reflect"){ v.cue=rnd(1,6,1)*5; }
  if(id==="base50"){ v.cue=rnd(30,60,5); v.arr=rnd(0,25,5); }
  pracVals=v; const r=runCalc(s, v); pracAns=r.val;
  $("#pracQ").innerHTML = "<b>"+esc(s.name)+"</b><br>"+s.calc.inputs.map(t=>esc(t[1])+" = <b>"+fmt(v[t[0]])+"</b>").join(", ")+" 일 때, <b>"+esc(s.calc.out)+"</b>는 얼마일까요?";
  $("#pracA").value=""; $("#pracR").innerHTML="";
}
function pracCheck(){
  const a=parseFloat($("#pracA").value); if(isNaN(a)){ $("#pracR").textContent="답을 숫자로 입력해 주세요."; return; }
  pracN++;
  const r=runCalc(pracSys, pracVals);
  if(Math.abs(a-pracAns)<0.26){ pracOk++; $("#pracR").innerHTML="<span class='ok'>맞았습니다!</span> "+esc(r.text); }
  else $("#pracR").innerHTML="<span class='no'>다시 생각해 보세요.</span> 계산: "+esc(r.text);
  $("#pracS").textContent="확인한 문제 "+pracN+"개 중 맞은 문제 "+pracOk+"개";
}
