import assert from 'node:assert/strict';
import {test} from 'node:test';
import {existsSync, readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const source=readFileSync(new URL('../docs/woodland.js',import.meta.url),'utf8');
const makeHare=runInNewContext(source+'\nmakeHare',{window:{}});

test('Главная · пять разных выходов зайца, паузы и повтор через 50 секунд',()=>{
  const sheets=[0,1,2].map(page=>{
    assert(existsSync(new URL('../docs/assets/hare-'+page+'.webp',import.meta.url)));
    return {page,naturalWidth:2240};
  });
  const draw=makeHare(sheets);
  let pose,depth=0;
  // Record only the atlas tile and check that transforms do not leak across frames.
  const g={
    save(){depth++},restore(){assert(depth>0);depth--},
    scale(){},rotate(){},translate(){},beginPath(){},ellipse(){},fill(){},
    moveTo(){},lineTo(){},stroke(){},createRadialGradient(){return {addColorStop(){}}},
    drawImage(sheet,x,y,w,h){
      const cols=sheet.naturalWidth/w;
      pose=sheet.page*cols*cols+(y/h)*cols+x/w;
    }
  };
  function sample(t,reduced=false){
    pose=null;
    draw(g,t,reduced);
    assert.equal(depth,0);
    return pose;
  }
  const visits=new Set();
  for(let i=0;i<5;i++){
    const start=i*10;
    const sequence=[];
    for(let n=0;n<10*32;n++){
      const t=start+n/32;
      const frame=sample(t);
      assert.equal(frame,sample(t+50));
      if(n/32>8.36)assert.equal(frame,null);
      else assert(Number.isInteger(frame)&&frame>=0&&frame<278);
      sequence.push(frame);
    }
    visits.add(sequence.join(','));
    assert.equal(sample(start+9,true),sample(0,true));
  }
  assert.equal(visits.size,5);
});
