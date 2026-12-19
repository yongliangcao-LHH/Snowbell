'use strict';
const assert=require('node:assert/strict');
global.window={};
for(const name of ['icon','svg','rect','circ','path'])global[name]=(...args)=>JSON.stringify([name,...args]);
require('../learn-deck.js');
const {make}=window.LearnDeck;
for(let i=0;i<24;i++){
  const samples=new Set(),answers=new Set();
  for(let seed=1;seed<=400;seed++){
    const q=make(i,seed*15485863);
    assert.equal(new Set(q.choices).size,3,'ambiguous '+i);
    assert.ok(q.board&&q.model&&q.choices[q.correct]&&q.ask);
    assert.ok(!JSON.stringify(q).includes('undefined'));
    assert.deepEqual(make(i,seed*15485863),q);
    answers.add(q.correct);
    samples.add([q.ask,q.board,q.clue,q.preview,q.tune,q.choices.slice().sort()].join());
  }
  assert.ok(samples.size>=4&&answers.size===3,'topic '+i);
}
console.log('24 topics, 9600 seeded cards with unique options, all answer positions, stable replay OK');