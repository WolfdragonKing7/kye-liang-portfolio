(() => {
  const header = document.querySelector('header');
  const toggle = header && header.querySelector('.menu-toggle');
  const nav = header && header.querySelector('nav');
  const dropdown = nav && nav.querySelector('.nav-projects');
  const mobile = window.matchMedia('(max-width:760px)');
  const reduced = window.matchMedia('(prefers-reduced-motion:reduce)');
  let submenuTimer = 0, submenuFrame = 0;
  let setProjects = () => {};
  if (dropdown) {
    const summary = dropdown.querySelector('summary');
    const list = dropdown.querySelector('.nav-project-list');
    if (summary && list) {
      const reveal = document.createElement('div');
      reveal.className = 'nav-project-reveal';
      list.before(reveal); reveal.append(list);
      list.id = 'maker-project-links';
      summary.setAttribute('aria-controls',list.id);
      summary.setAttribute('aria-expanded','false');
      list.querySelectorAll('a').forEach((a,i)=>a.style.setProperty('--project-index',i));
      dropdown.dataset.motion = 'closed';
      setProjects = (open, instant = false) => {
        clearTimeout(submenuTimer); cancelAnimationFrame(submenuFrame);
        if(open) {
          const wasOpen = dropdown.open;
          dropdown.open = true;
          summary.setAttribute('aria-expanded','true');
          list.inert = false;
          if (instant || reduced.matches) {dropdown.dataset.motion='open';return;}
          if (!wasOpen) {
            dropdown.dataset.motion='closed';
            // Force the collapsed grid row to be laid out before transitioning.
            reveal.getBoundingClientRect();
          }
          submenuFrame=requestAnimationFrame(()=>{dropdown.dataset.motion='opening';submenuTimer=setTimeout(()=>{dropdown.dataset.motion='open';},370);});
        } else {
          summary.setAttribute('aria-expanded','false');
          list.inert = true;
          if(!dropdown.open || instant || reduced.matches){dropdown.dataset.motion='closed';dropdown.open=false;return;}
          dropdown.dataset.motion='closing';
          submenuTimer=setTimeout(()=>{dropdown.dataset.motion='closed';dropdown.open=false;},380);
        }
      };
      setProjects(false,true);
      summary.addEventListener('click',e=>{
        e.preventDefault();
        const state=dropdown.dataset.motion;
        setProjects(state==='closed'||state==='closing');
      });
      summary.addEventListener('keydown',e=>{
        if(e.key==='Escape' && dropdown.open){e.preventDefault();e.stopPropagation();setProjects(false);summary.focus();}
      });
      document.addEventListener('click',e=>{
        if(dropdown.open && !dropdown.contains(e.target) && !(toggle && toggle.contains(e.target)))setProjects(false);
      });
    }
  }
  if(header && toggle && nav) {
    nav.id='portfolio-navigation';
    toggle.setAttribute('aria-controls',nav.id);
    toggle.setAttribute('aria-expanded','false');
    toggle.setAttribute('aria-label','Open navigation');
    toggle.innerHTML='<span class="menu-icon" aria-hidden="true"><i></i><i></i><i></i></span>';
    [...nav.children].forEach((el,i)=>el.style.setProperty('--nav-index',i));
    header.classList.add('nav-motion-ready');
    const syncMenu=()=>{
      const open = mobile.matches && nav.classList.contains('open');
      toggle.setAttribute('aria-expanded',String(open));
      toggle.setAttribute('aria-label',open?'Close navigation':'Open navigation');
      nav.inert=mobile.matches && !open;
      if(!open && mobile.matches)setProjects(false,true);
    };
    const closeMenu=(restoreFocus=false)=>{
      if(!mobile.matches||!nav.classList.contains('open'))return;
      nav.classList.remove('open');
      syncMenu();
      if(restoreFocus)toggle.focus();
    };
    // The shared script.js already toggles .open. Its click listener runs first.
    toggle.addEventListener('click',syncMenu);
    document.addEventListener('click',e=>{if(!header.contains(e.target))closeMenu();});
    nav.addEventListener('click',e=>{if(e.target.closest('a[href]'))closeMenu();});
    document.addEventListener('keydown',e=>{
      if(e.key!=='Escape')return;
      if(dropdown && dropdown.open){setProjects(false);dropdown.querySelector('summary').focus();}
      else closeMenu(true);
    });
    const resetForViewport=()=>{nav.classList.remove('open');setProjects(false,true);syncMenu();};
    if(mobile.addEventListener)mobile.addEventListener('change',resetForViewport);
    else mobile.addListener(resetForViewport);
    syncMenu();
  }
  document.querySelectorAll('.directory-grid').forEach(grid=>{
    [...grid.querySelectorAll('.directory-card')].forEach((card,i)=>card.style.setProperty('--card-index',i));
    if(reduced.matches)return;
    if('IntersectionObserver' in window){
      const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){grid.classList.add('motion-ready');observer.disconnect();}},{threshold:.06});
      observer.observe(grid);
    }else grid.classList.add('motion-ready');
  });
  document.querySelectorAll('.wp-block-jetpack-slideshow').forEach((gallery, i) => {
    const slides = [...gallery.querySelectorAll('.wp-block-jetpack-slideshow_slide')];
    if (slides.length < 2) return;
    gallery.classList.add('is-standalone-gallery');
    gallery.setAttribute('role', 'group');
    gallery.setAttribute('aria-label', 'Project image gallery ' + (i + 1));
    const controls = document.createElement('div'); controls.className = 'gallery-controls';
    const prev = document.createElement('button'); prev.type = 'button'; prev.textContent = '← Previous';
    const next = document.createElement('button'); next.type = 'button'; next.textContent = 'Next →';
    const count = document.createElement('span'); count.setAttribute('aria-live','polite');
    controls.append(prev,count,next); gallery.append(controls);
    let active=0;
    const show = index => {
      active = Math.max(0,Math.min(slides.length-1,index));
      slides.forEach((slide,j) => { slide.hidden = j !== active; });
      count.textContent = (active+1) + ' / ' + slides.length;
      prev.disabled = active === 0; next.disabled = active === slides.length-1;
    };
    prev.addEventListener('click',()=>show(active-1));next.addEventListener('click',()=>show(active+1));
    gallery.addEventListener('keydown',e => {if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();show(active+(e.key==='ArrowLeft'?-1:1));}});
    show(0);
  });
})();