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
 // The signature belongs to the lower edge of the approved rabbit image.
 // It uses the existing frame inset, never a separate row or a second layout.
 const left=target(244,184,sideW,Math.max(44,98*s),44),right=target(908,184,sideW,Math.max(44,98*s),44);
 const structure=rect(right.left,0,right.width,44),views=rect(left.left,0,left.width,44);
 const frame=rect(margin,h,width-2*margin,height-h-margin);
 const canvas=rect(frame.left+margin,frame.top+margin,frame.width-2*margin,frame.height-2*margin);
 // Center exactly under the rabbit. Keep the link below the full nose target.
 // The lower edge may extend into the existing frame margin, but never into XYZ.
 const signatureW=Math.min(152,Math.floor(Math.min(2*(width/2-left.left-left.width),2*(right.left-width/2))));
 const signatureTop=Math.max(nose.top+nose.height,Math.min(iy+248*s-12,canvas.top-24));
 const signature=rect((width-signatureW)/2,signatureTop,signatureW,Math.min(24,canvas.top-signatureTop));
 if(canvas.width<100||canvas.height<64)return null;
 // The rabbit's decorative hit region ends where the independent signature begins.
 // Keep the entire owner-key nose target and the original frame untouched.
 const rabbitTop=Math.max(title.top+title.height,iy+94*s);
 const rabbit=rect(x+402*s,rabbitTop,348*s,Math.max(0,Math.min(h,signature.top)-rabbitTop));
 return {header:rect(0,0,width,h),image:rect(x,iy,w,ih),scale:s,frame,canvas,title,left,right,structure,views,signature,rabbit,nose};
}
