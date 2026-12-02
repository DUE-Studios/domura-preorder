"use client";

import { useState } from "react";
import { cx } from "./ui";

type Mark = { key: string; label: string; date: string; dateLabel: string };

const DOW = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
const MONTHS = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

function partsWIB(iso: string) {
  const d = new Date(new Date(iso).getTime() + 7 * 3600_000);
  return { y: d.getUTCFullYear(), m: d.getUTCMonth(), day: d.getUTCDate() };
}

export function CalendarCard({ marks }: { marks: Mark[] }) {
  const [active, setActive] = useState(marks[0]?.key);
  const mark = marks.find((m) => m.key === active) ?? marks[0];
  if (!mark) return null;
  const { y, m, day } = partsWIB(mark.date);
  const first = new Date(Date.UTC(y, m, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const prevDays = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const cells: { n: number; muted: boolean }[] = [];
  for (let i = first - 1; i >= 0; i--) cells.push({ n: prevDays - i, muted: true });
  for (let i = 1; i <= daysInMonth; i++) cells.push({ n: i, muted: false });
  while (cells.length % 7 !== 0) cells.push({ n: cells.length - daysInMonth - first + 1, muted: true });

  return (
    <div className="overflow-hidden rounded-[2rem] border-2 border-ink-900 bg-cream-50 shadow-[0_4px_0_0_#4a2c1a]">
      <div className="bg-peach-200 px-5 pb-5 pt-5">
        <div className="mx-auto flex w-fit gap-1 rounded-full p-1" role="tablist" aria-label="Tanggal penting">
          {marks.map((mk) => (
            <button
              key={mk.key}
              role="tab"
              aria-selected={mk.key === mark.key}
              onClick={() => setActive(mk.key)}
              className={cx(
                "rounded-full px-4 py-1.5 font-display text-sm font-semibold transition",
                mk.key === mark.key ? "border-2 border-ink-900 bg-cream-50" : "border-2 border-transparent text-ink-700 hover:bg-cream-200/60",
              )}
            >
              {mk.label}
            </button>
          ))}
        </div>
        <p className="mt-3 text-center font-display text-lg font-semibold">
          {MONTHS[m]} {y}
        </p>
        <div className="mt-3 grid grid-cols-7 gap-y-1.5 text-center text-sm">
          {DOW.map((d) => (
            <span key={d} className="text-xs font-bold text-ink-500">
              {d}
            </span>
          ))}
          {cells.map((c, i) => {
            const hit = !c.muted && c.n === day;
            return (
              <span
                key={i}
                className={cx(
                  "mx-auto grid h-8 w-8 place-items-center rounded-full font-semibold tabular-nums",
                  c.muted && "text-ink-300/70",
                  hit && "bg-orange-500 font-extrabold text-cream-50 ring-2 ring-ink-900",
                )}
                aria-label={hit ? `${mark.label}: ${mark.dateLabel}` : undefined}
              >
                {c.n}
              </span>
            );
          })}
        </div>
      </div>
      <div className="px-5 pb-6">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/illustrations/calendar.svg" alt="" className="mx-auto -mt-1 w-56" />
        <ul className="mt-1 space-y-2.5">
          {marks.map((mk) => (
            <li key={mk.key} className="flex items-center gap-3 font-semibold">
              <span className={cx("h-4 w-4 flex-none rounded-full border-[2.5px] border-orange-500", mk.key === mark.key && "bg-orange-400")} />
              <span>
                {mk.label} <span className="text-ink-500">· {mk.dateLabel}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
