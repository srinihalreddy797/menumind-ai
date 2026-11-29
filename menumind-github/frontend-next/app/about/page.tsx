import { ArrowUpRight, AudioLines, Camera, Eye, ShieldCheck, Sparkles } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { Ornament } from "@/components/art/Ornament";
import { SectionIntro } from "@/components/home/SectionIntro";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { Reveal } from "@/components/motion/Reveal";
import { buttonStyles } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";

export const metadata: Metadata = {
  title: "About this project",
  description: "How MenuMind AI answers questions from each restaurant's own menu: retrieval, tool calling, voice and honest data.",
};

const STEPS = [
  {
    title: "A question arrives",
    text: "Typed, or spoken and turned into text by the browser's own speech recognition. The last few turns of the conversation come with it, so follow-ups make sense.",
  },
  {
    title: "Simple questions are answered directly",
    text: "Clear filters like “vegetarian dishes under ₹300” are matched against the menu in code, with no AI call at all: instant, exact and free.",
  },
  {
    title: "Everything else is grounded first",
    text: "The menu is embedded with all-MiniLM-L6-v2 (run through ONNX, no GPU needed) into ChromaDB. The question is matched against this restaurant's dishes only, and the closest ones become the context.",
  },
  {
    title: "Gemini answers, using menu tools",
    text: "Gemini 3.5 Flash writes the answer from that context, and can call tools to search, filter, look up a dish or recommend, so facts come from the menu rather than the model's memory.",
  },
  {
    title: "Repeats are remembered",
    text: "The same question within an hour is served from a small cache, which keeps the whole project inside the free tier.",
  },
];

const PRINCIPLES = [
  { Icon: Eye, title: "Gaps are shown, never guessed", text: "Missing spice, calories or allergens read “Not listed”. A dish with no allergens listed is never called allergen-free." },
  { Icon: Camera, title: "Photos say what they are", text: "Stock images are labelled “Illustrative photo”. When a restaurant adds its own photo, it's labelled as the real serving." },
  { Icon: ShieldCheck, title: "“Safe for me” stays honest", text: "Badges come only from listed allergens, ingredients, diet and spice; anything unknown says “Check with staff”." },
  { Icon: Sparkles, title: "One restaurant at a time", text: "Each restaurant's assistant only knows its own menu, so it can't mix up dishes from somewhere else." },
];

const STACK = [
  { group: "Frontend", items: ["Next.js 16 (App Router)", "React 19", "Tailwind CSS v4", "Three.js + React Three Fiber", "GSAP, Lenis, Framer Motion"] },
  { group: "Backend", items: ["FastAPI (Python)", "ChromaDB vector store", "all-MiniLM-L6-v2 via ONNX", "Google Gemini 3.5 Flash", "pytest"] },
  { group: "In the browser", items: ["Web Speech API (voice in and out)", "Web Audio (live voice level)", "Camera QR scanning (jsQR)", "View Transitions"] },
];

