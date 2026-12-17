import {makeWorld,startView} from './world.js';
import {snapHouse} from './joins.js';
import {preset} from './presets.js';
import {hillside,hillViews} from './highland.js';
import storyDocument from './风起溪湾.json';
import townDocument from './溪湾镇.json';
import {views as townViews} from './town-views.js';
import {labels,defaults,limits,edge,clamp,bounded,world,local,curve,isStroke,isBuilding,dist,height,loadDocument,simplify} from './layout.js';
import {illustration,symbol} from './icons.js';
import {roofs,plasterColors,shutters} from './cottage.js';

const $=s=>document.querySelector(s), el=id=>document.getElementById(id);
const stage=el('stage'), shelf=el('shelf'), bar=el('bar'),handles=el('handles'),tip=el('tip');
const map=el('mini'),mapInk=map.getContext('2d');
// Visiting the town or the bridge never replaces the user's own town.
const currentSlot=()=>location.hash==='#bridge'?'bridge':
  location.hash==='#story'||(!location.hash&&document.documentElement.dataset.slot==='story')?'story':
  location.hash==='#hills'||(!location.hash&&document.documentElement.dataset.slot==='hills')?'hills':
  location.hash==='#town'||(!location.hash&&document.documentElement.dataset.slot==='town')?'town':'home';
