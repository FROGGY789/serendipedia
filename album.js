/* album.js — 🎄 연말 앨범 (해마다 한 권 · 부대 연표 · 앙케이트 · 포토북 · 롤링페이퍼)
 *
 * window.JamAlbum.mount(el) / unmount() — hub.js 가 처음 누를 때 이 파일을 받아 부름 (hw.js 와 같은 구조)
 * 내용은 전부 계정 서버에만 있음 (/api/album…): 이 파일 · 저장소에는 이름도 글도 사진도 없음
 * 권한: 보기 album.view(표지·연표·포토북) · album.sv(앙케이트) · album.rp(롤링페이퍼) / 적기 album.ev(행사) · album.edit(숫자·붙여넣기·포토북)
 *   못 보는 칸은 서버가 아예 안 보냄 · 전화번호처럼 보이는 글은 여기서 빼고 서버도 거절
 * 예시(album-demo.js)는 「예시로 채운 모습 보기」를 누를 때만 받음 — 전부 지어낸 내용 · 저장 안 됨
 */
(function () {
  'use strict';
  const VER = ((document.currentScript && document.currentScript.src || '').match(/[?&]v=([0-9a-z]+)/) || [])[1] || String(Date.now());
  const KF = `@keyframes jalNew{0%{transform:scale(.94);opacity:0}100%{transform:none;opacity:1}}@keyframes jalUp{from{opacity:0;transform:translateY(14px) scale(.98)}}`;
  // 색연필로 칠한 글씨 (한글 이름): 속은 빗금, 테두리는 글자 선
  const HAT = c => `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='64' height='46' viewBox='0 0 64 46' fill='none' stroke='%23${c}' stroke-linecap='round'%3E%3Cpath stroke-width='1.7' d='M-4 9 L13 -4 M-3 20 L27 -3 M1 27 L38 -2 M-4 40 L51 -3 M4 45 L60 3 M16 47 L68 8 M27 48 L67 18 M41 47 L68 27 M53 48 L68 38'/%3E%3Cpath stroke-width='1' d='M-3 14 L21 -4 M-4 33 L45 -4 M10 47 L67 4 M34 48 L68 22'/%3E%3C/svg%3E")`;
  // 배경 장식: 꼬마전구 줄(위) · 쌓인 눈(아래) — 이어 붙는 무늬 그림이라 폭이 달라도 안 끊김
  const svgU = (w, h, x) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'>${x}</svg>`).replace(/'/g, '%27')}")`;
  const BULBS = (() => { const Y = x => 5 + 22 * (1 - (x / 220 - 1) ** 2), C = ['#ffd98a', '#f3a08f', '#ffd98a', '#a9d8c0', '#ffd98a']; let d = 'M0 5', b = ''; for (let x = 11; x <= 440; x += 11) d += `L${x} ${Y(x).toFixed(1)}`;
    C.forEach((c, i) => { const x = 44 + i * 88, y = +Y(x).toFixed(1); b += `<circle cx='${x}' cy='${y + 15}' r='25' fill='${c}' opacity='.13'/><circle cx='${x}' cy='${y + 15}' r='14' fill='${c}' opacity='.2'/><path d='M${x - 3} ${y}h6v6h-6z' fill='#4b5553'/><path d='M${x} ${y + 24}c-6-4-7-10-4-14c1-2 1-3 1-4h6c0 1 0 2 1 4c3 4 2 10-4 14z' fill='${c}'/>`; });
    return svgU(440, 70, `<path d='${d}' fill='none' stroke='#55605d' stroke-width='2.4' stroke-linejoin='round'/>${b}`); })();
  const DRIFT = svgU(1240, 46, "<path d='M0 32Q95 8 190 30T430 27Q560 4 690 31T900 28Q985 12 1070 31T1240 32V46H0z' fill='#dfe8ec' opacity='.92'/>");
  const GRAIN = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='420' height='420'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.75' numOctaves='4' seed='3'/%3E%3CfeColorMatrix values='0 0 0 0 .85 0 0 0 0 .9 0 0 0 0 .9 0 0 0 .55 -.24'/%3E%3C/filter%3E%3Crect width='420' height='420' filter='url(%23n)' opacity='.36'/%3E%3C/svg%3E\")";
  // 상자 자체에 거는 규칙 (.jal 을 앞에 안 붙임)
  const OWN = `
.jal .a-frog{display:inline-block;width:1.25em;height:1.16em;vertical-align:-.12em;margin-left:.2em;overflow:visible;animation:alFrog 1.1s infinite}.jal .a-frog .f2{visibility:hidden;animation:alFrogB 1.1s steps(1) infinite}.jal .a-frog .f1{animation:alFrogA 1.1s steps(1) infinite}
@keyframes alFrog{0%,18%{transform:none}24%{transform:scale(1.1,.86) translateY(.06em)}30%{transform:translateY(-.1em)}50%{transform:translateY(-.42em)}70%{transform:translateY(-.06em)}76%{transform:scale(1.1,.88) translateY(.06em)}84%,100%{transform:none}}@keyframes alFrogA{0%,100%{visibility:visible}29%{visibility:hidden}70%{visibility:visible}}@keyframes alFrogB{0%,100%{visibility:hidden}29%{visibility:visible}70%{visibility:hidden}}
.jal .a-frog{transform-origin:50% 100%}@media(prefers-reduced-motion:reduce){.jal .a-frog,.jal .a-frog g{animation:none!important}}
.jal .a-root{transition:opacity .3s ease}.jal .a-root.a-wait{opacity:0;transition:none}.jal .a-end .a-hrt{font-family:"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif;font-size:.8em;margin-left:.1em}
.jal .a-cur{position:fixed;inset:0;z-index:60;pointer-events:none;overflow:hidden;font:600 14px/22px "Pretendard Variable",Pretendard,system-ui,sans-serif}.jal .a-cur>div{position:absolute;left:0;top:0;white-space:nowrap}
.jal .a-cur svg{display:block;width:20px;height:22px;filter:drop-shadow(0 1px 3px #0007)}.jal .a-cur svg path{fill:var(--c);stroke:#fff;stroke-width:1.6;stroke-linejoin:round}.jal .a-cur b{position:absolute;left:16px;top:18px;box-sizing:border-box;height:24px;line-height:24px;padding:1.5px 9px 0;border-radius:4px 12px 12px 12px;background:var(--c);color:var(--t,#fff);font-weight:700;font-size:13px}
.jal .a-cur .lf b{left:auto;right:4px;border-radius:12px 4px 12px 12px}.jal .a-cur .mo{transition:opacity .5s}.jal .a-cur .zz{opacity:.4}.jal .a-cur .hit svg{animation:a-hit .35s}.jal .a-cur .tp i{position:absolute;left:-22px;top:-22px;width:44px;height:44px;box-sizing:border-box;border-radius:50%;border:3px solid var(--c);background:#ffffff55;animation:a-tap 1.8s forwards}.jal .a-cur .tp b{left:-14px;top:26px;border-radius:12px}
.jal .a-cur .nt{position:absolute;white-space:nowrap;max-width:calc(100% - 20px);overflow:hidden;text-overflow:ellipsis;left:50%;top:74px;transform:translateX(-50%);box-sizing:border-box;height:40px;line-height:40px;padding:0 18px;border-radius:999px;background:#fffdf6;color:#3a2f28;font-size:15px;box-shadow:0 6px 24px #0006}
.jal .a-cur .nt.go{pointer-events:auto;cursor:pointer;border:0;font-weight:700}.jal .a-cur .nt.go:hover{background:#ffe9b8}
@keyframes a-hit{40%{transform:scale(.78)}}@keyframes a-tap{0%{transform:scale(.4);opacity:1}25%{transform:scale(1);opacity:1}70%{opacity:1}100%{transform:scale(1.1);opacity:0}}
.jb.jal{background:#26363f;overflow-x:hidden}
.jal{--hand:"Gaegu","Pretendard Variable",Pretendard,sans-serif;--pen:"Nanum Pen Script","Gaegu",cursive;--mel:"Hi Melody","Gaegu",cursive;--poor:"Poor Story","Gaegu",cursive;--gam:"Gamja Flower","Gaegu",cursive;--dig:"Cabin Sketch","Gaegu",cursive;--cam:"Nanum Gothic Coding",ui-monospace,Menlo,Consolas,monospace;--sans:"Pretendard Variable",Pretendard,system-ui,sans-serif;--wh:#e8eae5;--dim:#aab7ba;--red:#ee7a6c;--sky:#a9cde2;--yel:#e9d48a;--ink:#2a2c2b;--paper:#ece8dc;--sub:#6b6a62;color:var(--wh);font-family:var(--hand);font-size:21px;line-height:1.35;word-break:keep-all;overflow-wrap:break-word;-webkit-font-smoothing:antialiased}
.jal *{box-sizing:border-box}.jal.a-ink,.jal.a-ink *{cursor:crosshair!important;user-select:none!important;-webkit-user-select:none!important}.jal.a-hit,.jal.a-hit *{cursor:pointer}
.jal.a-dbg{position:fixed;inset:0;z-index:2000;display:grid;place-items:center;padding:30px 16px;overflow:auto;background:rgba(8,10,11,.7);font-family:var(--sans);font-size:16px}
.jal.a-dbg.lb{background:rgba(8,10,11,.88);outline:0}
@media(max-width:760px){.jal{font-size:19px}}
@media(prefers-reduced-motion:reduce){.jal *{animation:none!important;transition:none!important}}`;
  const CSS = `
.a-root{position:relative;overflow:hidden;min-height:100vh}
button{font:inherit;color:inherit;background:none;border:0;padding:0;margin:0;cursor:pointer;text-align:inherit}
button:focus-visible{outline:2px dashed var(--yel);outline-offset:3px}
[role=button]:focus-visible{outline:2px dashed var(--yel);outline-offset:3px}
h1,h2,h3,h4,p,figure{margin:0;font-weight:400}
.a-im{display:block;width:100%;height:100%;object-fit:cover;background:#3a4144;opacity:.001;transition:opacity .35s;filter:saturate(.88) contrast(.97)}.a-im.on{opacity:1}
.a-snow{position:fixed;left:0;top:0;z-index:40;pointer-events:none}
/* 펼친 두 쪽 */
.a-sp{position:relative;padding:74px 0 84px;background:${BULBS} 0 -2px repeat-x,radial-gradient(90% 420px at 50% 0,rgba(255,205,130,.17),transparent 75%),#26363f ${GRAIN}}
.a-sp::before{content:"";position:absolute;inset:0 auto 0 50%;width:150px;margin-left:-75px;background:linear-gradient(90deg,transparent,rgba(0,0,0,.32) 47%,rgba(0,0,0,.6) 50%,rgba(255,255,255,.05) 51.5%,transparent);opacity:.55;pointer-events:none}
.a-sp::after{content:"";position:absolute;left:0;right:0;bottom:0;height:46px;background:${DRIFT} 50% 100% repeat-x;pointer-events:none}
.a-in{position:relative;z-index:1;width:min(1500px,calc(100% - 176px));margin:0 auto}
.f0{font-family:var(--hand)}.f1{font-family:var(--pen)}.f2{font-family:var(--mel)}.f3{font-family:var(--poor)}.f4{font-family:var(--gam)}
.c-d{color:var(--dim)}.c-r{color:var(--red)}.c-s{color:var(--sky)}.c-y{color:var(--yel)}
/* 손으로 그은 선 */
.a-ul,.a-rg{position:relative;display:inline-block;white-space:nowrap}
.a-ul svg{position:absolute;left:-3px;right:-3px;bottom:-9px;width:calc(100% + 6px);height:13px;overflow:visible;pointer-events:none}
.a-rg svg{position:absolute;left:-15px;top:-4px;width:calc(100% + 30px);height:calc(100% + 8px);overflow:visible;pointer-events:none}
.a-t{display:inline-flex;gap:8px;margin-left:16px;vertical-align:middle}.a-t svg{display:block;width:var(--w,27px);height:var(--w,27px);overflow:visible}
/* 사진 */
.a-ph{position:relative;background:#f4f4f0;padding:9px;box-shadow:0 1px 1px rgba(0,0,0,.5),0 5px 12px rgba(0,0,0,.28);transform:rotate(var(--r,0deg))}
.a-ph[data-lb]{cursor:zoom-in}
.a-ph::before,.a-ph::after,.a-ph>u::before,.a-ph>u::after{content:"";position:absolute;z-index:2;width:27px;height:27px;background:#0c0f10}
.a-ph::before{left:-5px;top:-5px;clip-path:polygon(0 0,100% 0,0 100%)}.a-ph::after{right:-5px;bottom:-5px;clip-path:polygon(100% 0,100% 100%,0 100%)}
.a-ph>u::before{right:-5px;top:-5px;clip-path:polygon(0 0,100% 0,100% 100%)}.a-ph>u::after{left:-5px;bottom:-5px;clip-path:polygon(0 0,100% 100%,0 100%)}
.a-ph .im{width:100%;height:100%;overflow:hidden}
.dt b{font-weight:inherit}.a-po .dt{right:11px!important;bottom:8px!important}.a-po .im{position:relative;container-type:inline-size}@container (max-width:150px){.dt b{display:none}}.a-pt{display:grid;gap:7px;margin-top:10px}.a-pt>span{display:flex;justify-content:space-between;gap:10px;font-size:13px;font-weight:700}.a-pt>span em{font-style:normal;font-weight:500;color:#8a8576}.a-pt:empty{display:none}.a-pt .r{display:grid;grid-template-columns:44px 142px 130px minmax(0,1fr);gap:8px;align-items:center}.a-pt .r img{width:44px;height:34px;border-radius:3px}.a-pt .r input{width:100%;min-width:0;padding:0 8px}.a-pt .r small{font-size:12px;color:#8a8576;line-height:1.3}@media(max-width:760px){.a-pt .r{grid-template-columns:44px minmax(0,1.25fr) minmax(0,1fr)}.a-pt .r small{grid-column:2/4}.a-pt .r small:empty{display:none}.a-pt .r input::-webkit-calendar-picker-indicator{margin-left:0;width:14px;padding:0}.a-pt .r input{padding:0 7px;font-size:13.5px}}
.a-ph .dt,.a-po .dt{position:absolute;right:20px;bottom:15px;font-family:var(--cam);font-weight:700;font-size:15px;line-height:1.2;color:#ffa948;text-shadow:0 0 2px rgba(50,16,0,1),0 0 3px rgba(50,16,0,.9),0 0 8px rgba(255,120,20,.65);letter-spacing:1px;white-space:pre}

/* 첫 장 */
.a-hero{padding:118px 0 60px}
.a-hg{display:grid;grid-template-columns:minmax(0,1.82fr) minmax(0,1fr);gap:0 58px;align-items:start}
.a-hg .big{aspect-ratio:812/530;width:100%}
.a-cp{margin-top:18px;font-size:26px}
.a-yr{font-family:var(--dig);font-weight:700;font-size:clamp(120px,13.2vw,212px);line-height:.86;letter-spacing:-.01em;white-space:nowrap;margin-left:-6px}
.a-nm0.a-nm0{font-family:var(--hand);font-weight:400;letter-spacing:0;margin:30px 0 0;font-size:40px;line-height:1.25;white-space:nowrap}
.a-ld0{margin-top:12px;font-family:var(--mel);font-size:27px;line-height:1.55}
.a-ys{display:flex;flex-wrap:wrap;gap:8px 30px;margin-top:22px;font-size:27px}.a-ys button:hover{color:var(--yel)}
.a-sm0{width:min(330px,84%);margin:44px 0 0 auto}.a-sm0 .a-ph{aspect-ratio:330/236;--r:1.6deg}.a-sm0 p{margin-top:16px;font-family:var(--pen);font-size:30px;line-height:1.15}
.a-hero .a-in{position:relative}.a-root>.a-sl{position:absolute;right:20px;top:58px;z-index:46;font-family:var(--sans)}.a-sl>button{display:flex;align-items:center;justify-content:center;box-sizing:border-box;height:34px;margin-left:auto;padding:0 14px 1px;border-radius:17px;background:#ece8dc;color:#2a2c2b;font:600 14px/33px var(--sans);white-space:nowrap;box-shadow:0 2px 8px #0007}.a-sl>button:hover{background:#fff}.a-sl .sl{box-sizing:border-box;width:max-content;min-width:210px;max-height:60vh;margin-top:8px;padding:8px 16px;overflow:auto;background:#f4f1e8;color:#26363f;border-radius:6px;box-shadow:0 10px 30px #000a;font-size:15px;line-height:22px}.a-sl .sl[hidden]{display:none}.a-sl .sl p{margin:0;padding:6px 0;color:#5c5a50;white-space:nowrap}.a-sl .sl div{display:grid;grid-template-columns:1fr auto;gap:0 22px;padding:7px 0;white-space:nowrap}.a-sl .sl div+div{border-top:1px solid #dcd6c4}.a-sl .sl b{font-weight:600}.a-sl .sl span{text-align:right;font-variant-numeric:tabular-nums}.a-sl .sl em{grid-column:1/3;font-style:normal;font-size:13px;line-height:19px;color:#8a5a12}@media(max-width:760px){.a-sl{right:12px;top:52px}}.a-egg{margin:-12px 0 34px;text-align:center;font-size:24px;line-height:32px;color:#d3dbda;word-break:keep-all;text-wrap:balance}.a-egg span{display:inline-block}.a-egg b{color:var(--yel);font-weight:700}@media(max-width:760px){.a-egg{margin:0 0 24px;font-size:19px;line-height:26px}}.a-pnh{position:absolute;left:0;right:0;top:-58px;display:flex;align-items:center;justify-content:center;gap:7px;margin:0;font-size:24px;line-height:32px;white-space:nowrap;color:#d3dbda}.a-pnh svg{width:22px;height:22px;flex:none;color:var(--yel)}.a-pnh b{color:var(--wh);font-weight:700}.a-pnh mark{background:linear-gradient(#0000 52%,#ff7ac666 52% 92%,#0000 92%);color:var(--wh);padding:0 3px}@media(hover:none),(max-width:760px){.a-pnh{display:none}}
.a-toc{display:flex;flex-wrap:wrap;gap:10px 46px;margin-top:52px;font-size:28px}
.a-toc button{position:relative;white-space:nowrap;transition:color .15s}.a-toc button:hover{color:var(--yel)}.a-toc em{font-style:normal;color:var(--red);margin-right:9px}.a-toc small{font-size:20px;color:var(--dim);margin-left:9px}
/* 제목 */
.a-hd{display:flex;align-items:baseline;flex-wrap:wrap;gap:8px 28px;margin-bottom:46px;min-height:62px}
.a-hd h2{font-size:48px;line-height:1.2;white-space:nowrap}.a-hd p{color:var(--dim)}
.a-eb{display:inline-flex;align-items:center;justify-content:center;gap:7px;height:36px;line-height:36px;padding:.5px 16px 0;border-radius:3px;background:var(--paper);color:var(--ink);font-family:var(--sans);font-weight:700;font-size:14px;white-space:nowrap;box-shadow:0 2px 5px rgba(0,0,0,.4);transform:rotate(-.6deg);align-self:center}
.a-eb:hover{background:#fff}.a-eb svg{width:11px;height:11px;flex:none}
.a-hd .rt{margin-left:auto;display:flex;gap:12px;align-self:center}
/* 숫자 쪽지 (모눈종이) */
.a-gr{position:relative;display:inline-block;max-width:100%;margin:0 0 46px;padding:22px 30px 20px 26px;color:#2b3133;background:linear-gradient(rgba(60,100,130,.2) 1px,transparent 1px) 0 0/100% 18px,linear-gradient(90deg,rgba(60,100,130,.2) 1px,transparent 1px) 0 0/18px 100%,#e4e7e0;box-shadow:0 2px 8px rgba(0,0,0,.4);transform:rotate(-.7deg)}
.a-gr table{border-collapse:collapse}.a-gr td{padding:4px 0;white-space:nowrap;vertical-align:baseline;font-size:25px}.a-gr td+td{padding-left:26px}.a-gr b{font-weight:700;font-size:36px;color:#22508a}.a-gr b+span{margin-left:4px}.a-gr .gd{display:block;font-style:normal;font-size:21px;line-height:1.2;color:#a33b32;white-space:normal}
/* 연표 */
.a-wl{display:flex;flex-direction:column;gap:36px}.a-wl .rw{display:flex;gap:34px;align-items:flex-start}
.a-fr,.a-sl{position:relative;min-width:0}.a-sl{flex:none;max-width:100%}.a-sl .a-gr{margin:0;transform:rotate(-.7deg)}.a-fr.new{animation:jalNew .6s ease}
.a-wl .tp{position:absolute;z-index:4;left:50%;top:-14px;width:96px;height:26px;margin-left:-48px;background:rgba(214,205,170,.72);transform:rotate(-2deg);pointer-events:none}
.a-po{display:block;width:100%;padding:13px 13px 18px;background:#f4f3ee;color:#262c2e;box-shadow:0 1px 1px rgba(0,0,0,.45),0 8px 18px rgba(0,0,0,.34);transform:rotate(var(--r,0deg));transition:transform .28s cubic-bezier(.2,.8,.3,1),box-shadow .28s}
.a-fr:hover .a-po{transform:none;box-shadow:0 1px 1px rgba(0,0,0,.45),0 16px 30px rgba(0,0,0,.48)}
.a-po .pi{display:flex;gap:7px;height:var(--h);margin-bottom:13px}.a-po .im{flex:1 1 0;min-width:0;overflow:hidden;background:#14181a;cursor:zoom-in}
.a-fr h4{font-size:27px;line-height:1.3;font-weight:700;padding:0 4px}.a-fr h4 b{color:#2c6590;font-weight:700;margin-right:10px;white-space:nowrap}
.a-fr .nt{margin:4px 0 0;padding:0 4px;font-size:24px;line-height:1.35;color:#51585a}
.a-fr .st{display:inline-block;margin:6px 16px 4px 24px;line-height:1.15;color:#c04a3d;white-space:nowrap}
.a-fr.me .a-po{padding:28px 22px 22px;background:var(--c)}.a-fr.me h4{padding-right:30px}.a-fr.me h4 b{display:block}.a-fr.me .nt{color:#45453a}
.a-fr.nx .a-po{background:none;box-shadow:inset 0 0 0 2px rgba(232,234,229,.2);color:var(--dim);text-align:center;cursor:pointer}.a-fr.nx .pi{height:calc(var(--h)*.72);align-items:center;justify-content:center;background:rgba(232,234,229,.05)}.a-fr.nx .pi svg{width:44px;height:44px}.a-fr.nx h4{font-size:23px;font-weight:400;padding:0}.a-fr.nx:hover .a-po{color:var(--yel);box-shadow:inset 0 0 0 2px rgba(233,212,138,.5)}
.a-wl{container-type:inline-size}.a-fr.z .pi{height:calc(var(--zh)*1cqw)}
.a-rz{position:absolute;z-index:3;right:0;bottom:0;width:30px;height:30px;padding:0;cursor:nwse-resize;touch-action:none;opacity:.55;transition:opacity .2s}.a-rz::before{content:"";position:absolute;right:4px;bottom:4px;width:11px;height:11px;border:solid #fff;border-width:0 3px 3px 0;filter:drop-shadow(0 0 1.5px rgba(0,0,0,.9))}.im:hover>.a-rz,.a-rz:focus-visible{opacity:1}
.a-zm{position:absolute;z-index:3;left:8px;top:8px;display:flex;border-radius:14px;background:rgba(12,15,16,.72);opacity:0;transition:opacity .2s}.im:hover>.a-zm,.a-zm:focus-within{opacity:1}.a-zm button{position:relative;width:28px;height:28px;padding:0;border-radius:50%}.a-zm button:hover{background:rgba(255,255,255,.18)}.a-zm button::before,.a-zm .in::after{content:"";position:absolute;left:9px;top:13px;width:10px;height:2px;background:#fff}.a-zm .in::after{transform:rotate(90deg)}
.a-fr.fz .a-po{min-width:200px}.a-fr.fz .pi{flex-wrap:wrap;align-items:flex-start;height:auto}.a-fr.fz .im{flex:none;width:calc(var(--w)*.1cqw);height:calc(var(--h)*.1cqw)}.im.mv{cursor:grab}.im.mv.on,.im.mv.on *{cursor:grabbing!important}.im.mv img{-webkit-user-drag:none;user-select:none}
.a-fr.rz{z-index:8}.a-fr.rz .a-po{transform:none;transition:none}.a-wl .rw:has(.rz){flex-wrap:wrap}.a-wl .rw:has(.fz){flex-wrap:wrap}.a-wl.rzing{user-select:none}.a-wl.rzing .a-zm{opacity:0}
.a-more{position:absolute;z-index:7;top:20px;right:20px;width:30px;height:30px;border-radius:50%;display:flex;align-items:center;justify-content:center;gap:3px;background:rgba(12,15,16,.62)}.a-more:hover{background:#0c0f10}.a-fr.me .a-more{top:14px;right:12px}
.a-more i{width:3.5px;height:3.5px;border-radius:50%;background:var(--wh)}
.a-mm{position:absolute;z-index:9;right:20px;top:56px;padding:5px;border-radius:10px;background:#fff;color:var(--ink);box-shadow:0 14px 30px rgba(0,0,0,.5);display:flex;flex-direction:column;font-family:var(--sans)}
.a-mm button{height:32px;line-height:32px;padding:.5px 14px 0;border-radius:7px;font-size:13px;font-weight:700;white-space:nowrap}.a-mm button:hover{background:#eeece4}.a-mm .del{color:#c0342b}

/* 앙케이트 */
.a-eye{display:inline-flex;align-items:center;justify-content:center;height:24px;line-height:24px;margin-left:12px;padding:0 11px;border-radius:12px;background:rgba(232,234,229,.16);color:var(--wh);font-family:var(--sans);font-size:11.5px;font-weight:700;white-space:nowrap;vertical-align:4px}
.a-eye.off{background:#b8483c;color:#fff}
/* 줄 있는 종이 */
.a-lp{position:relative;padding:40px 44px 26px;margin-bottom:40px;background:var(--pp);color:#23292b;box-shadow:0 2px 8px rgba(0,0,0,.4);transform:rotate(var(--r))}.a-lp::before{content:"";position:absolute;left:50%;top:-13px;width:118px;height:27px;margin-left:-59px;background:rgba(214,205,170,.68);transform:rotate(-1.5deg)}
.a-lp h4{font-size:35px;line-height:1.3;font-weight:700;padding-bottom:12px;border-bottom:3px solid #23292b;margin-bottom:4px;overflow-wrap:anywhere}
.a-lp p{font-size:29px;line-height:1.45;font-weight:700;color:#2c3336;padding:13px 2px;overflow-wrap:anywhere}.a-lp p+p{border-top:2px dotted rgba(42,44,43,.26)}
.a-lp .a-eye{background:rgba(42,44,43,.12);color:var(--ink)}.a-lp .a-eye.off{background:#b8483c;color:#fff}
.a-sp.ng::before{display:none}
.a-lps{position:relative;z-index:1;width:min(1260px,calc(100vw - 340px));margin:0 auto;padding-top:22px;display:grid;gap:58px}.a-lps .a-lp{min-width:0;margin:0;padding:40px 46px 28px}.a-lps .a-lp.hid{opacity:.55}
.a-lk2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:0 64px}.lg .a-lk2{display:block;columns:3;column-gap:46px}.a-lp.lg p{font-size:25px;line-height:1.4;padding:11px 2px;break-inside:avoid;border-top:0;border-bottom:2px dotted rgba(42,44,43,.26)}.a-lp.lg p:last-child{border-bottom:0}.a-lp.lg p.lo{break-inside:auto;orphans:3;widows:3;border-bottom:0;-webkit-box-decoration-break:clone;box-decoration-break:clone}.a-lp.lg p.lo+p{border-top:2px dotted rgba(42,44,43,.26)}
/* 어워드 */
.w-ch{display:flex;align-items:baseline;gap:18px;margin:0 0 30px}.w-ch em{font-style:normal;font-family:var(--dig);font-size:34px;color:var(--red);white-space:nowrap}.w-ch h3{font-size:36px;font-weight:700;color:#fff;white-space:nowrap}.w-ch p{color:var(--dim);font-size:24px;white-space:nowrap}
.w-ad{margin-left:auto;display:inline-flex;align-items:center;gap:12px;align-self:center}.w-ad small{font-size:21px;color:var(--wh);white-space:nowrap}.w-ad small i{font-style:normal;color:var(--dim)}.a-eb[hidden]{display:none}
.w-g{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:40px 34px}
.w-s{position:relative;display:flex;flex-direction:column;background:radial-gradient(circle at 0 50%,#0000 9px,var(--p) 9.5px) 0 0/51% 26px repeat-y,radial-gradient(circle at 100% 50%,#0000 9px,var(--p) 9.5px) 100% 0/51% 26px repeat-y;color:#24292b;padding:18px 20px 16px;transform:rotate(var(--r))}
.w-s[role="button"]{cursor:pointer}.w-s[role="button"]:hover .mo{text-decoration:underline;text-underline-offset:4px}.w-s.hid{opacity:.5}
.w-s .no{display:flex;justify-content:space-between;align-items:center;height:24px;font:700 15px/1 var(--cam,var(--sans));color:#a33b32;margin-bottom:6px;white-space:nowrap}.w-s .no .a-eye{margin:0;background:rgba(42,44,43,.12);color:var(--ink);vertical-align:0}.w-s .no .a-eye.off{background:#b8483c;color:#fff}
.w-s .q{flex:1;display:flex;align-items:center;justify-content:center;min-height:34px;font-size:26px;font-weight:700;line-height:1.25;text-align:center;word-break:keep-all;text-wrap:balance}
.w-s .f{position:relative;height:138px;margin:12px 0 10px;background:#fbf7ea;display:grid;place-items:center;overflow:hidden}.w-s .f b{display:flex;flex-wrap:wrap;justify-content:center;gap:0 .16em;padding:0 8px;font:400 var(--z)/1.05 var(--pen);-webkit-text-stroke:.9px #24292b;text-align:center}.w-s .f b span{white-space:nowrap}.w-s .f b u{text-decoration:none}
.w-s .fo,.w-s .bg{position:absolute;inset:0;width:100%;height:100%}.w-s .fo{background:linear-gradient(112deg,#b9bfc2,#dde1e2 45%,#9ea6aa);transition:opacity .4s}.w-s i.fo{background:var(--foil,linear-gradient(112deg,#b9bfc2,#dde1e2 45%,#9ea6aa)) 0 0/100% 100%}.w-s canvas.fo{background:none}.w-s .bg{background:var(--fbg,none) 0 0/480px 150px no-repeat}.w-s .f b{position:relative}.w-s .f[data-sc],.w-s.hand .f{cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none}
.w-s .ft{min-height:98px;text-align:center}.w-s .ft p.c{font:400 26px/30px var(--mel);color:#a33b32;word-break:keep-all}.w-s .ft p.c.x{color:#6f6959;font-size:23px}.w-s .ft .k{font-size:20px;line-height:1.3;color:#4a4f4e;word-break:keep-all;overflow-wrap:anywhere;text-wrap:balance}.w-s .mo{display:inline-block;margin-top:4px;font-size:25px;font-weight:700;line-height:1.3;color:#7a4f1c;white-space:nowrap}.w-s.ing .ft{opacity:0}.w-s.op .ft{transition:opacity .4s}
.w-rec{display:flex;flex-wrap:wrap;gap:16px 0;margin:0 0 40px;padding:20px 10px 16px;background:#ece7da;color:#2a2f30;box-shadow:0 2px 8px #0007;transform:rotate(-.25deg)}.w-rec>div{flex:1 1 19%;padding:4px 12px;text-align:center;border-left:2px dotted #2a2c2b40;white-space:nowrap;min-width:0}.w-rec>div:nth-child(n+6){flex-basis:22%}.w-rec>div:first-child,.w-rec>div:nth-child(6){border-left:0}.w-rec>div:nth-child(n+6) b{font-size:42px;line-height:55px}.w-rec span{display:block;font-size:20px;color:#5c5a50}.w-rec b{display:block;font:400 48px/1.15 var(--pen);-webkit-text-stroke:.6px #2a2f30}.w-rec i{position:relative;top:-6px;font:400 23px/1 var(--mel);-webkit-text-stroke:0;margin:0 0 0 4px;color:#a33b32}
.w-pd{position:relative;isolation:isolate;display:grid;grid-template-columns:1fr 1.14fr 1fr;align-items:end;box-sizing:border-box;max-width:1500px;margin:14px auto 0;padding:150px 190px 66px;overflow:hidden;border-radius:12px;background:radial-gradient(62% 70% at 50% 46%,#96343a,#5a1822 52%,#290a10);box-shadow:0 0 0 7px #1c090c,0 0 0 11px #d9a63a,0 0 0 13px #7b5513,0 0 70px #ffb84a30,0 30px 60px #000a}
.w-pd .ry{position:absolute;z-index:-3;left:50%;top:36%;width:1900px;height:1900px;margin:-950px 0 0 -950px;background:repeating-conic-gradient(#ffd98030 0 6deg,transparent 6deg 12deg);animation:pdSpin 80s linear infinite;will-change:transform}.w-pd .vg{position:absolute;z-index:-2;inset:0;background:radial-gradient(56% 66% at 50% 48%,#ffcf6b2e,#5a182200 48%,#290a10e6 96%);pointer-events:none}
.w-pd .cu{position:absolute;z-index:3;top:0;left:0;width:178px;height:calc(100% - 44px);filter:drop-shadow(8px 0 12px #0008);pointer-events:none}.w-pd .cu.r{left:auto;right:0;transform:scaleX(-1)}.w-pd .vl{position:absolute;z-index:4;left:0;right:0;top:0;height:100px;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 150 100'%3E%3Cdefs%3E%3ClinearGradient id='a' x2='1' y2='0'%3E%3Cstop stop-color='%235a0c16'/%3E%3Cstop offset='.25' stop-color='%23b42a38'/%3E%3Cstop offset='.5' stop-color='%23d64a55'/%3E%3Cstop offset='.75' stop-color='%23a32231'/%3E%3Cstop offset='1' stop-color='%235a0c16'/%3E%3C/linearGradient%3E%3C/defs%3E%3Cpath d='M0 0h150v38Q75 112 0 38z' fill='url(%23a)'/%3E%3Cpath d='M22 0Q40 40 75 66M128 0Q110 40 75 66M75 0v66' stroke='%2350091355' stroke-width='3' fill='none'/%3E%3Cpath d='M-4 34Q75 112 154 34' fill='none' stroke='%23f2c14e' stroke-width='7'/%3E%3Cpath d='M-4 40Q75 120 154 40' fill='none' stroke='%23b07a18' stroke-width='5' stroke-dasharray='2 3'/%3E%3Ccircle cx='0' cy='36' r='9' fill='%23ffd66b'/%3E%3Ccircle cx='150' cy='36' r='9' fill='%23ffd66b'/%3E%3C/svg%3E") 50% 0/150px 100px repeat-x;filter:drop-shadow(0 7px 8px #0008);pointer-events:none}
.w-pd .fl{position:absolute;z-index:4;left:0;right:0;bottom:0;height:46px;background:linear-gradient(#f0c559,#a8741b 9%,#7e1b25 10%,#430c13);pointer-events:none}.w-pd .fl::before,.w-pd .fl::after{content:"";position:absolute;inset:7px 0 0;background:radial-gradient(circle at 50% 50%,#fffbe0 0 4px,#ffc549 5px 7px,#ffb02f55 8px 13px,transparent 14px) 50% 50%/76px 100% repeat-x;animation:pdTwk 1.6s ease-in-out infinite}.w-pd .fl::after{background-position:calc(50% + 38px) 50%;animation-delay:-.8s}
.w-pd .sk{position:absolute;z-index:-1;width:26px;height:26px;background:#fff0b8;clip-path:polygon(50% 0,58% 42%,100% 50%,58% 58%,50% 100%,42% 58%,0 50%,42% 42%);animation:pdSk 2.8s var(--d) ease-in-out infinite both;pointer-events:none}
.w-pd .pl{position:relative;z-index:1;display:flex;flex-direction:column;align-items:center;min-width:0}.w-pd .p1{z-index:2}.w-pd .pl[role="button"]{cursor:pointer}.w-pd .pl::before{content:"";position:absolute;z-index:-1;left:50%;bottom:calc(var(--h) - 4px);width:330px;height:900px;transform:translateX(-50%);clip-path:polygon(44% 0,56% 0,100% 100%,0 100%);background:linear-gradient(#fff6d6,#ffe7a0 40%,#ffe7a030);opacity:.09;transition:opacity .5s;pointer-events:none}.w-pd .pl[role="button"]:hover::before{opacity:.17}.w-pd .pl.op::before{opacity:.36}
.w-pd .p1{--h:392px;--k:#ffdf7e;--g:linear-gradient(100deg,#a36d12,#e9b93f 14%,#fff0b4 31%,#eabb45 47%,#c98f1f 68%,#f6d774 86%,#a87316)}.w-pd .p2{--h:314px;--k:#fff;--g:linear-gradient(100deg,#7f8c94,#c3ced4 14%,#fbfdfe 31%,#c6d1d7 47%,#98a6ae 68%,#e4ebee 86%,#84919a)}.w-pd .p3{--h:262px;--k:#ffd0a6;--g:linear-gradient(100deg,#7a441d,#c37e48 14%,#f7cda5 31%,#c98550 47%,#a0602f 68%,#e5a877 86%,#7f4820)}
.w-pd .up{position:relative;display:flex;flex-direction:column;align-items:center;width:100%;margin-bottom:30px}.w-pd .md{width:172px;height:auto;filter:drop-shadow(0 7px 8px #0007)}.w-pd .p1 .md{width:224px}.w-pd .md text{font:700 56px var(--sans)}
.w-pd .nm{position:relative;display:flex;align-items:center;justify-content:center;height:112px;width:100%}.w-pd .p1 .nm{height:130px}.w-pd .nm b{font:400 calc(var(--s,82px)*var(--z,1))/1 var(--pen);color:#fff;-webkit-text-stroke:1.2px #fff;white-space:nowrap;padding-top:6px;text-shadow:0 3px 3px #0009,0 0 26px #ffe9b080}.w-pd .p1 .nm b{--s:104px;color:#ffe38f;-webkit-text-stroke-color:#ffe38f;text-shadow:0 3px 3px #0009,0 0 34px #ffc94aa0}.w-pd .nm .bl{filter:blur(11px);-webkit-text-stroke-width:6px;user-select:none;-webkit-user-select:none}
.w-pd .bk{position:relative;box-sizing:border-box;width:100%;height:var(--h);padding-top:24px;text-align:center;color:#2b2112;background:var(--g);box-shadow:inset 0 5px 0 #fff9,inset 0 -50px 60px #0003,inset 0 0 0 2px #0002,0 18px 30px #0007}.w-pd .bk::before{content:"";position:absolute;left:0;right:0;bottom:100%;height:26px;background:var(--g);filter:brightness(1.12);clip-path:polygon(5% 0,95% 0,100% 100%,0 100%)}.w-pd .bk::after{content:"";position:absolute;inset:16px 14px 58px;border:2px solid #fff8;border-radius:8px;box-shadow:0 0 0 1px #0003,inset 0 0 0 1px #0003;pointer-events:none}
.w-pd .bk em{display:block;font:400 92px/1 var(--pen);-webkit-text-stroke:2px #2b2112;text-shadow:0 2px 0 #fffa;padding-top:10px}.w-pd .p1 .bk em{font-size:132px}.w-pd .p3 .bk em{font-size:76px}.w-pd .bk em small{position:relative;top:-.55em;font:700 .3em/1 var(--hand);-webkit-text-stroke:0;margin-left:4px}
.w-pd .pn1{position:relative;z-index:1;display:inline-block;min-width:62%;margin-top:6px;padding:12px 20px 10px;border-radius:12px;background:#fffaf0;box-shadow:0 0 0 2px #0002,0 5px 12px #0004}.w-pd .mc{display:flex;justify-content:center;gap:16px;font:400 34px/1 var(--pen);white-space:nowrap}.w-pd .mc span{display:inline-flex;align-items:center;gap:7px}.w-pd .mc i{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;width:34px;height:34px;border-radius:50%;background:var(--m);color:#fff;font:700 16px/34px var(--sans)}.w-pd .pt{margin-top:6px;font:400 34px/1.1 var(--mel);color:#a33b32;white-space:nowrap}.w-pd .nn{font-size:22px;line-height:1.3;word-break:keep-all}
.w-pd .fx{position:absolute;z-index:-1;left:50%;top:30%;width:560px;height:560px;margin:-280px 0 0 -280px;border-radius:50%;background:radial-gradient(closest-side,#fffbe6,#ffdf82 24%,#ffc84a70 48%,transparent);pointer-events:none}.a-cf{position:fixed;left:0;top:0;z-index:45;pointer-events:none}
@media(min-width:761px) and (max-height:1060px){.w-pd{zoom:.84}}@media(min-width:761px) and (max-height:880px){.w-pd{zoom:.68}}
@keyframes pdSpin{to{transform:rotate(360deg)}}@keyframes pdTwk{50%{opacity:.25}}@keyframes pdSk{0%,100%{transform:scale(.1) rotate(0);opacity:0}50%{transform:scale(1) rotate(45deg);opacity:.95}}
/* 단톡방 */
.w-rm{width:min(920px,100%);margin:0 auto;background:#b2c7d9;border-radius:22px;overflow:hidden;box-shadow:0 0 0 10px #15191b,0 24px 50px #0008;color:#1c1c1c;font-family:var(--sans)}.w-rm>header{display:flex;align-items:center;height:72px;padding:0 26px;background:#a5bccf;font:700 22px/1 var(--sans);color:#1f2b33}.w-rm .in0{padding:26px 28px 34px;display:grid;gap:34px;min-height:220px}.w-rm .it{display:grid;gap:14px;min-width:0}.w-rm .no0{align-self:center;text-align:center;font:500 19px/1.4 var(--sans);color:#4c6272}
.w-rm .dt{justify-self:center;height:32px;line-height:32px;padding:0 18px;border-radius:16px;background:#8fa8bb;color:#fff;font:600 15px/32px var(--sans);white-space:nowrap}
.w-rm .fc{display:block;flex:none;width:52px;height:52px;border-radius:20px;overflow:hidden;font-style:normal}.w-rm .fc svg{display:block;width:100%;height:100%;opacity:.9}.w-rm .fc.h{background:#5d6f79;color:#fff;font:700 24px/52px var(--sans);text-align:center}.w-rm .fc.x{height:0}.w-rm .ln{display:flex;gap:12px;align-items:flex-start}.w-rm .ln.ct{margin-top:-8px}.w-rm .ln>div{min-width:0}.w-rm .who{display:block;font:600 16px/1.3 var(--sans);color:#24313a;margin-bottom:5px;white-space:nowrap}.w-rm .who .bl{display:inline-block;filter:blur(7px);user-select:none;-webkit-user-select:none}.w-rm .ln p{display:flex;align-items:flex-end;gap:8px}.w-rm .bb{display:inline-block;background:#fff;border-radius:5px 17px 17px 17px;padding:10px 15px 9px;font:500 19px/1.4 var(--sans);word-break:keep-all;overflow-wrap:anywhere}.w-rm .ln.me .bb{background:#fee500}.w-rm .ln p small{font:400 13px/1 var(--sans);color:#4c5f6b;white-space:nowrap;padding-bottom:3px}.w-rm .em{width:112px;height:97px;display:block}
.w-rm .typ .bb{display:flex;gap:6px;height:46px;align-items:center;padding:0 17px;box-sizing:border-box}.w-rm .typ .bb i{width:8px;height:8px;border-radius:50%;background:#7c8a93;animation:rmDot 1s infinite}.w-rm .typ .bb i:nth-child(2){animation-delay:.15s}.w-rm .typ .bb i:nth-child(3){animation-delay:.3s}.w-rm .pop{animation:rmPop .32s cubic-bezier(.2,.9,.3,1.2) both;transform-origin:0 100%}
.w-rm .nt0{display:flex;align-items:center;gap:18px;padding:16px 24px;border-radius:14px;background:#fff;box-shadow:0 1px 3px #0002}.w-rm .nt0[role="button"]{cursor:pointer}.w-rm .nt0[role="button"]:hover{box-shadow:0 0 0 3px #fee500}.w-rm .tr{flex:none;width:52px;height:52px;border-radius:50%;background:#fee500;display:grid;place-items:center}.w-rm .tr svg{width:28px}.w-rm .nt0>div{min-width:0}.w-rm .nt0 h4{font:700 23px/1.3 var(--sans);white-space:nowrap}.w-rm .nt0 p{font:500 16.5px/1.45 var(--sans);color:#5f686e;word-break:keep-all}.w-rm .nt0>b{margin-left:auto;font:400 60px/1 var(--pen);-webkit-text-stroke:.8px #1c1c1c;white-space:nowrap;padding-top:5px}.w-rm .nt0>b.bl{filter:blur(12px);user-select:none;-webkit-user-select:none}.w-rm .nt0.go>b{animation:pdHold .9s ease-in forwards}.w-rm .new .nt0>b{animation:pdOpen .9s cubic-bezier(.2,.8,.3,1)}
.w-rm .inp .fin{color:#24313a;white-space:normal;line-height:1.5}.w-rm .fin b{display:inline-block;font-weight:600;white-space:nowrap}.w-rm .fin .a-frog{margin-left:.45em;width:1.5em;height:1.4em;vertical-align:-.2em}.w-rm .inp{display:flex;align-items:center;gap:14px;height:78px;background:#fff;padding:0 16px 0 26px;color:#6f797f;font:500 18px/1 var(--sans);white-space:nowrap}.w-rm .inp button{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;margin-left:auto;height:48px;line-height:48px;padding:0 24px;border-radius:12px;background:#fee500;color:#1c1c1c;font:700 17px/48px var(--sans)}.w-rm .inp button:hover{background:#ffd900}.w-rm .inp button:disabled{opacity:.5}
@keyframes rmDot{0%,60%,100%{transform:none;opacity:.5}30%{transform:translateY(-5px);opacity:1}}@keyframes rmPop{from{opacity:0;transform:translateY(12px) scale(.94)}}
/* 롤링페이퍼 노트 */
.a-bk{position:relative}.a-bk .a-to{display:none}.a-bk .bm{position:absolute;left:0;top:0;height:0;overflow:hidden;visibility:hidden}.a-bk .q{display:block;margin:0;line-height:1.36;overflow-wrap:anywhere;word-break:keep-all;text-wrap:pretty}.a-bk .pp .q{transform:rotate(var(--r))}
.a-bk .bw{position:relative;margin:0 auto}.a-bk .bw::before{content:"";position:absolute;inset:-13px -15px -17px;border-radius:15px;background:linear-gradient(90deg,#6b2723,#84332d 48%,#5f211e 50%,#84332d 52%,#6b2723);box-shadow:0 22px 40px #0008}.a-bk .bw::after{content:"";position:absolute;left:4px;right:4px;bottom:-8px;height:9px;background:repeating-linear-gradient(#e6dfcc 0 1px,#b9b19c 1px 3px);border-radius:0 0 6px 6px}
.a-bk .st{position:absolute;inset:0;z-index:2;display:flex;user-select:none;-webkit-user-select:none}.a-bk .pp{position:relative;flex:none;box-sizing:border-box;width:var(--pw);height:var(--ph);padding:var(--py) var(--px) 0;color:#26323a;background:linear-gradient(90deg,#0000 calc(100% - 46px),#5a4a2a2b),repeating-linear-gradient(#0000 0 46px,#9db4c64d 46px 48px) 0 34px,#fbf7ea;overflow:hidden;text-align:left}.a-bk .pp.r{background:linear-gradient(270deg,#0000 calc(100% - 46px),#5a4a2a2b),repeating-linear-gradient(#0000 0 46px,#9db4c64d 46px 48px) 0 34px,#fbf7ea;border-radius:0 7px 7px 0}.a-bk .pp.l{border-radius:7px 0 0 7px}.a-bk .pp.l::before{content:"";position:absolute;left:calc(var(--px) - 16px);top:0;bottom:0;width:2px;background:#d9807a66}
.a-bk .pp{display:flex;flex-direction:column}.a-bk .ti{flex:none;display:flex;align-items:baseline;gap:14px;height:112px;margin-top:-18px;white-space:nowrap}.a-bk .ti b{font:400 84px/1.15 var(--pen);-webkit-text-stroke:1px #26323a}.a-bk .ti span{font:400 31px/1 var(--mel);color:#a33b32}.a-bk .ls{flex:none;display:flex;flex-direction:column;gap:var(--gp)}.a-bk .pn{position:absolute;bottom:20px;left:var(--px);font:400 22px/1 var(--mel);color:#8a8a80}.a-bk .pp.r .pn{left:auto;right:var(--px)}.a-bk .bw.mr .pp.r .pn{right:104px}
.a-bk .mr .st::after{content:"";position:absolute;right:0;bottom:0;width:58px;height:58px;background:linear-gradient(315deg,#efe7d3 48%,#b9ae93 50%,#fffdf5 56%,#e8dfc9 92%,#0000 93%);border-radius:0 0 7px 0;box-shadow:-3px -3px 7px #0002;transition:width .25s,height .25s;cursor:pointer}.a-bk .mr .st:hover::after{width:92px;height:92px}
.a-bk .tb{position:absolute;left:calc(100% - 4px);top:26px;display:grid;gap:8px;z-index:0;justify-items:start}.a-bk .tb button{display:flex;align-items:center;height:var(--th);padding:0 18px 0 24px;border-radius:0 9px 9px 0;background:var(--c);color:#26323a;font:700 min(24px,calc(var(--th)*.62))/1 var(--hand);white-space:nowrap;filter:brightness(.86);transition:padding .2s}.a-bk .tb button:hover{padding-left:32px;filter:none}.a-bk .tb .on{padding-left:40px;filter:none}
.a-bk .lw{position:absolute;inset:0;z-index:3;perspective:3600px;perspective-origin:50% 42%;pointer-events:none}.a-bk .lf{position:absolute;left:50%;top:0;width:var(--pw);height:var(--ph);transform-style:preserve-3d}.a-bk .sx{position:absolute;left:0;top:0;height:100%;transform-origin:0 50%;transform-style:preserve-3d}.a-bk .fa{position:absolute;inset:0;overflow:hidden;backface-visibility:hidden;-webkit-backface-visibility:hidden}.a-bk .fa.b{transform:rotateY(180deg)}.a-bk .fa>div{position:absolute;top:0;width:var(--pw)}.a-bk .fa u{position:absolute;inset:0;background:#3a2c14;opacity:0}.a-bk .sh{position:absolute;top:0;bottom:0;width:var(--pw);background:linear-gradient(90deg,#0008,#0000 70%);opacity:0;pointer-events:none}
.a-bk .nv0{display:flex;justify-content:center;align-items:center;gap:26px;margin-top:44px;font:400 29px/1.2 var(--mel);color:var(--dim);white-space:nowrap}.a-bk .nv0 span{min-width:250px;text-align:center}.a-bk .nv0 i{font-style:normal;margin-left:14px;color:#fff}.a-bk .nv0 button{display:grid;place-items:center;width:58px;height:58px;border-radius:50%;background:var(--paper);color:#24292b}.a-bk .nv0 button:hover{background:#fff}.a-bk .nv0 button:disabled{opacity:.35}.a-bk .nv0 svg{width:26px;display:block}
/* 롤링페이퍼 */
.a-to{display:flex;flex-wrap:wrap;gap:12px 34px;margin:-12px 0 44px;font-size:28px}.a-to button{white-space:nowrap}.a-to button:hover{color:var(--yel)}.a-to small{font-size:19px;color:var(--dim);margin-left:6px}
.a-end{padding:60px 0 110px;text-align:center;background:${BULBS} 0 -2px repeat-x,radial-gradient(90% 420px at 50% 0,rgba(255,205,130,.17),transparent 75%),#26363f ${GRAIN}}.a-end p{margin:0;font-family:var(--pen);font-size:36px;line-height:1.4}.a-end span{display:inline-block;white-space:nowrap}
.a-ldg{padding:40px 0 20px;font-family:var(--mel);font-size:28px;color:var(--dim)}
.a-bar{display:flex;align-items:center;gap:8px 16px;flex-wrap:wrap;margin-top:44px;padding:16px 22px;background:var(--paper);color:var(--ink);box-shadow:0 2px 8px rgba(0,0,0,.4);transform:rotate(-.25deg);font-size:21px}
.a-bar b{font-weight:700}.a-bar span{color:var(--sub)}.a-bar .a-eb{margin-left:auto;background:#2a2c2b;color:#f2f0e8;box-shadow:none;transform:none}.a-bar .a-eb:hover{background:#000}
/* 왼쪽 목차 */
.a-nav{position:fixed;left:0;top:0;bottom:0;width:30px;z-index:45;display:flex;align-items:center;pointer-events:none}
.a-nav .pn{pointer-events:auto;position:relative;transform:translateX(-178px);transition:transform .35s cubic-bezier(.2,.8,.2,1);width:206px;flex:none;padding:20px 34px 20px 22px;background:var(--paper);color:var(--ink);clip-path:polygon(0 0,86% 0,86% calc(50% - 40px),100% calc(50% - 32px),100% calc(50% + 32px),86% calc(50% + 40px),86% 100%,0 100%)}
.a-nav .pn:hover,.a-nav .pn:focus-within,.a-nav.open .pn{transform:none}
.a-nav .hd{position:absolute;right:0;top:50%;width:28px;height:66px;margin-top:-33px;display:flex;align-items:center;justify-content:center;font-size:16px;line-height:1.15;text-align:center}
.a-nav .ls{display:flex;flex-direction:column;align-items:flex-start}.a-nav .ls button{height:36px;line-height:36px;font-size:21px;white-space:nowrap}.a-nav .ls .sub{height:30px;line-height:30px;padding-left:18px;font-size:18px;color:var(--sub)}
.a-nav .ls button:hover{color:#b8483c}.a-nav .ls button.on{font-weight:700;color:#b8483c}
.a-tl{position:fixed;left:6px;bottom:16px;z-index:44;display:flex;flex-direction:column;align-items:center;gap:6px;color:var(--ink);font-family:var(--hand)}.a-tl[hidden]{display:none}.a-tl.on{padding:6px 7px 7px;background:var(--paper);box-shadow:0 3px 12px #0006}
.a-tl .hd{width:40px;height:40px;display:grid;place-items:center;background:var(--paper);border-radius:50%;box-shadow:0 2px 8px #0005}.a-tl.on .hd{box-shadow:none;height:30px}.a-tl .hd svg{width:25px;height:25px}.a-tl>b{font-size:15px;line-height:18px;letter-spacing:-.04em;font-weight:700;white-space:nowrap}
.a-tl .sw{display:grid;grid-template-columns:24px 24px;gap:7px 6px}.a-tl .sw button{position:relative;width:24px;height:24px;border-radius:50%;background:var(--k);color:var(--t);box-shadow:inset 0 0 0 1px #0003;display:grid;place-items:center;transition:transform .15s}.a-tl .sw button:not(.no):hover{transform:scale(1.14)}.a-tl .sw svg{width:12px;height:12px}.a-tl .sw .me{box-shadow:0 0 0 2px var(--paper),0 0 0 4px var(--ink)}.a-tl .sw .no{opacity:.42;cursor:not-allowed}.a-tl .sw .no:hover{opacity:1}
.a-tl .sw em{position:absolute;left:calc(100% + 10px);top:50%;transform:translateY(-50%);height:28px;line-height:28px;padding:1px 11px 0;border-radius:6px;background:#26323a;color:#fff;font:600 13px/28px var(--sans);white-space:nowrap;opacity:0;pointer-events:none;z-index:2}.a-tl .sw button:hover em,.a-tl .sw button:focus-visible em{opacity:1}
.a-tl .fr{height:28px;line-height:28px;padding:1px 8px 0;font-size:17px;white-space:nowrap;color:#b8483c;font-weight:700}.a-tl .fr:hover{text-decoration:underline;text-underline-offset:3px}@media(max-height:940px){.a-tl.on{left:33px}}@media(hover:none),(max-width:760px){.a-tl{display:none}}
@media(max-width:1000px){.a-in{width:calc(100% - 84px)}.a-sp::before{display:none}.a-hg{grid-template-columns:minmax(0,1fr)}.a-hg{gap:34px 0}.a-sm0{margin:34px 0 0}}
@media(max-width:760px){.a-in{width:calc(100% - 52px)}.a-sp{padding:62px 0 74px}.a-hero{padding:104px 0 46px}.a-cp{font-size:23px;margin-top:14px}.a-yr{font-size:36vw}.a-nm0{font-size:33px;margin-top:18px}.a-ld0{font-size:23px}.a-toc{gap:8px 28px;margin-top:36px;font-size:24px}.a-toc small{font-size:18px}
.a-hd{margin-bottom:34px;gap:6px 18px}.a-hd h2{font-size:38px}.a-hd .rt{margin-left:0;flex-basis:100%;margin-top:10px}.a-gr{padding:18px 20px}.a-gr td{font-size:21px}.a-gr td+td{padding-left:16px}.a-gr b{font-size:29px}.a-gr td:nth-child(3){display:none}
.a-wl{gap:30px}.a-wl .rw{flex-direction:column;align-items:center;gap:30px}.a-wl .a-fr{flex:none!important;width:100%!important;margin-top:0!important}.a-wl .a-fr.me,.a-wl .a-fr.nx{width:80%}.a-po .pi,.a-fr.z .pi{height:auto;aspect-ratio:4/3}.a-fr.z .pi{aspect-ratio:var(--za)}.a-rz,.a-zm{display:none}.a-fr.fz .pi{aspect-ratio:auto}.a-fr.fz .im{width:var(--pw);height:auto;aspect-ratio:var(--w)/var(--h)}.a-fr.nx .pi{height:150px;aspect-ratio:auto}.a-fr h4{font-size:24px}.a-fr .nt{font-size:22px}

.w-ch{flex-wrap:wrap;gap:4px 12px;margin-bottom:20px}.w-ch h3{font-size:27px}.w-ch p{font-size:18px}.w-ch em{font-size:26px}.w-ad{margin:8px 0 0;width:100%}.w-g{grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:26px 14px}
.w-s{padding:12px 13px 8px}.w-s .no{font-size:10.5px;margin-bottom:3px}.w-s .no>span:first-child{display:none}.w-s .q{font-size:17px;min-height:24px}.w-s .f{height:82px;margin:8px 0 6px}.w-s .f b{font-size:calc(var(--z)*.56);-webkit-text-stroke-width:.5px}.w-s .ft{min-height:58px}.w-s .ft p.c{font-size:17px;line-height:21px}.w-s .ft p.c.x{font-size:16px}.w-s .ft .k{font-size:14.5px}.w-s .mo{font-size:17.5px;margin-top:2px}
.w-rec{gap:12px 0;padding:16px 4px}.w-rec>div,.w-rec>div:nth-child(n+6){flex:1 1 50%;padding:2px 6px}.w-rec>div:nth-child(6){border-left:2px dotted #2a2c2b40}.w-rec>div:nth-child(odd){border-left:0}.w-rec b,.w-rec>div:nth-child(n+6) b{font-size:32px;line-height:40px}.w-rec span{font-size:16px}.w-rec i{font-size:17px;top:-4px;margin-left:3px}
.w-pd{padding:78px 19px 36px;border-radius:8px;box-shadow:0 0 0 3px #1c090c,0 0 0 6px #d9a63a,0 16px 30px #000a}.w-pd .vl{height:50px;background-size:75px 50px}.w-pd .cu{width:32px;height:calc(100% - 28px)}.w-pd .fl{height:28px}.w-pd .fl::before,.w-pd .fl::after{background-size:52px 100%;inset:4px 0 0}.w-pd .fl::after{background-position:calc(50% + 26px) 50%}.w-pd .sk{width:15px;height:15px}.w-pd .pl::before{width:120px;height:520px}.w-pd .p1{--h:206px}.w-pd .p2{--h:174px}.w-pd .p3{--h:158px}.w-pd .md{width:84px}.w-pd .p1 .md{width:108px}.w-pd .nm{height:58px}.w-pd .p1 .nm{height:68px}.w-pd .nm b{--s:38px;-webkit-text-stroke-width:.6px}.w-pd .p1 .nm b{--s:46px}.w-pd .nm .bl{filter:blur(6px);-webkit-text-stroke-width:3px}.w-pd .up{margin-bottom:14px}.w-pd .bk{padding-top:10px}.w-pd .bk::before{height:13px}.w-pd .bk::after{inset:8px 6px 14px}.w-pd .bk em{font-size:50px;-webkit-text-stroke-width:1px;padding-top:6px}.w-pd .p1 .bk em{font-size:70px}.w-pd .p3 .bk em{font-size:42px}.w-pd .pn1{margin-top:4px;padding:6px 6px 5px;border-radius:8px;min-width:76%}.w-pd .mc{gap:4px;font-size:18px}.w-pd .mc span{gap:2px}.w-pd .mc i{width:17px;height:17px;font-size:9px;line-height:17px}.w-pd .pt{font-size:20px;margin-top:3px}.w-pd .nn{font-size:14px}.w-pd .fx{width:240px;height:240px;margin:-120px 0 0 -120px}
.w-rm{border-radius:16px;box-shadow:0 0 0 6px #15191b,0 16px 30px #0007}.w-rm>header{height:56px;font-size:17px;padding:0 16px}.w-rm .in0{padding:18px 13px 22px;gap:26px;min-height:150px}.w-rm .dt{height:26px;line-height:26px;font-size:12.5px;padding:0 13px}.w-rm .fc{width:40px;height:40px;border-radius:15px}.w-rm .fc.h{line-height:40px;font-size:19px}.w-rm .ln{gap:9px}.w-rm .who{font-size:13.5px}.w-rm .bb{font-size:16px;padding:8px 12px 7px}.w-rm .ln p small{font-size:11.5px}.w-rm .em{width:88px;height:76px}.w-rm .nt0{padding:12px 13px;gap:11px}.w-rm .tr{width:36px;height:36px}.w-rm .tr svg{width:20px}.w-rm .nt0 h4{font-size:16.5px}.w-rm .nt0 p{font-size:12.5px}.w-rm .nt0>b{font-size:36px;-webkit-text-stroke-width:.4px}.w-rm .nt0>b.bl{filter:blur(8px)}.w-rm .inp .fin{font-size:min(14.5px,3.75vw)}.w-rm .inp{height:62px;font-size:14.5px;padding:0 10px 0 15px}.w-rm .inp button{height:42px;line-height:42px;font-size:14.5px;padding:0 16px}
.a-bk .a-to{display:flex;margin-bottom:26px}.a-bk .a-to .on{color:var(--yel)}.a-bk .bw::before{inset:-8px -9px -12px -5px;border-radius:5px 11px 11px 5px;background:#84332d}.a-bk .bw::after{bottom:-6px;height:7px}.a-bk .st{touch-action:pan-y}.a-bk .pp.r::before{content:"";position:absolute;left:12px;top:0;bottom:0;width:2px;background:#d9807a66}.a-bk .ti{height:70px;margin-top:-10px;gap:9px}.a-bk .ti b{font-size:54px;-webkit-text-stroke-width:.6px}.a-bk .ti span{font-size:22px}.a-bk .pn{font-size:17px;bottom:13px}.a-bk .bw.mr .pp.r .pn{right:50px}.a-bk .lw{overflow:hidden;inset:-30px -9px -20px 0;perspective:1500px}.a-bk .lf{left:0;top:30px}.a-bk .mr .st::after,.a-bk .mr .st:hover::after{width:38px;height:38px}.a-bk .nv0{margin-top:32px;font-size:23px;gap:12px}.a-bk .nv0 span{min-width:172px}.a-bk .nv0 button{width:48px;height:48px}
.a-to{gap:8px 24px;font-size:25px;margin-top:0}.a-bar .a-eb{margin-left:0}}
/* 창 */
.a-dlg{position:relative;width:min(560px,100%);margin:auto;padding:24px 24px 18px;background:#f4f1e8;border-radius:5px;box-shadow:0 30px 80px rgba(0,0,0,.7);animation:jalUp .25s ease;color:var(--ink);font-family:var(--sans)}
.a-dlg.sm{width:min(360px,100%)}
.wh{display:flex;align-items:center;gap:10px}.wh>b{font-family:var(--hand);font-weight:700;font-size:26px;line-height:1.25}
.wh .x{margin-left:auto;width:32px;height:32px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:#e2ddcf;flex:none}.wh .x svg{width:12px;height:12px}
.wg{display:grid;grid-template-columns:168px 1fr;gap:12px}
.wf{display:block;margin-top:13px}.wf>span{display:flex;justify-content:space-between;font-size:12px;font-weight:700;color:var(--sub);margin-bottom:6px;white-space:nowrap}.wf>span em{font-style:normal;font-weight:600}
.a-dlg input,.a-dlg textarea,.a-lb input{width:100%;height:42px;padding:0 13px;border-radius:7px;background:#fff;border:1px solid #cfc9b9;font:600 14.5px/1.4 var(--sans);color:var(--ink);outline:0}
.a-dlg textarea{height:auto;padding:12px 13px;resize:vertical}
.a-dlg input:focus,.a-dlg textarea:focus{border-color:#4b7a9a;box-shadow:0 0 0 3px rgba(75,122,154,.2)}
.wt{display:flex;gap:7px;flex-wrap:wrap}.a-tg{display:inline-flex;align-items:center;justify-content:center;height:32px;line-height:30px;padding:1px 13px 0;border-radius:16px;font-size:13px;font-weight:700;white-space:nowrap;background:#fff;border:1px solid #cfc9b9}.a-tg[aria-pressed=true]{background:#2a2c2b;border-color:#2a2c2b;color:#fff}
.wd{display:flex;gap:10px;flex-wrap:wrap}.wd .th{position:relative;width:96px;height:72px;border-radius:4px;overflow:hidden}.wd .th button{position:absolute;right:4px;top:4px;width:20px;height:20px;border-radius:50%;background:rgba(10,12,14,.75);color:#fff;font-size:14px;line-height:19px;text-align:center}
.wd .dz{flex:1;min-width:180px;height:72px;border:1.5px dashed #a9a391;border-radius:7px;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:600;color:var(--sub);cursor:pointer;white-space:nowrap}.wd.ov .dz{background:#e9efe9;border-color:#4b7a9a}
.a-dlg .er{margin-top:12px;padding:9px 12px;border-radius:7px;background:#f6dcd6;color:#a02c22;font-size:13px;font-weight:700}
.a-ab{display:inline-flex;align-items:center;justify-content:center;height:36px;line-height:36px;padding:1px 16px 0;border-radius:18px;font-family:var(--sans);font-size:13.5px;font-weight:700;white-space:nowrap;background:#e2ddcf;color:var(--ink)}.a-file.a-file{cursor:pointer;margin-right:auto}.a-ab.pri{background:#b8483c;color:#fff}.a-ab:disabled{opacity:.4;cursor:default}
.wb{display:flex;align-items:center;gap:8px;margin-top:16px;padding-top:14px;border-top:1px dashed #cfc9b9}.wb small{margin-right:auto;font-size:12px;color:var(--sub)}
.a-fsq{text-align:center;padding:28px 24px 22px}.a-fsq>b{display:block;font-family:var(--hand);font-weight:700;font-size:28px;line-height:1.3;white-space:nowrap;word-break:keep-all}.a-fsq .wb{justify-content:center;border-top:0;padding-top:4px}
.hp{margin-top:10px;font-size:13px;line-height:1.6;color:var(--sub)}.stp{margin:14px 0 12px;padding-left:20px;font-size:14px;line-height:1.8}.pv{margin-top:10px;padding:11px 13px;border-radius:7px;background:#e3ebdf;font-size:13.5px}.pv span{display:block;margin-top:3px;color:#a02c22}
.w-dl{width:min(860px,100%)}.w-dl .ls{max-height:min(56vh,560px);overflow:auto;margin-top:8px}.w-dl h5{margin:16px 0 4px;font:700 14px/1.4 var(--sans)}.a-awr{display:grid;grid-template-columns:1.1fr .8fr 1.3fr 1.7fr;gap:8px;margin-top:8px}.a-aws{display:grid;grid-template-columns:1fr 1fr;gap:8px 16px}.a-aws label{display:flex;align-items:center;gap:8px;font:600 13px/1.3 var(--sans);white-space:nowrap}.a-aws label span{width:118px;flex:none}.a-aws label input{min-width:0}.a-aws em{font-style:normal;color:var(--sub)}
.a-srw{display:grid;grid-template-columns:1.2fr .7fr .5fr 2fr;gap:8px;margin-top:10px}
.a-pill{display:inline-flex;align-items:center;justify-content:center;height:21px;line-height:21px;padding:.5px 8px 0;border-radius:10.5px;font-size:11px;font-weight:800;white-space:nowrap;color:#fff;background:#6a5a34;flex:none}
.rk{display:flex;align-items:center;gap:9px;margin-top:20px}.rk b{font-family:var(--hand);font-weight:700;font-size:25px;line-height:1.2}.rk em{font-style:normal;color:var(--sub);font-weight:700;font-size:13px;white-space:nowrap}
.cs{margin-top:8px;display:flex;flex-direction:column;gap:6px}.cs p{position:relative;padding:9px 34px 9px 13px;border-radius:4px;background:#e9e5d8;font-size:14.5px;line-height:1.6;overflow-wrap:anywhere}.cs button.pb{position:static;display:flex;align-items:center;justify-content:center;box-sizing:border-box;width:max-content;height:28px;margin-top:7px;padding:0 12px 1px;border-radius:14px;font-size:13px;line-height:27px;font-weight:600;color:#26363f;white-space:nowrap}.cs p.pv2{background:none;border:1px dashed #b9b19b;color:#5c5a50}.cs button{position:absolute;right:8px;top:8px;width:22px;height:22px;border-radius:50%;background:#fff;text-align:center;line-height:21px;color:#a02c22}
.pg{margin-top:12px;font-size:15px;font-weight:700}
.a-lb{max-width:min(1200px,92vw);display:flex;flex-direction:column;align-items:center;gap:12px}
.a-lb .a-im{width:auto;height:auto;max-width:100%;max-height:78vh;object-fit:contain;border:10px solid #f4f4f0;background:#f4f4f0;filter:none}
.a-fl{position:relative;display:grid;place-items:center;max-width:100%;touch-action:pan-y;user-select:none;-webkit-user-select:none}.a-fl>.a-im{grid-area:1/1}.a-fl.un>.a-im{filter:brightness(calc(1 - var(--dk,0)))}.a-fl .a-im.ud{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%)}
.a-tn{position:absolute;left:50%;top:50%;perspective:3400px;z-index:2;pointer-events:none}.a-tn .in{position:absolute;inset:0;transform-style:preserve-3d}.a-tn .pg{position:absolute;left:0;top:0;height:100%;transform-origin:0 50%;background-color:#f4f4f0;background-repeat:no-repeat}.a-tn .pg.bk{background-image:none!important;background-color:#e9e7de}.a-tn .pg b{position:absolute;inset:0;background:#0b0d0e;opacity:0}
.a-lb figcaption.go{animation:aCap .7s ease both}@keyframes aCap{from{opacity:0}}
.a-cv{position:relative}.a-ph.no .im{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;width:100%;height:100%;background:rgba(255,255,255,.025);border:1.5px dashed rgba(232,234,228,.2);color:var(--dim);font-family:var(--mel);font-size:24px}.a-ph.no{background:none;box-shadow:none}.a-ph.no button.im{border-color:rgba(232,234,228,.45);cursor:pointer}.a-ph.no button.im:hover{color:var(--yel);border-color:var(--yel)}.a-ph.no .im span{white-space:nowrap}.a-ph.no svg{width:22px;height:22px}
.a-cb{position:absolute;top:22px;right:22px;z-index:3;box-sizing:border-box;height:32px;line-height:32px;padding:0 13px;border-radius:16px;background:rgba(14,17,18,.72);color:#fff;font:700 13.5px/32px var(--sans);white-space:nowrap;opacity:0;transition:opacity .2s}.a-cv:hover .a-cb,.a-cb:focus-visible{opacity:1}@media(hover:none){.a-cb{opacity:1}}
.a-pk{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px;max-height:236px;overflow:auto;padding:3px}.a-pk .th,.wd .th[data-pk]{position:relative;aspect-ratio:4/3;width:auto;height:auto;min-width:92px;padding:0;border-radius:6px;overflow:hidden;cursor:pointer;outline:2px solid transparent;outline-offset:1px}.a-pk .th img,.wd .th[data-pk] img{width:100%;height:100%;object-fit:cover}.a-pk .th[aria-pressed="true"],.wd .th[data-pk][aria-pressed="true"]{outline-color:#c04a3d}
.a-pick{display:flex;align-items:center;flex-wrap:wrap;gap:16px 46px;margin:-14px 0 40px}.a-lv{display:flex;align-items:center;gap:16px;font-size:24px}.a-lv button{white-space:nowrap;transition:color .45s}.a-lv [data-big="1"],.a-lv.big [data-big="0"]{color:var(--dim)}.a-lv.big [data-big="1"],.a-lv [data-big="0"]{color:var(--wh)}.a-lv>button:not(.tk):hover{color:var(--yel)}
.a-lv .tk{position:relative;width:104px;height:34px;flex:none;color:rgba(232,234,229,.5)}.a-lv .tk svg{position:absolute;left:0;top:11px;width:100%;height:12px;overflow:visible}.a-lv .tk i{position:absolute;left:0;top:5px;width:24px;height:24px;border-radius:52% 48% 50% 50%/48% 54% 46% 52%;background:var(--red);box-shadow:0 2px 5px rgba(0,0,0,.45);transition:transform .5s cubic-bezier(.34,1.3,.5,1)}.a-lv .tk{container-type:inline-size}.a-lv.big .tk i{transform:translateX(calc(100cqw - 24px)) rotate(200deg)}
@media(max-width:760px){.a-pick{margin:-6px 0 34px;gap:20px 0}.a-lv{display:grid;grid-template-columns:auto auto;justify-content:space-between;gap:4px 10px;width:100%;font-size:20px}.a-lv .tk{grid-row:2;grid-column:1/3;width:100%}}
.a-mb{display:flex;flex-wrap:wrap;gap:8px 26px;font-size:24px}@media(max-width:760px){.a-mb{font-size:21px;gap:6px 20px}}.a-mb button{white-space:nowrap;color:var(--dim)}.a-mb button:hover{color:var(--yel)}.a-mb [aria-pressed="true"]{color:var(--wh)}.a-mb .a-rg{margin:0 10px}.a-nil{font-size:27px;color:var(--dim);padding:30px 0 60px}
.a-po .wh{font-family:var(--hand);font-size:19px;line-height:1.3;color:#7b7a70;padding-top:3px}.a-wl.sw>*{animation:aSw .45s ease both}@keyframes aSw{from{opacity:0;transform:translateY(12px)}}
.a-so{display:flex;align-items:center;gap:7px;height:26px;margin:7px 0 -8px auto;padding:0 2px 0 4px;font-family:var(--sans);font-size:12.5px;line-height:26px;font-weight:700;color:#8a8576;white-space:nowrap}.a-so i{width:17px;height:17px;flex:none;border-radius:5px;border:1.5px solid #b7b09c;background:#fff}.a-so[aria-checked="true"]{color:#c04a3d}.a-so[aria-checked="true"] i{border-color:#c04a3d;background:#c04a3d url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 22 22'%3E%3Cpath d='M5.5 11.5l4 4 7-8.5' fill='none' stroke='%23fff' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") 50%/17px no-repeat}.a-so:hover i{border-color:#c04a3d}.a-so[aria-busy="true"]{opacity:.55}
.a-ckb{display:flex;align-items:center;flex-wrap:wrap;gap:4px 10px;font-size:15px}.a-ckb i{width:22px;height:22px;flex:none;border-radius:6px;border:1.5px solid #b7b09c;background:#fff}.a-ckb[aria-checked="true"] i{border-color:#c04a3d;background:#c04a3d url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 22 22'%3E%3Cpath d='M5.5 11.5l4 4 7-8.5' fill='none' stroke='%23fff' stroke-width='2.6' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") 50%/22px no-repeat}.a-ckb b{white-space:nowrap}.a-ckb em{font-style:normal;font-size:13px;color:#8a8576}
.a-mt{display:flex;flex-wrap:wrap;gap:7px;align-items:center}.a-mt .a-tg{white-space:nowrap}.a-mt .lk{font-size:13px;color:#8a8576;text-decoration:underline;white-space:nowrap;margin-left:4px}.a-mt .me{display:flex;gap:8px;width:100%}.a-mt .me input{flex:1;min-width:0}.a-mt .me button{flex:none}.a-mt em{font-style:normal;font-size:14px;color:#8a8576}
.a-hd p small{font-size:.74em;margin-left:14px;white-space:nowrap;opacity:.9}
.a-lb figcaption{display:flex;gap:8px;align-items:center;font-family:var(--hand);font-size:27px;color:#fff}.a-lb input{width:300px}
.nv{position:fixed;top:50%;width:46px;height:46px;margin-top:-23px;border-radius:50%;background:rgba(255,255,255,.16);color:#fff;font-size:26px;line-height:42px;text-align:center}.nv:hover{background:rgba(255,255,255,.3)}.nv.l{left:18px}.nv.r{right:18px}.nv.x{top:44px;right:18px;line-height:44px}
@media(max-width:560px){.wg{grid-template-columns:1fr;gap:0}.a-srw,.a-awr{grid-template-columns:1fr 1fr}.a-aws{grid-template-columns:1fr}.wb small{display:none}.wb{justify-content:flex-end}}
`;
  // 예시에 붙이는 사진 = 사이트에 있는 게임 풍경
  const ART = { snowyard: 'dun-snowcloak', newyear: 'dun-kugane', blossom: 'dun-dohnmheg', launch: 'dun-hullbreaker', fireworks: 'dun-abania', clear: 'rmwygec0v', halloween: 'rmwyd487n', fishing: 'dun-mocianne', hearth: 'dun-duskvigil' };

  /* ---------- 도구 ---------- */
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const br = s => esc(s).replace(/\n/g, '<br>');
  const pad2 = n => String(n).padStart(2, '0');
  const AU = () => !!window.JamAuth;
  const call = (m, p, d) => AU() && window.JamAuth.album ? window.JamAuth.album(m, p.slice(10), d).then(r => { if (m !== 'GET' && !p.includes('/photo') && !p.endsWith('/pub') && !p.endsWith('/snow') && lw && S) lw.send({ t: p.endsWith('/open') ? 'op' : 'new', y: (r && r.y) || S.y }); return r; }) : Promise.reject(Object.assign(new Error('로그인이 필요해요'), { status: 401 }));
  const kst = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const PHONE = /(?:\+?82[-.\s]?|0)1[016789][-.\s]?\d{3,4}[-.\s]?\d{4}/;
  const TAGS = { '행사': 'ev', '첫 클리어': 'clr', '새 식구': 'mem', '잠수함': 'sub', '집 단장': 'home', '기타': 'etc' };
  let stopSnd = null, host = null, root = null, cssEl = null, S = null, io = null, stopSnow = null, navRaf = 0;
  const PH = new Map(); // 사진 번호 → 주소 (이 화면에서만)
  const LV = 'jamkeon.alb.big', lv = () => { try { return localStorage.getItem(LV) === '1'; } catch (e) { return false; } }; // 굵직한 일만 보기 (이 브라우저에 기억)
  const fresh = () => ({ big: lv(), mem: '', let: 0, stg: '', y: +kst().slice(0, 4), D: null, err: null, demo: false, who: 0, lk: 0 });
  const can = k => !!(S && S.D && S.D.can && S.D.can[k]) && !S.demo;

  /* ---------- 사진 ---------- */
  const pic = (id, alt = '') => /^(art|x):/.test(id) ? `<img class="a-im on" src="./assets/raids/${ART[id.split(':')[1]]}.webp" alt="${esc(alt)}">` : `<img class="a-im" data-ph="${esc(id)}" alt="${esc(alt)}">`;
  function loadPic(id) { if (!PH.has(id)) PH.set(id, call('GET', '/api/album/photo?id=' + id).then(r => `data:image/${r.d[0] === 'U' ? 'webp' : 'jpeg'};base64,${r.d}`).catch(e => { PH.delete(id); throw e; })); return PH.get(id); }
  function watchPics(el) { el.querySelectorAll('img[data-ph]:not([src])').forEach(im => io ? io.observe(im) : fillPic(im)); }
  function fillPic(im) { loadPic(im.dataset.ph).then(u => { im.src = u; im.classList.add('on'); }).catch(() => { im.alt = '사진을 못 받았어요'; }); }
  /* 사진 찍은 때: 줄이기 전 원본에서 읽음 (줄이면 속성이 사라짐). 속성(EXIF) → 파일 이름 순서 · 카톡 파일 이름은 받은 때일 수 있어 그렇게 적어 둠 */
  const okT = (y, m, d, h, i) => +y >= 2010 && +y < 2100 && +m >= 1 && +m <= 12 && +d >= 1 && +d <= 31 && +h < 24 && +i < 60 ? `${y}-${m}-${d} ${h}:${i}` : '';
  function exifT(v, o) { // TIFF 머리(o)부터: 찍은 때(9003) → 디지털로 만든 때(9004) → 저장한 때(0132)
    const le = v.getUint16(o) === 0x4949, u2 = p => v.getUint16(p, le), u4 = p => v.getUint32(p, le), T = {}; if (u2(o + 2) !== 42) return '';
    const dir = (p, k) => { const n = u2(p); for (let i = 0; i < n && i < 200; i++) { const q = p + 2 + i * 12, t = u2(q); if (t === 0x8769 && !k) dir(o + u4(q + 8), 1); if (t === 0x9003 || t === 0x9004 || t === 0x132) { let c = ''; const a = o + u4(q + 8); for (let j = 0; j < 19; j++) c += String.fromCharCode(v.getUint8(a + j)); T[t] = c; } } };
    try { dir(o + u4(o + 4), 0); } catch (e) {} // 잘린 파일이면 읽은 데까지만
    for (const t of [0x9003, 0x9004, 0x132]) { const m = /^(\d{4})\D(\d\d)\D(\d\d)\D(\d\d)\D(\d\d)/.exec(T[t] || ''), r = m && okT(...m.slice(1)); if (r) return r; } return ''; }
  async function shotAt(f) {
    try { const v = new DataView(await f.arrayBuffer()), n = v.byteLength, tag = p => String.fromCharCode(v.getUint8(p), v.getUint8(p + 1), v.getUint8(p + 2), v.getUint8(p + 3)); let t = '';
      if (v.getUint16(0) === 0xffd8) { for (let p = 2; p + 10 < n && v.getUint8(p) === 0xff && v.getUint8(p + 1) !== 0xda; p += 2 + v.getUint16(p + 2)) if (v.getUint8(p + 1) === 0xe1 && tag(p + 4) === 'Exif' && (t = exifT(v, p + 10))) break; }
      else if (v.getUint32(0) === 0x89504e47) { for (let p = 8; p + 12 < n; p += 12 + v.getUint32(p)) if (tag(p + 4) === 'eXIf' && (t = exifT(v, p + 8))) break; }
      else if (tag(0) === 'RIFF' && tag(8) === 'WEBP') { for (let p = 12; p + 8 < n;) { const z = v.getUint32(p + 4, true); if (tag(p) === 'EXIF' && (t = exifT(v, tag(p + 8) === 'Exif' ? p + 14 : p + 8))) break; p += 8 + z + z % 2; } }
      if (t) return { t, w: '사진에서 읽었어요' };
    } catch (e) {}
    const t = nameT(f.name); return { t, w: !t ? '날짜 정보가 없는 사진이에요' : /kakao/i.test(f.name) ? '카톡 파일 이름에서 (받은 날일 수 있어요)' : '파일 이름에서 읽었어요' };
  }
  function nameT(n) { // 파일 이름 속 날짜: 연월일(+시분초) · 게임 스크린샷 일월년_시분초 · 13자리 숫자(찍은 순간)
    let m = /(?:^|\D)(20\d\d)[-._]?(\d\d)[-._]?(\d\d)[-_ .T]+(\d\d)[-.:_]?(\d\d)[-.:_]?\d\d(?=\D|$|\d{3}(?!\d))/.exec(n), t = m ? okT(...m.slice(1)) : '';
    if (!t && (m = /(?:^|\D)(\d\d)(\d\d)(20\d\d)_(\d\d)(\d\d)\d\d/.exec(n))) t = okT(m[3], m[2], m[1], m[4], m[5]);
    if (!t && (m = /(?:^|\D)(1[3-9]\d{11})(?=\D|$)/.exec(n))) t = new Date(+m[1] + 324e5).toISOString().slice(0, 16).replace('T', ' ');
    if (!t && (m = /(?:^|\D)(20\d\d)([-._]?)(\d\d)\2(\d\d)(?=\D|$)/.exec(n))) t = okT(m[1], m[3], m[4], '00', '00').slice(0, 10);
    return t;
  }
  async function shrink(file) { // 긴 쪽 1600px · 850KB 안쪽으로 줄여서 보냄
    let bmp; try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch (e) { throw new Error('이 파일은 사진으로 열 수 없어요'); }
    for (const [mx, q] of [[1600, .84], [1600, .7], [1280, .7], [1000, .62]]) {
      const k = Math.min(1, mx / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height);
      let b = await new Promise(ok => c.toBlob(ok, 'image/webp', q)); if (!b || b.type !== 'image/webp') b = await new Promise(ok => c.toBlob(ok, 'image/jpeg', q));
      if (b && b.size <= 850e3) return new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = () => no(new Error('사진을 읽지 못했어요')); r.readAsDataURL(b); });
    }
    throw new Error('사진이 너무 커요');
  }
  const SHOT = new Map(); // 방금 올린 사진의 찍은 때 { t, w: 어디서 읽었는지 }
  async function upload(file) { const u = await shrink(file), r = await call('POST', '/api/album/photo', { d: u.slice(u.indexOf(',') + 1) }); PH.set(r.id, Promise.resolve(u)); SHOT.set(r.id, await shotAt(file)); return r.id; }

  /* ---------- 숫자 네 장: 적어 둔 것이 없으면 연표에서 셈 ---------- */
  function stats() {
    const E = S.D.ev, n = k => E.filter(e => e.k === k).length, pics = new Set([...E.flatMap(e => e.p || []), ...S.D.pb.map(x => x.p)].filter(p => !p.startsWith('art:'))).size;
    const A = [{ t: '새로 띄운 잠수함', n: n('잠수함'), u: '척', d: '연표의 「잠수함」을 셌어요' }, { t: '새 식구', n: n('새 식구'), u: '명', d: '올해 함께하게 된 분들' }, { t: '첫 클리어', n: n('첫 클리어'), u: '개', d: '함께 처음 깬 콘텐츠' }, { t: '모아 둔 사진', n: pics, u: '장', d: '연표에 붙인 사진' }];
    return A.map((a, i) => { const s = S.D.st[i]; return s && s.n !== '' ? { t: s.t || a.t, n: s.n, u: s.u || a.u, d: s.d || '' } : a; });
  }
  // 사진 = 행사 사진 + 예전 「사진」 칸에 넣어 둔 것(pb)
  // 첫 장 사진(cov)은 주인이 고름: pb 칸에 「@1 설명」(큰 사진) · 「@2 설명」(작은 사진)으로 저장 · 표시 없는 것은 예전 「사진」 칸
  const covOf = x => { const m = /^@([12]) ?/.exec(x.c || ''); return m ? +m[1] : 0; }, oldPb = () => S.D.pb.filter(x => !covOf(x));
  const cov = n => { if (!S.D) return null; if (S.demo) { const L = book(); return L[L.length - n] || null; } const x = S.D.pb.find(q => covOf(q) === n); return x ? { p: x.p, c: x.c.replace(/^@[12] ?/, ''), t: x.t || (S.D.ev.find(e => e.pt && e.pt[x.p]) || { pt: {} }).pt[x.p] || '' } : null; };
  const book = (EV = S.D.ev) => { const L = [], has = new Set(), put = (p, c, own) => { if (!has.has(p)) { has.add(p); L.push({ p, c, own }); } }, ev = new Set(S.D.ev.flatMap(e => e.p || []));
    S.D.pb.forEach(x => { if (!ev.has(x.p)) put(x.p, x.c.replace(/^@[12] ?/, ''), covOf(x) ? 0 : 1); }); EV.forEach(e => (e.p || []).forEach(p => put(p, `${+e.d.slice(5, 7)}월 ${+e.d.slice(8)}일 · ${e.t}`))); return L; };
  /* 올해 돌아보기에서 고른 것만: 소소한 일상(s) 빼기 · 멤버(m) 한 명 */
  const evs = () => S.D.ev.filter(e => !(S.big && e.s) && (!S.mem || (e.m || []).includes(S.mem))), tagOk = () => Array.isArray(S.D.mb); // tagOk = 새 워커
  const memL = () => [...new Set([...(S.D.mb || []), ...S.D.ev.flatMap(e => e.m || [])])];
  const whoH = m => !m || !m.length ? '' : `<p class="wh">${(S.D.mb || []).length > 2 && S.D.mb.every(x => m.includes(x)) ? '다 같이' : m.length > 5 ? `${m.slice(0, 4).map(esc).join(', ')} 외 ${m.length - 4}명` : m.map(esc).join(', ')}</p>`;

  /* ---------- 화면: 검은 속지 사진첩 (펼친 두 쪽씩) ---------- */
  const SECS = [['s0', '첫 장', 0], ['s2', '어워드', 0], ['s2b', '한마디 모음', 1], ['s2c', '단톡방 상', 1], ['s2d', '우연공대 상', 1], ['s4', '롤링페이퍼', 0], ['s1', '사진첩', 0]];
  const PLUS = '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M7 1.6C6.8 5 7.2 9 7 12.6M1.4 7.2C5 6.8 9 7.2 12.6 6.8" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/></svg>';
  // 글에서 뽑은 난수: 같은 글은 늘 같은 글씨 · 같은 기울기
  const hash = s => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 2147483647; return h; };
  const HN = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열'], hn = n => n < 1 || n > 20 ? String(n) : n <= 10 ? HN[n] : n === 20 ? '스무' : '열' + HN[n - 10];
  const LINE = ['M2 7 C22 4.6,41 8.4,60 6.2 S88 4.4,98 6.6', 'M1 5.6 C18 8,38 4.4,55 6.4 S84 8.2,99 5', 'M2 6.4 C26 8.2,44 4.8,66 5.6 S90 7.4,98 4.8'];
  const RING = ['M56 3 C26 0,3 18,2 50 C1 82,24 98,54 97 C84 96,99 78,98 48 C97 20,74 3,40 6', 'M42 4 C14 8,0 28,3 56 C6 86,34 99,62 96 C90 92,100 70,97 42 C94 14,66 0,34 7', 'M60 5 C30 -2,4 14,2 46 C0 80,20 97,50 98 C82 99,100 82,98 52 C96 22,78 6,46 4'];
  const stroke = (d, w, c) => `<path d="${d}" fill="none" stroke="${c || 'currentColor'}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`;
  const under = (t, c = '#ee7a6c') => `<span class="a-ul">${t}<svg viewBox="0 0 100 12" preserveAspectRatio="none" aria-hidden="true">${stroke(LINE[hash(t) % 3], 2.6, c)}</svg></span>`;
  const ring = (t, c = '#ee7a6c', w = 2.4) => `<span class="a-rg">${t}<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${stroke(RING[hash(t) % 3], w, c)}</svg></span>`;
  const stamp = d => { const [y, m, z] = d.slice(0, 10).split('-').map(Number); return `<span class="dt">'${pad2(y % 100)} ${String(m).padStart(2, ' ')} ${String(z).padStart(2, ' ')}${d[10] === ' ' ? `<b> ${d.slice(11, 16)}</b>` : ''}</span>`; };
  const md = d => `${+d.slice(5, 7)}/${+d.slice(8)}`;
  const phH = (p, alt, o = {}) => `<div class="a-ph"${p.startsWith('x:') ? '' : ` data-lb="${esc(p)}" role="button" tabindex="0" aria-label="${esc(alt || '사진')} 크게 보기"`} style="${o.w ? `width:${o.w};` : ''}${o.r ? `aspect-ratio:${o.r};` : ''}${o.h ? `height:${o.h};` : ''}--r:${o.t || 0}deg"><u></u><div class="im">${pic(p, alt)}</div>${o.d ? stamp(o.d) : ''}</div>`;
  const headH = (t, note, btn = '') => `<div class="a-hd"><h2>${under(t)}</h2>${note ? `<p>${note}</p>` : ''}${btn ? `<span class="rt">${btn}</span>` : ''}</div>`;
  const ebtn = (a, t) => `<button type="button" class="a-eb" data-a="${a}">${PLUS}${t}</button>`;
  const edBtn = (a, t) => can('edit') ? ebtn(a, t) : '';
  const spread = (id, h, cls = '') => `<section class="a-sp ${cls}"${id ? ` id="jal-${id}"` : ''}><div class="a-in">${h}</div></section>`;
  const locked = '<p class="a-ldg">여기는 아직 풀로 붙어 있어요. 운영진에게 열어 달라고 말씀해 주세요.</p>';

  // 첫 장 사진 자리: 고른 사진 · 없으면 빈 자리(고칠 수 있는 사람에게는 고르기 버튼)
  const covH = (n, x, o) => (x ? phH(x.p, x.c, { ...o, d: x.t }) : `<div class="a-ph no" style="aspect-ratio:${o.r};--r:${o.t || 0}deg"><u></u>${can('edit') ? `<button type="button" class="im" data-cv="${n}">${PLUS}<span>${n === 1 ? '첫 장 사진 고르기' : '작은 사진 고르기'}</span></button>` : '<div class="im"></div>'}</div>`) + (x && can('edit') ? `<button type="button" class="a-cb" data-cv="${n}">사진 바꾸기</button>` : '');
  function heroH() {
    const a = cov(1), b = cov(2), E = (S.D && S.D.ev) || [], now = +kst().slice(0, 4);
    const Y = [...new Set([now, ...((S.D && S.D.years) || []), S.y])].sort((x, y) => y - x), ko = d => `${+d.slice(5, 7)}월 ${+d.slice(8)}일`;
    const qn = S.D ? cards('s').length + cards('t').length + cards('r').length : 0, mn = S.D && S.D.rp ? S.D.rp.reduce((x, r) => x + r.m.length, 0) : 0;
    const toc = [['s2', '어워드', qn ? `상 ${qn}개` : ''], ['s4', '롤링페이퍼', mn ? `쪽지 ${mn}장` : ''], ['s1', '사진첩', E.length ? `${E.length}개` : '']];
    return spread('s0', `<p class="a-pnh"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1.2-4.6L16.4 4.2a1.9 1.9 0 0 1 2.7 0l.7.7a1.9 1.9 0 0 1 0 2.7L8.6 18.8z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg><span><b>Shift</b> 누른 채 그으면 <mark>형광펜</mark>이 그려져요</span></p><p class="a-egg"><span>페이지 전체에 숨겨져 있는 <b>이스터 에그</b>가 있어요.</span> <span>가장 먼저 발견하신 한 분께 귀여운 상상의 무기를 얻을 수 있는 <b>상상의 무기 궤짝</b>(800~900만 길 상당)을 드립니다!</span></p><div class="a-hg"><div class="a-cv">${covH(1, a, { r: '812/530' })}${a && a.c ? `<p class="a-cp">${esc(a.c)}</p>` : ''}</div>
      <div><p class="a-yr">${S.y}</p><h1 class="a-nm0">우연 사진첩</h1><p class="a-ld0">${E.length > 1 ? `${ko(E[0].d)}부터 ${ko(E[E.length - 1].d)}까지.` : '있었던 일, 뽑은 사람, 못 한 말.'}</p>
      ${Y.length > 1 ? `<div class="a-ys">${Y.map(y => `<button type="button" data-y="${y}" aria-pressed="${y === S.y}">${y === S.y ? ring(String(y)) : y}</button>`).join('')}</div>` : ''}
      ${b || can('edit') ? `<div class="a-sm0 a-cv">${covH(2, b, { r: '330/236', t: 1.6 })}${b && b.c ? `<p>${esc(b.c)}</p>` : ''}</div>` : ''}</div></div>
      <div class="a-toc">${toc.map((t, i) => `<button type="button" data-sec="${t[0]}"><em>${i + 1}</em>${t[1]}${t[2] ? `<small>${t[2]}</small>` : ''}</button>`).join('')}</div>${barH()}`, 'a-hero');
  }

  /* 올해 돌아보기: 폴라로이드를 벽에 줄지어 붙임 (날짜순 · 사진 없는 행사는 메모지) */
  const NOTE = ['#efe3b4', '#d9e4dc', '#ecd3cb'], TILT = [-1, .8, -.4, 1.2, -.8, .5], DROP = [0, 16, 6, 22];
  /* 사진마다 크기 · 위치: e.f = { 사진: [너비, 높이, 가로 위치 %, 세로 위치 %, 확대 %] } — 너비·높이는 벽 너비를 1000 으로 봤을 때, 0 이면 카드가 정함
     (e.z 는 카드째 바꾸던 예전 값 · 보여 주기만 함) · 새 워커(S.D.zo 2)일 때만 바꿀 수 있음 */
  const zOf = e => (e.p || []).length && !fOn(e) && Array.isArray(e.z) && e.z.length === 2 ? e.z : null, zoOk = () => can('ev') && S.D.zo >= 2;
  const fOf = (e, q) => (e.f && e.f[q]) || [0, 0, 50, 50, 100], fOn = e => (e.p || []).some(q => fOf(e, q)[0]), GAP = 7, PAD = 26;
  const wallW = () => { const w = root && root.querySelector('.a-wl'); return (w && w.offsetWidth) || 1200; };
  const imSt = f => f[2] === 50 && f[3] === 50 && f[4] === 100 ? '' : `object-position:${f[2]}% ${f[3]}%;transform-origin:${f[2]}% ${f[3]}%;transform:scale(${f[4] / 100})`;
  // 사진을 앞에서부터 줄에 담음: 한 줄이 벽보다 넓어지면 다음 줄로
  function fLay(e, W = wallW()) {
    const base = fOf(e, e.p.find(q => fOf(e, q)[0])), max = 1000 * (W - PAD) / W, g = GAP / W * 1000, L = [[]]; let w = 0;
    for (const q of e.p) { const f = fOf(e, q), a = Math.min(max, f[0] || base[0]), h = f[1] || base[1]; if (L[L.length - 1].length && w + g + a > max + .5) { L.push([]); w = 0; } w += (w ? g : 0) + a; L[L.length - 1].push({ q, w: a, h }); }
    const wide = Math.max(...L.map(l => l.reduce((x, y) => x + y.w, 0))), n = L.find(l => l.reduce((x, y) => x + y.w, 0) === wide).length;
    return { L, wide, n, css: `flex:0 0 auto;width:calc(${(wide / 10).toFixed(2)}cqw + ${PAD + GAP * (n - 1) + 1}px);max-width:100%`, all: Math.max(wide / 1000 * W + PAD + GAP * (n - 1), 226) };
  }
  /* 카드에서 바로 소소한 일상 표시 (앨범을 고칠 수 있는 관리자에게만 보임) */
  const soOk = () => can('edit') && can('ev') && tagOk();
  async function soTap(b) {
    const id = b.dataset.so, e = S.D.ev.find(x => x.id === id), my = S, y = S.y; if (!e || b.getAttribute('aria-busy') === 'true') return; const v = e.s ? 0 : 1;
    b.setAttribute('aria-checked', !!v); b.setAttribute('aria-busy', 'true');
    try { for (const o of [...fq.values()]) { clearTimeout(o.t); await o.go(); } const r = await call('POST', '/api/album/ev', { y, e: { ...e, s: v } }); if (S !== my || !S.D || S.y !== y) return; const n = r.ev.find(x => x.id === id), c = S.D.ev.find(x => x.id === id); if (c && n) c.s = n.s; b.removeAttribute('aria-busy'); if (S.big && v) fPaint(id); }
    catch (x) { b.setAttribute('aria-checked', !v); b.removeAttribute('aria-busy'); window.JamUI.alert(x.message || '저장하지 못했어요'); }
  }
  function evH(e, i, st) {
    const p = e.p || [], lay = fOn(e) ? fLay(e) : null, at = {}, ok = zoOk();
    if (lay) lay.L.forEach(l => l.forEach(x => { at[x.q] = `--w:${x.w};--h:${x.h};--pw:calc((100% - ${GAP * (l.length - 1) + .5}px)*${(x.w / Math.max(lay.wide, l.reduce((a, b) => a + b.w, 0))).toFixed(4)})`; }));
    return `<div class="a-fr${p.length ? '' : ' me'}${lay ? ' fz' : zOf(e) ? ' z' : ''}" data-id="${esc(e.id)}" style="${st}${zOf(e) ? `;--zh:${e.z[1] / 10};--za:${Math.max(.75, Math.min(2.2, e.z[0] / e.z[1])).toFixed(2)}` : ''};--r:${TILT[i % 6]}deg;--c:${NOTE[i % 3]}"><u class="tp"></u>${can('ev') ? `<button type="button" class="a-more" data-ev="${esc(e.id)}" aria-label="고치기 · 지우기"><i></i><i></i><i></i></button>` : ''}<div class="a-po">${p.length ? `<div class="pi">${p.map(q => `<div class="im${ok ? ' mv' : ''}" data-lb="${esc(q)}" role="button" tabindex="0" aria-label="${esc(e.t)} 크게 보기"${lay ? ` style="${at[q]}"` : ''}>${pic(q, e.t).replace('<img ', `<img style="${imSt(fOf(e, q))}" `)}${e.pt && e.pt[q] ? stamp(e.pt[q]) : ''}${ok ? '<span class="a-zm"><button type="button" data-zm="-1" aria-label="사진 작게" title="작게"></button><button type="button" class="in" data-zm="1" aria-label="사진 크게" title="크게"></button></span><button type="button" class="a-rz" aria-label="끌어서 사진 크기 바꾸기" title="끌어서 사진 크기 바꾸기"></button>' : ''}</div>`).join('')}</div>` : ''}<h4><b>${md(e.d)}</b>${esc(e.t)}${e.n ? `<span class="st">${ring(esc(e.n), '#c04a3d', 2)}</span>` : ''}</h4>${e.x ? `<p class="nt">${esc(e.x)}</p>` : ''}${whoH(e.m)}${soOk() ? `<button type="button" class="a-so" role="checkbox" aria-checked="${!!e.s}" data-so="${esc(e.id)}"><i></i>소소한 일상</button>` : ''}</div></div>`;
  }
  // 보기 고르기: 소소한 일상도 ↔ 굵직한 일만 · 멤버별
  function pickH() {
    const M = memL(), ed = can('ev') && tagOk(), sl = S.D.ev.some(e => e.s) || ed, mm = M.length && (S.D.ev.some(e => (e.m || []).length) || ed); if (!sl && !mm) return '';
    return `<div class="a-pick">${sl ? `<div class="a-lv${S.big ? ' big' : ''}"><button type="button" data-big="0" tabindex="-1">소소한 일상도 볼래요</button><button type="button" class="tk" role="switch" aria-checked="${S.big}" aria-label="굵직굵직한 일만 보기" data-big="t"><svg viewBox="0 0 100 12" preserveAspectRatio="none" aria-hidden="true">${stroke(LINE[1], 2.2)}</svg><i></i></button><button type="button" data-big="1" tabindex="-1">굵직굵직한 일만 볼래요</button></div>` : ''}${mm ? `<div class="a-mb" role="group" aria-label="멤버별로 보기">${['', ...M].map(n => `<button type="button" data-mem="${esc(n)}" aria-pressed="${S.mem === n}">${S.mem === n ? ring(esc(n || '모두')) : esc(n || '모두')}</button>`).join('')}</div>` : ''}</div>`;
  }
  // 고르기를 바꾸면 벽만 다시 붙임 (화면이 안 튐)
  let wallTm = 0;
  function rewall(slide) {
    const k = root.querySelector('.a-pick'), v = slide && k && k.querySelector('.a-lv'), wall = () => { const w = root && root.querySelector('.a-wl'); if (!w || !S.D) return; w.innerHTML = wallH(); w.classList.remove('sw'); void w.offsetWidth; w.classList.add('sw'); watchPics(w); };
    clearTimeout(wallTm); if (!v) { if (k) k.outerHTML = pickH(); return wall(); }
    v.classList.toggle('big', S.big); v.querySelector('.tk').setAttribute('aria-checked', S.big); wallTm = setTimeout(wall, calm() ? 0 : 280); // 손잡이는 다시 그리지 않고 스르륵, 사진은 그다음에
  }
  function wallH() {
    const E = evs(), few = E.length < 4, st = stats(), any = st.some(s => +s.n || (s.n && isNaN(+s.n)));
    const slip = any && !S.mem ? `<div class="a-gr"><table>${st.filter(s => String(s.n) !== '0').map(s => `<tr><td>${esc(s.t)}${s.d && !/연표|콘텐츠$|분들$/.test(s.d) ? `<i class="gd">${esc(s.d)}</i>` : ''}</td><td><b>${esc(s.n)}</b><span>${esc(s.u)}</span></td></tr>`).join('')}</table></div>` : '';
    // [너비 비율, 그리기]: 한 줄에 4.5 만큼씩 담고 줄마다 폭을 꽉 채움
    const I = [...(slip ? [[.78, () => `<div class="a-sl"><u class="tp"></u>${slip}</div>`]] : []), ...E.map((e, i) => { const n = (e.p || []).length, z = zOf(e); if (fOn(e)) { const l = fLay(e); return [(l.all + 34) / (wallW() + 34) * 4.5, f => evH(e, i, `${l.css};` + f.slice(f.indexOf('margin'))), 1]; } if (z) return [z[0] / 1000 * 4.5, f => evH(e, i, `flex:0 1 ${z[0] / 10}%;` + f.slice(f.indexOf('margin'))), 1]; return [n ? [0, 1.1, 1.55, 2][Math.min(n, 3)] * (e.s ? .86 : i % 4 ? 1 : 1.18) : .8, f => evH(e, i, f)]; }), ...(can('ev') ? [[.8, f => `<div class="a-fr nx" style="${f}"><button type="button" class="a-po" data-a="ev"><span class="pi">${PLUS}</span><h4>${E.length ? '다음 사진 붙일 자리' : '첫 사진 붙일 자리'}</h4></button></div>`]] : [])];
    const R = [[]]; let w = 0; I.forEach(q => { const r = R[R.length - 1]; if (w + q[0] > 4.53 && r.length > (q[2] || r.some(x => x[2]) ? 0 : 1)) { R.push([]); w = 0; } w += q[0]; R[R.length - 1].push(q); });
    if (!E.length && S.D.ev.length) return `<p class="a-nil">${S.mem ? `${esc(S.mem)} 태그가 붙은 사진이 아직 없어요.` : '굵직한 일이 아직 없어요.'}</p>`;
    return `${R.map((r, k) => { const t = r.reduce((a, q) => a + q[0], 0); return `<div class="rw" style="--h:${few ? 390 : [300, 330, 285][k % 3]}px">${r.map((q, j) => q[1](`flex:${t < 3.2 ? `0 1 ${q[0] * (few ? 30 : 25)}%` : `${q[0]} 1 0`};margin-top:${DROP[(j + k) % 4]}px`)).join('')}</div>`; }).join('')}`;
  }
  function s1H() {
    const btn = (can('edit') && oldPb().length && !S.demo ? `<button type="button" class="a-eb" data-a="pb">사진 칸에 있던 ${oldPb().length}장</button>` : '') + edBtn('st', '숫자 적기') + (noPt().length ? ebtn('pt', '사진 날짜 채우기') : '') + (can('ev') ? ebtn('ev', '행사 적기') : '');
    return spread('s1', `${headH('사진첩', '올해 기억나는 것만. 빠진 건 알려 주기 <small>사진은 꼭 그 날짜에 찍은 것은 아님!</small>', btn)}${pickH()}${S.D.ev.length || can('ev') ? '' : '<p style="font-size:27px;margin-bottom:30px">아직 한 줄도 안 썼어요.</p>'}<div class="a-wl">${wallH()}</div>`, 'ng');
  }

  /* 앙케이트 */
  const eye = (a, i, h) => can('edit') ? `<button type="button" class="a-eye${h ? ' off' : ''}" data-hide="${a}.${i}">${h ? '숨김' : '보임'}</button>` : '';
  const fits = (L, a, b) => L.filter(c => c.length <= b).sort((x, y) => Math.abs(x.length - a) - Math.abs(y.length - a))[0]; // 한 줄에 어울리는 길이의 이유
  const qt = (q, e) => { const k = q.lastIndexOf(' ') + 1; return `${esc(q.slice(0, k))}<span style="white-space:nowrap">${esc(q.slice(k))}${e}</span>`; }; // 「보임」이 혼자 다음 줄로 안 가게
  /* ---------- 어워드: 1부 앙케이트 · 2부 단톡방 = 복권 긁기, 3부 우연공대 = 무대 막 ----------
     관리자(album.open)만 열고, 보고 있는 모두의 화면에서 같이 열림 · 연 번호(S.D.op)는 서버에 · 안 연 상은 서버가 이름을 아예 안 보냄(넣는 사람만 받음)
     번호: s:질문 · t:단톡방 · r:공대 → 화면에서는 ck(번호를 줄인 글자)로 찾음 */
  const ck = k => hash(k).toString(36), opL = () => (S.D && S.D.op) || [], isOp = k => opL().includes(k), canOp = () => !!(S && S.D) && (S.demo || can('open') || (can('edit') && !S.D.rt));
  const uKey = () => { const u = window.JamAuth && window.JamAuth.user; return `${S.y}.${(u && u.id) || 0}`; };
  const cards = p => p === 's' ? ((S.D.sv && S.D.sv.aw) || []).map((a, i) => ({ k: 's:' + a.q, a, i })) : ((S.D.aw && S.D.aw[p]) || []).map((a, i) => ({ k: `${p}:${a.i}`, a, i }));
  const CP = ['#efe3c4', '#dfe6da', '#ecd9d0', '#d9e3e8'], CR = [-1, .7, -.4, 1.1], SCR = 'M8 40Q60 8 150 34T330 26M10 74Q120 46 210 72T334 60M12 108Q90 84 190 104T330 96M4 134Q120 118 336 130M2 8Q160 2 338 6';
  /* 은박 · 이름 밑 무늬 = 처음 한 번만 그려 두고 모든 카드가 같은 그림을 붙여 씀(카드마다 새로 그리면 한꺼번에 많이 나올 때 칸이 비어 보임)
     긁기 시작한 카드만 캔버스로 바꿔서 문지른 자리를 지움 */
  const foilH = () => '<i class="fo" aria-hidden="true"></i>', bgH = () => '<i class="bg" aria-hidden="true"></i>';
  let FO = null, foT = 0;
  function foilArt() {
    const mk = (w, h, f) => { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = w * 2; c.height = h * 2; g.scale(2, 2); f(g); return c; };
    const wr = (g, w, h, pw, ph, L) => { g.save(); g.rotate(-14 * Math.PI / 180); for (let x = -3 * pw; x < w + 3 * pw; x += pw) for (let y = -3 * ph; y < h + w * .3 + 3 * ph; y += ph) L.forEach(([a, b]) => g.fillText('우연', x + a, y + b)); g.restore(); };
    FO = mk(340, 138, g => { const q = g.createLinearGradient(0, 0, 340, 138); q.addColorStop(0, '#b9bfc2'); q.addColorStop(.45, '#dde1e2'); q.addColorStop(1, '#9ea6aa'); g.fillStyle = q; g.fillRect(0, 0, 340, 138); g.globalAlpha = .55; g.fillStyle = '#7f898d'; g.font = '700 20px Gaegu,"Hi Melody",cursive'; wr(g, 340, 138, 68, 46, [[4, 30]]); });
    const B = mk(480, 150, g => { g.globalAlpha = .26; g.fillStyle = '#a8894a'; g.font = '700 19px Gaegu,"Hi Melody",cursive'; wr(g, 480, 150, 62, 40, [[2, 17], [33, 37]]); });
    if (host) { host.style.setProperty('--foil', `url(${FO.toDataURL()})`); host.style.setProperty('--fbg', `url(${B.toDataURL()})`); }
  }
  function foilOn() { foilArt(); const t = ++foT; if (document.fonts && document.fonts.load) document.fonts.load('700 20px Gaegu', '우연').then(() => { if (t === foT && host) foilArt(); }, () => {}); } // 글꼴이 오면 한 번 더
  const brushW = () => matchMedia('(max-width:760px)').matches ? 62 : 42;
  function foilCv(e) { // 이 카드의 은박을 지울 수 있는 캔버스로
    const o = e && e.querySelector('.f .fo'); if (!o) return null; if (o.tagName === 'CANVAS') return o;
    const c = document.createElement('canvas'), d = Math.min(2, devicePixelRatio || 1), w = Math.max(1, Math.round(o.offsetWidth * d)), h = Math.max(1, Math.round(o.offsetHeight * d)); c.className = 'fo'; c.setAttribute('aria-hidden', 'true'); c.width = w; c.height = h;
    const g = c.getContext('2d', { willReadFrequently: true }); if (!FO) foilArt(); g.drawImage(FO, 0, 0, w, h); g.setTransform(w / 340, 0, 0, h / 138, 0, 0); g.globalCompositeOperation = 'destination-out'; g.lineCap = g.lineJoin = 'round'; g.lineWidth = brushW(); c._l = new Map(); o.replaceWith(c); return c;
  }
  // 은박 밑의 이름 · 아래 한 줄 (이름을 받았을 때만)
  function winH(x) {
    const a = x.a; let W = [], n = '', c = '', more = '';
    if (x.k[0] === 's') { const R = a.r || [], w = R[0]; if (!w) return null; const T = R.filter(e => e.v === w.v), all = R.reduce((m, e) => m + e.c.length + (e.s || []).length, 0); W = T.map(e => e.w); n = `${w.v}표`; c = fits(T.flatMap(e => e.c), 18, 40) || ''; more = R.length > 1 || all > (c ? 1 : 0) ? `<span class="mo">${all > (c ? 1 : 0) ? `이유 ${all}개 보기` : '다른 후보 보기'}</span>` : ''; }
    else { if (!a.w) return null; W = [a.w]; n = a.n || ''; c = a.c || ''; }
    const len = W.reduce((m, w) => m + w.length + 1, -1); return { nm: `<b style="--z:${len <= 4 ? 82 : len <= 6 ? 64 : len <= 9 ? 48 : len <= 14 ? 34 : 26}px">${W.map(w => `<span>${esc(w)}</span>`).join('<u>·</u>')}</b>`, ft: `${n ? `<p class="c">${esc(n)}</p>` : ''}${c ? `<p class="k">${esc(c.replace(/\n/g, ' '))}</p>` : ''}${more}` };
  }
  function cardH(x, p, foil) { // foil: 이름은 넣고 은박은 아직 덮어 둠(긁는 중)
    const { a, k, i } = x, c = ck(k), o = isOp(k), w = o && winH(x), sv = k[0] === 's';
    return `<div class="w-s${a.h ? ' hid' : ''}${o ? ' op' : ''}${foil ? ' ing' : ''}" data-aw="${c}"${o && sv && !foil ? ` role="button" tabindex="0" aria-label="${esc(a.q)} 자세히"` : ''} style="--p:${CP[(i + p) % 4]};--r:${CR[(i + p) % 4]}deg"><p class="no"><span>우연 복권</span>${sv ? eye('aw', i, a.h) : ''}<span>${S.y}-${pad2((p ? cards('s').length : 0) + i + 1)}</span></p><p class="q"><span>${esc(a.q)}</span></p><div class="f"${!o && canOp() ? ' data-sc="1"' : ''}>${w ? bgH(c) + w.nm : ''}${o && !foil ? '' : foilH(c)}</div><div class="ft">${w ? w.ft : `<p class="c x">${o ? '' : '아직 안 긁음'}</p>`}</div></div>`;
  }
  const HT = { s: '은박을 문질러서 긁기', t: '버튼을 누르고, 흐린 이름을 누르면 열림', r: '가려진 이름을 누르면 열림' };
  const admH = p => canOp() && cards(p).length ? `<span class="w-ad"><small>${HT[p]} <i>(관리자만 보임)</i></small>${p === 's' ? '' : `<button type="button" class="a-eb" data-a="covp" data-p="${p}"${opL().some(k => k[0] === p || (p === 't' && k[0] === 'u')) ? '' : ' hidden'}>다시 다 덮기</button>`}</span>` : '';
  const chapH = (n, t, d, p) => `<div class="w-ch"><em>${n}</em><h3>${t}</h3><p>${d}</p>${p ? admH(p) : ''}</div>`;
  /* 3부: 공대 전체 기록 → 무대 → 순서 */
  const recH = () => { const L = (S.D.aw && S.D.aw.s) || []; return L.length ? `<div class="w-rec">${L.map(x => `<div><span>${esc(x.t)}</span><b>${esc(x.v).replace(/시간|분|평균/g, m => `<i>${m}</i>`)}${x.u ? `<i>${esc(x.u)}</i>` : ''}</b></div>`).join('')}</div>` : ''; };
  const PD = { 1: ['#ffe9a6', '#e2ac2c', '#a87410'], 2: ['#f6f9fa', '#b4bfc5', '#77858d'], 3: ['#f3c49b', '#c07c45', '#7f4a22'] }, tops = () => { const R = cards('r'); return ['2', '1', '3'].map(k => R.find(x => x.a.k === k)).filter(Boolean); }; // 화면 순서: 은 · 금 · 동
  const mdS = k => { const c = PD[k]; const lf = [-1, 1].map(d => Array.from({ length: 9 }, (_, i) => { const g = (96 - i * 17) * Math.PI / 180, x = 60 + d * Math.cos(g) * 68, y = 114 + Math.sin(g) * 68, t = Math.atan2(-Math.cos(g), d * Math.sin(g)) * 180 / Math.PI; return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="14" ry="6" transform="rotate(${(t + d * (i % 2 ? 26 : -20)).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`; }).join('')).join(''); return `<svg class="md" viewBox="-36 0 192 200" aria-hidden="true"><g fill="${c[1]}" stroke="${c[2]}" stroke-width="1.6">${lf}</g><defs><radialGradient id="pg${k}" cx=".36" cy=".3" r=".85"><stop offset="0" stop-color="${c[0]}"/><stop offset=".55" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[2]}"/></radialGradient></defs><path d="M88 0H62L42 66h27z" fill="#7d2723"/><path d="M32 0h26l20 66H51z" fill="#a83c35"/><path d="M41 0h7l20 66h-7z" fill="#ece7da" opacity=".85"/><circle cx="60" cy="116" r="54" fill="${c[2]}"/><circle cx="60" cy="114" r="53" fill="url(#pg${k})"/><circle cx="60" cy="114" r="42" fill="none" stroke="${c[2]}" stroke-width="2.5" opacity=".7"/><circle cx="60" cy="115.500" r="42" fill="none" stroke="${c[0]}" stroke-width="1.5" opacity=".9"/><text x="60" y="134" text-anchor="middle" fill="${c[2]}">${k}</text><path d="M22 96a42 42 0 0 1 32-26" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".55"/></svg>`; };
  const mdC = m => m ? `<p class="mc">${m.map((n, i) => n ? `<span><i style="--m:${['#d9a520', '#8f9ba3', '#a8693a'][i]}">${'금은동'[i]}</i>${n}</span>` : '').join('')}</p><p class="pt">${m[0] * 5 + m[1] * 3 + m[2]}점</p>` : '';
  const plH = x => { const a = x.a, o = isOp(x.k) && a.w, n = (a.w || '').length; return `<div class="pl p${a.k}${o ? ' op' : ''}" data-pk="${esc(x.k)}"${!o && canOp() ? ` role="button" tabindex="0" aria-label="${esc(a.q)} 열기"` : ''}><div class="up">${mdS(a.k)}<div class="nm">${o ? `<b style="--z:${n <= 3 ? 1 : n <= 4 ? .9 : n <= 6 ? .66 : n <= 9 ? .46 : .32}">${esc(a.w)}</b>` : '<b class="bl" aria-label="아직 안 열림">우연이</b>'}</div></div><div class="bk"><em>${a.k}<small>위</small></em>${o ? `<div class="pn1">${mdC(a.m)}${a.n ? `<p class="nn">${esc(a.n)}</p>` : ''}</div>` : ''}</div></div>`; };
  const cuH = c => `<svg class="cu ${c}" viewBox="0 0 200 600" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="cu${c}" gradientUnits="userSpaceOnUse" x2="50" spreadMethod="repeat"><stop offset="0" stop-color="#5a0c16"/><stop offset=".35" stop-color="#b52b39"/><stop offset=".55" stop-color="#d44a55"/><stop offset=".8" stop-color="#8d1826"/><stop offset="1" stop-color="#5a0c16"/></linearGradient></defs><path d="M0 0H200C198 170 160 300 62 366C96 430 116 520 118 600H0Z" fill="url(#cu${c})"/><path d="M0 0H200C198 170 160 300 62 366C96 430 116 520 118 600" fill="none" stroke="#f2c14e" stroke-width="4" vector-effect="non-scaling-stroke"/><path d="M0 344Q38 350 70 358L68 380Q36 374 0 368Z" fill="#f2c14e" stroke="#a8741b" stroke-width="2"/></svg>`;
  const SK = [[21, 30], [30, 17], [40, 27], [61, 25], [71, 16], [79, 32], [25, 48], [75, 50], [36, 42], [64, 43], [17, 40], [84, 42]];
  const pdH = () => `<div class="w-pd"><i class="ry"></i><i class="vg"></i>${SK.map(([x, y], i) => `<i class="sk" style="left:${x}%;top:${y}%;--d:${-(i * 1.1 % 2.8).toFixed(1)}s"></i>`).join('')}${tops().map(plH).join('')}<i class="fl"></i>${cuH('l')}${cuH('r')}<i class="vl"></i></div>`;
  const plEl = k => root && [...root.querySelectorAll('.w-pd .pl')].find(e => e.dataset.pk === k);
  function reveal(k) { // 누르는 순간: 번쩍 · 팡파레 · 색종이가 터지면서 흐린 이름이 또렷해짐
    const e = plEl(k), x = find(k); if (!e || !x) return; const t = document.createElement('div'); t.innerHTML = plH(x); const q = t.firstChild, one = x.a.k === '1', up = q.querySelector('.up'); e.replaceWith(q);
    const f = up.insertBefore(Object.assign(document.createElement('i'), { className: 'fx' }), up.firstChild); if (f.animate) f.animate([{ transform: 'scale(.15)', opacity: 1 }, { transform: 'scale(1)', opacity: .9, offset: .3 }, { transform: 'scale(1.35)', opacity: 0 }], { duration: one ? 1500 : 1000, easing: 'ease-out' }).onfinish = () => f.remove(); else f.remove();
    if (!calm()) { q.querySelector('.md').animate([{ transform: 'scale(1)' }, { transform: 'scale(1.28) rotate(-6deg)', offset: .22 }, { transform: 'scale(.95) rotate(4deg)', offset: .5 }, { transform: 'none' }], { duration: 900, easing: 'ease-out' }); q.querySelector('.nm').animate([{ transform: 'scale(.82)' }, { transform: 'scale(1.06)', offset: .7 }, { transform: 'none' }], { duration: one ? 2600 : 1800, easing: 'ease-out' }); }
    clear(q.querySelector('.nm b'), one ? 24 : 18, one ? 2600 : 1800); rise(q.querySelector('.pn1'), one ? 1900 : 1200); party(q, x.a.k); if (window.JamCarol && window.JamCarol.fan) window.JamCarol.fan(+x.a.k);
  }
  // 색종이: 화면 전체 한 장에 그림 (양쪽 대포 + 단상 위에서) · 1위는 세 번 터지고 긴 리본도 나옴
  let CF = null;
  function party(el, rk) {
    const one = rk === '1', slow = calm(), R = (a, b) => a + (b - a) * Math.random(), COL = ['#ffd45e', '#ff5d6c', '#fff6df', '#57c7a5', '#5fa8ff', '#ff9d3c', '#d78bff'];
    if (!CF) { const cv = document.createElement('canvas'); cv.className = 'a-cf'; cv.width = host.clientWidth; cv.height = innerHeight; host.appendChild(cv); CF = { cv, g: cv.getContext('2d'), P: [], last: 0, wait: 0 }; requestAnimationFrame(tick); }
    const my = CF, W = my.cv.width, H = my.cv.height, w = el.closest('.w-pd,.a-eg').getBoundingClientRect(), b = el.getBoundingClientRect(), k = Math.min(1, W / 900), n = (one ? 95 : 60) * (slow ? .35 : W < 600 ? .55 : 1);
    const gun = (x, y, a, sp, v0, v1, m) => { for (let i = 0; i < m; i++) { const t = a + R(-sp, sp), v = R(v0, v1) * (.55 + .45 * k), rb = one && i % 9 === 0; my.P.push({ x, y, vx: Math.cos(t) * v, vy: Math.sin(t) * v, c: COL[(Math.random() * 7) | 0], w: rb ? 5 : R(7, 13) * (.6 + .4 * k), h: rb ? R(34, 60) * (.6 + .4 * k) : R(10, 18) * (.6 + .4 * k), o: i % 4 === 1, a: R(0, 7), va: R(-7, 7), f: R(0, 7), vf: R(6, 13), s: R(1, 3), t: 0, L: R(3.2, 5), rb }); } };
    const boom = () => { if (CF !== my) return; my.wait--; gun(w.left + w.width * .04, Math.min(H, w.bottom - 40), -1.08, .34, 900, 1750, n); gun(w.right - w.width * .04, Math.min(H, w.bottom - 40), -2.06, .34, 900, 1750, n); gun((b.left + b.right) / 2, b.top + b.height * .25, -1.57, 1.5, 250, 950, n); };
    const T = one && !slow ? [0, 650, 1350] : [0]; my.wait += T.length; T.forEach(d => d ? setTimeout(boom, d) : boom());
    function tick(now) {
      if (CF !== my) return; const dt = Math.min(.033, (now - (my.last || now)) / 1000); my.last = now; const g = my.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); const dr = Math.exp(-1.5 * dt);
      my.P = my.P.filter(p => p.t < p.L && p.y < H + 60); for (const p of my.P) { p.t += dt; p.vx = p.vx * dr + Math.sin(p.f * .5 + p.s) * 60 * dt; p.vy = p.vy * dr + 620 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt; p.f += p.vf * dt; g.globalAlpha = Math.min(1, (p.L - p.t) * 2); g.fillStyle = p.c; const c = Math.cos(p.a), q = Math.sin(p.a), z = p.rb ? 1 : Math.cos(p.f); g.setTransform(c, q, -q * z, c * z, p.x, p.y);
        if (p.rb) { g.strokeStyle = p.c; g.lineWidth = p.w; g.beginPath(); for (let i = 0; i <= 6; i++) g.lineTo(Math.sin(p.f + i * 1.3) * 7, (i / 6 - .5) * p.h); g.stroke(); } else if (p.o) { g.beginPath(); g.arc(0, 0, p.w * .5, 0, 6.3); g.fill(); } else g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); }
      if (my.P.length || my.wait > 0) return void requestAnimationFrame(tick); my.cv.remove(); CF = null;
    }
  }
  /* 2부: 단톡방 하나를 쭉 내려 읽음 — 상을 보내면(u:) 그때 오간 말이 한 줄씩 오고, 이름을 누르면(t:) 받은 사람이 나옴
     말한 사람 칸이 '*' 이면 상 받은 사람 (이름은 열기 전까지 서버가 안 보냄) · 대화를 모르는 옛 서버면 상 이름만 모두 보임 */
  const sent = x => !S.D.tk || isOp(x.k) || isOp('u' + x.k.slice(1)), nextT = () => cards('t').find(x => !sent(x));
  const AV = ['#e2a08c', '#f0b45c', '#c99a6b', '#9aae84', '#a88a78', '#d8bd5c', '#8fb3c9', '#cf8a8a', '#a99ac2', '#7fb0a0', '#c7a08f', '#8a9bb5'], AVN = new Map(), avc = n => { if (!AVN.has(n)) AVN.set(n, AVN.size); return AV[AVN.get(n) % 12]; }, face = n => n ? `<i class="fc" style="background:${avc(n)}"><svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="16" r="7.5" fill="#fff"/><path d="M6 40c0-10 6-15 14-15s14 5 14 15z" fill="#fff"/></svg></i>` : '<i class="fc h">?</i>';
  const EM = ['<path d="M38 58q22 26 44 0z" fill="#b4413a"/>', '<path d="M40 70q20-20 40 0" fill="none" stroke="#24502a" stroke-width="5" stroke-linecap="round"/><path d="M30 38q-7 12 0 17 7-5 0-17zM90 38q-7 12 0 17 7-5 0-17z" fill="#7cc4ea"/>', '<ellipse cx="60" cy="66" rx="9" ry="11" fill="#b4413a"/>'];
  const emo = k => `<svg class="em" viewBox="0 0 120 104" role="img" aria-label="이모티콘"><ellipse cx="60" cy="62" rx="44" ry="38" fill="#7cc96b"/><circle cx="34" cy="24" r="16" fill="#7cc96b"/><circle cx="86" cy="24" r="16" fill="#7cc96b"/><circle cx="34" cy="23" r="9" fill="#fff"/><circle cx="86" cy="23" r="9" fill="#fff"/><circle cx="36" cy="25" r="5" fill="#222"/><circle cx="84" cy="25" r="5" fill="#222"/>${EM[k % 3]}<circle cx="24" cy="60" r="6" fill="#ff9db0"/><circle cx="96" cy="60" r="6" fill="#ff9db0"/></svg>`;
  function lineH(x, j) { const L = x.a.d.l, [n, t, h] = L[j], me = n === '*', w = me ? (isOp(x.k) ? x.a.w : '') : n, ct = j && L[j - 1][0] === n; let e = 0; for (let i = 0; i < j; i++) if (L[i][1] === '이모티콘') e++;
    return `<div class="ln${me ? ' me' : ''}${ct ? ' ct' : ''}">${ct ? '<i class="fc x"></i>' : face(w)}<div>${ct ? '' : `<b class="who">${w ? esc(w) : '<span class="bl" aria-label="아직 안 열림">우연이</span>'}</b>`}<p>${t === '이모티콘' ? emo(e) : `<span class="bb">${esc(t)}</span>`}${h && !(j + 1 < L.length && L[j + 1][0] === n && L[j + 1][2] === h) ? `<small>${esc(h)}</small>` : ''}</p></div></div>`; }
  const CUP = '<i class="tr"><svg viewBox="0 0 24 24" fill="none" stroke="#3c1e1e" stroke-width="2.2" stroke-linejoin="round" aria-hidden="true"><path d="M7 3h10v6a5 5 0 0 1-10 0zM7 5H3v2a4 4 0 0 0 4 4M17 5h4v2a4 4 0 0 1-4 4M12 14v4M8 21h8"/></svg></i>';
  function awH(x) { const o = isOp(x.k) && x.a.w, sub = o ? [x.a.n, x.a.c].filter(Boolean) : [canOp() ? '누르면 이름이 나와요' : '누가 받았을까요?']; return `<div class="nt0${o ? ' op' : ''}"${!o && canOp() ? ` data-pk="${esc(x.k)}" role="button" tabindex="0" aria-label="${esc(x.a.q)} 이름 열기"` : ''}>${CUP}<div><h4>${esc(x.a.q)}</h4>${sub.map(t => `<p>${esc(t)}</p>`).join('')}</div>${o ? `<b>${esc(x.a.w)}</b>` : '<b class="bl" aria-label="아직 안 열림">우연이</b>'}</div>`; }
  const dayH = x => x.a.d && x.a.d.g ? `<span class="dt">${esc(x.a.d.g)}</span>` : '', itH = x => `<div class="it" data-it="${esc(x.k)}">${dayH(x)}${x.a.d ? x.a.d.l.map((_, j) => lineH(x, j)).join('') : ''}${awH(x)}</div>`;
  function barT() { const n = cards('t').filter(x => !sent(x)).length, last = cards('t').some(x => !isOp(x.k)); return n ? `<span>남은 상 ${n}개</span>${canOp() ? '<button type="button" data-a="tnx">수상자 확인하기</button>' : ''}` : last ? '<span>아직 안 열린 이름이 있어요</span>' : '<span class="fin"><b>이상, 단톡방 수상자들이에요!</b> <b>일 년 동안 톡방에서 재밌게 놀아줘서 고마워요' + FROG + '</b></span>'; }
  const roomH = () => { const L = cards('t').filter(sent); return `<div class="w-rm"><header>우연 단톡방</header><div class="in0">${L.length ? L.map(itH).join('') : '<p class="no0">아직 조용한 방이에요</p>'}</div><div class="inp">${barT()}</div></div>`; };
  const itEl = k => root && [...root.querySelectorAll('.w-rm .it')].find(e => e.dataset.it === 't' + k.slice(1)), rmEl = () => root && root.querySelector('.w-rm');
  const showEnd = (e, f) => { const q = e && e.getBoundingClientRect(); if (q && (f || q.bottom > host.clientHeight - 90)) host.scrollBy({ top: q.bottom - host.clientHeight + 130, behavior: calm() ? 'auto' : 'smooth' }); };
  let tkN = 0;
  function redoRoom() { tkN++; const e = rmEl(); if (e) e.outerHTML = roomH(); }
  function arrive(k) { // 말이 한 줄씩 오고 마지막에 상이 뜸
    const x = find(k), box = rmEl(); if (!x || !box) return; const old = itEl(k); if (old) return; const n = ++tkN, no = box.querySelector('.no0'); if (no) no.remove(); box.querySelectorAll('.typ').forEach(e => e.remove()); box.querySelector('.inp').innerHTML = barT();
    const r0 = box.getBoundingClientRect(), near = r0.bottom > 0 && r0.top < host.clientHeight; if (calm() || !x.a.d) { box.querySelector('.in0').insertAdjacentHTML('beforeend', itH(x)); if (near) showEnd(box); return; }
    const it = document.createElement('div'); it.className = 'it'; it.dataset.it = x.k; it.innerHTML = dayH(x); box.querySelector('.in0').appendChild(it); const L = x.a.d.l; let j = 0;
    const put = h => { it.insertAdjacentHTML('beforeend', h); it.lastElementChild.classList.add('pop'); if (near) showEnd(box); };
    const step = () => { if (!it.isConnected) return; if (n !== tkN) { it.innerHTML = ''; it.outerHTML = itH(find(k)); return; } if (j >= L.length) return setTimeout(() => { if (it.isConnected && n === tkN) put(awH(find(k))); else if (it.isConnected) it.outerHTML = itH(find(k)); }, 500);
      const me = L[j][0] === '*', ct = j && L[j - 1][0] === L[j][0]; it.insertAdjacentHTML('beforeend', `<div class="ln typ${me ? ' me' : ''}${ct ? ' ct' : ''}">${ct ? '<i class="fc x"></i>' : face(me ? '' : L[j][0])}<div><p><span class="bb"><i></i><i></i><i></i></span></p></div></div>`); if (near) showEnd(box);
      setTimeout(() => { if (!it.isConnected) return; const e = it.querySelector('.typ'); if (e) e.remove(); if (n === tkN) { put(lineH(x, j)); j++; } setTimeout(step, n === tkN ? 420 : 0); }, 480 + Math.min(700, L[j][1].length * 22)); };
    step();
  }
  // 흐림 → 또렷 (기기에서 움직임을 꺼 두었어도 이것만은 보임)
  const clear = (e, px, ms, dl = 0) => e && e.animate && e.animate([{ filter: `blur(${px}px)`, opacity: .8 }, { filter: `blur(${px * .55}px)`, opacity: .95, offset: .35 }, { filter: 'blur(0)', opacity: 1 }], { duration: ms, delay: dl, easing: 'ease-in-out', fill: 'backwards' });
  const rise = (e, dl) => e && e.animate && e.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 600, delay: dl, easing: 'ease-out', fill: 'backwards' });
  function nameIn(k) {
    const e = itEl(k), x = find(k); if (!e || !x) return redoRoom(); if (!e.querySelector('.nt0')) return void tkN++; e.outerHTML = itH(x); const w = itEl(k), i = rmEl().querySelector('.inp'); if (i) i.innerHTML = barT();
    clear(w.querySelector('.nt0>b'), 14, 2600); w.querySelectorAll('.ln.me .who,.ln.me .fc:not(.x)').forEach(q => clear(q, 9, 2600)); w.querySelectorAll('.nt0 p').forEach((q, n) => rise(q, 1900 + n * 350));
  }
  const noCf = () => { if (CF) CF.cv.remove(); CF = null; };
  const reAdm = () => { const c = root.querySelector('[data-a="cov"]'); if (c) c.hidden = !opL().length; root.querySelectorAll('[data-a="covp"]').forEach(b => { b.hidden = !opL().some(k => k[0] === b.dataset.p || (b.dataset.p === 't' && k[0] === 'u')); }); const i = root.querySelector('.w-rm .inp'); if (i) i.innerHTML = barT(); };
  const cardEl = k => root && root.querySelector(`.w-s[data-aw="${ck(k)}"]`), find = k => cards(k[0] === 'u' ? 't' : k[0]).find(x => x.k.slice(1) === k.slice(1));
  function recard(k, foil) { const e = cardEl(k), x = find(k); if (!e || !x) return null; const t = document.createElement('div'); t.innerHTML = cardH(x, k[0] === 't' ? 2 : 0, foil); const f0 = e.querySelector('.ft').offsetHeight; e.replaceWith(t.firstChild); const n = cardEl(k); if (foil) n.querySelector('.ft').style.cssText = `height:${f0}px;overflow:hidden`; return n; } // 긁는 동안 카드 키가 안 변하게
  // 은박 걷기: 저절로 긁히는 움직임 · 손으로 긁은 것은 남은 은박만 스르륵
  function peel(k) { const e = cardEl(k), f = e && e.querySelector('.f .fo'); if (!f) return; f.style.opacity = '0'; setTimeout(() => { if (cardEl(k)) recard(k); }, calm() ? 0 : 420); }
  function auto(k) {
    const e = recard(k, true); if (!e) return; if (calm()) return recard(k); const c = foilCv(e); if (!c) return; const g = c.getContext('2d'), P = new Path2D(SCR), q = document.createElementNS('http://www.w3.org/2000/svg', 'path'); q.setAttribute('d', SCR); const L = q.getTotalLength() * 1.02, t0 = performance.now();
    const tick = n => { if (!c.isConnected) return; const t = Math.max(0, Math.min(1, (n - t0) / 1600)), v = t * t * (3 - 2 * t); g.setLineDash([L * v + .01, L * 2]); g.stroke(P); if (t < 1) requestAnimationFrame(tick); else g.setLineDash([]); }; requestAnimationFrame(tick); setTimeout(() => peel(k), 1750);
  }
  const HS = new Map(); // 지금 누가 손으로 긁는 카드: ck → { k, t(마지막 획), done }
  function strokeOn(c, n, p) {
    const v = foilCv(root && root.querySelector(`.w-s[data-aw="${c}"]`)); if (!v) return; const g = v.getContext('2d'); let l = v._l.get(n); g.beginPath();
    for (let i = 0; i < p.length; i += 2) { const x = p[i] / 1e4 * 340, y = p[i + 1] / 1e4 * 138; if (!l) { g.moveTo(x, y); g.lineTo(x + .1, y); } else { if (!i) g.moveTo(l[0], l[1]); g.lineTo(x, y); } l = [x, y]; } v._l.set(n, l); g.stroke();
  }
  function applyOp(D, by) { // 새로 걷힌 것 · 다시 덮인 것만 바꿔 그림
    const a = opL(); ['op', 'sv', 'aw'].forEach(k => { if (D[k] !== undefined) S.D[k] = D[k]; }); const b = opL(), add = b.filter(k => !a.includes(k)), del = a.filter(k => !b.includes(k)); if (!add.length && !del.length) return []; reAdm();
    if ([...add, ...del].some(k => !find(k))) { draw(true); return add; }
    if (del.some(k => k[0] === 'r')) { const w = root.querySelector('.w-pd'); if (w) w.outerHTML = pdH(); } del.forEach(k => { HS.delete(ck(k)); if (k[0] === 's') recard(k); }); if (del.some(k => /^[tu]/.test(k))) redoRoom(); add.forEach((k, i) => { const go = () => { if (!root || !isOp(k)) return; if (k[0] === 'r') return reveal(k); if (k[0] === 'u') return arrive(k); if (k[0] === 't') return nameIn(k); const h = HS.get(ck(k)); if (h && !h.x) { const v = foilCv(cardEl(k)), e = recard(k, true); if (v) e.querySelector('.f .fo').replaceWith(v); e.classList.add('hand'); } else if (h) { HS.delete(ck(k)); recard(k); } else auto(k); }; i ? setTimeout(go, i * 300) : go(); }); return add;
  }
  // 열기 · 다시 덮기 (관리자) → 내 화면은 누르는 순간 바로, 서버에는 차례대로 → 서버가 받으면 모두의 화면에서 열림
  let opQ = Promise.resolve(), opN = 0;
  const sendOp = (k, v) => {
    const my = S, y = S.y; opN++; const one = opQ.then(() => call('POST', '/api/album/open', { y, k, v })); opQ = one.catch(() => {});
    return one.then(r => { opN--; if (my === S && S.y === y && S.D && !S.demo && !opN) applyOp(r); }, async e => { opN--; try { const r = await call('GET', '/api/album?y=' + y); if (my === S && S.y === y && S.D && !S.demo && !opN) applyOp({ op: r.op || [], sv: r.sv, aw: r.aw }); } catch (x) {} throw e; });
  };
  async function lift(k, v) {
    const x = k !== '*' && find(k), op = k === '*' ? [] : opL().filter(y => y !== k); if (v) op.push(k); if (S.demo) return void applyOp({ op });
    if (!S.D.rt) throw new Error('새 워커를 올려야 열 수 있어요.'); if (!v || !x || !x.a.x) applyOp({ op }); return sendOp(k, v); // 이름을 아직 못 받은 사람(열기만 맡은 사람)은 서버가 이름을 준 뒤에 엶
  }
  async function coverPart(p) { // 이 묶음만 다시 덮기
    const on = k => k[0] === p || (p === 't' && k[0] === 'u'), L = opL().filter(on); if (!L.length) return; L.forEach(k => HS.delete(ck(k))); const op = opL().filter(k => !on(k)); if (S.demo) return void applyOp({ op });
    if (!S.D.rt) throw new Error('새 워커를 올려야 덮을 수 있어요.'); applyOp({ op }); return sendOp(p + '*', 0);
  }
  /* 관리자가 은박을 직접 문지름 (긁는 자리는 모두에게 같이 보임) → 문지르기 시작하면 밑에 이름을 깔고, 문지른 자리만 벗김 */
  function scratch(ev) {
    const f = ev.target.closest && ev.target.closest('.f[data-sc],.w-s.hand .f'); if (!f || ev.button || ev.shiftKey || !canOp()) return; const card = f.closest('.w-s'), c = card.dataset.aw, x = cards('s').find(q => ck(q.k) === c); if (!x || x.a.h) return; ev.preventDefault(); ev.stopPropagation();
    let h = HS.get(c), n = h ? ++h.n : 1, Q = [], tm = 0, from = [ev.clientX, ev.clientY], on = !!h; const send = j => { if (lw && !S.demo) lw.send(j); }, seen = h ? h.g : new Set();
    const flush = () => { clearTimeout(tm); tm = 0; if (Q.length) { send({ t: 'sc', k: c, n, p: Q.slice(-120) }); Q = []; } };
    const pt = e => { const g = root.querySelector(`.w-s[data-aw="${c}"] .f`), r = g && g.getBoundingClientRect(); return r && r.width ? [Math.max(-2000, Math.min(12000, Math.round((e.clientX - r.left) / r.width * 1e4))), Math.max(-2000, Math.min(12000, Math.round((e.clientY - r.top) / r.height * 1e4)))] : null; };
    // 은박을 34×14 칸으로 나눠 실제로 벗겨진 칸만 셈 (붓 굵기 42 · 폰 62)
    const R = matchMedia('(max-width:760px)').matches ? 32 : 22; let lp = null; const dab = (x, y) => { for (let a = Math.floor((x - R) / 10); a <= (x + R) / 10; a++) for (let b = Math.floor((y - R) / 10); b <= (y + R) / 10; b++) if (a >= 0 && a < 34 && b >= 0 && b < 14 && Math.hypot(a * 10 + 5 - x, b * 10 + 5 - y) < R) seen.add(a * 14 + b); };
    const add = e => { const p = pt(e); if (!p) return; strokeOn(c, n, p); Q.push(...p); const x = p[0] / 1e4 * 340, y = p[1] / 1e4 * 138, m = lp ? Math.ceil(Math.hypot(x - lp[0], y - lp[1]) / 6) : 0; for (let i = 0; i <= m; i++) dab(m ? lp[0] + (x - lp[0]) * i / m : x, m ? lp[1] + (y - lp[1]) * i / m : y); lp = [x, y]; if (!tm) tm = setTimeout(flush, 90); if (seen.size > 476 * .85) { flush(); end(); } };
    const end = () => { const q = HS.get(c); if (!q || q.x) return; q.x = 1; send({ t: 'sc', k: c, x: 1 }); if (isOp(x.k)) { peel(x.k); setTimeout(() => HS.delete(c), 600); } };
    const start = () => { on = true; h = { k: x.k, n, g: seen, x: 0 }; HS.set(c, h); if (!isOp(x.k)) { lift(x.k, 1).catch(e => { HS.delete(c); recard(x.k); window.JamUI.alert(e.message); }); } };
    const mv = e => { if (h && h.x) return; if (!on) { if (Math.hypot(e.clientX - from[0], e.clientY - from[1]) < 12) return; add({ clientX: from[0], clientY: from[1] }); flush(); start(); } add(e); };
    const up = () => { removeEventListener('pointermove', mv, true); removeEventListener('pointerup', up, true); removeEventListener('pointercancel', up, true); flush(); if (!on) return; scAt = performance.now(); };
    if (on) add(ev); addEventListener('pointermove', mv, true); addEventListener('pointerup', up, true); addEventListener('pointercancel', up, true);
  }
  let scAt = 0;
  const SHT = ['#ece8dc', '#e3e8e4', '#efe6d2', '#e6e4ec'], SR = [-.5, .7, .4, -.6, .5]; // 돌아보기: 질문마다 종이 한 장, 아래로 전부 펼쳐 놓음
  const lkWt = x => x.split('\n').reduce((m, y) => m + 1 + Math.floor(y.length / 26) * .62, 0);
  function lkH(q, i) { // 답은 두 줄기로 (길이가 비슷하게 · 순서 그대로) · 많이 길면 세 줄기로 흘리고, 아주 긴 답만 옆 줄기로 이어짐
    const W = q.a.map(lkWt), T = W.reduce((n, w) => n + w, 0), lg = T > 19 && q.a.length > 2, ps = (L, o = 0) => L.map((x, k) => `<p${lg && W[k + o] > 5 ? ' class="lo"' : ''}>${br(x)}</p>`).join(''); let k = 0, n = 0; while (k < q.a.length && (!k || n + W[k] / 2 < T / 2)) n += W[k++];
    return `<div class="a-lp${q.h ? ' hid' : ''}${lg ? ' lg' : ''}" data-lk="${i}" style="--pp:${SHT[i % 4]};--r:${SR[i % 5]}deg"><h4>${qt(q.q, eye('lk', i, q.h))}</h4><div class="a-lk2">${lg ? ps(q.a) : `<div>${ps(q.a.slice(0, k))}</div>${k < q.a.length ? `<div>${ps(q.a.slice(k), k)}</div>` : ''}`}</div></div>`;
  }
  function s2H() {
    const V = S.D.sv, no = S.D.can && S.D.can.sv === 0, lk = (V && V.lk) || [], A = cards('s'), T = cards('t'), R = cards('r'), btn = (canOp() ? `<button type="button" class="a-eb" data-a="cov"${opL().length ? '' : ' hidden'}>모두 다시 덮기</button>` : '') + edBtn('aw', '상 넣기') + edBtn('sv', '앙케이트 붙여넣기');
    if (no) return spread('s2', headH('어워드') + locked, 'ng');
    const G = (L, p) => `<div class="w-g">${L.map(x => cardH(x, p)).join('')}</div>`; let h = spread('s2', `${headH('어워드', '다 같이 볼 때 하나씩 열어요', btn)}${A.length ? chapH('1부', '앙케이트로 뽑은 상', V.n ? `${hn(V.n)} 명이 투표함` : '', 's') + G(A, 0) : T.length || R.length || lk.length ? '' : '<p class="f2" style="font-size:27px">아직 준비 중.</p>'}`, 'ng');
    if (lk.length) h += `<section class="a-sp ng" id="jal-s2b"><div class="a-in">${headH('한마디 모음', '이름은 안 적기로 함')}</div><div class="a-lps">${lk.map(lkH).join('')}</div></section>`;
    if (T.length) h += spread('s2c', chapH('2부', '단톡방이 뽑은 상', '단톡방 기록을 세어 봄', 't') + roomH(), 'ng');
    if (R.length || recH()) h += spread('s2d', chapH('3부', '우연공대가 뽑은 상', '금 5점 · 은 3점 · 동 1점으로 매김', tops().length ? 'r' : '') + recH() + (tops().length ? pdH() : ''), 'ng');
    return h;
  }

  /* 롤링페이퍼: 펼친 줄 노트 — 글 길이를 재서 쪽을 나누고(긴 글은 다음 쪽으로), 종이를 잡아 넘김. 글씨 · 크기 · 기울기는 글마다 다르게 */
  const TAB = ['#f0b45c', '#a9c6d8', '#c99a6b', '#e2a08c', '#b7a08f', '#9aae84', '#e6cd6a', '#a9a0c8'], NIB = ['#26323a', '#22508a', '#b43a2f', '#1d5a4a', '#5b3a86', '#7a4a1c'], FZ = [.95, 1.16, 1, .86, 1];
  const nt = (t, i) => { const h = hash(t + i), n = t.length, f = [1, 4, 2, 0, 3][(h + i) % 5]; return { t, f, z: (n <= 14 ? 38 : n <= 34 ? 33 : n <= 70 ? 29 : 26) * FZ[f], r: ((h >> 3) % 9 - 4) * (n > 60 ? .1 : .22), x: n < 18 ? (h >> 5) % 46 : n < 34 ? (h >> 5) % 16 : 0, c: NIB[(h + i) % 6] }; };
  const ntH = (o, k = 1) => `<p class="q f${o.f}" style="font-size:${(o.z * k).toFixed(1)}px;--r:${o.r.toFixed(2)}deg;padding-left:${o.x}px;color:${o.c}">${br(o.t)}</p>`, isPh = () => matchMedia('(max-width:760px)').matches;
  let BK = null, LF = null, bkT = 0;
  // 쪽 나누기: 사람마다 새 종이에서 시작 · PC 는 두 쪽이 한 벌
  function bookMake() {
    const box = root && root.querySelector('.a-bk'); if (!box || !box.clientWidth) return; if (LF) { LF.kill(); LF = null; } const R = S.D.rp || [], ph = isPh(), aw = box.clientWidth, W = ph ? aw : aw > 1240 ? Math.min(1320, aw - 260) : aw - 128, pw = ph ? W : W / 2, H = ph ? Math.round(Math.min(620, Math.max(500, innerHeight * .72))) : Math.round(Math.min(840, Math.max(560, W * .62)));
    const px = ph ? 24 : W < 900 ? 34 : 56, py = ph ? 34 : 58, cH = H - py - (ph ? 40 : 62), T0 = ph ? 70 : 112, gap = ph ? 16 : 26, bm = box.querySelector('.bm'), ks = ph ? .7 : W < 900 ? .8 : 1; bm.style.width = pw - px * 2 + 'px';
    const G = R.map((x, w) => ({ w, k: ks, n: x.m.map(nt) })), meas = () => { bm.innerHTML = G.map(g => g.n.map(o => ntH(o, g.k)).join('')).join(''); const E = bm.children; let i = 0; G.forEach(g => g.n.forEach(o => { o.h = E[i++].offsetHeight + gap; })); };
    meas(); for (let q = 0; q < 6; q++) { let big = 0; G.forEach(g => { g.n = g.n.flatMap(o => { if (o.h <= cH - T0 || o.t.length < 40) return [o]; big = 1; const m = o.t.length >> 1, c = [o.t.indexOf(' ', m), o.t.lastIndexOf(' ', m)].filter(v => v > 10).sort((a, b) => Math.abs(a - m) - Math.abs(b - m))[0] || m; return [{ ...o, t: o.t.slice(0, c).trim() }, { ...o, t: o.t.slice(c).trim() }]; }); }); if (!big) break; meas(); }
    const fit = (g, n, lim) => { const P = [[]]; let u = T0; for (const o of g.n) { if (u + o.h > lim + gap && P[P.length - 1].length) { if (P.length === n) return null; P.push([]); u = 0; } P[P.length - 1].push(o); u += o.h; } while (P.length < n) P.push([]); return P; };
    const need = g => { let n = ph ? 1 : 2; while (!fit(g, n, cH) && n < 80) n += ph ? 1 : 2; return n; }; G.forEach(g => { g.p = need(g); const sum = g.n.reduce((a, o) => a + o.h, T0); g.k0 = g.k; g.k = ks * Math.max(1, Math.min(1.34, Math.sqrt(g.p * cH * .78 / sum))); }); meas(); let redo = 0; G.forEach(g => { if (g.n.some(o => o.h > cH - T0) || need(g) > g.p) { g.k = g.k0; redo = 1; } }); if (redo) meas();
    const pages = []; G.forEach(g => { let lo = 80, hi = cH; if (!ph) for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; if (fit(g, g.p, m)) hi = m; else lo = m; } const P = fit(g, g.p, Math.min(cH, ph ? cH : hi + 4)) || fit(g, need(g), cH); g.at = pages.length; P.forEach((n, i) => pages.push({ w: g.w, i, n: P.length, h: n.map(o => ntH(o, g.k)).join('') })); });
    const keep = Math.min(S.who || 0, R.length - 1), step = ph ? 1 : 2; BK = { box, aw, pages, step, W, pw, H, ph, G, cur: G[keep].at }; const th = Math.min(60, Math.floor((H - 60) / R.length) - 8);
    box.style.cssText = `--pw:${pw}px;--ph:${H}px;--px:${px}px;--py:${py}px;--gp:${gap}px`; box.querySelector('.bk').innerHTML = `<div class="bw" style="width:${W}px;height:${H}px">${ph ? '' : `<div class="tb" role="tablist" aria-label="받는 사람" style="--th:${th}px">${R.map((x, i) => `<button type="button" role="tab" data-who="${i}" style="--c:${TAB[i % 8]}">${esc(x.to)}</button>`).join('')}</div>`}<div class="st"></div></div><div class="nv0"><button type="button" data-tn="-1" aria-label="앞 장">${ARW(0)}</button><span></span><button type="button" data-tn="1" aria-label="다음 장">${ARW(1)}</button></div>`;
    bookShow(BK.cur); box.onpointerdown = bookGrab;
  }
  const ARW = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d ? 'M9 5l7 7-7 7' : 'M15 5l-7 7 7 7'}"/></svg>`;
  function pgH(i, side) { const g = BK.pages[i]; if (!g) return `<div class="pp ${side}"></div>`; const x = S.D.rp[g.w]; return `<div class="pp ${side}">${g.i ? '' : `<div class="ti"><b>${esc(x.to)}</b><span>에게</span></div>`}<div class="ls">${g.h}</div><span class="pn">${i + 1}</span></div>`; }
  const sprH = (l, r) => BK.ph ? pgH(l, 'r') : pgH(l, 'l') + pgH(r, 'r');
  function bookShow(i) { BK.cur = i; const g = BK.pages[i], b = BK.box; S.who = g.w; b.querySelector('.st').innerHTML = sprH(i, i + 1); b.querySelectorAll('[data-who]').forEach(e => { const on = +e.dataset.who === g.w; e.classList.toggle('on', on); e.setAttribute('aria-selected', on); });
    const n = g.n / BK.step; b.querySelector('.nv0 span').innerHTML = `${g.w + 1}번째 사람 / ${S.D.rp.length}명${n > 1 ? `<i>${g.i / BK.step + 1}/${n}장</i>` : ''}`; b.querySelector('[data-tn="-1"]').disabled = !i; b.querySelector('[data-tn="1"]').disabled = i + BK.step >= BK.pages.length; b.querySelector('.bw').classList.toggle('mr', i + BK.step < BK.pages.length); }
  /* 넘어가는 종이 한 장: 앞뒤 그림을 세로로 잘게 나눠 이어 붙이고 조각마다 조금씩 더 꺾음 · q 0 = 오른쪽에 놓임, 1 = 왼쪽으로 다 넘어감 */
  function leafOn(to) {
    const A = BK.cur, fw = to > A, lo = Math.min(A, to), hi = Math.max(A, to), { pw, H, ph, box } = BK, N = ph ? 12 : 18, sw = pw / N, bw = box.querySelector('.bw'), w = document.createElement('div'), P = []; w.className = 'lw'; w.innerHTML = '<div class="lf"></div>';
    const f = ph ? pgH(lo, 'r') : pgH(lo + 1, 'r'), k = ph ? '<div class="pp l"></div>' : pgH(hi, 'l');
    for (let i = 0; i < N; i++) { const e = document.createElement('div'); e.className = 'sx'; e.style.width = sw + (i < N - 1 ? .8 : 0) + 'px'; e.innerHTML = `<div class="fa"><div style="left:${-i * sw}px">${f}</div><u></u></div><div class="fa b"><div style="left:${-(N - 1 - i) * sw}px">${k}</div><u></u></div>`; w.firstChild.appendChild(e); P.push([e, ...e.querySelectorAll('u')]); }
    box.querySelector('.st').innerHTML = (ph ? pgH(hi, 'r') : sprH(lo, hi + 1)) + '<s class="sh"></s>'; const sh = box.querySelector('.sh'); bw.appendChild(w); let raf = 0, now = fw ? 0 : 1, live = true;
    const at = q => { now = q; const bend = -66 * Math.sin(2 * Math.PI * q) / (N - 1); let a = -180 * q, x = 0, z = 0; P.forEach(([el, u, v], i) => { if (i) a += bend; const t = a * Math.PI / 180, d = .34 * Math.abs(Math.sin(t)); el.style.transform = `translate3d(${x.toFixed(2)}px,0,${z.toFixed(2)}px) rotateY(${a.toFixed(3)}deg)`; u.style.opacity = d.toFixed(3); v.style.opacity = d.toFixed(3); x += sw * Math.cos(t); z -= sw * Math.sin(t); }); sh.style.opacity = (.5 * Math.sin(Math.PI * q)).toFixed(3); sh.style.left = ph ? 0 : q < .5 ? '50%' : 0; };
    const kill = () => { live = false; cancelAnimationFrame(raf); w.remove(); }, fin = i => { if (!live) return; kill(); LF = null; bookShow(i); };
    const run = (go, ms) => { const from = now, end = go === fw ? 1 : 0, D = Math.max(180, ms * Math.abs(end - from)), i = go ? to : A; let t0 = 0; const st = n => { if (!live) return; t0 = t0 || n; const u = Math.min(1, (n - t0) / D), e = from === 0 || from === 1 ? (u < .5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u)) : 1 - (1 - u) * (1 - u); at(from + (end - from) * e); if (u < 1) raf = requestAnimationFrame(st); else fin(i); }; raf = requestAnimationFrame(st); };
    at(now); return LF = { at, run, kill, fw, end: () => fin(to), q: () => now };
  }
  function bookTo(i) { if (!BK || !BK.box.isConnected) return; if (LF) LF.end(); if (i < 0 || i >= BK.pages.length || i === BK.cur) return; if (calm()) return bookShow(i); leafOn(i).run(true, 900); }
  const bookTurn = d => BK && bookTo((LF ? (LF.end(), BK.cur) : BK.cur) + d * BK.step);
  function bookGrab(ev) { // 종이 끝을 잡고 넘기기 (폰은 옆으로 밀기)
    if (ev.button || ev.shiftKey || !BK || ev.target.closest('button')) return; const st = BK.box.querySelector('.st'); if (!st.contains(ev.target)) return; const r = st.getBoundingClientRect(), { pw, ph, step } = BK, x0 = ev.clientX, y0 = ev.clientY, rx = x0 - r.left, z = Math.min(150, pw * .28); let L = null, vx = 0, px = x0, moved = false;
    const side = ph ? 0 : rx > r.width - z ? 1 : rx < z ? -1 : 0, can1 = d => { const i = BK.cur + d * step; return i >= 0 && i < BK.pages.length; }; if (!ph && (!side || !can1(side))) return; if (!ph) ev.preventDefault(); if (LF) LF.end();
    const q = x => { const c = ph ? (L.fw ? 1 - 2 * (x0 - x) / (pw * .85) : -1 + 2 * (x - x0) / (pw * .85)) : (x - r.left - r.width / 2) / pw; return Math.acos(Math.max(-1, Math.min(1, c))) / Math.PI; };
    const mv = e => { const dx = e.clientX - x0; if (!L) { if (ph && Math.abs(e.clientY - y0) > 12 && Math.abs(dx) < 12) return off(); if (Math.abs(dx) < (ph ? 14 : 5)) return; const d = ph ? (dx < 0 ? 1 : -1) : side; if (!can1(d) || calm()) return off(); L = leafOn(BK.cur + d * step); moved = true; } vx = vx * .6 + (e.clientX - px) * .4; px = e.clientX; L.at(q(px)); };
    const off = () => { removeEventListener('pointermove', mv, true); removeEventListener('pointerup', up, true); removeEventListener('pointercancel', up, true); };
    const up = e => { off(); if (!L) { if (!moved && !ph && e.type === 'pointerup') bookTurn(side); return; } if (LF !== L) return; const p = L.fw ? L.q() : 1 - L.q(), flick = L.fw ? vx < -5 : vx > 5; L.run(e.type === 'pointerup' && (p > .36 || flick), 800); };
    addEventListener('pointermove', mv, true); addEventListener('pointerup', up, true); addEventListener('pointercancel', up, true);
  }
  const bookRe = () => { clearTimeout(bkT); bkT = setTimeout(() => { if (BK && BK.box.isConnected && (BK.ph !== isPh() || Math.abs(BK.box.clientWidth - BK.aw) > 2)) bookMake(); }, 180); };
  function sheetH() { const R = S.D.rp || []; if (!R.length) return ''; return `<div class="a-bk"><div class="a-to" role="tablist" aria-label="받는 사람">${R.map((x, i) => `<button type="button" role="tab" data-who="${i}">${esc(x.to)}</button>`).join('')}</div><div class="bm" aria-hidden="true">${R.map(x => `<b>${esc(x.to)}</b>${x.m.map((t, i) => ntH(nt(t, i))).join('')}`).join('')}</div><div class="bk"></div></div>`; }
  function s4H() { const no = S.D.can && S.D.can.rp === 0; return spread('s4', `${headH('롤링페이퍼', '', edBtn('rp', '쪽지 붙여넣기'))}<div id="jal-rp">${no ? locked : sheetH() || '<p class="f2" style="font-size:27px">아직 아무도 안 씀.</p>'}</div>`); }

  function barH() {
    const B = (t, d, a, b) => `<div class="a-bar"><b>${t}</b>${d ? `<span>${d}</span>` : ''}${a ? `<button type="button" class="a-eb" data-a="${a}">${b}</button>` : ''}</div>`;
    if (S.demo) return B('예시로 채운 모습', '이름도 글도 다 지어낸 것. 저장 안 됨.', 'undemo', '내 앨범으로 돌아가기');
    const own = AU() && window.JamAuth.isOwner && window.JamAuth.isOwner();
    if (S.err) return B(esc(S.err), S.old && own ? '새 워커를 올리면 적기 · 사진 · 붙여넣기가 켜져요.' : '', own ? 'demo' : 'retry', own ? '예시로 채운 모습 보기' : '다시 불러오기');
    if (S.D && can('edit') && !S.D.ev.length && !S.D.pb.length && !S.D.sv && !S.D.rp) return B(`${S.y}년 앨범은 아직 비어 있어요`, '', 'demo', '예시로 채운 모습 보기');
    if (S.D && own && S.D.pub !== undefined) return S.D.pub ? B('부대원에게 공개 중', '「우연」 부대원은 모두 들어올 수 있어요.', 'pub0', '다시 숨기기') : B('지금은 나만 보임', '다른 사람에게는 앨범 아이콘도 안 보여요.', 'pub1', '부대원에게 공개하기');
    return S.D ? '' : '<p class="a-ldg">사진첩 꺼내는 중.</p>';
  }
  // 끝인사 옆 도트 개구리 (앉은 그림 · 뛴 그림 두 장을 번갈아)
  const FROG = '<svg class="a-frog" viewBox="0 0 14 13" shape-rendering="crispEdges" role="img" aria-label="폴짝폴짝 뛰는 개구리"><g class="f1"><path fill="#1f5a2e" d="M2 2h3v1h-3zM9 2h3v1h-3zM1 3h1v1h-1zM5 3h1v1h-1zM8 3h1v1h-1zM12 3h1v1h-1zM1 4h1v1h-1zM5 4h4v1h-4zM12 4h1v1h-1zM0 5h1v1h-1zM13 5h1v1h-1zM0 6h1v1h-1zM13 6h1v1h-1zM0 7h1v1h-1zM13 7h1v1h-1zM0 8h1v1h-1zM13 8h1v1h-1zM1 9h1v1h-1zM12 9h1v1h-1zM0 10h1v1h-1zM2 10h1v1h-1zM11 10h1v1h-1zM13 10h1v1h-1zM0 11h1v1h-1zM3 11h1v1h-1zM10 11h1v1h-1zM13 11h1v1h-1zM0 12h14v1h-14z"/><path fill="#fff" d="M2 3h2v1h-2zM9 3h2v1h-2zM2 4h2v1h-2zM9 4h2v1h-2z"/><path fill="#1a1a1a" d="M4 3h1v1h-1zM11 3h1v1h-1zM4 4h1v1h-1zM11 4h1v1h-1zM3 7h1v1h-1zM10 7h1v1h-1zM4 8h6v1h-6z"/><path fill="#6ccf5c" d="M1 5h12v1h-12zM1 6h1v1h-1zM3 6h8v1h-8zM12 6h1v1h-1zM1 7h2v1h-2zM4 7h6v1h-6zM11 7h2v1h-2zM1 8h3v1h-3zM10 8h3v1h-3zM2 9h1v1h-1zM11 9h1v1h-1zM1 10h1v1h-1zM12 10h1v1h-1zM1 11h2v1h-2zM11 11h2v1h-2z"/><path fill="#ff9db0" d="M2 6h1v1h-1zM11 6h1v1h-1z"/><path fill="#e9f7b8" d="M3 9h8v1h-8zM3 10h8v1h-8zM4 11h6v1h-6z"/></g><g class="f2"><path fill="#1f5a2e" d="M2 0h3v1h-3zM9 0h3v1h-3zM1 1h1v1h-1zM5 1h1v1h-1zM8 1h1v1h-1zM12 1h1v1h-1zM1 2h1v1h-1zM5 2h4v1h-4zM12 2h1v1h-1zM0 3h1v1h-1zM13 3h1v1h-1zM0 4h1v1h-1zM13 4h1v1h-1zM0 5h1v1h-1zM13 5h1v1h-1zM0 6h1v1h-1zM13 6h1v1h-1zM1 7h1v1h-1zM12 7h1v1h-1zM2 8h1v1h-1zM11 8h1v1h-1zM2 9h1v1h-1zM4 9h6v1h-6zM11 9h1v1h-1zM1 10h1v1h-1zM3 10h1v1h-1zM10 10h1v1h-1zM12 10h1v1h-1zM0 11h1v1h-1zM2 11h1v1h-1zM11 11h1v1h-1zM13 11h1v1h-1zM0 12h2v1h-2zM12 12h2v1h-2z"/><path fill="#fff" d="M2 1h2v1h-2zM9 1h2v1h-2zM2 2h2v1h-2zM9 2h2v1h-2z"/><path fill="#1a1a1a" d="M4 1h1v1h-1zM11 1h1v1h-1zM4 2h1v1h-1zM11 2h1v1h-1zM3 5h1v1h-1zM10 5h1v1h-1zM4 6h6v1h-6z"/><path fill="#6ccf5c" d="M1 3h12v1h-12zM1 4h1v1h-1zM3 4h8v1h-8zM12 4h1v1h-1zM1 5h2v1h-2zM4 5h6v1h-6zM11 5h2v1h-2zM1 6h3v1h-3zM10 6h3v1h-3zM2 7h1v1h-1zM11 7h1v1h-1zM3 8h1v1h-1zM10 8h1v1h-1zM3 9h1v1h-1zM10 9h1v1h-1zM2 10h1v1h-1zM11 10h1v1h-1zM1 11h1v1h-1zM12 11h1v1h-1z"/><path fill="#ff9db0" d="M2 4h1v1h-1zM11 4h1v1h-1z"/><path fill="#e9f7b8" d="M3 7h8v1h-8zM4 8h6v1h-6z"/></g></svg>';
  function draw(keep) {
    if (S.D) S.D.ev.sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0); // 뒤죽박죽 적어도 날짜순
    if (!root) return; const top = host.scrollTop;
    const slO = root.querySelector('.a-sl .sl:not([hidden])'), slT = slO && slO.innerHTML; root.innerHTML = snH() + heroH() + (S.D ? s2H() + s4H() + s1H() : '') + '<footer class="a-end"><p><span>&lt;&lt;우연&gt;&gt; 부대원들</span> <span>한해 너무 고생 많았어요!</span></p><p><span>모두들 고맙고 사랑합니데이</span> <span class="a-hrt" role="img" aria-label="하트">❤️</span> ' + FROG + '</p></footer>';
    if (slO && root.querySelector('.a-sl')) { const q = root.querySelector('.a-sl .sl'); q.innerHTML = slT; q.hidden = false; q.previousElementSibling.setAttribute('aria-expanded', 'true'); snList(); }
    watchPics(root); BK = null; if (S.D) bookMake(); if (keep) host.scrollTop = top; spy(); if (!keep) inkOn(root);
  }
  // 손글씨 글꼴이 다 준비된 뒤에 글을 보여 줌 (기본 글씨로 보였다가 바뀌지 않게 · album-font.js)
  const fontJs = () => window.JamAlbumFont ? Promise.resolve() : new Promise(ok => { const q = document.createElement('script'); q.src = './album-font.js?v=' + VER; q.onload = q.onerror = ok; document.head.appendChild(q); });
  let inkN = 0;
  function inkOn(r) { const n = ++inkN, t = setTimeout(() => { if (n === inkN) r.classList.add('a-wait'); }, n === 1 ? 0 : 60); fontJs().then(() => window.JamAlbumFont && r.isConnected ? window.JamAlbumFont.ready(r, 2500) : 0).catch(() => {}).then(() => { clearTimeout(t); if (n === inkN) { if (r.isConnected && S && S.D) bookMake(); r.classList.remove('a-wait'); } }); }

  /* ---------- 받기 ---------- */
  const blank = () => ({ years: [], ev: [], st: [], pb: [], sv: null, rp: null, can: {} });
  async function load(y, first) {
    S.y = y; S.err = null; S.old = false; S.D = null; S.demo = false; S.who = 0; draw(); const my = S;
    try { const r = await call('GET', '/api/album?y=' + y); if (my !== S || S.y !== y) return; S.D = Object.assign(blank(), r);
      if (first && !r.ev.length && !r.sv && !r.rp && !r.pb.length && r.years.length && r.years[0] !== y) return load(r.years[0]); // 새해 첫날처럼 올해가 비었으면 가장 최근 앨범부터
    } catch (e) { if (my !== S || S.y !== y) return; S.old = e.status === 404; S.D = S.old ? blank() : null; S.err = S.old ? '앨범을 저장할 자리를 준비하고 있어요' : e.status === 401 ? '로그인한 부대원만 볼 수 있어요' : e.message; }
    draw();
  }
  function demo() { const go = () => { S.demo = true; S.keepD = S.D; S.D = JSON.parse(JSON.stringify(window.JAM_ALBUM_DEMO)); S.who = 0; draw(true); };
    if (window.JAM_ALBUM_DEMO) return go(); const s = document.createElement('script'); s.src = './album-demo.js?v=' + VER; s.onload = go; s.onerror = () => window.JamUI && window.JamUI.alert('예시를 못 받았어요'); document.head.appendChild(s); }
  // 6위 밖까지 받는 워커가 아직 안 올라가 있으면 5위까지만 넣는다
  async function saveSv(v) { try { await save('sv', v); } catch (e) { if (e.status !== 400 || !v.aw.some(x => x.r.length > 5)) throw e; await save('sv', { ...v, aw: v.aw.map(x => ({ ...x, r: x.r.slice(0, 5) })) }); } }
  async function save(k, v) { const r = await call('PUT', '/api/album', { y: S.y, k, v }); S.D[k] = r.v; draw(true); }

  /* ---------- 창 ---------- */
  let dlg = null, dlgEsc = null;
  function closeDlg() { if (dlg) { dlg.remove(); dlg = null; removeEventListener('keydown', dlgEsc, true); } }
  function openDlg(html, cls = '') {
    closeDlg(); dlg = document.createElement('div'); dlg.className = 'jal a-dbg ' + cls; dlg.innerHTML = html; document.body.appendChild(dlg);
    dlg.addEventListener('click', ev => { if (ev.target === dlg || ev.target.closest('[data-x]')) closeDlg(); });
    dlgEsc = ev => { if (ev.key === 'Escape' && !document.querySelector('.jui-bg')) { ev.preventDefault(); ev.stopPropagation(); closeDlg(); } }; addEventListener('keydown', dlgEsc, true); return dlg;
  }
  const dHead = t => `<div class="wh"><b>${t}</b><button type="button" class="x" data-x aria-label="닫기"><svg viewBox="0 0 12 12"><path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button></div>`;
  const err = (d, m) => { const e = d.querySelector('.er'); if (e) { e.textContent = m || ''; e.hidden = !m; } };
  const busy = (b, on, t) => { b.disabled = on; if (t) b.textContent = t; };

  // 찍은 때 줄: 사진 · 날짜 · 시각 (비우면 도장이 안 찍힘)
  const ptRows = (P, PT, PW) => P.length ? `<span>찍은 때 <em>사진 오른쪽 아래에 주황색으로 찍혀요</em></span>${P.map(p => `<div class="r" data-pt="${esc(p)}">${pic(p)}<input type="date" value="${(PT[p] || '').slice(0, 10)}" min="2010-01-01" max="2099-12-31" aria-label="찍은 날짜"><input type="time" value="${(PT[p] || '').slice(11)}" aria-label="찍은 시각"><small>${PW[p] || ''}</small></div>`).join('')}` : '';
  const ptIn = (t, PT) => { const r = t.closest('[data-pt]'); if (!r) return; const [d, h] = r.querySelectorAll('input'); PT[r.dataset.pt] = d.value ? d.value + (h.value ? ' ' + h.value : '') : ''; };
  /* 이미 올라온 사진의 찍은 때 채우기: 원본들을 고르면 이 브라우저 안에서 그림을 견줘 짝을 찾고, 날짜만 저장 (사진은 다시 안 올림) */
  const noPt = () => can('ev') && tagOk() ? S.D.ev.flatMap(e => (e.p || []).filter(q => !(e.pt && e.pt[q])).map(q => ({ e: e.id, p: q }))) : [];
  const SG = 40, sigOf = im => { const c = document.createElement('canvas'); c.width = c.height = SG; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#fff'; g.fillRect(0, 0, SG, SG); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, SG, SG); return { a: im.width / im.height, d: g.getImageData(0, 0, SG, SG).data }; };
  const sigGap = (x, y) => { if (Math.abs(x.a / y.a - 1) > .02) return 99; let n = 0; for (let i = 0; i < x.d.length; i += 4) n += Math.abs(x.d[i] - y.d[i]) + Math.abs(x.d[i + 1] - y.d[i + 1]) + Math.abs(x.d[i + 2] - y.d[i + 2]); return n / (SG * SG * 3); };
  const bmpOf = async (b, o) => { let im = await createImageBitmap(b, o); const k = 320 / Math.max(im.width, im.height); if (k < .5) { const s = await createImageBitmap(im, { resizeWidth: Math.max(1, Math.round(im.width * k)), resizeHeight: Math.max(1, Math.round(im.height * k)), resizeQuality: 'high' }), a = im.width / im.height; im.close(); return { im: s, a }; } return { im, a: im.width / im.height }; };
  const sigBlob = async (b, o) => { const r = await bmpOf(b, o), q = sigOf(r.im); q.a = r.a; r.im.close(); return q; };
  function ptDlg() {
    const L = noPt(), PT = {}, PW = {}, best = {}, my = S; let sg = null, run = false, seen = 0;
    const d = openDlg(`<div class="a-dlg" role="dialog" aria-modal="true" aria-label="사진 날짜 채우기">${dHead('사진 날짜 채우기')}
      <p class="hp">날짜가 안 찍힌 사진이 ${L.length}장 있어요. 가지고 있는 <b>원본 사진을 한꺼번에</b> 골라 주세요. 올라와 있는 사진과 알아서 짝을 맞추고 찍은 날짜만 채워요. 다른 사진이 섞여 있어도 되고, 사진이 다시 올라가지는 않아요.</p>
      <div class="wf"><div class="wd"></div><div class="a-pt"></div></div>
      <p class="er" hidden></p><div class="wb"><small class="pg"></small><button type="button" class="a-ab" data-x>취소</button><button type="button" class="a-ab pri" data-save disabled>저장</button></div></div>`);
    const zone = d.querySelector('.wd'), pg = d.querySelector('.pg'), hit = () => L.filter(q => best[q.p]), ok = () => { d.querySelector('[data-save]').disabled = run || !hit().some(q => PT[q.p]); };
    const dz = () => { zone.innerHTML = `<label class="dz"><input type="file" accept="image/*" multiple hidden${run ? ' disabled' : ''}>${run ? '짝을 맞추는 중이에요…' : seen ? '원본 더 고르기' : '끌어다 놓거나 눌러서 고르세요'}</label>`; ok(); };
    const rows = () => { const z = d.querySelector('.a-pt'); z.innerHTML = ptRows(hit().map(q => q.p), PT, PW); z.querySelectorAll('img[data-ph]').forEach(fillPic); };
    const add = async fs => {
      const F = [...fs].filter(f => /^image\//.test(f.type)); if (run || !F.length) return; run = true; err(d); dz();
      try { if (!sg) { pg.textContent = '올라온 사진을 읽는 중'; const T = [...L]; sg = new Map(); await Promise.all([0, 1, 2, 3].map(async () => { for (let q; (q = T.shift());) try { sg.set(q.p, await sigBlob(await (await fetch(await loadPic(q.p))).blob())); } catch (e) {} })); } } catch (e) {}
      let i = 0; const Q = [...F]; await Promise.all([0, 1].map(async () => { for (let f; (f = Q.shift());) { if (S !== my || !d.isConnected) return;
        try { const g = await sigBlob(f, { imageOrientation: 'from-image' }); let b = null, bg = 7; sg.forEach((v, p) => { const x = sigGap(v, g); if (x < bg) { bg = x; b = p; } }); // 7 = 같은 그림으로 볼 수 있는 차이
          if (b) { const o = best[b], s = await shotAt(f); if (!o || bg < o.g - .4 || (bg < o.g + .4 && !o.t && s.t)) { best[b] = { g: bg, t: s.t }; PT[b] = s.t; PW[b] = s.w; } else if (o.t && s.t && s.t.slice(0, 10) !== o.t.slice(0, 10) && bg < o.g + .4) PW[b] = '거의 같은 사진이 또 있어요. 날짜를 확인해 주세요'; } } catch (e) {}
        pg.textContent = `${++i} / ${F.length}장 견줘 봄`; } }));
      if (!d.isConnected) return; run = false; seen += F.length; const n = hit().length, t = hit().filter(q => PT[q.p]).length; pg.textContent = `${L.length}장 가운데 ${t}장 날짜 찾음`; if (!n) err(d, '고른 사진 가운데 올라와 있는 사진과 같은 것이 없어요'); else if (t < n) err(d, `짝은 찾았는데 날짜가 없는 사진이 ${n - t}장 있어요. 직접 적어 주세요`); rows(); dz(); };
    dz(); d.addEventListener('change', ev => { if (ev.target.type === 'file') add(ev.target.files); }); d.addEventListener('input', ev => { ptIn(ev.target, PT); ok(); });
    d.addEventListener('dragover', ev => { ev.preventDefault(); zone.classList.add('ov'); }); d.addEventListener('dragleave', () => zone.classList.remove('ov')); d.addEventListener('drop', ev => { ev.preventDefault(); zone.classList.remove('ov'); add(ev.dataTransfer.files); });
    d.addEventListener('click', async ev => { const b = ev.target.closest('[data-save]'); if (!b) return; busy(b, true, '저장 중'); const G = [...new Set(hit().filter(q => PT[q.p]).map(q => q.e))];
      try { for (const id of G) { const e = S.D.ev.find(x => x.id === id); if (!e) continue; const pt = { ...(e.pt || {}) }; (e.p || []).forEach(q => { if (best[q] && PT[q] && !pt[q]) pt[q] = PT[q]; }); S.D.ev = (await call('POST', '/api/album/ev', { y: S.y, e: { ...e, pt } })).ev; } closeDlg(); draw(true); }
      catch (x) { busy(b, false, '저장'); err(d, x.message); } });
  }
  function evDlg(e0) {
    const e = e0 || { d: S.y === +kst().slice(0, 4) ? kst() : `${S.y}-12-24`, t: '', x: '', k: '행사', n: '', p: [] }; let P = [...(e.p || [])], K = e.k, up = 0, SM = e.s ? 1 : 0, M = new Set(e.m || []), edM = false; const T = tagOk(), PT = { ...(e.pt || {}) }, PW = {};
    const d = openDlg(`<div class="a-dlg" role="dialog" aria-modal="true" aria-label="행사 적기">${dHead(e0 ? '적어 둔 행사 고치기' : '행사 적기')}
      <div class="wg"><label class="wf"><span>날짜<em data-ad></em></span><input type="date" name="d" value="${esc(e.d)}" min="2013-08-27" max="2100-12-31"></label><label class="wf"><span>제목<em data-c="t"></em></span><input name="t" maxlength="24" value="${esc(e.t)}" placeholder="예: 벚꽃 소풍"></label></div>
      <label class="wf"><span>한 줄 내용<em data-c="x"></em></span><input name="x" maxlength="60" value="${esc(e.x)}" placeholder="어떤 날이었는지 한 줄로 적어 주세요"></label>
      <div class="wf"><span>종류</span><div class="wt">${Object.keys(TAGS).map(t => `<button type="button" class="a-tg" data-k="${t}" aria-pressed="${t === K}">${t}</button>`).join('')}</div></div>
      ${T ? `<div class="wf"><button type="button" class="a-ckb" role="checkbox" data-sm aria-checked="${!!SM}"><i></i><b>소소한 일상이에요</b><em>「굵직굵직한 일만 볼래요」에서는 안 보여요</em></button></div><div class="wf"><span>함께한 멤버 <em>안 골라도 돼요</em></span><div class="a-mt"></div></div>` : can('edit') ? '<p class="hp">소소한 일상 표시와 멤버 태그는 계정 서버(워커)를 새로 올리면 켜져요.</p>' : ''}
      <label class="wf"><span>도장 <em>안 적어도 돼요</em></span><input name="n" maxlength="12" value="${esc(e.n || '')}" placeholder="예: 3 → 4척 · 47번째 도전"></label>
      <div class="wf"><span>사진 붙이기<em class="pc"></em></span><div class="wd"></div><div class="a-pt"></div></div>
      <p class="er" hidden></p><div class="wb"><small>저장하면 날짜 순서에 맞춰 붙어요</small><button type="button" class="a-ab" data-x>취소</button><button type="button" class="a-ab pri" data-save>저장</button></div></div>`);
    const zone = d.querySelector('.wd'), cnt = () => ['t', 'x'].forEach(k => { d.querySelector(`[data-c="${k}"]`).textContent = `${d.querySelector(`[name="${k}"]`).value.length} / ${k === 't' ? 24 : 60}`; });
    const dp = () => { d.querySelector('.pc').textContent = `${P.length} / 3장`; zone.innerHTML = P.map(p => `<div class="th">${pic(p)}<button type="button" data-rm="${esc(p)}" aria-label="사진 빼기">×</button></div>`).join('') + (P.length < 3 ? `<label class="dz"><input type="file" accept="image/*" multiple hidden>${up ? '사진을 붙이는 중이에요…' : '끌어다 놓거나 눌러서 고르세요'}</label>` : ''); if (T) d.querySelector('.a-pt').innerHTML = ptRows(P, PT, PW); d.querySelectorAll('.wd img[data-ph],.a-pt img[data-ph]').forEach(fillPic); };
    // 새로 적을 때: 붙인 사진 가운데 가장 이른 날로 행사 날짜를 채움 (날짜를 직접 고르면 그때부터는 안 건드림)
    let dT = !!e0; const autoD = () => { if (dT) return; const t = P.map(p => (PT[p] || '').slice(0, 10)).filter(Boolean).sort()[0]; d.querySelector('[name="d"]').value = t || e.d; d.querySelector('[data-ad]').textContent = t ? '사진 찍은 날' : ''; };
    const add = async fs => { err(d); for (const f of [...fs].filter(f => /^image\//.test(f.type))) { if (P.length >= 3) break; up++; dp(); try { const id = await upload(f), s = SHOT.get(id); P.push(id); PT[id] = s.t; PW[id] = s.w; autoD(); } catch (x) { err(d, x.message); } up--; dp(); } };
    const mt = () => { const z = d.querySelector('.a-mt'); if (!z) return; const L = [...new Set([...S.D.mb, ...M])];
      z.innerHTML = edM || (!L.length && can('edit')) ? `<div class="me"><input name="mb" maxlength="400" value="${esc(S.D.mb.join(' '))}" placeholder="이름을 띄어쓰기로 나눠 적어 주세요" aria-label="멤버 이름들"><button type="button" class="a-ab pri" data-mbs>명단 저장</button></div>` : L.length ? `<button type="button" class="a-tg" data-all aria-pressed="${L.every(n => M.has(n))}">모두</button>${L.map(n => `<button type="button" class="a-tg" data-mt="${esc(n)}" aria-pressed="${M.has(n)}">${esc(n)}</button>`).join('')}${can('edit') ? '<button type="button" class="lk" data-mbe>명단 고치기</button>' : ''}` : '<em>아직 멤버 명단이 없어요</em>'; };
    cnt(); dp(); mt(); d.addEventListener('input', ev => { if (ev.target.name) cnt(); if (ev.target.name === 'd') { dT = true; d.querySelector('[data-ad]').textContent = ''; } ptIn(ev.target, PT); autoD(); }); d.addEventListener('change', ev => { if (ev.target.type === 'file') add(ev.target.files); });
    d.addEventListener('dragover', ev => { ev.preventDefault(); zone.classList.add('ov'); }); d.addEventListener('dragleave', () => zone.classList.remove('ov')); d.addEventListener('drop', ev => { ev.preventDefault(); zone.classList.remove('ov'); add(ev.dataTransfer.files); });
    d.addEventListener('paste', ev => { if (ev.clipboardData.files.length) { ev.preventDefault(); add(ev.clipboardData.files); } });
    d.addEventListener('click', async ev => {
      const t = ev.target.closest('button'); if (!t) return;
      if (t.dataset.k) { K = t.dataset.k; d.querySelectorAll('[data-k]').forEach(b => b.setAttribute('aria-pressed', b === t)); }
      if (t.dataset.rm) { P = P.filter(p => p !== t.dataset.rm); dp(); autoD(); }
      if ('sm' in t.dataset) { SM = SM ? 0 : 1; t.setAttribute('aria-checked', !!SM); }
      if (t.dataset.mt) { const n = t.dataset.mt; if (!M.delete(n)) M.add(n); mt(); } if ('all' in t.dataset) { const L = [...new Set([...S.D.mb, ...M])], on = L.every(n => M.has(n)); M = new Set(on ? [] : L); mt(); } if ('mbe' in t.dataset) { edM = true; mt(); d.querySelector('[name="mb"]').focus(); }
      if ('mbs' in t.dataset) { const L = [...new Set(d.querySelector('[name="mb"]').value.split(/[\s,·]+/).filter(Boolean))]; if (L.length > 30) return err(d, '멤버는 30명까지 적을 수 있어요'); busy(t, true, '저장 중'); try { S.D.mb = (await call('PUT', '/api/album', { y: S.y, k: 'mb', v: L })).v; edM = false; err(d); mt(); } catch (x) { busy(t, false, '명단 저장'); err(d, x.message); } return; }
      if ('save' in t.dataset) { const g = k => d.querySelector(`[name="${k}"]`).value.trim(); if (up) return err(d, '사진이 다 올라간 뒤에 저장해 주세요'); if (!g('d')) return err(d, '날짜를 골라 주세요'); if (!g('t')) return err(d, '제목을 적어 주세요'); busy(t, true, '저장 중');
        try { const r = await call('POST', '/api/album/ev', { y: S.y, e: { id: e.id || '', d: g('d'), t: g('t'), x: g('x'), n: g('n'), k: K, p: P, ...(T ? { s: SM, m: [...M], pt: PT } : {}) } }); closeDlg(); if (r.y !== S.y) return load(r.y); S.D.ev = r.ev; if (!evs().some(x => x.id === r.e.id)) { S.big = false; S.mem = ''; } draw(true); const el = [...root.querySelectorAll('.a-fr')].find(x => x.dataset.id === r.e.id); if (el) { el.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' }); el.classList.add('new'); } }
        catch (x) { busy(t, false, '저장'); err(d, x.message); } }
    });
    if (matchMedia('(hover:hover)').matches) d.querySelector('[name="t"]').focus();
  }
  /* 사진 다루기: 모서리를 끌면 그 사진 크기 · 사진을 끌면 액자 안 위치 · − ＋ 로 확대. 잠깐 뒤에 모아서 저장 */
  const fq = new Map(); let zClick = 0;
  function fPaint(id) { // 벽을 다시 줄 맞춤 (보던 자리는 그대로)
    const at = () => { const x = [...root.querySelectorAll('.a-fr')].find(q => q.dataset.id === id); return x ? x.getBoundingClientRect().top : null; }, w = root.querySelector('.a-wl'), a = at();
    w.innerHTML = wallH(); w.classList.remove('sw'); watchPics(w); const b = at(); if (a !== null && b !== null) host.scrollTop += b - a;
  }
  function fSave(id, now) {
    const o = fq.get(id) || { y: S.y, f: null }; clearTimeout(o.t); o.f = (S.D.ev.find(x => x.id === id) || {}).f || null; fq.set(id, o);
    const go = async () => { fq.delete(id); const my = S; try { const r = await call('POST', '/api/album/evz', { y: o.y, id, f: o.f }); if (S === my && S.D && S.y === o.y && !fq.size && !root.querySelector('.rzing')) S.D.ev = r.ev; } catch (x) { if (S === my) { window.JamUI.alert(x.message || '사진 크기를 저장하지 못했어요'); load(o.y); } } };
    o.go = go; if (now) return go(); o.t = setTimeout(go, 500);
  }
  const fFlush = () => { for (const o of [...fq.values()]) { clearTimeout(o.t); o.go(); } };
  function zDrag(ev) {
    const im = ev.target.closest && ev.target.closest('.im.mv'); if (!im || ev.button || ev.pointerType === 'touch' || ev.target.closest('.a-zm')) return;
    const rs = !!ev.target.closest('.a-rz'), c = im.closest('.a-fr'), wl = c.closest('.a-wl'), id = c.dataset.id, e = S.D.ev.find(x => x.id === id), q = im.dataset.lb, img = im.querySelector('img'); if (!e) return; ev.preventDefault();
    const W = wl.getBoundingClientRect().width, k = W / wl.offsetWidth, x0 = ev.clientX, y0 = ev.clientY, F = JSON.parse(JSON.stringify(e.f || {})), max = Math.floor(1000 * (wl.offsetWidth - PAD) / wl.offsetWidth); let on = false, f, w0, h0, rx = 0, ry = 0;
    const start = () => {
      on = true; c.classList.add('rz'); wl.classList.add('rzing'); im.classList.add('on'); for (const p of e.p) F[p] = [...fOf({ f: F }, p)]; f = F[q];
      if (!rs) { const fw = im.clientWidth, fh = im.clientHeight, s = Math.max(fw / (img.naturalWidth || fw), fh / (img.naturalHeight || fh)) * f[4] / 100; rx = ((img.naturalWidth || fw) * s - fw) * k; ry = ((img.naturalHeight || fh) * s - fh) * k; w0 = f[2]; h0 = f[3]; return; }
      // 처음 바꾸는 카드면 지금 보이는 크기를 사진마다 적어 두고 시작
      const I = [...c.querySelectorAll('.im')].map(x => [x, x.offsetWidth, x.offsetHeight]), n = v => Math.round(v * k / W * 1000);
      let after = false; for (const o of c.parentElement.children) { if (o === c) { after = true; continue; } o.style.flex = after ? '1 1 160px' : `0 0 ${o.offsetWidth - .5}px`; }
      for (const [x, a, b] of I) { const g = F[x.dataset.lb]; g[0] = Math.max(60, Math.min(max, n(a))); g[1] = Math.max(60, Math.min(900, n(b))); x.style.setProperty('--w', g[0]); x.style.setProperty('--h', g[1]); }
      c.classList.remove('z'); c.classList.add('fz'); w0 = f[0]; h0 = f[1];
    };
    const go = m => {
      const dx = m.clientX - x0, dy = m.clientY - y0; if (!on) { if (Math.abs(dx) + Math.abs(dy) < 5) return; start(); }
      if (rs) { f[0] = Math.round(Math.max(60, Math.min(max, w0 + dx / W * 1000))); f[1] = Math.round(Math.max(60, Math.min(900, h0 + dy / W * 1000))); im.style.setProperty('--w', f[0]); im.style.setProperty('--h', f[1]); const l = fLay({ p: e.p, f: F }, wl.offsetWidth), mt = c.style.marginTop; for (const t of l.css.split(';')) { const i = t.indexOf(':'); c.style.setProperty(t.slice(0, i), t.slice(i + 1)); } c.style.marginTop = mt; }
      else { const at = (v, d, r) => r > 1 ? Math.round(Math.max(0, Math.min(100, v - d / r * 100)) * 10) / 10 : v; f[2] = at(w0, dx, rx); f[3] = at(h0, dy, ry); img.style.cssText = imSt(f); }
    };
    const end = m => { removeEventListener('pointermove', go); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); if (!on) return; zClick = performance.now(); if (!root || !S.D) return; wl.classList.remove('rzing'); c.classList.remove('rz'); im.classList.remove('on');
      const e1 = S.D.ev.find(x => x.id === id); if (!e1 || m.type !== 'pointerup') return fPaint(id); e1.f = F; if (rs) { delete e1.z; fPaint(id); } fSave(id); };
    addEventListener('pointermove', go); addEventListener('pointerup', end); addEventListener('pointercancel', end);
  }
  function zZoom(b) {
    const im = b.closest('.im'), id = b.closest('.a-fr').dataset.id, e = S.D.ev.find(x => x.id === id); if (!e) return; const f = [...fOf(e, im.dataset.lb)]; f[4] = Math.max(100, Math.min(400, Math.round(f[4] * (b.dataset.zm > 0 ? 1.15 : 1 / 1.15)))); if (f[4] < 106) f[4] = 100;
    e.f = { ...(e.f || {}), [im.dataset.lb]: f }; im.querySelector('img').style.cssText = imSt(f); fSave(id);
  }
  function evMenu(btn) {
    const e = S.D.ev.find(x => x.id === btn.dataset.ev), old = root.querySelector('.a-mm'); if (old) { old.remove(); if (old.dataset.id === e.id) return; }
    const m = document.createElement('div'); m.className = 'a-mm'; m.dataset.id = e.id; m.innerHTML = '<button type="button" data-ed>고치기</button>' + ((e.f || zOf(e)) && zoOk() ? '<button type="button" data-zr>사진 처음대로</button>' : '') + '<button type="button" class="del" data-del>지우기</button>'; btn.after(m);
    m.addEventListener('click', async ev => { ev.stopPropagation(); m.remove(); if ('ed' in ev.target.dataset) return evDlg(e); if ('zr' in ev.target.dataset) { delete e.f; delete e.z; fPaint(e.id); return fSave(e.id, true); } if ('del' in ev.target.dataset) { if (!await window.JamUI.confirm(`「${e.t}」을 연표에서 지울까요?\n붙인 사진도 같이 지워져요.`, { ok: '지우기', danger: true })) return; try { S.D.ev = (await call('POST', '/api/album/evdel', { y: S.y, id: e.id })).ev; draw(true); } catch (x) { window.JamUI.alert(x.message); } } });
  }
  function stDlg() {
    const A = stats(), O = S.D.st, d = openDlg(`<div class="a-dlg" role="dialog" aria-modal="true" aria-label="숫자 적기">${dHead('숫자 네 장 적기')}<p class="hp">숫자 칸을 비우면 연표에서 자동으로 세요.</p>${A.map((a, i) => { const s = O[i] || {}; return `<div class="a-srw" data-i="${i}"><input name="t" maxlength="14" value="${esc(s.t || a.t)}" aria-label="이름"><input name="n" maxlength="8" value="${esc(s.n || '')}" placeholder="자동" aria-label="숫자"><input name="u" maxlength="4" value="${esc(s.u || a.u)}" aria-label="단위"><input name="d" maxlength="40" value="${esc(s.d || '')}" placeholder="한 줄 설명" aria-label="설명"></div>`; }).join('')}<p class="er" hidden></p><div class="wb"><small></small><button type="button" class="a-ab" data-x>취소</button><button type="button" class="a-ab pri" data-save>저장</button></div></div>`);
    d.querySelector('[data-save]').addEventListener('click', async ev => { const b = ev.target; busy(b, true, '저장 중'); try { await save('st', [...d.querySelectorAll('.a-srw')].map(r => { const g = k => r.querySelector(`[name="${k}"]`).value.trim(); return { t: g('t'), n: g('n'), u: g('u'), d: g('d') }; })); closeDlg(); } catch (x) { busy(b, false, '저장'); err(d, x.message); } });
  }

  /* 시트 탭 통째로 붙여넣기 → 필요한 칸만 읽어 집계 (다른 칸은 이 브라우저 밖으로 안 나감) */
  function tsv(t) { const R = []; let r = [], c = '', q = false; t = t.replace(/\r\n?/g, '\n'); for (let i = 0; i < t.length; i++) { const h = t[i]; if (q) { if (h === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += h; } else if (h === '"' && c === '') q = true; else if (h === '\t') { r.push(c); c = ''; } else if (h === '\n') { r.push(c); R.push(r); r = []; c = ''; } else c += h; } if (c || r.length) { r.push(c); R.push(r); } return R.filter(x => x.some(y => y.trim())); }
  function readSheet(text) {
    const R = tsv(text), hi = R.findIndex(r => r.some(c => c.trim() === '질문') || r.some(c => c.trim() === '받는 사람')); if (hi < 0) throw new Error('제목 줄(질문 · 받는 사람)을 못 찾았어요. 시트 탭 전체를 복사해 주세요.');
    const H = R[hi].map(c => c.trim()), B = R.slice(hi + 1), at = n => H.indexOf(n); if (H.some(h => /전화|전번|휴대폰|편의점|주소/.test(h))) throw new Error('주소 · 전화번호가 있는 시트는 넣을 수 없어요.');
    let drop = 0; const g = (r, i) => (r[i] || '').trim(), ok = t => { if (PHONE.test(t)) { drop++; return false; } return true; }, who = at('제출 시각') < 0 ? 0 : new Set(B.map(r => g(r, at('제출 시각'))).filter(Boolean)).size;
    if (at('받는 사람') >= 0 && at('메시지') >= 0) { const M = new Map(); B.forEach(r => { const to = g(r, at('받는 사람')), m = g(r, at('메시지')); if (!to || !m || !ok(m)) return; if (!M.has(to)) M.set(to, []); M.get(to).push(m); }); return { k: 'rp', drop, who, v: [...M].map(([to, m]) => ({ to, m })).sort((a, b) => a.to.localeCompare(b.to, 'ko')) }; }
    const Q = new Map(), add = (r, f) => { const q = g(r, at('질문')); if (!q) return; const no = +g(r, at('번호')) || 999; if (!Q.has(q)) Q.set(q, { q, no, x: f() }); return Q.get(q).x; };
    if (at('선택') >= 0) { B.forEach(r => { const w = g(r, at('선택')); if (!w) return; const m = add(r, () => new Map()); if (!m) return; if (!m.has(w)) m.set(w, { w, v: 0, c: [] }); const e = m.get(w); e.v++; const c = at('코멘트') < 0 ? '' : g(r, at('코멘트')); if (c && ok(c)) e.c.push(c); });
      return { k: 'aw', drop, who, v: [...Q.values()].sort((a, b) => a.no - b.no).map(x => ({ q: x.q, r: [...x.x.values()].sort((a, b) => b.v - a.v).slice(0, 12) })) }; }
    if (at('답변') >= 0) { B.forEach(r => { const a = g(r, at('답변')); if (!a || !ok(a)) return; const L = add(r, () => []); if (L) L.push(a); }); return { k: 'lk', drop, who, v: [...Q.values()].sort((a, b) => a.no - b.no).map(x => ({ q: x.q, a: x.x })) }; }
    throw new Error('「선택」이나 「답변」 칸을 못 찾았어요.');
  }
  function pasteDlg(rp) {
    const d = openDlg(`<div class="a-dlg" role="dialog" aria-modal="true" aria-label="시트 붙여넣기">${dHead(rp ? '롤링페이퍼 붙여넣기' : '앙케이트 붙여넣기')}<ol class="stp">${rp ? '<li>시트에서 <b>롤링페이퍼</b> 탭을 열어요.</li>' : '<li>시트에서 <b>사랑의작대기</b> 탭을 열어요. (올해돌아보기 탭은 그다음에 한 번 더)</li>'}<li><b>Ctrl+A</b> 로 전부 고르고 <b>Ctrl+C</b> 로 복사해요.</li><li>아래 칸을 누르고 <b>Ctrl+V</b> 로 붙여넣어요. 저절로 집계돼요.</li></ol>
      <textarea class="ta" rows="4" placeholder="여기에 붙여넣기" aria-label="시트 내용"></textarea><div class="pv" hidden></div><p class="hp">나중에 답변이 더 들어오면 다시 붙여넣으면 돼요. 새로 붙인 것으로 바뀌어요.<br>저장하면 <b>앨범을 볼 수 있는 계정 모두</b>에게 보여요. 관리 화면의 권한 표에서 좁힐 수 있어요.</p>
      <p class="er" hidden></p><div class="wb"><label class="a-ab a-file">파일로 한 번에 넣기<input type="file" accept=".json,application/json" hidden></label><button type="button" class="a-ab" data-x>취소</button><button type="button" class="a-ab pri" data-save disabled>저장</button></div></div>`);
    d.querySelector('.a-file input').addEventListener('change', async ev => { const f = ev.target.files[0]; ev.target.value = ''; if (!f) return; err(d);
      try { let j; try { j = JSON.parse(await f.text()); } catch (e) { j = null; } if (!j || j.album !== 1 || !(j.sv || j.rp)) throw new Error('앨범용 파일이 아니에요.'); if (j.y !== S.y) throw new Error(`${j.y}년 파일이에요. ${j.y}년 앨범을 열고 넣어 주세요.`);
        const has = S.D.sv && ((S.D.sv.aw || []).length || (S.D.sv.lk || []).length) || (S.D.rp || []).length, n = (j.rp || []).reduce((a, x) => a + x.m.length, 0);
        if (!await window.JamUI.confirm(`앙케이트 ${((j.sv || {}).aw || []).length}문항, 한마디 모음 ${((j.sv || {}).lk || []).length}문항, 쪽지 ${n}장을 넣을까요?${has ? '\n지금 들어 있는 앙케이트와 쪽지는 새 것으로 바뀌어요.' : ''}`, { ok: '넣기' })) return;
        if (j.sv) await saveSv(j.sv); if (j.rp) await save('rp', j.rp); closeDlg(); } catch (e) { err(d, e.message); } });
    const ta = d.querySelector('.ta'), pv = d.querySelector('.pv'), b = d.querySelector('[data-save]'); let X = null; ta.focus();
    ta.addEventListener('input', () => { X = null; b.disabled = true; pv.hidden = true; err(d); if (!ta.value.trim()) return; try { X = readSheet(ta.value); if (rp !== (X.k === 'rp')) { const m = rp ? '이건 앙케이트 시트예요. 롤링페이퍼 탭을 복사해 주세요.' : '이건 롤링페이퍼 시트예요. 앙케이트 탭을 복사해 주세요.'; X = null; throw new Error(m); } if (!X.v.length) { X = null; throw new Error('읽을 내용이 없어요.'); }
      pv.hidden = false; pv.innerHTML = `<b>${X.k === 'rp' ? `롤링페이퍼 · 받는 분 ${X.v.length}명 · 쪽지 ${X.v.reduce((a, x) => a + x.m.length, 0)}장` : X.k === 'aw' ? `사랑의 작대기 · ${X.v.length}문항` : `한마디 모음 · ${X.v.length}문항`}${X.who ? ` · ${X.who}명 참여` : ''}</b>${X.drop ? `<span>전화번호처럼 보이는 글 ${X.drop}개는 뺐어요</span>` : ''}`; b.disabled = false; } catch (e) { err(d, e.message); } });
    b.addEventListener('click', async () => { busy(b, true, '저장 중'); try { if (X.k === 'rp') await save('rp', X.v); else { const o = S.D.sv || {}, hid = new Set([...(o.aw || []), ...(o.lk || [])].filter(x => x.h).map(x => x.q)); X.v.forEach(x => { if (hid.has(x.q)) x.h = 1; }); await saveSv({ n: Math.max(X.who, 0) || o.n || 0, aw: X.k === 'aw' ? X.v : o.aw || [], lk: X.k === 'lk' ? X.v : o.lk || [] }); } closeDlg(); } catch (e) { busy(b, false, '저장'); err(d, e.message); } });
  }
  function awDlg(i) {
    const a = S.D.sv.aw[i], d = openDlg(`<div class="a-dlg" role="dialog" aria-modal="true" aria-label="${esc(a.q)}">${dHead(esc(a.q))}${a.r.map((e, k) => `<div class="rk"><span class="a-pill">${1 + a.r.findIndex(x => x.v === e.v)}위</span><b>${esc(e.w)}</b><em>${e.v}표</em></div>${e.c.length || e.s || e.sn ? `<div class="cs">${e.c.map((c, j) => `<p>${br(c)}${can('edit') ? `<button type="button" data-cx="${k}.${j}" aria-label="이 코멘트 빼기">×</button>${S.D.pc ? `<button type="button" class="pb" data-pc="${k}.${j}">${esc(e.w)}만 보기</button>` : ''}` : ''}</p>`).join('')}${(e.s || []).map(c => `<p>${br(c)}</p>`).join('')}${e.sn ? `<p class="pv2">${e.sx ? `${esc(e.w)} 닉네임으로 가입한 사람이 없어서 지금은 아무도 못 봐요` : `${esc(e.w)}만 볼 수 있는 의견 ${e.sn}개`}<button type="button" class="pb" data-pc="${k}">모두 보기로 바꾸기</button></p>` : ''}</div>` : ''}`).join('')}</div>`);
    d.addEventListener('click', async ev => { const b = ev.target.closest('[data-pc]'); if (!b) return; const [k, j] = b.dataset.pc.split('.').map(Number), e = a.r[k], on = j !== undefined && !isNaN(j); if (!on && !await window.JamUI.confirm(`${e.w}만 보던 의견을 모두에게 보일까요?`, { ok: '모두 보기' })) return; b.disabled = true; try { S.D.sv = (await call('POST', '/api/album/pvc', { y: S.y, q: a.q, w: e.w, c: on ? e.c[j] : '', v: on ? 1 : 0 })).v; draw(true); awDlg(i); } catch (x) { b.disabled = false; window.JamUI.alert(x.message); } });
    d.addEventListener('click', async ev => { const b = ev.target.closest('[data-cx]'); if (!b) return; if (!await window.JamUI.confirm('이 코멘트를 뺄까요?', { ok: '빼기', danger: true })) return; const [k, j] = b.dataset.cx.split('.').map(Number), v = JSON.parse(JSON.stringify(S.D.sv)); v.aw[i].r[k].c.splice(j, 1); try { await save('sv', v); awDlg(i); } catch (e) { window.JamUI.alert(e.message); } });
  }
  async function pubGo(v) {
    if (!await window.JamUI.confirm(v ? '「우연」 부대원 모두에게 앨범을 열까요?\n아직 안 연 상의 이름은 그대로 가려져 있어요.' : '앨범을 다시 나만 보이게 할까요?', { ok: v ? '공개하기' : '숨기기' })) return;
    try { const r = await call('POST', '/api/album/pub', { v }); S.D.pub = r.pub; const b = root.querySelector('#jal-s0 .a-bar'); if (b) b.outerHTML = barH(); } catch (e) { window.JamUI.alert(e.message); }
  }
  /* 단톡방 상 · 공대 상 · 공대 전체 기록 넣기: 파일을 고르면 칸이 채워지고, 고친 뒤 저장 */
  function awsDlg() {
    let A = JSON.parse(JSON.stringify(S.D.aw || { t: [], r: [], s: [] }));
    const row = (p, x, i) => `<div class="a-awr" data-p="${p}" data-i="${i}"><input name="q" maxlength="40" value="${esc(x.q)}" aria-label="상 이름"><input name="w" maxlength="24" value="${esc(x.w || '')}" placeholder="받는 사람" aria-label="받는 사람"><input name="n" maxlength="60" value="${esc(x.n || '')}" placeholder="기록" aria-label="기록"><input name="c" maxlength="120" value="${esc(x.c || '')}" placeholder="한마디" aria-label="한마디"></div>`;
    const list = () => `${A.s && A.s.length ? `<h5>우리 공대 전체 기록</h5><div class="a-aws">${A.s.map((x, i) => `<label data-s="${i}"><span>${esc(x.t)}</span><input maxlength="16" value="${esc(x.v)}" aria-label="${esc(x.t)}"><em>${esc(x.u || '')}</em></label>`).join('')}</div>` : ''}${[['t', '단톡방 상'], ['r', '우연공대 상 (1 · 2 · 3위)']].map(([p, t]) => A[p].length ? `<h5>${t}</h5>${A[p].map((x, i) => p === 'r' && !'123'.includes(x.k || 'x') ? '' : row(p, x, i)).join('')}` : '').join('')}` || '<p class="hp">먼저 아래 <b>파일로 넣기</b>를 눌러 받은 파일을 골라요.</p>';
    const d = openDlg(`<div class="a-dlg w-dl" role="dialog" aria-modal="true" aria-label="상 넣기">${dHead('상 넣기')}<p class="hp">받는 사람을 비우면 그 상은 빠져요. 저장해도 열기 전에는 이름이 안 보여요.</p><div class="ls">${list()}</div><p class="er" hidden></p><div class="wb"><label class="a-ab a-file">파일로 넣기<input type="file" accept=".json,application/json" hidden></label><button type="button" class="a-ab" data-x>취소</button><button type="button" class="a-ab pri" data-save>저장</button></div></div>`);
    d.querySelector('.a-file input').addEventListener('change', async ev => { const f = ev.target.files[0]; ev.target.value = ''; if (!f) return; err(d); let j = null; try { j = JSON.parse(await f.text()); } catch (e) {} if (!j || j.album !== 1 || !j.aw || !Array.isArray(j.aw.t) || !Array.isArray(j.aw.r)) return err(d, '상이 든 앨범 파일이 아니에요.'); if (j.y !== S.y) return err(d, `${j.y}년 파일이에요. ${j.y}년 앨범을 열고 넣어 주세요.`); A = { s: [], ...j.aw }; d.querySelector('.ls').innerHTML = list(); });
    d.addEventListener('input', ev => { const e = ev.target, r = e.closest('.a-awr'), l = e.closest('[data-s]'); if (r) A[r.dataset.p][+r.dataset.i][e.name] = e.value.trim(); else if (l) A.s[+l.dataset.s].v = e.value.trim(); });
    d.querySelector('[data-save]').addEventListener('click', async ev => { const b = ev.target; busy(b, true, '저장 중'); try { await save('aw', { t: A.t.filter(x => x.q && x.w), r: A.r.filter(x => x.q && x.w), s: (A.s || []).filter(x => x.v) }); closeDlg(); } catch (x) { busy(b, false, '저장'); err(d, x.message); } });
  }
  const picUrl = p => /^(art|x):/.test(p) ? Promise.resolve(`./assets/raids/${ART[p.split(':')[1]]}.webp`) : loadPic(p);
  /* 종이 한 장이 말려 넘어가는 움직임: 사진을 세로로 잘게 나눠 이어 붙이고 조각마다 조금씩 더 꺾음
   * back = false: 보던 사진이 왼쪽으로 넘어감 · true: 앞 사진이 왼쪽에서 넘어와 덮음 */
  function turnPage(box, src, w, h, back, done) {
    const N = 24, sw = w / N, wrap = document.createElement('div'), P = []; wrap.className = 'a-tn'; wrap.style.cssText = `width:${w}px;height:${h}px;margin:${-h / 2}px 0 0 ${-w / 2}px`; wrap.innerHTML = '<div class="in"></div>';
    for (let k = 0; k < N; k++) { const e = document.createElement('div'); e.className = 'pg'; e.style.cssText = `width:${sw + (k < N - 1 ? 1 : 0)}px;background-size:${w - 20}px ${h - 20}px;background-position:${10 - k * sw}px 10px`; e.style.backgroundImage = `url("${src}")`; e.innerHTML = '<b></b>'; wrap.firstChild.appendChild(e); P.push([e, e.firstChild]); }
    let raf = 0, t0 = 0, over = false; const D = 950;
    const at = q => { const t = back ? 1 - q : q, e = t < .5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t), base = -180 * e, bend = -74 * Math.sin(2 * Math.PI * t) / (N - 1); let a = base;
let x = 0, z = 0; P.forEach(([el, b], k) => { if (k) a += bend; const r = a * Math.PI / 180, bk = Math.cos(r) < 0; el.style.transform = `translate3d(${x.toFixed(2)}px,0,${z.toFixed(2)}px) rotateY(${a.toFixed(3)}deg)`; el.classList.toggle('bk', bk); b.style.opacity = ((bk ? .1 : 0) + .4 * Math.abs(Math.sin(r))).toFixed(3); x += sw * Math.cos(r); z -= sw * Math.sin(r); });
      wrap.style.opacity = t > .74 ? Math.max(0, (1 - t) / .26).toFixed(3) : 1; return t; };
    const end = () => { if (over) return; over = true; cancelAnimationFrame(raf); wrap.remove(); done(); };
    const step = n => { t0 = t0 || n; const q = Math.min(1, (n - t0) / D), t = at(q); box.style.setProperty('--dk', (.5 * (1 - Math.min(1, t * 1.25))).toFixed(3)); if (q < 1 && wrap.isConnected) raf = requestAnimationFrame(step); else end(); };
    at(0); box.appendChild(wrap); raf = requestAnimationFrame(step); return end;
  }
  /* 크게 볼 때 찍는 날짜: 사진에 같이 그려 넣어서 종이를 넘길 때도 붙어 다님 */
  const timeOf = p => (S.D.ev.find(e => e.pt && e.pt[p]) || { pt: {} }).pt[p] || (S.D.pb.find(x => x.p === p) || {}).t || '';
  async function stampUrl(src, t) {
    const m = new Image(); m.src = src; await m.decode(); const w = m.naturalWidth, h = m.naturalHeight, k = Math.min(1, Math.min(1180, host.clientWidth * .92 - 20) / w, (host.clientHeight * .78 - 20) / h), z = Math.round(Math.max(15, Math.min(28, Math.max(w * .026, h * .03) * k)) / k), c = document.createElement('canvas'), g = c.getContext('2d'), font = `700 ${z}px ${getComputedStyle(root).getPropertyValue('--cam').trim() || 'monospace'}`; // 화면에 보일 때 15~28px
    const tx = new DOMParser().parseFromString(stamp(t), 'text/html').body.textContent; try { await document.fonts.load(font, tx); } catch (e) {}
    c.width = w; c.height = h; g.drawImage(m, 0, 0); g.font = font; g.textAlign = 'right'; g.textBaseline = 'alphabetic'; try { g.letterSpacing = `${(z / 15).toFixed(1)}px`; } catch (e) {} g.fillStyle = '#ffa948';
    for (const [q, b] of [['rgba(255,120,20,.65)', .53], ['rgba(50,16,0,.9)', .2], ['rgba(50,16,0,1)', .13]]) { g.shadowColor = q; g.shadowBlur = z * b * 2; g.fillText(tx, w - z * 1.1, h - z * 1.05); }
    return new Promise((ok, no) => c.toBlob(b => b ? ok(URL.createObjectURL(b)) : no(new Error('stamp')), 'image/jpeg', .93));
  }
  function lightbox(id) {
    let L = book(evs()); if (!L.some(x => x.p === id)) L = book(); let i = L.findIndex(x => x.p === id), fin = null, tick = 0; if (i < 0) return;
    const d = openDlg(`<figure class="a-lb"><div class="a-fl"></div><figcaption></figcaption></figure>${L.length > 1 ? '<button type="button" class="nv l" data-n="-1" aria-label="앞 사진">‹</button><button type="button" class="nv r" data-n="1" aria-label="다음 사진">›</button>' : ''}<button type="button" class="nv x" data-x aria-label="닫기">×</button>`, 'lb'), box = d.querySelector('.a-fl'), cap = d.querySelector('figcaption');
    const ST = new Map(), big = p => { if (!ST.has(p)) ST.set(p, picUrl(p).then(u => { const t = timeOf(p); return t ? stampUrl(u, t).catch(() => u) : u; }).catch(e => { ST.delete(p); throw e; })); return ST.get(p); };
    const near = () => [1, -1].forEach(n => big(L[(i + n + L.length) % L.length].p).catch(() => {}));
    const words = () => { const x = L[i], ed = x.own && can('edit'); cap.innerHTML = ed ? `<input maxlength="40" value="${esc(x.c)}" placeholder="사진에 한 줄 적기" aria-label="사진 설명"><button type="button" class="a-ab pri" data-cs>저장</button><button type="button" class="a-ab" data-pr>빼기</button>` : `<span>${esc(x.c)}</span>`; cap.classList.remove('go'); void cap.offsetWidth; cap.classList.add('go'); };
    const img = async p => { const m = new Image(); m.className = 'a-im on'; m.alt = L[i].c; m.draggable = false; try { m.src = await big(p); await m.decode(); } catch (e) { m.alt = '사진을 못 받았어요'; } return m; };
    const show = async n => { // n: 0 처음 · 1 다음 · -1 앞
      const my = ++tick, m = await img(L[i].p); if (my !== tick || !d.isConnected) return; if (fin) fin();
      const old = box.querySelector('.a-im'); if (!n || !old || calm() || !old.offsetWidth) { box.replaceChildren(m); words(); return near(); }
      const src = old.src, w = old.offsetWidth, h = old.offsetHeight; words(); box.replaceChildren(m); const nw = m.offsetWidth, nh = m.offsetHeight;
      if (n > 0) { box.classList.add('un'); fin = turnPage(box, src, w, h, false, () => { fin = null; box.classList.remove('un'); }); }
      else { m.style.visibility = 'hidden'; old.classList.add('ud'); box.classList.add('un'); box.prepend(old); fin = turnPage(box, m.src, nw, nh, true, () => { fin = null; old.remove(); old.classList.remove('ud'); m.style.visibility = ''; box.classList.remove('un'); }); }
      near(); };
    const mv = n => { if (L.length < 2) return; i = (i + n + L.length) % L.length; show(n); };
    show(0);
    d.addEventListener('click', async ev => { const b = ev.target.closest('button'); if (!b) return; if (b.dataset.n) mv(+b.dataset.n);
      try { if ('cs' in b.dataset) { const c = d.querySelector('input').value.trim(); await save('pb', S.D.pb.map(x => x.p === L[i].p ? { ...x, c } : x)); closeDlg(); }
        if ('pr' in b.dataset && await window.JamUI.confirm('이 사진을 뺄까요?', { ok: '빼기', danger: true })) { await save('pb', S.D.pb.filter(x => x.p !== L[i].p)); closeDlg(); } } catch (e) { window.JamUI.alert(e.message); } });
    let sx = null; box.addEventListener('pointerdown', ev => { sx = ev.clientX; }); d.addEventListener('pointerup', ev => { if (sx == null) return; const m = ev.clientX - sx; sx = null; if (Math.abs(m) > 45) mv(m < 0 ? 1 : -1); }); // 밀어서 넘기기
    d.tabIndex = -1; d.focus(); d.addEventListener('keydown', ev => { if (ev.target.tagName === 'INPUT') return; if (ev.key === 'ArrowLeft') mv(-1); if (ev.key === 'ArrowRight') mv(1); });
  }
  /* 첫 장 사진 고르기: 새로 올리거나, 올해 돌아보기에 붙인 사진에서 고름 */
  function covDlg(n) {
    const x0 = cov(n), E = []; S.D.ev.forEach(e => (e.p || []).forEach(p => { if (!E.some(q => q.p === p)) E.push({ p, t: e.t }); })); let P = x0 ? x0.p : '', mine = x0 && !E.some(q => q.p === x0.p) ? x0.p : '', up = 0; const T = tagOk(), PT = x0 ? { [x0.p]: x0.t } : {}, PW = {}, evT = p => (S.D.ev.find(e => e.pt && e.pt[p]) || { pt: {} }).pt[p] || '';
    const d = openDlg(`<div class="a-dlg" role="dialog" aria-modal="true" aria-label="첫 장 사진 고르기">${dHead(n === 1 ? '첫 장 큰 사진 고르기' : '첫 장 작은 사진 고르기')}
      <div class="wf"><span>새 사진 올리기</span><div class="wd"></div></div>${E.length ? '<div class="wf"><span>올해 돌아보기에 붙인 사진에서 고르기</span><div class="a-pk"></div></div>' : ''}<div class="wf"><div class="a-pt"></div></div>
      <label class="wf"><span>사진 아래 한 줄 <em>안 적어도 돼요</em></span><input name="c" maxlength="36" value="${esc(x0 ? x0.c : '')}" placeholder="비워 두면 사진만 붙어요"></label>
      <p class="er" hidden></p><div class="wb">${x0 ? '<button type="button" class="a-ab" data-off>사진 빼기</button>' : '<small></small>'}<button type="button" class="a-ab" data-x>취소</button><button type="button" class="a-ab pri" data-save>저장</button></div></div>`);
    const zone = d.querySelector('.wd'), pk = d.querySelector('.a-pk');
    const dp = () => { zone.innerHTML = (mine ? `<button type="button" class="th" data-pk="${esc(mine)}" aria-pressed="${P === mine}" aria-label="올린 사진">${pic(mine)}</button>` : '') + `<label class="dz"><input type="file" accept="image/*" hidden>${up ? '사진을 붙이는 중이에요…' : '끌어다 놓거나 눌러서 고르세요'}</label>`; zone.querySelectorAll('img[data-ph]').forEach(fillPic); if (pk) pk.querySelectorAll('[data-pk]').forEach(b => b.setAttribute('aria-pressed', b.dataset.pk === P)); if (T) { if (P && PT[P] === undefined) PT[P] = evT(P); const z = d.querySelector('.a-pt'); z.innerHTML = ptRows(P ? [P] : [], PT, PW); z.querySelectorAll('img[data-ph]').forEach(fillPic); } };
    if (pk) { pk.innerHTML = E.map(q => `<button type="button" class="th" data-pk="${esc(q.p)}" aria-pressed="false" aria-label="${esc(q.t)}">${pic(q.p, q.t)}</button>`).join(''); pk.querySelectorAll('img[data-ph]').forEach(fillPic); } dp();
    const add = async fs => { const f = [...fs].find(q => /^image\//.test(q.type)); if (!f || up) return; err(d); up = 1; dp(); try { P = mine = await upload(f); const s = SHOT.get(P); PT[P] = s.t; PW[P] = s.w; } catch (x) { err(d, x.message); } up = 0; dp(); };
    const put = async (b, x) => { busy(b, true); try { await save('pb', [...S.D.pb.filter(q => covOf(q) !== n), ...(x ? [x] : [])]); closeDlg(); } catch (e) { busy(b, false); err(d, e.message); } };
    d.addEventListener('input', ev => ptIn(ev.target, PT));
    d.addEventListener('change', ev => { if (ev.target.type === 'file') add(ev.target.files); }); d.addEventListener('dragover', ev => { ev.preventDefault(); zone.classList.add('ov'); }); d.addEventListener('dragleave', () => zone.classList.remove('ov')); d.addEventListener('drop', ev => { ev.preventDefault(); zone.classList.remove('ov'); add(ev.dataTransfer.files); });
    d.addEventListener('paste', ev => { if (ev.clipboardData.files.length) { ev.preventDefault(); add(ev.clipboardData.files); } });
    d.addEventListener('click', ev => { const t = ev.target.closest('button'); if (!t) return; if (t.dataset.pk) { P = t.dataset.pk; dp(); } if ('off' in t.dataset) put(t, null);
      if ('save' in t.dataset) { if (up) return err(d, '사진이 다 올라간 뒤에 저장해 주세요'); if (!P) return err(d, '사진을 골라 주세요'); put(t, { p: P, c: `@${n} ${d.querySelector('[name="c"]').value.trim()}`.trim(), t: PT[P] || '' }); } });
  }

  /* QR 로 들어왔을 때: 그 자리로 바로 · 위쪽 사진과 글꼴이 늦게 떠서 밀리면 다시 맞춤 (보는 사람이 움직이면 그만) */
  function jump(k) {
    const h = host, EV = ['wheel', 'touchmove', 'keydown', 'pointerdown']; let live = true; const stop = e => { if (e && e.target.closest && e.target.closest('.a-dlg')) return; live = false; EV.forEach(n => h.removeEventListener(n, stop)); };
    const at = () => { const el = live && host === h && root.querySelector('#jal-' + k); if (el) h.scrollTop += el.getBoundingClientRect().top - h.getBoundingClientRect().top + 6; };
    EV.forEach(n => h.addEventListener(n, stop, { passive: true })); at(); [150, 500, 1100, 2000, 3500].forEach(t => setTimeout(at, t)); setTimeout(stop, 3600);
  }
  /* ---------- 왼쪽 목차 ---------- */
  const navH = () => `<nav class="a-nav" aria-label="앨범 목차"><div class="pn"><button type="button" class="hd" aria-label="목차 열기">목<br>차</button><div class="ls">${SECS.map(s => `<button type="button" class="${s[2] ? 'sub' : ''}" data-sec="${s[0]}">${s[1]}</button>`).join('')}</div></div></nav>`;
  function goSec(k) { const el = root.querySelector('#jal-' + k) || root.querySelector('#jal-' + k.slice(0, 2)); if (!el) return; host.scrollTo({ top: k === 's0' ? 0 : host.scrollTop + el.getBoundingClientRect().top - host.getBoundingClientRect().top + 6, behavior: calm() ? 'auto' : 'smooth' }); }
  function spy() { if (!host) return; let on = 's0'; for (const s of SECS) { const el = root.querySelector('#jal-' + s[0]); if (el && el.getBoundingClientRect().top < 120) on = s[0]; } if (host.scrollTop + host.clientHeight > host.scrollHeight - 40 && root.querySelector('#jal-s1')) on = 's1';
    host.querySelectorAll('.a-nav [data-sec]').forEach(b => b.classList.toggle('on', b.dataset.sec === on)); if (host._sec !== on) { host._sec = on; dispatchEvent(new Event('jam:where')); } } // 접속 중인 사람 표시도 보는 칸으로 (live.js)

  /* ---------- 눈: 화면 전체에 내리고, 누르면 퐁 ---------- */
  /* 이스터 에그: 누른 눈송이 100개를 가장 먼저 채운 한 명에게만 상자가 나옴 (album-egg.js) · 누가 처음인지는 서버가 정함 · 주인은 확인용으로 100개마다 나오고 자리는 차지하지 않음 */
  let sq = 0, sqT = 0, snT = 0; const snKey = () => 'jamkeon.alsn.' + (S.demo ? 'demo' : uKey()), snGet = () => { let v = []; try { v = (localStorage.getItem(snKey()) || '').split(',').map(Number); } catch (e) {} const n = Math.max(v[0] || 0, (!S.demo && S.D && S.D.fl) || 0); return [n, v.length > 1 ? v[1] || 0 : Math.floor(n / 100)]; }, snSet = (n, h) => { try { localStorage.setItem(snKey(), n + ',' + h); } catch (e) {} };
  const eggJs = () => window.JamEgg ? Promise.resolve() : new Promise(ok => { const q = document.createElement('script'); q.src = './album-egg.js?v=' + VER; q.onload = q.onerror = ok; document.head.appendChild(q); });
  function snAdd() {
    if (!S || !S.D || S.demo || !S.D.sk) return; const own = can('edit'), [m, h] = snGet(), n = m + 1, hit = own && Math.floor(n / 100) > h; snSet(n, hit ? Math.floor(n / 100) : h); S.D.fl = n; sq++; if (!sqT) sqT = setTimeout(snSend, 2500);
    if (own ? n % 100 === 80 : n === 80) eggJs().then(() => window.JamEgg && window.JamEgg.preload()); if (hit) { snSend(); eggGo(n); } else if (!own && !h && n >= 100) snSend();
  }
  function snSend() { clearTimeout(sqT); sqT = 0; if (!sq || !S || S.demo) return; const n = Math.min(500, sq), my = S, y = S.y; sq = 0; call('POST', '/api/album/snow', { y, n }).then(r => { if (my === S && S.y === y && S.D && !S.demo) S.D.fl = Math.max(S.D.fl || 0, r.n + sq); if (my === S && !S.demo && r.win !== undefined) { const [c, h] = snGet(); if (!h) { snSet(c, 1); if (r.win) eggGo(100); } } }).catch(e => { if (!e.status && my === S) sq += n; }); }
  function eggGo(n, k) { const h0 = host; eggJs().then(() => { if (host !== h0 || !window.JamEgg) return; const u = window.JamAuth && window.JamAuth.user, C = window.JamCarol || {}; window.JamEgg.open({ box: host, n, k, who: S.demo ? '' : (u && u.nick) || '', party, fan: r => C.fan && C.fan(r), beat: v => C.beat && C.beat(v) }); }); }
  // 눈송이 현황 (주인만 · 맨 오른쪽 위)
  const snH = () => can('edit') && S.D.sk ? '<div class="a-sl"><button type="button" data-a="snl" aria-expanded="false">눈송이 현황</button><div class="sl" hidden></div></div>' : '';
  async function snList(first) {
    const b = root && root.querySelector('.a-sl .sl'); clearTimeout(snT); if (!b || b.hidden) return; if (first) b.innerHTML = '<p>불러오는 중</p>'; if (sq) { snSend(); await new Promise(r => setTimeout(r, 350)); }
    try { const L = (await call('GET', '/api/album/snow?y=' + S.y)).l, t = x => { const d = new Date(x + 9 * 3600e3); return `${d.getUTCMonth() + 1}/${d.getUTCDate()} ${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}`; }; b.innerHTML = L.length ? L.map(x => `<div${x.t ? ' class="ok"' : ''}><b>${esc(x.w)}</b><span>${x.n.toLocaleString()}개</span>${x.t ? `<em>${x.f ? '<b>1등</b> ' : ''}100개 달성 ${t(x.t)}</em>` : ''}</div>`).join('') : '<p>아직 누른 사람이 없어요</p>'; } catch (e) { if (first) b.innerHTML = `<p>${esc(e.message)}</p>`; }
    snT = setTimeout(() => { if (root && !document.hidden) snList(); }, 5000);
  }
  function snow(cv) {
    const g = cv.getContext('2d'), slow = calm(), R = (a, b) => a + (b - a) * Math.random(); let W = 0, H = 0, F = [], P = [], raf = 0, last = 0, sc = host.scrollTop, dpr = 1, spr = [], fa = 1; // fa: 글이 있는 쪽에서는 더 옅게
    const SK = ['M24 5 L24.4 43 M7.6 14.4 L40.6 33.4 M40.4 14.2 L7.8 33.8 M24 12 L19.4 7.4 M24.2 12 L29 7.6 M24.2 36 L19.2 40.6 M24.4 36 L29.2 40.8 M13.6 17.8 L7.2 19 M13.4 17.6 L12.8 11 M34.6 30 L41 28.6 M34.8 30.2 L35.6 36.8 M34.4 17.6 L35.2 11 M34.6 17.8 L41 19.2 M13.6 30.2 L7 28.8 M13.4 30.4 L13 37', 'M24 7 L23.6 41 M8.8 15.8 L39.4 32.6 M39.6 15.4 L9 32.4', 'M24 6 L24 42 M6.4 24.4 L41.8 23.6 M11.6 11.8 L36.6 36.4 M36.4 11.6 L11.4 36.6'];
    const mkSpr = () => { spr = SK.map((d, k) => { const c = document.createElement('canvas'), z = 48 * dpr; c.width = c.height = z; const x = c.getContext('2d'); x.scale(dpr, dpr); x.lineCap = 'round'; x.strokeStyle = '#eef1ec'; x.lineWidth = 2; x.stroke(new Path2D(d)); x.globalCompositeOperation = 'destination-out'; x.lineWidth = .8; for (let i = 0; i < 26; i++) { x.globalAlpha = R(.25, .7); const a = R(2, 46), b = R(2, 46); x.beginPath(); x.moveTo(a, b); x.lineTo(a + R(2, 7), b - R(1, 5)); x.stroke(); } return c; }); }; // 연필이 종이 결에 걸린 자국
    const born = (f, top) => { const t = Math.random(); f.k = t < .28 ? 2 : t < .95 ? 1 : 0; f.r = f.k === 2 ? R(7, 12) : f.k === 1 ? R(1.5, 3.5) : R(8, 13); f.z = f.k === 2 ? R(.8, 1.15) : f.k === 1 ? R(.45, 1) : R(1.2, 1.5); f.x = R(-20, W + 20); f.y = top ? R(-60, -15) : R(-20, H); f.vy = R(20, 40) * f.z * (slow ? .3 : 1); f.sw = R(8, 26); f.sp = R(.35, .9); f.ph = R(0, 7); f.a = R(0, 7); f.va = R(-.7, .7); f.o = f.k === 0 ? R(.06, .13) : R(.5, .85); f.s = (Math.random() * 3) | 0; return f; };
    const size = () => { dpr = Math.min(1.5, devicePixelRatio || 1); W = host.clientWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px'; mkSpr(); const n = Math.round(Math.min(62, Math.max(18, W * H / 28000)) * (slow ? .5 : 1)); while (F.length < n) F.push(born({}, false)); F.length = n; };
    const xy = f => f.x + Math.sin(f.ph) * f.sw;
    function step(t) { raf = requestAnimationFrame(step); const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; const s1 = host.scrollTop, ds = (s1 - sc) * .35; sc = s1; fa += ((s1 < H * .55 ? 1 : .5) - fa) * Math.min(1, dt * 3); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
      for (const f of F) { f.y += f.vy * dt - ds * f.z; f.ph += f.sp * dt; f.a += f.va * dt; if (f.y > H + 24) born(f, true); else if (f.y < -90) { f.y = H + 10; f.x = R(0, W); } const x = xy(f); g.globalAlpha = f.o * fa;
        if (f.k === 2) { g.save(); g.translate(x, f.y); g.rotate(f.a); const q = f.r * 1.26; g.drawImage(spr[f.s], -q, -q, q * 2, q * 2); g.restore(); }
        else if (f.k === 1) { g.fillStyle = '#fff'; g.beginPath(); g.arc(x, f.y, f.r, 0, 7); g.fill(); }
        else { const h = g.createRadialGradient(x, f.y, 0, x, f.y, f.r); h.addColorStop(0, 'rgba(255,255,255,1)'); h.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = h; g.beginPath(); g.arc(x, f.y, f.r, 0, 7); g.fill(); } }
      for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.t += dt; const u = p.t / p.l; if (u >= 1) { P.splice(i, 1); continue; }
        if (p.k === 'ring') { g.globalAlpha = (1 - u) * .9; g.strokeStyle = '#fff'; g.lineWidth = 3 * (1 - u) + .5; g.beginPath(); g.arc(p.x, p.y, p.r * (1 + u * 2.6), 0, 7); g.stroke(); }
        else if (p.k === 'tx') { g.globalAlpha = 1 - u * u; g.font = '40px "Nanum Pen Script","Gaegu",cursive'; g.textAlign = 'center'; g.lineWidth = 4; g.strokeStyle = 'rgba(20,24,26,.8)'; const y = p.y - 16 - 26 * u; g.strokeText('퐁!', p.x, y); g.fillStyle = '#fff'; g.fillText('퐁!', p.x, y); }
        else { p.vy += 150 * dt; p.vx *= .985; p.x += p.vx * dt; p.y += p.vy * dt; g.globalAlpha = 1 - u; g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.r * (1 - u * .5), 0, 7); g.fill(); } }
      g.globalAlpha = 1; }
    const hit = (x, y) => { let b = null, bd = 1e9; for (const f of F) { if (f.k === 0) continue; const d = Math.hypot(xy(f) - x, f.y - y); if (d < Math.max(17, f.r + 9) && d < bd) { bd = d; b = f; } } return b; };
    const pop = f => { const x = xy(f), y = f.y, n = f.k === 2 ? 26 : 18, C = ['#fff', '#dff0ff', '#bfe0ff', '#fff']; P.push({ k: 'ring', x, y, r: f.r + 6, t: 0, l: .5 }, { k: 'ring', x, y, r: f.r * .5 + 2, t: 0, l: .38 }, { k: 'tx', x, y, t: 0, l: .8 }); for (let i = 0; i < n; i++) { const a = i / n * 6.283 + R(-.2, .2), v = R(80, 240) * (slow ? .4 : 1); P.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, r: R(2, 5.2), t: 0, l: R(.55, 1.1), c: C[i % 4] }); } born(f, true); };
    const busyEl = t => t.closest && t.closest('button,a,input,textarea,label,[role="button"],[data-lb]');
    const down = ev => { if (ev.button || busyEl(ev.target)) return; const r = host.getBoundingClientRect(), f = hit(ev.clientX - r.left, ev.clientY - r.top); if (f) { ev.preventDefault(); pop(f); snAdd(); } };
    let mt = 0; const move = ev => { if (ev.timeStamp - mt < 60 || ev.pointerType === 'touch') return; mt = ev.timeStamp; const r = host.getBoundingClientRect(); host.classList.toggle('a-hit', !busyEl(ev.target) && !!hit(ev.clientX - r.left, ev.clientY - r.top)); };
    const vis = () => { cancelAnimationFrame(raf); if (!document.hidden) { last = performance.now(); raf = requestAnimationFrame(step); } };
    size(); vis(); addEventListener('resize', size); document.addEventListener('visibilitychange', vis); host.addEventListener('pointerdown', down); host.addEventListener('pointermove', move);
    cv._f = () => F.filter(f => f.k).map(f => [xy(f), f.y]); cv._p = () => P.length; // 점검용
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', size); document.removeEventListener('visibilitychange', vis); host.removeEventListener('pointerdown', down); host.removeEventListener('pointermove', move); host.classList.remove('a-hit'); };
  }

  /* ---------- 누르기 ---------- */
  function onClick(ev) {
    if (performance.now() - zClick < 60) { zClick = 0; return; } const zb = ev.target.closest('[data-zm]'); if (zb) return zZoom(zb); const so = ev.target.closest('[data-so]'); if (so) return soTap(so); if (ev.target.closest('.a-rz')) return;
    const t = ev.target.closest('[data-hide],[data-ev],[data-a],[data-y],[data-sec],[data-who],[data-big],[data-mem],[data-cv],[data-lb],[data-tn],[data-pk],[data-aw],.a-nav .hd'); const mm = root.querySelector('.a-mm'); if (mm && !ev.target.closest('.a-more')) mm.remove(); if (!t) return; const d = t.dataset;
    if (t.classList.contains('hd')) return t.closest('.a-nav').classList.toggle('open');
    if (d.sec) { const n = host.querySelector('.a-nav'); n.classList.remove('open'); return goSec(d.sec); }
    if (d.hide) { const [k, i] = d.hide.split('.'), v = JSON.parse(JSON.stringify(S.D.sv)); v[k][i].h = v[k][i].h ? 0 : 1; t.disabled = true; return save('sv', v).catch(e => window.JamUI.alert(e.message)); }
    if (d.ev) return evMenu(t);
    if (d.y) return +d.y === S.y && !S.err ? null : load(+d.y);
    if (d.big) { S.big = d.big === 't' ? !S.big : d.big === '1'; try { localStorage.setItem(LV, S.big ? '1' : '0'); } catch (e) {} rewall(true); return; } if (d.mem !== undefined) { S.mem = S.mem === d.mem ? '' : d.mem; return rewall(); } if (d.cv) return covDlg(+d.cv); if (d.lb) return lightbox(d.lb); if (d.aw) { if (performance.now() - scAt < 400 || !t.matches('[role="button"]')) return; const x = cards('s').find(q => ck(q.k) === d.aw); return x && isOp(x.k) ? awDlg(x.i) : null; }
    if (d.tn) return bookTurn(+d.tn); if (d.pk) return t.getAttribute('role') === 'button' ? lift(d.pk, 1).catch(e => window.JamUI.alert(e.message)) : null;
    if (d.who) return BK && bookTo(BK.G[+d.who].at);
    if (d.a === 'snl') { const q = t.nextElementSibling; q.hidden = !q.hidden; t.setAttribute('aria-expanded', !q.hidden); snList(true); } if (d.a === 'ev') evDlg(); if (d.a === 'st') stDlg(); if (d.a === 'pt') ptDlg(); if (d.a === 'sv') pasteDlg(false); if (d.a === 'aw') awsDlg(); if (d.a === 'pub1' || d.a === 'pub0') pubGo(d.a === 'pub1' ? 1 : 0); if (d.a === 'cov') window.JamUI.confirm('열었던 상을 모두 다시 덮을까요?', { ok: '다시 덮기' }).then(y => y && lift('*', 0)).catch(e => window.JamUI.alert(e.message)); if (d.a === 'tnx') { const x = nextT(); if (!x) return; t.disabled = true; return lift('u' + x.k.slice(1), 1).catch(e => { t.disabled = false; window.JamUI.alert(e.message); }); } if (d.a === 'covp') window.JamUI.confirm(`${d.p === 't' ? '단톡방 상을' : '시상대 이름을'} 모두 다시 덮을까요?`, { ok: '다시 덮기' }).then(y => y && coverPart(d.p)).catch(e => window.JamUI.alert(e.message)); if (d.a === 'rp') pasteDlg(true); if (d.a === 'pb') lightbox(oldPb()[0].p); if (d.a === 'retry') load(S.y); if (d.a === 'demo') demo(); if (d.a === 'undemo') { S.demo = false; S.D = S.keepD; S.who = 0; draw(true); }
  }
  const onKey = ev => { if (/^Arrow(Left|Right)$/.test(ev.key) && BK && !ev.target.closest('input,textarea,select,.a-lv,.a-dbg') && !root.querySelector('.a-dbg')) { const q = BK.box.getBoundingClientRect(), m = host.clientHeight / 2; if (q.top < m && q.bottom > m) { ev.preventDefault(); return bookTurn(ev.key === 'ArrowRight' ? 1 : -1); } } if (/^Arrow(Left|Right)$/.test(ev.key) && ev.target.matches('.a-lv .tk')) { ev.preventDefault(); if ((ev.key === 'ArrowRight') !== S.big) ev.target.click(); return; } if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches('[role="button"][data-lb],[role="button"][data-aw],[role="button"][data-pk]')) { ev.preventDefault(); ev.target.click(); } };
  const onScroll = () => { if (!navRaf) navRaf = requestAnimationFrame(() => { navRaf = 0; spy(); }); };
  /* ---------- 같이 보기 (실시간 서버 live/ 의 앨범 방) : 남이 붙인 새 글이 바로 뜨고, 서로의 커서가 보임 ----------
     커서 자리는 화면 좌표가 아니라 「어느 사진 · 쪽지 · 쪽 위의 몇 %」 로 보내서, 폰과 PC 배치가 달라도 같은 것을 가리킴 */
  let lw = null, wake = null;
  const ANC = '[data-id],[data-aw],[data-lk],section[id]', aKey = e => e.dataset.id ? 'e-' + e.dataset.id : e.dataset.aw ? 'a-' + e.dataset.aw : e.dataset.lk ? 'k-' + e.dataset.lk : 's-' + e.id.slice(4);
  const secEl = e => e.querySelector('.a-lps') || e.querySelector('.a-in') || e; // 구간의 기준 칸 (한마디 모음은 쪽지들 전체: 제목 칸만 보면 아래쪽 배경이 범위를 벗어나 안 그려짐)
  const aEl = k => { const v = k.slice(2), q = { e: `[data-id="${window.CSS.escape(v)}"]`, a: `[data-aw="${v}"]`, k: `[data-lk="${v}"]` }[k[0]]; const e = root && (q ? root.querySelector(q) : root.querySelector('#jal-' + window.CSS.escape(v))); return e && k[0] === 's' ? secEl(e) : e; };
  /* ---------- Shift + 왼쪽 끌기 = 금세 사라지는 형광펜 (앨범을 보는 누구나) ----------
     자리는 커서처럼 「어느 사진 · 쪽지 · 쪽 위의 어디」 로 기억해서, 스크롤해도 그 자리에 붙어 있고 남의 화면에도 같은 것 위에 보임
     Shift 를 떼면 조금 있다가 서서히 사라짐 · 크게 보기 창 위에 그은 것은 내 화면에만 */
  const PENC = [['#ff4b3e', '#fff'], ['#ffd43b', '#33270a'], ['#38d9a9', '#06281f'], ['#4dabf7', '#06213a'], ['#ff7ac6', '#3a0a26'], ['#b18cff', '#1e0f45'], ['#ff9f43', '#38200a'], ['#a9e34b', '#1d2b06'], ['#66e0ff', '#062a35'], ['#f8f9fa', '#26292c'], ['#e8590c', '#fff'], ['#20c05c', '#04240f'], ['#4263ff', '#fff'], ['#d6336c', '#fff'], ['#c8976a', '#2b1a0a'], ['#9fb0c3', '#1c242c'], ['#ffc9a8', '#3a1f0e'], ['#8f9e2c', '#1c2003'], ['#7c3aed', '#fff'], ['#0f8f9f', '#fff']];
  const PENN = ['빨강', '노랑', '민트', '파랑', '분홍', '보라', '주황', '연두', '하늘', '하양', '진한 주황', '초록', '진한 파랑', '자주', '갈색', '회색', '살구', '올리브', '진한 보라', '청록'], PENO = [0, 10, 6, 16, 1, 7, 17, 11, 2, 19, 8, 3, 12, 18, 5, 4, 13, 14, 15, 9]; // 이름 · 늘어놓는 순서
  // 고른 색이 있으면 그 색. 안 고른 사람은 남은 색에서 안 겹치게: 번호가 작은 사람부터 자기 색, 겹치면 다음 빈 색 (모두의 화면에서 같은 결과)
  const penCol = (ids, id, pens = []) => { const own = pens.find(p => p[1] === id); if (own && PENC[own[0]]) return PENC[own[0]]; const has = new Set(pens.map(p => p[1])), U = new Set(pens.map(p => p[0])); for (const v of [...new Set(ids)].filter(v => !has.has(v)).sort((a, b) => a - b)) { let k = v % PENC.length; if (U.size < PENC.length) while (U.has(k)) k = (k + 1) % PENC.length; U.add(k); if (v === id) return PENC[k]; } return PENC[0]; };
  function penOn(el, net) {
    const HOLD = 700, FADE = 800, B4 = 1e4; let L = [], cv = null, g = null, W = 0, H = 0, cur = null, held = false, raf = 0, ate = 0, num = 0, Q = [], qt = 0, bt = 0;
    // Shift 를 누르고 있는 동안 2.5초마다 「아직 누르는 중」을 알림 (마지막 점을 한 번 더 보냄) → 남의 화면에서도 뗄 때까지 안 지워짐
    const beat = setInterval(() => { if (!held || cur) return; const q = L.filter(o => !o.by && o.s && !o.end && o.p.length).pop(); if (q) net.send({ t: 'k', s: q.s, n: q.n, p: [...q.p[q.p.length - 1]] }); }, 2500);
    const box = k => { const e = aEl(k), r = e && e.getBoundingClientRect(); return r && r.width && r.height ? r : null; };
    const spot = e => { const a = e.target.closest && e.target.closest(ANC); if (a && root.contains(a)) { const k = aKey(a); if (/^[a-z0-9-]{1,40}$/.test(k) && box(k)) return k; } // 칸 사이 빈 곳이면 가장 가까운 쪽
      let b = null, bd = 1e9; root.querySelectorAll('section[id]').forEach(q => { const r = q.getBoundingClientRect(), d = Math.max(r.top - e.clientY, e.clientY - r.bottom, 0); if (d < bd) { bd = d; b = q; } }); return b && box(aKey(b)) ? aKey(b) : null; };
    const wipe = () => { cancelAnimationFrame(raf); raf = 0; L = []; cur = null; if (cv) cv.remove(); cv = g = null; };
    const make = () => { if (cv && W === innerWidth && H === innerHeight) return; if (cv) cv.remove(); W = innerWidth; H = innerHeight; const d = Math.min(devicePixelRatio || 1, 1.5); cv = document.createElement('canvas'); cv.className = 'a-pen'; cv.setAttribute('aria-hidden', 'true'); cv.width = Math.round(W * d); cv.height = Math.round(H * d); cv.style.cssText = `position:fixed;left:0;top:0;width:${W}px;height:${H}px;z-index:2100;pointer-events:none`; document.body.appendChild(cv); g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.lineCap = g.lineJoin = 'round'; };
    const line = p => { g.beginPath(); g.moveTo(p[0][0], p[0][1]); for (let k = 1; k < p.length - 1; k++) g.quadraticCurveTo(p[k][0], p[k][1], (p[k][0] + p[k + 1][0]) / 2, (p[k][1] + p[k + 1][1]) / 2); const z = p[p.length - 1]; g.lineTo(z[0] + (p.length < 2 ? .01 : 0), z[1]); };
    const draw = now => {
      raf = 0; if (!el.isConnected) return wipe(); L.forEach(q => { if (!q.end && q.by && now - q.seen > 8000) q.end = now; }); L = L.filter(q => !q.end || now - q.end < HOLD + FADE); if (!L.length) return wipe(); make(); g.clearRect(0, 0, W, H); const M = new Map();
      for (const q of L) { let P = q.p; if (q.s) { if (!M.has(q.s)) M.set(q.s, box(q.s)); const r = M.get(q.s); if (!r) continue; P = q.p.map(a => [r.left + a[0] / B4 * r.width, r.top + a[1] / B4 * r.height]); }
        const a = q.end ? Math.min(1, 1 - (now - q.end - HOLD) / FADE) : 1; line(P); g.strokeStyle = q.c; g.globalAlpha = a * .2; g.lineWidth = 22; g.stroke(); g.globalAlpha = a * .28; g.lineWidth = 14; g.stroke(); g.globalAlpha = a * .95; g.lineWidth = 7; g.stroke(); g.globalAlpha = a * .85; g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); }
      g.globalAlpha = 1; raf = requestAnimationFrame(draw);
    };
    const go = () => { if (!raf) raf = requestAnimationFrame(draw); };
    const flush = () => { clearTimeout(qt); qt = 0; if (!cur || !cur.s || !Q.length) return; const n = Math.ceil(Q.length / 60), p = []; Q.forEach((a, i) => { if (i % n === n - 1 || i === Q.length - 1) p.push(a[0], a[1]); }); Q = []; net.send({ t: 'k', s: cur.s, n: cur.n, p: p.slice(-120) }); };
    const add = e => { const z = cur.px; if (z && Math.hypot(e.clientX - z[0], e.clientY - z[1]) < 2) return; cur.px = [e.clientX, e.clientY]; if (!cur.s) { cur.p.push(cur.px); return; }
      const r = box(cur.s); if (!r) return; const f = (v, o, n) => Math.max(-3e5, Math.min(3e5, Math.round((v - o) / n * B4))), a = [f(e.clientX, r.left, r.width), f(e.clientY, r.top, r.height)]; cur.p.push(a); Q.push(a); if (!qt) qt = setTimeout(flush, 125); };
    const fade = () => { const n = performance.now(); let my = 0; L.forEach(q => { if (!q.by && q !== cur && !q.end) { q.end = n; if (q.s) my = 1; } }); if (my) net.send({ t: 'k', x: 1 }); go(); };
    const hold = v => { clearTimeout(bt); if (held === v) return; held = v; el.classList.toggle('a-ink', v); if (dlg) dlg.classList.toggle('a-ink', v); if (!v && L.length) fade(); };
    const mine = t => t && t.closest && (el.contains(t) || (dlg && dlg.contains(t))) && !t.closest('input,textarea,select,[contenteditable="true"]');
    const down = e => { if (!e.shiftKey || e.button !== 0 || e.pointerType === 'touch' || !mine(e.target)) return; e.stopImmediatePropagation(); hold(true); num = (num + 1) % 1e4; cur = { s: el.contains(e.target) ? spot(e) : null, n: num, c: net.color(), p: [], end: 0 }; Q = []; add(e); if (!cur.p.length) { cur = null; return; } L.push(cur); go(); };
    const move = e => { if (!cur) { if (held && !e.shiftKey) hold(false); else if (held) clearTimeout(bt); return; } clearTimeout(bt); e.stopImmediatePropagation(); const E = e.getCoalescedEvents ? e.getCoalescedEvents() : []; (E.length ? E : [e]).forEach(add); go(); };
    const up = e => { if (!cur) return; e.stopImmediatePropagation(); flush(); cur = null; ate = performance.now(); if (!e.shiftKey) hold(false); if (!held) fade(); };
    const eat = e => { if (cur || (e.shiftKey && e.button === 0 && mine(e.target)) || (e.type === 'click' && performance.now() - ate < 60)) { e.preventDefault(); e.stopImmediatePropagation(); } }; // 긋는 동안에는 사진 · 버튼 · 글자 고르기가 안 눌리게
    const kd = e => { if (e.key !== 'Shift' || e.repeat) return; const a = document.activeElement || {}; if (/^(TEXTAREA|SELECT|INPUT)$/.test(a.tagName || '') || a.isContentEditable) return; hold(true); }, ku = e => { if (e.key === 'Shift') hold(false); }, bl = () => { clearTimeout(bt); if (held || cur) bt = setTimeout(() => { flush(); cur = null; hold(false); }, 4000); }; // 창이 잠깐 가려져도(윈도우 알림 등) 바로 안 지움 · 돌아와서 Shift 를 안 누르고 있으면 지움
    const B = [['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', up], ['mousedown', eat], ['click', eat], ['dblclick', eat], ['dragstart', eat], ['keydown', kd], ['keyup', ku]]; B.forEach(q => addEventListener(q[0], q[1], true)); addEventListener('blur', bl);
    return {
      busy: () => !!cur, off() { clearTimeout(qt); clearTimeout(bt); clearInterval(beat); wipe(); el.classList.remove('a-ink'); B.forEach(q => removeEventListener(q[0], q[1], true)); removeEventListener('blur', bl); },
      on(j) { const now = performance.now(); if (j.x) { L.forEach(q => { if (q.by === j.c && !q.end) q.end = now; }); return go(); }
        let q = L.find(o => o.by === j.c && o.n === j.n && !o.end); if (!q) { if (L.length > 200) return; q = { s: j.s, n: j.n, c: net.color(j.c), by: j.c, p: [], end: 0 }; L.push(q); } L.forEach(o => { if (o.by === j.c) o.seen = now; }); const z = q.p[q.p.length - 1]; if (z && j.p.length === 2 && z[0] === j.p[0] && z[1] === j.p[1]) return true; if (q.p.length < 4000) for (let i = 0; i < j.p.length; i += 2) q.p.push([j.p[i], j.p[i + 1]]); go(); },
      gone(c) { const now = performance.now(); L.forEach(q => { if (q.by === c && !q.end) q.end = now; }); }
    };
  }
  function together(el) {
    if (!window.JamRT) { const p = penOn(el, { send() {}, color: () => PENC[0][0] }); return p.off; }
    const box = document.createElement('div'); box.className = 'a-cur'; box.setAttribute('aria-hidden', 'true'); el.appendChild(box);
    const C = new Map(); let pens = null, who = new Map(), me = 0, raf = 0, last = null, sent = 0, tm = 0, re = 0, note = 0, shown = false;
    const colOf = c => { const w = who.get(c || me); return w ? penCol([...who.values()].map(x => x.i), w.i, pens || []) : PENC[0]; }, pen = penOn(el, { send: j => { if (ok()) lw.send(j); }, color: c => colOf(c)[0] });
    // 왼쪽 그림 도구: 내 형광펜 색 고르기 (한 색에 한 사람 · 푸는 것은 본인만)
    const tl = document.createElement('div'); tl.className = 'a-tl'; tl.hidden = true; el.appendChild(tl); let tlOn = true; try { const v = localStorage.getItem('jamkeon.albpen'); tlOn = v ? v === '1' : innerWidth >= 1200; } catch (e) {}
    const PEN_I = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1.2-4.6L16.4 4.2a1.9 1.9 0 0 1 2.7 0l.7.7a1.9 1.9 0 0 1 0 2.7L8.6 18.8z" fill="var(--c)" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>', LOCK = '<svg viewBox="0 0 12 14" aria-hidden="true"><path d="M3.2 6V4.2a2.8 2.8 0 0 1 5.6 0V6" fill="none" stroke="currentColor" stroke-width="1.7"/><rect x="1.4" y="6" width="9.2" height="7" rx="1.6" fill="currentColor"/></svg>', CHK = '<svg viewBox="0 0 14 12" aria-hidden="true"><path d="M2 6.4 5.4 9.8 12 2.4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    function tools() { const w = who.get(me); tl.hidden = !pens || !w; if (tl.hidden) return; const own = pens.find(p => p[1] === w.i), now = colOf(), f = document.activeElement, fk = tl.contains(f) ? f.dataset.pen : null;
      tl.classList.toggle('on', tlOn); tl.style.setProperty('--c', now[0]);
      tl.innerHTML = `<button type="button" class="hd" data-pen="t" aria-expanded="${tlOn}" aria-label="내 형광펜 색 고르기">${PEN_I}</button>${tlOn ? `<b>내 펜 색</b><div class="sw">${PENO.map(k => { const o = pens.find(p => p[0] === k), m = o && o[1] === w.i, t = m ? '내 색' : o ? `${o[2]}님이 쓰는 중` : PENN[k]; return `<button type="button" data-pen="${k}" class="${m ? 'me' : o ? 'no' : ''}" style="--k:${PENC[k][0]};--t:${PENC[k][1]}" aria-label="${esc(PENN[k] + (o ? ' · ' + t : ''))}" ${o && !m ? 'aria-disabled="true"' : `aria-pressed="${!!m}"`}>${m ? CHK : o ? LOCK : ''}<em>${esc(t)}</em></button>`; }).join('')}</div>${own ? '<button type="button" class="fr" data-pen="-1">색 풀기</button>' : ''}` : ''}`;
      if (fk != null) { const q = tl.querySelector(`[data-pen="${fk}"]`) || tl.querySelector('.hd'); q.focus({ preventScroll: true }); } }
    const say = t => { const q = box.querySelector('.nt') || box.appendChild(Object.assign(document.createElement('div'), { className: 'nt' })); q.textContent = t; clearTimeout(note); note = setTimeout(() => q.remove(), 3000); };
    const tint = () => { for (const [c, o] of C) { const k = colOf(c); o.el.style.setProperty('--c', k[0]); o.el.style.setProperty('--t', k[1]); } tools(); };
    tl.addEventListener('click', ev => { const b = ev.target.closest('[data-pen]'); if (!b) return; ev.stopPropagation(); const k = b.dataset.pen; if (k === 't') { tlOn = !tlOn; try { localStorage.setItem('jamkeon.albpen', tlOn ? '1' : '0'); } catch (e) {} return tools(); }
      const w = who.get(me), o = pens.find(p => p[0] === +k); if (!w) return; if (o && o[1] !== w.i) return say(`${o[2]}님이 쓰는 색이에요. 그분이 풀어야 고를 수 있어요`); if (o) return; lw.send({ t: 'pen', k: +k }); });
    const people = () => who.size - (who.has(me) ? 1 : 0), ok = () => lw && host && S && S.D && !S.demo && people() > 0 && !document.hidden;
    const drop = c => { const o = C.get(c); if (o) { o.el.remove(); C.delete(c); } };
    function put(p) { // 마지막 자리를 보냄 (움직일 때 1초에 8번까지)
      clearTimeout(tm); if (!last || !ok() || pen.busy()) return; const w = 125 - (Date.now() - sent); if (!p && w > 0) { tm = setTimeout(put, w); return; }
      const t = document.elementFromPoint(last[0], last[1]), a = t && root.contains(t) && t.closest(ANC); if (!a) { if (shown) lw.send({ t: 'off' }); shown = false; return; }
      const k = aKey(a), r = (k[0] === 's' ? secEl(a) : a).getBoundingClientRect(), f = (v, o, n) => Math.round(Math.max(0, Math.min(1, ((v - o) / n + .5) / 2)) * 10000); if (!r.width || !r.height || !/^[a-z0-9-]{1,40}$/.test(k)) return;
      sent = Date.now(); shown = true; lw.send({ t: 'c', s: k, x: f(last[0], r.left, r.width), y: f(last[1], r.top, r.height), p: p ? 1 : 0 });
    }
    const off = () => { clearTimeout(tm); last = null; if (shown && lw) lw.send({ t: 'off' }); shown = false; };
    const mv = ev => { if (ev.pointerType === 'touch') return; last = [ev.clientX, ev.clientY]; put(); }, sc = () => { if (last) put(); };
    const tap = ev => { const h = ev.pointerType === 'touch'; if (!h && ev.pointerType !== 'mouse') return; const keep = last; last = [ev.clientX, ev.clientY]; put(1); if (h) last = keep; };
    function step() {
      raf = 0; const now = Date.now(), W = innerWidth, H = innerHeight;
      for (const [c, o] of C) {
        const age = now - o.t; if (age > (o.p ? 1800 : 60000)) { drop(c); continue; }
        const a = aEl(o.s), r = a && a.getBoundingClientRect(); if (!r) { o.el.hidden = true; continue; }
        const x = r.left + (o.x / 5000 - .5) * r.width, y = r.top + (o.y / 5000 - .5) * r.height; if (o.fx == null || Math.abs(x - o.fx) + Math.abs(y - o.fy) > 900) { o.fx = x; o.fy = y; } else { o.fx += (x - o.fx) * .3; o.fy += (y - o.fy) * .3; }
        o.el.hidden = x < -20 || y < -20 || x > W || y > H; o.el.style.transform = `translate(${o.fx.toFixed(1)}px,${o.fy.toFixed(1)}px)`; o.el.classList.toggle('zz', !o.p && age > 12000); o.el.classList.toggle('lf', o.fx > W - 120);
      }
      if (C.size) raf = requestAnimationFrame(step);
    }
    function cur(j) {
      const w = who.get(j.c); if (!w || S.demo) return; let o = C.get(j.c); const kind = j.p && !(o && !o.p) ? 1 : 0;
      if (o && o.p !== kind) { drop(j.c); o = null; }
      if (!o) { const e = document.createElement('div'); e.className = kind ? 'tp' : 'mo'; { const k = colOf(j.c); e.style.setProperty('--c', k[0]); e.style.setProperty('--t', k[1]); } e.innerHTML = kind ? '<i></i><b></b>' : '<svg viewBox="0 0 18 20"><path d="M2 1.6v14.2l3.9-3.6 2.7 6 2.9-1.3-2.7-5.9 5.4-.4z"/></svg><b></b>'; e.lastChild.textContent = w.n; box.appendChild(e); o = { el: e, p: kind }; C.set(j.c, o); }
      Object.assign(o, { s: j.s, x: j.x, y: j.y, t: Date.now() }); if (kind) { o.fx = null; const q = o.el.firstChild; q.style.animation = 'none'; void q.offsetWidth; q.style.animation = ''; }
      else if (j.p) { o.el.classList.remove('hit'); void o.el.offsetWidth; o.el.classList.add('hit'); } if (!raf) raf = requestAnimationFrame(step);
    }
    async function fresh2(n) { // 남이 저장함 → 보던 자리 그대로 새 글만
      const y = S.y, my = S; try { const r = await call('GET', '/api/album?y=' + y); if (my !== S || S.y !== y || !S.D) return; if (S.demo) { S.keepD = Object.assign(blank(), r); return; } S.D = Object.assign(blank(), r); draw(true); } catch (e) { return; }
      const q = box.querySelector('.nt') || box.appendChild(Object.assign(document.createElement('div'), { className: 'nt' })); q.textContent = `${n}님이 방금 앨범을 고쳤어요`; clearTimeout(note); note = setTimeout(() => q.remove(), 4000);
    }
    async function opGet() { // 관리자가 상을 걷음 → 이름을 받아 와 그 카드만 엶
      const y = S.y, my = S; if (S.demo || opN) return; try { const r = await call('GET', '/api/album?y=' + y); if (my !== S || S.y !== y || !S.D || opN) return; const add = applyOp({ op: r.op || [], sv: r.sv, aw: r.aw }); const k = add[add.length - 1], e = k && (k[0] === 'r' ? plEl(k) : k[0] === 's' ? cardEl(k) : rmEl()), q = e && e.getBoundingClientRect();
        if (q && (q.bottom < 80 || q.top > innerHeight - 80)) { const x = find(k), b = Object.assign(document.createElement('button'), { type: 'button', className: 'nt go', textContent: k[0] === 'u' ? '단톡방에 새 상이 왔어요. 보러 가기' : `방금 「${x.a.q}」을 열었어요. 보러 가기` }); box.querySelectorAll('.nt').forEach(z => z.remove()); box.appendChild(b); b.addEventListener('click', () => { const g = k[0] === 'r' ? root.querySelector('.w-pd') : k[0] === 's' ? cardEl(k) : rmEl(); if (g && g === rmEl()) showEnd(g, 1); else g ? g.scrollIntoView({ block: 'center', behavior: 'smooth' }) : goSec(k[0] === 'r' ? 's2d' : k[0] === 's' ? 's2' : 's2c'); b.remove(); }); clearTimeout(note); note = setTimeout(() => b.remove(), 7000); } } catch (e) {}
    }
    // 관리자가 손으로 긁는 자리: 같은 은박에 그대로 따라 그림 · 2분 넘게 멈추면 알아서 마저 걷음
    function scr(j) { const had = HS.get(j.k); if (j.x) { if (!had) return; had.x = 1; clearTimeout(had.tm); const go = n => { if (isOp(had.k || '')) { peel(had.k); setTimeout(() => HS.delete(j.k), 600); } else if (n) setTimeout(() => go(n - 1), 300); else HS.delete(j.k); }; go(10); return; }
      const x = cards('s').find(q => ck(q.k) === j.k); if (!x || (isOp(x.k) && !had)) return; const h = had || { k: x.k, x: 0 }; HS.set(j.k, h); clearTimeout(h.tm); h.tm = setTimeout(() => { if (!h.x) scr({ k: j.k, x: 1 }); }, 120000); strokeOn(j.k, j.n, j.p); }
    let once = 0;
    lw = window.JamRT.open('/album', {
      on(j) {
        if (!host) return;
        if (j.t === 'all' || j.t === 'who') { if (j.t === 'all') { me = j.me; pens = Array.isArray(j.pen) ? j.pen : null; if (once++ && S && S.D) opGet(); } who = new Map(j.who.map(x => [x.c, x])); for (const c of [...C.keys()]) if (!who.has(c)) { drop(c); pen.gone(c); } tint(); }
        else if (j.t === 'pen') { if (Array.isArray(j.pen)) pens = j.pen; tint(); if (j.no) say(`방금 ${j.no}님이 먼저 고른 색이에요`); }
        else if (j.t === 'k') { if (!who.has(j.c) || S.demo) return; const same = pen.on(j); if (!j.x && same !== true) { const n = j.p.length; cur({ c: j.c, s: j.s, x: (j.p[n - 2] / 1e4 + .5) * 5000, y: (j.p[n - 1] / 1e4 + .5) * 5000 }); } }
        else if (j.t === 'op') { if (S && S.D && j.y === S.y) opGet(); } else if (j.t === 'sc') { if (S && S.D && !S.demo) scr(j); } else if (j.t === 'c') cur(j); else if (j.t === 'off') drop(j.c); else if (j.t === 'new' && S && j.y === S.y) { clearTimeout(re); re = setTimeout(() => fresh2(j.n), 150 + Math.random() * 350); }
      }, down() { who = new Map(); for (const c of [...C.keys()]) drop(c); tools(); }
    });
    const vis = () => { if (document.hidden) off(); }; el.addEventListener('pointermove', mv, { passive: true }); el.addEventListener('pointerleave', off); el.addEventListener('scroll', sc, { passive: true }); el.addEventListener('click', tap, true); document.addEventListener('visibilitychange', vis);
    return () => { pen.off(); cancelAnimationFrame(raf); clearTimeout(tm); clearTimeout(re); clearTimeout(note); if (lw) lw.close(); lw = null; el.removeEventListener('pointermove', mv); el.removeEventListener('pointerleave', off); el.removeEventListener('scroll', sc); el.removeEventListener('click', tap, true); document.removeEventListener('visibilitychange', vis); box.remove(); tl.remove(); };
  }
  /* 들어오면: 전체화면으로 볼지 한 번 물음 (거절하면 이 탭에서는 다시 안 물음 · 앨범을 나가면 전체화면도 풀림) */
  const FSK = 'jamkeon.albfs', DE = document.documentElement, fsEl = () => document.fullscreenElement || document.webkitFullscreenElement; let fsOn = false;
  const fsNo = v => { try { if (v === undefined) return sessionStorage.getItem(FSK) === '1'; sessionStorage.setItem(FSK, v ? '1' : '0'); } catch (e) {} return false; };
  function askFs() {
    const rq = DE.requestFullscreen || DE.webkitRequestFullscreen; if (!rq || fsEl() || fsNo() || dlg) return;
    const touch = matchMedia('(pointer:coarse)').matches; fsNo(true); // 바깥을 누르거나 Esc 로 닫아도 거절로 침
    const d = openDlg(`<div class="a-dlg sm a-fsq" role="dialog" aria-modal="true" aria-label="전체화면으로 보는걸 추천드려요."><b>전체화면으로 보는걸<br>추천드려요.</b><p class="hp">${touch ? '화면을 위에서 아래로 쓸면' : 'Esc 키를 누르면'} 언제든 돌아와요.</p><div class="wb"><button type="button" class="a-ab" data-x>괜찮아요</button><button type="button" class="a-ab pri" data-fs>전체화면으로 보기</button></div></div>`);
    const y = d.querySelector('[data-fs]'); y.focus({ preventScroll: true });
    y.addEventListener('click', () => { fsNo(false); closeDlg(); try { const r = rq.call(DE); fsOn = true; if (r && r.catch) r.catch(() => { fsOn = false; }); } catch (e) { fsOn = false; } });
  }
  function fsOut() { if (fsOn && fsEl() === DE) { try { const r = (document.exitFullscreen || document.webkitExitFullscreen).call(document); if (r && r.catch) r.catch(() => {}); } catch (e) {} } fsOn = false; }
  const onAuth = () => { if (S && !S.demo && (S.err || !S.D)) load(S.y, true); };

  function mount(el) {
    if (host) unmount(); host = el; inkN = 0; S = fresh(); el.classList.add('jal');
    if (!cssEl) { cssEl = document.createElement('style'); cssEl.id = 'jal-css'; cssEl.textContent = KF + CSS.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[{}])\s*([^{}@]+?)\s*\{/g, (m, a, s) => a + s.split(',').map(x => '.jal ' + x.trim()).join(',') + '{') + OWN; document.head.appendChild(cssEl); }
    el.innerHTML = `<div class="a-root"></div>${navH()}<canvas class="a-snow" aria-hidden="true"></canvas>`; root = el.firstChild; foilOn();
    io = 'IntersectionObserver' in window ? new IntersectionObserver(E => E.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); fillPic(e.target); } }), { root: el, rootMargin: '500px' }) : null;
    el.addEventListener('click', onClick); el.addEventListener('pointerdown', zDrag); el.addEventListener('pointerdown', scratch, true); el.addEventListener('keydown', onKey); addEventListener('resize', bookRe); el.addEventListener('scroll', onScroll, { passive: true }); addEventListener('jam:auth', onAuth);
    stopSnow = snow(el.querySelector('.a-snow')); const want = window.JamAlbumGo; window.JamAlbumGo = null; load(S.y, true).then(() => { if (host !== h0 || !S || !S.D) return; if (want) jump(want); askFs(); }); wake = together(el);
    const h0 = el, go = () => { if (host === h0 && !stopSnd && window.JamCarol) stopSnd = window.JamCarol.mount(el); }; // 캐롤 (album-snd.js)
    if (window.JamCarol) go(); else { const q = document.createElement('script'); q.src = './album-snd.js?v=' + VER; q.onload = go; document.head.appendChild(q); }
  }
  function unmount() { if (!host) return; snSend(); clearTimeout(snT); if (window.JamEgg) window.JamEgg.close(); noCf(); fFlush(); closeDlg(); fsOut(); if (wake) wake(); wake = null; if (stopSnow) stopSnow(); stopSnow = null; if (stopSnd) stopSnd(); stopSnd = null; if (io) io.disconnect(); io = null; host.removeEventListener('click', onClick); host.removeEventListener('pointerdown', zDrag); host.removeEventListener('pointerdown', scratch, true); HS.clear(); removeEventListener('resize', bookRe); if (LF) LF.kill(); LF = BK = null; tkN++; host.removeEventListener('keydown', onKey); host.removeEventListener('scroll', onScroll); removeEventListener('jam:auth', onAuth); host.innerHTML = ''; host = root = null; S = null; }
  window.JamAlbum = { mount, unmount, _read: readSheet };
})();
