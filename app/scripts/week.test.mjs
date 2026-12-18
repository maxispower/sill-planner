import assert from "node:assert/strict";
import {weekOf,weekly,shiftDate} from "../src/lib/week.ts";
import {capture} from "../src/lib/capture.ts";
const now=new Date(2027,0,3,15);
const start=weekOf(now,1);
assert.equal(start,"2026-12-28");
assert.equal(weekOf(now,0),"2027-01-03");
assert.equal(shiftDate(start,7),"2027-01-04");
const h=[{id:"walk",name:"Walk",days:[1,2,3],target:2,area:"body"}];
const checks=[2,1,2,2].map((value,i)=>({habitId:"walk",value,date:shiftDate(start,i)}));
const tasks=[{title:"Call",area:"people",done:1,doneAt:+now},{done:1,doneAt:+now},{done:0,area:"work",doneAt:+now}];
const events=[-100,100].map(n=>({area:"mind",start:+now-500,end:+now+n}));
const data=weekly(start,now,{body:1,people:1,mind:1},h,checks,tasks,events);
assert.equal(data.score,50);
assert.equal(data.activities.length,5);
assert.equal(data.rings[0].count,2);
assert.equal(capture("note: $42 on Friday",now,[]).kind,"Note");
console.log("Weekly and note tests passed")
