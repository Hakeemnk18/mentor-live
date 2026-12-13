import Reveal from "../ui/Reveal";
import { ArrowRight, Group, Person } from "../ui/Icons";

const students = ["You", "Student 2", "Student 3", "Student 4"];

const PoolExplainer = () => (
  <section
    aria-labelledby="pool-learning-title"
    className="mx-auto max-w-[1200px] px-5 py-[clamp(72px,9vw,128px)]"
  >
    <div className="grid items-center gap-[clamp(28px,5vw,72px)] lg:grid-cols-2">
      <Reveal stagger className="flex min-w-0 flex-col items-start gap-5">
        <p className="m-0 text-[13px] font-extrabold tracking-[0.16em] text-ml-rust">
          POOL LEARNING
        </p>
        <h2
          id="pool-learning-title"
          className="m-0 font-display text-[clamp(36px,5vw,60px)] leading-none font-extrabold tracking-[-0.04em] text-ml-deep"
        >
          Learn together.
          <br />
          <span className="text-ml-violet">Share the cost.</span>
        </h2>
        <p className="m-0 max-w-[30em] text-[17px] leading-[1.65] text-ml-muted">
          Join a small group for one tutor-led class. Everyone attends the same session,
          and each student pays only their share of that session’s fee.
        </p>
        <a
          href="/book-tutor"
          className="inline-flex min-h-[52px] max-w-full items-center gap-2.5 rounded-full bg-ml-violet px-5 py-3 text-[15px] font-extrabold text-white transition-transform hover:-translate-y-0.5 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ml-violet"
        >
          Find group learning options
          <ArrowRight className="h-[18px] w-[18px] shrink-0" />
        </a>
      </Reveal>

      <Reveal variant="right" delay={140} className="min-w-0">
        <figure className="m-0 rounded-[28px] border border-ml-line bg-white p-[clamp(14px,4vw,32px)] shadow-[0_24px_55px_-30px_rgba(42,22,80,.45)]">
          <div className="flex items-center gap-3 rounded-[18px] bg-ml-deep px-4 py-3.5 text-white">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15">
              <Group className="h-6 w-6" />
            </span>
            <div>
              <p className="m-0 text-xs font-bold text-white/80">One tutor</p>
              <p className="m-0 font-display text-lg leading-tight font-extrabold">One shared class</p>
            </div>
          </div>
          <div aria-hidden="true" className="mx-auto h-4 w-px bg-ml-line" />
          <p className="m-0 text-center text-xs font-extrabold text-ml-deep">
            Four students attend together
          </p>
          <div aria-hidden="true" className="mx-auto mb-2 h-3 w-3/4 border-x border-t border-ml-line" />
          <ul className="m-0 grid list-none grid-cols-4 gap-1.5 p-0 sm:gap-2.5" aria-label="Example group of four students">
            {students.map((student, index) => (
              <li
                key={student}
                className={`flex min-w-0 flex-col items-center gap-1 rounded-xl px-0.5 py-2 text-center ${index === 0 ? "bg-ml-rose text-ml-rust" : "bg-ml-lav text-ml-deep"}`}
              >
                <Person className="h-5 w-5 sm:h-6 sm:w-6" />
                <span className="text-[10px] leading-tight font-extrabold sm:text-xs">{student}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 border-t border-ml-line pt-4">
            <p className="m-0 text-sm font-extrabold text-ml-deep">The session fee is split equally</p>
            <div aria-hidden="true" className="mt-2 grid grid-cols-4 gap-1.5 sm:gap-2.5">
              <span className="h-2 rounded-full bg-ml-coral" />
              <span className="h-2 rounded-full bg-ml-violet" />
              <span className="h-2 rounded-full bg-ml-violet" />
              <span className="h-2 rounded-full bg-ml-violet" />
            </div>
          </div>
          <figcaption className="mt-2 text-xs leading-relaxed text-ml-muted">
            Each student pays one share. This example shows how pooling works, not what a session costs.
          </figcaption>
        </figure>
      </Reveal>
    </div>
  </section>
);

export default PoolExplainer;

