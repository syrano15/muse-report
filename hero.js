if(window.THREE)try{
const T=THREE,cv=document.getElementById('gl'),hero=document.getElementById('hero'),still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const R=new T.WebGLRenderer({canvas:cv,alpha:true,antialias:true});R.setPixelRatio(Math.min(devicePixelRatio,2));R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.15;
// 스튜디오 조명: 어두운 방에 밝은 판 몇 장을 세워 금속에 비치게 함
const room=new T.Scene();room.background=new T.Color(0x2a4bd0);
const pan=(c,k,x,y,z,w,h)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(k),side:2}));m.position.set(x,y,z);m.lookAt(0,0,0);room.add(m)};
pan(0xffffff,9,-5,5,4,2.2,7);pan(0xbfd6ff,5,6,2,3,1.4,8);pan(0xffffff,6,0,8,-2,8,1.6);pan(0x3f7bff,4,0,-6,3,9,3);pan(0x7fb0ff,3,-7,-1,-3,3,6);pan(0xffffff,3,2,1,9,1,5);
{const g=new T.SphereGeometry(12,32,24),c=[],q=g.attributes.position;for(let i=0;i<q.count;i++){const k=(q.getY(i)/12+1)/2,j=.5+.5*Math.sin(q.getX(i)*.55+q.getY(i)*.35);const e=j*j*j*k;c.push(.03+e*1.3,.07+e*1.7,.42+e*2.6)}g.setAttribute('color',new T.Float32BufferAttribute(c,3));room.add(new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:1})))}
const S=new T.Scene();{const l=new T.DirectionalLight(0xffffff,2.2);l.position.set(-4,5,7);S.add(l)}S.environment=new T.PMREMGenerator(R).fromScene(room,.015).texture;
const cam=new T.PerspectiveCamera(30,1,.1,50);cam.position.z=10.5;
const mat=(c,r)=>new T.MeshPhysicalMaterial({color:c,metalness:.95,roughness:r,clearcoat:1,clearcoatRoughness:.05,envMapIntensity:1.25});
const blue=mat(0x3f78ff,.2),pale=mat(0xa9c8ff,.12),deep=mat(0x1a3fd0,.16);
const ex=(s,d,m)=>{const g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelThickness:.09,bevelSize:.09,bevelSegments:10,curveSegments:40});g.translate(0,0,-d/2);return new T.Mesh(g,m)};
const bar=(x1,y1,x2,y2,r,m,z)=>{const a=new T.Vector3(x1,y1,z),b=new T.Vector3(x2,y2,z),o=new T.Mesh(new T.CapsuleGeometry(r,a.distanceTo(b),8,18),m);o.position.copy(a).add(b).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.clone().sub(a).normalize());return o};
const hole=(s,x,y,r)=>{const p=new T.Path();p.absarc(x,y,r,0,Math.PI*2,true);s.holes.push(p)};
const all=new T.Group();S.add(all);
const ringM=new T.Mesh(new T.TorusGeometry(.92,.1,28,110),pale);ringM.position.y=1.55;all.add(ringM);
// 가격표
const tag=new T.Group(),ts=new T.Shape();ts.moveTo(-.4,.2);ts.lineTo(.4,.2);ts.quadraticCurveTo(.55,.2,.64,.06);ts.lineTo(.98,-.5);ts.quadraticCurveTo(1.05,-.62,1.05,-.78);ts.lineTo(1.05,-2.5);ts.quadraticCurveTo(1.05,-2.8,.75,-2.8);ts.lineTo(-.75,-2.8);ts.quadraticCurveTo(-1.05,-2.8,-1.05,-2.5);ts.lineTo(-1.05,-.78);ts.quadraticCurveTo(-1.05,-.62,-.98,-.5);ts.lineTo(-.64,.06);ts.quadraticCurveTo(-.55,.2,-.4,.2);hole(ts,0,-.2,.21);
tag.add(ex(ts,.14,blue));
for(const z of[.2,-.2])[[-.56,-1.2,-.29,-2.12],[-.29,-2.12,0,-1.35],[0,-1.35,.29,-2.12],[.29,-2.12,.56,-1.2],[-.72,-1.52,.72,-1.52],[-.72,-1.78,.72,-1.78]].forEach(a=>tag.add(bar(...a,.058,pale,z)));
tag.position.set(-.5,.8,.12);all.add(tag);
// 손잡이가 집 모양인 열쇠
const key=new T.Group(),hs=new T.Shape();hs.moveTo(0,.34);hs.lineTo(.82,-.36);hs.lineTo(.64,-.42);hs.lineTo(.64,-1.16);hs.lineTo(-.64,-1.16);hs.lineTo(-.64,-.42);hs.lineTo(-.82,-.36);hs.closePath();hole(hs,0,-.14,.19);
const door=new T.Path();door.moveTo(-.18,-.98);door.lineTo(-.18,-.62);door.absarc(0,-.62,.18,Math.PI,0,true);door.lineTo(.18,-.98);door.closePath();hs.holes.push(door);
key.add(ex(hs,.13,pale));key.add(bar(0,-1.25,0,-2.95,.13,pale,0));
[[-2.2,.42],[-2.52,.3],[-2.84,.46]].forEach(a=>key.add(bar(.06,a[0],a[1],a[0],.085,pale,0)));
key.position.set(.62,.84,-.62);all.add(key);
const spin={v:0,a:0};hero.addEventListener('pointerdown',()=>{spin.v=still?0:.16});
const size=()=>{const w=hero.clientWidth,h=hero.clientHeight;R.setSize(w,h,false);cam.aspect=w/h;const wide=w>760;cam.position.z=wide?10.5:11.5;all.position.set(wide?Math.min(w/h,2.2)*1.05:.15,wide?.45:1.35,0);all.scale.setScalar(wide?1.08:.98);cam.updateProjectionMatrix();draw(performance.now())};
const draw=t=>{t/=1000;spin.a+=spin.v;spin.v*=.965;const k=still?0:1;all.rotation.y=-.32+Math.sin(t*.45)*.42*k+spin.a;all.rotation.x=.06+Math.sin(t*.6)*.05*k;ringM.rotation.y=.5+Math.sin(t*.5)*.12*k;tag.rotation.z=-.3+Math.sin(t*1.15)*.07*k;tag.rotation.y=Math.sin(t*.8)*.1*k;key.rotation.z=.36+Math.sin(t*1.15+.9)*.09*k;key.rotation.y=.12+Math.sin(t*.7+1)*.14*k;R.render(S,cam)};
const hro=new ResizeObserver(size);hro.observe(hero);size();cv.classList.add('on');
if(!still){const loop=t=>{if(window.heroOn())draw(t);requestAnimationFrame(loop)};requestAnimationFrame(loop)}
}catch(e){console.warn('3D 없이 표시',e)}
