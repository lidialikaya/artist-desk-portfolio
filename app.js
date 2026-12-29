(() => {
  'use strict';
  const $ = (s, root=document) => root.querySelector(s);
  const $$ = (s, root=document) => Array.from(root.querySelectorAll(s));
  const storage = {
    get(key) { try { return sessionStorage.getItem(key); } catch { return null; } },
    set(key,value) { try { sessionStorage.setItem(key,value); } catch {} }
  };
  const raw = window.LIDIA_CATALOGUE || {albums:[],all:[]};
  const chapters = [
    {title:'Worlds & environments', short:'Environments', kicker:'CHAPTER 01 · ENVIRONMENTAL & CONCEPT ART', description:'Imagined places, atmospheric environments and visual stories.'},
    {title:'Spaces & architecture', short:'Architecture', kicker:'CHAPTER 02 · ARCHITECTURE', description:'Interiors, built spaces, furniture and architectural worlds.'},
    {title:'Objects & materials', short:'Product', kicker:'CHAPTER 03 · PRODUCT VISUALISATION', description:'Thoughtful details, material studies and product imagery.'},
    {title:'Things in motion', short:'Animation', kicker:'CHAPTER 04 · ANIMATION', description:'Moving images, procedural explorations and moments brought to life.'},
    {title:'Characters & little worlds', short:'3D assets', kicker:'CHAPTER 05 · 3D ASSETS & CHARACTERS', description:'Playful characters, miniature objects and stylized assets.'},
    {title:'Ideas on paper', short:'Illustration', kicker:'CHAPTER 06 · GRAPHIC & ILLUSTRATION', description:'Visual ideas, compositions, typography and graphic experiments.'},
    {title:'Beyond the screen', short:'AR / VR', kicker:'CHAPTER 07 · AR / VR', description:'Augmented and virtual experiences that invite you into the scene.'},
    {title:'Playful universes', short:'Games', kicker:'CHAPTER 08 · GAME ART', description:'Game assets and creative work for Kidbash: Super Legend.'}
  ].map((c,i) => ({...c,projects:raw.albums[i]?.projects||[],url:raw.albums[i]?.url||'https://lidialikaya.artstation.com/'}));
  const stageProjects = raw.all.filter(p=>/stage|theatre|theater|exhibition booth/i.test(p.title));
  const gardenProjects = raw.all.filter(p=>/plant|flower|foxglove|chamomile|rose|stylized.*(tree|nature|bamboo)/i.test(p.title));
  const filters = [
    {id:'all',title:'All work',short:'All',projects:raw.all},
    ...chapters.map((c,i)=>({id:String(i),...c})),
    {id:'theatre',title:'Stage & exhibition',short:'Stage',projects:stageProjects},
    {id:'garden',title:'The garden',short:'Botanical',projects:gardenProjects}
  ];
  let activeDialog = null;
  let opener = null;
  let activeFilter = 'all';
  let catalogueVersion = 0;
  let page = 0;
  let turning = false;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let soundEnabled = false, audioContext;

  /** Quiet, short, user-triggered paper effect. No music or animation loop. **/
  function sound(kind='paper') {
    if (!soundEnabled) return;
    try {
      audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
      if (audioContext.state === 'suspended') audioContext.resume().catch(()=>{});
      const t=audioContext.currentTime;
      const duration=kind==='water'?.15:kind==='page'?.18:.06;
      const frames=Math.ceil(audioContext.sampleRate*duration);
      const buffer=audioContext.createBuffer(1,frames,audioContext.sampleRate);
      const samples=buffer.getChannelData(0);
      for(let i=0;i<frames;i++){
        const envelope=Math.pow(1-i/frames,2)*Math.min(1,i/80);
        samples[i]=(Math.random()*2-1)*envelope;
      }
      const source=audioContext.createBufferSource(), filter=audioContext.createBiquadFilter(), gain=audioContext.createGain();
      source.buffer=buffer;filter.type='lowpass';filter.frequency.value=kind==='page'?1800:kind==='water'?1000:750;
      gain.gain.setValueAtTime(.055,t);
      source.connect(filter);filter.connect(gain);gain.connect(audioContext.destination);source.start(t);
    } catch {}
  }
  $('#sound-toggle').addEventListener('click',()=>{
    soundEnabled=!soundEnabled;
    const b=$('#sound-toggle');b.setAttribute('aria-pressed',String(soundEnabled));
    b.setAttribute('aria-label',soundEnabled?'Turn sound effects off':'Turn sound effects on');
    $('.sound-word',b).textContent=soundEnabled?'Sound on':'Sound off';
    if(soundEnabled) sound();
  });

  function showDialog(id) {
    const d=$('#'+id);
    if(!d)return;
    // Retain original focus when hopping between dialogs.
    if(activeDialog&&activeDialog!==d){
      activeDialog.close();
    } else if(!activeDialog) {
      opener=document.activeElement;
    }
    activeDialog=d;
    if(!d.open)d.showModal();
    document.body.classList.add('modal-open');
    requestAnimationFrame(()=>$('.close-dialog',d)?.focus({preventScroll:true}));
  }
  function closeDialog(d){
    if(d?.open)d.close();
  }
  $$('dialog').forEach(d=>{
    d.addEventListener('close',()=>{
      if(activeDialog!==d)return;
      activeDialog=null;
      document.body.classList.remove('modal-open');
      if(opener?.isConnected)opener.focus({preventScroll:true});
      opener=null;
    });
    d.addEventListener('click',e=>{
      if(e.target!==d)return;
      const r=d.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeDialog(d);
    });
  });
  $$('.close-dialog').forEach(el=>el.addEventListener('click',()=>{sound();closeDialog(el.closest('dialog'));}));

  // Book navigation, rendered only on user interaction.
  function createChapterButtons(){
    const j=$('#chapter-jump');
    ['Cover',...chapters.map(c=>c.short)].forEach((name,i)=>{
      const b=document.createElement('button');
      b.className='chapter-dot';b.title=name;b.setAttribute('aria-label','Go to '+name);
      b.addEventListener('click',()=>goToPage(i));j.append(b);
    });
  }
  function makeImage(project,loading='lazy'){
    const img=document.createElement('img');
    img.alt=project.title||'Artwork';img.loading=loading;img.decoding='async';
    if(project.image){
      img.src=project.image;
      img.referrerPolicy='no-referrer';
      img.addEventListener('error',()=>img.classList.add('failed'),{once:true});
    } else {img.classList.add('failed');}
    return img;
  }
  function renderBook(){
    const cover=page===0, chapter=chapters[page-1];
    const c=$('#cover-stage'), s=$('#chapter-stage');
    c.hidden=!cover;s.hidden=cover;
    const shown=cover?c:s;
    shown.classList.remove('in');
    // Only a finite animation when changing pages.
    if(!reduceMotion.matches){void shown.offsetWidth;shown.classList.add('in')}
    if(cover){
      $('#chapter-kicker').textContent='THE PORTFOLIO BOOK';
      $('#chapter-title').textContent='An atlas of imagination';
      $('#chapter-description').textContent='From tiny objects to immersive worlds — open a chapter to explore the work.';
      $('#chapter-open').textContent='Open the book ↗';
    }else{
      $('#chapter-kicker').textContent=chapter.kicker;
      $('#chapter-title').textContent=chapter.title;
      $('#chapter-description').textContent=chapter.description;
      $('#chapter-open').textContent='Explore '+chapter.projects.length+' projects ↗';
      const spread=$('#chapter-papers');
      spread.replaceChildren();
      chapter.projects.slice(0,3).forEach(p=>{
        const card=document.createElement('div');
        card.className='project-paper';card.append(makeImage(p,'eager'));spread.append(card);
      });
    }
    $('#page-number').textContent=cover?'Cover':String(page).padStart(2,'0')+' / 08';
    $('#prev-page').disabled=page===0;
    $('#next-page').disabled=page===chapters.length;
    $$('.chapter-dot').forEach((el,i)=>{
      if(i===page)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current');
    });
  }
  function goToPage(target){
    if(turning||target<0||target>chapters.length||target===page)return;
    sound('page');
    if(reduceMotion.matches){page=target;renderBook();return;}
    turning=true;
    const leaf=$('#page-turn');
    leaf.className='page-turn '+(target>page?'turn-next':'turn-prev');
    setTimeout(()=>{page=target;renderBook();},180);
    setTimeout(()=>{leaf.className='page-turn';turning=false;},470);
  }
  createChapterButtons();
  renderBook();
  $('#prev-page').addEventListener('click',()=>goToPage(page-1));
  $('#next-page').addEventListener('click',()=>goToPage(page+1));
  $('#chapter-open').addEventListener('click',()=>page===0?goToPage(1):openCatalogue(String(page-1)));
  $('#portfolio-book').addEventListener('keydown',e=>{
    if(e.key==='ArrowRight'){e.preventDefault();goToPage(page+1);}
    if(e.key==='ArrowLeft'){e.preventDefault();goToPage(page-1);}
  });

  // Catalogue: use real ArtStation links and lazy-load only the selected project list.
  const search=$('#project-search'), grid=$('#project-grid'), bar=$('#filter-bar');
  function buildFilters(){
    for(const f of filters){
      const b=document.createElement('button');
      b.className='filter-button';b.textContent=f.short;b.dataset.filter=f.id;
      b.addEventListener('click',()=>{sound();activeFilter=f.id;renderCatalogue();});
      bar.append(b);
    }
  }
  function renderCatalogue(){
    const selected=filters.find(f=>f.id===activeFilter)||filters[0];
    const q=search.value.trim().toLocaleLowerCase();
    const projects=selected.projects.filter(p=>p.title.toLocaleLowerCase().includes(q));
    $('#catalogue-title').textContent=selected.title;
    $('#result-count').textContent=projects.length+' '+(projects.length===1?'project':'projects');
    $('#no-projects').hidden=projects.length!==0;
    $$('.filter-button',bar).forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===selected.id)));
    const version=++catalogueVersion;
    grid.replaceChildren();
    // The images are lazy loaded. Add card shells in batches only when needed.
    const frag=document.createDocumentFragment();
    projects.forEach(p=>{
      const card=document.createElement('a');
      card.href=p.url;card.target='_blank';card.rel='noopener noreferrer';card.className='project-card';
      const imageContainer=document.createElement('div');imageContainer.className='project-art';imageContainer.append(makeImage(p));
      const caption=document.createElement('div');caption.className='project-caption';
      const title=document.createElement('span');title.textContent=p.title;
      const arrow=document.createElement('span');arrow.setAttribute('aria-hidden','true');arrow.textContent='↗';
      caption.append(title,arrow);card.append(imageContainer,caption);frag.append(card);
    });
    if(version===catalogueVersion)grid.append(frag);
  }
  function openCatalogue(filter='all'){
    sound();
    activeFilter=filter;search.value='';
    renderCatalogue();
    showDialog('catalogue-dialog');
    $('#catalogue-dialog').scrollTop=0;
  }
  buildFilters();
  search.addEventListener('input',renderCatalogue);

  // A simple engine-free, on-demand drawing surface.
  const canvas=$('#drawing'),ctx=canvas.getContext('2d',{alpha:false});
  const colors=['#2444a7','#b65f46','#6f875f','#d8aa48','#cf8191','#372f2c','#fffaf0'];
  let color=colors[0], brush=8, isColoring=false, initialized=false, drawing=false, lastPoint=null;
  function drawTemplate(){
    if(!ctx)return;
    ctx.fillStyle='#fffaf0';ctx.fillRect(0,0,canvas.width,canvas.height);
    if(!isColoring)return;
    ctx.save();ctx.strokeStyle='#877962';ctx.lineWidth=3;ctx.lineJoin='round';ctx.lineCap='round';
    // Original papercraft-style line art: mountains, moon, cottage, and wildflowers.
    ctx.beginPath();ctx.arc(735,139,65,0,Math.PI*2);ctx.stroke();
    ctx.beginPath();ctx.moveTo(105,410);ctx.lineTo(320,140);ctx.lineTo(527,407);ctx.lineTo(680,235);ctx.lineTo(890,410);ctx.stroke();
    ctx.beginPath();ctx.moveTo(254,223);ctx.lineTo(320,140);ctx.lineTo(382,221);ctx.lineTo(351,205);ctx.lineTo(319,238);ctx.lineTo(289,209);ctx.closePath();ctx.stroke();
    ctx.beginPath();ctx.moveTo(50,462);ctx.bezierCurveTo(310,375,440,525,620,445);ctx.bezierCurveTo(800,372,915,440,950,460);ctx.stroke();
    ctx.beginPath();ctx.moveTo(405,350);ctx.lineTo(515,257);ctx.lineTo(625,350);ctx.closePath();ctx.stroke();
    ctx.strokeRect(433,350,164,125);
    ctx.beginPath();ctx.moveTo(486,475);ctx.lineTo(486,421);ctx.quadraticCurveTo(514,389,541,421);ctx.lineTo(541,475);ctx.stroke();
    ctx.strokeRect(452,372,26,32);ctx.strokeRect(554,372,25,32);
    for(const [x,y,k] of [[185,481,1],[270,530,.78],[780,500,.9],[860,525,.7]]){
      ctx.save();ctx.translate(x,y);ctx.scale(k,k);
      ctx.beginPath();ctx.moveTo(0,85);ctx.quadraticCurveTo(-20,30,0,-42);ctx.stroke();
      for(const direction of [-1,1]){
        ctx.beginPath();ctx.moveTo(0,41);ctx.quadraticCurveTo(direction*52,11,direction*54,39);ctx.quadraticCurveTo(direction*20,60,0,41);ctx.stroke();
      }
      for(let i=0;i<6;i++){const a=i*Math.PI/3;ctx.beginPath();ctx.ellipse(Math.cos(a)*22,-46+Math.sin(a)*22,22,11,a,0,Math.PI*2);ctx.stroke();}
      ctx.beginPath();ctx.arc(0,-46,11,0,Math.PI*2);ctx.stroke();ctx.restore();
    }
    ctx.restore();
  }
  const colorBar=$('#paint-colors');
  colors.forEach((c,i)=>{
    const b=document.createElement('button');b.className='paint-swatch';b.style.setProperty('--swatch',c);
    b.setAttribute('aria-label',['Cobalt blue','Terracotta','Sage green','Golden ochre','Rose','Charcoal','Cream eraser'][i]);
    b.setAttribute('aria-pressed',String(i===0));
    b.addEventListener('click',()=>{color=c;$$('.paint-swatch').forEach(s=>s.setAttribute('aria-pressed',String(s===b)));sound();});
    colorBar.append(b);
  });
  function openPlay(mode){
    const newMode=mode==='paint';
    if(!initialized||newMode!==isColoring){isColoring=newMode;drawTemplate();initialized=true;}
    $('#play-title').textContent=isColoring?'Color a little world':'Make a little art';
    $('#template-toggle').textContent=isColoring?'Blank page':'Coloring page';
    showDialog('play-dialog');
  }
  $('#brush-size').addEventListener('input',e=>{brush=Number(e.target.value);});
  $('#clear-canvas').addEventListener('click',()=>{drawTemplate();sound();});
  $('#template-toggle').addEventListener('click',()=>{isColoring=!isColoring;$('#template-toggle').textContent=isColoring?'Blank page':'Coloring page';$('#play-title').textContent=isColoring?'Color a little world':'Make a little art';drawTemplate();sound();});
  function point(e){const r=canvas.getBoundingClientRect();return{x:(e.clientX-r.left)*canvas.width/r.width,y:(e.clientY-r.top)*canvas.height/r.height};}
  canvas.addEventListener('pointerdown',e=>{if(e.button!==0&&e.pointerType==='mouse')return;if(!ctx)return;e.preventDefault();canvas.setPointerCapture(e.pointerId);drawing=true;lastPoint=point(e);ctx.fillStyle=color;ctx.beginPath();ctx.arc(lastPoint.x,lastPoint.y,brush/2,0,Math.PI*2);ctx.fill();});
  canvas.addEventListener('pointermove',e=>{if(!drawing||!lastPoint||!ctx)return;const p=point(e);ctx.strokeStyle=color;ctx.lineWidth=brush;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(lastPoint.x,lastPoint.y);ctx.lineTo(p.x,p.y);ctx.stroke();lastPoint=p;});
  function endStroke(){drawing=false;lastPoint=null;}
  ['pointerup','pointercancel','lostpointercapture'].forEach(event=>canvas.addEventListener(event,endStroke));
  $('#save-drawing').addEventListener('click',()=>{canvas.toBlob(blob=>{if(!blob)return;const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='my-atelier-art.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);},'image/png');});

  // A small finite-state plant. No requestAnimationFrame or continuous updates.
  let growth=0;
  const statuses=['A tiny seed is waiting for you.','A little sprout!','Look, it’s finding the light.','Almost ready to bloom.','You grew a little flower!'];
  function renderPlant(){
    const stem=$('.grow-stem');
    stem.style.setProperty('--growth',[.04,.27,.55,.81,1][growth]);
    stem.classList.toggle('bloomed',growth===4);
    $('#grow-status').textContent=statuses[growth];
    $('#water-plant').disabled=growth===4;
    $('#water-plant').textContent=growth===4?'Fully bloomed ✿':'Water the plant ✦';
    $('#grow-progress').replaceChildren(...Array.from({length:4},(_,i)=>{
      const s=document.createElement('span');s.classList.toggle('active',i<growth);s.setAttribute('aria-hidden','true');return s;
    }));
    $('#grow-progress').setAttribute('aria-label',growth+' of 4 watering steps');
  }
  $('#water-plant').addEventListener('click',()=>{if(growth<4)growth++;sound('water');renderPlant();});
  $('#reset-plant').addEventListener('click',()=>{growth=0;sound();renderPlant();});
  renderPlant();

  function openObject(key){
    sound();
    if(key==='catalogue')return openCatalogue('all');
    if(key==='animation')return openCatalogue('3');
    if(key==='theatre'||key==='garden')return openCatalogue(key);
    if(key==='paint'||key==='sketch')return openPlay(key);
    if(['about','plant','contact'].includes(key))return showDialog(key+'-dialog');
  }
  $$('[data-open]').forEach(el=>el.addEventListener('click',()=>openObject(el.dataset.open)));
  $('#help-button').addEventListener('click',()=>{sound();showDialog('help-dialog');});
  if(matchMedia('(max-width:700px)').matches&&!storage.get('atelier-intro-seen')){
    storage.set('atelier-intro-seen','yes');
    // One-time mobile guidance, dismissible at any time.
    setTimeout(()=>{if(!activeDialog)showDialog('help-dialog');},250);
  }
})();
