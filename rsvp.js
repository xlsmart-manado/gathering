(() => {
  'use strict';
  const cfg=window.GATHERING||{};
  const $=id=>document.getElementById(id);
  const form=$('rsvp-form'), submit=$('rsvp-submit'), refresh=$('refresh-guests');
  const status=$('form-status'), conn=$('connection-status'), listStatus=$('guest-status');
  const list=$('guest-list'), search=$('guest-search');
  const api=String(cfg.rsvpApiUrl||'').trim();
  let endpoint='',local=false;
  if(api){
    try{const u=new URL(api);if(u.protocol==='https:'&&u.hostname==='script.google.com'&&/\/macros\/s\/[A-Za-z0-9_-]+\/exec\/?$/.test(u.pathname)) endpoint=u.href;}catch{}
  }else if(cfg.localTestMode && ['localhost','127.0.0.1','[::1]'].includes(location.hostname)){
    endpoint=new URL('local-api.php',location.href).href;local=true;
  }
  let guests=[],loading=false,submitting=false,haveList=false;
  const normalize=v=>v.trim().replace(/\s+/gu,' ').normalize('NFC');
  const validName=v=>v.length>=2&&v.length<=100&&/^\p{L}[\p{L}\p{M}\p{N} .,’'()\-]*$/u.test(v)&&/\p{L}/u.test(v.slice(1));
  const feedback=(message,type='')=>{status.textContent=message;status.className='form-status '+type;};
  const showListStatus=(message,type='')=>{listStatus.textContent=message;listStatus.className='guest-status '+type;};
  function render(){
    const query=normalize(search.value).toLocaleLowerCase('id-ID');
    const names=guests.filter(x=>x.toLocaleLowerCase('id-ID').includes(query));
    list.replaceChildren();
    for(const name of names){
      const li=document.createElement('li'),avatar=document.createElement('span'),text=document.createElement('span'),badge=document.createElement('span');
      avatar.className='initial';avatar.setAttribute('aria-hidden','true');avatar.textContent=name.split(' ').slice(0,2).map(s=>Array.from(s)[0]||'').join('').toLocaleUpperCase('id-ID');
      text.className='guest-name';text.textContent=name;
      badge.className='attending';badge.textContent='Hadir';
      li.append(avatar,text,badge);list.append(li);
    }
    $('guest-count').textContent=String(guests.length);
    search.disabled=false;
    showListStatus(!guests.length?'Belum ada peserta yang mendaftar.':!names.length?'Nama tidak ditemukan.':query?'Menampilkan '+names.length+' dari '+guests.length+' peserta.':'');
  }
  async function request(method,body){
    const u=new URL(endpoint);
    if(method==='GET')u.searchParams.set('_t',String(Date.now()));
    const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),18000);
    try{
      const options={method,signal:controller.signal,redirect:'follow',credentials:'omit'};
      if(method==='POST'){options.headers={'Content-Type':'text/plain;charset=utf-8'};options.body=JSON.stringify(body);}
      const response=await fetch(u.href,options);
      if(!response.ok)throw Error('HTTP '+response.status);
      const data=await response.json();
      if(!data||typeof data.ok!=='boolean')throw Error('Respons server tidak valid.');
      return data;
    }finally{clearTimeout(timeout);}
  }
  function applyList(data){
    if(!Array.isArray(data.guests)||!data.guests.every(x=>typeof x==='string'))throw Error('Daftar peserta tidak valid.');
    guests=data.guests;haveList=true;render();
  }
  async function loadList(manual=false){
    if(!endpoint||loading||submitting)return;
    loading=true;refresh.disabled=true;
    if(!haveList||manual)showListStatus('Memuat daftar peserta...');
    try{
      const data=await request('GET');
      if(!data.ok)throw Error(data.message||'Layanan belum tersedia.');
      applyList(data);
      conn.textContent=local?'Mode uji lokal • Data tersimpan di komputer XAMPP, belum terhubung ke Google Sheets.':'Terhubung • Data tersimpan di Google Sheets.';
      submit.disabled=false;
    }catch(e){
      submit.disabled=!haveList;
      showListStatus(haveList?'Daftar terakhir ditampilkan. Gagal memuat pembaruan.':'Daftar peserta belum dapat dimuat. Periksa koneksi dan konfigurasi RSVP.','error');
      conn.textContent=local?'Mode uji lokal • Pastikan Apache XAMPP dengan PHP berjalan.':'Koneksi Google Sheets gagal. Periksa URL /exec dan izin deployment.';
    }finally{loading=false;refresh.disabled=false;}
  }
  search.addEventListener('input',render);
  refresh.addEventListener('click',()=>loadList(true));
  form.addEventListener('submit',async e=>{
    e.preventDefault();
    if(!endpoint||submitting)return;
    const name=normalize($('guest-name').value);
    if(!validName(name)){feedback('Masukkan nama yang valid (2–100 karakter, diawali huruf).','error');$('guest-name').focus();return;}
    // Wait for an in-flight list refresh before registering, to avoid replacing newer data.
    if(loading){feedback('Daftar sedang diperbarui, coba lagi sebentar.');return;}
    submitting=true;submit.disabled=true;refresh.disabled=true;submit.textContent='Menyimpan...';feedback('Mengirim konfirmasi...');
    try{
      const data=await request('POST',{name});
      if(!data.ok){feedback(data.message||'Konfirmasi belum berhasil.','error');return;}
      if(Array.isArray(data.guests))applyList(data);
      if(data.duplicate){feedback('Nama tersebut sudah terdaftar pada daftar hadir.','success');}
      else{feedback('Terima kasih! Nama Anda sudah tersimpan dalam daftar hadir.','success');}
      form.reset();
    }catch(e){
      feedback('Konfirmasi belum dapat dipastikan. Muat ulang daftar sebelum mencoba kembali.','error');
    }finally{
      submitting=false;submit.disabled=false;refresh.disabled=false;submit.textContent='Saya Akan Hadir';loadList();
    }
  });
  submit.disabled=true;
  if(!endpoint){
    refresh.disabled=true;
    conn.textContent=api?'URL Apps Script tidak valid. Gunakan URL HTTPS Web App yang berakhir /exec.':'Pendaftaran belum dibuka. Panitia belum menghubungkan Google Sheets.';
    showListStatus('Daftar hadir belum tersedia.');
    return;
  }
  loadList();setInterval(()=>{if(!document.hidden)loadList();},30000);
})();
