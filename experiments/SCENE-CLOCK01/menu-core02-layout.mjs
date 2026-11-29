// MENU-CORE02A1: geometry only; no DOM mutation, new menu or renderer.
// Header uses the approved original WebP crop, uniformly scaled.
export const APPROVED_IMAGE=Object.freeze({width:1152,height:1536,headerHeight:260,bytes:106480,sha256:'04bb48bfce51a153a776363a55483e480b66370bc9d2b8f298a00dd699181ed7'});
export function menuCore02Layout(width,height){
 if(!Number.isFinite(width)||!Number.isFinite(height)||width<240||height<158)return null;
 const a=APPROVED_IMAGE;
 const w=Math.min(width,Math.max(Math.min(width,320),Math.floor(height*.30*a.width/a.headerHeight)));
 const s=w/a.width,ih=a.headerHeight*s,x=(width-w)/2;
 const rect=(left,top,w,h)=>({left,top,width:w,height:h});
 const titleH=Math.max(44,70*s),noseH=Math.max(44,32*s),h=Math.max(ih,titleH+noseH),iy=(h-ih)/2;
 const sideW=Math.max(44,268*s),titleW=Math.max(44,Math.min(410*s,664*s-sideW-4));
 const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
 const target=(cx,cy,tw,th,lo=0,hi=h-th)=>rect(x+cx*s-tw/2,clamp(iy+cy*s-th/2,lo,hi),tw,th);
 const title=target(576,55,titleW,titleH,0,h-titleH-noseH);
 const nose=target(576,204,Math.max(44,44*s),noseH,title.top+title.height,h-noseH);
 // Use a whole CSS pixel border width: browsers round fractional border widths.
 // Reserve more usable canvas in short landscape stages without shrinking touch targets.
 const standardMargin=Math.round(Math.max(8,Math.min(24,width*.025,height*.035)));
 // At very short heights retain all 44px header targets and 64px of canvas.
 const margin=Math.max(2,Math.min(standardMargin,Math.floor((height-h-64)/3)));
 // Reserve a dedicated signature target beneath the rabbit, above the drawing frame.
 // On the shortest wide screens use the free upper-left corner instead.
 const signatureW=Math.min(152,width-16);
 const left=target(244,184,sideW,Math.max(44,98*s)),right=target(908,184,sideW,Math.max(44,98*s));
 const sideSpace=Math.floor(Math.min(left.left,title.left,x+402*s))-4;
 // Prefer existing free horizontal space in wide layouts, particularly 850x203.
 const separate=height-h>=114&&!(width>height*1.5&&sideSpace>=156);
 if(!separate&&sideSpace<112)return null;
 const signature=separate?rect((width-signatureW)/2,h,signatureW,44):rect(4,0,Math.min(signatureW,sideSpace-4),44);
 const headerHeight=h+(separate?44:0);
 const inset=Math.max(2,Math.min(margin,Math.floor((height-headerHeight-64)/3)));
 const frame=rect(inset,headerHeight,width-2*inset,height-headerHeight-inset);
 const canvas=rect(frame.left+inset,frame.top+inset,frame.width-2*inset,frame.height-2*inset);
 if(canvas.width<100||canvas.height<64)return null;
 return {header:rect(0,0,width,headerHeight),image:rect(x,iy,w,ih),scale:s,frame,canvas,title,left,right,signature,rabbit:rect(x+402*s,Math.max(title.top+title.height,iy+94*s),348*s,h-Math.max(title.top+title.height,iy+94*s)),nose};
}
