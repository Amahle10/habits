import test from 'node:test';import assert from 'node:assert/strict';
import {makeGoal,dates,due,status,validateGoal,validateWorkspace,emptyWorkspace,protectionKeys} from '../public/src/model.js';
import {buildRoutine,snapshotMetrics,routineId} from '../public/src/finance.js';
const fixture={start:'2027-01-01',end:'2027-03-31',savings:100,payday:31,learningMinutes:30,learningTime:'09:00'};
test('six calendar goals, short month payday, first Sunday review and chosen target',()=>{
 const goals=buildRoutine(fixture);assert.equal(goals.length,6);assert.ok(goals.every(g=>g.routine===routineId&&validateGoal(g)));
 assert.deepEqual(dates(goals[0]),['2027-01-31','2027-02-28','2027-03-31']);assert.equal(goals[0].target,300);
 assert.deepEqual(dates(goals[2]),['2027-01-03','2027-02-07','2027-03-07']);
 assert.equal(goals[1].preferredTime,'09:00');assert.equal(goals[1].daily,30);
 assert.equal(status(goals[0],'2027-02-28','2027-03-01'),'missed');
});
test('zero savings target installs review-only habit',()=>{
 const goals=buildRoutine({...fixture,savings:0});assert.equal(goals[0].mode,'habit');assert.equal(goals[0].daily,1);
});
test('v2 workspace and goals remain valid without new optional fields',()=>{
 const old={version:2,goals:[],resources:[],places:[]};assert.equal(validateWorkspace(old),true);
 const g=makeGoal({name:'Old goal',category:'finance',mode:'habit',start:fixture.start,end:fixture.end,task:'Review',weekdays:[1],daily:1,unit:'sessions'});
 delete g.cadence;delete g.monthDay;delete g.preferredTime;delete g.routine;old.goals.push(g);assert.equal(validateWorkspace(old),true);
});
test('snapshot maths and validation',()=>{
 const s={month:'2027-01',assets:15000,debts:5000,income:10000,expenses:8500,saved:1500,notes:'',protection:Object.fromEntries(protectionKeys.map(k=>[k,'Not reviewed'])),incomeSources:[{name:'Work',actual:10000}]};
 assert.deepEqual(snapshotMetrics(s),{netWorth:10000,savingsRate:15,balance:1500,reportedSources:10000});
 const w=emptyWorkspace();w.finance.snapshots.push(s);assert.equal(validateWorkspace(w),true);
 w.finance.snapshots.push({...s});assert.equal(validateWorkspace(w),false);
});