const slot=currentSlot(),story=slot==='story',bridgeView=slot==='bridge',townView=slot==='town',hillView=slot==='hills';
const cacheKey='woodland-atelier.scene.v1'+(slot==='home'?'':'.'+slot);
const tour=el('tour');
let stops=[],lastTour='';
function refreshStops(){
  const hills=current==='hills';
  const key=hills?'hills':'town';
  if(key===lastTour)return;
  lastTour=key;
  const entries=hills?{town:'全镇',square:'集市',street:'坡街',gate:'石阶',wings:'三翼院',back:'背面',quay:'河岸',dusk:'灯市'}:
    {town:'全镇',square:'集市',quay:'河岸',keep:'北堡',gate:'城门',map:'俯视',dusk:'灯市'};
  tour.innerHTML=Object.entries(entries).map(([k,name])=>'<button data-look="'+k+'">'+name+'</button>').join('');
  stops=tour.querySelectorAll('button');
}
const clone=v=>JSON.parse(JSON.stringify(v));
let current=story||hillView?'hills':townView?'town':bridgeView?'brook':'prairie';
let items=story?loadDocument(storyDocument):hillView?hillside(townDocument).items:townView?loadDocument(townDocument):preset(current);
const touchUI=matchMedia('(pointer:coarse)').matches;
const narrow=innerWidth/innerHeight<.72;
const storyPose={...storyDocument.view,h:narrow?36.4:71,z:narrow?-10.8:-15.1,alt:.653,az:-.199,hour:16.1};
const stopsForHills=story?{...hillViews,town:storyPose,dusk:{...storyPose,hour:19.03}}:hillViews;
let savedView=story?storyPose:hillView?hillViews.town:townView?townViews.town:bridgeView?{x:5.52,z:3.11,az:-.15,alt:.38,h:7.1,hour:15.25}:undefined;
if(townView)el('opening').textContent='正在打开溪湾镇…';
if(bridgeView||townView||hillView||story){
  $('#openMenu span').textContent=story?'风起溪湾':hillView?'溪湾山城':townView?'溪湾镇':'溪桥试建';
  if(story){
    el('opening').textContent='正在打开风起溪湾…';
    el('visitFilm').innerHTML='恢复影片山城<span>可撤销</span>';
  }
  if(hillView){
    el('opening').textContent='正在打开溪湾山城…';
    el('visitHill').innerHTML='恢复初始山城<span>可撤销</span>';
  }
  if(townView)el('visitTown').innerHTML='恢复初始小镇<span>可撤销</span>';
  el('tip').textContent=story?(touchUI?'这里单独存档。点新空地可试建，双指缩放或平移':'这里单独存档。点新空地可试建，按 H 隐藏界面'):townView||hillView?'这里单独存档，点上方地名换视角，按 H 隐藏界面':'这里单独存档。点太阳可调时间，按 H 隐藏界面';
  setTimeout(()=>{if(el('tip').textContent.startsWith('这里单独'))el('tip').textContent=''},7000);
  el('backHome').hidden=false;
  el('backHome').onclick=()=>{persist();location.replace('#home')};
}
// Reload only once the destination fragment is committed. Immediately
// reloading after replace() can reopen the previous slot in Chromium.
window.addEventListener('hashchange',()=>{
  if(currentSlot()!==slot)location.reload();
});
try{
  const doc=JSON.parse(localStorage.getItem(cacheKey));
  if(doc){items=loadDocument(doc);current=['prairie','empty','brook','fort','town','hills'].includes(doc.preset)?doc.preset:'empty';savedView=doc.view;}
}catch{}
let app;
try{app=makeWorld(el('viewport'))}catch(err){el('fatal').hidden=false;throw err}
const view=app.view;
function prairieView(){
  const vertical=clamp((.86-innerWidth/innerHeight)/.41,0,1);
  return {...startView,x:startView.x-4.79*vertical};
}
const presets={hills:stopsForHills.town,town:townViews.town,prairie:prairieView(),empty:{...startView,alt:.615,h:30,x:0},brook:{az:-.31,alt:.65,h:20,x:.51,z:-2.49},fort:{az:.31,alt:.67,h:24.4,x:0,z:-1.56}};
function locate(v){
  const fallback=presets[current]||startView;
  for(const [k,[a,b]] of Object.entries({x:[-edge,edge],z:[-edge,edge],h:[3.6,321],az:[-999,999],alt:[.318,1.566]})){
    view[k]=Number.isFinite(v?.[k])?clamp(v[k],a,b):fallback[k];
  }
  if(Number.isFinite(v?.hour))view.hour=clamp(v.hour,6,19.5);
  app.orient();lightUI();
}
locate(savedView);
let next=1;
function reseed(){next=Math.max(0,...items.map(o=>o.id))+1}
reseed();
const paint=clone(defaults);
const vary={form:true,front:true};
let details=false;
let tool='select',selection=null,drag=null,space=false,prevBar,autosave,notice,restoreView;
let raf=0,dirty=true,redraw=true,fast=false,preview=false;
const history=[],future=[];
function chosen(){return items.find(i=>i.id===selection)}
function doc(){return {version:1,preset:current,items,view:{...view}}}
function persist(){
  clearTimeout(autosave);
  try{localStorage.setItem(cacheKey,JSON.stringify(doc()))}catch{say('浏览器未能自动保存，可从左上角导出文件')}
}
function deferSave(){clearTimeout(autosave);autosave=setTimeout(persist,380)}
function snapshot(){return JSON.stringify({items,current,selection,view})}
function commit(before){
  if(!before||JSON.stringify(JSON.parse(before).items)===JSON.stringify(items))return;
  history.push(before);if(history.length>70)history.shift();future.length=0;persist();buttons();
}
function buttons(){
  el('undo').disabled=!history.length;el('redo').disabled=!future.length;
  for(const b of shelf.children)b.classList.toggle('active',b.dataset.tool===tool);
}
function travel(back){
  if(drag)return;
  const from=back?history:future,to=back?future:history;
  if(!from.length)return;
  to.push(snapshot());
  const state=JSON.parse(from.pop());
  if(current!==state.current||dist([view.x,view.z],[state.view.x,state.view.z])>view.h){
    restoreView=null;locate(state.view);
  }
  const keepDetails=details&&selection===state.selection&&current===state.current;
  current=state.current;items=state.items;reseed();setTool('select',state.selection);
  if(keepDetails&&chosen()?.kind==='house'){details=true;properties()}
  request(true);persist();say(back?'已撤销':'已重做');
}
function install(data,name,v){
  if(drag)return;
  const before=snapshot();items=data;current=name;reseed();locate(v);restoreView=null;
  setTool('select');el('menu').hidden=true;el('openMenu').setAttribute('aria-expanded','false');
  commit(before);request(true);persist();
  if(!data.length)say('空白草场 · 选房屋，在地面拖出占地',5000);
}
function request(edit=false,quick=false,scene=true){
  dirty||=edit;redraw||=scene;fast=quick;
  if(!raf)raf=requestAnimationFrame(render);
}
function render(){
  raf=0;
  if(dirty||(!fast&&preview))app.sync(items,fast);
  if(redraw||dirty||(!fast&&preview))app.draw(fast);
  preview=fast;dirty=redraw=false;
  mark();drawMap();
  tour.hidden=!['town','hills'].includes(current);
  if(!tour.hidden)refreshStops();
  if(!tour.hidden)for(const b of stops){
    const pose=(current==='hills'?stopsForHills:townViews)[b.dataset.look];
    b.setAttribute('aria-pressed',String(Object.keys(pose).every(k=>Math.abs(pose[k]-view[k])<.001)));
  }
  document.body.dataset.ready='yes';
  stage.dataset.count=String(items.length);
  const metrics=app.metrics();
  stage.dataset.arch=metrics.arches;stage.dataset.bridges=metrics.bridges;stage.dataset.hiddenTrees=metrics.hiddenTrees;
  stage.dataset.meshGroups=metrics.meshGroups;
  stage.dataset.stairs=metrics.stairs;stage.dataset.high=metrics.high;
  stage.dataset.triangles=metrics.triangles;stage.dataset.calls=metrics.calls;
  stage.dataset.selected=chosen()?.kind||'';
}
function say(msg,time=3000){
  clearTimeout(notice);tip.textContent=msg;
  if(time)notice=setTimeout(()=>{tip.textContent=''},time);
}
const hints={
  select:touchUI?'单指拖物件或转动视角，双指缩放或平移':'拖动物件可移动，拖空地旋转，右键平移，滚轮缩放',
  house:touchUI?'轻点放房，拖动划出占地，松手后可调层数':'点击放置，拖出占地，按 R 旋转，按住 Alt 可暂时关闭吸附',
  tower:'从圆心向外拉，决定塔身粗细',
  wall:touchUI?'拖动画墙，降低墙高可变成木篱':'拖动画墙，按住 Shift 画直线，降低墙高可变成木篱',
  path:'拖动画小路，穿墙开门，过水搭桥',
  water:'拖出河道，点一下开池塘',
  tree:'点一下种一棵，按住拖动种一排',
  prop:'点击放置摆件，按 R 旋转',
  flowers:'点击种一簇花，拖动画出花带',
  hill:'向外拖出山坡，点已有地形的中心标记可再次编辑',
  erase:'点选要移除的物件，或拖过多个物件'
};
for(const [i,[kind,name]] of Object.entries(labels).entries()){
  const b=document.createElement('button');b.dataset.tool=kind;b.title=name+(i<10?' ['+(i+1)%10+']':' [G]');
  b.innerHTML=illustration(kind)+'<span>'+name+'</span>';shelf.append(b);
  b.onclick=()=>setTool(kind);
}
function setTool(k,id=null){
  tool=k;selection=id;prevBar=null;details=false;bar.scrollLeft=0;
  stage.classList.toggle('drawing',tool!=='select');stage.dataset.tool=k;
  el('brush').style.visibility='hidden';
  buttons();properties();request(false,false,false);
  const o=chosen();
  if(!o)say(hints[tool],3900);
  else if(o.kind==='hill')say('拖中心移动，拖圆点改半径，拉箭头调整高度');
  else if(isStroke(o))say('拖圆点改走向，拉动加号插点，拖线条可整体移动');
  else if(isBuilding(o))say(touchUI?'拖边点改尺寸，拉上方箭头加层，拖弧形钮旋转':'拖边点改尺寸，拉箭头加层，转动弧形钮改变朝向，按住 Alt 关闭吸附');
  else say('拖动物件换位置，可在下方更换样式');
}
const palette={tree:['#77a64c','#bbca53','#e88939','#326f55','#e99799','#528340'],
  flowers:['#fff','#ed7358','#ffbd42','#ab89d8','#ff9dc1'],house:roofs.map(row=>'#'+row[0].toString(16).padStart(6,'0'))};
