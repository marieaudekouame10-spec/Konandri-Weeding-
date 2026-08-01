// app.js — minimal, progressive enhancements
// - Reveal sections when user taps Enter
// - Lazy-load images declared with data-src
// - Remember if user already entered (localStorage)

(function(){
  const enterBtn = document.getElementById('enterBtn');
  const sections = document.getElementById('sections');
  const IMG_SELECTOR = 'img[data-src]';

  function lazyLoadImages(scope){
    const imgs = (scope||document).querySelectorAll(IMG_SELECTOR);
    imgs.forEach(img=>{
      const src = img.getAttribute('data-src');
      if(!src) return;
      // basic low-bandwidth-friendly behavior: only assign src when needed
      img.src = src;
      img.removeAttribute('data-src');
    });
  }

  function revealSections(){
    sections.classList.remove('hidden');
    enterBtn.setAttribute('aria-expanded','true');
    // load images when sections revealed (hero thumbs)
    lazyLoadImages(document.querySelector('.thumbs'));
    // store preference for simple UX on revisit
    try{ localStorage.setItem('ma_entered','1'); }catch(e){}
    // smooth scroll to sections on small screens
    sections.scrollIntoView({behavior:'smooth',block:'start'});
  }

  enterBtn.addEventListener('click', function(){
    revealSections();
  });

  // If already entered before, reveal immediately
  try{
    if(localStorage.getItem('ma_entered')){
      revealSections();
    }
  }catch(e){}

  // Progressive enhancement: if IntersectionObserver available, lazy-load section images when in view
  if('IntersectionObserver' in window){
    const io = new IntersectionObserver((entries,observer)=>{
      entries.forEach(entry=>{
        if(entry.isIntersecting){
          lazyLoadImages(entry.target);
          observer.unobserve(entry.target);
        }
      });
    },{rootMargin:'200px'});
    const thumbs = document.querySelector('.thumbs');
    if(thumbs) io.observe(thumbs);
  }
})();