export default function AboutPage() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="relative z-[1]">
        <Container className="pb-16 pt-32 sm:pt-40">
          <Reveal trigger="load">
            <p className="eyebrow">About this project</p>
            <h1 className="mt-5 max-w-4xl text-balance font-display text-[clamp(3rem,2rem+4vw,5.5rem)] font-medium leading-[0.98] tracking-[-0.02em] text-ink">
              A menu that can <em className="text-shine font-normal italic text-gold">answer back.</em>
            </h1>
            <p className="mt-8 max-w-2xl text-pretty text-lg leading-relaxed text-ink-muted">
              A menu tells you a dish&apos;s name. Guests want to know what&apos;s in it, how hot it is, and whether it&apos;s safe for
              them. MenuMind reads each restaurant&apos;s own menu and answers those questions by text or voice, without
              inventing anything the menu doesn&apos;t say.
            </p>
          </Reveal>
        </Container>

        <Ornament />

        <section aria-labelledby="pipeline" className="py-24 sm:py-32">
          <Container>
            <SectionIntro number="01" eyebrow="How an answer is made" title={<>From question <em className="font-normal italic text-gold">to answer.</em></>}>
              Every reply is grounded in the restaurant&apos;s menu before a word is written.
            </SectionIntro>
            <h2 id="pipeline" className="sr-only">How an answer is made</h2>

            <Reveal className="mt-16">
              <PipelineDiagram />
            </Reveal>

            <ol className="mt-16 grid gap-x-10 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
              {STEPS.map((step, i) => (
                <Reveal as="li" key={step.title} delay={(i % 3) * 0.08}>
                  <p className="font-display text-5xl text-champagne">{String(i + 1).padStart(2, "0")}</p>
                  <h3 className="mt-3 text-xs font-semibold uppercase tracking-[0.24em] text-ink">{step.title}</h3>
                  <p className="mt-3 text-pretty leading-relaxed text-ink-muted">{step.text}</p>
                </Reveal>
              ))}
            </ol>
          </Container>
        </section>

        <Ornament />

        <section className="py-24 sm:py-32">
          <Container className="grid gap-14 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <SectionIntro number="02" eyebrow="Voice and vision" title={<>Ask out loud, <em className="font-normal italic text-gold">or show it.</em></>} />
            </div>
            <div className="grid gap-8 sm:grid-cols-2 lg:col-span-7 lg:pt-16">
              <Reveal>
                <AudioLines className="size-6 text-gold" aria-hidden />
                <h3 className="mt-4 font-display text-2xl text-ink">Voice, free and private</h3>
                <p className="mt-2 leading-relaxed text-ink-muted">
                  Speech is recognised and read aloud by the browser itself (Web Speech API), with no voice API keys. The orb
                  reacts to the real loudness of your voice through the Web Audio API.
                </p>
              </Reveal>
              <Reveal delay={0.08}>
                <Camera className="size-6 text-gold" aria-hidden />
                <h3 className="mt-4 font-display text-2xl text-ink">Identify a dish by photo</h3>
                <p className="mt-2 leading-relaxed text-ink-muted">
                  Snap a plate and Gemini compares it with this restaurant&apos;s dishes only. If nothing on the menu matches,
                  it says so instead of guessing.
                </p>
              </Reveal>
            </div>
          </Container>
        </section>

        <Ornament />

        <section className="py-24 sm:py-32">
          <Container>
            <SectionIntro number="03" eyebrow="Principles" title={<>Honest by <em className="font-normal italic text-gold">design.</em></>} />
            <ul className="mt-14 grid gap-6 sm:grid-cols-2">
              {PRINCIPLES.map(({ Icon, title, text }, i) => (
                <Reveal as="li" key={title} delay={(i % 2) * 0.08} className="surface rounded-[1.75rem] p-7">
                  <Icon className="size-6 text-gold" aria-hidden />
                  <h3 className="mt-4 font-display text-2xl text-ink">{title}</h3>
                  <p className="mt-2 leading-relaxed text-ink-muted">{text}</p>
                </Reveal>
              ))}
            </ul>
          </Container>
        </section>

        <Ornament />

        <section className="py-24 sm:py-32">
          <Container>
            <SectionIntro number="04" eyebrow="Built with" title={<>The <em className="font-normal italic text-gold">kitchen.</em></>}>
              Everything runs on free tiers: no paid APIs, no billing.
            </SectionIntro>
            <div className="mt-14 grid gap-10 md:grid-cols-3">
              {STACK.map((column, i) => (
                <Reveal key={column.group} delay={i * 0.08}>
                  <h3 className="text-[11px] font-semibold uppercase tracking-[0.24em] text-amber">{column.group}</h3>
                  <ul className="mt-4 divide-y divide-line border-y border-line">
                    {column.items.map((item) => (
                      <li key={item} className="py-3 font-display text-xl text-ink">
                        {item}
                      </li>
                    ))}
                  </ul>
                </Reveal>
              ))}
            </div>
            <Reveal className="mt-16 flex flex-wrap gap-3">
              <Link href="/#restaurants" className={buttonStyles({ className: "group" })}>
                Try it with a restaurant
                <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
              </Link>
              <Link href="/#assistant" className={buttonStyles({ variant: "secondary" })}>
                Ask the assistant
              </Link>
            </Reveal>
          </Container>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}