const species=['橡树','嫩绿树','金枫','青杨','花树','灌木'];
function properties(){
  const o=chosen(),k=o?.kind||tool;
  const spec=o||paint[k];
  if(!spec){bar.hidden=true;bar.innerHTML='';return}
  const make=(act,text,label='',cls='')=>'<button data-act="'+act+'" class="'+cls+'" title="'+label+'" aria-label="'+label+'">'+text+'</button>';
  const icon=(act,label,cls='')=>make(act,symbol(act),label,cls);
  const opts=(key,arr)=>'<div class="pair">'+arr.map((t,i)=>make(key+'-'+i,t,t,spec[key]===i?'on':'')).join('')+'</div>';
  const colors=(key,arr,title)=>'<div class="hue">'+arr.map((color,i)=>'<button style="--c:'+color+'" data-act="'+key+'-'+i+'" title="'+title[i]+'" aria-label="'+title[i]+'" class="'+(spec[key]===i?'on':'')+'"></button>').join('')+'</div>';
  function slider(key,text,step=.05){
    const [min,max]=limits[k][key];
    return '<label>'+text+'<input type="range" name="'+key+'" aria-label="'+text+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+spec[key]+'"><output>'+Number(spec[key].toFixed(2))+'</output></label>';
  }
  function choose(key,title,values){
    const selected=!o&&vary[key]?-1:spec[key];
    const option=(t,i)=>'<option value="'+i+'"'+(selected===i?' selected':'')+'>'+t+'</option>';
    return '<label class="variants">'+title+'<select name="'+key+'" aria-label="'+title+'">'+
      (!o?option('自动搭配',-1):'')+values.map(option).join('')+'</select></label>';
  }
  let html='<b>'+labels[k]+'</b>';
  if(k==='house'){
    html+=make('details',details?'‹ 主体':'细节 ›',details?'返回主体设置':'门窗配色与装饰',details?'on':'muted');
    if(details){
      const toggle=(key,text)=>'<button data-act="'+key+'-'+(1-spec[key])+'" aria-pressed="'+Boolean(spec[key])+'" class="'+(spec[key]?'on':'muted')+'">'+text+'</button>';
      html+=slider('spacing','窗距',.01);
      html+='<i></i><span>门窗</span>'+colors('wood',shutters.map(a=>'#'+a[2].toString(16)),['孔雀绿','雾蓝','橄榄绿','枣红','胡桃木']);
      html+='<i></i><div class="pair">'+toggle('planter','花箱');
      if(!spec.style){
        html+=toggle('chimney','烟囱');
        if(spec.d*spec.roof>2.68&&spec.roof>.75&&spec.form!==2&&(spec.form!==1||spec.w-spec.d>1.26))html+=toggle('dormer','老虎窗');
        else html+='<button disabled title="屋面较低，调高坡度或加大进深">老虎窗</button>';
      }
      html+='</div><i></i><span>爬藤</span>'+opts('ivy',['无','自然','繁茂']);
    }
  }
  if(k==='house'&&!details||k==='tower'){
    html+='<div class="pair">'+icon('minus','减少层数')+'<span>'+spec.f+' 层</span>'+icon('plus','增加层数')+'</div>';
    html+=opts('style',[k==='house'?'坡顶':'尖顶','垛口']);
    if(k==='house'){
      if(!spec.style)html+=choose('form','屋型',['双坡顶','四坡顶','折线顶','偏脊顶']);
      html+=choose('front','立面',['百叶窗','木骨架','石拱窗','街铺','挑窗']);
    }
    if(!spec.style)html+=slider('roof','坡度')+colors('c',palette.house,['陶红','青灰','松绿','麦黄','砖红']);
    if(k==='house')html+='<i></i>'+colors('wall',plasterColors.map(n=>'#'+n.toString(16)),['米白墙','杏色墙','浅金墙','青灰墙']);
  }
  if(k==='hill')html+=opts('style',['山坡','台地','整平'])+slider('r','半径',.5)+slider('h',spec.style===2?'目标高度':'高差',.1);
  if(k==='path')html+=opts('style',['土路','石板','石阶']);
  if(k==='tree')html+=colors('c',palette.tree,species);
  if(k==='prop')html+=opts('c',['花车','蘑菇','长椅','路灯','果摊','花摊','喷泉']);
  if(k==='tree'||k==='prop')html+=slider('size','大小');
  if(k==='flowers')html+=colors('c',palette.flowers,['雏菊','虞美人','金盏花','薰衣草','粉花']);
  if(isStroke({kind:k}))html+=k==='wall'?slider('h','墙高'):slider('w','宽度');
  if(k!=='hill'&&!isStroke({kind:k})){
    html+='<div class="pair">'+icon('rotate','旋转 45°')+
      '<label class="orientation" title="输入朝向，单位为度"><input name="angle" aria-label="朝向角度" type="number" min="-360" max="360" step="1" value="'+Math.round(spec.angle*180/Math.PI%360)+'">°</label></div>';
  }
  if(o)html+='<i></i>'+icon('duplicate','复制')+icon('trash','删除','remove')+icon('close','取消选择');
  bar.innerHTML=html;bar.hidden=false;
}
function modify(fn){
  const o=chosen(),before=o?snapshot():null;
  fn(o||paint[tool]);
  if(o){commit(before);request(true)}
  properties();buttons();
}
function remove(){
  const o=chosen();if(!o)return;
  const before=snapshot();
  items=items.filter(q=>q!==o);setTool('select');commit(before);request(true);
}
function moveBy(o,source,dx,dz){
  if(isStroke(source)){
    const xs=source.points.map(p=>p[0]),zs=source.points.map(p=>p[1]);
    dx=clamp(dx,-edge-Math.min(...xs),edge-Math.max(...xs));dz=clamp(dz,-edge-Math.min(...zs),edge-Math.max(...zs));
    o.points=source.points.map(([x,z])=>[x+dx,z+dz]);
  }else [o.x,o.z]=bounded([source.x+dx,source.z+dz]);
}
function duplicate(){
  const src=chosen();if(!src)return;
  if(items.length>=2000){say('物件已满，请先保存或删去一些物件');return}
  const before=snapshot(),o=clone(src);o.id=next++;
  const d=(o.w||o.r*2||1.85)+.42;
  const sign=(o.x??o.points[0][0])+d>edge?-1:1;
  moveBy(o,src,Math.cos(view.az)*d*sign,-Math.sin(view.az)*d*sign+.37);
  items.push(o);setTool('select',o.id);commit(before);request(true);
}
function rotate(){
  const o=chosen()||paint[tool];if(o&&o.kind!=='hill'&&tool!=='hill'&&'angle' in o)modify(b=>{b.angle=(b.angle+Math.PI/4)%(Math.PI*2)});
}
bar.addEventListener('click',e=>{
  const act=e.target.closest('button')?.dataset.act;
  if(!act)return;
  if(act==='details'){
    details=!details;bar.scrollLeft=0;properties();request(false,false,false);
    if(details)say('绿色表示已开启，屋顶过低或空间不足时会略过对应装饰',4200);
    else if(chosen())say('拖动边点改尺寸，拉上方箭头改层数');
    return;
  }
  if(act==='close')return setTool('select');
  if(act==='duplicate')return duplicate();
  if(act==='trash')return remove();
  if(act==='rotate')return rotate();
  const [key,val]=act.split('-');
  modify(o=>{
    if(act==='minus'||act==='plus')o.f=clamp(o.f+(act==='plus'?1:-1),...limits[o.kind||tool].f);
    else o[key]=Number(val);
  });
});
bar.addEventListener('input',e=>{
  if(e.target.tagName==='SELECT')return;
  const o=chosen()||paint[tool],input=e.target;
  if(!prevBar)prevBar=snapshot();
  if(input.name==='angle')return;
  o[input.name]=Number(input.value);input.nextElementSibling.value=input.value;
  if(chosen())request(true,true);
});
bar.addEventListener('change',e=>{
  if(e.target.tagName==='SELECT'){
    const key=e.target.name,value=Number(e.target.value);
    if(!chosen())vary[key]=value<0;
    if(value<0){properties();return}
    modify(o=>{o[key]=value});return;
  }
  if(e.target.name==='angle'){
    const input=e.target,o=chosen()||paint[tool];
    if(!input.value||!input.validity.valid){
      input.value=Math.round(o.angle*180/Math.PI%360);prevBar=null;return;
    }
    o.angle=Number(input.value)*Math.PI/180;
    input.value=Math.round(o.angle*180/Math.PI%360);
  }
  if(chosen()){commit(prevBar);request(true)}
  prevBar=null;
});

