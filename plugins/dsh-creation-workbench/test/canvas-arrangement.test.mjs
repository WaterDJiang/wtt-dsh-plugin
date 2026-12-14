import test from 'node:test';
import assert from 'node:assert/strict';
import { arrangeCardBlocks } from '../src/canvas-arrangement.mjs';

test('arrangement keeps reading order, accommodates uneven sizes and leaves fixed boxes clear', () => {
  const blocks = [
    { id: 'group', x: 20, y: 30, width: 540, height: 260 },
    { id: 'last', x: 100, y: 130, width: 340, height: 160 },
    { id: 'first-row', x: 50, y: 30, width: 258, height: 208 },
    { id: 'second-row', x: 12, y: 130, width: 200, height: 180 },
  ];
  const fixed = [{ x: 530, y: 45, width: 240, height: 160 }];
  const positions = arrangeCardBlocks(blocks, fixed);
  assert.deepEqual([...positions], [
    ['group', { x: 818, y: 30 }], ['first-row', { x: 1406, y: 30 }],
    ['second-row', { x: 12, y: 338 }], ['last', { x: 260, y: 338 }],
  ]);
  assert.deepEqual(arrangeCardBlocks(blocks.map(block => ({ ...block, ...positions.get(block.id) })), fixed), positions);
});

test('arrangement shifts inward near the coordinate limit and rejects a group wider than the canvas', () => {
  const block = { id: 'one', x: 999_900, y: 999_900, width: 200, height: 160 };
  const positions = arrangeCardBlocks([block, { ...block, id: 'two' }], []);
  assert.deepEqual([...positions.values()], [{ x: 999_552, y: 999_840 }, { x: 999_800, y: 999_840 }]);
  assert.throws(() => arrangeCardBlocks([{ ...block, width: 2_000_001 }], []), /坐标范围/);
});

function clear(blocks, fixed, positions) {
  const placed=blocks.map(block=>({...block,...positions.get(block.id)}));
  for(let n=0;n<placed.length;n++)for(const other of [...placed.slice(n+1),...fixed]) {
    const node=placed[n];
    assert(!(node.x<other.x+other.width && node.x+node.width>other.x && node.y<other.y+other.height && node.y+node.height>other.y),node.id+' overlaps '+other.id);
  }
}
const block=(id,x=0,y=0,width=320,height=256)=>({id,x,y,width,height});
const source=(from,to)=>({source:from,target:to,provenance:true});

test('source chain and fan-in levels override scattered old coordinates and manual back-links',()=>{
 const blocks=[block('A',900,800),block('B',0,0,620,180),block('C',100,800,210,500),block('D',440,50,1200,400),block('note',200,300)];
 const edges=[source('A','B'),source('A','C'),source('B','D'),source('C','D'),{source:'D',target:'A'},{source:'B',target:'note'}];
 const positions=arrangeCardBlocks(blocks,[],edges);
 assert(positions.get('A').x<positions.get('B').x);
 assert.equal(positions.get('B').x,positions.get('C').x);
 assert.equal(positions.get('note').x,positions.get('B').x);
 assert(positions.get('B').x<positions.get('D').x);
 const branchTop=Math.min(positions.get('B').y,positions.get('C').y);
 const branchBottom=Math.max(positions.get('B').y+180,positions.get('C').y+500);
 assert.equal(positions.get('A').y+128,(branchTop+branchBottom)/2);
 clear(blocks,[],positions);
 assert.deepEqual(arrangeCardBlocks(blocks.map(b=>({...b,...positions.get(b.id)})),[],edges),positions);
});