/** Question → API → (direct answer | retrieval + Gemini with tools) → answer. Theme-aware via tokens. */
function PipelineDiagram() {
  const box = "fill-[var(--color-surface)] stroke-[var(--color-line)]";
  const label = "fill-[var(--color-ink)] font-display text-[22px]";
  const small = "fill-[var(--color-ink-muted)] text-[13px]";
  const arrow = "stroke-[var(--color-accent)]";
  return (
    <figure className="overflow-x-auto">
      <svg viewBox="0 0 1100 330" role="img" aria-labelledby="diagram-title" className="mx-auto min-w-[760px] max-w-5xl">
        <title id="diagram-title">
          A question goes from the guest to the FastAPI backend. Simple filters are answered directly from the menu; other
          questions are matched against the restaurant&apos;s dishes in ChromaDB, then Gemini writes the answer using menu tools.
          The answer returns as text and, optionally, speech.
        </title>
        <defs>
          <marker id="arrowhead" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 Z" className="fill-[var(--color-accent)]" />
          </marker>
        </defs>

        {/* Guest */}
        <rect x="10" y="125" width="170" height="80" rx="22" className={box} strokeWidth="1.2" />
        <text x="95" y="160" textAnchor="middle" className={label}>Guest</text>
        <text x="95" y="184" textAnchor="middle" className={small}>text or voice</text>

        {/* API */}
        <rect x="250" y="125" width="190" height="80" rx="22" className={box} strokeWidth="1.2" />
        <text x="345" y="160" textAnchor="middle" className={label}>FastAPI /chat</text>
        <text x="345" y="184" textAnchor="middle" className={small}>+ last 8 turns</text>

        {/* Direct */}
        <rect x="520" y="20" width="250" height="80" rx="22" className={box} strokeWidth="1.2" />
        <text x="645" y="55" textAnchor="middle" className={label}>Direct menu answer</text>
        <text x="645" y="79" textAnchor="middle" className={small}>exact filters, no AI call</text>

        {/* Retrieval */}
        <rect x="520" y="230" width="250" height="80" rx="22" className={box} strokeWidth="1.2" />
        <text x="645" y="265" textAnchor="middle" className={label}>ChromaDB retrieval</text>
        <text x="645" y="289" textAnchor="middle" className={small}>MiniLM embeddings · this menu only</text>

        {/* Gemini */}
        <rect x="830" y="230" width="250" height="80" rx="22" className={box} strokeWidth="1.2" />
        <text x="955" y="265" textAnchor="middle" className={label}>Gemini + menu tools</text>
        <text x="955" y="289" textAnchor="middle" className={small}>search · filter · details · recommend</text>

        {/* Answer */}
        <rect x="830" y="20" width="250" height="80" rx="22" className="fill-[var(--color-gold)] stroke-none" />
        <text x="955" y="55" textAnchor="middle" className="fill-[var(--color-bg)] font-display text-[22px]">Answer</text>
        <text x="955" y="79" textAnchor="middle" className="fill-[var(--color-bg)] text-[13px] opacity-80">text · spoken aloud · cached 1 h</text>

        <g fill="none" strokeWidth="1.6" strokeLinecap="round" markerEnd="url(#arrowhead)" className={arrow}>
          <path d="M180 165 H244" pathLength={1} className={`${arrow} contour-draw`} />
          <path d="M440 150 C480 150 480 60 514 60" pathLength={1} className={`${arrow} contour-draw`} style={{ animationDelay: "0.3s" }} />
          <path d="M440 180 C480 180 480 270 514 270" pathLength={1} className={`${arrow} contour-draw`} style={{ animationDelay: "0.3s" }} />
          <path d="M770 270 H824" pathLength={1} className={`${arrow} contour-draw`} style={{ animationDelay: "0.6s" }} />
          <path d="M955 230 V106" pathLength={1} className={`${arrow} contour-draw`} style={{ animationDelay: "0.9s" }} />
          <path d="M770 60 H824" pathLength={1} className={`${arrow} contour-draw`} style={{ animationDelay: "0.6s" }} />
        </g>
        <text x="482" y="112" textAnchor="middle" className={small}>simple</text>
        <text x="482" y="226" textAnchor="middle" className={small}>open-ended</text>
      </svg>
    </figure>
  );
}