// All handles project from the same world coordinates as the generated meshes.
const project=(p,h)=>app.projected(p,h);
const xy=([x,y])=>x.toFixed(1)+','+y.toFixed(1);
function mark(){
  const o=chosen(),marks=[];
  let base='',edit='';
  const pin=(action,p,title,glyph='',cls='node')=>{
    if(!Number.isFinite(p[0]+p[1])||p[0]<-10||p[1]<-10||p[0]>innerWidth+10||p[1]>innerHeight+10)return;
    marks.push('<button class="'+cls+'" aria-label="'+title+'" title="'+title+'" data-handle="'+action+'" style="left:'+p[0]+'px;top:'+p[1]+'px">'+(glyph?symbol(glyph):'')+'</button>');
  };
  if(tool==='hill'&&!drag)for(const t of items){
    if(t.kind==='hill')pin('hill:'+t.id,project([t.x,t.z],.11),'编辑这处地形','height','terrainPin');
  }
  if(o&&isStroke(o)){
    const line=app.line(o.id),y=o.kind==='wall'?o.h+.09:.11;
    if(line){
      base='M'+line.xy.map(p=>xy(project(p,y))).join('L');
      o.points.forEach((p,i)=>{
        const a=project(p,y);
        if(!drag?.drawing||i===o.points.length-1||!i)pin('p:'+i,a,'移动节点');
        if(i>0&&!drag){
          const b=project(o.points[i-1],y);
          if(dist(a,b)>59)pin('i:'+i,[(a[0]+b[0])/2,(a[1]+b[1])/2],'插入节点','plus','insert');
        }
      });
    }
  }else if(o){
    const rect=o.kind==='house',round=o.kind==='tower',r=o.r||o.size||1;
    const w=rect?o.w/2:r,d=rect?o.d/2:r;
    const at=(x,z,h=.08)=>{
      const p=world(o,x,z);
      return project(p,h+(isBuilding(o)?app.base(o)-app.elevation(...p):0));
    };
    const ring=rect?[[-w,-d],[w,-d],[w,d],[-w,d]]:Array.from({length:49},(_,j)=>[w*Math.cos(j*Math.PI/24),w*Math.sin(j*Math.PI/24)]);
    base='M'+ring.map(p=>xy(at(...p))).join('L')+'Z';
    if(rect&&details){
      // Leave the shutters, windows and roof unobstructed when decorating.
      // Small brackets mark only the two corners on the near side.
      const a=view.az-o.angle,f=Math.cos(a),s=Math.sin(a);
      const nearZ=Math.abs(f)>=Math.abs(s),side=Math.sign(nearZ?f:s)||1;
      base=[-1,1].map(t=>{
        const u=nearZ?t:side,v=nearZ?side:t;
        const x=u*(w+.16),z=v*(d+.16);
        return 'M'+xy(at(x-u*.43,z,.03))+'L'+xy(at(x,z,.03))+'L'+xy(at(x,z-v*.43,.03));
      }).join('');
    }else if(!drag?.drawing){
      for(const [key,x,z] of [['east',w,0],['west',-w,0],['north',0,-d],['south',0,d]])
        pin(key,at(x,z),'调整尺寸');
      if(isBuilding(o)){
        const p=at(0,0,height(o)+.26);
        pin('high',[p[0],Math.max(43,p[1]-19)],'拖动调整层数','height','round');
      }
      if(o.kind==='hill'){
        const p=at(0,0);
        pin('move',p,'移动地形','move','round');
        pin('high',[p[0],p[1]-51],'调整地形高度','height','round');
      }else{
      const corner=at(w,d),tail=at(w+.7,d+.7);
      const delta=dist(corner,tail)||1;
      const to=corner.map((v,j)=>v+(tail[j]-v)*Math.max(1,36/delta));
      edit='M'+xy(corner)+'L'+xy(to);
      pin('turn',to,'自由旋转','rotate','round');
      }
    }
  }
  el('shadowLine').setAttribute('d',base);el('selectionLine').setAttribute('d',base);
  el('editLine').setAttribute('d',edit);
  handles.innerHTML=marks.join('');
  const measure=el('measure');
  let metric='';
  if(o&&drag?.obj===o&&drag.moved){
    if(isStroke(o))metric=(app.line(o.id)?.len||0).toFixed(1)+' 米';
    else if(o.kind==='house')metric=o.w.toFixed(1)+' × '+o.d.toFixed(1)+' 米 · '+o.f+' 层';
    else if(o.kind==='hill')metric='半径 '+o.r.toFixed(1)+' 米 · 高度 '+o.h.toFixed(1)+' 米';
    else if(o.kind==='tower')metric='直径 '+(2*o.r).toFixed(1)+' 米 · '+o.f+' 层';
    if(drag.align)metric+=' · '+drag.align;
    if(drag.mode==='turn')metric=Math.round((o.angle*180/Math.PI%360+360)%360)+'°';
  }
  measure.hidden=!metric;
  if(metric){
    measure.textContent=metric;measure.style.left=clamp(drag.mx,96,innerWidth-96)+'px';
    measure.style.top=clamp(drag.my-69,12,innerHeight-60)+'px';
  }
}

