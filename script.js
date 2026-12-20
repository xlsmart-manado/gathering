(() => {
  'use strict';
  const cfg = window.GATHERING || {};
  const $ = (id) => document.getElementById(id);
  const val = (x) => typeof x === 'string' ? x.trim() : '';
  const safeURL = (x) => { try {const u = new URL(x); return u.protocol === 'https:' ? u.href : '';} catch {return '';} };
  const setValue = (id, value) => {
    if (!value) return;
    $(id).textContent = value;
    $(id).classList.remove('empty');
  };
  document.querySelectorAll('[data-config]').forEach(el => {if(val(cfg[el.dataset.config]))el.textContent = val(cfg[el.dataset.config]);});
  if (val(cfg.eventName)) document.title = cfg.eventName;

  const date = val(cfg.eventDate) ? new Date(cfg.eventDate) : null;
  if (date && !Number.isNaN(date.getTime())) {
    setValue('event-date', new Intl.DateTimeFormat('id-ID',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'Asia/Makassar'}).format(date));
    const time = new Intl.DateTimeFormat('id-ID',{hour:'2-digit',minute:'2-digit',hour12:false,timeZone:'Asia/Makassar'}).format(date);
    setValue('event-time',time.replace(':','.')+' WITA');
    const count = () => {
      const n = Math.max(0, Math.floor((date.getTime()-Date.now())/1000));
      const values = {days:Math.floor(n/86400),hours:Math.floor(n%86400/3600),minutes:Math.floor(n%3600/60),seconds:n%60};
      Object.entries(values).forEach(([id,v])=>$(id).textContent=String(v).padStart(2,'0'));
      $('countdown-status').textContent = n === 0 ? 'Waktu gathering telah tiba.' : 'Sampai bertemu dan berkumpul bersama!';
    };
    count(); setInterval(count,1000);
  }

  setValue('event-venue', val(cfg.venue));
  if (val(cfg.venueAddress)) {$('event-address').textContent=val(cfg.venueAddress); $('event-address').hidden=false;}
  const query = [val(cfg.venue),val(cfg.venueAddress)].filter(Boolean).join(', ');
  const maps = safeURL(val(cfg.mapsUrl)) || (query ? 'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(query) : '');
  if (maps) {$('maps-link').href=maps; $('maps-link').hidden=false;}

  const music=val(cfg.musicUrl);
  if(music) {
    const audio=$('music'); audio.src=music; const button=$('music-toggle');button.hidden=false;
    button.addEventListener('click',async()=>{
      if(audio.paused){try{await audio.play();button.setAttribute('aria-pressed','true');button.querySelector('span').textContent='Jeda musik';}catch{button.querySelector('span').textContent='Musik tidak tersedia';}}
      else{audio.pause();button.setAttribute('aria-pressed','false');button.querySelector('span').textContent='Putar musik';}
    });
  }
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const observer = new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('visible');observer.unobserve(entry.target);}}),{threshold:0.1});
    document.documentElement.classList.add('js');
    document.querySelectorAll('.reveal').forEach(el=>observer.observe(el));
  }
})();
