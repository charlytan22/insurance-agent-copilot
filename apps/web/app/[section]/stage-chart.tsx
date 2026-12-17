"use client";

import { Bar, BarChart, LabelList, ResponsiveContainer, XAxis, YAxis } from "recharts";

export function StageChart({data}: {data: {name: string; count: number}[]}) {
  return <figure>
    <figcaption className="sr-only">{data.map(d => d.name + " " + d.count).join(", ")}</figcaption>
    <ResponsiveContainer width="100%" height={245}>
      <BarChart layout="vertical" data={data} margin={{right: 48}}>
        <XAxis type="number" hide/>
        <YAxis type="category" dataKey="name" width={84} axisLine={false} tickLine={false} tick={{fontSize: 13, fill: "#504462"}}/>
        <Bar dataKey="count" fill="#674acd" radius={[0,6,6,0]} barSize={18} isAnimationActive={false}>
          <LabelList dataKey="count" position="right" fill="#211b36" offset={8}/>
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  </figure>;
}
