import Link from 'next/link';
import { Navbar } from '@/components/Navbar';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Spotlight } from '@/components/aceternity/spotlight';
import { NumberTicker } from '@/components/aceternity/number-ticker';
import { BackgroundGradient } from '@/components/aceternity/background-gradient';
import { ShimmerButton } from '@/components/aceternity/shimmer-button';
import { STYLES } from '@/lib/styles-data';
import { ArrowRight, Sparkles, Zap, Check } from 'lucide-react';

/* ── Hero before/after demo ── */
function HeroDemo() {
  return (
    <BackgroundGradient containerClassName="w-full max-w-2xl mx-auto rounded-2xl" className="bg-background rounded-2xl overflow-hidden">
      <div className="aspect-[16/10] relative">
        <div className="absolute inset-0 bg-gradient-to-br from-stone-300 via-stone-200 to-amber-100 dark:from-stone-700 dark:via-stone-600 dark:to-amber-900 flex items-end pb-6 pl-6">
          <div className="space-y-1.5">
            <div className="w-32 h-4 bg-stone-400/40 rounded" />
            <div className="w-20 h-3 bg-stone-400/30 rounded" />
          </div>
        </div>
        <div
          className="absolute inset-0 bg-gradient-to-br from-slate-700 via-stone-800 to-zinc-900 flex items-end pb-6 justify-end pr-6"
          style={{ clipPath: 'inset(0 0 0 45%)' }}
        >
          <div className="space-y-1.5 text-right">
            <div className="w-24 h-4 bg-amber-400/50 rounded ml-auto" />
            <div className="w-16 h-3 bg-amber-300/30 rounded ml-auto" />
          </div>
        </div>
        <div className="absolute inset-y-0 left-[45%] w-0.5 bg-white shadow-md pointer-events-none" />
        <div className="absolute top-1/2 left-[45%] -translate-x-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white shadow-lg flex items-center justify-center pointer-events-none">
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
            <path d="M6 9H2M2 9L4 7M2 9L4 11M12 9H16M16 9L14 7M16 9L14 11" stroke="#888" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <span className="absolute top-3 left-3 bg-black/50 text-white text-xs font-medium px-2.5 py-1 rounded-full">Before</span>
        <span className="absolute top-3 right-3 bg-white/90 text-stone-800 text-xs font-medium px-2.5 py-1 rounded-full shadow-sm">After · Industrial</span>
      </div>
      <div className="bg-background px-4 py-3 flex items-center justify-between border-t border-border">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
          <span className="text-xs text-muted-foreground">Generated in 8.2s</span>
        </div>
        <Badge variant="secondary" className="text-xs bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950 dark:text-amber-300">
          Industrial Style
        </Badge>
      </div>
    </BackgroundGradient>
  );
}

/* ── Style grid ── */
const styleGradients: Record<string, string> = {
  modern: 'from-slate-200 to-zinc-200 dark:from-slate-700 dark:to-zinc-700',
  scandinavian: 'from-amber-50 to-orange-100 dark:from-amber-900 dark:to-orange-900',
  minimalist: 'from-white to-gray-100 dark:from-gray-800 dark:to-gray-900',
  industrial: 'from-zinc-700 to-stone-700',
  japandi: 'from-stone-300 to-green-100 dark:from-stone-700 dark:to-green-900',
  coastal: 'from-sky-200 to-cyan-100 dark:from-sky-800 dark:to-cyan-900',
  bohemian: 'from-amber-300 to-red-200 dark:from-amber-700 dark:to-red-800',
  luxury: 'from-yellow-800 to-neutral-800',
};

function StylePreviewGrid() {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-3xl mx-auto">
      {STYLES.map((style) => (
        <Link
          key={style.slug}
          href={`/editor?style=${style.slug}`}
          className="group rounded-xl overflow-hidden border border-border hover:border-amber-400 hover:shadow-md transition-all duration-200"
        >
          <div className={`h-24 bg-gradient-to-br transition-transform duration-300 group-hover:scale-105 ${styleGradients[style.slug] ?? 'from-stone-200 to-stone-300'}`} />
          <div className="bg-card px-3 py-2">
            <p className="text-xs font-semibold text-card-foreground">{style.name}</p>
            <p className="text-[10px] text-muted-foreground mt-0.5 truncate">{style.description}</p>
          </div>
        </Link>
      ))}
    </div>
  );
}

/* ── Pricing card ── */
interface PricingCardProps {
  tier: string;
  price: string;
  annualNote?: string;
  renders: string;
  features: string[];
  highlighted?: boolean;
  cta?: string;
}

