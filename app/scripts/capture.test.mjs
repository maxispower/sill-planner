import {capture,captureLine} from "../src/lib/capture.ts";
import assert from "node:assert/strict";
const HABITS=[{name:"Gym",id:"a"},{name:"read 20 pages",id:"b"},{name:"Morning walk",id:"w"},{name:"Tidy my desk",id:"t"}];
const BOOKS=[{id:"k1",title:"The Salt Road",status:"reading",updatedAt:2,pages:320,pagesRead:100},{id:"k2",title:"Wild Roses",status:"reading",updatedAt:1,pages:280,pagesRead:0}];
const NOW=new Date(2026,11,17,8);
const run=s=>capture(s,NOW,HABITS,BOOKS);
const line=s=>captureLine(s,NOW,HABITS,BOOKS).map(d=>d.kind);
const groups={
 Calendar:["Dentist fri 3pm","Dinner tomorrow 7pm","Meeting 13:30","Laundry Sunday","Call today","Yoga next monday 8am","Lunch 1-2pm","Breakfast tomorrow","Team sync Thursday at noon","Birthday Jan 23","Run 6am for 45 minutes","Vet Dec 20 11am"],
 Expense:["Groceries $42","42 dollars","spent 12 on lunch","₹300 taxi","Tea £3","paid 55","inr 99"],
 Income:["earned 90","salary $200","received 55"],
 Water:["2 glasses","drank water","water 3","a glass of water","drank 2 glasses of water"],
 Habit:["gym","Read 20 pages","did my walk","walked this morning done","morning walk","tidied my desk","finished tidy desk"],
 Journal:["Journal: Great morning","I feel happy because Sam called","Feeling calm","grateful for friends"],
 Mood:["I feel happy","feeling great","I'm tired","mood: okay","felt awful today","so good!"],
 Sleep:["slept 7 hours","sleep 6.5h","slept for 8 hours","9 hours of sleep"],
 Reading:["read 15 pages","Read 30 pages of wild roses","I read 12 pages"],
 "To-do":["renew passport","buy milk","email Joe","book tickets","fix bike","clean desk","call mum","walk the dog","good luck card for Sam"]
};
let count=0;
for(const [kind,phrases] of Object.entries(groups))for(const s of phrases){assert.equal(run(s).kind,kind,s);count++}
assert.equal(run("dentist fri 3pm").date,"2026-12-18");
assert.equal(run("dentist fri 3pm").clock,"15:00");
assert.equal(run("Run 6am for 45 minutes").minutes,45);
assert.equal(run("feeling great").face,5);assert.equal(run("I'm tired").face,2);assert.equal(run("felt awful today").face,1);
assert.equal(run("slept 6.5 hours").hours,6.5);
assert.equal(run("read 15 pages").bookId,"k1");assert.equal(run("Read 30 pages of wild roses").bookId,"k2");assert.equal(run("read 30 pages").pages,30);
assert.equal(run("did my walk").habitId,"w");assert.equal(run("tidied my desk").habitId,"t");
const splits={
 "Dentist fri 3pm and buy milk":["Calendar","To-do"],
 "did my walk and spent $5 on coffee":["Habit","Expense"],
 "slept 7 hours and feeling great":["Sleep","Mood"],
 "buy milk and call mum":["To-do","To-do"],
 "2 glasses of water; read 10 pages":["Water","Reading"],
 "Lunch with Sam and Leo tomorrow":["Calendar"],
 "Fish and chips $12":["Expense"],
 "buy milk and eggs":["To-do"],
 "call Sam and Leo":["To-do"],
 "note: milk and eggs":["Note"],
 "Journal: tired and happy":["Journal"],
};
for(const [s2,want] of Object.entries(splits)){assert.deepEqual(line(s2),want,s2);count++}
assert.equal(captureLine("Dentist fri 3pm and buy milk",NOW,HABITS,BOOKS)[1].title,"buy milk");
console.log(count,"passed")
