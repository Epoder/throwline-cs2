// The ten practice-guide maps stay in the main row. Both Thera views share a card.
const mapShelf = (() => {
  const main = ['mirage','ancient','inferno','dust2','anubis','nuke','cache','overpass','train','vertigo'];
  const pool={"cbble":{"name":"Cobblestone","mode":"Competitive","author":"CS2Tactics","count":22},"italy":{"name":"Italy","mode":"Competitive","author":"Mr. F","count":32},"office":{"name":"Office","mode":"Competitive","author":"Mr. F","count":25},"poseidon":{"name":"Poseidon","mode":"Wingman","author":"Neroc","count":8},"eldorado":{"name":"El Dorado","mode":"Wingman","author":"Mlody Utitity","count":8},"theraguide":{"name":"Thera","mode":"Former Competitive","author":"Mr. F","count":41},"alpine":{"name":"Alpine","mode":"Former Competitive","author":"Trevor","count":11},"basalt":{"name":"Basalt","mode":"Former Competitive","author":"AWood","count":17},"fachwerk":{"name":"Fachwerk","mode":"Former Competitive","author":"фастран дробовик","count":7},"grail":{"name":"Grail","mode":"Former Competitive","author":"sludge","count":8},"warden":{"name":"Warden","mode":"Former Competitive","author":"whatanoob","count":51},"palais":{"name":"Palais","mode":"Former Wingman","author":"MATHEMANN","count":11}};
  const more = Object.keys(pool);
  const first={"ancient":"bfee767fde","anubis":"caa6f1dcca","cache":"f0629591d7","dust2":"d83056d18d","inferno":"a1e5b5a271","mirage":"f15ffde953","nuke":"f01415ead9","overpass":"1da1fe8f67","train":"2bf045e8e8","vertigo":"0958c036dc","cbble":"58b1806454","italy":"d4e4e9afe8","office":"ea61185a23","poseidon":"1ec1cbc9a2","eldorado":"72b80b0edb","theraguide":"fa058e1906","alpine":"7830a7eabb","basalt":"ad74d9ad65","fachwerk":"709bed3100","grail":"fd4da2bfbd","warden":"19f8492409","palais":"683b811bdc"};
  const thera = [{"key":"ct-1","spawn":1,"target":"Dropper","area":"A","pitch":"-52.329060","yaw":"-78.630585","clip":445},{"key":"ct-2","spawn":2,"target":"Dropper","area":"A","pitch":"-41.117939","yaw":"-77.644241","clip":445},{"key":"ct-3","spawn":3,"target":"Dropper","area":"A","pitch":"-33.556583","yaw":"-75.903290","clip":445},{"key":"ct-4","spawn":4,"target":"Dropper","area":"A","pitch":"-36.467384","yaw":"-73.998795","clip":445},{"key":"ct-5","spawn":5,"target":"Dropper","area":"A","pitch":"-38.869518","yaw":"-71.766281","clip":445},{"key":"ct-mid","spawn":null,"target":"Top Mid","area":"Mid","pitch":"-11.796318","yaw":"-91.548508","clip":456},{"key":"ct-b","spawn":null,"target":"B Main","area":"B","pitch":"-17.833069","yaw":"-106.567719","clip":494}];
  const label = m => pool[m]?pool[m].name:m==='dust2'?'Dust II':m[0].toUpperCase()+m.slice(1);
  const title = r => r.target+' smoke'+(r.spawn?' · CT '+r.spawn:' · CT');
  const read = (key, def) => {
    try { return JSON.parse(localStorage.getItem('throwline.'+key)) ?? def; } catch { return def; }
  };
  const write = (key,value) => {
    try { localStorage.setItem('throwline.'+key,JSON.stringify(value)); } catch {}
  };
  let expanded = read('showMoreGuides',false);
  let saved = new Set(thera.filter(r=>read('theraStars',[])?.includes?.(r.key)).map(r=>r.key));
  function star(key) {
    sync();
    if(saved.has(key))saved.delete(key);
    else saved.add(key);
    write('theraStars',[...saved]);
  }
  function open(key='') {
    write('returnToViewer',location.pathname+location.hash);
    location.assign('/thera'+(key?'#'+key:''));
  }
  function visit(m){
    if(m==='thera')return open();
    if(pool[m])location.assign('/radar#'+first[m]);
  }
  function sync(){
    expanded=read('showMoreGuides',expanded);
    const stars=read('theraStars',[...saved]);
    saved.clear();
    for (const r of thera) if(stars?.includes?.(r.key))saved.add(r.key);
  }
  function draw(current, library) {
    const nav=document.querySelector('#maps'), onThera=current==='thera';
    const secondary=onThera?'theraguide':current;
    const pinned=!expanded&&more.includes(secondary);
    const names=expanded?main.concat(more):pinned?main.concat(secondary):main;
    const cards=names.map(m=>{
      const b=document.createElement('button');
      const on=m===current||(onThera&&m==='theraguide');
      b.setAttribute('aria-pressed',String(on));
      b.classList.toggle('on',on);
      b.title=library?library[m].items.length+' lineups':label(m);
      if(pool[m]){
        const local=library?.[m]?.items.filter(e=>e.local).length||0;
        b.title=pool[m].mode+' · '+pool[m].count+' lineups by '+pool[m].author+(local?' · '+local+' local':'');
        b.dataset.workshop=pool[m].mode;
      }
      b.style.backgroundImage='url(/'+m+'/cover-small.webp)';
      b.append(document.createElement('span'));
      b.firstChild.textContent=label(m);
      b.dataset.map=m;
      if(m==='theraguide')b.id='theraCard';
      if(onThera) {
        b.onclick=()=>location.assign('/#'+first[m]);
      }
      return b;
    });
    if(library){
      for(const [key,g] of Object.entries(library)){
        if(!g.custom)continue;
        const b=document.createElement('button');
        b.dataset.map=key;b.className='sourceCard';b.classList.toggle('on',key===current);
        b.setAttribute('aria-pressed',String(key===current));
        b.title=g.name+' · '+g.items.length+' passing throws';
        const text=document.createElement('span');text.textContent=g.name;b.append(text);
        if(g.base)b.style.backgroundImage='url(/'+g.base+'/cover-small.webp)';
        cards.push(b);
      }
    }
    const toggle=document.createElement('button');
    toggle.id='moreMaps';
    toggle.setAttribute('aria-expanded',String(expanded));
    toggle.title=expanded?'Hide extra maps':'Show Thera and Workshop guides';
    toggle.innerHTML='<span>'+(expanded?'Fewer maps':'More maps')+'</span><b>'+(expanded?'−':'+'+(more.length-Number(pinned)))+'</b>';
    toggle.onclick=()=>{
      expanded=!expanded;
      write('showMoreGuides',expanded);
      draw(current,library);
      nav.querySelector('#moreMaps').focus({preventScroll:true});
      if(expanded) nav.querySelector('[data-workshop]')?.scrollIntoView({block:'nearest',inline:'start'});
      else nav.querySelector('.on')?.scrollIntoView({block:'nearest',inline:'nearest'});
    };
    nav.classList.toggle('expanded',expanded||pinned||cards.length>main.length);
    nav.style.setProperty('--count',cards.length);
    nav.replaceChildren(...cards,toggle);
    if(nav.dataset.current!==current){
      nav.dataset.current=current;
      const card=nav.querySelector('.on');
      if(card&&nav.scrollWidth>nav.clientWidth)
        nav.scrollLeft=card.offsetLeft-nav.offsetLeft-(nav.clientWidth-card.offsetWidth-toggle.offsetWidth)/2;
    }
  }
  function group(select) {
    const options=(list,name)=>{
      const group=document.createElement('optgroup');
      group.label=name;
      for (const m of list) group.append(new Option(label(m),m));
      return group;
    };
    select.replaceChildren(options(main,'Main maps'),options(more,'More maps'));
  }
  return {draw,group,more,visit,thera,title,saved,star,sync,read,write,open};
})();