test('related families remain separated, source cycles share a column and fixed boxes remain clear',()=>{
 const blocks=['A','B','C','D','E','island1','island2'].map((id,i)=>block(id,i*15,i*20));
 const fixed=[block('whiteboard',400,0,500,900)];
 const edges=[source('A','B'),source('B','C'),source('C','B'),{source:'D',target:'E'}];
 const positions=arrangeCardBlocks(blocks,fixed,edges);
 assert.equal(positions.get('B').x,positions.get('C').x);
 assert(positions.get('A').x<positions.get('B').x);
 assert(positions.get('D').x<positions.get('E').x);
 assert(positions.get('D').y>Math.max(...['A','B','C'].map(id=>positions.get(id).y+256)));
 clear(blocks,fixed,positions);
 assert.deepEqual(arrangeCardBlocks(blocks.map(b=>({...b,...positions.get(b.id)})),fixed,edges),positions);
});

test('group blocks move atomically and a 300-card graph retains layers without overlaps',()=>{
 const blocks=Array.from({length:300},(_,i)=>block('n'+i,(i%5)*10,Math.floor(i/5)*4,220+i%7*10,160+i%5*20));
 const edges=blocks.slice(20).map((node,i)=>source('n'+i,node.id));
 const positions=arrangeCardBlocks(blocks,[],edges);
 assert.equal(positions.size,300);
 for(const edge of edges)assert(positions.get(edge.source).x<positions.get(edge.target).x);
 clear(blocks,[],positions);
 assert.deepEqual(arrangeCardBlocks(blocks.map(b=>({...b,...positions.get(b.id)})),[],edges),positions);
 const groups=[block('upstream-group',700,700,650,700),block('downstream',0,0)];
 const groupPositions=arrangeCardBlocks(groups,[],[source('upstream-group','downstream')]);
 assert(groupPositions.get('upstream-group').x+650<groupPositions.get('downstream').x);
});

function visualOrder(blocks, positions) {
  const located = blocks.map(card => ({ ...card, ...positions.get(card.id) }));
  return located.sort((a, b) => a.y - b.y || a.x - b.x).map(card => card.id);
}

test('even large numbered sibling sets read down one column and avoid occupied space', () => {
  const codes = ['G10', 'G02', 'C02', 'G01', 'G7', 'G06', 'G04', 'C01', 'G03', 'G09', 'G05', 'G08'];
  const results = codes.map((id, i) => ({ ...block(id, 500 + i % 3 * 400, i * 14, 320 + i % 3 * 20, 240 + i % 2 * 60), title: `${id} 分镜` }));
  const blocks = [block('source'), ...results];
  const edges = results.map(card => source('source', card.id));
  const fixed = [block('fixed', 720, 50, 160, 220)];
  const positions = arrangeCardBlocks(blocks, fixed, edges);
  assert.deepEqual(visualOrder(results, positions), ['C01', 'C02', 'G01', 'G02', 'G03', 'G04', 'G05', 'G06', 'G7', 'G08', 'G09', 'G10']);
  assert.equal(new Set(results.map(card => positions.get(card.id).x)).size, 1);
  for (const card of results) assert(positions.get('source').x + blocks[0].width < positions.get(card.id).x);
  clear(blocks, fixed, positions);
  assert.deepEqual(arrangeCardBlocks(blocks.map(card => ({ ...card, ...positions.get(card.id) })), fixed, edges), positions);
});

test('unlinked grid uses explicit numbering, originating task and generated type without alphabetizing ordinary materials', () => {
  const blocks = [
    { ...block('material-z', 0, 0), title: '参考 Z' },
    { ...block('g10', 50, 0), title: 'Ｇ１０ 主分镜' },
    { ...block('task-2-image', 10, 10), title: '镜头图', outputType: 'image', taskId: 'task-2' },
    { ...block('task-1-text-10', 100, 20), title: '草稿 10', outputType: 'text', taskId: 'task-1' },
    { ...block('material-a', 90, 50), title: '参考 A' },
    { ...block('g2', 120, 90), title: 'g-2 主分镜' },
    { ...block('task-1-image', 50, 130), title: '镜头图', outputType: 'image', taskId: 'task-1' },
    { ...block('task-1-text-2', 140, 150), title: '草稿 2', outputType: 'text', taskId: 'task-1' },
  ];
  const positions = arrangeCardBlocks(blocks, []);
  assert.deepEqual(visualOrder(blocks, positions), ['g2', 'g10', 'task-1-image', 'task-1-text-2', 'task-1-text-10', 'material-z', 'task-2-image', 'material-a']);
  clear(blocks, [], positions);
  assert.deepEqual(arrangeCardBlocks(blocks.map(card => ({ ...card, ...positions.get(card.id) })), []), positions);
});

