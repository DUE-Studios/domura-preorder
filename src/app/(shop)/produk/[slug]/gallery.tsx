"use client";

import { useRef, useState } from "react";
import { ProductImage, cx } from "@/components/ui";

export function ProductGallery({ images, name }: { images: string[]; name: string }) {
  const [idx, setIdx] = useState(0);
  const scroller = useRef<HTMLDivElement>(null);
  const list = images.length ? images : [null];

  return (
    <div>
      <div className="overflow-hidden rounded-[2rem] border-2 border-ink-900 bg-peach-200 shadow-[0_5px_0_0_#4a2c1a]">
        <div
          ref={scroller}
          className="hide-scrollbar flex snap-x snap-mandatory overflow-x-auto"
          onScroll={(e) => {
            const el = e.currentTarget;
            setIdx(Math.round(el.scrollLeft / el.clientWidth));
          }}
        >
          {list.map((src, i) => (
            <ProductImage
              key={i}
              src={src}
              alt={`${name}${list.length > 1 ? ` — foto ${i + 1}` : ""}`}
              priority={i === 0}
              sizes="(max-width: 768px) 100vw, 560px"
              className="aspect-square w-full flex-none snap-center"
            />
          ))}
        </div>
      </div>
      {list.length > 1 ? (
        <div className="mt-3 flex justify-center gap-2">
          {list.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Foto ${i + 1}`}
              onClick={() => {
                const el = scroller.current;
                if (el) el.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
              }}
              className={cx("h-2.5 rounded-full transition-all", i === idx ? "w-7 bg-orange-500" : "w-2.5 bg-ink-300")}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}
