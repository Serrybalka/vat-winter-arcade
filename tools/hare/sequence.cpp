#include "hare.cpp"
#include <functional>
const int cols=10,rows=10,stride=B*cols;
vector<Byte> atlas(B*B*cols*rows*4);
int tile=0,sheet=0;
FILE* info;
void flush(){
  saveWebp("hare-"+to_string(sheet++)+".webp",stride,B*rows,atlas.data(),85);
  tile=0;fill(atlas.begin(),atlas.end(),0);
}
void clip(const string&name,int n,function<void(Pose&,double)> pose){
 const int first=sheet*rows*cols+tile;
 fprintf(info,"%s:[%d,%d],\n",name.c_str(),first,n);
 for(int i=0;i<n;i++){
   double t=double(i)/(n-1);
   Pose p;pose(p,t); hare(p);
   resolve(atlas.data()+4*(tile/cols*B*stride+tile%cols*B),stride);
   int high=0;
   for(int y=0;y<N;y++)for(int x=0;x<N;x++)
     if((x<2||y<2||x>N-3||y>N-3)&&result[y*N+x].z>-300)high++;
   if(high)printf("Cropped %s %d (%d pixels)\n",name.c_str(),i,high);
   if(++tile==rows*cols)flush();
 }
}
int main(){
 info=fopen("clips.js","w");
 clip("hop",16,[](Pose&p,double t){
   double jump=pow(max(0.,sin(pi*t)),1.28);
   p.turn=-80;p.look=0;p.flight=jump;p.spring=1-jump;
   p.lean=24+30*jump+8*sin(pi*t*2-pi);p.nod=-14.-17*jump-8*cos(pi*t);
   p.ears=27+49*jump+6*sin(2*pi*t);p.twitch=17*jump;
   p.stretch=-.59-.19*jump;p.kick=sin(2*pi*t)*.46;
 });
 clip("settle",15,[](Pose&p,double t){
   double a=1-S(0,.86,t);
   p.turn=-40-40*a;p.look=5.-5*a;p.lean=24*a;p.nod=-22*a+16*pulse(t,0,.16,.17,.59);
   p.ears=27*a+16*sin(2*pi*t)*(1-t);p.twitch=11*sin(4*pi*t)*(1-t);
   p.stretch=-.59*a-.61*sin(2*pi*t)*(1-t);p.spring=a;
 });
 clip("front",13,[](Pose&p,double t){
   double a=smooth(t);
   p.turn=-40*(1-a);p.look=5*(1-a)+14*sin(pi*t);
   p.nod=7*sin(pi*t);p.tilt=5*sin(2*pi*t);p.twitch=-9*sin(pi*t);
 });
 clip("idle",11,[](Pose&p,double t){
   p.breath=sin(t*2*pi);p.nod=1.42*p.breath;p.twitch=8*sin(t*2*pi);p.blink=bell(t,.4,.12);
 });
 clip("scratch",14,[](Pose&p,double t){
   double k=smooth(t);
   p.turn=-40-7*k;p.nod=20*k;p.tilt=-23*k;
   p.scratch=k;p.ears=4*k;p.twitch=8*k;p.scrub=.22*k;
   p.stretch=-.32*k;p.blink=S(.65,.94,t);
 });
 clip("rub",10,[](Pose&p,double t){
   double a=pow(sin(pi*t),2);
   p.turn=-47;p.nod=20+6*a;p.tilt=-23+7*a;p.scratch=1;p.ears=4;
   p.twitch=8-24*sin(2*pi*t)*a;p.scrub=.22+1.23*a;p.stretch=-.32+.24*a;p.blink=1;
 });
 clip("scan",21,[](Pose&p,double t){
   double k=pulse(t,.05,.38,.54,1);
   p.turn=-40+20*k;p.look=5.-34*pulse(t,0,.09,.13,.31)+48*pulse(t,.14,.42,.66,.97);
   p.blink=bell(t,.2,.068);p.nod=-10*sin(t*pi);p.tilt=10*k;p.twitch=22*sin(t*4*pi);
 });
 clip("lookUp",19,[](Pose&p,double t){
   double k=smooth(t);
   p.turn=-40-10*k;p.stretch=k;p.nod=-37*k;p.ears=12*k;p.tilt=-9*k;
   p.twitch=17*sin(2*pi*t);p.breath=sin(4*pi*t);
 });
 clip("sneeze",19,[](Pose&p,double t){
    double curl=pulse(t,.11,.32,.38,.94);
    p.nod=-37*(1-S(.12,.34,t))+23*curl;
    p.turn=-40-10*(1-S(.52,1,t));
    p.stretch=1-S(.12,.32,t)-.68*curl;p.lean=23*curl;
    p.ears=12*(1-t)-28*pulse(t,.21,.38,.4,.71)+23*pulse(t,.45,.68,.72,1);
    p.twitch=9*sin(2*pi*t);p.tilt=-9*(1-t);p.blink=pulse(t,.12,.25,.5,.75);
 });
 clip("wash",21,[](Pose&p,double t){
   double k=smooth(t);
   p.turn=-40+27*k;p.look=5-6*k;p.nod=13*k;p.wash=k;
   p.scrub=.1*k;p.blink=S(.73,1,t);p.tilt=6*k;p.ears=21*k;
 });
 clip("wipe",17,[](Pose&p,double t){
   double k=pow(sin(pi*t),2);
   p.turn=-13;p.look=-1;p.nod=13-5*k;p.wash=1;p.scrub=.1+.96*k;
   p.blink=1;p.tilt=6+10*sin(t*2*pi);p.ears=21+15*k;p.twitch=16*sin(t*2*pi);
 });
 clip("crouch",17,[](Pose&p,double t){
   double k=smooth(t);p.turn=-40-24*k;p.look=5.-7*k;p.lean=28*k;
   p.nod=10*k;p.ears=12*k;p.stretch=-.58*k;p.scoop=k;
 });
 clip("dig",12,[](Pose&p,double t){
   double k=sin(2*pi*t);
   p.turn=-64;p.look=-2;p.lean=28+3*k;p.nod=10+3*k;p.ears=12+8*k;
   p.twitch=15*k;p.stretch=-.58+.32*k;p.scoop=1;p.dig=k;
 });
 clip("push",20,[](Pose&p,double t){
   double k=pulse(t,.1,.52,.65,1);
   p.turn=-64;p.look=-2;p.lean=28+18*k;p.nod=10-4*k;p.ears=12+18*k;
   p.stretch=-.58+.31*k;p.scoop=1;p.blink=pulse(t,.51,.6,.62,.75);
 });
 clip("wave",18,[](Pose&p,double t){
   double k=smooth(t);
   p.turn=-40+26*k;p.look=5+9*k;p.tilt=12*k;p.stretch=k;p.pawUp=k;
   p.nod=3*k;
 });
 clip("salute",12,[](Pose&p,double t){
   double a=sin(2*pi*t);
   p.turn=-14;p.look=14;p.tilt=12+3*a;p.stretch=1;p.pawUp=1;p.nod=3+2*a;p.wave=a;p.twitch=11*a;
 });
 clip("jump",23,[](Pose&p,double t){
   double spring=sin(pi*t),k=pulse(t,.12,.37,.59,.9),twirl=sin(pi*2*t);
   p.turn=-40-34*twirl*spring;p.lean=24*spring;p.nod=-24*k;p.ears=32*k;
   p.stretch=-spring+1.36*k;p.kick=k*twirl;p.flight=.65*k;p.tilt=-20*k*twirl;
   p.twitch=22*twirl;p.blink=bell(t,.85,.063);
 });
 fclose(info);if(tile)flush();
}