const titled=(id,title,y)=>({...block(id,0,y),title});
function arrangedTwice(cards,edges=[]){
  const positions=arrangeCardBlocks(cards,[],edges);
  clear(cards,[],positions);
  assert.deepEqual(arrangeCardBlocks(cards.map(c=>({...c,...positions.get(c.id)})),[],edges),positions);
  return positions;
}

test('direct sources win over interleaved numbers and manual links inside one family',()=>{
  const parents=[titled('A','G01 源',10),titled('B','G02 源',0)];
  const cards=[block('root'),...parents];
  const edges=[source('root','A'),source('root','B'),{source:'B',target:'A2'}];
  for(const parent of parents)for(const n of [10,2,3,1]){
    const id=parent.id+n;
    cards.push(titled(id,'片头｜【Ｇ'+n+'】 分镜',cards.length));
    edges.push(source(parent.id,id));
  }
  const p=arrangedTwice(cards,edges);
  assert.deepEqual(visualOrder(cards.slice(3),p),['A1','A2','A3','A10','B1','B2','B3','B10']);
  for(const {id} of parents){
    assert.equal(p.get(id).x+400,p.get(id+'1').x);
    assert.equal(p.get(id).y,(p.get(id+'1').y+p.get(id+'10').y)/2);
  }
});

test('parallel source and result stay on the same row even with reversed names',()=>{
  const cards=[block('root'),titled('a','G01 参考',5),titled('b','G02 参考',1),titled('c','G09',8),titled('d','G01',0)];
  const p=arrangedTwice(cards,[source('root','a'),source('root','b'),source('a','c'),source('b','d')]);
  assert.equal(p.get('a').y,p.get('c').y);
  assert.equal(p.get('b').y,p.get('d').y);
});

test('unlinked series support embedded codes and group matching titles without alphabetizing unrelated outputs',()=>{
  const cards=['散稿乙','夏日市集｜海报','访谈 G10 标题','另一个主题','片头【G02】','夏日市集｜脚本','G01','散稿甲']
    .map((title,i)=>({...titled(String(i),title,i),taskId:'task'+i,outputType:'text'}));
  assert.deepEqual(visualOrder(cards,arrangedTwice(cards)),['6','4','2','0','1','5','3','7']);
});

test('separate production chains follow the series even when results were created out of order',()=>{
  const cards=[],edges=[];
  for(const [i,n] of [10,1,2].entries()){
    cards.push(titled('s'+n,'素材 '+n,i),titled('r'+n,'成片 · G'+n,i+10));
    edges.push(source('s'+n,'r'+n));
  }
  const p=arrangedTwice(cards,edges);
  assert.deepEqual(visualOrder(cards,p),['s1','r1','s2','r2','s10','r10']);
});

test('an unlinked title pair moves together to the next grid row', () => {
  const cards = ['资料乙', '采访', '《夏日市集》海报', '预告', '《夏日市集》分镜'].map((title, i) => titled(String(i), title, i));
  const p = arrangedTwice(cards);
  assert.deepEqual(visualOrder(cards, p), ['0', '1', '2', '4', '3']);
  assert.equal(p.get('2').y, p.get('4').y);
});

test('a branch keeps its lowest series number as group key after the first layout', () => {
  const cards = ['开场', 'G10', '收尾', 'G02', 'G01'].map((title, i) => titled(String(i), title, i));
  const p = arrangedTwice(cards, [source('0', '1'), source('0', '4'), source('2', '3')]);
  assert(p.get('4').y < p.get('1').y && p.get('1').y < p.get('3').y);
});
