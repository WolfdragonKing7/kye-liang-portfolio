(() => {
  const dropdown = document.querySelector('.nav-projects');
  if (dropdown) {
    document.addEventListener('click', e => { if (dropdown.open && !dropdown.contains(e.target)) dropdown.open = false; });
    dropdown.addEventListener('keydown', e => { if (e.key === 'Escape' && dropdown.open) { dropdown.open = false; dropdown.querySelector('summary').focus(); } });
  }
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