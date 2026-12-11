document.addEventListener('DOMContentLoaded', () => {
  const menuToggle = document.getElementById('menuToggle');
  const mobileNav = document.getElementById('mobileNav');
  const closeMenu = () => {
    if (!menuToggle || !mobileNav) return;
    menuToggle.classList.remove('open');
    mobileNav.classList.remove('open');
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'فتح القائمة');
  };

  menuToggle?.addEventListener('click', () => {
    const isOpen = menuToggle.classList.toggle('open');
    mobileNav.classList.toggle('open', isOpen);
    menuToggle.setAttribute('aria-expanded', String(isOpen));
    menuToggle.setAttribute('aria-label', isOpen ? 'إغلاق القائمة' : 'فتح القائمة');
  });
  mobileNav?.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeMenu));
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape') closeMenu(); });

  const tabs = [...document.querySelectorAll('.experience-tab')];
  const panels = [...document.querySelectorAll('.experience-panel')];
  function selectTab(selected) {
    const target = selected.dataset.panel;
    tabs.forEach((tab) => {
      const active = tab === selected;
      tab.classList.toggle('active', active);
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
    });
    panels.forEach((panel) => {
      const active = panel.id === `panel-${target}`;
      panel.classList.toggle('active', active);
      panel.hidden = !active;
    });
  }
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => selectTab(tab));
    tab.addEventListener('keydown', (event) => {
      if (!['ArrowRight', 'ArrowLeft'].includes(event.key)) return;
      event.preventDefault();
      const direction = event.key === 'ArrowRight' ? -1 : 1;
      const next = tabs[(index + direction + tabs.length) % tabs.length];
      selectTab(next);
      next.focus();
    });
  });

  document.querySelectorAll('.faq-item').forEach((item) => {
    const button = item.querySelector('button');
    const icon = button.querySelector('i');
    button.addEventListener('click', () => {
      const wasOpen = item.classList.contains('active');
      document.querySelectorAll('.faq-item').forEach((other) => {
        other.classList.remove('active');
        other.querySelector('button').setAttribute('aria-expanded', 'false');
        other.querySelector('button i').textContent = '+';
      });
      if (!wasOpen) {
        item.classList.add('active');
        button.setAttribute('aria-expanded', 'true');
        icon.textContent = '−';
      }
    });
  });

  const audio = document.getElementById('audioSample');
  const playButton = document.getElementById('playButton');
  const playIcon = document.getElementById('playIcon');
  const timeline = document.getElementById('timeline');
  const progress = document.getElementById('progress');
  const currentTime = document.getElementById('currentTime');
  const duration = document.getElementById('duration');
  const arabicDigits = (value) => String(value).replace(/\d/g, (digit) => '٠١٢٣٤٥٦٧٨٩'[digit]);
  const formatTime = (seconds) => {
    if (!Number.isFinite(seconds)) return '٠:٠٠';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60).toString().padStart(2, '0');
    return arabicDigits(`${mins}:${secs}`);
  };
  const updateAudio = () => {
    if (!audio) return;
    const percent = audio.duration ? (audio.currentTime / audio.duration) * 100 : 0;
    progress.style.width = `${percent}%`;
    timeline.setAttribute('aria-valuenow', String(Math.round(percent)));
    currentTime.textContent = formatTime(audio.currentTime);
    duration.textContent = formatTime(audio.duration);
  };
  playButton?.addEventListener('click', async () => {
    if (audio.paused) { try { await audio.play(); } catch (_) { return; } }
    else audio.pause();
  });
  audio?.addEventListener('play', () => {
    playIcon.textContent = 'Ⅱ';
    playButton.setAttribute('aria-label', 'إيقاف التلاوة مؤقتًا');
    document.querySelector('.sound-wave')?.classList.add('playing');
  });
  audio?.addEventListener('pause', () => {
    playIcon.textContent = '▶';
    playButton.setAttribute('aria-label', 'تشغيل التلاوة');
    document.querySelector('.sound-wave')?.classList.remove('playing');
  });
  audio?.addEventListener('loadedmetadata', updateAudio);
  audio?.addEventListener('timeupdate', updateAudio);
  audio?.addEventListener('ended', updateAudio);

  const seek = (clientX) => {
    if (!audio?.duration) return;
    const rect = timeline.getBoundingClientRect();
    const percent = Math.max(0, Math.min(1, (rect.right - clientX) / rect.width));
    audio.currentTime = percent * audio.duration;
  };
  timeline?.addEventListener('click', (event) => seek(event.clientX));
  timeline?.addEventListener('keydown', (event) => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key) || !audio?.duration) return;
    event.preventDefault();
    audio.currentTime = Math.max(0, Math.min(audio.duration, audio.currentTime + (event.key === 'ArrowLeft' ? 5 : -5)));
  });

  const observer = 'IntersectionObserver' in window ? new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.14 }) : null;
  document.querySelectorAll('.reveal').forEach((element) => observer ? observer.observe(element) : element.classList.add('visible'));
  document.getElementById('currentYear').textContent = new Date().getFullYear();
});

