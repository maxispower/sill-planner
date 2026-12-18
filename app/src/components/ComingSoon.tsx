"use client";
import { useApp } from "./AppProvider";
import { Svg } from "./Svg";
import { plantSVG, type PlantType } from "@/lib/art";

export function ComingSoon({ title, line, step, plant = "fern" }: { title: string; line: string; step: number; plant?: PlantType }) {
  const { palette, ready } = useApp();
  return (
    <div className="mx-auto max-w-[760px] px-4 sm:px-6 md:px-10 pt-10 md:pt-16">
      <h1 className="font-serif text-[34px] md:text-[42px] tracking-tight">{title}</h1>
      <div className="card mt-6 p-8 flex flex-col sm:flex-row items-center gap-6">
        <div className="art w-36 h-36 shrink-0">{ready && <Svg className="h-full" html={plantSVG(plant, 1, palette)} />}</div>
        <div>
          <p className="text-lg">{line}</p>
          <p className="label mt-2">Still growing. Arrives in Step {step}.</p>
        </div>
      </div>
    </div>
  );
}
