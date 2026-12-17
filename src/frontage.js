// A bay occupies a real, unblocked stretch of wall. All fittings are
// measured from that stretch, so an extra doorway can split a shop in two.
export function frontage(b,{part,box,soft,glass,flowerBox,c,board,slat}){
  const pair=[-1,1];
  const wood=0x68412f,cream=0xffe6b5;
  function beam(x1,y1,x2,y2,z,w,tone=wood){
    box(tone,(x1+x2)/2,(y1+y2)/2,z,w,Math.hypot(x1-x2,y1-y2),.089,0,0,-Math.atan2(x2-x1,y2-y1));
  }
  function window(x,w,y,h,cols,rails,trim=cream,z=.07){
    soft(c.dark,x,y,z,w+.161,h+.16,.133);
    glass(x,y,z+.077,w,h,.023);
    for(let i=0;i<=cols;i++)box(trim,x+w*(i/cols-.5),y,z+.098,i>0&&i<cols?.037:.064,h+.04,.049);
    for(let j=0;j<=rails;j++)box(trim,x,y+h*(j/rails-.5),z+.099,w+.071,j>0&&j<rails?.038:.058,.05);
    soft(c.stone,x,y-h/2-.083,z+.05,w+.27,.106,.268);
  }
  function balcony(x,w,fancy){
    const span=w/2+.09;
    soft(c.dark,x,.274,.342,w+.31,.148,.753);
    soft(c.toast,x,.365,.399,w+.36,.062,.814);
    for(const sign of pair){
      const px=x+sign*span;
      soft(wood,px,.729,.755,.096,.86,.099);
      soft(c.toast,px,1.008,.397,.073,.077,.72);
      for(let i=1;i<=3;i++)box(wood,px,.67,.75-i*.188,.049,.596,.049);
      soft(wood,px-sign*.101,.017,.271,.114,.697,.129,.81);
      part('pot',cream,px,1.179,.755,.124,.075,.124);
    }
    const n=Math.ceil((w+.1)/.142);
    for(let i=1;i<n;i++)box(fancy?board:wood,x+span*(2*i/n-1),.697,.75,.052,.601,.052);
    for(const y of [.48,.968])box(wood,x,y,.753,w+.26,.067,.076);
    soft(c.toast,x,1.03,.756,w+.32,.077,.106);
  }
  function arch(x,w,flowers,key){
    const r=w/2,y=1.503;
    part('disk',c.dark,x,y,.073,w+.115,w+.115,.099);
    part('disk',0x527079,x,y,.14,w,w,.037);
    for(let i=-2;i<=2;i++){
      const t=i*Math.PI/5;
      box(c.sand,x+.5*r*Math.sin(t),y+.5*r*Math.cos(t),.177,.031,r,.05,0,0,-t);
    }
    for(let j=-4;j<=4;j++){
      const a=j*Math.PI/9;
      part('voussoir',j===0?cream:c.stone,x+(r+.081)*Math.sin(a),y+(r+.081)*Math.cos(a),.094,
        (r+.079)*.335,j===0?.199:.153,j===0?.242:.197,0,0,-a);
    }
    window(x,w,1.065,.871,w>.83?3:2,2,c.sand,.095);
    for(const f of pair){
      soft(c.sand,x+f*(r+.08),1.076,.083,.149,.903,.172);
      soft(cream,x+f*(r+.079),1.499,.095,.236,.088,.209);
    }
    if(flowers)flowerBox(x,.547,w+.31,key);
  }
  function awning(x,width){
    const n=Math.max(5,2*Math.round(width/.48)+1),r=width/n;
    const tint=[0xa73d2a,0x284f78,0x21695b,0xb9651e,0x733e4b][b.c];
    soft(wood,x,2.152,.096,width+.08,.104,.211);
    for(const s of pair)box(wood,x+s*(width/2-.066),1.721,.424,.055,.063,.86,-.518);
    for(let i=0;i<n;i++){
      const x0=x-width/2+(i+.5)*r,t=i%2?cream:tint;
      box(t,x0,2.005,.478,r+.001,.048,.953,.367);
      box(t,x0,1.773,.918,r,.133,.046);
      part('disk',t,x0,1.721,.916,r,.185,.05);
    }
    soft(c.dark,x,.593,.191,width,.101,.454);
    soft(c.toast,x,.637,.218,width+.056,.055,.441);
    for(let i=0;i<Math.floor(width/.197)-1;i++){
      const u=x-width*.5+.19+i*.193;
      const v=[.13,.18,.229,.151][i%4];
      part('pot',[0xa05532,0xd89350,0x577980,0x88964d][i%4],u,.66+v/2,.286,.154,v,.16);
      part('pot',0xeaca85,u,.664+v,.286,.13,.04,.133);
    }
  }
  function draw({a,end,level,face,key,deep}){
    const free=end-a,style=b.front;
    const shop=style===3&&!level&&face===0;
    const pitch=shop?3.3:style===1?1.85:style===2?1.33:style===4?2.44:1.69;
    const count=Math.max(1,Math.min(Math.floor(free/1.04),Math.floor((free+.29)/(pitch*(b.spacing||1))))),step=free/count;
    for(let i=0;i<count;i++){
      const x=a+(i+.5)*step;
      const planter=b.planter!==0&&(face===0||(i+face+level+b.id)%4===0);
      const canProject=deep(x,(step-.13)*.5);
      const width=Math.min(step-.37,1.02);
      if(style===1){
        const w=Math.min(step*.56,1.14);
        window(x,w,1.345,1.073,w>.88?3:2,3,c.sand);
        soft(wood,x,1.995,.078,w+.341,.158,.174);
        for(const s of pair){
          const side=x+s*(step/2-.063);
          soft(wood,side,1.24,.057,.107,2.367,.112);
          beam(side,1.892,side-s*step*.23,2.339,.071,.078);
          if(step>1.41)beam(side,.648,side-s*step*.216,.196,.066,.086);
        }
        box(wood,x,.696,.074,step,.096,.126);
        if(planter&&canProject)flowerBox(x,.67,w+.17,key+i);
      }else if(style===2){
        arch(x,Math.min(width,.985),planter&&canProject,key+i);
      }else if(shop){
        const w=Math.min(step-.28,2.8);
        window(x,w,1.252,1.257,Math.max(2,Math.round(w/.39)),2,board,.102);
        for(const s of pair)soft(board,x+s*(w/2+.088),1.167,.079,.123,2.083,.185);
        if(canProject&&w>.88)awning(x,w+.225);
      }else if(style===4&&level===0){
        const w=Math.min(1.524,step-.46);
        const z=canProject?.288:.078;
        soft(wood,x,1.198,z/2,w+.203,1.472,z+.043);
        window(x,w,1.262,1.187,w>1.12?4:2,3,cream,z);
        soft(c.dark,x,2.01,.174,w+.45,.142,.561,.165);
        for(let k=-2;k<=2;k++)box(board,x+k*(w+.391)/5,2.105,.196,(w+.391)/5-.008,.096,.61,.16);
        if(planter&&canProject)flowerBox(x,.575,w+.183,key+i);
      }else{
        const w=Math.min(step-.47,style===4?1.458:1.03);
        const gallery=canProject&&level&&face===0&&step>1.175;
        window(x,w,gallery?1.154:1.315,gallery?1.61:1.137,w>1.08?3:2,3,style===3?cream:c.sand);
        soft(board,x,2.034,.101,w+.365,.133,.193);
        if(gallery)balcony(x,w,style===3);
        else if(planter&&canProject)flowerBox(x,.663,w+.19,key+i);
      }
    }
    return count;
  }
  return {draw,beam};
}
