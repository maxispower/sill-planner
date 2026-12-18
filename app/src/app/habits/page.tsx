"use client";
import {useState} from "react";
import { Garden, useGarden } from "@/components/Garden";

export default function Habits() {
  const garden = useGarden();
  const [days,project]=useState(365);
  return (
    <div className="mx-auto max-w-[1180px] p-4 md:p-10 space-y-5">
      <a href="/forest/" className="float-right rounded-full bg-soft px-4 py-2 text-sm">Forest & trophies →</a>
      <h1 className="font-serif text-4xl">Habits</h1>
      <p>
        Every seven check-ins earn a rest day. Your plant can save three and
        uses them automatically when you miss a scheduled day.
      </p>
      <Garden garden={garden} manage />
      <section className="card p-6 projection">
        <div className="track-row"><h2 className="font-serif text-2xl">A little every day</h2><strong>{days} days</strong></div>
        <p className="label mt-2">See what a daily routine could add up to. These are examples, separate from your logs.</p>
        <input type="range" aria-label="Projection days" min="1" max="365" className="w-full my-6" value={days} onChange={e=>project(Number(e.target.value))}/>
        <div className="track-row">{[["15 pages a day",(15*days).toLocaleString()+" pages"],["30 minutes outside",days/2+" hours"],["One journal entry",days+" entries"]].map(([unit,total])=><div key={unit}><p className="label">{unit}</p><strong className="font-serif text-2xl">{total}</strong></div>)}</div>
      </section>
    </div>
  );
}
