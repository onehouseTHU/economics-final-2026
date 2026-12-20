'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const all = (s, el = document) => Array.from(el.querySelectorAll(s));
  const icons = {
    book: 'M12 6c-3-2-7-2-10-1v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1v14',
    wrong:'M6 3h11a2 2 0 0 1 2 2v15H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm13 13H6a2 2 0 0 0-2 2M9.5 7l4.5 5m0-5-4.5 5',
    star:'m12 2 3.1 6.35 7.05 1.02-5.1 4.96 1.2 7.01L12 18l-6.25 3.34 1.2-7.01-5.1-4.96L8.9 8.35Z',
    help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM9.2 9a2.85 2.85 0 1 1 4.6 2.2c-1 .75-1.8 1.1-1.8 2.6m0 3h.01',
    settings:'M10 2h4l.75 2.65 2.3 1.3 2.65-.67 2 3.45-1.95 2V13l1.95 2.2-2 3.45-2.65-.68-2.3 1.36L14 22h-4l-.75-2.67-2.3-1.36-2.65.68-2-3.45L4.25 13v-2.3L2.3 8.73l2-3.45 2.65.67 2.3-1.3Zm5.4 10a3.4 3.4 0 1 1-6.8 0 3.4 3.4 0 0 1 6.8 0Z',
    search:'M18 10.5A7.5 7.5 0 1 1 3 10.5a7.5 7.5 0 0 1 15 0ZM16 16l5 5',
    filter:'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2.25 2.25 0 1 1-4.5 0 2.25 2.25 0 1 1 4.5 0ZM17.5 17a2.25 2.25 0 1 1-4.5 0 2.25 2.25 0 1 1 4.5 0Z',
    shuffle:'M3 6h2c5.7 0 7.5 12 13 12h3m-3.4-3.4L21 18l-3.4 3.4M3 18h2c2 0 3.45-1.48 4.7-3.3M14.4 9.3C15.7 7.6 16.6 6 18 6h3m-3.4-3.4L21 6l-3.4 3.4',
    order:'M5 3v18m-3-3 3 3 3-3M10 5h12M10 12h9m-9 7h6',
    edit:'M12 4H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-7M17.8 3a2.3 2.3 0 0 1 3.2 3.2l-10 10-4 1 1-4Z',
    bulb:'M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9Zm1 4h4',
    enter:'M20 5v8a2 2 0 0 1-2 2H3m5-5-5 5 5 5',
    left:'m14.5 5-7 7 7 7', right:'m9.5 5 7 7-7 7', down:'m6 9 6 6 6-6',
    grid:'M3 3h7v7H3ZM14 3h7v7h-7ZM3 14h7v7H3ZM14 14h7v7h-7Z',
    expand:'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6',
    keyboard:'M4 5h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2Zm2 4h.1m3.9 0h.1m3.9 0h.1m3.9 0h.1M6 12h.1m3.9 0h.1m3.9 0h.1m3.9 0h.1M8 15h8',
    layers:'m2 7 10-5 10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5',
    x:'M6 6l12 12M6 18 18 6', check:'m4 12 5 5L20 6',
    retry:'M3 11a9 9 0 1 1 3 8M3 4v7h7',
  };
  const icon = name => `<svg aria-hidden="true" class="icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[name]}"/></svg>`;
  all('[data-icon]').forEach(el => el.outerHTML=icon(el.dataset.icon));
  if (!window.ECON || !window.katex) {
    $('warning').hidden=false;
    $('warning').textContent='题库或公式资源加载失败，请刷新页面重试。';
    return;
  }
  const {questions:bank,shared}=window.ECON;
  const byId=new Map(bank.map(q=>[q.id,q]));
  const bookName=['期末全部','上册选择','下册选择','上册计算','下册计算','作业一','作业二','作业三','补充全部','两部分合练','全部计算'];
  const scopes=[0,1,2,10,3,4,8,5,6,7,9];
  const inBook=q=>view.book===9 || (view.book===10?!!q.calc:view.book===8?!!q.hw:view.book===0?!q.hw:q.book===view.book);
  const byHomework=new Map(bank.filter(q=>q.lesson).map(q=>[q.lesson.id,q]));
  const ids=['','1','2','c1','c2','h1','h2','h3'];
  const letters='ABCD';
  const macros={'\\dd':'\\,\\mathrm{d}','\\MPL':'\\mathrm{MP}_L','\\MPK':'\\mathrm{MP}_K'};
  for(const name of ['MRS','MRT','MU','CS','TS','DWL','MC','AVC','ATC','VMP']) macros['\\'+name]='\\mathrm{'+name+'}';
  function math(el) {
    for(const span of all('.tex',el)) {
      const display=span.tagName==='DIV';
      const content=span.textContent;
      katex.render((!display && span.closest('#options')?'\\displaystyle ':'')+content,span,{
        displayMode:display,macros,strict:'ignore',throwOnError:false,trust:false,
      });
    }
    fitMath(el);
  }
  function fitMath(el) {
    for(const slot of all('span.tex',el)) {
      const inner=slot.querySelector('.katex');
      if(!inner || !slot.offsetWidth)continue;
      const box=slot.closest('td,th,li,.label,.prose,.stem,figcaption,aside.pitfall');
      if(!box || box.matches('td,th'))continue;
      const style=getComputedStyle(box);
      const available=box.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight);
      const width=inner.getBoundingClientRect().width;
      slot.classList.toggle('long',width>available-8);
    }
    for(const block of all('div.tex,.tex.long',el)){
      if(block.clientWidth && block.scrollWidth>block.clientWidth+1){
        block.tabIndex=0;block.title='左右滑动查看完整公式';
      }else block.removeAttribute('tabindex');
    }
  }
  const key='econ-final-2026-v1';
  function warn(){
    $('warning').hidden=false;
    $('warning').textContent='此浏览器无法保存本机记录。你可以继续练习，并在设置中导出记录。';
  }
  let timer;
  function toast(message){
    clearTimeout(timer);$('toast').textContent=message;$('toast').hidden=false;
    timer=setTimeout(()=>$('toast').hidden=true,2400);
  }
  function cleanRecords(data) {
    const out={};
    if(!data || typeof data!=='object' || Array.isArray(data))throw Error('invalid data');
    for(const [id,r] of Object.entries(data)){
      if(!byId.has(id) || !r || typeof r!=='object')throw Error('invalid question');
      out[id]={star:r.star===true,note:typeof r.note==='string'?r.note.slice(0,10000):'',
        work:typeof r.work==='string'?r.work.slice(0,10000):'',
        pending:typeof r.pending==='string' && /^[ABCD]$/.test(r.pending)?r.pending:'',
        choice:typeof r.choice==='string' && /^[ABCD]$/.test(r.choice)?r.choice:''};
    }
    return out;
  }
  let records={},last='',size='normal',sync,applying=false;
  const storeKey=StudySync.storageKey(key);
  try{
    const stored=JSON.parse(localStorage.getItem(storeKey)||'{}');
    records=cleanRecords(stored.records||{});last=stored.last;size=stored.size==='large'?'large':'normal';
  }catch{warn()}
  function save(){
    const data={records,last:current?.id||last,size};
    if(sync&&!applying)sync.changed(data);
    try{
      localStorage.setItem(storeKey,JSON.stringify(data));
      return true;
    }catch{warn();return false}
  }
  const record=q=>records[q.id]||{};
  const edit=q=>records[q.id]??={};
  const status=q=>!record(q).choice?'new':record(q).choice===q.answer?'pass':'miss';
  const stateLabel={new:'未作答',pass:'已掌握',miss:'待复习',star:'已收藏',notes:'有笔记'};
  const baseFilter={topic:'',kind:'',state:'',illustrated:false};
  const defaultView={book:0,mode:'all',search:'',...baseFilter};
  let view={...defaultView},order=bank,current=null,list=[],pos=0,choice='',graded=false,explaining=false;
  let mapPages=[],mapPage=0;
  const requested=()=>byId.get(location.hash.replace(/^#q=/,''));
  try{
    const session=JSON.parse(localStorage.getItem(storeKey+'-view')||'{}');
    if((requested()?.id||last)===session.id && session.view){
      view={...defaultView,...session.view};
      if(session.ids?.length===bank.length && session.ids.every(id=>byId.has(id)))order=session.ids.map(id=>byId.get(id));
    }
  }catch{}
  function remember(){
    if(!current)return;
    try{
      history.replaceState(null,'','#q='+current.id);
      localStorage.setItem(storeKey+"-view",JSON.stringify({id:current.id,view,ids:order===bank?null:order.map(q=>q.id)}));
    }catch{}
    last=current.id;
    save();
  }
  function setSize(){
    document.documentElement.style.setProperty('--text-size',size==='large'?'20px':'');
    requestAnimationFrame(()=>fitMath($('question')));
  }
  const normalize=s=>s.toLowerCase().replace(/<[^>]*>/g,'').replaceAll('&lt;','<').replaceAll('&gt;','>').replace(/[\s_\\{}]/g,'');
  const searchable=new Map(bank.map(q=>[q.id,normalize([q.topic,q.kind,q.stem,...q.options,...q.points,shared[q.context]?.[2]||shared[q.context]?.[1],q.lesson?.topic].join(' '))]));
  function matches(q,filters=view){
    if(!inBook(q))return false;
    if(view.mode==='wrong' && status(q)!=='miss')return false;
    if(view.mode==='star' && !record(q).star)return false;
    if(filters.topic && q.topic!==filters.topic || filters.kind && q.kind!==filters.kind)return false;
    if(filters.state==='notes' && !record(q).note?.trim())return false;
    if(filters.state==='star' && !record(q).star)return false;
    if(['new','pass','miss'].includes(filters.state) && status(q)!==filters.state)return false;
    if(filters.illustrated && !q.diagram && !q.figures.length)return false;
    const term=view.search.trim();
    if(!term)return true;
    if(/^\d+$/.test(term))return q.num===Number(term);
    if(/^[ch]?[123][-./]\d+$/.test(term))return q.id===term.replace(/[./]/,'-');
    return term.split(/\s+/).every(word=>searchable.get(q.id).includes(normalize(word)));
  }
  function progress(){
    const inScope=bank.filter(inBook);
    const pass=inScope.filter(q=>status(q)==='pass').length;
    const miss=inScope.filter(q=>status(q)==='miss').length;
    const count=pass+miss,total=inScope.length;
    $('completed').textContent=count;
    $('total').textContent='/ '+total+' 题';
    $('passed').textContent=pass;
    $('missed').textContent=miss;
    $('todo').textContent=total-count;
    const percent=count===0?'0':count===total?'100':(100*count/total).toFixed(1).replace(/\.0$/,'');
    $('percent').textContent=percent+'%';
    const track=document.querySelector('.track');
    track.setAttribute('aria-valuenow',percent);
    track.firstElementChild.style.width=percent+'%';
    const badge=bank.filter(q=>status(q)==='miss').length;
    $('wrongBadge').textContent=badge;$('wrongBadge').hidden=!badge;
  }
  function tile(q){
    const r=record(q), st=status(q);
    const label=bookName[q.book]+'第 '+q.num+' 题，'+stateLabel[st]+(r.star?'，已收藏':'');
    return `<button type="button" title="${label}" aria-label="${label}" data-id="${q.id}" class="tile ${st} ${r.star?'mark':''}" ${q===current?'aria-current="true"':''}>${q.num}</button>`;
  }
  function showMap(){
    const page=mapPages[mapPage];
    $('mapPrev').disabled=mapPage<=0;
    $('mapNext').disabled=mapPage>=mapPages.length-1;
    $('mapTitle').textContent=page?bookName[page[0].book]+' · '+page[0].num+(page.length>1?'–'+page.at(-1).num:''):'当前范围';
    $('tiles').innerHTML=page?page.map(tile).join(''):'<span class="no-grid">暂无匹配题目</span>';
  }
  function buildMap(){
    mapPages=[];
    const included=new Set(list);
    for(let i=1;i<=7;i++){
      const group=bank.filter(q=>q.book===i && included.has(q));
      for(let j=0;j<group.length;j+=30)mapPages.push(group.slice(j,j+30));
    }
    mapPage=Math.max(0,mapPages.findIndex(p=>p.includes(current)));
    showMap();
  }
  function updateNav(){
    all('[data-mode]').forEach(b=>{
      if(b.dataset.mode===view.mode)b.setAttribute('aria-current','page');
      else b.removeAttribute('aria-current');
    });
    all('[data-book]').forEach(b=>b.setAttribute('aria-pressed',String(view.book!==9 && (+b.dataset.book===8?[5,6,7,8].includes(view.book):![5,6,7,8].includes(view.book)))));
    if(!$('volume').length)$('volume').innerHTML=scopes.map(i=>`<option value="${i}">${bookName[i]}</option>`).join('');
    $('volume').value=view.book;
    if($('search').value!==view.search)$('search').value=view.search;
    const active=Object.keys(baseFilter).filter(k=>view[k]).length;
    $('filter').classList.toggle('active',!!active);
    $('filterBadge').hidden=!active;$('filterBadge').textContent=active||'';
    const shuffled=order!==bank;
    $('shuffle').setAttribute('aria-pressed',shuffled);
    $('shuffle').innerHTML=icon(shuffled?'order':'shuffle')+'<span>'+(shuffled?'恢复顺序':'打乱顺序')+'</span>';
    $('scope').hidden=!(active||view.search||view.mode!=='all');
    const labels=[view.mode==='wrong'?'错题本':view.mode==='star'?'我的收藏':'',view.topic,view.kind,stateLabel[view.state],view.illustrated?'有图表':''].filter(Boolean);
    $('matches').textContent=[...labels,'共 '+list.filter(q=>matches(q)).length+' 题'].join(' · ');
    $('resetFilter').textContent=active||view.search?'清除筛选':'返回练习';
    $('prev').disabled=pos<=0;
    const finish=current && !matches(current) && pos>=list.length-1;
    $('next').disabled=!finish && pos>=list.length-1;
    $('next').innerHTML=(finish?(list.length>1?'继续练习':'完成练习'):'下一题')+icon('right');
    $('position').innerHTML=`<b>${pos+1}</b> / ${list.length} ${icon('down')}`;
    $('position').setAttribute('aria-label',`第 ${pos+1} 道，共 ${list.length} 道，打开答题卡`);
    progress(); buildMap();
  }
  function toggleStar(){
    $('star').setAttribute('aria-pressed',!!record(current).star);
    $('star').setAttribute('aria-label',record(current).star?'取消收藏':'收藏');
    $('star').querySelector('span').textContent=record(current).star?'已收藏':'收藏';
  }
  function notes(open){
    $('notes').hidden=!open;
    $('note').setAttribute('aria-expanded',open);
    $('note').classList.toggle('has-note',!!record(current).note?.trim());
    $('saved').textContent='';
  }
  function options(){
    $('explain').hidden=!!current.calc;
    if(current.calc){
      $('grade').textContent=explaining?'收起解答':'对照解答';
      $('grade').setAttribute('aria-expanded',explaining);
      $('feedback').hidden=true;
      $('analysis').hidden=!explaining;
      $('assessment').textContent=stateLabel[status(current)];
      return;
    }
    $('grade').removeAttribute('aria-expanded');
    const showAnswer=graded || explaining;
    const buttons=all('.option',$('options'));
    for(const [i,b] of buttons.entries()){
      const picked=letters[i]===choice;
      const good=showAnswer && current.answer===letters[i];
      const bad=graded&&picked&&!good;
      b.setAttribute('aria-pressed',String(picked));
      b.disabled=showAnswer;
      b.classList.toggle('pass',good); b.classList.toggle('miss',bad);
      b.classList.toggle('selected',picked&&!showAnswer);
      b.querySelector('.icon')?.remove();
      if(good || bad || picked&&!showAnswer)b.insertAdjacentHTML('beforeend',icon(bad?'x':'check'));
    }
    fitMath($('options'));
    $('grade').innerHTML=showAnswer?icon('retry')+'<span>重做本题</span>':'<span>提交答案</span>'+icon('enter');
    $('explain').setAttribute('aria-expanded',explaining);
    $('explain').querySelector('span').textContent=explaining?'收起解析':current.lesson?'查看双份解析':'查看解析';
    const result=$('feedback');
    result.hidden=!showAnswer;
    if(showAnswer){
      const correct=choice===current.answer;
      const text=graded?(correct?'回答正确':'回答错误　你选了 '+choice):'查看答案（未计分）';
      result.className='reading '+(graded?(correct?'pass':'miss'):'');
      result.innerHTML=`<strong>${icon(graded?(correct?'check':'x'):'bulb')}${text}　正确答案 ${current.answer}</strong><div class="prose">${current.hw?'作业答案':'题库解答'} · ${current.summary}</div>`;
      math(result);
    }else result.replaceChildren();
    $('analysis').hidden=!explaining;
  }
  function analysis(){
    const el=$('analysis');
    if(!explaining){el.replaceChildren();return}
    if(current.calc){
      el.innerHTML=`<div class="analysis-tools"><h2>题库解答</h2></div>${current.summary}<div class="rate"><strong>自评</strong><button class="btn" data-rate="B">待复习</button><button class="btn" data-rate="A">已掌握</button></div>`;
      const update=()=>all('[data-rate]',el).forEach(b=>b.classList.toggle('primary',record(current).choice===b.dataset.rate));
      update();
      all('[data-rate]',el).forEach(b=>b.onclick=()=>{
        edit(current).choice=b.dataset.rate;save();update();options();updateNav();toast('自评已保存');
      });
      return;
    }
    const q=current.lesson||current;
    if(!q.intro){el.innerHTML='<p class="meta">本题仅收录于期末题库，解答见上方。</p>';return}
    const graphs=q.figures.map(([src,caption],i)=>`<figure><button data-graph="${i}" aria-label="放大图解"><img alt="${q.topic}图解" src="${src}">${icon('expand')}</button><figcaption>${caption}</figcaption></figure>`).join('');
    const sections=[['理解题意',q.summary+'<br>'+q.intro],['逐步推导',q.steps+graphs],['深入辨析',q.detail],['核心知识点','<ul>'+q.points.map(x=>'<li>'+x+'</li>').join('')+'</ul>']];
    el.innerHTML=`<div class="analysis-tools"><h2>作业详解 <small>${bookName[q.book]} · 第 ${q.num} 题 · 第 ${q.page} 页</small></h2><button class="text" id="expandAll">全部展开</button></div>`+
      sections.map(([label,content],i)=>`<details class="lesson" ${i<2?'open':''}><summary><span>0${i+1}</span>${label}${icon('down')}</summary><div class="prose">${content}</div></details>`).join('');
    if(current.lesson){
      const original=`<details class="lesson"><summary>对照作业原题 · 答案 ${q.answer}${icon('down')}</summary><div class="prose">${shared[q.context]?.[1]||''}${q.stem}${q.options.map((o,i)=>'<br>'+letters[i]+'. '+o).join('')}</div></details>`;
      el.insertAdjacentHTML('beforeend',original);
      if(current.diff)el.insertAdjacentHTML('afterbegin','<p class="prose">'+current.diff+'</p>');
    }
    const parts=all('details',el);
    $('expandAll').onclick=()=>{
      const open=!parts.every(part=>part.open);
      parts.forEach(part=>part.open=open);
    };
    parts.forEach(part=>part.ontoggle=()=>{
      if(!part.isConnected)return;
      $('expandAll').textContent=parts.every(it=>it.open)?'全部收起':'全部展开';
      if(part.open)fitMath(part);
    });
    all('[data-graph]',el).forEach(b=>b.onclick=()=>zoom(q.figures[+b.dataset.graph]));
    math(el);
  }
  function choose(letter){
    if(graded || explaining || !current)return;
    choice=letter;edit(current).pending=letter;save();
    options();
  }
  function retry(){
    choice='';graded=false;explaining=false;
    options();analysis();
    if($('stem').getBoundingClientRect().top<0)$('question').scrollIntoView();
  }
  function feedbackInView(){
    const r=$('feedback').getBoundingClientRect();
    if(r.bottom+12>innerHeight)$('grade').scrollIntoView({block:'center'});
  }
  function grade(){
    if(current.calc){
      explaining=!explaining;options();analysis();
      if(explaining)$('analysis').scrollIntoView({block:'start'});
      return;
    }
    if(graded || explaining){retry();return}
    if(!choice){toast('请先选择一个选项');$('options').firstElementChild.focus();return}
    graded=true;edit(current).pending='';
    edit(current).choice=choice;
    save();options();updateNav();feedbackInView();
  }
  function explain(){
    if(!graded && explaining){retry();return}
    explaining=!explaining;
    if(!graded)choice='';
    options();analysis();
    if(explaining && $('analysis').getBoundingClientRect().top>innerHeight-190){
      $('feedback').scrollIntoView({block:'start'});
    }
  }


  function emptyState(){
    const filtered=view.search||(view.mode==='all'?view.book:view.book!==9)||Object.keys(baseFilter).some(k=>view[k]);
    let title='没有符合条件的题目',detail='试试其他关键词，或清除筛选条件。';
    if(!filtered && view.mode==='wrong'){
      title='暂时没有错题';detail='提交后答错的题目会出现在这里，重做答对后自动移出。';
    }else if(!filtered && view.mode==='star'){
      title='还没有收藏题目';detail='点击题目右上角的星标，留着考前集中复习。';
    }
    $('empty').innerHTML=icon(filtered?'search':view.mode)+`<h2>${title}</h2><p>${detail}</p><button class="btn primary" id="restart">${filtered?'清除筛选':'返回逐题练习'}</button>`;
    $('restart').onclick=()=>{
      if(filtered){view={...defaultView,book:9,mode:view.mode};render()}
      else switchMode('all');
    };
  }
  function render(target,scroll=false){
    list=order.filter(q=>matches(q));
    current=list.includes(target)?target:list[0];
    pos=list.indexOf(current);
    $('exercise').hidden=!current;
    $('empty').hidden=!!current;
    $('toast').hidden=true;
    updateNav();
    if(!current){
      emptyState();
      return;
    }
    const q=current,r=record(q);
    $('number').textContent='第 '+q.num+' 题';
    $('kind').textContent=q.kind;
    $('source').textContent=bookName[q.book]+' · '+q.topic;
    $('reference').textContent=(q.hw?'讲义':'题库')+'第 '+q.page+' 页';
    $('context').hidden=!q.context;
    const context=$('context').querySelector('.prose');
    context.replaceChildren();
    if(q.context){
      const [title,body]=shared[q.context];
      $('context').querySelector('summary span').textContent=title;
      context.innerHTML=body;
      $('context').open=q.context!=='appendix';
      math(context);
    }
    $('stem').innerHTML=q.stem;
    math($('stem'));
    if(q.options.some(x=>x.includes('class="frag"'))){
      $('stem').insertAdjacentHTML('beforeend','<button id="largeOptions" class="text">'+icon('expand')+'放大选项</button>');
      $('largeOptions').onclick=()=>openDialog('放大选项',q.options.map((o,i)=>`<div class="bigOpt">${letters[i]}　${o}</div>`).join(''),'picture');
    }
    $('options').innerHTML=q.options.map((text,i)=>`<button type="button" class="option" data-letter="${letters[i]}" aria-pressed="false"><span class="letter">${letters[i]}</span><span class="label">${text}</span></button>`).join('');
    if(q.calc){
      $('options').innerHTML=`<label class="work">作答草稿 <small id="assessment"></small><textarea id="work" rows="4" maxlength="10000" placeholder="写下各小问的思路或结果，自动保存在此浏览器…"></textarea></label>`;
      $('work').value=r.work||'';
      $('work').oninput=e=>{edit(current).work=e.target.value;save()};
    }
    math($('options'));
    $('draft').value=r.note||'';
    notes(false);toggleStar();
    graded=!!r.choice && view.mode!=='wrong' && view.state!=='miss';
    choice=graded?r.choice:r.pending||'';
    explaining=false;
    options();analysis();
    remember();
    if(scroll){
      $('question').focus({preventScroll:true});
      if($('question').getBoundingClientRect().top<0 || $('question').getBoundingClientRect().top>innerHeight*.35){
        $('question').scrollIntoView({block:'start'});
      }
    }
  }
  const go=delta=>{
    if(!current)return;
    const next=list[pos+delta];
    if(next){render(next,true);return}
    if(delta>0 && !matches(current)){render(undefined,true);if(!current)toast('本轮练习已完成')}
  };
  let lastPractice;
  function switchMode(mode){
    if(view.mode==='all' && current)lastPractice=current;
    view={...defaultView,mode,book:mode==="all"?(lastPractice?.hw?8:0):9};
    order=bank;
    render(mode==='all'?lastPractice:null);
  }
  all('[data-mode]').forEach(b=>b.onclick=()=>switchMode(b.dataset.mode));
  all('[data-book]').forEach(b=>b.onclick=()=>{
    view={...defaultView,mode:view.mode,book:Number(b.dataset.book)};
    render();
  });
  $('volume').onchange=e=>{view={...defaultView,mode:view.mode,book:+e.target.value};render()};
  $('search').oninput=e=>{view.search=e.target.value;render()};
  $('search').onkeydown=e=>{
    if(e.key==='Enter' && !e.isComposing && current){
      e.preventDefault();
      $('question').focus({preventScroll:true});
      if(innerWidth<741)$('question').scrollIntoView({block:'start'});
    }
  };
  $('resetFilter').onclick=()=>{
    if(view.search||Object.keys(baseFilter).some(k=>view[k])){
      Object.assign(view,baseFilter,{search:''});render();
    }else switchMode('all');
  };
  $('shuffle').onclick=()=>{
    if(order!==bank){order=bank;render();return}
    order=bank.slice();
    for(let i=order.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [order[i],order[j]]=[order[j],order[i]];
    }
    const shuffled=order.filter(q=>matches(q));
    if(shuffled.length>1 && shuffled[0]===current){
      const i=order.indexOf(shuffled[0]),j=order.indexOf(shuffled[1]);
      [order[i],order[j]]=[order[j],order[i]];
    }
    render();
  };
  $('context').ontoggle=()=>fitMath($('context'));
  $('options').onclick=e=>{
    const b=e.target.closest('button');
    if(b)choose(b.dataset.letter);
  };
  $('star').onclick=()=>{
    const r=edit(current);
    r.star=!r.star;
    save();toggleStar();updateNav();
    if(!r.star && (view.mode==='star'||view.state==='star'))refreshRemoved('已取消收藏');
  };
  function refreshRemoved(message){
    const remaining=list.filter(q=>matches(q));
    render(remaining[Math.min(pos,remaining.length-1)]);
    toast(message);
  }
  $('note').onclick=()=>{
    const open=$('notes').hidden;
    notes(open);
    if(open)$('draft').focus();
    else if(view.state==='notes'&&!matches(current))refreshRemoved('已清空本题笔记');
  };
  $('draft').oninput=()=>{
    edit(current).note=$('draft').value;
    $('note').classList.toggle('has-note',!!record(current).note.trim());
    $('saved').textContent=save()?'已自动保存':'仅本次会话有效';
  };
  $('next').onclick=()=>go(1);
  $('prev').onclick=()=>go(-1);
  $('grade').onclick=grade;
  $('explain').onclick=explain;
  $('mapPrev').onclick=()=>{mapPage--;showMap()};
  $('mapNext').onclick=()=>{mapPage++;showMap()};
  const dialog=$('dialog');
  const close=()=>dialog.close();
  function openDialog(title,content,style=''){
    $('dialogTitle').textContent=title;
    $('modal').innerHTML=content;
    dialog.className=style;
    if(!dialog.open)dialog.showModal();
    dialog.scrollTop=0;
  }
  $('close').onclick=close;
  dialog.onclick=e=>{
    if(e.target!==dialog)return;
    const r=dialog.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();
  };
  function zoom([src,caption]){
    openDialog('本题图解',`<button id="zoom" aria-label="放大或缩小图解"><img src="${src}" alt="${current.topic}图解"></button><div class="prose">${caption}</div>`,'picture');
    $('zoom').onclick=()=>$('zoom').classList.toggle('large');
    math($('modal'));
  }
  document.addEventListener('click',e=>{
    if(!e.target.matches('.frag')||e.target.closest('.option'))return;
    openDialog('原卷放大',`<button id="zoom" aria-label="切换缩放"><img src="${e.target.src}" alt="原卷内容"></button>`,'picture');
    $('zoom').onclick=()=>$('zoom').classList.toggle('large');
  });
  function handleTile(e){
    const btn=e.target.closest('button[data-id]');
    if(!btn)return;
    if(dialog.open)close();
    render(byId.get(btn.dataset.id),true);
  }
  $('tiles').onclick=handleTile;
  $('modal').addEventListener('click',handleTile);
  function fullGrid(){
    const group=new Set(list);
    let content=`<form id="jump"><select id="jumpBook" aria-label="选择来源">${[1,2,3,4,5,6,7].map(n=>`<option value="${n}" ${n===(current?.book||view.book)?'selected':''}>${bookName[n]}</option>`).join('')}</select><input aria-label="原题号" inputmode="numeric" type="number" class="field" id="jumpNum" placeholder="题号" min="1" required><button class="btn primary">跳转</button></form>
      <p id="jumpInfo" role="status">按原题号跳转，已合并的作业题会打开对应期末题。</p>
      <div class="legend">${document.querySelector('.map .legend').innerHTML}</div>`;
    for(let i=1;i<=7;i++){
      const subset=bank.filter(q=>q.book===i && group.has(q));
      if(subset.length)content+=`<h3>${bookName[i]} · ${subset.length} 题</h3><div class="tiles">${subset.map(tile).join('')}</div>`;
    }
    openDialog('答题卡',content,'grid-view');
    $('jump').onsubmit=e=>{
      e.preventDefault();
      const n=Number($('jumpNum').value),i=+$('jumpBook').value;
      const id=(i<=2?(n<=205?'1':'2'):ids[i])+'-'+n;
      const q=byId.get(id)||byHomework.get(id);
      if(byHomework.has(id))toast('该作业题已并入期末题库');
      if(!q){
        $('jumpInfo').className='error';
        $('jumpInfo').textContent='选择题 1–398，上、下册计算题各 9、7 题，三次作业各 163、150、100 题。';
        return;
      }
      if(!matches(q)){view={...defaultView,book:q.book};order=bank}
      close();render(q,true);
    };
    const tileNow=$('modal').querySelector('[aria-current]');
    if(tileNow && tileNow.offsetTop>dialog.clientHeight*.8)dialog.scrollTop=tileNow.offsetTop-dialog.clientHeight*.52;
  }
  $('fullGrid').onclick=fullGrid;
  $('position').onclick=fullGrid;
  function filterPanel(){
    const group=bank.filter(inBook);
    const kinds=[...new Set(group.map(q=>q.kind))];
    const topics=[...new Set(group.map(q=>q.topic))];
    const states=Object.entries(stateLabel).filter(([code])=>view.mode==='wrong'?['star','notes'].includes(code):view.mode!=='star'||code!=='star');
    const choices=(id,label,zero,items)=>`<label>${label}<select id="${id}"><option value="">${zero}</option>${items.map(([v,t])=>`<option value="${v}" ${v===view[id]?'selected':''}>${t}</option>`).join('')}</select></label>`;
    openDialog('筛选题目',`<form id="advanced">
      ${choices('topic','知识点','全部知识点',topics.map(t=>[t,t]))}
      ${choices('kindFilter','题目类型','全部类型',kinds.map(t=>[t,t]))}
      ${choices('state','练习状态','全部状态',states)}
      <label class="check"><input type="checkbox" id="illustrated" ${view.illustrated?'checked':''}>只看配有图表的题目</label>
      <div class="modal-actions"><span id="options-count"></span><button type="button" class="text" id="resetAdvanced">重置</button><button class="btn primary" type="submit">应用筛选</button></div></form>`);
    $('kindFilter').value=view.kind;
    const read=()=>({topic:$('topic').value,kind:$('kindFilter').value,state:$('state').value,illustrated:$('illustrated').checked});
    const count=()=>{const f=read();$('options-count').textContent='匹配 '+bank.filter(q=>matches(q,f)).length+' 题'};
    count();$('advanced').onchange=count;
    $('resetAdvanced').onclick=()=>{
      for(const id of ['topic','state','kindFilter'])$(id).value='';
      $('illustrated').checked=false;count();
    };
    $('advanced').onsubmit=e=>{
      e.preventDefault();Object.assign(view,read());close();render();
    };
  }
  $('filter').onclick=filterPanel;
  $('help').onclick=()=>openDialog('使用帮助',`<h3>两部分共 552 题</h3>
    <p>期末题库有 398 道单选题和 16 道计算题。作业补充只收录三次作业中未与期末题合并的 138 题。下拉菜单可选分册、作业、计算题或两部分合练。</p>
    <h3>查看双份解析</h3><p>275 道期末题配有作业详解。题意、关键条件和解法一致的题合并展示，保留作业原文和原编号。条件或问题不同的题单独保留。用答题卡按原作业号可直接找到合并题。</p>
    <h3>答题与复习</h3><p>A–D 选择，回车提交，方向键换题，按 / 搜索。单选题直接看解析不计分。计算题可写草稿，对照解答后自评。标为待复习的题进入错题本。点击原卷图片可放大，选项中的图片可通过题干下方的放大按钮查看。</p>
    <h3>自动续练</h3><p>在同一浏览器重新打开首页即可继续。点击右上角的账户按钮可跨设备同步。知识点标签用于辅助筛选。</p>`);
  function settings(){
    openDialog('设置与学习记录',`<label>阅读字号<select id="size"><option value="normal">标准</option><option value="large">大号</option></select></label>
      <h3>学习记录</h3><p>游客记录只保存在当前浏览器。登录后可跨设备同步，也可以导出文件备份。</p>
      <div class="modal-actions"><button class="btn" id="export">导出记录</button><button class="btn" id="import">导入记录</button><input type="file" accept=".json" id="file" hidden></div>
      <div id="importInfo" role="status" class="info"></div>
      <h3>重新开始</h3><p>清空两部分的答题结果，保留收藏与笔记。</p>
      <div class="modal-actions"><button class="btn danger" id="resetProgress">清空答题结果</button></div>`);
    $('size').value=size;
    $('size').onchange=()=>{size=$('size').value;setSize();save()};
    $('export').onclick=()=>{
      const a=document.createElement('a');
      a.href=URL.createObjectURL(new Blob([JSON.stringify({key,records,last})],{type:'application/json'}));
      a.download='经济学原理-期末记录-'+new Date().toISOString().slice(0,10)+'.json';
      a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
    };
    $('import').onclick=()=>$('file').click();
    $('file').onchange=async e=>{
      const file=e.target.files[0];
      if(!file)return;
      try{
        if(file.size>30e6)throw Error();
        const data=JSON.parse(await file.text());
        if(data.key!==key)throw Error();
        const incoming=cleanRecords(data.records);
        if(!dialog.open||!$('importInfo'))return;
        confirmAction('导入记录',`将导入 ${Object.keys(incoming).length} 道题的记录。同一题已有的答题、收藏与笔记将被文件中的内容覆盖。`,()=>{
          records={...records,...incoming};if(byId.has(data.last)){const q=byId.get(data.last);view={...defaultView,book:q.hw?8:0};render(q)}else{save();render(current)}toast('学习记录已导入');
        });
      }catch{
        if($('importInfo'))$('importInfo').textContent='未能读取该文件，请选择本题库导出的 JSON 记录。';
      }
    };
    $('resetProgress').onclick=()=>confirmAction('清空答题结果','这会清空两部分的答题结果。所有收藏和笔记都会保留。',()=>{
      for(const r of Object.values(records)){delete r.choice;delete r.pending}
      view={...defaultView};order=bank;save();render();toast('答题结果已清空，收藏与笔记已保留');
    });
  }
  function confirmAction(title,text,action){
    openDialog(title,`<p>${text}</p><div class="modal-actions"><button id="cancel" class="btn">取消</button><button class="btn danger" id="confirm">确认${title}</button></div>`);
    $('cancel').onclick=settings;
    $('cancel').focus();
    $('confirm').onclick=()=>{close();action()};
  }
  $('settings').onclick=settings;
  window.addEventListener('keydown',e=>{
    if(dialog.open || e.ctrlKey||e.metaKey||e.altKey||e.isComposing||e.target.closest('input,textarea,select,[contenteditable]'))return;
    const k=e.key.toUpperCase();
    if(k==='/'){e.preventDefault();$('search').focus();return}
    if(!current)return;
    if(!current.calc && k.length===1&&letters.includes(k)){
      e.preventDefault();choose(k);
      if(!graded&&!explaining)$('options').children[letters.indexOf(k)].focus({preventScroll:true});
    }else if(k==='ENTER' && !e.repeat && (e.target.closest('.option') || !e.target.closest('button,summary,a'))){
      e.preventDefault();
      if(graded || explaining)go(1);else grade();
    }else if(['ARROWLEFT','ARROWRIGHT'].includes(k) && !e.target.closest('.tex,.table-wrap')){
      e.preventDefault();go(k==='ARROWLEFT'?-1:1);
    }
  });
  window.addEventListener('hashchange',()=>{
    if(!requested())return;
    if(!matches(requested()))view={...defaultView,book:requested().hw?8:0};
    render(requested(),true);
  });
  let resizeId;
  window.addEventListener('resize',()=>{clearTimeout(resizeId);resizeId=setTimeout(()=>fitMath($('question')),100)});
  setSize();
  const resume=requested()||byId.get(last);
  if(resume&&!matches(resume))view={...defaultView,book:resume.hw?8:0};
  render(resume);
  sync=StudySync.start({
    key,storeKey,openDialog,close,toast,cleanRecords,
    snapshot:()=>({records,last}),
    has:id=>byId.has(id),
    apply(data,jump){
      const before=record(current||{});
      records=cleanRecords(data.records);
      const target=jump&&byId.get(data.last)||current;
      applying=true;
      try{
        if(jump){
          view={...defaultView,book:target?.hw?8:0};order=bank;lastPractice=null;
          render(target);
        }else if(current&&JSON.stringify(cleanRecords({[current.id]:before})[current.id])!==JSON.stringify(record(current))){
          const wasOpen=!$('notes').hidden,wasExplaining=explaining;
          render(current);
          if(current&&wasOpen)notes(true);
          if(current&&wasExplaining){explaining=true;options();analysis()}
        }else{updateNav();save()}
      }finally{applying=false}
    }
  });
  document.fonts.ready.then(()=>fitMath($('question')));
})();
