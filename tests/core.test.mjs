import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {lessons} from '../dist/content.js';import {sampleCSV,parseCSV,series,regression,number,emptyState,validatePortfolio,total,toCSV,hasWork} from '../dist/core.js';
test('25 lessons sum to 34 hours and include objectives and theory',()=>{assert.equal(lessons.length,25);assert.equal(lessons.reduce((s,l)=>s+l.hours,0),34);lessons.forEach(l=>{assert.ok(l.sections.goal.length);assert.ok(l.sections.theory.length);assert.ok(l.sections.goal.length<=4);assert.ok(l.sections.outcomes.length);assert.ok(l.sections.practice.length);});});
test('regression against independently calculated reference and naive baseline',()=>{const d=parseCSV(sampleCSV),r=regression(series(d,0,1),10);assert.ok(Math.abs(r.mae-1.5272727272727273)<1e-10);assert.equal(r.baselineMAE,1.5);assert.equal(r.predictions.length,4);assert.ok(Math.abs(r.slope-.4727272727272727)<1e-10);});
test('CSV reads BOM semicolon and decimal comma',()=>{const d=parseCSV('\uFEFFday;value\r\n1;2,5\r\n2;3,5');assert.equal(series(d,0,1)[0].y,2.5);});
test('blank measurements never become zero',()=>{assert.ok(Number.isNaN(number(' ')));assert.throws(()=>series(parseCSV('x,y\n1,\n2,3'),0,1),/Бос/);});
test('CSV rejects malformed quotes, columns, headers and empty data',()=>{assert.throws(()=>parseCSV('a,b\n1,"2'));assert.throws(()=>parseCSV('a,b\n1,2,3'));assert.throws(()=>parseCSV('a,a\n1,2'));assert.throws(()=>parseCSV('a,b'));});
test('chronological split rejects unordered and invalid lengths',()=>{assert.throws(()=>regression([{x:2,y:3},{x:1,y:2},{x:3,y:4}],2));assert.throws(()=>regression([{x:1,y:1},{x:2,y:2}],2));});
test('portfolio validates schema and refuses invalid diagnostic data',()=>{const s=emptyState();s.profile={code:'TEST-01',group:'QA',mode:'trial'};assert.equal(validatePortfolio(s),s);assert.throws(()=>validatePortfolio({}));s.diagnostics.A={started:Date.now(),answers:[1,2,3,4]};assert.throws(()=>validatePortfolio(s));});
test('ungraded and invalid scores are not zero',()=>{assert.equal(total([null,null,null,null]),null);assert.equal(total([0,0,0,0]),0);assert.equal(total([3,3,3,3]),12);assert.equal(total([4,1,1,1]),null);});
test('CSV formula injection neutralized',()=>assert.ok(toCSV([['=1+1','normal']]).includes("'=1+1")));
test('profile locks for project-only or note-only work',()=>{const s=emptyState();assert.equal(Boolean(hasWork(s)),false);s.project.title='test';assert.ok(hasWork(s));});
test('five valid notebook documents',()=>{const names=fs.readdirSync(new URL('../dist/notebooks/',import.meta.url));assert.equal(names.length,5);for(const n of names){const d=JSON.parse(fs.readFileSync(new URL('../dist/notebooks/'+n,import.meta.url)));assert.equal(d.nbformat,4);assert.ok(d.cells.some(c=>c.cell_type==='code'));}});

test("rejects corrupted diary imports",()=>{const s=emptyState();s.profile={code:"QA",group:"TEST",mode:"trial"};s.diary=[null];assert.throws(()=>validatePortfolio(s));});