// Portrait tour: automatic slides, touch gestures, and keyboard controls.
document.addEventListener('DOMContentLoaded', () => {
  const gallery=document.querySelector('#screenshots .screenshots-grid');
  if(!gallery)return;
  const slides=Array.from(gallery.querySelectorAll('.screenshot-card'));
  if(slides.length<2)return;
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  let active=0,paused=false,hovered=false,focused=false,timer=null,startX=null;
  const controls=document.createElement('div');controls.className='screenshot-controls';
  const dots=document.createElement('div');dots.className='screenshot-dots';dots.setAttribute('role','group');dots.setAttribute('aria-label','اختيار الشريحة');
  const pause=document.createElement('button');pause.type='button';pause.className='screenshot-pause';
  const buttons=slides.map((slide,index)=>{
    slide.classList.remove('reveal');
    const button=document.createElement('button');button.type='button';button.className='screenshot-dot';button.setAttribute('aria-label','عرض '+slide.querySelector('strong').textContent);button.addEventListener('click',()=>show(index));dots.appendChild(button);return button;
  });
  controls.append(dots,pause);gallery.after(controls);
  const schedule=()=>{clearTimeout(timer);if(!paused&&!hovered&&!focused&&!motion.matches&&!document.hidden)timer=setTimeout(()=>show((active+1)%slides.length),5000);};
  function show(index){active=index;slides.forEach((slide,i)=>{slide.hidden=i!==active;slide.classList.toggle('is-current',i===active);buttons[i].setAttribute('aria-pressed',String(i===active));});schedule();}
  function updatePause(){pause.textContent=paused?'▶':'Ⅱ';pause.setAttribute('aria-label',paused?'تشغيل الشرائح تلقائياً':'إيقاف الشرائح مؤقتاً');pause.hidden=motion.matches;schedule();}
  pause.addEventListener('click',()=>{paused=!paused;updatePause();});
  gallery.addEventListener('mouseenter',()=>{hovered=true;schedule();});gallery.addEventListener('mouseleave',()=>{hovered=false;schedule();});
  const section=gallery.closest('section');section.addEventListener('focusin',()=>{focused=true;schedule();});section.addEventListener('focusout',event=>{if(!section.contains(event.relatedTarget)){focused=false;schedule();}});
  gallery.addEventListener('keydown',event=>{if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();show((active+(event.key==='ArrowLeft'?1:-1)+slides.length)%slides.length);}});
  gallery.addEventListener('touchstart',event=>{startX=event.changedTouches[0].clientX;clearTimeout(timer);},{passive:true});
  gallery.addEventListener('touchend',event=>{const delta=event.changedTouches[0].clientX-startX;if(startX!==null&&Math.abs(delta)>45)show((active+(delta<0?1:-1)+slides.length)%slides.length);else schedule();startX=null;},{passive:true});
  gallery.addEventListener('touchcancel',()=>{startX=null;schedule();},{passive:true});
  document.addEventListener('visibilitychange',schedule);motion.addEventListener('change',updatePause);
  show(0);updatePause();
});
