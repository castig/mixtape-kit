const GRAIN=(()=>{try{const c=document.createElement("canvas");c.width=c.height=128;const g=c.getContext("2d");const im=g.createImageData(128,128);for(let i=0;i<im.data.length;i+=4){const v=Math.random()*255|0;im.data[i]=im.data[i+1]=im.data[i+2]=v;im.data[i+3]=255}g.putImageData(im,0,0);return`url(${c.toDataURL()})`}catch(e){return"none"}})();
app.style.setProperty("--grain",GRAIN);
const PR=p=>(110+125*p).toFixed(1);
function rtape(p,side){const id="r"+(++cid);const B=side==="B";
 const stripes=B?["#2741c9","#3fe0c5","#ffd23f","#ff4f9a"]:["#ff4f9a","#ffd23f","#3fe0c5","#2741c9"];
 const hub=cx=>`<g class="reel"><circle cx="${cx}" cy="319" r="100" fill="url(#${id}hb)"/><circle cx="${cx}" cy="319" r="99" fill="none" stroke="rgba(0,0,0,.18)" stroke-width="2"/><circle cx="${cx}" cy="319" r="64" fill="none" stroke="rgba(0,0,0,.1)" stroke-width="3"/>
  ${[30,150,270].map(a=>`<rect x="${cx-5}" y="${319-88}" width="10" height="20" rx="4" fill="rgba(0,0,0,.18)" transform="rotate(${a} ${cx} 319)"/>`).join("")}
  <circle cx="${cx}" cy="319" r="40" fill="#140a12"/>${[0,60,120,180,240,300].map(a=>`<path d="M${cx-7} ${319-41}h14l-4 15h-6z" fill="#f3f4f7" transform="rotate(${a} ${cx} 319)"/>`).join("")}</g>`;
 const winShapes=(attrs)=>`<rect x="330" y="262" width="344" height="114" rx="10" ${attrs}/><circle cx="289.5" cy="319" r="95" ${attrs}/><circle cx="714.5" cy="319" r="95" ${attrs}/>`;
 const screw=(x,y)=>`<circle cx="${x}" cy="${y}" r="25" fill="rgba(60,0,30,.28)"/><circle cx="${x}" cy="${y}" r="19" fill="url(#${id}sc)"/><path d="M${x-11} ${y}h22M${x} ${y-11}v22" stroke="#5d616b" stroke-width="4" stroke-linecap="round"/>`;
 /* Long labels shrink to fit the line, and the small print never runs into the squiggle. */
 const label=String(M.label),lsz=Math.min(66,Math.floor(66*17/Math.max(1,label.length)));
 const small="MIXTAPE"+(M.from?" · FROM "+M.from.toUpperCase():"")+(M.year?" · "+M.year:"");
 return`<svg class="r-tape" viewBox="0 0 638 1004" role="img" aria-label="Pink cassette labelled ${esc(M.label)}, side ${side}"><defs>
 <linearGradient id="${id}sh" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#ff79b3"/><stop offset=".5" stop-color="#f4579b"/><stop offset="1" stop-color="#d63e82"/></linearGradient>
 <radialGradient id="${id}hl" cx=".08" cy=".95" r=".9"><stop offset="0" stop-color="#fff" stop-opacity=".32"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
 <radialGradient id="${id}sc" cx=".35" cy=".35" r=".7"><stop offset="0" stop-color="#fbfbfc"/><stop offset=".6" stop-color="#c3c7cf"/><stop offset="1" stop-color="#7a7f89"/></radialGradient>
 <radialGradient id="${id}pk"><stop offset="0" stop-color="#1a100b"/><stop offset=".72" stop-color="#3b2618"/><stop offset=".93" stop-color="#6a4630"/><stop offset="1" stop-color="#2c1b10"/></radialGradient>
 <radialGradient id="${id}hb" cx=".4" cy=".4" r=".75"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#d4d7df"/></radialGradient>
 <linearGradient id="${id}gl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".08"/></linearGradient>
 <pattern id="${id}dt" width="9" height="9" patternUnits="userSpaceOnUse"><circle cx="4.5" cy="4.5" r="2.1" fill="#f6f0e4"/></pattern>
 <clipPath id="${id}lb"><rect x="70" y="44" width="864" height="428" rx="14"/></clipPath>
 <clipPath id="${id}wn">${winShapes("")}</clipPath>
 </defs><g transform="translate(638 0) rotate(90)">
 <rect width="1004" height="638" rx="18" fill="url(#${id}sh)"/><rect width="1004" height="638" rx="18" fill="url(#${id}hl)"/>
 <rect x="3" y="3" width="998" height="632" rx="16" fill="none" stroke="rgba(255,255,255,.38)" stroke-width="4"/><rect x="1" y="1" width="1002" height="636" rx="17" fill="none" stroke="rgba(70,0,35,.5)" stroke-width="2"/>
 <rect x="58" y="32" width="888" height="452" rx="22" fill="none" stroke="rgba(80,0,40,.16)" stroke-width="7"/><rect x="61" y="35" width="882" height="446" rx="20" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="2"/>
 <rect x="70" y="44" width="864" height="428" rx="14" fill="#f6f0e4"/>
 <g clip-path="url(#${id}lb)">
  <path d="M160 100H910M160 140H910" stroke="#2f55d4" stroke-opacity=".4" stroke-width="2"/>
  <rect x="92" y="62" width="54" height="64" rx="4" fill="#14143a"/><text x="119" y="113" text-anchor="middle" font-family="Bungee, Impact, sans-serif" font-size="48" fill="#f6f0e4">${side}</text>
  <text x="172" y="132" font-family="Permanent Marker, cursive" font-size="${lsz}" fill="#2241c9" transform="rotate(-2 172 132)">${esc(label)}</text>
  <text x="912" y="90" text-anchor="end" font-family="Space Mono, monospace" font-weight="700" font-size="17" fill="#14143a" letter-spacing="2">C-${TOTAL/60|0}</text>
  <text x="912" y="132" text-anchor="end" font-family="Space Mono, monospace" font-size="13" fill="#14143a" letter-spacing="2">TYPE I · NORMAL</text>
  ${stripes.map((c,i)=>`<rect x="60" y="${180+i*60}" width="884" height="60" fill="${c}" opacity=".93"/>`).join("")}
  <rect x="66" y="176" width="884" height="60" fill="${stripes[0]}" opacity=".35" style="mix-blend-mode:multiply"/>
  <rect x="60" y="180" width="884" height="240" fill="url(#${id}dt)" opacity=".3"/>
  <text x="100" y="452" font-family="Space Mono, monospace" font-weight="700" font-size="16" fill="#14143a" letter-spacing="2.5" ${small.length>46?`textLength="570" lengthAdjust="spacingAndGlyphs"`:""}>${esc(small)}</text>
  <path d="M760 452q15-20 30 0t30 0t30 0t30 0" fill="none" stroke="#ff4f9a" stroke-width="6" stroke-linecap="round"/>
  <path d="M700 436l14 24h-28z" fill="none" stroke="#2741c9" stroke-width="4"/>
 </g>
 ${winShapes('fill="none" stroke="rgba(40,10,30,.55)" stroke-width="9"')}
 ${winShapes('fill="#20151f"')}
 <g clip-path="url(#${id}wn)">
  <circle data-bind="pL" cx="289.5" cy="319" r="${PR(1-p)}" fill="url(#${id}pk)"/><circle data-bind="pR" cx="714.5" cy="319" r="${PR(p)}" fill="url(#${id}pk)"/>
  <rect x="452" y="282" width="100" height="74" fill="rgba(255,255,255,.08)" stroke="rgba(255,255,255,.25)" stroke-width="2"/>
  ${[0,1,2,3,4,5].map(i=>`<path d="M${462+i*16} 290v${i%5?8:14}" stroke="rgba(255,255,255,.5)" stroke-width="2"/>`).join("")}
  <text x="502" y="345" text-anchor="middle" font-family="Space Mono, monospace" font-size="13" fill="rgba(255,255,255,.55)">0  50  100</text>
  ${hub(289.5)}${hub(714.5)}
  <rect x="190" y="220" width="620" height="200" fill="url(#${id}gl)"/>
 </g>
 <path d="M250 638L292 500H712L754 638Z" fill="url(#${id}sh)"/><path d="M250 638L292 500H712L754 638Z" fill="rgba(80,0,40,.08)"/><path d="M292 500H712" stroke="rgba(255,255,255,.45)" stroke-width="3"/><path d="M250 638L292 500M754 638L712 500" stroke="rgba(80,0,40,.3)" stroke-width="3"/>
 <circle cx="360" cy="582" r="27" fill="#1a0d16"/><circle cx="644" cy="582" r="27" fill="#1a0d16"/><circle cx="360" cy="582" r="27" fill="none" stroke="rgba(255,255,255,.25)" stroke-width="2"/><circle cx="644" cy="582" r="27" fill="none" stroke="rgba(255,255,255,.25)" stroke-width="2"/>
 <rect x="296" y="612" width="44" height="26" fill="#1a0d16"/><rect x="664" y="612" width="44" height="26" fill="#1a0d16"/>
 <rect x="470" y="610" width="64" height="28" fill="#1a0d16"/><rect x="486" y="620" width="32" height="10" fill="#d9d2c2"/>
 <circle cx="420" cy="612" r="10" fill="#1a0d16"/><circle cx="584" cy="612" r="10" fill="#1a0d16"/>
 ${screw(34,34)}${screw(970,34)}${screw(34,604)}${screw(970,604)}${screw(502,548)}
 </g></svg>`}
