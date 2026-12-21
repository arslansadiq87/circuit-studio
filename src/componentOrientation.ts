export function rebaseXRotation(rotation:[number,number,number],baseDegrees:number):[number,number,number]{
 const [x,y,z]=rotation;
 if(y===0&&z===0){
  const relative=x-baseDegrees;
  return [((relative+180)%360+360)%360-180,0,0];
 }
 const [rx,ry,rz]=rotation.map(value=>value*Math.PI/360),sx=Math.sin(rx),cx=Math.cos(rx),sy=Math.sin(ry),cy=Math.cos(ry),sz=Math.sin(rz),cz=Math.cos(rz);
 let qx=sx*cy*cz+cx*sy*sz,qy=cx*sy*cz-sx*cy*sz,qz=cx*cy*sz+sx*sy*cz,qw=cx*cy*cz-sx*sy*sz;
 const halfBase=-baseDegrees*Math.PI/360,bx=Math.sin(halfBase),bw=Math.cos(halfBase);
 [qx,qy,qz,qw]=[qx*bw+qw*bx,qy*bw+qz*bx,qz*bw-qy*bx,qw*bw-qx*bx];
 const norm=Math.hypot(qx,qy,qz,qw);qx/=norm;qy/=norm;qz/=norm;qw/=norm;
 const m11=1-2*(qy*qy+qz*qz),m12=2*(qx*qy-qz*qw),m13=2*(qx*qz+qy*qw),m22=1-2*(qx*qx+qz*qz),m23=2*(qy*qz-qx*qw),m32=2*(qy*qz+qx*qw),m33=1-2*(qx*qx+qy*qy);
 const angleY=Math.asin(Math.max(-1,Math.min(1,m13))),gimbal=Math.abs(m13)>=.9999999;
 const angleX=gimbal?Math.atan2(m32,m22):Math.atan2(-m23,m33),angleZ=gimbal?0:Math.atan2(-m12,m11);
 return [angleX,angleY,angleZ].map(value=>value*180/Math.PI) as [number,number,number];
}
