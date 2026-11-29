// MENU-CORE02A1: geometry only; no DOM mutation, new menu or renderer.
// Coordinates use the approved original 1152×1536 PNG. Header is a crop,
// scaled uniformly, never stretched with the full viewport.
export const APPROVED_IMAGE=Object.freeze({
 width:1152,height:1536,headerHeight:260,bytes:106480,
 sha256:'04bb48bfce51a153a776363a55483e480b66370bc9d2b8f298a00dd699181ed7'
});
export function menuCore02Layout(width,height){
 if(!Number.isFinite(width)||!Number.isFinite(height)||width<240||height<160)return null;
 const a=APPROVED_IMAGE;
 // Cap the header at 30% of stage height where possible, but retain
 // full width on small portrait phones. Footer menus are outside stage.
 const w=Math.min(width,Math.max(Math.min(width,320),Math.floor(height*.30*a.width/a.headerHeight)));
 const s=w/a.width,h=a.headerHeight*s,x=(width-w)/2;
 const rect=(left,top,w,h)=>({left,top,width:w,height:h});
 const target=(cx,cy,sw,sh)=>{const tw=Math.max(44,sw*s),th=Math.max(44,sh*s);return rect(x+cx*s-tw/2,Math.max(0,Math.min(h-th,cy*s-th/2)),tw,th);};
 const margin=Math.max(8,Math.min(24,width*.025));
 // Keep the decorative frame outside the canvas; header and frame are
 // separate layout regions. No full-size image stretching.
 const frame=rect(margin,h,width-2*margin,height-h-margin);
 const canvas=rect(frame.left+margin,frame.top+margin,frame.width-2*margin,frame.height-2*margin);
 if(canvas.width<100||canvas.height<64)return null;
 return {header:rect(x,0,w,h),scale:s,frame,canvas,
  title:target(576,55,410,70),left:target(244,184,268,98),right:target(908,184,268,98),
  rabbit:rect(x+402*s,94*s,348*s,166*s),nose:target(576,204,44,32)};
}
