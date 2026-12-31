// Build the little white hare's animation atlas. Offline orthographic renderer,
// surface-space materials, directional fur and articulated 3-D poses.
// In this directory: g++ -std=c++17 -O3 sequence.cpp -o render -l:libwebp.so.7 && ./render
// Copy hare-*.webp to ../../docs/assets and sync the pose index in ../../docs/woodland.js with clips.js.
#include <cmath>
#include <cstdint>
#include <vector>
#include <algorithm>
#include <string>
#include <cstdio>
using namespace std;
extern "C" size_t WebPEncodeRGBA(const uint8_t*,int,int,int,float,uint8_t**);
extern "C" void WebPFree(void*);
using Byte=unsigned char;
constexpr double pi=M_PI,D=pi/180;
double sat(double t){return clamp(t,0.,1.);}
double smooth(double t){t=sat(t);return t*t*(3-2*t);}
double S(double a,double b,double t){return smooth((t-a)/(b-a));}
double mix(double a,double b,double t){return a+(b-a)*t;}
double bell(double t,double mid,double len){return max(0.,1-abs(t-mid)/len);}
double pulse(double t,double a,double b,double c,double d){return S(a,b,t)-S(c,d,t);}
struct V{
 double x=0,y=0,z=0;
 V operator+(const V&v)const{return {x+v.x,y+v.y,z+v.z};}
 V operator-(const V&v)const{return {x-v.x,y-v.y,z-v.z};}
 V operator*(double t)const{return {x*t,y*t,z*t};}
 V operator/(double t)const{return *this*(1/t);}
 V mul(V b)const{return {x*b.x,y*b.y,z*b.z};}
 double dot(V v)const{return x*v.x+y*v.y+z*v.z;}
 double len()const{return sqrt(dot(*this));}
 V unit()const{return *this/max(.000001,len());}
 V cross(V b)const{return {y*b.z-z*b.y,z*b.x-x*b.z,x*b.y-y*b.x};}
};
V blend(V a,V b,double t){return a+(b-a)*t;}
struct M{
 V u{1,0,0},v{0,1,0},w{0,0,1};
 V operator*(V a)const{return u*a.x+v*a.y+w*a.z;}
 M operator*(M b)const{return {*this*b.u,*this*b.v,*this*b.w};}
 V inv(V a)const{return {u.dot(a),v.dot(a),w.dot(a)};}
};
M pitch(double a){a*=D;return {{1,0,0},{0,cos(a),sin(a)},{0,-sin(a),cos(a)}};}
M yaw(double a){a*=D;return {{cos(a),0,-sin(a)},{0,1,0},{sin(a),0,cos(a)}};}
M roll(double a){a*=D;return {{cos(a),sin(a),0},{-sin(a),cos(a),0},{0,0,1}};}
static unsigned rng=71309;
double rand01(){rng^=rng<<13;rng^=rng>>17;rng^=rng<<5;return double(rng)/4294967296.;}
constexpr int B=224,AA=2,N=B*AA,foot=204;
constexpr double sizeUnit=1.48;
struct Sample{
 float z=-5000;
 V rgb{};
 float fur=0,dx=0,dy=0;
};
Sample px[N*N],result[N*N];
enum Surface{COAT,FLUFF,PINK,NOSE,EYE,STAR,SMILE,EAR,SCARF,STRIPE,SHOE,SILVER};
V key=V{-.56,.84,.69}.unit(),back=V{.83,.41,-.49}.unit();
void ball(V pos,V rad,Surface material=COAT,M axes=M{}){
 const M view=pitch(7);
 pos=view*pos;axes=view*axes;
 const V d{1/rad.x,1/rad.y,1/rad.z};
 const V ray=axes.inv({0,0,1}).mul(d);
 const double a=ray.dot(ray),ss=sizeUnit*AA;
 auto project=[&](V axis){return axes.inv(axis).mul(rad).len()+.1;};
 const double rx=project({1,0,0}),ry=project({0,1,0});
 int x1=max(0,int(N*.5+(pos.x-rx)*ss)),x2=min(N,int(N*.5+(pos.x+rx)*ss+1));
 int y1=max(0,int(foot*AA-(pos.y+ry)*ss)),y2=min(N,int(foot*AA-(pos.y-ry)*ss+1));
 for(int j=y1;j<y2;j++)for(int i=x1;i<x2;i++){
   V o=axes.inv({(i+.5-N*.5)/ss-pos.x,(foot*AA-j-.5)/ss-pos.y,0}).mul(d);
   double b=o.dot(ray),disc=b*b-a*(o.dot(o)-1);
   if(disc<=0)continue;
   const double offset=(-b+sqrt(disc))/a,z=pos.z+offset;
   Sample &p=px[j*N+i]; if(z<=p.z)continue;
   V uv=o+ray*offset;
   V n=(axes*(uv.mul(d))).unit();
   double light=max(0.,n.dot(key)),rim=pow(1-max(0.,n.z),3);
   double warm=pow(max(0.,n.dot(back)),1.6);
   double ao=.74+.26*S(-.3,18,(foot*AA-j)/ss);
   double tones=clamp(.24+.54*light+.19*n.y+.09*n.z,0.,1.);
   V col=blend({83,114,175},{255,253,248},tones);
   col=col+V{116,81,39}*warm+V{68,79,72}*rim;
   double fur=0;
   switch(material){
    case COAT:case FLUFF:case EAR:
      fur=material==FLUFF?2.36:(material==EAR?.96:1.55);
      if(material==EAR && uv.z>.04){
        double r=uv.x*uv.x*1.77+pow((uv.y-.012)*1.25,2);
        V rose=blend({181,77,104},{255,178,177},sat(.6+.42*uv.y-.28*uv.x));
        col=blend(col,rose,(1-S(.71,1.,r))*S(.05,.4,uv.z));
        if(r<.85)fur=.24;
      }
      break;
    case PINK:col=blend({147,86,129},{255,169,179},tones);break;
    case NOSE:col=blend({103,48,80},{255,134,145},tones);break;
    case SMILE:col={54,24,52};break;
    case EYE:{
       double gloss=pow(max(0.,n.dot(V{-.39,.59,.706}.unit())),45);
       double iris=S(.46,.93,sqrt(uv.x*uv.x+uv.y*uv.y));
       col=V{12,13,35}+V{83,39,11}*iris*sat(.28-.77*uv.y)
             +V{131,175,223}*gloss+V{50,82,110}*pow(max(0.,n.y),5);
       break;
    }
    case STAR:col={277,284,289};break;
    case SCARF:case STRIPE:{
      const double s=sin(atan2(uv.x,uv.z)*68+1.6*sin(uv.y*11));
      col=material==SCARF?blend({117,6,46},{255,58,51},tones+warm*.8):blend({255,174,90},col,.72);
      col=col*(.96+.06*s+.028*sin(uv.y*21));fur=.43;break;
    }
    case SHOE:col=blend({126,80,112},{242,176,175},tones);break;
    case SILVER:col=V{202,215,253};break;
   }
   V hair=V{n.x-.14*uv.x,n.y-.59,.0}.unit();
   p={float(z),col*ao,float(fur),float(hair.x),float(-hair.y)};
 }
}
void limb(V a,V b,double r,Surface m=COAT,double cap=.5,double aspect=1){
 V ax=(b-a).unit(),other=(abs(ax.x)>.97?V{0,0,1}:V{1,0,0});
 V z=other.cross(ax).unit(),x=ax.cross(z);
 ball((a+b)*.5,{r,(a-b).len()*.5+cap*r,r*aspect},m,{x,ax,z});
}
void saveWebp(const string& path,int w,int h,Byte* src,int quality=87){
 Byte* output=nullptr;
 auto len=WebPEncodeRGBA(src,w,h,4*w,quality,&output);
 FILE* f=fopen(path.c_str(),"wb");if(!f)exit(4);fwrite(output,1,len,f);fclose(f);WebPFree(output);
}
void resolve(Byte* dest,int stride){
 rng=98171;
 // Occlusion in the folds of the fur, followed by short directional guard hairs.
 static double dx[16],dy[16];
 for(int k=0;k<16;k++){double a=2.4*k,r=(1.15+(k%4)*1.55)*sizeUnit*AA;dx[k]=round(cos(a)*r);dy[k]=round(sin(a)*r);}
 for(int y=0;y<N;y++)for(int x=0;x<N;x++){
   auto &p=px[y*N+x];if(p.z<-300)continue;
   double occ=0;
   for(int k=0;k<16;k++){
      int i=x+int(dx[k]),j=y+int(dy[k]);if(unsigned(i)>=N||unsigned(j)>=N)continue;
      double diff=px[j*N+i].z-p.z;
      if(diff>1)occ+=min((diff-1)*.3,1.)*max(0.,1-diff/36.);
   }
   double f=max(0.,1-occ*.058);
   if(p.fur>0)f*=.94+rand01()*.124;
   p.rgb=p.rgb*f;result[y*N+x]=p;
 }
 for(int y=0;y<N;y++)for(int x=0;x<N;x++){
    auto &p=px[y*N+x];if(p.fur<=0||rand01()>.32)continue;
    double l=p.fur*sizeUnit*AA*(.42+.99*rand01()),theta=.94*(rand01()-.5);
    double u=p.dx*cos(theta)-p.dy*sin(theta),v=p.dy*cos(theta)+p.dx*sin(theta);
    V c=p.rgb*(.9+.20*rand01());
    for(int k=1;k<=l;k++){
       int i=x+int(round(k*u)),j=y+int(round(k*v));
       if(unsigned(i)>=N||unsigned(j)>=N)continue;
       auto &q=result[j*N+i];
       if(q.z>p.z+.28)continue;
       q.rgb=q.z<-300?c:blend(q.rgb,c,.71);q.z=p.z;
    }
 }
 for(int y=0;y<B;y++)for(int x=0;x<B;x++){
    V c{};int n=0;
    for(int i=0;i<AA;i++)for(int j=0;j<AA;j++){Sample &p=result[(y*AA+j)*N+x*AA+i];if(p.z>-300){n++;c=c+p.rgb;}}
    Byte* o=dest+(y*stride+x)*4;
    if(n){c=c/n;o[0]=clamp(c.x,0.,255.);o[1]=clamp(c.y,0.,255.);o[2]=clamp(c.z,0.,255.);o[3]=round(n*255./(AA*AA));}
 }
}
struct Pose{
 double turn=-40,look=5,nod=0,tilt=0,lean=0,stretch=0,ears=0,twitch=0,blink=0,breath=0;
 double scratch=0,scrub=0,wash=0,pawUp=0,wave=0,scoop=0,dig=0;
 double spring=0,flight=0,kick=0,ruffle=0;
};
void hare(Pose p){
 fill_n(px,N*N,Sample{});fill_n(result,N*N,Sample{});
 const M body=yaw(p.turn),chest=body*pitch(p.lean);
 const V root=body*V{0,18+3*p.flight-2*p.spring,-4};
 auto loc=[&](V a){return root+chest*a;};
 const double reach=9*p.stretch+p.breath*.57;
 V shoulder=loc({0,15+reach,5});
 M head=chest*yaw(p.look)*pitch(p.nod)*roll(p.tilt);
 V mid=loc({0,36+reach,9.5});
 auto h=[&](V a){return mid+head*a;};
 // Haunches, shoulders and bib.
 ball(root+chest*V{0,6,1},{20.5,19,19.5},COAT,chest);
 limb(root,shoulder,16.75,COAT,.84,.99);
 ball(loc({0,11+reach*.52,11}),{15.,16.8,11.3},FLUFF,chest);
 ball(root+body*V{0,-2.+6*p.flight,-23},{8.9,8.6,8.4},FLUFF,body);
 for(int s:{-1,1}){
   const double k=s==1?p.scratch:0;
   V hip=root+body*V{double(13*s),-1,-3};
   V knee=blend(root+body*V{double(s*15),-4,5-9*p.flight+4*s*p.kick},body*V{23,24,0},k);
   V ankle=blend(body*V{double(s*14),6+5*p.flight+5*p.kick*(s+1),-2-26*p.flight-4*s*p.kick},
                 body*V{25.7,34.+5*p.scrub,3},k);
   V toes=blend(ankle+body*V{double(s)*1.5,-.4+p.flight*2,16-32*p.flight},
               h({24,5.5+9*p.scrub,2.1}),k);
   limb(hip,knee,10.6,COAT,.93,1.12);
   limb(knee,ankle,6.8,COAT,.55);
   limb(ankle,toes,6.0+k,COAT,.64,.92);
   if(k>.76){
     V heel=blend(ankle,toes,.72);
     ball(heel+body*V{5.44,1,1.58},{1.15,3.8,2.95},SHOE,body);
   }
   for(int j=-1;j<2;j++)ball(toes+body*V{double(j)*2.65,-.68,1.15},{2.32,2.9,3.8},COAT,body);
 }
 // Ears independently tilt and trail during leaps. Axes are local to the skull.
 for(int s:{-1,1}){
   double flap=p.ears+(s==1?p.twitch:0),lop=p.scratch*(s>0?1:0);
   M ear=head*roll(-s*(12+5*p.breath+lop*26))*pitch(-12-flap-4*s)*yaw(-s*5.);
   V base=h({s*8.15,13,-5});
   ball(base+ear*V{0,18,0},{7.25,23.4,4.7},EAR,ear);
 }
 // Red knit scarf and loose end.
 V collar=loc({0,19.6+reach,6.4});
 ball(collar,{19,6,17.25},SCARF,chest);
 ball(collar+chest*V{0,-2.,0},{18.5,3.7,17.65},SCARF,chest);
 V knot=collar+body*V{13,-1,10};
 V tail=knot+body*V{8+3*p.ruffle,-13+10*p.flight,-14.-12*p.flight};
 limb(knot,tail,4.35,SCARF,.15,1.1);
 limb(blend(knot,tail,.77),blend(knot,tail,.86),4.4,STRIPE,.08);
 ball(knot,{5.3,5,4.5},SCARF,body);
 ball(mid,{22.1,19.5,20.6},COAT,head);
 // White cheeks, dark glossy eyes, lashes, muzzle and whiskers.
 for(int s:{-1,1}){
   ball(h({s*8.9,-4.6,7.3}),{12.7,11.85,13.2},FLUFF,head);
   ball(h({s*4.85,-7.,17.8}),{7.38,6.,5.42},COAT,head);
   const M eye=head*yaw(s*31.);
   V ec=h({s*11.45,1.23,17.29});
   const double b=1-p.blink;
   ball(ec,{4.38,.54+4.9*b,2.23*b+.35},EYE,eye);
   if(b<=.44){
     V base=ec+eye*V{0,-1.,2.2};
     for(int j=-4;j<4;j++){
       auto lid=[&](double x){return base+eye*V{x,.086*x*x-.21,-x*x*.024};};
       limb(lid(j),lid(j+1),.68,SMILE,.48);
     }
   }
   if(b>.44){
     ball(ec+eye*V{-1.06,1.94*b,2.13*b},{1.35*b,1.42*b,.49},STAR,eye);
     ball(ec+eye*V{1.37,-1.46*b,2.35*b},{.53*b,.57*b,.32},STAR,eye);
   }
   limb(h({0,-8.4,22.72}),h({s*1.85,-9.6,22.37}),.46,SMILE,.48);
   limb(h({s*1.85,-9.6,22.37}),h({s*3.35,-8.8,22.78}),.4,SMILE,.45);
   for(int k=0;k<3;k++){
     limb(h({s*8.,-6.-k,21.5}),h({s*(27.-k*1.6),-4.-k*4,20.5}),.23,SILVER,.1);
   }
 }
 ball(h({0,-5.7+.3*p.breath,23.29}),{2.8,1.79,1.74},NOSE,head);
 ball(h({0,-6.8+.3*p.breath,23.11}),{1.71,1.34,1.47},NOSE,head);
 // Forepaws can reach the muzzle and ears without rotating the whole face.
 for(int s:{-1,1}){
   V joint=shoulder+chest*V{13.*s,-3,3};
   double scoop=p.scoop,up=s==1?p.pawUp:0;
   V paw=body*V{s*8.5,6.05+9*p.stretch+14*p.flight,18+11*p.flight+3*s*p.kick};
   if(p.lean>10)paw=paw+body*V{0,0,min(17.,(p.lean-10)*.56)};
   paw=blend(paw,body*V{9.*s,5.+8*max(0.,s*p.dig),24.+9*s*p.dig},scoop);
   paw=blend(paw,h({s*(5.2+p.scrub*5),-6.+14*p.scrub,25.-5*p.scrub}),p.wash);
   paw=blend(paw,body*V{31.+p.wave*5,42.+p.wave*4,16},up);
   V elbow=blend(joint,paw,.52)+body*V{2.55*s,-3.1,-.3};
   limb(joint,elbow,6.55,COAT,.83);
   limb(elbow,paw,5.48,COAT,.6);
   ball(paw,{5.38,5.34,6.67},COAT,body);
   if(up>.58)ball(paw+body*V{0,0,5.64},{2.85,2.51,1.64},PINK,body);
 }
}
