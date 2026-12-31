/* Animate the logo. Firefox and "reduce motion" keep the plain picture. */
(function(){
 if(document.documentElement.classList.contains('is-firefox')||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const Q_GEAR='./assets/logo_q_gear.png';
 /* [type, centre x, centre y, radius (logo pixels), seconds per turn or twinkle delay, turn] */
 const PARTS=[
  ['gear',172,432,33.2,24,'360deg'],
  ['gear',741,431,41,24,'-360deg',Q_GEAR],
  ['gear',770,312,34.3,24,'360deg'],
  ['gear',865,258.5,15.5,12,'-360deg'],
  ['dial',640,254.5,68.5],
  ['spark',550,163,15,0],['spark',714.5,155.8,12,.8],['spark',744,178.8,14,1.6],['spark',456.5,224.5,12,2.3]
 ];
 /* [left, top, width, height (logo pixels), picture, outline] for the pieces that are not round */
 const SHAPES={key:[465,176,67,192,'./assets/logo_key.png','./assets/logo_key_outline.png'],
  lens:[745,182,130,136,'./assets/logo_lens.png','./assets/logo_lens_outline.png']};
 const X=94,Y=92,W=1092,H=517;
 function build(box,img,n){
  const src=img.getAttribute('src'),id='logoHoles'+n;
  const holes=PARTS.map(p=>'<circle cx="'+p[1]+'" cy="'+p[2]+'" r="'+(p[3]-(p[0]==='dial'?.6:0))+'" fill="#000"/>').join('')
   +Object.values(SHAPES).map(([x,y,w,h,,hole])=>'<image href="'+hole+'" x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'"/>').join('');
  let html='<svg class="logo-base" viewBox="'+[X,Y,W,H].join(' ')+'" aria-hidden="true"><mask id="'+id+'" maskUnits="userSpaceOnUse" x="0" y="0" width="1280" height="720"><rect width="1280" height="720" fill="#fff"/>'+holes+'</mask><image href="'+src+'" width="1280" height="720" mask="url(#'+id+')"/></svg>';
  PARTS.forEach(([type,cx,cy,r,t,turn,sprite])=>{
   const d=2*r;
   const inner=sprite?'<img alt="" src="'+sprite+'" style="left:0;top:0;width:100%">'
    :'<img alt="" src="'+src+'" style="width:'+(128000/d)+'%;left:'+(-(cx-r)/d*100)+'%;top:'+(-(cy-r)/d*100)+'%">';
   html+='<span class="logo-part logo-'+type+'" aria-hidden="true" style="left:'+((cx-r-X)/W*100)+'%;top:'+((cy-r-Y)/H*100)+'%;width:'+(d/W*100)+'%;--t:'+(t||0)+'s;--turn:'+(turn||'0deg')+'">'+inner+'</span>';
  });
  Object.entries(SHAPES).forEach(([name,[x,y,w,h,pic]])=>{
   html+='<span class="logo-shape logo-'+name+'" aria-hidden="true" style="left:'+((x-X)/W*100)+'%;top:'+((y-Y)/H*100)+'%;width:'+(w/W*100)+'%"><img alt="" src="'+pic+'"></span>';
  });
  /* the tail of the Q stays still, on top of its gear */
  html+='<img class="logo-tail" alt="" src="'+src+'" style="width:'+(128000/W)+'%;left:'+(-X/W*100)+'%;top:'+(-Y/H*100)+'%;clip-path:polygon(58.125% 64.722%,58.516% 63.889%,59.141% 63.333%,59.922% 63.333%,61.016% 63.889%,61.875% 64.722%,61.875% 68.333%,58.125% 68.333%)">';
  /* glint: a band of light that only shows on the lettering */
  /* drawn in SVG, not with CSS mask-image, so that it also works when the page is opened as a local file */
  const g='logoGlint'+n;
  html+='<svg class="logo-glint" viewBox="'+[X,Y,W,H].join(' ')+'" aria-hidden="true"><linearGradient id="'+g+'g" gradientUnits="userSpaceOnUse" x1="560" y1="398" x2="720" y2="468"><stop offset="0" stop-color="#fffce6" stop-opacity="0"/><stop offset=".5" stop-color="#fffce6" stop-opacity=".9"/><stop offset="1" stop-color="#fffce6" stop-opacity="0"/></linearGradient><mask id="'+g+'m" style="mask-type:alpha" maskUnits="userSpaceOnUse" x="0" y="356" width="1280" height="155"><image href="'+src+'" width="1280" height="720"/></mask><g mask="url(#'+g+'m)"><rect x="440" y="356" width="400" height="155" fill="url(#'+g+'g)"/></g></svg>';
  box.setAttribute('role','img');box.setAttribute('aria-label',img.alt);
  box.innerHTML=html;box.classList.add('animated');
 }
 document.querySelectorAll('.logo-crop').forEach((box,n)=>{
  const img=box.querySelector('img');
  if(img.complete&&img.naturalWidth)build(box,img,n);
  else img.addEventListener('load',()=>build(box,img,n),{once:true});
 });
})();
