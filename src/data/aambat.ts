/**
 * Aambat, a sour soda brand designed for RimZim. Shared by the homepage card, the case
 * study page and the build step that writes its link-preview tags (vite.config.ts).
 */

export interface AambatImage {
  src: string
  /** Vector version, for images that open in the enlarged view. */
  svg?: string
  width: number
  height: number
  alt: string
}

const image = (name: string, height: number, alt: string, enlarge = false): AambatImage => ({
  src: `/aambat/webp/${name}.webp`,
  svg: enlarge ? `/aambat/svg/${name}.svg` : undefined,
  width: 2400,
  height,
  alt,
})

export const AAMBAT = {
  title: 'Aambat',
  route: '/brand/aambat',
  label: 'Client: RimZim',
  tagline: 'A sour soda brand where the label pinches harder as the drink gets sourer.',
  tags: ['Brand identity', 'Packaging', 'Advertising campaign'],
  pageTitle: 'Aambat | Karishma Gawali',
  description:
    'A sour soda brand where the label pinches harder as the drink gets sourer. Designed for RimZim, covering identity, packaging, a campaign and branded items.',
  facts: [
    { label: 'Client', value: 'RimZim' },
    { label: 'Year', value: '2023' },
    { label: 'Scope', value: 'Naming, identity, packaging, campaign, branded items' },
    { label: 'Process', value: 'Designer-led, with AI to explore ideas faster' },
  ],
}

export const AAMBAT_IMAGES = {
  cover: image('01-cover', 1500, 'The word Aambat in tall pink letters that shrink toward a green can of raw mango soda in the centre.'),
  logo: image('02-logo', 1500, 'The Aambat wordmark, narrower in the middle, shown at three strengths of pinch for three flavours.'),
  identity: image('03-identity', 1500, 'Five colour bands pinched at the centre, beside samples of Archivo Black and Fira Sans.'),
  cans: image('04-packaging-cans', 1410, 'Kokum, raw mango and tamarind cans. The stripes pinch more on each can, from sour 1 to sour 3.'),
  label: image('05-packaging-label', 1320, 'Flat label for the kokum can with an ingredients panel and a panel that explains the sourness scale.', true),
  posters: image('06-campaign-posters', 1260, 'Three posters titled First sip, Second sip and Third sip. The same face goes from smiling to fully scrunched.', true),
  billboard: image('07-campaign-billboard', 1350, 'Orange billboard with a scrunched face, the words Make the face, and a tamarind can.'),
  social: image('08-campaign-social', 900, 'Three square posts. One reads Sour is a face, not a flavour. One shows a wincing face. One shows the three cans under Pick your pinch.'),
  items: image('09-branded-items', 1290, 'A kokum-coloured tote bag, three striped coasters and a green four-can carton.'),
}

/** The system in numbers. Each line reads as one sentence, led by its figure. */
export const AAMBAT_NUMBERS = [
  { figure: '3', text: 'flavours, each with its own pinch strength: 26%, 48% and 68%' },
  { figure: '5', text: 'colours and 2 typefaces across every piece' },
  { figure: '4.6:1', text: 'or higher contrast for text on the cans, label and posters, above the WCAG AA minimum of 4.5:1' },
  { figure: '9', text: 'finished boards, from logo to billboard' },
]

/** Everything here is read off the finished artwork; contrast is the WCAG ratio of its own hex values. */
export const AAMBAT_FLAVOURS = [
  { name: 'Kokum and pink salt', level: 'Sour 1 of 3', pinch: 'A gentle pinch', poster: 'First sip: wide eyes and a smile', contrast: '6.6:1' },
  { name: 'Raw mango and cumin', level: 'Sour 2 of 3', pinch: 'Eyes start to close', poster: 'Second sip: one eye shut, mouth wavering', contrast: '8.0:1' },
  { name: 'Tamarind and ginger', level: 'Sour 3 of 3', pinch: 'The full face', poster: 'Third sip: both eyes shut, mouth puckered', contrast: '5.9:1' },
]
