// Per-account cache. Each browser owns its cloud keys, so offline writes from
// another device cannot overwrite them. Merge individual fields by edit time.
window.StudySync=(()=>{
  const $=id=>document.getElementById(id);
  const fields=['answer','star','note','work'];
  const value=(r,f)=>f==='answer'?[r?.choice||'',r?.pending||'']:f==='star'?!!r?.star:r?.[f]||'';
  const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  function load(k,fallback=null){
    try{return JSON.parse(localStorage.getItem(k))??fallback}catch{return fallback}
  }
  function storageKey(key){
    const user=load(key+'-user');
    return user?.id?key+'-account-'+user.id:key;
  }
  const api="https://economics-study-sync.vercel.app/api/study";
  const apiOrigin=new URL(api).origin;
  let loading;
  function sdk(){
    if(window.puter?.auth)return Promise.resolve(window.puter);
    if(!loading)loading=new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.src='https://js.puter.com/v2/';
      script.referrerPolicy='origin';
      script.onload=()=>window.puter?.auth?resolve(window.puter):reject();
      script.onerror=reject;
      document.head.append(script);
    }).catch(()=>{loading=null;throw Error('SDK')});
    return loading;
  }
  const identify=u=>({id:u.uuid||u.uid||u.username,name:u.username||'Puter'});
  function start({key,storeKey,openDialog,close,toast,cleanRecords,snapshot,has,apply}){
    const accountKey=key+'-user',user=load(accountKey),metaKey=storeKey+'-edits';
    const github=user?.provider==='github';
    const authKey=key+'-gh-session';
    async function githubRequest(route,body){
      const session=load(authKey);
      if(!session||session.id!==user.id||storeKey!==storageKey(key))throw Error('login');
      const r=await fetch(api+'?route='+route,{
        headers:{Authorization:'Bearer '+session.token,...(body?{'Content-Type':'application/json'}:{})},
        method:body?'POST':'GET',body:body?JSON.stringify(body):undefined,
        signal:AbortSignal.timeout(30000),cache:'no-store'
      });
      if(r.status===401)throw Error('login');
      if(!r.ok)throw Error('cloud');
      return r.json();
    }
    const prefix='econ-final-2026-v1-',local=load(metaKey,{cells:{},dirty:[]});
    const cells=local.cells,dirty=new Set(local.dirty);
    let device=load(key+'-device'),timer,busy,loggingOut=false,initial=true;
    let previous=structuredClone(snapshot()),state=user?'连接中':'登录',message='',clock=0;
    const set=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
    function status(label,detail){
      state=label;message=detail;
      $('syncLabel').textContent=label;
      $('account').title=detail;
      if($('syncInfo'))$('syncInfo').textContent=detail;
    }
    function persist(){
      try{set(metaKey,{cells,dirty:[...dirty]})}
      catch{status('存储满','本机空间不足，请导出备份。')}
    }
    function record(name,v){
      clock=Math.max(Date.now(),clock+1,(cells[name]?.[0]||0)+1);
      cells[name]=[clock,device,v];dirty.add(name);
    }
    function enqueue(){
      persist();status('待同步','本机有新记录，正在等待上传。');
      clearTimeout(timer);timer=setTimeout(()=>sync(),1100);
    }
    function changed(data){
      if(!user||loggingOut||storageKey(key)!==storeKey)return;
      let edited=false;
      for(const [id,r] of Object.entries(data.records)){
        for(const f of fields){
          const v=value(r,f);
          if(!eq(v,value(previous.records[id],f))){record(id+'/'+f,v);edited=true}
        }
      }
      if(edited||data.last!==previous.last)record('last',data.last);
      previous=structuredClone(data);
      if(dirty.size)enqueue();
    }
    function mergeGuest(source=key){
      const guest=load(source,{});
      for(const [id,r] of Object.entries(cleanRecords(guest.records||{}))){
        for(const f of fields){
          const name=id+'/'+f,v=value(r,f);
          if(!cells[name]&&!eq(v,value(null,f)))record(name,v);
        }
      }
      if(!cells.last&&has(guest.last))record('last',guest.last);
      persist();
    }
    function materialize(jump){
      const data={records:{},last:cells.last?.[2]};
      for(const [k,[,,v]] of Object.entries(cells)){
        const [id,f]=k.split('/');
        if(!has(id)||!fields.includes(f))continue;
        const r=data.records[id]??={};
        if(f==='answer')[r.choice,r.pending]=v;
        else r[f]=v;
      }
      data.records=cleanRecords(data.records);
      if(jump||!eq(data.records,previous.records)){
        apply(data,jump);
        previous=structuredClone(snapshot());
      }
    }
    function bucket(name){
      const [id]=name.split('/');
      const [part,num]=id.split('-');
      return id==='last'?'last':part+'-'+Math.floor(Number(num)/3);
    }
    function combine(rows){
      for(const row of rows){
        if(!row.key.startsWith(prefix+user.id+'-'))continue;
        const incoming=typeof row.value==='string'?JSON.parse(row.value):row.value;
        for(const [name,cell] of Object.entries(incoming)){
          const [id,f]=name.split('/');
          if(name!=='last'&&(!has(id)||!fields.includes(f)))continue;
          if(!Array.isArray(cell)||!Number.isSafeInteger(cell[0])||typeof cell[1]!=='string')continue;
          if(name==='last'&&!has(cell[2])||f==='answer'&&!Array.isArray(cell[2]))continue;
          const old=cells[name];
          if(!old||cell[0]>old[0]||cell[0]===old[0]&&cell[1]>old[1]){
            cells[name]=cell;dirty.delete(name);
          }
        }
      }
    }
    function ensureAccount(p){
      if(storageKey(key)!==storeKey||!p.auth.isSignedIn())throw Error('login');
    }
    async function run(pull){
      const startPosition=snapshot().last;
      status('同步中','正在同步学习记录…');
      const p=github?null:await sdk();
      if(!github){
        ensureAccount(p);
        if(identify(await p.auth.getUser()).id!==user.id)throw Error('login');
      }
      const root=prefix+user.id+'-';
      if(pull||initial){
        const rows=github?(await githubRequest('read')).map(value=>({key:root,value})):await p.kv.list(root+'*',true);
        if(!github)ensureAccount(p);
        if(storageKey(key)!==storeKey||loggingOut)return false;
        combine(rows);
        if(initial&&load(storeKey+'-merge')){
          const source=load(storeKey+'-merge');
          mergeGuest(typeof source==='string'&&source.startsWith(key+'-account-')?source:key);
          localStorage.removeItem(storeKey+'-merge');
        }
        persist();
        materialize(initial&&snapshot().last===startPosition&&!document.activeElement?.matches('textarea,input'));
        initial=false;
      }
      if(github){
        if(dirty.size){
          const pending=new Map([...dirty].map(k=>[k,cells[k]]));
          const result=await githubRequest('write',{device,cells});
          if(!result.ok)throw Error('write');
          for(const [k,version] of pending)if(cells[k]===version)dirty.delete(k);
        }
      }else{
        // Keep each value below Puter's per-key limit, even for long drafts.
        const batches=new Map();
        for(const name of dirty){
          const group=bucket(name);
          if(!batches.has(group))batches.set(group,{});
        }
        for(const [name,cell] of Object.entries(cells)){
          const group=bucket(name);
          if(batches.has(group))batches.get(group)[name]=cell;
        }
        const items=[...batches].map(([g,b])=>({key:root+device+'-'+g,value:JSON.stringify(b)}));
        for(let i=0;i<items.length;i+=20){
          ensureAccount(p);
          const result=await p.kv.set(items.slice(i,i+20));
          if(result===false)throw Error('write');
        }
        for(const b of batches.values())for(const [k,v] of Object.entries(b))if(cells[k]===v)dirty.delete(k);
      }
      persist();
      if(dirty.size)enqueue();
      else status('已同步','同步完成 · '+new Date().toLocaleTimeString('zh-CN'));
      return true;
    }
    function sync(pull=false){
      if(!user||loggingOut)return;
      if(busy)return busy.then(ok=>ok&&(pull||dirty.size)?sync(pull):ok);
      if(!pull&&!dirty.size&&!initial)return Promise.resolve(true);
      clearTimeout(timer);
      busy=run(pull).catch(e=>{
        status(e?.message==='login'?'请登录':'待同步',e?.message==='login'?'登录状态已失效，请重新登录。':'无法同步，记录仍在本机。请检查网络、登录状态或云端额度后重试。');
        return false;
      }).finally(()=>{busy=null});
      return busy;
    }
    function reload(){
      history.replaceState(null,"",location.pathname+location.search);
      location.reload();
    }
    let stopLogin;
    function githubLogin(){
      stopLogin?.();
      const btn=$('githubLogin'),info=$('syncInfo');
      const source=user&&!github?storeKey:$('mergeGuest')?.checked?key:null;
      const popup=window.open(api+'?route=login','_blank','popup,width=620,height=760');
      if(!popup){info.textContent='请允许浏览器弹窗，再点一次 GitHub 登录。';return}
      btn.disabled=true;
      info.textContent='请在 GitHub 窗口确认授权。';
      const receive=e=>{
        if(e.origin!==apiOrigin||e.source!==popup||e.data?.type!=='study-github')return;
        const {id,name,token}=e.data;
        if(!/^gh-[0-9]+$/.test(id)||typeof name!=='string'||!token)return;
        stopLogin();
        if(github&&user.id!==id){info.textContent='账号不一致，请先退出再切换。';return}
        try{
          if(source)set(key+'-account-'+id+'-merge',source);
          set(authKey,{id,token});
          set(accountKey,{id,name,provider:'github'});
          if(user&&!github)window.puter?.auth.signOut();
          reload();
        }catch{info.textContent='本机存储不可用，请先备份进度并检查浏览器设置。'}
      };
      window.addEventListener('message',receive);
      const check=setInterval(()=>{
        if(popup.closed){
          stopLogin();info.textContent='窗口已关闭，未收到授权时可重新登录。';
        }
      },1200);
      stopLogin=()=>{
        clearInterval(check);window.removeEventListener('message',receive);
        btn.disabled=false;stopLogin=null;
      };
    }
    function login(){
      const btn=$('signIn');
      btn.disabled=true;
      $('syncInfo').textContent='请在弹出的 Puter 窗口中登录。';
      const merge=$('mergeGuest')?.checked;
      (async()=>{
        const p=window.puter;
        await p.auth.signIn({attempt_temp_user_creation:false,request_auth:true});
        const u=identify(await p.auth.getUser());
        if(!u.id||!p.auth.isSignedIn())throw Error();
        if(user&&user.id!==u.id){$('syncInfo').textContent='账号不一致。请先退出当前账户，再切换账号。';return}
        set(accountKey,u);
        if(merge)set(storageKey(key)+'-merge',true);
        reload();
      })().catch(()=>{
        if($('syncInfo'))$('syncInfo').textContent='登录未完成，请允许弹窗并重试。';
      }).finally(()=>btn.disabled=false);
    }
    async function logout(){
      if(dirty.size&&!await sync(true)&&!confirm('仍有未上传的记录，退出后只会留在本机的该账户下。确定退出？'))return;
      loggingOut=true;clearTimeout(timer);
      if(github)localStorage.removeItem(authKey);
      else try{await window.puter?.auth.signOut()}catch{}
      localStorage.removeItem(accountKey);
      reload();
    }
    function panel(){
      const guest=load(key,{}),count=Object.keys(guest.records||{}).length;
      openDialog('账户与同步',`<section class="cloud">
        <h3 id="cloudName"></h3>
        <p>在不同设备登录同一 GitHub 账号，同步答题、收藏、笔记、计算草稿和练习位置。</p>
        ${!user&&count?`<label class="check"><input type="checkbox" id="mergeGuest"> 合并本机游客记录（${count} 题）</label><p>只补充云端没有的内容，保留本机游客记录。</p>`:''}
        <p id="syncInfo" role="status"></p>
        ${user?'<div class="cloudActions"><button class="btn primary" id="syncNow">立即同步</button><button class="btn" id="logout">退出账户</button></div>':''}
        <button class="btn gitLogin" id="githubLogin"><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .5a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2.2c-3.3.7-4-1.4-4-1.4-.5-1.4-1.3-1.8-1.3-1.8-1.1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1.1 1.9 2.8 1.4 3.5 1.1.1-.8.4-1.4.8-1.7-2.7-.3-5.5-1.3-5.5-6 0-1.3.5-2.4 1.3-3.2-.1-.3-.6-1.5.1-3.2 0 0 1-.3 3.3 1.2a11 11 0 0 1 6 0c2.3-1.5 3.3-1.2 3.3-1.2.7 1.7.2 2.9.1 3.2.8.8 1.3 1.9 1.3 3.2 0 4.7-2.8 5.7-5.5 6 .4.4.8 1.1.8 2.3v3.2c0 .3.2.7.8.6A12 12 0 0 0 12 .5Z"/></svg>${github?'重新授权 GitHub':user?'登录 GitHub 并合并当前记录':'使用 GitHub 登录'}</button>
        <p>GitHub 只用于确认身份，不申请仓库读写权限。记录存于本站的 Vercel 私有存储，同一项以较新修改为准。共用设备请使用无痕窗口。</p>
        ${github?'':`<button class="text" id="signIn">${user?'重新登录 Puter':'已有 Puter 记录？登录并迁移'}</button>`}
        </section>`);
      $('cloudName').textContent=user?(github?'GitHub · @':'Puter · ')+user.name:'当前为游客';
      $('syncInfo').textContent=user?message:'登录后可在另一台设备继续练习。';
      $('githubLogin').onclick=githubLogin;
      if(!github)$('signIn').onclick=async()=>{
        if(window.puter?.auth){login();return}
        const button=$('signIn');
        button.disabled=true;
        try{
          await sdk();
          button.textContent='继续登录 Puter';
          if($('syncInfo'))$('syncInfo').textContent='请再次点击下方按钮打开 Puter 登录页，先同步旧记录，再合并到 GitHub。';
        }catch{button.textContent='加载失败，重试 Puter 登录'}
        finally{button.disabled=false}
      };
      if(user){
        $('syncNow').onclick=async()=>{
          if(await sync(true)&&has(cells.last?.[2])&&cells.last[2]!==snapshot().last){
            materialize(true);close();toast('已恢复云端练习位置');
          }
        };
        $('logout').onclick=logout;
      }
    }
    $('account').onclick=panel;
    $('dialog').addEventListener('close',()=>stopLogin?.());
    window.addEventListener('storage',e=>{if(e.key===accountKey&&storageKey(key)!==storeKey)reload()});
    if(user){
      if(!device){device=crypto.randomUUID();set(key+'-device',device)}
      status(state,'正在连接云端…');
      sync(true);
      window.addEventListener('online',()=>sync(true));
      document.addEventListener('visibilitychange',()=>sync(!document.hidden));
      window.addEventListener('pagehide',()=>sync());
    }
    return {changed};
  }
  return {storageKey,start};
})();
