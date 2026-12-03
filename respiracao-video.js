(() => {
 const video = document.querySelector('.breathing-video-previews video');
 const button = document.querySelector('.practice-play');
 const parts = ["media/respiracao-pratica-00.bin", "media/respiracao-pratica-01.bin", "media/respiracao-pratica-02.bin", "media/respiracao-pratica-03.bin", "media/respiracao-pratica-04.bin", "media/respiracao-pratica-05.bin", "media/respiracao-pratica-06.bin", "media/respiracao-pratica-07.bin", "media/respiracao-pratica-08.bin", "media/respiracao-pratica-09.bin", "media/respiracao-pratica-10.bin", "media/respiracao-pratica-11.bin", "media/respiracao-pratica-12.bin", "media/respiracao-pratica-13.bin"];
 let ready = false;
 button.addEventListener('click', async () => {
  if(button.disabled) return;
  button.disabled = true;
  button.classList.add('loading');
  try {
   if(!ready) {
    const buffers = [];
    for(let i=0;i<parts.length;i+=3) {
     const batch=await Promise.all(parts.slice(i,i+3).map(async url=>{
      const response=await fetch(url);
      if(!response.ok) throw new Error('Video unavailable');
      return response.arrayBuffer();
     }));
     buffers.push(...batch);
    }
    video.src=URL.createObjectURL(new Blob(buffers,{type:'video/mp4'}));
    ready=true;
   }
   await video.play();
   button.hidden=true;
  } catch(error) {
   button.disabled=false;
   button.classList.remove('loading');
   let message=document.querySelector('.practice-error');
   if(!message){message=document.createElement('p');message.className='practice-error';message.setAttribute('role','status');button.insertAdjacentElement('afterend',message);}
   message.textContent='Não foi possível carregar o vídeo. Confira sua conexão e tente novamente.';
  }
 });
})();
