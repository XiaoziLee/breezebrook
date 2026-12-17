// Use one profile for both geometry and neighbours. Radius varies with height.
// Each linear segment is a convex frustum, including the flared eave.
export function spire(o){
  const eave=o.f*2.23+.19,h=o.roof*o.r,outer=o.r+.26;
  const knots=Math.max(3,Math.ceil(Math.sqrt(outer/.22)));
  const ring=t=>outer*(1-t)*(.99-.17*t);
  const radii=Array.from({length:knots+1},(_,i)=>ring(i/knots));
  const radius=t=>{
    const i=Math.min(knots-1,Math.max(0,Math.floor(t*knots)));
    return radii[i]+(radii[i+1]-radii[i])*(t*knots-i);
  };
  function top(r){
    if(o.style)return eave+.55;
    let i=0;
    while(i+1<knots&&r<radii[i+1])i++;
    return eave+h*(i+Math.max(0,(radii[i]-r)/(radii[i]-radii[i+1])))/knots;
  }
  return {radius,top,eave,h,knots};
}
// Coordinates x,z are relative to the house origin (not a shared gable).
// The wall and eave stay separate so tiles can run under a projecting cornice.
export function towerSolids(o,x,z,base){
  const {eave,h,knots,radius}=spire(o);
  const n=Math.max(36,Math.ceil(26*Math.sqrt(o.r))),top=eave+base;
  const scale=Math.cos(Math.PI/n);
  const rings=Array.from({length:n},(_,k)=>{
    const a=2*Math.PI*k/n;return [Math.cos(a),Math.sin(a)];
  });
  function band(r,y,lo,high){
    const sides=rings.map(([a,b])=>({a,b,c:-a*x-b*z-r*scale,y:y*scale}));
    const clip=[...sides,{a:0,b:0,c:-high,y:1}];
    if(Number.isFinite(lo))clip.push({a:0,b:0,c:lo,y:-1});
    return {sides,clip};
  }
  const pieces=[band(o.r-.003,0,-Infinity,top)];
  if(o.style)pieces.push(band(o.r+.174,0,top,top+.08));
  else for(let k=0;k<knots;k++){
    const a=k/knots,b=(k+1)/knots,lo=top+a*h;
    const slope=(radius(a)-radius(b))/((b-a)*h);
    // Include the small downturned lip of the lowest course. Limit its
    // radial extension as well on steep and unusually shallow roofs.
    const lip=k===0?Math.min(.048,.045/slope):0;
    pieces.push(band(radius(a)+.012+lo*slope,slope,lo-lip,top+b*h));
  }
  return pieces;
}