function PricingCard({ tier, price, annualNote, renders, features, highlighted, cta = 'Get started' }: PricingCardProps) {
  const inner = (
    <div className={`relative rounded-2xl p-6 flex flex-col gap-4 h-full ${highlighted ? 'bg-card' : 'bg-card border border-border'}`}>
      {highlighted && (
        <div className="absolute -top-3 left-1/2 -translate-x-1/2">
          <Badge className="bg-amber-500 text-white text-xs px-3 shadow">Most popular</Badge>
        </div>
      )}
      <div>
        <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">{tier}</p>
        <div className="flex items-baseline gap-1 mt-1">
          <span className="text-4xl font-bold font-heading text-foreground">{price}</span>
          {price !== 'Free' && <span className="text-muted-foreground text-sm">/mo</span>}
        </div>
        {annualNote && <p className="text-xs text-muted-foreground mt-1">{annualNote}</p>}
      </div>
      <p className="text-sm text-foreground font-medium">{renders}</p>
      <ul className="space-y-2 flex-1">
        {features.map((f) => (
          <li key={f} className="flex items-start gap-2 text-sm text-muted-foreground">
            <Check className="w-4 h-4 text-green-500 mt-0.5 shrink-0" />
            {f}
          </li>
        ))}
      </ul>
      <Link href="/editor">
        <Button className={`w-full ${highlighted ? 'bg-amber-500 hover:bg-amber-600 text-white' : 'bg-foreground text-background hover:opacity-90'}`}>
          {cta}
        </Button>
      </Link>
    </div>
  );

  return highlighted ? (
    <BackgroundGradient containerClassName="rounded-2xl h-full" className="rounded-2xl h-full">
      {inner}
    </BackgroundGradient>
  ) : inner;
}

/* ── Stats ── */
function Stats() {
  return (
    <div className="flex flex-wrap justify-center gap-10 py-8">
      {[
        { value: 12400, suffix: '+', label: 'Rooms redesigned' },
        { value: 8, suffix: 's', label: 'Avg. render time' },
        { value: 98, suffix: '%', label: 'Satisfaction rate' },
      ].map(({ value, suffix, label }) => (
        <div key={label} className="text-center">
          <p className="text-3xl font-bold font-heading text-foreground tabular-nums">
            <NumberTicker value={value} />
            {suffix}
          </p>
          <p className="text-sm text-muted-foreground mt-1">{label}</p>
        </div>
      ))}
    </div>
  );
}

