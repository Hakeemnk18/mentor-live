import { useState } from "react";
import { Link } from "react-router-dom";
import Bear from "../ui/Bear";
import { ArrowRight, Check, Person } from "../ui/Icons";

const FEE_SHARES = {
  1: ["You pay the full session fee", "It’s just you and the tutor."],
  2: ["You pay half the session fee", "Two learners split the fee equally."],
  3: ["You pay one third of the session fee", "Three learners split the fee equally."],
  4: ["You pay one quarter of the session fee", "Four learners split the fee equally."],
  5: ["You pay one fifth of the session fee", "Five learners split the fee equally."],
} as const;
const BENEFITS = {
  1: ["Learn at your own pace","Spend more time on tricky topics"],
  2: ["Work through problems with a partner","Compare answers and spot mistakes"],
  3: ["See different ways to solve a problem","Explain your approach to classmates"],
  4: ["Compare solutions as a group","Build on each other's ideas"],
  5: ["Learn from other learners' questions","Hear more viewpoints on the same topic"],
} as const;
const SIZES = [1, 2, 3, 4, 5] as const;
const SEATS = [2, 1, 3, 0, 4];

export default function CombinedPoolSection() {
  const [size, setSize] = useState<(typeof SIZES)[number]>(3);

  return (
    <section id="pool-learning" aria-labelledby="pool-learning-title" className="relative isolate mt-[clamp(40px,6vw,88px)] overflow-hidden bg-ml-night text-white">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_left,rgba(146,98,245,.42),transparent_62%)]" />
      <div className="mx-auto flex max-w-[1200px] flex-col gap-4 px-5 py-[clamp(56px,8vw,100px)] lg:grid lg:grid-cols-[0.94fr_1.06fr] lg:items-center lg:gap-12">
        <div className="contents lg:flex lg:min-w-0 lg:flex-col lg:gap-5">
          <div className="order-1 grid gap-3 lg:order-none">
            <p className="m-0 text-[13px] font-extrabold tracking-[0.16em] text-ml-peach">POOL LEARNING</p>
            <h2 id="pool-learning-title" className="m-0 font-display text-[clamp(34px,5vw,58px)] leading-none font-extrabold tracking-[-0.04em]">
              Learn together.<br /><span className="text-ml-coral">Share the cost.</span>
            </h2>
            <p className="m-0 max-w-[34em] text-[16px] leading-relaxed text-ml-soft sm:text-[17px]">
              Book one tutor for yourself, or share the same lesson and its fee with up to four other learners.
            </p>
          </div>

          <div className="order-3 rounded-[22px] border border-white/15 bg-white/8 px-4 py-3.5 sm:px-5 lg:order-none" aria-live="polite" aria-atomic="true">
            <p className="m-0 text-[11px] font-extrabold tracking-[0.13em] text-ml-soft">HOW THE FEE IS SHARED</p>
            <p data-pooling-fee className="mt-1.5 mb-0 font-display text-lg leading-snug font-extrabold text-ml-peach sm:text-xl">{FEE_SHARES[size][0]}</p>
            <p className="mt-1 mb-0 text-sm text-ml-soft">{FEE_SHARES[size][1]}</p>
          </div>

          <ul className="order-5 m-0 grid list-none gap-2 p-0 text-sm font-bold text-ml-soft lg:order-none">
            {BENEFITS[size].map((item) => (
              <li key={item} className="flex items-center gap-2.5">
                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/10 text-ml-peach">
                  <Check className="h-3.5 w-3.5" />
                </span>
                {item}
              </li>
            ))}
          </ul>

          <Link to="/book-tutor" className="order-6 inline-flex min-h-[50px] items-center justify-center gap-2 self-start rounded-full bg-ml-coral px-5 py-2 text-center text-sm font-extrabold text-ml-deep transition-transform hover:-translate-y-0.5 hover:text-ml-deep focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white motion-reduce:transition-none lg:order-none">
            {size === 1 ? "Book 1-on-1" : "Find group learning options"}
            <ArrowRight className="h-5 w-5 shrink-0" />
          </Link>
        </div>

        <div className="contents lg:flex lg:min-w-0 lg:flex-col lg:gap-3">
          <div className="order-2 lg:order-none">
            <p className="mt-0 mb-2 text-sm font-extrabold">How many learners, including you?</p>
            <div role="group" aria-label="Number of learners" className="grid grid-cols-5 gap-1.5 rounded-full border border-white/15 bg-white/8 p-1.5">
              {SIZES.map((n) => (
                <button key={n} type="button" aria-label={n === 1 ? "1 learner" : n + " learners"} aria-pressed={size === n} onClick={() => setSize(n)}
                  className={"h-11 min-w-0 cursor-pointer rounded-full text-base font-extrabold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ml-peach motion-reduce:transition-none " + (size === n ? "bg-white text-ml-deep" : "text-ml-soft hover:bg-white/10 hover:text-white")}>
                  {n}
                </button>
              ))}
            </div>
          </div>

          <div className="order-4 flex flex-col items-center gap-3 rounded-[28px] bg-ml-page px-[clamp(16px,3vw,30px)] py-[clamp(18px,3vw,28px)] text-ml-ink lg:order-none">
            <div className="flex w-full flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-extrabold tracking-[0.13em] text-ml-muted">{size === 1 ? "YOUR PRIVATE CLASS" : "YOUR SHARED CLASS"}</span>
              <span data-pooling-room className="rounded-full bg-ml-lav px-3 py-1.5 text-xs font-extrabold text-ml-deep">{size === 1 ? "1 learner" : size + " learners"}</span>
            </div>
            <div className="flex flex-col items-center gap-1">
              <div className="w-[66px] sm:w-[86px]"><Bear pose="guide" /></div>
              <div className="h-1.5 w-20 rounded-full bg-[#DCD3EE]" />
              <span className="text-xs font-bold text-ml-muted">Your tutor</span>
            </div>
            <div className="grid w-full max-w-[340px] grid-cols-5 gap-2" aria-hidden="true">
              {SEATS.map((seat, index) => {
                const isYou = seat === 0;
                const occupied = seat < size;
                return (
                  <div key={seat} data-pooling-seat={occupied ? "filled" : "empty"} className={"aspect-square rounded-[30%] border-2 flex items-center justify-center transition-[scale,background-color,border-color,color] duration-500 motion-reduce:transition-none " + (isYou ? "border-transparent bg-ml-coral text-ml-deep" : occupied ? "scale-100 border-transparent bg-ml-ice text-ml-plum" : "scale-75 border-dashed border-[#DCD3EE] bg-transparent text-transparent")} style={{ transitionDelay: index * 25 + "ms" }}>
                    <Person className="h-[55%] w-[55%]" fill="currentColor" />
                  </div>
                );
              })}
            </div>
            <p className="m-0 flex items-center gap-2 text-xs font-bold text-ml-muted"><span className="h-2.5 w-2.5 rounded bg-ml-coral" /> That&apos;s you</p>
          </div>
        </div>
      </div>
    </section>
  );
}
