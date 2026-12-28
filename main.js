'use strict';
const $ = s => document.querySelector(s);
const each = (s, f) => document.querySelectorAll(s).forEach(f);
const setText = (selector, value) => $(selector).textContent = value;
const mark = (button, active) => button.setAttribute('aria-pressed', String(active));
const catalog = {
  cove: {
    title: 'Cove', cn:'环湾', number:'01', lead:1, origin:'b',
    story:'保留微微外撇的细腿和两段木扶手。绳索沿弧背向上散开，日光从绳束间落到素色薄垫上。',
    before:'原款用方格绳背和条纹坐垫。保留手掌接触的木面与餐椅比例，把靠背两侧向内收，绳束之间留出空隙。',
    detail:'弧背之下，一道横编',
    detailNote:'每组绳束在低处穿过一道窄带，再绕回下弧梁。短木扶手底下露出细薄的金属托梁。横编能否约束湿绳的侧移，留给首样试坐。',
    lounge:'用两根分隔立柱把长靠背分成三段，扇面起伏放缓，低腰枕之上仍能看见编绳。椭圆茶几用同色木条，呼应落在手边的柚木。',
    fields:['铝框','扇绳与横编','木扶手','薄垫与滚边'],
    colors:[
      ['dune','沙丘米','浅石住宅露台。暖砂框与石材接近，灰褐色绳索把背线从浅墙前勾出来。',['#C8B9A4','#948370','#D0A473','#F3EEE4']],
      ['pine','松针绿','林间庭院。深松绿框托起浅木扶手，地衣绿的绳影落在亚麻色坐垫上。',['#414A39','#89896C','#D0A473','#EEE6DC']],
      ['slate','岩湾蓝','滨海酒店。深蓝灰框压低明度，让木扶手在板岩蓝绳与雾蓝薄垫之间透出暖色。',['#334852','#647B89','#D0A473','#DDE6E8']]
    ]
  },
  fold: {
    title:'Fold',cn:'折翼',number:'02',lead:0,origin:'a',
    story:'原椅的人字纹在中间转向，新的背线也随之轻轻下折。将纹样留在肩背，坐面改为同色密编，让一桌椅子之间留有停顿。',
    before:'原款的蜜色仿竹框、拱撑和交叉撑，托起黑白人字纹座背。保型款只换编带与绑带颜色，折翼则将交叉撑换成左右两道闭合侧框。',
    detail:'顺着纹样，把背线折低',
    detailNote:'浅 V 两端微微向前，弧形下缘以深一阶的绳收口。侧框拟用仿浅橡木纹铝材，前后横梁把左右两环连在一起，先试弯，再确认收口。',
    lounge:'两个闭环从地面延伸到扶手。三人位分段编背，浅砂软垫遮住大面积花纹，只在上沿留下一道越橘红。圆角条木几也用一对短侧环。',
    fields:['浅木纹框','主编与座面','背部配色','下沿收绳'],
    colors:[
      ['berry','越橘红','街边餐饮。用浅木长桌压住红白反差，推入桌下后，只留一行浅 V 露在桌边。',['#DFB588','#93484D','#F0E1D1','#702F36']],
      ['moss','苔藓绿','花园庭院。燕麦与苔色的明暗更接近，多把围桌时，背纹能融进斑驳的树影。',['#DFB588','#6E7454','#E6DCC2','#51573B']],
      ['fjord','峡湾蓝','滨水露台。浅木框配峡湾蓝素座，雾蓝代替白色，减轻强光下的条纹反差。',['#DFB588','#4C6777','#D2E0E6','#344D5E']]
    ]
  },
  original:{
    cn:'蜜竹',story:'保留原型的弧形细框、下拱、交叉撑与绑带位置。蜜色框不变，只调整座背人字编带和绑带的颜色。',
    fields:['仿竹框','座背主色','座背配色','节点绑带'],
    colors:[
      ['berry','越橘红','街边双人桌。粉笔白与越橘红对比鲜明，适合用素色桌面隔开两排纹样。',['#BC9A64','#895752','#F0E1D1','#693E3A']],
      ['moss','苔藓绿','花园长桌。苔色和燕麦色反差较柔和，六席用同一配色，避免多色交替。',['#BC9A64','#6E7054','#E6DCC2','#4F5036']],
      ['fjord','峡湾蓝','滨水露台。蓝纹与蜜色框已有冷暖对照，邻桌用浅灰或雾蓝桌布留出空白。',['#BC9A64','#506B79','#D2E0E6','#334A57']]
    ]
  }
};
let series = 'cove', mode = 'new', spread = false;
const selected = {cove:1, fold:0, original:0};
const other = () => series === 'cove' ? 'fold' : 'cove';
const media = name => 'media/'+name+'.webp';
function photo(selector, path, description) {
  const img = $(selector);
  img.alt = description;
  if (img.getAttribute('src') !== path) img.src = path;
  img.parentElement.setAttribute('aria-label','放大查看 · '+description);
}
function showChair(){
  const family = mode === 'original' ? 'original' : series;
  const entry = catalog[family], active = selected[family];
  const [key,colour,placement,hex] = entry.colors[active];
  const old = mode === 'old', original = mode === 'original';
  each('.view-tabs [data-mode]', el=>mark(el,el.dataset.mode===mode));
  $('[data-mode="original"]').hidden = series !== 'fold';
  $('#spread').hidden = old;
  mark($('#spread'),spread);
  $('#spread').textContent = spread ? '单椅视图' : '三色并排';
  $('#finishes').hidden = old;
  $('#compare-text').hidden = !old;
  $('#chairStudio').hidden = old || original;
  $('#product').classList.toggle('spread',spread);
  const shape = series === 'cove' ? '方格绳背' : '仿竹弧框';
  setText('#chair-name',old ? shape+' · 原型' : entry.cn+(original ? ' · 保型款' : '餐椅'));
  setText('#chair-note',old ? entry.before : entry.story);
  if (old) {
    photo('#product','media/origin-'+entry.origin+'.svg',shape+'餐椅 · 根据原图重绘');
    return;
  }
  photo('#product',media(family+'-'+(spread?'trio':key)),entry.cn+' · '+(spread?'三色并排':colour));
  each('[data-tone]',(b,i)=>{
    const [,label,,values] = entry.colors[i];
    b.style.setProperty('--base',values[family==='cove'?0:1]);
    b.style.setProperty('--second',values[family==='cove'?1:2]);
    b.textContent = label;
    mark(b,active===i);
  });
  setText('#tone-note',placement);
  $('#materials').innerHTML = hex.map((color,i)=>`<li><i style="background:${color}"></i>${entry.fields[i]}<small>${color}</small></li>`).join('');
}
function changeSeries(value,view='new'){
  series=value;
  mode=view;
  spread=false;
  const entry=catalog[series], lead=entry.colors[entry.lead][1];
  each('[data-series]',el=>mark(el,el.dataset.series===series));
  each('.swap-text', el=>el.textContent='切换至'+catalog[other()].cn);
  setText('#number',entry.number);
  setText('#title',entry.title);
  setText('#hero-cn',entry.cn+'系列　/　'+lead);
  setText('#detail-title',entry.detail);
  setText('#detail-note',entry.detailNote);
  setText('#suite-name',entry.cn+' · 休闲套组');
  setText('#suite-tone',entry.title+'　/　'+lead);
  setText('#suite-note',entry.lounge);
  photo('#scene',media(series+'-dining'),entry.cn+' · '+lead+'餐椅实景');
  photo('#detail',media(series+'-detail'),entry.cn+' · '+entry.detail);
  photo('#terrace',media(series+'-terrace'),entry.cn+' · 露台休闲区');
  photo('#suite',media(series+'-suite'),entry.cn+' · 休闲四件套');
  showChair();
}
const editions = [
  ['ember','fold','赤弦','Ember','把黑白人字纹收进一道杏形开口。原来的四脚与交叉撑让位给一块绯红折板，落地处分成两支。首样先看悬臂挠度与侧向稳定。'],
  ['tide','cove','潮汐','Tide','两段木扶手连成起伏的弧线，深海蓝绳从肩背交织到座圈，在座下收成一道细腰。中柱拟承担主载荷，木圈连接和抗倾覆仍需实测。']
];
$('#editions').innerHTML=editions.map(([key,base,name,en,desc])=>`<article>
<button class="image" data-view><img src="media/${base}-edition.webp" alt="${name} · 实验餐椅" width="1122" height="1402" loading="lazy"><span class="magnify"><svg class="icon"><use href="#plus"/></svg></span></button>
<h3>${name}<em>${en}</em></h3><p class="intro">${desc}</p><button class="line-link" data-studio="${key}"><svg class="icon"><use href="#cube"/></svg>查看${name} 3D 模型</button></article>`).join('');
each('[data-series]',b=>b.onclick=()=>changeSeries(b.dataset.series));
each('[data-swap]',b=>b.onclick=()=>changeSeries(other()));
each('[data-choice]',b=>b.onclick=()=>{
  const original=b.dataset.choice==='original';
  changeSeries(original?'fold':'cove',original?'original':'new');
  $('#dining').scrollIntoView();
});
each('[data-tone]',b=>b.onclick=()=>{
  selected[mode==='original'?'original':series]=Number(b.dataset.tone);
  spread=false;
  showChair();
});
each('[data-mode]',b=>b.onclick=()=>{
  mode=b.dataset.mode;
  spread=false;
  showChair();
});
$('#spread').onclick=()=>{spread=!spread;showChair()};
each('[data-studio]',b=>b.onclick=()=>{
  const action=b.dataset.studio;
  menu(false);
  if (action==='tide'||action==='ember') window.openStudio(action,0,false);
  else window.openStudio(series,action==='chair'?selected[series]:catalog[series].lead,action==='suite');
});
const zoom=$('#zoom'), frame=$('#zoom-frame'), large=$('#large');
function scale(enlarge){
  frame.classList.toggle('expanded',enlarge);
  $('#scale').textContent=enlarge?'−':'＋';
  frame.scrollTo(enlarge?(frame.scrollWidth-frame.clientWidth)/2:0,enlarge?(frame.scrollHeight-frame.clientHeight)/2:0);
}
each('[data-view]',b=>b.onclick=()=>{
  const img=b.querySelector('img');
  large.src=img.src;
  large.alt=img.alt;
  frame.style.setProperty('--native',img.naturalWidth+'px');
  setText('#caption',img.alt);
  zoom.showModal();
  scale(false);
});
large.onclick=$('#scale').onclick=()=>scale(!frame.classList.contains('expanded'));
$('#dismiss').onclick=()=>zoom.close();
zoom.onkeydown=e=>{
  if(['+','=','-'].includes(e.key)){scale(e.key!=='-');e.preventDefault()}
};
function menu(open){
  $('#nav').classList.toggle('visible',open);
  $('.menu').setAttribute('aria-expanded',String(open));
}
$('.menu').onclick=()=>menu(!$('#nav').classList.contains('visible'));
document.addEventListener('click',e=>{if(!e.target.closest('.menu'))menu(false)});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape')menu(false);
  if(e.altKey||e.ctrlKey||e.metaKey||document.querySelector('dialog[open]'))return;
  if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
  if(e.target.matches('[data-tone]')){
    const index=(Number(e.target.dataset.tone)+(e.key==='ArrowRight'?1:2))%3;
    const button=$(`[data-tone="${index}"]`);
    button.focus();button.click();
  }else if(e.target===document.body||e.target.closest('#collection')){
    changeSeries(other());
    if(e.target.matches('[data-series]'))$(`[data-series="${series}"]`).focus();
  }
});
// Shared presentation links open the same controls as the on-page viewer.
const query = new URLSearchParams(location.search);
const requested = query.get('collection');
const initialSeries = ['fold','original','ember'].includes(requested) ? 'fold' : 'cove';
changeSeries(initialSeries,requested==='original'?'original':'new');
if (query.has('studio')) {
  if (requested==='tide'||requested==='ember') window.openStudio(requested,0,false);
  else window.openStudio(series,catalog[series].lead,query.get('studio')==='suite');
}
const prefetch=new Image();
prefetch.src=media(other()+'-dining');