/* ── Page ── */
export default function LandingPage() {
  return (
    <div className="flex flex-col min-h-screen bg-background">
      <Navbar />

      {/* Hero */}
      <section className="relative flex-1 flex flex-col items-center justify-center gap-8 px-4 py-16 sm:py-24 text-center overflow-hidden">
        <Spotlight className="-top-40 left-0 md:left-60 md:-top-20" fill="oklch(0.75 0.15 60)" />

        <div className="relative z-10 flex flex-col items-center gap-8">
          <Badge variant="outline" className="gap-1.5 border-amber-200 text-amber-700 bg-amber-50 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-800 text-xs px-3">
            <Sparkles className="w-3 h-3" />
            Powered by Flux.1 Kontext AI
          </Badge>

          <div className="max-w-3xl space-y-4">
            <h1 className="text-5xl sm:text-7xl font-bold font-heading text-foreground leading-tight tracking-tight">
              Redesign any room{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-500 to-orange-500">
                in seconds
              </span>
            </h1>
            <p className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
              Upload a photo, pick a style, and watch AI transform your room — keeping your
              walls, windows, and layout exactly as they are.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 items-center">
            <Link href="/editor">
              <ShimmerButton
                background="linear-gradient(135deg, #f59e0b, #f97316)"
                shimmerColor="rgba(255,255,255,0.4)"
                borderRadius="12px"
                className="text-base px-8 h-12 font-semibold rounded-xl shadow-lg"
              >
                Redesign my room free
                <ArrowRight className="w-4 h-4" />
              </ShimmerButton>
            </Link>
            <p className="text-sm text-muted-foreground">No account needed · First render free</p>
          </div>

          <HeroDemo />

          <Stats />
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="py-20 px-4 bg-muted/40">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl sm:text-4xl font-bold font-heading text-foreground">How it works</h2>
            <p className="text-muted-foreground mt-2">Three steps from photo to redesigned room</p>
          </div>
          <div className="grid sm:grid-cols-3 gap-10">
            {[
              { step: '1', icon: <Zap className="w-6 h-6 text-amber-500" />, title: 'Upload your room', desc: 'Drag & drop or snap a photo. Works with any room — living room, bedroom, office, kitchen.' },
              { step: '2', icon: <Sparkles className="w-6 h-6 text-amber-500" />, title: 'Pick a style', desc: 'Choose from 8 curated styles — Modern, Scandinavian, Japandi, Coastal, and more.' },
              { step: '3', icon: <ArrowRight className="w-6 h-6 text-amber-500" />, title: 'Get your redesign', desc: "AI preserves your room's real structure while transforming the style. Download in HD." },
            ].map(({ step, icon, title, desc }) => (
              <div key={step} className="flex flex-col items-center text-center gap-4">
                <div className="relative">
                  <div className="w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-950 border border-amber-100 dark:border-amber-900 flex items-center justify-center shadow-sm">
                    {icon}
                  </div>
                  <div className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-foreground text-background text-xs font-bold flex items-center justify-center">
                    {step}
                  </div>
                </div>
                <h3 className="text-foreground font-semibold text-lg font-heading">{title}</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Style gallery */}
      <section className="py-20 px-4">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-10">
            <h2 className="text-3xl sm:text-4xl font-bold font-heading text-foreground">8 curated design styles</h2>
            <p className="text-muted-foreground mt-2">Click any style to try it in the editor</p>
          </div>
          <StylePreviewGrid />
        </div>
      </section>

      {/* Real estate */}
      <section className="py-20 px-4 bg-foreground text-background">
        <div className="max-w-4xl mx-auto text-center space-y-6">
          <Badge className="bg-amber-500 text-white text-xs px-3">For real estate agents</Badge>
          <h2 className="text-3xl sm:text-4xl font-bold font-heading leading-tight">
            Virtual staging at a fraction<br />of the cost
          </h2>
          <p className="text-foreground/70 text-lg max-w-2xl mx-auto">
            Stage empty listings digitally. No photographer, no furniture rental — upload and
            transform in seconds.
          </p>
          <div className="flex flex-wrap justify-center gap-5 text-sm text-foreground/70 pt-2">
            {['Save $500–2,000 per listing', 'Turnaround in minutes', '"Digitally staged" label included'].map((f) => (
              <div key={f} className="flex items-center gap-2">
                <Check className="w-4 h-4 text-amber-400 shrink-0" />
                {f}
              </div>
            ))}
          </div>
          <div className="pt-2">
            <Link href="/editor">
              <ShimmerButton
                background="linear-gradient(135deg, #f59e0b, #f97316)"
                shimmerColor="rgba(255,255,255,0.4)"
                borderRadius="12px"
                className="text-base px-8 h-12 font-semibold rounded-xl mx-auto"
              >
                Try virtual staging free
              </ShimmerButton>
            </Link>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-20 px-4 bg-muted/40">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl sm:text-4xl font-bold font-heading text-foreground">Simple, transparent pricing</h2>
            <p className="text-muted-foreground mt-2">Start free. Upgrade when you need more.</p>
          </div>
          <div className="grid sm:grid-cols-3 gap-6 items-start">
            <PricingCard
              tier="Free"
              price="Free"
              renders="~6 renders / day"
              features={['Restyle any room', 'All 8 design styles', 'Watermarked output', 'Standard quality']}
              cta="Start free"
            />
            <PricingCard
              tier="Starter"
              price="$19"
              annualNote="$15/mo billed annually"
              renders="150 renders / month"
              features={['No watermark', 'HD quality downloads', 'Private renders', 'All 8 styles', 'Priority queue']}
              highlighted
            />
            <PricingCard
              tier="Pro"
              price="$49"
              annualNote="$39/mo billed annually"
              renders="600 renders / month"
              features={['Everything in Starter', 'Virtual staging mode', 'Commercial license', '4-variation batches', 'Top priority queue']}
            />
          </div>
          <p className="text-center text-sm text-muted-foreground mt-6">
            Need more? Credit packs: $9 / 100 renders · $19 / 250 · $49 / 750
          </p>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-10 px-4 border-t border-border">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-2 font-semibold text-foreground">
            <div className="w-6 h-6 rounded-md bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center">
              <Sparkles className="w-3 h-3 text-white" />
            </div>
            Roomly
          </div>
          <div className="flex gap-5">
            <Link href="/privacy" className="hover:text-foreground transition-colors">Privacy</Link>
            <Link href="/terms" className="hover:text-foreground transition-colors">Terms</Link>
            <Link href="/#pricing" className="hover:text-foreground transition-colors">Pricing</Link>
          </div>
          <p>© {new Date().getFullYear()} Roomly. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