function drawMap(){
  el('overview').querySelector('span').textContent=restoreView?'返回近景':'全场 '+2*edge+' 米';
  if(el('mapPanel').hidden)return;
  const ctx=mapInk,d=map.width;
  ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#abc876';ctx.fillRect(0,0,d,d);
  ctx.translate(d/2,d/2);ctx.scale(d/(2*edge),d/(2*edge));
  ctx.lineJoin=ctx.lineCap='round';
  const line=(points,color,w,fill)=>{
    ctx.beginPath();ctx.moveTo(...points[0]);
    for(const p of points.slice(1))ctx.lineTo(...p);
    if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill()}
    ctx.lineWidth=w;ctx.strokeStyle=color;ctx.stroke();
  };
  for(let j=-96;j<=96;j+=32){
    line([[-edge,j],[edge,j]],'#66864742',.8);
    line([[j,-edge],[j,edge]],'#66864742',.8);
  }
  for(const o of items)if(o.kind==='hill'){
    const tone=o.h<0?'#326a80':'#668948';
    const halo=ctx.createRadialGradient(o.x,o.z,0,o.x,o.z,o.r);
    halo.addColorStop(0,tone+'b8');halo.addColorStop(1,tone+'00');
    ctx.fillStyle=halo;ctx.fillRect(o.x-o.r,o.z-o.r,o.r*2,o.r*2);
    if(o.id===selection||tool==='hill'){
      ctx.beginPath();ctx.arc(o.x,o.z,o.r,0,Math.PI*2);ctx.strokeStyle=o.id===selection?'#fffac6':'#61753b';ctx.lineWidth=1.3;ctx.stroke();
    }
  }
  for(const kind of ['water','path','flowers','wall','tree','house','tower','prop']){
    for(const o of items){
      if(o.kind!==kind)continue;
      const color=o.id===selection?'#ffec81':({water:'#468e9a',path:'#fff1be',flowers:'#f9da9e',wall:'#886355',tree:'#4e8448',house:'#ad5534',tower:'#45576a',prop:'#9d7535'})[kind];
      if(isStroke(o)&&o.points.length>1)line(app.line(o.id)?.xy||o.points,color,Math.max(1.85,o.w||0));
      else{
        const [x,z]=o.points?.[0]||[o.x,o.z];
        ctx.save();ctx.translate(x,z);ctx.rotate(-o.angle||0);ctx.fillStyle=color;
        if(kind==='house')ctx.fillRect(-o.w/2,-o.d/2,o.w,o.d);
        else{ctx.beginPath();ctx.arc(0,0,Math.max(o.r||o.size||o.w*.5||0,1.5),0,2*Math.PI);ctx.fill()}
        ctx.restore();
      }
    }
  }
  const poly=[[0,0],[innerWidth,0],[innerWidth,innerHeight],[0,innerHeight]].map(p=>app.flat(...p));
  line(poly,'#3159419c',4,'#ffffff2e');line(poly,'#fffdee',2.5,'#ffffff10');
  ctx.fillStyle='#fffceb';ctx.strokeStyle='#36573f';ctx.lineWidth=1.2;
  ctx.beginPath();ctx.arc(view.x,view.z,4,0,Math.PI*2);ctx.fill();ctx.stroke();
}
let mapPointer=null,scrollTimer;
function mapMove(e){
  const rect=map.getBoundingClientRect();
  if(restoreView||view.h>100){
    locate({...(restoreView??presets[current]),hour:view.hour});restoreView=null;
  }
  view.x=clamp(((e.clientX-rect.left)/rect.width*2-1)*edge,-edge,edge);
  view.z=clamp(((e.clientY-rect.top)/rect.height*2-1)*edge,-edge,edge);
  app.orient();request(false,true);
}
map.onpointerdown=e=>{
  if(drag||mapPointer!==null)return;
  e.preventDefault();map.setPointerCapture(e.pointerId);mapPointer=e.pointerId;mapMove(e);
};
map.onpointermove=e=>{if(mapPointer===e.pointerId)mapMove(e)};
map.onlostpointercapture=e=>{if(mapPointer===e.pointerId){mapPointer=null;request();deferSave()}};
el('overview').onclick=()=>{
  if(restoreView){locate({...restoreView,hour:view.hour});restoreView=null}
  else{
    restoreView={...view};
    locate({az:0,alt:1.566,h:320,x:0,z:innerWidth>innerHeight?17:0});
    say(touchUI?'轻点小地图前往任意地点，双指张开拉近':'点击小地图前往任意地点，滚轮可在指针处拉近');
  }
  request();deferSave();
};
el('mapBtn').onclick=()=>{
  el('mapPanel').hidden=!el('mapPanel').hidden;
  drawMap();
};
function lightUI(){
  el('hour').value=view.hour;
  const t=Math.round(view.hour*60);
  el('timeLabel').value=[Math.floor(t/60),t%60].map(n=>String(n).padStart(2,'0')).join(':');
  for(const b of document.querySelectorAll('[data-hour]'))b.classList.toggle('on',Math.abs(view.hour-Number(b.dataset.hour))<.01);
}
function setHour(hour,fast=false){
  view.hour=hour;lightUI();app.orient();request(false,fast);deferSave();
}
function sunlightPanel(show){
  el('skyPanel').hidden=!show;el('skyBtn').setAttribute('aria-expanded',String(show));
}
for(const key of ['motion','cutaway']){
  const field=el(key);
  try{const v=localStorage.getItem(cacheKey+'.'+key);if(v!==null)app.controls[key]=v==='true'}catch{}
  field.checked=app.controls[key];
  field.onchange=()=>{
    app.controls[key]=field.checked;
    try{localStorage.setItem(cacheKey+'.'+key,String(field.checked))}catch{}
    if(key==='motion')app.resume();else request();
  };
}
el('skyBtn').onclick=()=>sunlightPanel(el('skyPanel').hidden);
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#skyPanel,#skyBtn'))sunlightPanel(false)});
for(const b of document.querySelectorAll('[data-hour]'))b.onclick=()=>setHour(Number(b.dataset.hour));
el('hour').oninput=e=>setHour(Number(e.target.value),true);
el('hour').onchange=e=>setHour(Number(e.target.value));
el('reset').onclick=()=>{restoreView=null;locate();request();deferSave()};
function magnify(f,x=innerWidth/2,y=innerHeight/2){
  if(drag)return;
  app.zoom(f,x,y);if(view.h<90)restoreView=null;
  request(false,true);clearTimeout(scrollTimer);
  scrollTimer=setTimeout(()=>{if(!drag)request();deferSave()},142);
}
stage.addEventListener('wheel',e=>{
  e.preventDefault();
  const delta=e.deltaY*(e.deltaMode===1?15:e.ctrlKey?4:1);
  magnify(Math.exp(clamp(.0019*delta,-1,1)),e.clientX,e.clientY);
},{passive:false});
el('near').onclick=()=>magnify(.74);
el('far').onclick=()=>magnify(1/.74);
el('undo').onclick=()=>travel(true);
el('redo').onclick=()=>travel(false);
el('blank').onclick=()=>install([], 'empty');
el('eye').onclick=()=>{
  document.body.classList.toggle('clean');
  if(document.body.classList.contains('clean'))setTool('select');
};
const dialog=$('dialog');
el('help').onclick=()=>dialog.showModal();
el('got').onclick=el('close').onclick=()=>dialog.close();
function menu(show){
  el('menu').hidden=!show;
  el('openMenu').setAttribute('aria-expanded',String(show));
}
el('openMenu').onclick=()=>menu(el('menu').hidden);
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#menu,#openMenu'))menu(false)});
for(const b of document.querySelectorAll('[data-world]'))b.onclick=()=>install(preset(b.dataset.world),b.dataset.world);
el('visitFilm').onclick=()=>{
  menu(false);
  if(story){install(loadDocument(storyDocument),'hills',storyPose);say('已恢复影片山城，可撤销');return}
  persist();location.hash='story';
};
el('visitTown').onclick=()=>{
  if(drag)return;
  if(townView){install(loadDocument(townDocument),'town',townViews.town);say('已恢复溪湾镇，可撤销');return}
  persist();location.hash='town';
};
el('visitHill').onclick=()=>{
  if(drag)return;
  if(hillView){install(hillside(townDocument).items,'hills',hillViews.town);say('已恢复溪湾山城，可撤销');return}
  persist();location.hash='hills';
};
tour.onclick=e=>{
  const k=e.target.closest('button')?.dataset.look;
  if(drag||!k)return;
  restoreView=null;setTool('select');say('');
  locate((current==='hills'?stopsForHills:townViews)[k]);request();deferSave();
};
el('export').onclick=()=>{
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([JSON.stringify(doc())],{type:'application/json'}));
  a.download=story&&current==='hills'?'风起溪湾.json':current==='hills'?'溪湾山城.json':current==='town'?'溪湾镇.json':'林地造屋.json';a.click();menu(false);
  setTimeout(()=>URL.revokeObjectURL(a.href),3000);
};
el('import').onclick=()=>el('file').click();
el('file').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  try{
    const json=JSON.parse(await file.text());
    install(loadDocument(json),Object.hasOwn(presets,json.preset)?json.preset:'empty',json.view);
    say('场景已打开');
  }catch{say('无法读取场景，请选择本工具保存的 JSON 文件')}
  e.target.value='';menu(false);
};

