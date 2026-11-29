// Upstream neighborhood: flat character builder (locked style, Nov 9 2026)
function shade(h){const n=parseInt(h.slice(1),16),r=n>>16,g=n>>8&255,b=n&255,l=(r*299+g*587+b*114)/1000,f=l<60?v=>Math.min(255,Math.round(v+20)):v=>Math.round(v*.72);return '#'+[r,g,b].map(v=>f(v).toString(16).padStart(2,'0')).join('')}
let cid=0;
const R=v=>Math.round(v*10)/10;
function qpt(p0,c,p2,t){const u=1-t;return [u*u*p0[0]+2*u*t*c[0]+t*t*p2[0],u*u*p0[1]+2*u*t*c[1]+t*t*p2[1]]}
function qsub(p0,c,p2,t){const q0=[p0[0]+(c[0]-p0[0])*t,p0[1]+(c[1]-p0[1])*t],r=qpt(p0,c,p2,t);return `M${R(p0[0])} ${R(p0[1])} Q${R(q0[0])} ${R(q0[1])} ${R(r[0])} ${R(r[1])}`}
function C(o){
 const id='c'+(cid++);
 const leg=o.leg??150,th=o.th??108,sh=o.sh??40,wa=o.wa??34,hp=o.hp??40,hw=o.hw??40,lo=o.lo??Math.min(hp,44),aw=o.aw??17,a=o.al??1,hr=o.hr??9,ss=o.ss??1,hk=o.hk??1,f=leg/150;
 const wy=o.chair?-96:-leg,sy=wy-th,hy=sy-8-40*hk,sk=o.skin,top=o.top,pt=o.pants,hc=o.hair||'#2b1d16',hd=shade(hc),hb=o.hairD||hd,armc=o.coat||o.open||top,cx=o.skirt?15:(lo+10)/2,hs=o.hs;
 const INK='#1d1614';
 const HG=s=>hk===1?s:`<g transform="translate(0 ${hy}) scale(${hk}) translate(0 ${-hy})">${s}</g>`;
 // ---- arms
 const X0=sh+4,Y0=sy+16;
 const armDef=(sd,p)=>{const X=sd*X0;let c,e,tail='',hx,hY;
  if(p==='wave'){c=[X+sd*34*a,Y0-8*a];e=[X+sd*38*a,Y0-60*a];hx=X+sd*39*a;hY=Y0-70*a}
  else if(p==='talk'){c=[X+sd*24*a,Y0+30*a];e=[X+sd*18*a,Y0+58*a];tail=` L${R(X+sd*46*a)} ${R(Y0+38*a)}`;hx=X+sd*54*a;hY=Y0+32*a}
  else if(p==='hold'){c=[X+sd*24*a,Y0+34*a];e=[X+sd*14*a,Y0+62*a];tail=` L${R(X-sd*8*a)} ${R(Y0+50*a)}`;hx=X-sd*15*a;hY=Y0+46*a}
  else if(p==='hip'){const ex=sd*(wa+14),ey=wy-12;c=[X+sd*48*a,(Y0+ey)/2+6];e=[ex,ey];hx=ex-sd*2;hY=ey+3}
  else if(p==='front'){c=[X+sd*8,Y0+50];e=[sd*14,wy-20];hx=sd*8;hY=wy-18}
  else if(p==='rim'){c=[X+sd*18,Y0+34];e=[X+sd*14,Y0+68];hx=X+sd*14;hY=Y0+77}
  else if(p==='belly'){c=[X+sd*30,Y0+36];e=[sd*16,wy-40];hx=sd*10;hY=wy-40}
  else if(p==='under'){c=[X+sd*34,Y0+50];e=[sd*22,wy-2];hx=sd*14;hY=wy}
  else{c=[X+sd*20*a,Y0+42*a];e=[X+sd*18*a,Y0+84*a];hx=X+sd*18*a;hY=Y0+93*a}
  return{p0:[X,Y0],c,e,tail,hx,hY}};
 const hands={};
 const arm=(sd,p)=>{const A=armDef(sd,p);hands[sd]=[A.hx,A.hY];
  const d=`M${R(A.p0[0])} ${R(A.p0[1])} Q${R(A.c[0])} ${R(A.c[1])} ${R(A.e[0])} ${R(A.e[1])}${A.tail}`,bare=o.short||o.roll;
  let s=`<path d="${d}" stroke="${bare?sk:armc}" stroke-width="${aw}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
  if(bare)s+=`<path d="${qsub(A.p0,A.c,A.e,o.roll?.62:.42)}" stroke="${armc}" stroke-width="${aw+3}" stroke-linecap="round" fill="none"/>`;
  if(o.tattoo===sd&&bare){const t=qpt(A.p0,A.c,A.e,.86);s+=`<path d="M${R(t[0]-3)} ${R(t[1]-5)} q5 3 2 9 M${R(t[0]+3)} ${R(t[1]-5)} q-5 3 -2 9 M${R(t[0])} ${R(t[1]-6)} v10" stroke="#2f6f6a" stroke-width="1.8" fill="none" stroke-linecap="round"/>`}
  return s+`<circle cx="${R(A.hx)}" cy="${R(A.hY)}" r="${hr}" fill="${sk}"/>`};
 const hipL=(o.la==='hip'),hipR=(o.ra==='hip');
 // ---- shoes
 const shoe=(sd,x)=>{const sc=o.shoe||'#f4f1ea',so=o.sole||'#c9c1b2';
  const s=o.flat?`<path d="M${sd*(x-12)} -13 H${sd*(x+8)} Q${sd*(x+26)} -12 ${sd*(x+26)} -3 V0 H${sd*(x-12)}Z" fill="${sc}"/>`
   :`<path d="M${sd*(x-13)} -27 H${sd*(x+11)} L${sd*(x+27)} -8 V-6 H${sd*(x-13)}Z" fill="${sc}"/><rect x="${sd>0?x-14:-(x+29)}" y="-7" width="43" height="7" rx="2.5" fill="${so}"/><path d="M${sd*(x+1)} -22 h${sd*8} M${sd*(x+5)} -16 h${sd*8}" stroke="${shade(sc)}" stroke-width="2" stroke-linecap="round"/>`;
  return ss===1?s:`<g transform="translate(${sd*x} 0) scale(${ss}) translate(${-sd*x} 0)">${s}</g>`};
 let g=`<ellipse cx="0" cy="3" rx="${o.chair?86:hp+30}" ry="9" fill="#000" opacity=".1"/>`;
 // ---- legs
 if(o.chair){g+=`<rect x="${-sh-6}" y="${sy+38}" width="${2*sh+12}" height="${wy-sy-20}" rx="8" fill="#3a3f52"/>`;
  for(const sd of[-1,1])g+=`<ellipse cx="${sd*(hp+24)}" cy="-64" rx="17" ry="62" fill="none" stroke="#3a3f52" stroke-width="8"/><ellipse cx="${sd*(hp+28)}" cy="-64" rx="13" ry="54" fill="none" stroke="#aab2c2" stroke-width="3"/><circle cx="${sd*(hp+24)}" cy="-64" r="5" fill="#3a3f52"/><ellipse cx="${sd*30}" cy="-9" rx="6" ry="9" fill="#3a3f52"/>`;
  g+=`<rect x="-36" y="-5" width="72" height="5" rx="2" fill="#3a3f52"/>`+shoe(-1,18)+shoe(1,18);
  g+=`<path d="M-18 ${wy+14} V-24 M18 ${wy+14} V-24" stroke="${pt}" stroke-width="24" stroke-linecap="round"/><rect x="${-hp}" y="${wy-6}" width="${2*hp}" height="30" rx="13" fill="${pt}"/>`}
 else if(o.prosthetic){const KN=-80;g+=shoe(-1,cx)+shoe(1,cx);
  g+=`<path d="M${-cx} ${KN-4} V-24" stroke="${sk}" stroke-width="15" stroke-linecap="round"/><rect x="${cx-10}" y="${KN-4}" width="20" height="30" rx="6" fill="#4a4f60"/><path d="M${cx} ${KN+26} V-24" stroke="#aab2c2" stroke-width="6" stroke-linecap="round"/>`;
  g+=`<path d="M${-wa} ${wy} Q${-hp-1} ${wy+14} ${-hp} ${wy+44} L${-hp+1} ${KN} H-8 L-3 ${wy+70} H3 L8 ${KN} H${hp-1} L${hp} ${wy+44} Q${hp+1} ${wy+14} ${wa} ${wy}Z" fill="${pt}"/><path d="M${-wa+1} ${wy+9} H${wa-1} M0 ${wy+10} V${wy+40} M${-hp+2} ${KN-8} H-8 M8 ${KN-8} H${hp-2} M${-hp+3} ${wy+42} q11 -4 14 -22 M${hp-3} ${wy+42} q-11 -4 -14 -22" stroke="#000" stroke-opacity=".2" stroke-width="2.5" fill="none"/>`}
 else if(o.skirt){g+=`<path d="M-15 -60 V-12 M15 -60 V-12" stroke="${sk}" stroke-width="13" stroke-linecap="round"/>`+shoe(-1,cx)+shoe(1,cx);
  g+=`<path d="M${-wa} ${wy} L${-hp-12} -44 Q0 -34 ${hp+12} -44 L${wa} ${wy}Z" fill="${o.skirt}"/><path d="M${-hp-9} -56 Q0 -46 ${hp+9} -56" stroke="#000" stroke-opacity=".16" stroke-width="2.5" fill="none"/>`}
 else{g+=shoe(-1,cx)+shoe(1,cx);const hipY=wy+44*f,crY=wy+78*f;
  g+=`<path d="M${-wa} ${wy} Q${-hp-1} ${R(wy+14*f)} ${-hp} ${R(hipY)} L${-lo} -26 H-10 L-3 ${R(crY)} H3 L10 -26 H${lo} L${hp} ${R(hipY)} Q${hp+1} ${R(wy+14*f)} ${wa} ${wy}Z" fill="${pt}"/><path d="M${-lo} -34 H-10 M10 -34 H${lo} M${-wa+1} ${R(wy+9*f)} H${wa-1} M0 ${R(wy+10*f)} V${R(wy+40*f)} M${-hp+3} ${R(wy+42*f)} q11 ${R(-4*f)} 14 ${R(-22*f)} M${hp-3} ${R(wy+42*f)} q-11 ${R(-4*f)} -14 ${R(-22*f)}" stroke="#000" stroke-opacity=".22" stroke-width="2.5" fill="none"/>`;
  if(o.cargo)g+=`<rect x="${-hp+1}" y="${R(wy+66*f)}" width="15" height="18" rx="3" fill="#000" opacity=".16"/><rect x="${hp-16}" y="${R(wy+66*f)}" width="15" height="18" rx="3" fill="#000" opacity=".16"/>`}
 // ---- behind the body
 let back='';
 if(hs==='afro')back+=`<circle cx="0" cy="${hy-12}" r="${hw+19}" fill="${hc}"/>`;
 if(hs==='pony')back+=`<path d="M${hw-8} ${hy-30} q34 8 28 54 q-3 16 -14 22 q4 -32 -18 -54Z" fill="${hb}"/>`;
 if(hs==='long'||hs==='longbang'||hs==='braids')back+=`<path d="M${-hw+3} ${hy+18} H${hw-3} V${hy+50} H${-hw+3}Z" fill="${hb}"/>`;
 if(hs==='bob'||hs==='locs'){const B=hs==='locs'?hy+58:hy+40;back+=`<path d="M0 ${hy-48} C${-hw-16} ${hy-50} ${-hw-13} ${hy+6} ${-hw-11} ${B-2} Q${-hw-3} ${B+7} ${-hw+7} ${B} H${hw-7} Q${hw+3} ${B+7} ${hw+11} ${B-2} C${hw+13} ${hy+6} ${hw+16} ${hy-50} 0 ${hy-48}Z" fill="${hc}"/>`}
 if(hs==='curly'){for(const[x,y,r]of[[-34,-30,17],[-12,-44,17],[12,-44,17],[34,-30,17],[-46,-8,16],[46,-8,16],[-48,14,15],[48,14,15],[-44,34,14],[44,34,14]])back+=`<circle cx="${x}" cy="${hy+y}" r="${r}" fill="${hc}"/>`}
 if(hs==='pigtails')back+=`<ellipse cx="${-hw-12}" cy="${hy+14}" rx="13" ry="19" fill="${hc}"/><ellipse cx="${hw+12}" cy="${hy+14}" rx="13" ry="19" fill="${hc}"/>`;
 g+=HG(back);
 if(o.hood)g+=`<ellipse cx="0" cy="${sy+2}" rx="${sh-2}" ry="20" fill="${o.hood}"/>`;
 if(o.pack)g+=`<rect x="${-sh-15}" y="${sy-14}" width="${2*sh+30}" height="${R(th*0.78)}" rx="20" fill="${o.pack}"/><rect x="-14" y="${sy-24}" width="28" height="14" rx="7" fill="none" stroke="${o.pack}" stroke-width="5"/>`;
 if(o.boxpack)g+=`<rect x="${-sh-24}" y="${sy-36}" width="${2*sh+48}" height="${R(th*0.98)}" rx="9" fill="${o.boxpack}"/><path d="M${-sh-24} ${sy-12} H${sh+24}" stroke="#000" stroke-opacity=".18" stroke-width="3"/>`;
 if(o.tote)g+=`<path d="M${sh-4} ${sy} L${sh+8} ${sy+62} M${sh+6} ${sy+4} L${sh+34} ${sy+62}" stroke="${o.tote}" stroke-width="4" fill="none"/><rect x="${sh+2}" y="${sy+60}" width="38" height="44" rx="5" fill="${o.tote}"/>`;
 if(hipL)g+=arm(-1,'hip');if(hipR)g+=arm(1,'hip');
 // ---- torso
 const T=`M${-wa} ${wy+2} C${-wa} ${R(wy-th*0.4)} ${-sh-8} ${sy+50} ${-sh-8} ${sy+14} Q${-sh-4} ${sy-2} ${-sh+16} ${sy-2} H${sh-16} Q${sh+4} ${sy-2} ${sh+8} ${sy+14} C${sh+8} ${sy+50} ${wa} ${R(wy-th*0.4)} ${wa} ${wy+2}Z`;
 const base=o.coat||top;
 g+=`<defs><clipPath id="${id}"><path d="${T}"/></clipPath></defs><path d="${T}" fill="${base}"/>`;
 if(o.dots&&!o.coat)g+=`<defs><pattern id="${id}p" width="13" height="13" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><circle cx="3" cy="3" r="2" fill="${o.dots}"/></pattern></defs><path d="${T}" fill="url(#${id}p)"/>`;
 if(o.stripes&&!o.coat){let L='';for(let y=sy+12;y<wy;y+=14)L+=`M${-sh-12} ${y} H${sh+12} `;g+=`<path d="${L}" stroke="${o.stripes}" stroke-width="4.5" clip-path="url(#${id})"/>`}
 if(o.plaid&&!o.coat){let L='';for(let y=sy+10;y<wy;y+=18)L+=`M${-sh-12} ${y} H${sh+12} `;for(let x=-sh-4;x<sh+8;x+=18)L+=`M${x} ${sy-4} V${wy+2} `;g+=`<path d="${L}" stroke="${o.plaid}" stroke-width="3.5" clip-path="url(#${id})"/>`;if(o.plaid2){let L3='';for(let y=sy+19;y<wy;y+=18)L3+=`M${-sh-12} ${y} H${sh+12} `;for(let x=-sh+5;x<sh+8;x+=18)L3+=`M${x} ${sy-4} V${wy+2} `;g+=`<path d="${L3}" stroke="${o.plaid2}" stroke-width="1.8" clip-path="url(#${id})"/>`}}
 if(o.reflect)g+=`<path d="M${-sh-12} ${sy+44} H${sh+12}" stroke="#e8edf2" stroke-width="7" clip-path="url(#${id})"/>`;
 const plainNeck=!o.vneck&&!o.collar&&hs!=='hijab'&&!o.open&&!o.coat&&!o.clerical&&!o.scarf&&!o.shawl&&!o.mock;
 if(plainNeck)g+=`<path d="M-13 ${sy-2} Q0 ${sy+9} 13 ${sy-2}" stroke="#000" stroke-opacity=".2" stroke-width="3" fill="none"/>`;
 if(!o.overalls&&!o.apron&&!o.chair&&!o.belly&&!o.coat&&!o.toolbelt)g+=`<path d="M${-wa+1} ${wy-5} H${wa-1}" stroke="#000" stroke-opacity=".16" stroke-width="2.5"/>`;
 if(o.icon){const y=sy+46;g+={bolt:`<path d="M3 ${y-13} L-7 ${y+2} H0 L-3 ${y+13} L8 ${y-3} H1Z" fill="#f2c23a"/>`,heart:`<path d="M0 ${y+9} C-16 ${y-3} -7 ${y-13} 0 ${y-5} C7 ${y-13} 16 ${y-3} 0 ${y+9}Z" fill="#e8798a"/>`,star:`<path d="M0 ${y-11} l3 7 l8 1 l-6 5 l2 8 l-7 -4 l-7 4 l2 -8 l-6 -5 l8 -1Z" fill="#f2c23a"/>`,print:`<rect x="-12" y="${y-9}" width="24" height="19" rx="3" fill="#d9d2c4"/><path d="M-8 ${y-3} l4 -3 l4 3 l4 -3 l4 3 M-8 ${y+4} h16" stroke="${top}" stroke-width="2" fill="none" stroke-linejoin="round"/>`,leaf:`<path d="M0 ${y+11} C-12 ${y+2} -8 ${y-9} 0 ${y-13} C8 ${y-9} 12 ${y+2} 0 ${y+11}Z" fill="#f1e6d0"/><path d="M0 ${y+11} V${y-8}" stroke="${top}" stroke-width="2"/>`}[o.icon]||''}
 if(o.open){const L=o.long??8,bx=L>12?hp+3:wa+2;const OP=`M-11 ${sy-2} H${-sh+16} Q${-sh-4} ${sy-2} ${-sh-8} ${sy+14} C${-sh-8} ${sy+50} ${-wa-2} ${R(wy-th*0.4)} ${-wa-2} ${wy+4} L${-bx} ${wy+L} H-13 Q-20 ${sy+50} -11 ${sy-2}Z M11 ${sy-2} H${sh-16} Q${sh+4} ${sy-2} ${sh+8} ${sy+14} C${sh+8} ${sy+50} ${wa+2} ${R(wy-th*0.4)} ${wa+2} ${wy+4} L${bx} ${wy+L} H13 Q20 ${sy+50} 11 ${sy-2}Z`;g+=`<path d="${OP}" fill="${o.open}"/>`;
  if(o.openPlaid){let L2='';for(let y=sy+8;y<wy+L;y+=13)L2+=`M${-sh-12} ${y} H${sh+12} `;for(let x=-sh-6;x<sh+10;x+=13)L2+=`M${x} ${sy-4} V${wy+L} `;g+=`<defs><clipPath id="${id}o"><path d="${OP}"/></clipPath></defs><path d="${L2}" stroke="${o.openPlaid}" stroke-width="2.6" clip-path="url(#${id}o)"/>`}}
 if(o.belly)g+=`<path d="M${-sh-2} ${sy+44} Q${-wa-16} ${wy-30} ${-wa-8} ${wy+6} Q0 ${wy+26} ${wa+8} ${wy+6} Q${wa+16} ${wy-30} ${sh+2} ${sy+44}Z" fill="${top}"/><path d="M${-sh+2} ${sy+48} Q0 ${sy+60} ${sh-2} ${sy+48}" stroke="#000" stroke-opacity=".18" stroke-width="2.5" fill="none"/><path d="M-10 ${sy+54} v10 M0 ${sy+56} v10 M10 ${sy+54} v10" stroke="#000" stroke-opacity=".12" stroke-width="2" stroke-linecap="round"/>`;
 if(o.vneck)g+=`<path d="M-13 ${sy-3} L0 ${sy+20} L13 ${sy-3}Z" fill="${sk}"/><rect x="${sh-22}" y="${sy+36}" width="20" height="18" rx="3" fill="#000" opacity=".14"/>`;
 if(o.vest)g+=`<path d="M-9 ${sy-2} H${-sh+16} Q${-sh-4} ${sy-2} ${-sh-8} ${sy+14} C${-sh-8} ${sy+50} ${-wa-1} ${R(wy-th*0.4)} ${-wa-1} ${wy+4} H-11 Q-18 ${sy+50} -9 ${sy-2}Z M9 ${sy-2} H${sh-16} Q${sh+4} ${sy-2} ${sh+8} ${sy+14} C${sh+8} ${sy+50} ${wa+1} ${R(wy-th*0.4)} ${wa+1} ${wy+4} H11 Q18 ${sy+50} 9 ${sy-2}Z" fill="${o.vest}"/><path d="M${-wa-2} ${wy-22} H-13 M13 ${wy-22} H${wa+2} M${-sh+10} ${sy} V${wy-22} M${sh-10} ${sy} V${wy-22}" stroke="#e8edf2" stroke-width="6"/>`;
 if(o.apron)g+=`<path d="M-14 ${sy-2} L-20 ${sy+36} M14 ${sy-2} L20 ${sy+36}" stroke="${o.apron}" stroke-width="5"/><path d="M-22 ${sy+34} H22 L${wa-4} ${wy-20} V${wy+34} H${-wa+4} V${wy-20}Z" fill="${o.apron}"/><rect x="-16" y="${wy-14}" width="32" height="22" rx="4" fill="#000" opacity=".14"/><path d="M${-wa+4} ${wy-22} h-9 M${wa-4} ${wy-22} h9" stroke="${o.apron}" stroke-width="4" stroke-linecap="round"/>`;
 if(o.overalls)g+=`<path d="M-24 ${sy+34} H24 L${wa} ${wy-12} V${wy+4} H${-wa} V${wy-12}Z" fill="${o.overalls}"/><path d="M-20 ${sy+36} L${-sh+16} ${sy-2} M20 ${sy+36} L${sh-16} ${sy-2}" stroke="${o.overalls}" stroke-width="9" stroke-linecap="round"/><circle cx="-18" cy="${sy+40}" r="3" fill="#e9b44c"/><circle cx="18" cy="${sy+40}" r="3" fill="#e9b44c"/><rect x="-13" y="${sy+50}" width="26" height="20" rx="3" fill="#000" opacity=".14"/>`;
 if(o.coat){const L=o.chair?10:40;g+=`<path d="M${-wa-1} ${wy-12} L${-hp-5} ${wy+L} H${hp+5} L${wa+1} ${wy-12}Z" fill="${o.coat}"/><path d="M0 ${sy+4} V${wy+L}" stroke="#000" stroke-opacity=".22" stroke-width="2.5"/>`;
  if(o.puffer){let Q='';for(let y=sy+30;y<wy+L-6;y+=22)Q+=`M${-hp-8} ${y} H${hp+8} `;g+=`<path d="${Q}" stroke="#000" stroke-opacity=".12" stroke-width="2.5" clip-path="url(#${id}k)"/><defs><clipPath id="${id}k"><path d="${T} M${-wa-1} ${wy-12} L${-hp-5} ${wy+L} H${hp+5} L${wa+1} ${wy-12}Z"/></clipPath></defs>`}
  else g+=`<circle cx="9" cy="${sy+34}" r="2.6" fill="#000" opacity=".3"/><circle cx="9" cy="${sy+58}" r="2.6" fill="#000" opacity=".3"/><circle cx="9" cy="${sy+82}" r="2.6" fill="#000" opacity=".3"/><rect x="${-wa+2}" y="${wy-18}" width="17" height="4" rx="2" fill="#000" opacity=".2"/><rect x="${wa-19}" y="${wy-18}" width="17" height="4" rx="2" fill="#000" opacity=".2"/>`}
 if(o.zip)g+=`<path d="M0 ${sy+2} V${wy}" stroke="#000" stroke-opacity=".25" stroke-width="2.5"/><rect x="-3" y="${sy+10}" width="6" height="9" rx="2" fill="#e8edf2"/>`;
 if(o.steth)g+=`<path d="M-13 ${sy-2} Q-17 ${sy+40} -2 ${sy+46} Q13 ${sy+40} 13 ${sy-2}" stroke="#3a3f52" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="-2" cy="${sy+52}" r="7" fill="#aab2c2"/><circle cx="-2" cy="${sy+52}" r="3" fill="#3a3f52"/>`;
 if(o.badge)g+=`<rect x="${-sh+8}" y="${sy+40}" width="16" height="21" rx="3" fill="#f4f1ea"/><rect x="${-sh+11}" y="${sy+44}" width="10" height="7" rx="2" fill="${o.badge}"/><path d="M${-sh+11} ${sy+55} h10" stroke="#8a8794" stroke-width="2"/>`;
 if(o.pen)g+=`<path d="M${sh-18} ${sy+30} v10" stroke="${o.pen}" stroke-width="3" stroke-linecap="round"/>`;
 if(o.nametag)g+=`<rect x="${-sh+10}" y="${sy+34}" width="22" height="11" rx="2.5" fill="#f4f1ea"/><path d="M${-sh+14} ${sy+39.5} h14" stroke="#8a8794" stroke-width="2"/>`;
 if(o.patch)g+=`<circle cx="${sh-18}" cy="${sy+34}" r="7" fill="${o.patch}"/>`;
 if(o.radio)g+=`<rect x="${-sh+8}" y="${sy+8}" width="12" height="20" rx="3" fill="#1c1a20"/><path d="M${-sh+12} ${sy+8} v-10" stroke="#1c1a20" stroke-width="2.5" stroke-linecap="round"/>`;
 if(o.logo)g+=`<circle cx="0" cy="${sy+52}" r="8" fill="#d9433b"/><path d="M0 ${sy+45} q4 -6 9 -4 q-2 5 -9 4Z M0 ${sy+45} q-4 -6 -9 -4 q2 5 9 4Z" fill="#2f6f3a"/>`;
 if(o.towel){const tx=o.towel*(sh-13);g+=`<rect x="${tx-9}" y="${sy-3}" width="18" height="36" rx="3" fill="#f4f1ea"/><path d="M${tx-9} ${sy+25} h18" stroke="#d9603b" stroke-width="3"/>`}
 if(o.lanyard)g+=`<path d="M-12 ${sy-2} L0 ${sy+50} L12 ${sy-2}" stroke="${o.lanyard}" stroke-width="3" fill="none"/><rect x="-9" y="${sy+48}" width="18" height="24" rx="3" fill="#f4f1ea"/><rect x="-5" y="${sy+53}" width="10" height="8" rx="2" fill="${o.lanyard}"/>`;
 if(o.open&&o.buttons)g+=`<circle cx="17" cy="${sy+40}" r="2.6" fill="${o.buttons}"/><circle cx="17" cy="${sy+58}" r="2.6" fill="${o.buttons}"/><circle cx="16" cy="${sy+76}" r="2.6" fill="${o.buttons}"/>`;
 if(o.open&&o.pockets)g+=`<rect x="${-wa+2}" y="${wy-30}" width="17" height="16" rx="3" fill="#000" opacity=".12"/><rect x="${wa-19}" y="${wy-30}" width="17" height="16" rx="3" fill="#000" opacity=".12"/>`;
 if(o.lapel)g+=`<path d="M-11 ${sy-2} L-22 ${sy+26} L-13 ${sy+40} M11 ${sy-2} L22 ${sy+26} L13 ${sy+40}" stroke="#000" stroke-opacity=".2" stroke-width="2.5" fill="none" stroke-linejoin="round"/>`;
 if(o.collar&&o.buttons)g+=`<circle cx="0" cy="${sy+30}" r="2.2" fill="${o.buttons}"/><circle cx="0" cy="${sy+50}" r="2.2" fill="${o.buttons}"/><circle cx="0" cy="${sy+70}" r="2.2" fill="${o.buttons}"/>`;
 if(o.cpocket)g+=`<rect x="${sh-26}" y="${sy+30}" width="18" height="18" rx="3" fill="#000" opacity=".14"/>`;
 if(o.brooch)g+=`<circle cx="${-sh+18}" cy="${sy+34}" r="5" fill="${o.brooch}"/>`;
 if(o.hoodie)g+=`<path d="M-7 ${sy+8} V${sy+34} M7 ${sy+8} V${sy+34}" stroke="#f4f1ea" stroke-width="2.5" stroke-linecap="round"/><path d="M${-wa+10} ${wy-6} Q${-wa+12} ${wy-34} 0 ${wy-34} Q${wa-12} ${wy-34} ${wa-10} ${wy-6}Z" fill="#000" opacity=".14"/>`;
 if(o.collar)g+=`<path d="M-15 ${sy-4} L-2 ${sy+14} L-20 ${sy+12}Z M15 ${sy-4} L2 ${sy+14} L20 ${sy+12}Z" fill="${o.collar}"/>${(o.apron||o.tie||o.open)?"":`<path d="M0 ${sy+14} V${wy}" stroke="${o.collar}" stroke-width="2.5"/>`}`;
 if(o.tie)g+=`<path d="M-5 ${sy+3} H5 L4 ${sy+11} L8 ${sy+52} L0 ${sy+63} L-8 ${sy+52} L-4 ${sy+11}Z" fill="${o.tie}"/><path d="M-4 ${sy+11} H4" stroke="#000" stroke-opacity=".25" stroke-width="2"/>`;
 if(o.toolbelt)g+=`<rect x="${-wa-3}" y="${wy-8}" width="${2*wa+6}" height="11" rx="3" fill="#6b4a36"/><rect x="-6" y="${wy-9}" width="12" height="13" rx="2" fill="#c9b48a"/><rect x="${-wa-6}" y="${wy+1}" width="22" height="26" rx="4" fill="#7a573f"/><path d="M${-wa} ${wy+4} v-16" stroke="#f2c23a" stroke-width="5" stroke-linecap="round"/><path d="M${-wa+9} ${wy+4} v-13" stroke="#d9433b" stroke-width="4" stroke-linecap="round"/><rect x="${wa-14}" y="${wy+2}" width="17" height="17" rx="4" fill="#f2c23a"/><circle cx="${wa-5.5}" cy="${wy+10.5}" r="3" fill="#6b4a36"/>`;
 if(o.strap){const bw=o.bagW||38,bh=o.bagH||42;g+=`<path d="M${-sh+6} ${sy+2} L${wa+2} ${wy-10}" stroke="${o.strap}" stroke-width="7"/>`;
  if(o.letters)g+=`<rect x="${wa-4}" y="${wy-34}" width="16" height="20" rx="1.5" fill="#fff" transform="rotate(-10 ${wa+4} ${wy-24})"/><rect x="${wa+12}" y="${wy-32}" width="15" height="18" rx="1.5" fill="#f1e6d0" transform="rotate(8 ${wa+19} ${wy-22})"/>`;
  g+=`<rect x="${wa-12}" y="${wy-22}" width="${bw}" height="${bh}" rx="9" fill="${o.strap}"/><path d="M${wa-12} ${wy-8} h${bw}" stroke="#000" stroke-opacity=".2" stroke-width="2.5"/>`}
 if(o.pack||o.boxpack)g+=`<path d="M${-sh+13} ${sy-2} Q${-sh+8} ${sy+34} ${-sh-6} ${sy+60} M${sh-13} ${sy-2} Q${sh-8} ${sy+34} ${sh+6} ${sy+60}" stroke="#000" stroke-opacity=".28" stroke-width="7" fill="none" stroke-linecap="round"/><rect x="${-sh+5}" y="${sy+26}" width="9" height="6" rx="2" fill="#f4f1ea"/><rect x="${sh-14}" y="${sy+26}" width="9" height="6" rx="2" fill="#f4f1ea"/>`;
 if(o.sticker)g+=`<circle cx="${-sh+22}" cy="${sy+40}" r="9" fill="#fff"/><path d="M${-sh+17} ${sy+40} l4 4 l6 -8" stroke="#d9433b" stroke-width="2.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
 // ---- neck and neckwear
 g+=`<rect x="-10" y="${sy-14}" width="20" height="16" fill="${sk}"/>`;
 if(o.mock)g+=`<rect x="-15" y="${sy-9}" width="30" height="15" rx="6" fill="${o.mock}"/>`;
 if(o.coat)g+=`<path d="M-17 ${sy-8} H17 L13 ${sy+8} H-13Z" fill="${o.coat}"/>`;
 if(o.clerical)g+=`<rect x="-15" y="${sy-9}" width="30" height="13" rx="5" fill="${top}"/><rect x="-6" y="${sy-6}" width="12" height="8" rx="1.5" fill="#fff"/>`;
 if(o.pearls)g+=`<path d="M-12 ${sy-1} Q0 ${sy+12} 12 ${sy-1}" stroke="#f4f1ea" stroke-width="4" stroke-dasharray=".1 6" stroke-linecap="round" fill="none"/>`;
 if(o.necklace)g+=`<path d="M-12 ${sy-1} Q0 ${sy+14} 12 ${sy-1}" stroke="${o.necklace}" stroke-width="2.2" fill="none"/>`;
 if(o.phones)g+=`<path d="M-17 ${sy-9} Q0 ${sy+16} 17 ${sy-9}" stroke="#2a2630" stroke-width="5" fill="none" stroke-linecap="round"/><rect x="-25" y="${sy-12}" width="11" height="19" rx="5" fill="${o.phones}"/><rect x="14" y="${sy-12}" width="11" height="19" rx="5" fill="${o.phones}"/>`;
 if(o.scarf)g+=`<rect x="7" y="${sy+4}" width="17" height="50" rx="5" fill="${o.scarf}"/><path d="M10 ${sy+48} v8 M15.500 ${sy+48} v9 M21 ${sy+48} v8" stroke="${shade(o.scarf)}" stroke-width="2" stroke-linecap="round"/><path d="M-21 ${sy-9} Q0 ${sy+2} 21 ${sy-9} L23 ${sy+6} Q0 ${sy+19} -23 ${sy+6}Z" fill="${o.scarf}"/>`;
 // ---- arms and what they hold
 if(!hipL)g+=arm(-1,o.la||'down');if(!hipR)g+=arm(1,o.ra||'down');
 if(o.shawl)g+=`<path d="M-12 ${sy-9} C${-sh+2} ${sy-12} ${-sh-23} ${sy+2} ${-sh-23} ${sy+30} V${sy+52} Q${R(-sh/2)} ${sy+50} 0 ${sy+80} Q${R(sh/2)} ${sy+50} ${sh+23} ${sy+52} V${sy+30} C${sh+23} ${sy+2} ${sh-2} ${sy-12} 12 ${sy-9} L0 ${sy+14}Z" fill="${o.shawl}"/><path d="M${-sh-17} ${sy+44} Q${R(-sh/2)} ${sy+42} 0 ${sy+70} Q${R(sh/2)} ${sy+42} ${sh+17} ${sy+44}" stroke="${o.shawlS||'#f1e6d0'}" stroke-width="3" fill="none"/>`;
 for(const sd of[-1,1]){const pr=sd<0?o.propL:o.propR;if(!pr)continue;const[hx,hY]=hands[sd];let s='';
  if(pr==='book')s=`<rect x="${R(hx-14)}" y="${R(hY-30)}" width="28" height="36" rx="3" fill="${o.propC||'#c44569'}"/><rect x="${R(hx-14)}" y="${R(hY-30)}" width="6" height="36" rx="2" fill="#000" opacity=".2"/><rect x="${R(hx-4)}" y="${R(hY-22)}" width="13" height="5" rx="1.5" fill="#f1e6d0"/>`;
  if(pr==='cup')s=`<path d="M${R(hx-9)} ${R(hY-22)} h18 l-3 28 h-12Z" fill="#f4f1ea"/><rect x="${R(hx-10)}" y="${R(hY-26)}" width="20" height="6" rx="2" fill="#6b4a36"/><path d="M${R(hx-8)} ${R(hY-10)} h16 l-1 10 h-14Z" fill="#b98a5e"/>`;
  if(pr==='notebook')s=`<rect x="${R(hx-12)}" y="${R(hY-26)}" width="24" height="30" rx="2.5" fill="#f4f1ea"/><path d="M${R(hx-8)} ${R(hY-17)} h16 M${R(hx-8)} ${R(hY-11)} h16 M${R(hx-8)} ${R(hY-5)} h10" stroke="#8a8794" stroke-width="1.8"/><path d="M${R(hx-12)} ${R(hY-26)} h24" stroke="#3a3f52" stroke-width="4"/>`;
  if(pr==='phone')s=`<rect x="${R(hx-7)}" y="${R(hY-22)}" width="14" height="26" rx="3.5" fill="#1c1a20"/><rect x="${R(hx-5)}" y="${R(hY-19)}" width="10" height="18" rx="1.5" fill="#7fb6d6"/>`;
  if(pr==='tablet')s=`<rect x="${R(hx-17)}" y="${R(hY-34)}" width="34" height="42" rx="4" fill="#2a2630"/><rect x="${R(hx-13)}" y="${R(hY-30)}" width="26" height="32" rx="2" fill="#dfe9ec"/><path d="M${R(hx-9)} ${R(hY-8)} v-8 M${R(hx-3)} ${R(hY-8)} v-14 M${R(hx+3)} ${R(hY-8)} v-10 M${R(hx+9)} ${R(hY-8)} v-18" stroke="#2f8f8a" stroke-width="3"/>`;
  if(pr==='keys')s=`<circle cx="${R(hx)}" cy="${R(hY+12)}" r="6" fill="none" stroke="#aab2c2" stroke-width="2.5"/><path d="M${R(hx-3)} ${R(hY+17)} l-5 13 M${R(hx+3)} ${R(hY+17)} l4 14" stroke="#c9952f" stroke-width="3.5" stroke-linecap="round"/>`;
  if(pr==='thermos')s=`<rect x="${R(hx-8)}" y="${R(hY-30)}" width="16" height="38" rx="5" fill="#2f6f6a"/><rect x="${R(hx-8)}" y="${R(hY-34)}" width="16" height="10" rx="4" fill="#aab2c2"/>`;
  if(pr==='crate')s=`<rect x="${R(hx-20)}" y="${R(hY-8)}" width="40" height="24" rx="3" fill="#b98a5e"/><path d="M${R(hx-20)} ${R(hY+4)} h40" stroke="#000" stroke-opacity=".2" stroke-width="2.5"/><circle cx="${R(hx-10)}" cy="${R(hY-10)}" r="7" fill="#d9433b"/><circle cx="${R(hx+3)}" cy="${R(hY-12)}" r="7" fill="#e9a23b"/><circle cx="${R(hx+13)}" cy="${R(hY-9)}" r="6" fill="#5a9f5a"/>`;
  g+=s+`<circle cx="${R(hx)}" cy="${R(hY)}" r="${hr}" fill="${sk}"/>`}
 if(o.cane){const[hx,hY]=hands[1];g+=`<path d="M${R(hx-12)} ${R(hY-6)} q4 -10 14 -6 V-2" stroke="#6b4a36" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${R(hx)}" cy="${R(hY)}" r="${hr}" fill="${sk}"/>`}
 if(o.whitecane){const[hx,hY]=hands[1],ex=o.ra==='front'?hx-8:hx+30;g+=`<path d="M${R(hx)} ${R(hY-8)} L${R(ex)} -3" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M${R(hx+(ex-hx)*0.82)} ${R((hY-8)*0.18-3*0.82)} L${R(ex)} -3" stroke="#d9433b" stroke-width="5" stroke-linecap="round"/><circle cx="${R(hx)}" cy="${R(hY)}" r="${hr}" fill="${sk}"/>`}
 // ---- braid (drawn before the head so the join tucks under the side hair)
 if(o.braid){const P0=[-hw+5,hy+16],P1=[-hw-4,sy+2],P2=[-23,sy+54];let Lp=[],Rp=[],ch='';
  for(let i=0;i<=10;i++){const t=i/10,p=qpt(P0,P1,P2,t),q=qpt(P0,P1,P2,Math.min(1,t+.02)),q0=qpt(P0,P1,P2,Math.max(0,t-.02));let tx=q[0]-q0[0],ty=q[1]-q0[1];const n=Math.hypot(tx,ty)||1;tx/=n;ty/=n;const w=8.5-3.2*t;Lp.push([p[0]-ty*w,p[1]+tx*w]);Rp.push([p[0]+ty*w,p[1]-tx*w]);
   if(i>0&&i<10&&i%2===1)ch+=`M${R(p[0]-ty*w)} ${R(p[1]+tx*w)} L${R(p[0]+tx*6)} ${R(p[1]+ty*6)} L${R(p[0]+ty*w)} ${R(p[1]-tx*w)} `}
  g+=`<path d="M${Lp.map(p=>R(p[0])+' '+R(p[1])).join(' L')} L${Rp.reverse().map(p=>R(p[0])+' '+R(p[1])).join(' L')}Z" fill="${hc}"/><path d="${ch}" stroke="${hd}" stroke-width="2" fill="none" stroke-linejoin="round" stroke-linecap="round"/><rect x="-30" y="${sy+52}" width="14" height="6" rx="2.5" fill="${o.tie2||'#2f8f8a'}" transform="rotate(-18 -23 ${sy+55})"/><path d="M-26 ${sy+59} l-3 10 M-21 ${sy+59} l0 11 M-17 ${sy+57} l3 10" stroke="${hc}" stroke-width="3.2" stroke-linecap="round"/>`}
 // ---- head
 let H='';
 if(hs==='hijab')g+=`<path d="M${-hw-7} ${hy+4} Q${-hw-8} ${hy-50} 0 ${hy-50} Q${hw+8} ${hy-50} ${hw+7} ${hy+4} Q${hw+10} ${hy+44} ${sh-6} ${sy+22} Q0 ${sy+34} ${-sh+6} ${sy+22} Q${-hw-10} ${hy+44} ${-hw-7} ${hy+4}Z" fill="${hc}"/>`;
 if(o.ears)H+=`<circle cx="${-hw}" cy="${hy+6}" r="7" fill="${sk}"/><circle cx="${hw}" cy="${hy+6}" r="7" fill="${sk}"/>`;
 H+=o.head==='square'?`<rect x="${-hw}" y="${hy-41}" width="${2*hw}" height="84" rx="30" fill="${sk}"/>`:`<ellipse cx="0" cy="${hy+1}" rx="${hw}" ry="${o.head==='long'?44:41}" fill="${sk}"/>`;
 // long hair that falls in front of the shoulders
 const locks=(L1,L2)=>`<path d="M${-hw-3} ${hy-8} C${-hw-15} ${hy+28} ${-hw-15} ${hy+L1-34} ${-hw-11} ${hy+L1-8} Q${-hw-3} ${hy+L1+5} ${-hw+6} ${hy+L1-10} C${-hw+11} ${hy+L1-40} ${-hw+7} ${hy+32} ${-hw+3} ${hy+8}Z M${hw+3} ${hy-8} C${hw+15} ${hy+28} ${hw+15} ${hy+L2-34} ${hw+11} ${hy+L2-8} Q${hw+3} ${hy+L2+5} ${hw-6} ${hy+L2-10} C${hw-11} ${hy+L2-40} ${hw-7} ${hy+32} ${hw-3} ${hy+8}Z" fill="${hc}"/>`;
 const cap=(b)=>`<path d="M${-hw-1} ${hy+b} C${-hw-5} ${hy-66} ${hw+5} ${hy-66} ${hw+1} ${hy+b} Q${hw-6} ${hy-26} 0 ${hy-28} Q${-hw+6} ${hy-26} ${-hw-1} ${hy+b}Z" fill="${hc}"/>`;
 if(hs==='afro')H+=`<path d="M${-hw-1} ${hy-4} Q${-hw+2} ${hy-44} 0 ${hy-44} Q${hw-2} ${hy-44} ${hw+1} ${hy-4} Q0 ${hy-34} ${-hw-1} ${hy-4}Z" fill="${hc}"/>`;
 if(hs==='short'||hs==='bun'||hs==='pigtails')H+=cap(-2);
 if(hs==='bun')H+=`<circle cx="0" cy="${hy-54}" r="15" fill="${hc}"/><path d="M-10 ${hy-50} q10 8 20 0" stroke="${hd}" stroke-width="2" fill="none"/>`;
 if(hs==='pigtails')H+=`<rect x="${-hw-8}" y="${hy-6}" width="9" height="6" rx="2" fill="${o.tie2||'#e9b44c'}"/><rect x="${hw-1}" y="${hy-6}" width="9" height="6" rx="2" fill="${o.tie2||'#e9b44c'}"/><path d="M0 ${hy-48} V${hy-28}" stroke="${hd}" stroke-width="2"/>`;
 if(hs==='fade')H+=`<path d="M${-hw+1} ${hy-12} Q${-hw+2} ${hy-45} 0 ${hy-45} Q${hw-2} ${hy-45} ${hw-1} ${hy-12} Q0 ${hy-30} ${-hw+1} ${hy-12}Z" fill="${hc}"/>`;
 if(hs==='crop')H+=`<path d="M${-hw} ${hy-6} C${-hw-3} ${hy-64} ${hw+3} ${hy-64} ${hw} ${hy-6} C${hw-10} ${hy-31} ${-hw+10} ${hy-31} ${-hw} ${hy-6}Z" fill="${hc}"/>`;
 if(hs==='hightop')H+=`<path d="M${-hw+2} ${hy-10} L${-hw+5} ${hy-60} Q${-hw+5} ${hy-68} ${-hw+14} ${hy-68} H${hw-14} Q${hw-5} ${hy-68} ${hw-5} ${hy-60} L${hw-2} ${hy-10} Q0 ${hy-32} ${-hw+2} ${hy-10}Z" fill="${hc}"/>`;
 if(hs==='part')H+=`<path d="M${-hw-1} ${hy+2} C${-hw-5} ${hy-68} ${hw+7} ${hy-68} ${hw+1} ${hy+2} C${hw-3} ${hy-18} ${hw-10} ${hy-30} ${-hw+15} ${hy-29} C${-hw+7} ${hy-24} ${-hw+2} ${hy-12} ${-hw-1} ${hy+2}Z" fill="${hc}"/><path d="M${-hw+15} ${hy-29} q3 -9 11 -14" stroke="${hd}" stroke-width="2" fill="none" stroke-linecap="round"/>`;
 if(hs==='quiff')H+=`<path d="M${-hw-1} ${hy-4} C${-hw-6} ${hy-58} ${hw+9} ${hy-76} ${hw+1} ${hy-4} C${hw-3} ${hy-24} ${hw-10} ${hy-39} ${-hw+18} ${hy-37} C${-hw+9} ${hy-32} ${-hw+3} ${hy-18} ${-hw-1} ${hy-4}Z" fill="${hc}"/>`;
 if(hs==='tousle')H+=`<path d="M${-hw-1} ${hy-2} C${-hw-7} ${hy-40} ${-hw+4} ${hy-63} -15 ${hy-60} C-9 ${hy-71} 9 ${hy-72} 16 ${hy-61} C${hw-2} ${hy-64} ${hw+9} ${hy-40} ${hw+1} ${hy-2} C${hw-4} ${hy-20} ${hw-12} ${hy-31} 4 ${hy-31} C${-hw+12} ${hy-31} ${-hw+4} ${hy-20} ${-hw-1} ${hy-2}Z" fill="${hc}"/>`;
 if(o.temple)H+=`<path d="M${-hw-1} ${hy-3} C${-hw-4} ${hy-16} ${-hw-3} ${hy-27} ${-hw+3} ${hy-34} C${-hw+5} ${hy-23} ${-hw+3} ${hy-12} ${-hw-1} ${hy-3}Z M${hw+1} ${hy-3} C${hw+4} ${hy-16} ${hw+3} ${hy-27} ${hw-3} ${hy-34} C${hw-5} ${hy-23} ${hw-3} ${hy-12} ${hw+1} ${hy-3}Z" fill="${o.temple}"/>`;
 if(hs==='sides'||hs==='tucked')H+=`<path d="M${-hw-2} ${hy+8} q-6 -24 6 -32 q0 20 2 32Z M${hw+2} ${hy+8} q6 -24 -6 -32 q0 20 -2 32Z" fill="${hc}"/>`;
 if(hs==='tucked')H+=`<path d="M${-hw-2} ${hy-22} Q${-hw-6} ${hy+6} ${-hw+1} ${hy+26} Q${-hw+9} ${hy+6} ${-hw+11} ${hy-24}Z M${hw+2} ${hy-22} Q${hw+6} ${hy+2} ${hw} ${hy+14} Q${hw-8} ${hy+2} ${hw-11} ${hy-24}Z" fill="${hc}"/>`;
 if(hs==='curls'){for(let an=-80;an<=80;an+=26.6){const r=an*Math.PI/180;H+=`<circle cx="${R(Math.sin(r)*(hw-3))}" cy="${R(hy+2-Math.cos(r)*(hw-2))}" r="14" fill="${hc}"/>`}}
 if(hs==='curly'){for(const x of[-27,-9,9,27])H+=`<circle cx="${x}" cy="${hy-32-(Math.abs(x)<10?4:0)}" r="13" fill="${hc}"/>`}
 if(hs==='bob'||hs==='locs')H+=`<path d="M${-hw-3} ${hy+30} C${-hw-9} ${hy-76} ${hw+9} ${hy-76} ${hw+3} ${hy+30} C${hw-1} ${hy+4} ${hw-12} ${hy-22} ${o.bangs?0:-8} ${hy-30} C${-hw+12} ${hy-22} ${-hw+1} ${hy+4} ${-hw-3} ${hy+30}Z" fill="${hc}"/>`;
 if(hs==='longbang')H+=locks(o.L1||84,o.L2||84)+`<path d="M${-hw-3} ${hy+30} C${-hw-10} ${hy-76} ${hw+10} ${hy-76} ${hw+3} ${hy+30} C${hw-1} ${hy+4} ${hw-7} ${hy-10} ${hw-8} ${hy-15} H${-hw+8} C${-hw+7} ${hy-10} ${-hw+1} ${hy+4} ${-hw-3} ${hy+30}Z" fill="${hc}"/>`;
 if(hs==='long'||hs==='braids')H+=locks(o.L1||98,o.L2||90)+`<path d="M0 ${hy-47} C${-hw-8} ${hy-50} ${-hw-5} ${hy-6} ${-hw-4} ${hy+32} C${-hw} ${hy+4} ${-hw+12} ${hy-22} 0 ${hy-32} C${hw-12} ${hy-22} ${hw} ${hy+4} ${hw+4} ${hy+32} C${hw+5} ${hy-6} ${hw+8} ${hy-50} 0 ${hy-47}Z" fill="${hc}"/>`;
 if(hs==='braids'){const L1=o.L1||98,L2=o.L2||90;H+=`<circle cx="${-hw-7}" cy="${hy+L1-2}" r="3.2" fill="#e9b44c"/><circle cx="${-hw+2}" cy="${hy+L1-4}" r="3.2" fill="#e9b44c"/><circle cx="${hw+7}" cy="${hy+L2-2}" r="3.2" fill="#e9b44c"/><circle cx="${hw-2}" cy="${hy+L2-4}" r="3.2" fill="#e9b44c"/>`}
 if(hs==='hijab')H+=`<path d="M${-hw-1} ${hy+10} Q${-hw-4} ${hy-48} 0 ${hy-47} Q${hw+4} ${hy-48} ${hw+1} ${hy+10} Q${hw-5} ${hy-30} 0 ${hy-31} Q${-hw+5} ${hy-30} ${-hw-1} ${hy+10}Z" fill="${hc}"/>`;
 if(hs==='pony')H+=`<path d="M${-hw-1} ${hy-2} Q${-hw-2} ${hy-47} 0 ${hy-47} Q${hw+2} ${hy-47} ${hw+1} ${hy-2} Q${hw-4} ${hy-24} 8 ${hy-32} Q${-hw+8} ${hy-26} ${-hw-1} ${hy-2}Z" fill="${hc}"/>`;
 if(!o.hat||o.hat==='sun'){const L1=o.L1||98,L2=o.L2||90;const SL={afro:`M-30 ${hy-52} q6 -8 14 -4 M6 ${hy-62} q8 -4 14 4 M34 ${hy-44} q8 2 10 10 M-48 ${hy-26} q-2 -10 6 -14 M-14 ${hy-40} q6 -6 12 0`,
  short:`M-10 ${hy-44} Q-26 ${hy-38} -32 ${hy-22} M8 ${hy-45} Q24 ${hy-40} 31 ${hy-24}`,bun:`M-10 ${hy-44} Q-26 ${hy-38} -32 ${hy-22} M8 ${hy-45} Q24 ${hy-40} 31 ${hy-24}`,
  quiff:`M${-hw+18} ${hy-37} q4 -9 13 -13 M6 ${hy-52} q12 2 20 12`,
  tousle:`M-16 ${hy-56} q4 12 -4 22 M0 ${hy-62} q6 12 0 26 M16 ${hy-57} q6 10 2 22`,
  fade:`M-14 ${hy-42} q14 -5 28 0`,crop:`M-18 ${hy-44} q8 -6 16 -2 M6 ${hy-48} q8 -2 14 6`,hightop:`M-18 ${hy-62} v8 M0 ${hy-64} v8 M18 ${hy-62} v8`,
  pony:`M-6 ${hy-45} Q-26 ${hy-38} -33 ${hy-18} M12 ${hy-44} Q26 ${hy-38} 32 ${hy-22} M${hw+12} ${hy-12} q9 14 5 32`,
  curls:`M-28 ${hy-34} q5 -8 12 -3 M-4 ${hy-44} q6 -7 12 0 M20 ${hy-36} q8 -4 11 4 M-40 ${hy-10} q-2 -8 5 -11 M36 ${hy-12} q6 2 6 9`,
  curly:`M-32 ${hy-38} q5 -8 12 -3 M-4 ${hy-46} q6 -7 12 0 M22 ${hy-40} q8 -4 11 4 M-50 ${hy+4} q-3 -8 4 -12 M48 ${hy+2} q6 2 5 10 M-48 ${hy+30} q-2 -7 4 -10 M46 ${hy+28} q6 2 4 9`,
  bob:`M-10 ${hy-44} Q-30 ${hy-34} -37 ${hy+2} M10 ${hy-45} Q30 ${hy-36} 37 ${hy+2}`,
  locs:`M-22 ${hy-42} Q-34 ${hy-20} -38 ${hy+14} M-8 ${hy-45} Q-22 ${hy-30} -27 ${hy-18} M22 ${hy-42} Q34 ${hy-20} 38 ${hy+14} M8 ${hy-45} Q22 ${hy-30} 27 ${hy-18} M${-hw-6} ${hy+20} V${hy+52} M${hw+6} ${hy+20} V${hy+52}`,
  longbang:`M-20 ${hy-44} Q-30 ${hy-34} -31 ${hy-18} M20 ${hy-44} Q30 ${hy-34} 31 ${hy-18}`,
  long:`M0 ${hy-47} V${hy-33} M-12 ${hy-42} Q-34 ${hy-28} -40 ${hy+12} M12 ${hy-42} Q34 ${hy-28} 40 ${hy+12} M${-hw-6} ${hy+36} Q${-hw-8} ${hy+60} ${-hw-5} ${hy+L1-22} M${hw+6} ${hy+36} Q${hw+8} ${hy+58} ${hw+5} ${hy+L2-22}`,
  braids:`M0 ${hy-47} V${hy-33} M-14 ${hy-43} Q-32 ${hy-30} -38 ${hy+8} M14 ${hy-43} Q32 ${hy-30} 38 ${hy+8} M${-hw-8} ${hy+24} V${hy+L1-10} M${-hw-1} ${hy+24} V${hy+L1-12} M${hw+8} ${hy+24} V${hy+L2-10} M${hw+1} ${hy+24} V${hy+L2-12}`,
  hijab:`M${-hw+4} ${hy-24} Q0 ${hy-36} ${hw-4} ${hy-24} M${-hw-2} ${hy+34} Q${-hw+6} ${sy+10} -8 ${sy+22} M${hw+2} ${hy+34} Q${hw-10} ${sy+6} 10 ${sy+24}`}[hs];
  if(SL&&!(o.hat==='sun'))H+=`<path d="${SL}" stroke="${hd}" stroke-width="2" fill="none" stroke-linecap="round"/>`}
 if(o.clip)H+=`<rect x="${hw-20}" y="${hy-27}" width="13" height="5" rx="2" fill="${o.clip}" transform="rotate(-14 ${hw-14} ${hy-25})"/>`;
 if(o.beard){const bl=o.beardLen??47;H+=`<path d="M${-hw+1} ${hy+2} C${-hw+5} ${hy+17} -21 ${hy+18} -12 ${hy+16} Q0 ${hy+11} 12 ${hy+16} C21 ${hy+18} ${hw-5} ${hy+17} ${hw-1} ${hy+2} Q${hw-1} ${hy+bl-5} 0 ${hy+bl} Q${-hw+1} ${hy+bl-5} ${-hw+1} ${hy+2}Z" fill="${o.beard}"/>`}
 // face
 const bc=o.brow||hc,ex=o.ex||'soft',lip=o.lip||'#9a4a4a';
 if(!o.shades)H+=`<path d="M-24 ${hy-10} q8 -5 15 -2 M9 ${hy-12} q7 -3 15 2" stroke="${bc}" stroke-width="${o.bw||3}" fill="none" stroke-linecap="round"/>`+(ex==='laugh'?`<path d="M-20 ${hy+7} q5 -6 10 0 M10 ${hy+7} q5 -6 10 0" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>`:`<circle cx="-15" cy="${hy+5}" r="3.8" fill="${INK}"/><circle cx="15" cy="${hy+5}" r="3.8" fill="${INK}"/>`);
 if(o.glasses)H+=`<g fill="none" stroke="${o.glasses}" stroke-width="${o.gw||2.4}"><circle cx="-15" cy="${hy+5}" r="11.5"/><circle cx="15" cy="${hy+5}" r="11.5"/><path d="M-3.5 ${hy+4} h7"/></g>`;
 if(o.rect)H+=`<g fill="none" stroke="${o.rect}" stroke-width="${o.gw||2.6}"><rect x="-28" y="${hy-4}" width="24" height="17" rx="4"/><rect x="4" y="${hy-4}" width="24" height="17" rx="4"/><path d="M-4 ${hy+3} h8"/></g>`;
 if(o.shades)H+=`<rect x="-28" y="${hy-5}" width="24" height="18" rx="8" fill="#1d1a20"/><rect x="4" y="${hy-5}" width="24" height="18" rx="8" fill="#1d1a20"/><path d="M-5 ${hy+2} h10" stroke="#1d1a20" stroke-width="3"/>`;
 H+={soft:`<path d="M-7 ${hy+25} q7 5 14 0" stroke="${lip}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`,smile:`<path d="M-9 ${hy+23} Q0 ${hy+34} 9 ${hy+23}Z" fill="#fff" stroke="${lip}" stroke-width="2.4" stroke-linejoin="round"/>`,laugh:`<path d="M-10 ${hy+22} Q0 ${hy+38} 10 ${hy+22}Z" fill="#7a2f33" stroke="${lip}" stroke-width="2.4" stroke-linejoin="round"/>`,talk:`<ellipse cx="0" cy="${hy+27}" rx="5.5" ry="4.5" fill="#7a2f33" stroke="${lip}" stroke-width="2"/>`,think:`<path d="M-2 ${hy+27} h10" stroke="${lip}" stroke-width="2.4" stroke-linecap="round"/>`,concern:`<path d="M-6 ${hy+28} q6 -4 12 0" stroke="${lip}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`,surprise:`<ellipse cx="0" cy="${hy+27}" rx="4" ry="5" fill="#7a2f33"/>`}[ex]||'';
 if(o.stache)H+=`<path d="M-13 ${hy+20} q13 -8 26 0 q-13 5 -26 0Z" fill="${o.stache}"/>`;
 // hats (drawn after the face so a brim can sit just above the brows)
 const hc2=o.hatc||'#3a4a78';
 if(o.hat==='hard')H+=`<path d="M${-hw-3} ${hy-20} Q${-hw-2} ${hy-66} 0 ${hy-66} Q${hw+2} ${hy-66} ${hw+3} ${hy-20}Z" fill="${hc2}"/><rect x="${-hw-11}" y="${hy-27}" width="${2*hw+22}" height="9" rx="4.5" fill="${hc2}"/><path d="M0 ${hy-66} V${hy-28}" stroke="#000" stroke-opacity=".15" stroke-width="6"/>`;
 if(o.hat==='sun')H+=`<ellipse cx="0" cy="${hy-28}" rx="${hw+32}" ry="10" fill="${hc2}"/><path d="M${-hw+5} ${hy-30} Q${-hw+7} ${hy-70} 0 ${hy-70} Q${hw-7} ${hy-70} ${hw-5} ${hy-30}Z" fill="${hc2}"/><path d="M${-hw+5} ${hy-35} H${hw-5}" stroke="#000" stroke-opacity=".2" stroke-width="6"/>`;
 if(o.hat==='beanie')H+=`<path d="M${-hw-3} ${hy-18} Q${-hw-2} ${hy-66} 0 ${hy-66} Q${hw+2} ${hy-66} ${hw+3} ${hy-18}Z" fill="${hc2}"/><rect x="${-hw-5}" y="${hy-31}" width="${2*hw+10}" height="15" rx="6" fill="${shade(hc2)}"/>`;
 if(o.hat==='cap')H+=`<path d="M${-hw-2} ${hy-20} Q${-hw-1} ${hy-64} 0 ${hy-64} Q${hw+1} ${hy-64} ${hw+2} ${hy-20}Z" fill="${hc2}"/><path d="M${-hw-2} ${hy-21} Q0 ${hy-34} ${hw+2} ${hy-21} Q0 ${hy-9} ${-hw-2} ${hy-21}Z" fill="${shade(hc2)}"/><circle cx="0" cy="${hy-64}" r="3" fill="${shade(hc2)}"/>`;
 if(o.hat==='helmet')H+=`<path d="M${-hw-5} ${hy-14} Q${-hw-6} ${hy-66} 0 ${hy-66} Q${hw+6} ${hy-66} ${hw+5} ${hy-14} Q0 ${hy-30} ${-hw-5} ${hy-14}Z" fill="${hc2}"/><path d="M-16 ${hy-58} V${hy-32} M0 ${hy-61} V${hy-34} M16 ${hy-58} V${hy-32}" stroke="#000" stroke-opacity=".28" stroke-width="5" stroke-linecap="round"/><path d="M${-hw+1} ${hy-10} Q${-hw+4} ${hy+30} 0 ${hy+43} Q${hw-4} ${hy+30} ${hw-1} ${hy-10}" stroke="#2a2630" stroke-width="2" fill="none"/>`;
 if(o.earring)H+=`<circle cx="${-hw+1}" cy="${hy+20}" r="5" fill="none" stroke="#e9b44c" stroke-width="2.6"/><circle cx="${hw-1}" cy="${hy+20}" r="5" fill="none" stroke="#e9b44c" stroke-width="2.6"/>`;
 if(o.stud)H+=`<circle cx="${hw-1}" cy="${hy+16}" r="2.8" fill="#e9b44c"/>`;
 return g+HG(H)}

// Meredith, the host (locked model)
const K={sk:'#f5d3b8',hair:'#8a1226',hairD:'#6a0c1c',brow:'#3d1a18',gl:'#a9794e',lip:'#9a4a4a',blk:'#26232a',sw:'#7a3b2a',over:'#9a8672',overD:'#5e4f42',jn:'#27344f',jnD:'#1c2640',bootB:'#2b272e',bootW:'#f4f1ea',silver:'#d5d9df',bag:'#15131a',sung:'#5a1420'};
let uid=0;
function M(o={}){const SD=o.sit?88:0,sy=-284,hy=-332,of=o.outfit||'black',ex=o.ex||'soft',la=o.la||'down',ra=o.ra||'down',id='u'+(uid++);
 const top=of==='sweater'?K.sw:K.blk;
 const ARM={down:sd=>[`M${sd*48} ${sy+16} Q${sd*72} ${sy+60} ${sd*70} ${sy+104}`,sd*70,sy+113,sd*61,sy+42],
  hip:sd=>[`M${sd*48} ${sy+16} Q${sd*98} ${sy+50} ${sd*88} ${sy+74} Q${sd*80} ${sy+92} ${sd*60} ${sy+96}`,sd*57,sy+98,sd*72,sy+36],
  wave:sd=>[`M${sd*48} ${sy+16} Q${sd*84} ${sy+8} ${sd*88} ${sy-46}`,sd*89,sy-56,sd*70,sy+14],
  talk:sd=>[`M${sd*48} ${sy+16} Q${sd*76} ${sy+46} ${sd*70} ${sy+76} L${sd*98} ${sy+56}`,sd*106,sy+50,sd*63,sy+40]};
 const arm=(sd,p)=>{const [d,hx,hY,ex_,ey]=ARM[p](sd);return `<path d="${d}" stroke="${top}" stroke-width="19" stroke-linecap="round" stroke-linejoin="round" fill="none"/>${of==='over'?`<path d="M${sd*49} ${sy+15} L${ex_} ${ey}" stroke="${K.over}" stroke-width="24" stroke-linecap="round"/>`:''}<circle cx="${hx}" cy="${hY}" r="9.500" fill="${K.sk}"/>`};
 let g=`<ellipse cx="0" cy="3" rx="82" ry="9" fill="#000" opacity=".1"/>`;
 // combat boots: chunky sole, laces
 const B=o.boots==='white'?['#f4f1ea','#c9c1b2','#b3ab9c']:['#2b272e','#131116','#8a8794'];
 const boot=sd=>`<path d="M${sd*47} -44 H${sd*15} V-7 H${sd*63} Q${sd*64} -23 ${sd*47} -25Z" fill="${B[0]}"/><rect x="${sd>0?13:-66}" y="-8" width="53" height="8" rx="2.500" fill="${B[1]}"/><path d="M${sd*47} -26 h${-sd*11} M${sd*49} -19 h${-sd*11} M${sd*53} -13 h${-sd*11}" stroke="${B[2]}" stroke-width="2.200" stroke-linecap="round"/>`;
 // sitting: the lap faces us at Rosa's seated height and the shins come straight down to the boots. Everything above the waist moves down by SD.
 if(SD){g+=boot(-1)+boot(1)+`<path d="M-39 -100 V-30 M39 -100 V-30" stroke="${K.jn}" stroke-width="36"/><path d="M-56 -38 H-22 M22 -38 H56" stroke="${K.jnD}" stroke-width="2.5"/><rect x="-64" y="-120" width="128" height="40" rx="15" fill="${K.jn}"/><path d="M0 -112 V-92" stroke="${K.jnD}" stroke-width="2.5"/><g transform="translate(0 ${SD})">`}
 else{
 g+=boot(-1)+boot(1);
 // jeans
 g+=`<path d="M-41 -198 Q-64 -180 -63 -146 Q-62 -100 -50 -64 L-48 -30 H-12 Q-8 -72 -3 -116 H3 Q8 -72 12 -30 H48 L50 -64 Q62 -100 63 -146 Q64 -180 41 -198Z" fill="${K.jn}"/><path d="M-43 -190 H43 M-48 -38 H-12 M12 -38 H48 M0 -188 V-158" stroke="${K.jnD}" stroke-width="2.500" fill="none"/>`;
 }
 // back hair
 g+=`<path d="M0 ${hy-48} C-42 ${hy-52} -54 ${hy-20} -52 ${hy+20} C-52 ${hy+58} -60 ${hy+80} -62 ${hy+104} L-48 ${hy+95} L-40 ${hy+110} H40 L48 ${hy+95} L62 ${hy+104} C60 ${hy+80} 52 ${hy+58} 52 ${hy+20} C54 ${hy-20} 42 ${hy-52} 0 ${hy-48}Z" fill="${K.hairD}"/>`;
 if(la==='hip')g+=arm(-1,'hip');if(ra==='hip')g+=arm(1,'hip');
 if(o.bag)g+=`<path d="M42 ${sy+2} Q62 ${sy+26} 66 ${sy+56}" stroke="${K.bag}" stroke-width="6" fill="none"/><rect x="46" y="${sy+52}" width="44" height="40" rx="12" fill="${K.bag}"/>`;
 const torso=`M-41 -196 Q-37 -216 -50 -238 Q-58 -254 -54 ${sy+14} Q-50 ${sy-2} -30 ${sy-2} H30 Q50 ${sy-2} 54 ${sy+14} Q58 -254 50 -238 Q37 -216 41 -196Z`;
 if(of==='sweater'){g+=`<defs><clipPath id="${id}"><path d="M-50 -186 Q-50 -232 -57 ${sy+14} Q-52 ${sy-2} -30 ${sy-2} H30 Q52 ${sy-2} 57 ${sy+14} Q50 -232 50 -186 Q0 -178 -50 -186Z"/></clipPath></defs><g clip-path="url(#${id})"><rect x="-70" y="${sy-10}" width="140" height="120" fill="${K.sw}"/><path d="M-70 ${sy+34} H70" stroke="#f1e6d0" stroke-width="9"/><path d="M-70 ${sy+34} H70" stroke="${K.sw}" stroke-width="3" stroke-dasharray="5 6"/><path d="M-70 ${sy+45} H70" stroke="#4f7fbf" stroke-width="6"/><path d="M-70 ${sy+57} H70" stroke="#d9603b" stroke-width="12"/><path d="M-70 ${sy+70} H70" stroke="#e9a23b" stroke-width="9"/><path d="M-70 ${sy+80} H70" stroke="#f1e6d0" stroke-width="5"/><path d="M-70 ${sy+80} H70" stroke="${K.sw}" stroke-width="2.500" stroke-dasharray="4 5"/></g>`}
 else{g+=`<path d="${torso}" fill="${K.blk}"/><path d="M-24 ${sy-3} H24 Q22 ${sy+24} 0 ${sy+26} Q-22 ${sy+24} -24 ${sy-3}Z" fill="${K.sk}"/>`}
 g+=`<rect x="-10" y="${sy-14}" width="20" height="16" fill="${K.sk}"/>`;
 if(of==='sweater')g+=`<rect x="-16" y="${sy-9}" width="32" height="16" rx="6" fill="${K.sw}"/>`;
 else g+=`<path d="M-13 ${sy-2} Q0 ${sy+15} 13 ${sy-2}" stroke="${K.silver}" stroke-width="2.200" fill="none"/>`;
 if(of==='over'){g+=`<defs><pattern id="${id}p" width="9" height="9" patternUnits="userSpaceOnUse"><rect width="9" height="9" fill="${K.over}"/><circle cx="2.200" cy="2.200" r="1.300" fill="#f1e6d0"/><circle cx="6.700" cy="6.700" r="1.300" fill="${K.overD}"/></pattern></defs><path d="M-13 ${sy-2} H-30 Q-52 ${sy-2} -58 ${sy+14} Q-56 -232 -53 -174 L-15 -170 Q-22 -230 -13 ${sy-2}Z M13 ${sy-2} H30 Q52 ${sy-2} 58 ${sy+14} Q56 -232 53 -174 L15 -170 Q22 -230 13 ${sy-2}Z" fill="url(#${id}p)"/>`}
 if(la!=='hip')g+=arm(-1,la);if(ra!=='hip')g+=arm(1,ra);
 // ---- what the host holds: a litter picker or a trash bag, best with that arm down. Drawn over the arm, then the hand again on top.
 for(const sd of[-1,1]){const pr=sd<0?o.propL:o.propR;if(!pr)continue;const A=ARM[sd<0?la:ra](sd),hx=A[1],hY=A[2],R=v=>Math.round(v*10)/10;let s='';
  if(pr==='picker'){const ex=hx+sd*44,ey=-8-SD,L=Math.hypot(ex-hx,ey-hY),d=[(ex-hx)/L,(ey-hY)/L],n=[-d[1],d[0]],P2=(x,y)=>`${R(x)} ${R(y)}`,pc=o.pickC||'#e9b44c';   // a litter picker held at the side, its jaws just off the ground
   s=`<path d="M${P2(hx,hY)} L${P2(ex-d[0]*10,ey-d[1]*10)}" stroke="#9aa3ad" stroke-width="5" stroke-linecap="round"/><path d="M${P2(ex-d[0]*14,ey-d[1]*14)} L${P2(ex+n[0]*6,ey+n[1]*6)} M${P2(ex-d[0]*14,ey-d[1]*14)} L${P2(ex-n[0]*6,ey-n[1]*6)}" stroke="#3a3540" stroke-width="4" stroke-linecap="round"/><path d="M${P2(hx-d[0]*20,hY-d[1]*20)} L${P2(hx+d[0]*10,hY+d[1]*10)}" stroke="${pc}" stroke-width="12" stroke-linecap="round"/><path d="M${P2(hx+d[0]*4+n[0]*sd*9,hY+d[1]*4+n[1]*sd*9)} l${R(d[0]*8)} ${R(d[1]*8)}" stroke="${pc}" stroke-width="5" stroke-linecap="round"/>`}
  if(pr==='trashbag'){const bc=o.trashC||'#3a3f4a',bx=hx+sd*3,lt2=o.trashC?'#ffffff':'#596070';   // a full trash bag carried at the side by its tied neck
   s=`<path d="M${R(hx-9)} ${R(hY-14)} L${R(hx-2)} ${R(hY-2)} L${R(hx-12)} ${R(hY-4)}Z M${R(hx+9)} ${R(hY-14)} L${R(hx+2)} ${R(hY-2)} L${R(hx+12)} ${R(hY-4)}Z" fill="${bc}"/><path d="M${R(bx-5)} ${R(hY+5)} C${R(bx-30)} ${R(hY+16)} ${R(bx-35)} ${R(hY+60)} ${R(bx-25)} ${R(hY+80)} Q${R(bx)} ${R(hY+91)} ${R(bx+25)} ${R(hY+80)} C${R(bx+35)} ${R(hY+60)} ${R(bx+30)} ${R(hY+16)} ${R(bx+5)} ${R(hY+5)}Z" fill="${bc}"/><path d="M${R(bx+9)} ${R(hY+24)} Q${R(bx+21)} ${R(hY+48)} ${R(bx+13)} ${R(hY+72)} M${R(bx-12)} ${R(hY+34)} Q${R(bx-17)} ${R(hY+52)} ${R(bx-11)} ${R(hY+66)}" stroke="${lt2}" stroke-opacity=".5" stroke-width="3" fill="none" stroke-linecap="round"/>`}
  g+=s+`<circle cx="${hx}" cy="${hY}" r="9.500" fill="${K.sk}"/>`}
 // head
 g+=`<path d="M0 ${hy-40} C24 ${hy-40} 41 ${hy-24} 41 ${hy} C41 ${hy+20} 31 ${hy+34} 16 ${hy+40} Q0 ${hy+46} -16 ${hy+40} C-31 ${hy+34} -41 ${hy+20} -41 ${hy} C-41 ${hy-24} -24 ${hy-40} 0 ${hy-40}Z" fill="${K.sk}"/>`;
 // long front pieces, uneven
 g+=`<path d="M-45 ${hy-8} C-56 ${hy+30} -58 ${hy+70} -52 ${hy+100} L-41 ${hy+88} L-33 ${hy+104} C-27 ${hy+72} -32 ${hy+42} -40 ${hy+12}Z M45 ${hy-8} C56 ${hy+28} 57 ${hy+58} 52 ${hy+84} L42 ${hy+74} L35 ${hy+88} C29 ${hy+62} 33 ${hy+38} 40 ${hy+12}Z" fill="${K.hair}"/>`;
 // cap and curtain bangs with a flick at the cheekbone
 g+=`<path d="M0 ${hy-49} C-38 ${hy-53} -52 ${hy-24} -49 ${hy+8} C-50 ${hy+20} -54 ${hy+27} -60 ${hy+31} C-49 ${hy+34} -40 ${hy+28} -37 ${hy+16} C-35 ${hy-4} -24 ${hy-22} 0 ${hy-33} C24 ${hy-22} 35 ${hy-4} 37 ${hy+16} C40 ${hy+28} 49 ${hy+34} 60 ${hy+31} C54 ${hy+27} 50 ${hy+20} 49 ${hy+8} C52 ${hy-24} 38 ${hy-53} 0 ${hy-49}Z" fill="${K.hair}"/>`;
 g+=`<path d="M0 ${hy-49} V${hy-34} M-14 ${hy-42} Q-38 ${hy-28} -43 ${hy+16} M14 ${hy-42} Q38 ${hy-28} 43 ${hy+16} M-58 ${hy+32} Q-47 ${hy+35} -40 ${hy+27} M58 ${hy+32} Q47 ${hy+35} 40 ${hy+27} M-49 ${hy+46} Q-50 ${hy+68} -45 ${hy+86} M49 ${hy+44} Q50 ${hy+58} 46 ${hy+72}" stroke="${K.hairD}" stroke-width="2" fill="none" stroke-linecap="round"/>`;
 // face
 const bw={soft:`M-25 ${hy-11} q8 -6 16 -2 M9 ${hy-13} q8 -4 16 2`,smile:`M-25 ${hy-12} q8 -6 16 -2 M9 ${hy-14} q8 -4 16 2`,laugh:`M-25 ${hy-13} q8 -6 16 -2 M9 ${hy-15} q8 -4 16 2`,think:`M-25 ${hy-10} q8 -4 16 -1 M9 ${hy-17} q8 -5 16 1`,concern:`M-25 ${hy-9} q7 -6 16 -8 M9 ${hy-17} q9 2 16 8`,surprise:`M-25 ${hy-16} q8 -6 16 -2 M9 ${hy-18} q8 -4 16 2`}[ex];
 g+=`<path d="${bw}" stroke="${K.brow}" stroke-width="3.200" fill="none" stroke-linecap="round"/>`;
 g+=ex==='laugh'?`<path d="M-20 ${hy+7} q5 -6 10 0 M10 ${hy+7} q5 -6 10 0" stroke="#1d1614" stroke-width="3" fill="none" stroke-linecap="round"/>`:`<circle cx="-15" cy="${hy+5}" r="3.800" fill="#1d1614"/><circle cx="15" cy="${hy+5}" r="3.800" fill="#1d1614"/>`;
 if(o.glasses!==false)g+=`<g fill="none" stroke="${K.gl}" stroke-width="2.400"><circle cx="-15" cy="${hy+5}" r="11.500"/><circle cx="15" cy="${hy+5}" r="11.500"/><path d="M-3.500 ${hy+4} h7"/></g>`;
 g+={soft:`<path d="M-7 ${hy+25} q7 5 14 0" stroke="${K.lip}" stroke-width="2.400" fill="none" stroke-linecap="round"/>`,
  smile:`<path d="M-9 ${hy+23} Q0 ${hy+34} 9 ${hy+23}Z" fill="#fff" stroke="${K.lip}" stroke-width="2.400" stroke-linejoin="round"/>`,
  laugh:`<path d="M-10 ${hy+22} Q0 ${hy+38} 10 ${hy+22}Z" fill="${K.lip}" stroke="${K.lip}" stroke-width="2.400" stroke-linejoin="round"/>`,
  think:`<path d="M-2 ${hy+27} h10" stroke="${K.lip}" stroke-width="2.400" stroke-linecap="round"/>`,
  concern:`<path d="M-6 ${hy+28} q6 -4 12 0" stroke="${K.lip}" stroke-width="2.400" fill="none" stroke-linecap="round"/>`,
  surprise:`<ellipse cx="0" cy="${hy+27}" rx="4" ry="5" fill="${K.lip}"/>`}[ex];
 if(o.sung)g+=`<g transform="translate(0,${hy-37})"><ellipse cx="-15" cy="0" rx="12" ry="7.500" fill="#2a2228" stroke="${K.sung}" stroke-width="3"/><ellipse cx="15" cy="0" rx="12" ry="7.500" fill="#2a2228" stroke="${K.sung}" stroke-width="3"/><path d="M-3 0 h6" stroke="${K.sung}" stroke-width="3"/></g>`;
 return g+(SD?'</g>':'')}
