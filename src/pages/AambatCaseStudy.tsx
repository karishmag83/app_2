import { useEffect, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Maximize2, X } from 'lucide-react'
import CanViewer from '@/components/aambat/CanViewer'
import CaseStudyAssistant from '@/components/case-study/CaseStudyAssistant'
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { AAMBAT, AAMBAT_FLAVOURS, AAMBAT_IMAGES as IMG, AAMBAT_NUMBERS, type AambatImage } from '@/data/aambat'
import { CASE_SUMMARIES } from '@/data/caseStudies'

const SITE_TITLE = 'Karishma Gawali — Product Designer & Developer'

/** One piece of artwork at the full content width, always whole and unframed. */
function Artwork({ image, eager = false }: { image: AambatImage; eager?: boolean }) {
  const picture = (
    <img
      src={image.src}
      alt={image.alt}
      width={image.width}
      height={image.height}
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={eager ? 'high' : undefined}
      decoding="async"
      className="block h-auto w-full"
    />
  )
  if (!image.svg) return picture

  return (
    <Dialog>
      <DialogTrigger className="block w-full cursor-zoom-in text-left">
        {picture}
        <span className="flex min-h-11 items-center gap-2 text-sm font-medium" style={{ color: 'var(--primary-color)' }}>
          <Maximize2 className="h-4 w-4" aria-hidden="true" />
          View larger
        </span>
      </DialogTrigger>
      {/* Sits above the Summarize dock (z-index 70) */}
      <DialogContent
        showCloseButton={false}
        aria-describedby={undefined}
        className="inset-0 z-[100] flex h-dvh max-w-none translate-x-0 translate-y-0 flex-col gap-0 rounded-none border-0 bg-white p-0 shadow-none sm:max-w-none"
      >
        <DialogTitle className="sr-only">Enlarged artwork</DialogTitle>
        <div className="flex shrink-0 justify-end p-2">
          <DialogClose className="flex h-11 w-11 items-center justify-center rounded-full text-gray-900" aria-label="Close enlarged view">
            <X className="h-5 w-5" aria-hidden="true" />
          </DialogClose>
        </div>
        {/* Wider than a phone on purpose, so the small print is readable: swipe or use arrow keys to pan */}
        <div tabIndex={0} role="group" aria-label="Artwork, scrollable" className="flex min-h-0 flex-1 overflow-auto -outline-offset-2">
          <img
            src={image.svg}
            alt={image.alt}
            width={image.width}
            height={image.height}
            className="m-auto h-auto w-[1100px] max-w-none shrink-0 lg:w-[min(100%,calc((100dvh-4rem)*1.8))]"
          />
        </div>
      </DialogContent>
    </Dialog>
  )
}

const muted = { color: 'var(--muted-color)' }

