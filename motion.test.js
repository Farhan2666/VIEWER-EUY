'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const M=require('./motion');
test('Indonesian and emoji expression mapping',()=>{for(const [s,m] of [['sedih 😢','sad'],['marah 😡','angry'],['wow','surprised'],['love ❤️','love'],['wkwk 😂','laugh'],['ngantuk','sleepy'],['senang','happy'],['halo','neutral']])assert.equal(M.mood(s),m)});
test('all pose frames distinct',()=>{for(const [action,n,fps] of [['walk',8,10],['dance',12,12],['hearts',8,10],['gift',8,8],['chat',6,8]])assert.equal(new Set(Array.from({length:n},(_,i)=>JSON.stringify(M.pose(action,(i+.1)/fps)))).size,n)});
test('layout slots fit and do not overlap at 80 viewport/count combinations',()=>{for(const w of [320,480,720,1080,1920])for(const h of [270,400,1080,1920])for(const n of [1,8,30,100]){const l=M.layout(w,h,n);for(const a of l.slots){assert.ok(a.left>=0&&a.top>=-.001&&a.left+a.w<=w+.001&&a.top+a.h<=h+.001);for(const b of l.slots)if(a.i!==b.i)assert.ok(a.left+a.w<=b.left+.001||b.left+b.w<=a.left+.001||a.top+a.h<=b.top+.001||b.top+b.h<=a.top+.001)}}});
test('four directional movement',()=>{assert.equal(M.direction(10,0),'right');assert.equal(M.direction(-10,0),'left');assert.equal(M.direction(0,10),'front');assert.equal(M.direction(0,-10),'back')});
