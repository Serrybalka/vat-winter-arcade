// Authoritative 7×7 puzzle. Only placement commands enter from the client.
// Sessions store 49 cell symbols plus three shape indices, never a supplied board.
const N=7;
  // Every layout has a replay-tested solution. Letters a–f mark stars on colours 0–5.
  // After the slash, each triplet contains a shape index and its anchor for idle hints.
const layouts=[
    'a01..22301.322..0....22...1....3..14.33..3..1..40/130',
    '..1.5....e10..1..3..1.4...5.3.5.0.1..555..4.1.5.5/222',
    '.5..2...5.......5.3..b533...34.......1.0..222c..3/343745',
    '........0...5.40...c0.........155...33.44.c43.004/235322',
    '....22.14b.144.....4e..3.2..10.....b24.333.24..../831434302',
    '0....d...2..1.0..10...00...12.03..4c003.....0..24/345c52',
    '1.0..1........b.0..335.0..1.5.33.11.0...110.d1.../121325b12',
    '1.f33....3.34...3.004.....4.1.2.2c33...3...0..2../323225b14',
    '3..c1...3.0......00..d110..41.2.1.4.....4c...1540/742433c60',
    '.00..22.2.2.d1b.0..1.55.....21.....5d.5...2..5..5/200502116c53',
    '2c.555..0..155.0..1..........1..4...1..45222.14e./133f13d52',
    '.......a.....14..0..0.0...2...122..2.4.c.0.14200./611e31c40',
    '..3.553...d5.32.....d.3.0...d3...4.1...3.2433..2./301251b12c00',
    '.......33f.0003....2e3...333d11...2......2....4../430541a34911',
    '.2..0...f..333.30...d.34e004c3.2...0..41..0....../401920332c00',
    '....33d.3.01....0..0..2..0..d2.202.5.1.11.f....../326b00c00',
    '..1.f.....3.3...53...5....52....44.....e..d11.225/625511336n31',
    '.........25.1c.b.1.12.55.31....33...533..3.d1..15/440304101600',
    '44....b....1...32.b1.233.5.2..3.33.....4....2f444/530635j32b20',
    '.55f515...5...b5.4.0.f..4......4e..255....4.....4/935b13830k52e22',
    'f31..2a3.33..4331...3.3..0.....1.1.2...00.e22..../630514835n54',
    '.00a.5.0..4.5.4..a4..400......a..2222..2......2.2/p33711r05126',
    '...2b..541.....422...4.c.3.f...300.....0e1..00.../n03l41346740r32',
    '..3.4.51....2....f.2.15....b......5...443.a..4e52/n14302e21b23r42',
    '.51b55..2.....a..550a4......5..d112.1......1111a./d12o34w12c51p31',
    '.0..00.0..0....e5......5f11c4.b3...1..22..122..../i31l02261v44',
    'b..22...0.e244...2...1b........2....4.40002..d3../d21e33652B01',
    '33.c.33..4.1..d3...b4..........4...11...1c..3.2../322a25b13831C25',
    '22..44.....4..4..e222.......e..111b....3..03..d2./914l43r13e21811',
    '0.5.5..00.5...400.c...f0.00..3.....a4..e05.4..20c/B32v41424m34c03q52',
    '..4.333...1a3.4...4.0e2...4e3.5...0.111...44f.0../421a23f22w44',
    '4..b..4.2...5....4...c.....400.c.14.00.21.3.....c/521a13o35g33r15',
    '.0..4e1e....444..4.....10.c0..c00...11......1..../f31k10331r35654221',
    '..43..f..e43033...d.33..3.....5.33..2..1...c004.f/703d10l00o40343r44',
    '.0a444..11..c.411.....b...3.....01d.2..a4..c0043./r13o31w04d53q13u24',
    '22.2.3.22..3.d.c.2.....3.3.....5.3.3.3..31.d.2.d1/j13d10451p50s52',
    '11.d..51......d111.2...b..5.3355.d.3......11.d..2/d43i10462j33u24322',
    '.0.e...4..22224.1.4..4...e.ee.5.5..2..1a44.1.1.../814c32d52i24g20v13',
    '0f3..5..3.0..1.1...4fb..4.....b...0.1341.42b...../g22k03602r42d21C16',
    '.0.2c3..0b2...d151.....4..1.c044....00a....e.424./r43w33h50j30f03l00v31',
    '0..f2...2..2......0.e....e22..4..1.e4.5.0b.425.0./q34m03w21r31102a25',
    '.0..5.3....5.ed.25555....f5..2.4...f.4...5.....0e/g11i34z22652503815n53',
    '.55..f35..2.3.f.......f.5d1....5..232.3...3...b../612142w44o40q32u52502',
    '445.c00.4e221..1.1.1.b.....d.3...5.11...11.b...e./h12j42925c23q01k44A32',
    '...f31..12....d3.20..1..c..e1d........4e.0a444.43/d22c52h50t43o13n21r35b05',
    '4.0a4404.11.455.e1...f......2....e.2.......2.b1../A23p32m42B11c63222',
    '5.4.......a...3.444...4...a4..5f.4.b1d..0.5.1..a4/k34a41i00r30f43555q04',
    '...4b....4...2..e.22c.33.4e.5f3.5..5...f....44.../n44w00515p31c42102C22m40',
    '..4.c2..55..2245.c..22..00.2..c0a..b.0....52...d./r34l41h03j54754b34v25z30',
    '..1.c00..1f3..2f0.3...........f.41b..3d4..e20.4../u03h22w43r23q52C26f15630z22'
  ];
