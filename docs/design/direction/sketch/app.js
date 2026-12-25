const q=new URLSearchParams(location.search),screen=q.get('s')||'home';if(q.get('t')==='dark')document.documentElement.className='dark';
const I='#0B2E31',C='#FFF1CF',O='#F0713C',T='#3DB5AC',D='#238880',E='#FFFBEF';
const c=(x,y,r,f)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`,r=(x,y,w,h,f,rx=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" rx="${rx}"/>`,p=(d,f)=>`<path d="${d}" fill="${f}"/>`,sv=(b,v='0 0 64 64',k='')=>`<svg viewBox="${v}" ${k}>${b}</svg>`;
const LOGO=(k='')=>sv(r(2,10,60,44,T,6)+p('M7 17.500a2.500 2.500 0 0 1 2.500-2.500h45a2.500 2.500 0 0 1 2.500 2.500V41H7z',C)+r(7,36.5,50,4.5,O)+r(11.5,18,27,1.3,'#6b7f7a',.6)+r(11,21.5,42,17,I,8.5)+c(21,30,7,E)+c(23.2,28.3,3.4,I)+c(43,30,7,E)+c(45.2,28.3,3.4,I)+p('M13 54l2.500-8h33l2.500 8z',D)+c(21,50.2,1.5,T)+c(28,50.2,1.9,T)+c(36,50.2,1.9,T)+c(43,50.2,1.5,T),'0 8 64 48',k);
// objects: same shell, label and stripe as the logo
const OBJ={
film:sv(c(32,30,26,C)+c(32,30,26,'none')+[0,72,144,216,288].map(a=>{const t=(a-90)*Math.PI/180;return c(32+15*Math.cos(t),30+15*Math.sin(t),6.4,I)}).join('')+c(32,30,4,O)+p('M32 56h28v-4H45z',C)+r(32,52,28,4,C),'4 2 58 54'),
audio:LOGO(),
games:sv(p('M10 6h44a4 4 0 0 1 4 4v38h-6v8H12v-8H6V10a4 4 0 0 1 4-4z',T)+r(13,12,38,25,C,2)+r(13,32,38,5,O)+r(18,16,28,12,I,1)+r(22,22,4,4,O)+r(28,18,4,4,E)+r(38,22,4,4,T)+[18,24,30,36,42].map(x=>r(x,49,3.5,7,D)).join(''),'4 4 56 52'),
books:sv(r(6,8,13,48,O,2)+r(6,14,13,5,C)+r(6,46,13,3,C)+r(20,2,15,54,C,2)+r(20,9,15,12,I)+r(20,46,15,4,O)+`<g transform="rotate(9 44 56)">${r(37,10,13,46,T,2)}${r(37,17,13,5,C)}${r(37,45,13,3,C)}</g>`,'4 0 56 56'),
images:sv(r(5,6,50,50,C,5)+r(13,16,34,27,I,2)+c(38,23,4.5,O)+p('M13 43l11-14 8 9 5-5 10 10z',T)+r(13,48.5,22,2,'#8b9a93',1)+r(40,48,7,3,O),'3 4 54 52'),
web:sv(r(4,8,56,48,T,5)+r(9,20,46,31,C,2)+c(11,14,2,I)+c(18,14,2,I)+r(26,11.5,29,5,C,2.5)+r(14,26,20,3,I,1)+r(14,32,30,2.5,'#8b9a93',1)+r(14,37,26,2.5,'#8b9a93',1)+r(9,46,46,5,O),'2 6 60 50')};
// line-weight family for menus: solid shape, details cut out
const m=(d)=>`<svg viewBox="0 0 24 24"><path fill="currentColor" fill-rule="evenodd" d="${d}"/></svg>`,h=(x,y,q)=>`M${x-q} ${y}a${q} ${q} 0 1 0 ${2*q} 0a${q} ${q} 0 1 0-${2*q} 0z`,b=(x,y,w,k)=>`M${x} ${y}h${w}v${k}h-${w}z`,R=(x,y,w,k,q)=>`M${x+q} ${y}h${w-2*q}a${q} ${q} 0 0 1 ${q} ${q}v${k-2*q}a${q} ${q} 0 0 1-${q} ${q}h-${w-2*q}a${q} ${q} 0 0 1-${q}-${q}v-${k-2*q}a${q} ${q} 0 0 1 ${q}-${q}z`;
const N={audio:m(R(1.5,4.5,21,15,2)+'M8 8a3 3 0 0 0 0 6h8a3 3 0 0 0 0-6z'+h(8,11,1.5)+h(16,11,1.5)+b(7,16.5,10,1.5)),film:m(h(12,11,9.5)+h(12,5.6,2)+h(17,9.3,2)+h(15.1,15.2,2)+h(8.9,15.2,2)+h(7,9.3,2)+h(12,11,1)+b(12,20.5,10.5,2)),games:m('M4 2.500h16a1.500 1.500 0 0 1 1.500 1.500v13H19v4.500H5V17H2.500V4A1.500 1.500 0 0 1 4 2.500z'+b(6,6,12,7)+b(8,17.5,1.5,4)+b(11.3,17.5,1.5,4)+b(14.6,17.5,1.5,4)),books:m(b(2.5,4,5.5,17)+b(2.5,7,5.5,1.6)+b(9.2,2,6,19)+b(9.2,5.5,6,4)+'M16.600 5.200l4-.8 2.800 15.900-4 .7z'),images:m(R(2.5,2.5,19,19,2)+b(5.5,6,13,10)+h(15,9,1.3)+'M5.500 16l4-5 3 3.300 1.600-1.600L18.500 16z'),web:m(R(1.5,3.5,21,17,2)+b(4,9,16,8.5)+h(5,6.2,.9)+h(8,6.2,.9)+b(6,11,7,1.6)+b(6,14,11,1.6)),home:m('M12 2l10 8.500V21h-7v-6H9v6H2V10.500z'),crate:m('M2 8h20v13H2z'+b(4.5,11,15,1.8)+b(4.5,15.5,15,1.8)+b(4,3,4,4)+b(9.5,2,5,5)+b(16,3.5,4,3.5)),find:m('M10.500 2a8.500 8.500 0 1 0 5.200 15.200L20.500 22l1.900-1.900-4.800-4.800A8.500 8.500 0 0 0 10.500 2zm0 2.700a5.800 5.800 0 1 1 0 11.600 5.800 5.800 0 0 1 0-11.600z'),play:m('M6 3l15 9-15 9z'),star:m('M5 2.500h14V22l-7-4.500L5 22z'),share:m('M12 2l6 6h-4v8h-4V8H6zM3 14h3v5h12v-5h3v8H3z'),key:m(R(1,5,22,14,2)+b(4,8,2,2)+b(7.5,8,2,2)+b(11,8,2,2)+b(14.5,8,2,2)+b(18,8,2,2)+b(4,11.5,2,2)+b(7.5,11.5,2,2)+b(11,11.5,2,2)+b(14.5,11.5,2,2)+b(18,11.5,2,2)+b(7,15,10,1.8)),pad:m('M7 6h10a6 6 0 0 1 5.800 7.600l-1 3.800a2.600 2.600 0 0 1-4.600.8L15.500 16h-7l-1.700 2.200a2.600 2.600 0 0 1-4.600-.8l-1-3.800A6 6 0 0 1 7 6z'+b(7,8.5,1.8,5)+b(5.4,10.1,5,1.8)+h(16,9.8,1.1)+h(18,12,1.1)),dice:m(R(3,3,18,18,3)+h(8,8,1.6)+h(16,8,1.6)+h(12,12,1.6)+h(8,16,1.6)+h(16,16,1.6)),gear:m('M10 1.500h4l.6 3 2.300 1.300 2.900-1 2 3.400-2.300 2v2.600l2.300 2-2 3.400-2.900-1-2.300 1.300-.6 3h-4l-.6-3-2.300-1.300-2.900 1-2-3.400 2.300-2v-2.600l-2.300-2 2-3.400 2.900 1 2.300-1.300z'+h(12,11.5,3.2)),menu:m(b(3,5,18,2.6)+b(3,10.7,18,2.6)+b(3,16.4,18,2.6))};
const TYPE={film:'Film',audio:'Audio',books:'Book',images:'Image',web:'Web page'};
const tag=t=>`<span class="tag">${N[t]}${TYPE[t]}</span>`;
const sleeve=(t,ti,a,bb)=>`<div class="sleeve" style="--c1:${a};--c2:${bb}">${ti}${OBJ[t]}</div>`;
const it=([t,ti,meta,img,a,bb],g)=>`<div class="it ${g?'':{film:'film',audio:'audio',books:'book',images:'audio',web:'film'}[t]}"><div class="cov ${t==='books'||t==='audio'?'fit':''}">${img?`<img src="img/${img}.jpg">`:sleeve(t,ti,a,bb)}${tag(t)}</div><h3>${ti}</h3><p>${meta}</p></div>`;
const X={night:['film','Night of the Living Dead','George A. Romero, 1968','Night.Of.The.Living.Dead_1080p'],haunt:['film','House on Haunted Hill','William Castle, 1959','house_on_haunted_hill_ipod'],gen:['film','The General','Buster Keaton, 1926','TheGeneral'],duck:['film','Duck and Cover','Civil defense film, 1951','DuckandC1951'],girl:['film','His Girl Friday','Howard Hawks, 1940','his_girl_friday'],carn:['film','Carnival of Souls','Herk Harvey, 1962','','#0E5A5E',C],moon:['film','A Trip to the Moon','Georges Méliès, 1902','',O,I],
holmes:['audio','The Adventures of Sherlock Holmes','Read by David Clarke','adventuressherlockholmes_v4_1501_librivox'],frank:['audio','Frankenstein','LibriVox recording','',C,I],alicea:['audio','Alice in Wonderland','LibriVox recording','','#0E5A5E',C],alice:['books','Alice’s Adventures in Wonderland','Lewis Carroll, 1911','alicesadventures00carr'],time:['books','The Time Machine','H. G. Wells, 1895','',O,I],moby:['books','Moby-Dick; or, The Whale','Herman Melville, 1851','','#3DB5AC',I]};
const shelf=(ti,a)=>`<section class="shelf"><header><h2 class="label">${ti}</h2><span class="more">Show all</span></header><div class="row">${a.map(k=>it(X[k])).join('')}</div></section>`;
const bar=(v,g)=>`<div class="bar"><div class="search">${N.find}<span>${v}</span></div><button class="btn go">Search</button></div>`;
const OBS=[['film','Films'],['audio','Audio'],['games','Games'],['books','Books'],['images','Images'],['web','Web pages']];
// pixel scenes are drawn for this sketch
const px=(s)=>{const k={a:I,b:T,c:C,o:O,d:'#0E5A5E',e:E,k:'#061517'};return s.trim().split('\n').map((l,y)=>[...l.trim()].map((q,x)=>q==='.'?'':`<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${k[q]}"/>`).join('')).join('')};
const SC=[`
kkkkkkkkkkkkkkkk
kkckkkkkkkkkkkkk
kkkkkkkkkkokkkkk
kkkkkckkkoookkck
kkkkkkkkookookkk
kkbkkkkkkoookkkk
kbbbkkkkkkokkkkk
bbbbbkkckkkkkkkk
bbbbbbkkkkkkkbbk
dddddddddddddddd`,`
dddddddddddddddd
ddddddddddceeddd
dddddddddceeeddd
dddddddddddddddd
ddddkkkddddddkdd
dddkkkkkddddkkkd
okkokkokkokkokko
kookkookkookkook
kkkkkkkkkkkkkkkk
bbbbbbbbbbbbbbbb`,`
cccccccccccccccc
cccccaaacccccccc
ccccaoooaccccccc
ccccaokoaccccbcc
ccccaoooacccbbbc
cccccaoaccccccbc
ccccaaaaaaacccbc
ccccaccaccaccccb
dddddddddddddddd
aaaaaaaaaaaaaaaa`,`
oooooooooooooooo
oooooooocceooooo
ooooooocceeeoooo
ooookkocceeeoooo
oookkkkocceookoo
ookkkkkkooookkko
okkkkkkkkookkkkk
kkkkkkkkkkkkkkkk
kbkkbkkbkkbkkbkk
kkkkkkkkkkkkkkkk`,`
kkkkkkkkkkkkkkkk
kbbbkkbbbkkbbbkk
kbkbkkbkbkkbkbkk
kkkkkkkkkkkkkkkk
kkkkkkkckkkkkkkk
kkkkkkkkkkkkkkkk
kkkkkkkckkkkkkkk
kkkkkkkokkkkkkkk
kkkkkkoookkkkkkk
kkkkkoooookkkkkk`];
const cart=(n,ti,body,deep,st)=>`<svg viewBox="0 0 120 124">${p('M8 0h104a8 8 0 0 1 8 8v92h-12v24H12v-24H0V8a8 8 0 0 1 8-8z',body)}${[24,40,56,72,88].map(x=>r(x,106,8,18,deep)).join('')}${r(0,4,5,40,deep)}${r(115,4,5,40,deep)}${r(12,10,96,82,C,3)}<svg x="17" y="15" width="86" height="54" viewBox="0 0 16 10" preserveAspectRatio="none" shape-rendering="crispEdges">${px(SC[n])}</svg>${r(12,86,96,6,st)}<text x="17" y="81" font-family="Anybody" font-weight="760" font-size="${ti.length>11?8.6:10.5}" fill="${I}">${ti}</text></svg>`;
const G=[[0,'Star Ferry',T,D,O,'MS-DOS, 1989','pad'],[1,'Canal Town','#C9552A','#9C3E1B',T,'Apple II, 1984','key'],[2,'Key Keeper','#D9CDA8','#B5A87F',O,'MS-DOS, 1991','key'],[3,'Last Ridge',T,D,O,'Console, 1987','pad'],[4,'Paddle Two','#5E8C8A','#3E6664',O,'Console, 1983','pad'],[0,'Orbit Mail','#D9CDA8','#B5A87F',T,'Apple II, 1986','key']];
const rack=(ti,o)=>`<section class="rack"><header><h2 class="label" style="font-size:19px">${ti}</h2></header><div class="row">${o.map(i=>`<div class="cart">${cart(...G[i])}</div>`).join('')}</div><div class="names">${o.map(i=>`<div><b>${G[i][1]}</b><p>${G[i][5]}</p></div>`).join('')}</div></section>`;
const V={
home:()=>bar('Films, music, books, games')+`<section class="wall"><h1>What are you curious about?</h1><p>Millions of finds from the Internet Archive, ready to watch, hear, read and play.</p><div class="objs">${OBS.map(([k])=>`<div class="obj">${OBJ[k]}</div>`).join('')}</div><div class="edge">${OBS.map(([,l])=>`<span>${l}</span>`).join('')}</div><div class="pobj">${OBS.map(([k,l])=>`<div class="o">${OBJ[k]}<i></i><span>${l}</span></div>`).join('')}</div></section>`+shelf('Popular this week',['night','holmes','alice','moon','haunt','frank'])+shelf('Films for tonight',['gen','carn','girl','duck']),
search:()=>bar('haunted')+`<div class="chips">${[['','All'],['film','Films'],['audio','Audio'],['books','Books'],['images','Images'],['games','Games']].map(([k,l],i)=>`<span class="chip ${i?'':'on'}">${k?N[k]:''}${l}</span>`).join('')}</div><div class="sum"><div><h1>Results for “haunted”</h1><p>3,482 finds, most popular first</p></div></div><div class="grid">${['haunt','holmes','carn','alice','night','frank','moon','time'].map(k=>it(X[k],1)).join('')}</div>`,
detail:()=>`<div class="bar"><div class="search">${N.find}<span>Search the archive</span></div></div><div class="det"><div><div class="stage"><img src="img/house_on_haunted_hill_ipod.jpg"><button class="play">${N.play}</button></div><div class="in"><h1 style="margin-top:20px">House on Haunted Hill</h1><p style="color:var(--soft);font-size:17px;margin-top:6px">William Castle, 1959</p><div class="acts"><button class="btn go w">${N.play}Play film</button><button class="btn quiet">${N.star}Save</button><button class="btn quiet">${N.share}Share</button></div><div class="tabs"><span class="on">About</span><span>Files</span><span>Similar</span></div><p class="lead">An eccentric millionaire invites five strangers to a haunted house. Whoever stays the whole night gets ten thousand dollars.</p></div></div><aside class="card"><div class="ct">On this find</div><dl>${[['Type','Film'],['Running time','1 h 15 min'],['Published','1959'],['Language','English'],['License','Public domain'],['Views','1,204,511'],['Source','<a>archive.org</a>']].map(([a,z])=>`<div class="r"><dt>${a}</dt><dd>${z}</dd></div>`).join('')}</dl></aside></div>`,
rec:()=>`<div class="bar"><div class="search" style="border-color:#6B9C98;color:#A9CFC9">${N.find}<span>Find a game</span></div><button class="btn quiet">${N.dice}Surprise me</button></div><section class="slot">${cart(...G[0])}<div><h1>Star Ferry</h1><div class="facts"><span>MS-DOS, 1989</span><span>${N.pad}Works with a gamepad</span><span>${N.key}Works with a keyboard</span></div><div class="acts"><button class="btn go">${N.play}Play now</button><button class="btn quiet">${N.star}Save</button></div><p style="color:#D5E6E0;max-width:52ch">Runs right here in the app. The first start loads the machine and can take a minute.</p></div></section><div class="chips">${['All systems','MS-DOS','Apple II','Consoles','Year'].map((l,i)=>`<span class="chip ${i?'':'on'}">${l}</span>`).join('')}</div>${rack('Played recently',[4,2,5,1,3])}${rack('MS-DOS classics',[3,0,2,4,1])}`};
const on={home:'Discover',search:'Discover',detail:'Films',rec:'Rec Room'}[screen];
const nav=[['home','Discover'],['crate','My library'],0,['film','Films'],['audio','Audio'],['images','Images'],['books','Scriptorium'],['web','Web Archive'],['games','Rec Room'],0,['gear','Settings']];
document.body.innerHTML=`<div class="app"><nav class="side"><div class="brand">${LOGO()}<b>Archive<br>Explorer</b></div>${nav.map(n=>n?`<span class="nav ${n[1]===on?'on':''}">${N[n[0]]}${n[1]}</span>`:'<hr>').join('')}</nav><div class="${screen==='rec'?'rec':''}"><div class="top">${LOGO('class="l"')}<b>${screen==='rec'?'Rec Room':'Archive Explorer'}</b>${screen==='home'||screen==='search'||screen==='rec'?'':'<i>'+N.find+'</i>'}<i>${N.menu}</i></div><main>${V[screen]()}</main></div></div><nav class="bot">${[['home','Discover'],['film','Films'],['audio','Audio'],['games','Games'],['crate','Library']].map(([k,l])=>`<span class="${(l===on||(l==='Games'&&on==='Rec Room'))?'on':''}">${N[k]}${l}</span>`).join('')}</nav>`;