/** Text beside the artwork on large screens ("split"), or above it ("stack"). */
function Section({ title, images = [], layout = 'stack', details, children }: {
  title: string
  images?: AambatImage[]
  layout?: 'split' | 'stack'
  /** Supporting facts, shown under the text. */
  details?: { term: string; text: string }[]
  children: ReactNode
}) {
  const split = layout === 'split'
  return (
    <section className={`pt-16 lg:pt-24 ${split ? 'lg:grid lg:grid-cols-2 lg:items-center lg:gap-12' : ''}`}>
      <div>
        <h2 className="mb-4 font-display text-2xl font-bold sm:text-3xl">{title}</h2>
        <p className="max-w-[65ch] leading-relaxed sm:text-lg" style={muted}>{children}</p>
        {details && (
          <dl className={`mt-6 grid gap-x-8 gap-y-5 ${split ? 'sm:grid-cols-2 lg:grid-cols-1' : 'sm:grid-cols-2 lg:grid-cols-3'}`}>
            {details.map(d => (
              <div key={d.term}>
                <dt className="font-medium">{d.term}</dt>
                <dd className="mt-1 text-sm leading-relaxed" style={muted}>{d.text}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
      {images.length > 0 && (
        <div className={`mt-8 space-y-6 ${split ? 'lg:mt-0' : ''}`}>
          {images.map(image => <Artwork key={image.src} image={image} />)}
        </div>
      )}
    </section>
  )
}

export default function AambatCaseStudy() {
  const navigate = useNavigate()

  useEffect(() => {
    window.scrollTo(0, 0)
    document.title = AAMBAT.pageTitle
    return () => { document.title = SITE_TITLE }
  }, [])

  const backButton = (label: string) => (
    <button
      type="button"
      onClick={() => navigate('/')}
      className="flex min-h-11 items-center gap-2 text-sm font-medium"
      style={{ color: 'var(--text-color)' }}
    >
      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
      {label}
    </button>
  )

  return (
    <div className="min-h-screen" style={{ backgroundColor: 'var(--bg-color)', color: 'var(--text-color)' }}>
      <main className="mx-auto max-w-5xl px-5 pb-16 sm:px-6 lg:pb-24">
        <div className="pt-6">{backButton('Back')}</div>

        <header className="pt-8 lg:pt-12">
          <div className="lg:grid lg:grid-cols-2 lg:items-center lg:gap-12">
            <div>
              <p className="mb-3 text-sm font-medium uppercase tracking-wider" style={{ color: 'var(--primary-color)' }}>
                {AAMBAT.label}
              </p>
              <h1 className="mb-4 font-display text-5xl font-bold sm:text-6xl lg:text-7xl">{AAMBAT.title}</h1>
              <p className="max-w-[45ch] text-lg leading-relaxed sm:text-xl">{AAMBAT.tagline}</p>
              <p className="mt-4 max-w-[65ch] leading-relaxed" style={muted}>
                Designed for RimZim, from the name and identity to packaging, a campaign and branded items.
              </p>
            </div>
            <div className="mt-8 lg:mt-0">
              <Artwork image={IMG.cover} eager />
            </div>
          </div>
          <dl className="mt-10 grid grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-4">
            {AAMBAT.facts.map(fact => (
              <div key={fact.label}>
                <dt className="mb-1 text-sm" style={{ color: 'var(--muted-color)' }}>{fact.label}</dt>
                <dd className="font-medium">{fact.value}</dd>
              </div>
            ))}
          </dl>
        </header>

        <Section title="How it started">
          Aambat began as a research project. I was working as a UX researcher, and this was my first project with
          RimZim. The team liked the research and knew I had always been drawn to graphics and packaging, so they
          trusted me to design the whole brand, from the name to the cans and the campaign.
        </Section>

        <Section title="The idea" layout="split" images={[IMG.logo]} details={[
          { term: 'Three strengths', text: 'The wordmark has a gentle, a firm and a hard pinch, one for each flavour.' },
        ]}>
          Aambat means sour in Marathi. The first thing sour does is pull your face toward the middle, so the
          wordmark does the same. The outer letters stand tall and the centre squeezes in.
        </Section>

        <Section title="One rule for everything" layout="split" images={[IMG.identity]} details={[
          { term: 'Five colours', text: 'Rind, kokum, pink salt, raw mango and tamarind.' },
        ]}>
          The pinch is the whole system. It shapes the wordmark, the stripes and the colour bands. The palette
          comes from the ingredients: kokum rind, pink salt, raw mango and tamarind. Archivo Black carries names
          and headlines. Fira Sans handles the small print.
        </Section>

        <section className="pt-16 lg:pt-24">
          <h2 className="mb-6 font-display text-2xl font-bold sm:text-3xl">The system in numbers</h2>
          <ul className="grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
            {AAMBAT_NUMBERS.map(n => (
              <li key={n.figure} className="border-t pt-4" style={{ borderColor: 'var(--border-color)' }}>
                <span className="block font-display text-3xl font-bold sm:text-4xl" style={{ color: 'var(--primary-color)' }}>{n.figure}</span>{' '}
                <span className="mt-1 block text-sm leading-relaxed" style={muted}>{n.text}</span>
              </li>
            ))}
          </ul>
        </section>

        <Section title="Packaging that tells you how sour it is">
          Most drinks rate flavour with a number or a row of icons. Here the label is the rating. Kokum gets a
          gentle pinch, raw mango a firmer one, and tamarind the hardest. You can compare three cans from across a
          shop without reading them. The same level is also written on the side panel, so nobody has to rely on
          the pattern alone.
        </Section>

        <div className="mt-8">
          <CanViewer />
        </div>

        <section className="pt-12 lg:pt-16">
          <h3 className="mb-6 font-display text-xl font-semibold sm:text-2xl">The three flavours</h3>
          <div className="grid gap-8 md:grid-cols-3">
            {AAMBAT_FLAVOURS.map(f => (
              <div key={f.name} className="border-t pt-4" style={{ borderColor: 'var(--border-color)' }}>
                <h4 className="mb-3 font-medium">{f.name}</h4>
                <dl className="space-y-3 text-sm">
                  {[['On the can', `${f.level}. ${f.pinch}.`], ['On the poster', `${f.poster}.`], ['Wordmark contrast', f.contrast]].map(([term, text]) => (
                    <div key={term}>
                      <dt style={muted}>{term}</dt>
                      <dd className="mt-0.5">{text}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
          </div>
        </section>

        <section className="pt-12 lg:grid lg:grid-cols-[2fr_3fr] lg:items-center lg:gap-12 lg:pt-16">
          <div>
            <h3 className="mb-4 font-display text-xl font-semibold sm:text-2xl">Inside the label</h3>
            <ul className="list-disc space-y-3 pl-5 leading-relaxed" style={muted}>
              <li>The sleeve is drawn flat for a 330 ml can, with trim marks and a safe area.</li>
              <li>The left panel lists what is in it: carbonated water, kokum rind, cane sugar, pink salt and roasted cumin.</li>
              <li>The right panel explains the scale in words: the more the stripes pinch, the sourer the can.</li>
              <li>Both panels sit on solid rind, so the small print never competes with the stripes.</li>
            </ul>
          </div>
          <div className="mt-8 lg:mt-0">
            <Artwork image={IMG.label} />
          </div>
        </section>

        <Section title="Campaign: Make the face" images={[IMG.posters, IMG.billboard, IMG.social]} details={[
          { term: 'Posters', text: 'Three faces on one layout: headline at the top, sign-off at the bottom.' },
          { term: 'Billboard', text: 'Three words, one face and one can, with the level spelled out: Sour 3 of 3.' },
          { term: 'Social', text: 'A line of copy, a face and the full range, each on its own square.' },
        ]}>
          One face, three sips. Each poster belongs to one flavour, and the stripes tighten around the mouth as
          the face gives in. The billboard uses only the third sip, because a driver has time for one idea. The
          social posts reuse the same parts at a smaller size.
        </Section>

        <Section title="Branded items" layout="split" images={[IMG.items]}>
          A tote, a set of coasters and a four-can carton. Each one had to be recognisable from the stripes alone,
          so the coasters carry no name at all.
        </Section>

        <Section title="What I would test next">
          Whether people read a tighter pinch as "more sour" without being told, and whether the kokum and
          tamarind cans stay easy to tell apart for people with colour vision deficiency.
        </Section>
      </main>

      <footer className="border-t py-10" style={{ borderColor: 'var(--border-color)' }}>
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-4 px-6 sm:flex-row">
          {backButton('Back to Portfolio')}
          <p className="text-xs" style={{ color: 'var(--muted-color)' }}>{AAMBAT.label} · {AAMBAT.title} · 2023</p>
        </div>
      </footer>

      <CaseStudyAssistant summary={CASE_SUMMARIES['brand-aambat']} />
    </div>
  )
}