const alphabet='0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
const shapes=['00', '0010', '0001', '001020', '000102', '001001', '001011', '100111', '000111', '00100111', '00102011', '00102030', '00010203', '00010212', '00102021', '00101121', '00102001', '10011112', '10011121', '00011102', '10011102', '00011112', '10200111', '10110212', '00011121', '00100102', '00101112', '20011121', '1001110212', '0010011121', '0010011102', '0010201121', '0010011112', '1020011121', '0001110212', '0010200111', '1001112112', '0001020304', '0010203040'];
// Four equivalent versions of each puzzle keep the tutorial stable and the
// later boards varied, with the same solution length and scoring.
function reflection(seed,level){
  if(!seed||level===1)return 0;
  let v=(seed ^ Math.imul(level,0x9e3779b9))>>>0;
  v=Math.imul(v^(v>>>16),0x7feb352d);
  return Math.imul(v^(v>>>15),0x846ca68b)>>>30
}
const patterns=Array.from({length:4},(_,flip)=>shapes.map(shape=>{
  const cells=shape.match(/../g).map(pair=>[+pair[0],+pair[1]]);
  const w=Math.max(...cells.map(c=>c[0]))+1,h=Math.max(...cells.map(c=>c[1]))+1;
  const offsets=cells.map(([x,y])=>(flip&1?w-1-x:x)+N*(flip&2?h-1-y:y));
  return {w,h,offsets}
}));
const puzzles=layouts.map(raw=>{
  const [grid,plan]=raw.split('/');
  return {
    grid,route:plan.match(/.../g).map(slot=>[alphabet.indexOf(slot[0]),+slot[1],+slot[2]])
  }
});
function reject(){
  throw new Error('Недопустимый ход в мозаике')
}
function pick(s,n){
  s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0;
  return Math.floor(s.rng*n/4294967296);
}
function fits(s,ix,x,y){
  if(ix===null)return false;
  const shape=patterns[s.flip][ix];
  return x>=0&&y>=0&&x+shape.w<=N&&y+shape.h<=N&&
    shape.offsets.every(offset=>s.board[x+y*N+offset]==='.')
}
function fitsAnywhere(s,ix){
  if(ix===null)return false;
  const {w,h}=patterns[s.flip][ix];
  for(let y=0;y<=N-h;y++)for(let x=0;x<=N-w;x++)if(fits(s,ix,x,y))return true;
  return false
}
// When a player departs from the suggested solution, the first slot helps
// close the smallest gap along a line that still contains a star.
function bridge(s){
  const maxLen=s.level<6?3:s.level<22?4:5;
  let best=-1,choice=null;
  for(let i=0;i<N;i++)for(let axis=0;axis<2;axis++){
    const line=axis?Array.from({length:N},(_,j)=>s.board[j*N+i]):s.board.slice(i*N,i*N+N);
    if(!line.includes('*'))continue;
    const used=Array.from(line).filter(v=>v!=='.').length;
    let gap=0;
    for(const v of line){
      gap=v==='.'?Math.min(gap+1,maxLen):0;
      const weight=used*10+gap;
      if(gap&&weight>best){
        best=weight;
        choice=(axis?[0,0,2,4,12,37]:[0,0,1,3,11,38])[gap]
      }
    }
  }
  return choice
}
function deal(s){
  const level=s.level, first=level===1&&s.turn===0;
  const limit=level<3?5:level<6?9:level<10?13:level<16?17:level<22?28:shapes.length;
  const list=[];
  for(let i=0;i<limit;i++)if(fitsAnywhere(s,i))list.push(i);
  const small=list.filter(i=>i>0&&i<9);
  if(!first)pick(s,6); // same colour draw as the client
  s.tray=[0,1,2].map(slot=>{
    const route=puzzles[level-1].route[s.turn+slot];
    if(route){
      const [ix,x,y]=route,shape=patterns[s.flip][ix];
      if(fits(s,ix,s.flip&1?N-shape.w-x:x,s.flip&2?N-shape.h-y:y)||slot&&fitsAnywhere(s,ix))return ix;
    }
    if(!slot){
      const extra=bridge(s);
      if(extra!==null)return extra;
    }
    if(first)return slot===1?2:7;
    const options=slot===1&&small.length?small:list;
    return options.length?options[pick(s,options.length)]:null
  })
}
function enter(s){
  s.level=s.done+1;s.turn=0;
  s.flip=reflection(s.seed,s.level);
  s.rng=((s.level*23741+193)^s.seed)>>>0;
  s.next=0;
  const grid=puzzles[s.level-1].grid;
  let board='';
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const v=grid[(s.flip&2?N-1-y:y)*N+(s.flip&1?N-1-x:x)];
    board+=v==='.'?'.':v>='a'?'*':'#'
  }
  s.board=board;
  deal(s)
}
function place(s,t,slot,x,y){
  if(s.ended||slot<0||slot>=3||t<s.ms||t-s.last<120)reject();
  if(s.next){
    if(t<s.next)reject();
    enter(s)
  }
  const ix=s.tray[slot];
  if(!fits(s,ix,x,y))reject();
  const cells=[...s.board],shape=patterns[s.flip][ix];
  for(const off of shape.offsets)cells[N*y+x+off]='#';
  const remove=new Set();
  let lines=0,stars=0;
  for(let i=0;i<N;i++)for(let axis=0;axis<2;axis++){
    const lane=Array.from({length:N},(_,j)=>axis?j*N+i:i*N+j);
    if(lane.every(k=>cells[k]!=='.')){
      lines++;
      for(const k of lane)remove.add(k)
    }
  }
  for(const k of remove){
    if(cells[k]==='*')stars++;
    cells[k]='.'
  }
  s.last=t;s.turn++;s.tray[slot]=null;s.board=cells.join('');
  s.score+=shape.offsets.length+lines*10+Math.max(0,lines-1)*10+stars*20;
  if(!s.board.includes('*')){
    s.done=s.level;
    s.score+=s.level%5===0?50:25;
    if(s.done===50)s.ended=true;
    else s.next=t+(s.level%5===0?1410:1180);
  }else{
    if(s.tray.every(ix=>ix===null))deal(s);
    if(!s.tray.some(ix=>fitsAnywhere(s,ix)))s.ended=true;
  }
  s.peak=s.score
}
export function iceStart(seed){
  if(!Number.isInteger(seed)||seed<1||seed>0xffffffff)reject();
  const s={seed,score:0,peak:0,done:0,ended:false,ms:0,last:0};
  enter(s);
  return s
}
export function iceAdvance(state,events,until){
  if(!Number.isSafeInteger(until)||until<state.ms||!Array.isArray(events)||events.length>256)reject();
  // A malformed batch never commits a prefix of moves.
  const s={...state,tray:[...state.tray]};
  for(const event of events){
    if(!Array.isArray(event)||event.length!==4||!event.every(Number.isSafeInteger)||event[0]>until)reject();
    place(s,...event)
  }
  if(s.next&&s.next<=until)enter(s);
  s.ms=until;
  return Object.assign(state,s)
}
