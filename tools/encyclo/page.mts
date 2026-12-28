// Le style et les commandes du tableau du jeu. Les couleurs et les polices sont celles du jeu.
export const CSS = `
:root{color-scheme:light dark;--bg:light-dark(#F1E0B8,#1A1109);--pan:light-dark(#FBF3DF,#291C10);--pan2:light-dark(#F6E9C9,#322313);--ink:light-dark(#3A2010,#F4E6C8);--doux:light-dark(#6B4A22,#D3B88B);--trait:light-dark(#C9AE78,#5C4427);--tete:light-dark(#3A2010,#120B05);--lien:light-dark(#27509F,#8FB4F5);--rouge:light-dark(#A32815,#F28A72);--vie:light-dark(#27509F,#5E8FE6);--coup:light-dark(#C5341F,#E0573F);--ciel:light-dark(#1F3F83,#14264F);--pre:light-dark(#8FA05A,#46512B)}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}html{scroll-padding-top:64px}
body{margin:0;background:var(--bg);color:var(--ink);font:500 17px/1.45 Alegreya,Georgia,serif;overflow-x:clip}
h1,h2,h3{font-family:'Grenze Gotisch',Georgia,serif;font-weight:800;line-height:1.05;margin:0;text-wrap:balance}
h1{font-size:clamp(38px,5.6vw,60px)}h2{font-size:clamp(32px,4vw,44px)}h3{font-size:27px;margin-top:34px;color:var(--rouge)}
p{margin:8px 0 14px;max-width:72ch}ul,ol{max-width:72ch;padding-left:22px;margin:10px 0}li{margin:5px 0}.large{max-width:86ch}
a{color:var(--lien)}svg{display:block;overflow:visible}code{font-size:.92em}
header{background:var(--ciel);color:#FBF3DF;overflow:hidden}
.titre{padding:clamp(26px,4vw,54px) max(4vw,16px) 0;max-width:1800px;margin:auto}.titre p{max-width:62ch}
.cles{list-style:none;display:flex;flex-wrap:wrap;gap:4px 26px;padding:0;margin:14px 0 0;max-width:none}.cles b{font:800 32px/1 'Grenze Gotisch',serif;color:#F2C54B}
.foule{--h:clamp(74px,8.4vw,150px);display:flex;flex-wrap:wrap;justify-content:center;margin-top:10px;padding:16px 20px 26px;background:linear-gradient(to bottom,transparent calc(var(--h)*.62),var(--pre) calc(var(--h)*.62))}
.foule svg{width:var(--h);margin:-8px clamp(-22px,-1.4vw,-8px) -16px}
nav{position:sticky;top:0;z-index:9;display:flex;gap:4px;background:var(--tete);padding:0 max(3vw,10px);scrollbar-width:none}
nav a{flex:none;color:#F6E9C9;text-decoration:none;padding:13px 12px;font-weight:700}nav a:hover{color:#F2C54B}
section{padding:clamp(30px,4vw,56px) max(3vw,16px);max-width:1900px;margin:auto}section+section{border-top:2px solid var(--trait)}
.scroll{overflow-x:auto}.scroll table{margin:6px 0 10px}
table{border-collapse:collapse;font-size:16px;line-height:1.35}
section .scroll>table{background:var(--pan);border:2px solid var(--ink)}
.scroll>table>thead th{background:var(--tete);color:#F6E9C9;text-align:left;padding:9px 11px;font-weight:700;vertical-align:bottom}
.scroll>table>tbody>tr>*{padding:9px 11px;border-top:1px solid var(--trait);vertical-align:top;text-align:left}
.scroll>table>tbody>tr:nth-child(even){background:var(--pan2)}.name{font-weight:700}
.chif td,.n{font-variant-numeric:tabular-nums;white-space:nowrap}td.n,th.n{text-align:right!important}
em{color:var(--doux)}small{color:var(--doux);font-size:14px;display:block}.note{color:var(--doux);font-size:16px}
.ic{display:inline-block;width:38px;height:38px;vertical-align:middle;margin-right:9px;background:#F1E0B8;border-radius:8px;padding:3px}.ic svg{width:100%;height:100%}
.scroll>table>tbody>tr>.name:has(>.ic){padding-left:58px}.name>.ic{margin-left:-47px}tr:has(>.name>.ic)>td{vertical-align:middle!important}
.med{display:block;width:78px;height:78px;background:#EBD6A2;border:2px solid #3A2010;border-radius:12px;padding:5px;margin-bottom:6px;overflow:hidden}.med svg{width:100%;height:100%}
.outils{display:flex;flex-wrap:wrap;gap:10px 14px;align-items:end;margin:6px 0 12px}.outils label{font-size:14px;color:var(--doux);font-weight:700;display:grid;gap:3px}.outils output{padding-bottom:11px;font-weight:700}
input,select{font:500 16px Alegreya,Georgia,serif;color:var(--ink);background:var(--pan);border:2px solid var(--ink);border-radius:9px;height:44px;padding:0 11px;max-width:100%}
:focus-visible{outline:3px solid var(--lien);outline-offset:2px}
.heros{min-width:2250px}.heros>tbody>tr>th{width:168px}.heros>tbody>tr>th b,.mobs th b{display:block;font-size:18px;line-height:1.15}.heros p{margin:3px 0 7px;max-width:none}.heros .cap{width:345px}.heros td:nth-child(2){width:215px}.heros td:nth-child(6){width:300px}
.heros td>b{font-size:18px}.don{font-style:italic;color:var(--doux);font-size:15px}
.st{margin:0}.st div{display:flex;justify-content:space-between;gap:10px;border-bottom:1px dotted var(--trait)}.st dt{color:var(--doux)}.st dd{margin:0;font-weight:700;white-space:nowrap}
.pa{list-style:none;padding:0;margin:0}.pa li{margin:0 0 5px}
.niv{width:100%;table-layout:fixed;font-size:14.5px;line-height:1.25}.niv th,.niv td{padding:2.5px 4px;text-align:right;font-variant-numeric:tabular-nums;border-top:1px dotted var(--trait)}.niv tbody th{text-align:left;font-weight:500;color:var(--doux);padding-left:0}.niv thead tr>:first-child{width:35%}.niv thead *{border:0;color:var(--doux);font-weight:700}.niv td{font-weight:700}.niv .fixe{text-align:center}
.parfait,.pft .normal{display:none}.pft .parfait{display:table}
.mobs>tbody>tr>th{min-width:176px}.mobs .med{width:66px;height:66px}.mobs .txt{min-width:225px}.mobs .ou{min-width:120px}.mobs .n{padding-left:6px!important;padding-right:7px!important}.mobs .t{white-space:normal;min-width:58px;max-width:78px}.mobs .v{color:var(--lien);font-weight:700}.mobs .c{color:var(--rouge);font-weight:700}
.court td,.court th{max-width:46ch}.fil td{min-width:150px}.fil td:nth-child(2){min-width:260px}
.deux{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,480px),1fr));gap:0 44px}
.bar{display:grid;grid-template-columns:minmax(0,1fr) 84px;gap:0 10px;padding:6px 0;border-top:1px dotted var(--trait)}.bar i{grid-column:1/-1;height:9px}.bar i b{display:block;height:100%;background:var(--vie);border-radius:0 4px 4px 0}.bar strong{grid-row:1;grid-column:2;text-align:right;white-space:nowrap}.bar em{grid-column:1/-1;font-size:15px}.bar em:empty{display:none}
.etapes li{margin:10px 0}
figure{margin:14px 0 18px;background:var(--pan);border:2px solid var(--ink);padding:14px 14px 8px;max-width:1100px}figcaption{font-weight:700}
#courbe{position:relative;height:320px}#courbe text{font:500 14px Alegreya,Georgia,serif;fill:var(--doux)}#courbe .nom{font-weight:800;fill:var(--ink);font-size:16px}
.bulle{position:absolute;pointer-events:none;background:var(--tete);color:#F6E9C9;padding:7px 11px;border-radius:8px;font-size:15px;white-space:nowrap}.bulle b{font-size:17px}.bulle i{display:inline-block;width:14px;height:3px;vertical-align:middle;margin-right:6px}
footer{padding:22px max(3vw,16px) 40px;border-top:2px solid var(--trait);color:var(--doux)}
[hidden]{display:none!important}
@media(min-width:900px){.grand{max-height:88vh;overflow:auto;overscroll-behavior:auto}.grand>table{border-top:0!important}.grand>table>thead{position:sticky;top:0;z-index:3}.scroll>table>tbody>tr>.name{position:sticky;left:0;background:inherit;z-index:1}.grand>table>tbody>tr:nth-child(odd){background:var(--pan)}}
@media(max-width:899px){.heros .name,.mobs .name{position:sticky;left:0;background:var(--pan2);z-index:1}.heros>tbody>tr>th{width:112px}.mobs>tbody>tr>th{width:112px}.heros .med,.mobs .med{width:58px;height:58px}.heros>tbody>tr>th b,.mobs th b{font-size:15.5px}}
@media(max-width:600px){table{font-size:15px}.outils label{flex:1 1 44%}.outils input,.outils select{width:100%}}
`;
export const JS = `
const $=(i)=>document.getElementById(i),nf=(v,d=0)=>v.toLocaleString('fr-FR',{maximumFractionDigits:d}),lignes=(t)=>[...$(t).tBodies[0].rows];
const sans=(s)=>s.toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').replace(/’/g,"'");
function heros(){const q=sans($('qh').value.trim()),r=$('rh').value,o=$('oh').value,s=$('sh').value,l=lignes('tabh');let n=0;
  for(const t of l){const ok=(!q||sans(t.dataset.t).includes(q))&&(!r||t.dataset.role.split(' ').includes(r))&&(!o||t.dataset.o===o);t.hidden=!ok;n+=ok}
  l.sort((a,b)=>s==='n'?a.dataset.n.localeCompare(b.dataset.n,'fr'):s==='i'?a.dataset.i-b.dataset.i:b.dataset[s]-a.dataset[s]);$('tabh').tBodies[0].append(...l);
  $('tabh').classList.toggle('pft',$('th').value==='parfait');$('nh').textContent=n+' héros'}
function mobs(){const q=sans($('qm').value.trim()),g=$('gm').value,r=$('rm').value,e=+$('em').value,c=+$('cm').value;let n=0;
  for(const t of lignes('tabm')){const d=t.dataset,rs=d.r.split(' '),ok=(!q||sans(d.t).includes(q))&&(!g||d.g===g)&&(!r||rs.includes(r));t.hidden=!ok;n+=ok;
    const R=r&&rs.includes(r)?r:rs[0],kv=ECH.rv[R]*ECH.kv[c]*(+d.b?ECH.b[e-1]:1),kc=ECH.rc[R]*ECH.kc[c],V=t.querySelectorAll('.v'),C=t.querySelectorAll('.c');
    const courbeA=(l,i)=>l[i];
    ECH.v.forEach((_,i)=>{const bas=d.min&&i<2;V[i].textContent=+d.pv?(bas?'':nf(d.pv*courbeA(ECH.v,i)*kv)):i?'':'Invincible';C[i].textContent=+d.dg?(bas?'':nf(d.dg*courbeA(ECH.c,i)*kc)):''})}
  $('nm').textContent=n+(n>1?' monstres':' monstre')}
for(const i of ['qh','rh','oh','sh','th'])$(i).addEventListener('input',heros);for(const i of ['qm','gm','rm','em','cm'])$(i).addEventListener('input',mobs);
$('em').value='3';heros();mobs();
const box=$('courbe'),NS='http://www.w3.org/2000/svg';let vise=-1;
const el=(p,n,a,t)=>{const e=document.createElementNS(NS,n);for(const k in a)e.setAttribute(k,a[k]);if(t!=null)e.textContent=t;p.append(e);return e};
function trace(){const W=box.clientWidth,H=box.clientHeight;if(!W)return;const g=34,d=W<560?64:92,h=16,b=34,X=(m)=>g+m/30*(W-g-d),Y=(v)=>H-b-v/30*(H-b-h);box.replaceChildren();
  const s=el(box,'svg',{width:W,height:H,'aria-hidden':'true'});
  for(const v of [0,10,20,30]){el(s,'line',{x1:g,x2:W-d,y1:Y(v),y2:Y(v),stroke:'var(--trait)','stroke-width':1});el(s,'text',{x:g-7,y:Y(v)+5,'text-anchor':'end'},v?'×'+v:'0')}
  for(const m of [0,5,10,15,20,25,30])el(s,'text',{x:X(m),y:H-12,'text-anchor':'middle'},m+(W<560?'':' min'));
  [['Vie','var(--vie)'],['Dégâts','var(--coup)']].forEach(([n,c],i)=>{el(s,'path',{d:'M'+COURBE.map((p,m)=>X(m).toFixed(1)+','+Y(p[i]).toFixed(1)).join('L'),fill:'none',stroke:c,'stroke-width':2.5,'stroke-linejoin':'round'});el(s,'circle',{cx:X(30),cy:Y(COURBE[30][i]),r:4.5,fill:c});el(s,'text',{x:X(30)+10,y:Y(COURBE[30][i])+5,class:'nom'},n)});
  if(vise>=0){const p=COURBE[vise];el(s,'line',{x1:X(vise),x2:X(vise),y1:h,y2:H-b,stroke:'var(--ink)','stroke-width':1});p.forEach((v,i)=>el(s,'circle',{cx:X(vise),cy:Y(v),r:5,fill:i?'var(--coup)':'var(--vie)',stroke:'var(--pan)','stroke-width':2}));
    const t=document.createElement('div');t.className='bulle';const L=(c,v,n)=>{const q=document.createElement('div'),k=document.createElement('i'),z=document.createElement('b');k.style.background=c;z.textContent='×'+nf(v,1);q.append(k,z,' '+n);return q};const z=document.createElement('div');z.textContent=vise+' min';t.append(z,L('var(--vie)',p[0],'vie'),L('var(--coup)',p[1],'dégâts'));box.append(t);const w=t.offsetWidth;t.style.left=(X(vise)+12+w>W?X(vise)-12-w:X(vise)+12)+'px';t.style.top='14px'}
  box.dataset.g=g;box.dataset.d=d}
box.addEventListener('pointermove',(e)=>{const r=box.getBoundingClientRect(),g=+box.dataset.g,d=+box.dataset.d,m=Math.max(0,Math.min(30,Math.round((e.clientX-r.left-g)/(r.width-g-d)*30)));if(m!==vise){vise=m;trace()}});
box.addEventListener('pointerleave',()=>{vise=-1;trace()});box.addEventListener('keydown',(e)=>{const k={ArrowRight:1,ArrowLeft:-1}[e.key];if(!k)return;e.preventDefault();vise=Math.max(0,Math.min(30,(vise<0?0:vise)+k));trace()});box.addEventListener('blur',()=>{vise=-1;trace()});
const ro=new ResizeObserver(trace);ro.observe(box);
`;