const touches=new Map();
let lastNode,touchOrigin;
function touchInfo(){
  const [a,b]=[...touches.values()];
  return {x:(a[0]+b[0])/2,y:(a[1]+b[1])/2,len:Math.max(5,dist(a,b))};
}
function cancel(){
  if(drag?.before){
    const prev=JSON.parse(drag.before);
    items=prev.items;selection=prev.selection;reseed();properties();
  }
  drag=null;stage.classList.remove('drag');request(true);
}
function create(kind,p) {
  const o={kind,id:next++,...paint[kind]};
  if(kind==='house'){
    if(vary.front)o.front=[4,0,1,2,4,3,0,1,3,2,1][o.id%11];
    if(vary.form)o.form=[3,0,1,0,2,3,1,2,0,1,0,3,0][o.id%13];
    if(vary.front&&paint.house.spacing===1)o.spacing=[.96,1,1.12,1.35,.89,1.23][o.id%6];
  }
  if(isStroke(o))o.points=[p];
  else [o.x,o.z]=p;
  items.push(o);return o;
}
function eraseAt(x,y){
  const o=app.pick(x,y);
  if(o)items=items.filter(it=>it.id!==o.id);
}
function startDrag(e){
  if(e.button>2||mapPointer!==null||!document.body.dataset.ready)return;
  const x=e.clientX,y=e.clientY;
  if(e.pointerType==='touch'){
    if(!touches.size)touchOrigin={tool,selection};
    touches.set(e.pointerId,[x,y]);
    stage.setPointerCapture(e.pointerId);
    if(touches.size>=2){
      // The first finger may have picked a building before a pinch began.
      // Restore the tool and selection from before that first contact.
      cancel();setTool(touchOrigin.tool,touchOrigin.selection);
      drag={mode:'pinch',...touchInfo()};return;
    }
  }
  if(drag)return;
  e.preventDefault();
  stage.setPointerCapture(e.pointerId);
  el('brush').style.visibility='hidden';
  const pin=e.target.closest('[data-handle]')?.dataset.handle;
  if(tool==='hill'&&pin?.startsWith('hill:')){setTool('select',Number(pin.slice(5)));return}
  const p=app.flat(x,y),a=bounded(p);
  const d=drag={id:e.pointerId,x,y,p,ax:view.az,ay:view.alt,anchor:a};
  if(e.button!==0||space){
    d.mode='pan';stage.classList.add('drag');return;
  }
  if(tool==='select'){
    const o=document.body.classList.contains('clean')?null:pin?chosen():app.pick(x,y);
    if(!pin&&selection!==(o?.id??null))setTool('select',o?.id??null);
    if(!o){d.mode='orbit';stage.classList.add('drag');return}
    d.mode=pin||'move';d.obj=o;d.before=snapshot();
    if(o.kind==='hill'){
      d.level=app.elevation(...p);d.p=app.flat(x,y,d.level);
    }else if(!pin&&app.pickHeight!==0){
      // Moving by the point grasped on a roof or facade keeps perspective
      // from displacing the building toward the camera.
      d.level=app.pickHeight;d.p=app.flat(x,y,d.level);
    }
    if(pin&&isStroke(o)){
      const [act,index]=pin.split(':');d.index=Number(index);
      d.mode='vertex';d.level=app.elevation(...o.points[d.index])+(o.kind==='wall'?o.h+.09:.11);
      d.p=app.flat(x,y,d.level);
      if(act==='i'&&o.points.length>=2000){drag=null;say('本笔控制点已满，请另起一笔');return}
      if(act==='i'){
        o.points.splice(d.index,0,bounded(d.p));
      }else if(act==='p'){
        if(lastNode?.id===o.id&&lastNode.index===d.index&&performance.now()-lastNode.at<430&&d.index>0&&d.index<o.points.length-1){
          o.points.splice(d.index,1);commit(d.before);request(true);lastNode=null;drag=null;return;
        }
        lastNode={id:o.id,index:d.index,at:performance.now()};
      }
    }
    d.src=clone(o);request(false,false,false);return;
  }
  if(Math.abs(p[0])>edge||Math.abs(p[1])>edge){
    drag=null;say('已到草场边界，拖动小地图返回草地');return;
  }
  d.before=snapshot();
  if(tool==='erase'){
    d.mode='erase';eraseAt(x,y);request(true,true);return;
  }
  if(items.length>=2000){drag=null;say('本场景的物件已满，可删除物件或另存后新建');return}
  d.mode='paint';d.drawing=true;
  if(tool==='hill'||tool==='house'||tool==='tower')d.level=app.elevation(...p);
  d.obj=create(tool,a);d.src=clone(d.obj);
  if(tool!=='tree'&&tool!=='prop')selection=d.obj.id;
  d.last=a;request(true,true);
}
function drawAt(d,p,straight){
  const o=d.obj,s=d.src,kind=o.kind;
  if(isStroke(o)){
    if(straight)o.points=[d.anchor,p];
    else if(dist(o.points.at(-1),p)>.145&&o.points.length<2000)o.points.push(p);
  }else if(kind==='house'){
    const [x,z]=local(s,p);
    o.w=clamp(Math.abs(x),...limits.house.w);o.d=clamp(Math.abs(z),...limits.house.d);
    [o.x,o.z]=bounded(world(s,(Math.sign(x)||1)*o.w/2,(Math.sign(z)||1)*o.d/2));
  }else if(kind==='tower'||kind==='hill')o.r=clamp(dist(p,d.anchor),...limits[kind].r);
  else if(kind==='tree'){
    const gap=(o.c===5?1.15:2.36)*o.size;
    const n=dist(d.last,p),from=d.last;
    for(let i=1;i*gap<=n&&items.length<2000;i++){
      d.last=p.map((v,k)=>from[k]+(v-from[k])*i*gap/n);
      const t=create(kind,d.last);
      t.angle+=t.id*2.4%6.28;
      t.size=clamp(t.size*(.92+.13*Math.sin(t.id*14)),...limits.tree.size);
    }
  }else [o.x,o.z]=p;
}
function editAt(d,p,dy,snap){
  const {obj:o,src:s,mode}=d;
  const dx=p[0]-d.p[0],dz=p[1]-d.p[1];
  if(mode==='move')moveBy(o,s,dx,dz);
  else if(mode==='high'){
    if(s.kind==='hill'){
      o.h=clamp(Math.round((s.h-dy*.034)*10)/10,...limits.hill.h);
      properties();return;
    }
    const f=clamp(s.f+Math.round(-dy/44),...limits[s.kind].f);
    if(o.f!==f){o.f=f;properties()}
  }else if(mode==='turn'){
    let angle=s.angle+Math.atan2(p[0]-s.x,p[1]-s.z)-Math.atan2(d.p[0]-s.x,d.p[1]-s.z);
    if(snap)angle=Math.round(angle*12/Math.PI)*Math.PI/12;
    o.angle=angle;
  }else if(mode==='vertex'){
    const i=d.index,at=s.points[i],end=s.points.length-1;
    o.points[i]=bounded([at[0]+dx,at[1]+dz]);
    if(end>2&&dist(s.points[0],s.points[end])<.02&&(i===0||i===end))o.points[end-i]=o.points[i];
    lastNode=null;
  }else{
    const axis=['east','west'].includes(mode)?0:1,sign=['east','south'].includes(mode)?1:-1;
    const diff=sign*(local(s,p)[axis]-local(s,d.p)[axis]);
    if(s.kind==='house'){
      const key=axis?'d':'w';
      o[key]=clamp(s[key]+diff,...limits.house[key]);
      const step=sign*(o[key]-s[key])/2;
      [o.x,o.z]=bounded(world(s,axis?0:step,axis?step:0));
    }else if(s.kind==='tower'||s.kind==='hill')o.r=clamp(s.r+diff,...limits[s.kind].r);
    else o.size=clamp(s.size+diff,...limits[s.kind].size);
  }
}
function previewBrush(x,y){
  if(tool==='select'||!paint[tool])return;
  const c=el('brush'),p=app.flat(x,y),b=paint[tool];
  if(tool==='house'){
    const o={...b,x:p[0],z:p[1]},w=b.w/2,d=b.d/2;
    const pt=(u,v)=>xy(project(world(o,u,v),.045));
    c.setAttribute('d','M'+[pt(-w,-d),pt(w,-d),pt(w,d),pt(-w,d)].join('L')+'ZM'+pt(-w,0)+'L'+pt(w,0)+'M'+pt(-.32,d)+'L'+pt(0,d+.33)+'L'+pt(.32,d));
    c.style.visibility='visible';return;
  }
  const r=b.r??b.size??(b.w||.46)/2;
  const size=Math.max(4,dist(project(p),project([p[0]+Math.cos(view.az)*r,p[1]-Math.sin(view.az)*r])));
  const rad=size+' '+Math.max(3,size*Math.sin(view.alt));
  c.setAttribute('d','M'+(x-size)+' '+y+'a'+rad+' 0 1 0 '+(2*size)+' 0a'+rad+' 0 1 0 '+(-2*size)+' 0Z');
  c.style.visibility='visible';
}
function moveDrag(e){
  const d=drag,x=e.clientX,y=e.clientY;
  if(!d){if(e.pointerType==='mouse')previewBrush(x,y);return}
  if(touches.has(e.pointerId))touches.set(e.pointerId,[x,y]);
  if(d.mode==='pinch'){
    if(touches.size<2)return;
    const t=touchInfo();
    app.zoom(d.len/t.len,d.x,d.y,t.x,t.y);Object.assign(d,t);
    if(view.h<90)restoreView=null;
    request(false,true);return;
  }
  if(d.id!==e.pointerId)return;
  const dx=x-d.x,dy=y-d.y;
  if(!d.moved&&Math.hypot(dx,dy)<3)return;
  d.moved=true;d.mx=x;d.my=y;
  const p=app.flat(x,y,d.level);
  if(d.mode==='pan'){app.pan(d.p,p);request(false,true);return}
  if(d.mode==='orbit'){
    view.az=d.ax-dx*.0058;view.alt=clamp(d.ay+dy*.0047,.318,1.566);
    app.orient();request(false,true);return;
  }
  if(d.mode==='erase')eraseAt(x,y);
  else if(d.mode==='paint')drawAt(d,bounded(p),e.shiftKey);
  else editAt(d,p,dy,e.shiftKey);
  if(d.obj?.kind==='house'&&['move','paint','west','east','north','south'].includes(d.mode)){
    // Recompute from the original state each time, so holding Alt releases it.
    if(d.mode==='move'||d.mode==='west'||d.mode==='east')d.obj.d=d.src.d;
    d.obj.angle=d.src.angle;
    d.align=e.altKey?'':snapHouse(d.obj,items,clamp(8*app.metrics().metres,.085,.28));
  }
  request(true,true);
}
function endDrag(e){
  touches.delete(e.pointerId);
  const d=drag;
  if(!d)return;
  if(d.mode==='pinch'){if(touches.size)return}
  else if(d.id!==e.pointerId)return;
  if(e.type==='pointercancel'){cancel();return}
  drag=null;stage.classList.remove('drag');
  if(!d.moved&&d.mode==='orbit'&&document.body.classList.contains('clean'))el('eye').click();
  // Selecting a model only changes the projected handles and controls.
  // No terrain, shadows or water reflections need to be regenerated.
  if(!d.moved&&(d.mode==='move'||d.mode==='orbit'||d.mode==='pan')){
    request(false,false,false);return;
  }
  if(d.mode==='paint'){
    const o=d.obj;
    if(isStroke(o)){
      if(o.kind==='wall'&&(o.points.length===1||curve(o.points).len<.34)){
        const [x,z]=d.anchor;o.points=[bounded([x-1.62,z]),bounded([x+1.62,z])];
      }
      o.points=simplify(o.points,clamp(app.metrics().metres*2,.093,.65)).slice(0,2000);
      if(o.points.length>=4&&dist(o.points[0],o.points.at(-1))<.5)o.points[o.points.length-1]=o.points[0];
    }
    if(tool!=='tree'&&tool!=='prop'&&!e.ctrlKey&&!e.metaKey)setTool('select',o.id);
    else selection=null;
  }
  if(d.before){commit(d.before);properties()}else deferSave();
  request(Boolean(d.before));
}
stage.onpointerdown=startDrag;
stage.onpointermove=e=>{
  if(drag?.drawing&&isStroke(drag.obj)&&e.getCoalescedEvents){
    const samples=e.getCoalescedEvents();
    if(samples.length){for(const sample of samples)moveDrag(sample);return}
  }
  moveDrag(e);
};
stage.onpointerup=stage.onpointercancel=endDrag;
stage.onlostpointercapture=e=>{if(drag?.id===e.pointerId)cancel()};
stage.oncontextmenu=e=>e.preventDefault();
stage.onpointerleave=()=>{el('brush').style.visibility='hidden'};
window.addEventListener('keydown',e=>{
  if(dialog.open||e.target.matches('select'))return;
  if(e.target.matches('input[name=angle]')){
    if(e.key==='Escape')e.target.value=Math.round((chosen()||paint[tool]).angle*180/Math.PI%360);
    if(e.key==='Enter'||e.key==='Escape')e.target.blur();
    return;
  }
  const k=e.key.toLowerCase(),ctrl=e.ctrlKey||e.metaKey;
  if(k==='escape'){
    if(drag)cancel();
    else if(details){details=false;properties();request(false,false,false)}
    else if(!el('menu').hidden)menu(false);
    else if(!el('skyPanel').hidden)sunlightPanel(false);
    else if(document.body.classList.contains('clean'))el('eye').click();
    else setTool('select');
    return;
  }
  if(drag)return;
  if(ctrl&&['z','y','d'].includes(k)){
    e.preventDefault();if(k==='d')duplicate();else travel(k==='z'&&!e.shiftKey);
  }else if(!ctrl&&!e.altKey){
    if(k===' '){
      if(e.target.matches('input,button:focus-visible'))return;
      space=true;e.preventDefault();
    }
    if(k==='h')el('eye').click();
    if(k==='g')setTool('hill');
    if(k==='r')rotate();
    if(k==='backspace'||k==='delete'){e.preventDefault();remove()}
    if(/^\d$/.test(k))setTool(Object.keys(labels)[(Number(k)+9)%10]);
    if(k==='='||k==='+')magnify(.8);
    if(k==='-')magnify(1.25);
  }
});
window.addEventListener('keyup',e=>{if(e.key===' ')space=false});
window.addEventListener('blur',()=>{space=false;touches.clear();if(drag)cancel()});
window.addEventListener('resize',()=>{
  // Reframe only the untouched opening shot. Panned or zoomed views stay put.
  const home=presets.prairie;
  const original=current==='prairie'&&Object.keys(home).every(k=>Math.abs(view[k]-home[k])<.001);
  presets.prairie=prairieView();
  if(original)Object.assign(view,presets.prairie);
  app.resize();request();
});
window.addEventListener('pagehide',()=>{if(!drag)persist()});
if(innerWidth<580)el('mapPanel').hidden=true;
if(view.h>300&&view.alt>1.53)restoreView={...presets[current]};
stage.dataset.tool='select';buttons();properties();request(true);
