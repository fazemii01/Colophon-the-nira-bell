import type { MotionPreset } from '../hooks/useScrollChoreography';

export type PanelTone = 'ink' | 'paper' | 'abyss' | 'dawn';
export type PanelAlign = 'left' | 'right' | 'center';
export type PanelFrame =
  | 'ink-wash'
  | 'deckled-paper'
  | 'storm-panel'
  | 'raw-kinetic'
  | 'abyss-float';

export interface StoryBeat {
  id: string;
  align: PanelAlign;
  tone: PanelTone;
  frame: PanelFrame;
  motion: MotionPreset;
  tiltDeg?: number;
  paragraphs: string[];
  spokenLine?: string;
}

export interface StoryChapter {
  id: string;
  roman: string;
  title: string;
  timeStamp: string;
  openerMotion: MotionPreset;
  interactiveBell?: boolean;
  beats: StoryBeat[];
}

export const STORY_META = {
  title: 'The Bell of Pulau Nira',
  premise:
    "During the November monsoon of 1978, a lighthouse keeper's daughter crosses the Banda strait in a wooden outrigger to find the bronze tide bell lost beneath the outer reef.",
  colophonTitle: 'Colophon',
  colophonNote:
    'Original fiction and procedural sumi-e WebGL rendering built in React, TypeScript, Three.js, custom GLSL cross-hatching shaders, and synthesized Web Audio.',
  author: 'fazemii01',
  authorGithubUrl: 'https://github.com/fazemii01',
};

export const STORY_CHAPTERS: StoryChapter[] = [
  {
    id: 'low-water',
    roman: 'I',
    title: 'Low Water',
    timeStamp: 'November 1978, dusk at the stone jetty',
    openerMotion: 'ink-stamp',
    beats: [
      {
        id: 'low-water-1',
        align: 'left',
        tone: 'ink',
        frame: 'ink-wash',
        motion: 'slide-left',
        paragraphs: [
          'The tide pulled far back from the basalt steps, leaving wet coral exposed like cracked charcoal. Sari knotted her rain cloak at the throat and checked the kerosene glass twice before lifting the lantern off its iron hook.',
          'Her grandfather had cast the tide bell forty years earlier in a clay pit behind the salt shed. When the outer pier collapsed in October, the bell went down with the crossbeam and took the channel marker with it.',
        ],
      },
      {
        id: 'low-water-2',
        align: 'right',
        tone: 'paper',
        frame: 'deckled-paper',
        motion: 'slide-right',
        tiltDeg: 0.9,
        paragraphs: [
          'Three cargo boats had already scraped the shoal since the moon turned new. The harbor master blamed the weather, though everyone along the quay knew the strait sounded wrong without bronze answering the swell.',
        ],
        spokenLine:
          '"Wait for calm water," the harbor clerk called from the doorway. Sari pushed the outrigger off the pilings without turning around.',
      },
    ],
  },
  {
    id: 'the-crossing',
    roman: 'II',
    title: 'The Crossing',
    timeStamp: 'Two cables past the headland',
    openerMotion: 'zoom-surge',
    beats: [
      {
        id: 'crossing-1',
        align: 'left',
        tone: 'ink',
        frame: 'storm-panel',
        motion: 'storm-sway',
        tiltDeg: -2.2,
        paragraphs: [
          'The squall hit past the black headland before the sail was half raised. Rain came down sideways in thick gray sheets, stinging her bare knuckles until the braided hemp rope felt like wet wire.',
          'Every third wave lifted the bamboo outrigger clear of the trough and dropped it flat with a crack that rang up through the teak ribs.',
        ],
      },
      {
        id: 'crossing-2',
        align: 'center',
        tone: 'ink',
        frame: 'raw-kinetic',
        motion: 'zoom-surge',
        paragraphs: [
          'Lightning split the low cloud bank above Gunung Api. For half a heartbeat the whole strait turned white as bone paper, showing the ragged line of surf breaking over the drowned pier.',
        ],
        spokenLine: 'Hold the prow into the wind. Let the water take the stern, never the beam.',
      },
      {
        id: 'crossing-3',
        align: 'right',
        tone: 'paper',
        frame: 'deckled-paper',
        motion: 'storm-sway',
        tiltDeg: 1.9,
        paragraphs: [
          'She lashed the tiller with a half-hitch, lowered the yard, and threw the stone anchor over the leeward rail. The line hissed through her palm until it bit into coral six fathoms down.',
        ],
      },
    ],
  },
  {
    id: 'beneath-the-reef',
    roman: 'III',
    title: 'Beneath the Reef',
    timeStamp: 'Six fathoms below the squall',
    openerMotion: 'rise-parallax',
    beats: [
      {
        id: 'reef-1',
        align: 'center',
        tone: 'abyss',
        frame: 'abyss-float',
        motion: 'abyss-drift',
        paragraphs: [
          'Under the surface the wind vanished. Only a slow, heavy drumming remained where waves folded against the roof of the sea.',
          'Long ribbons of dark kelp leaned away from the current, parting around splintered pier timbers buried upright in the sand. Sari kicked downward with a coil of fresh hemp looped across her shoulder and a weighted oil lamp sealed inside thick brass glass.',
        ],
      },
      {
        id: 'reef-2',
        align: 'right',
        tone: 'abyss',
        frame: 'ink-wash',
        motion: 'slide-right',
        paragraphs: [
          'Her lungs burned by the time the lamp caught an edge of dull ochre in the silt. The bell lay tilted on its rim between two volcanic boulders, its red foundry seal still clear beneath a thin coat of lime.',
        ],
        spokenLine: 'Still whole. Still upright enough to speak.',
      },
    ],
  },
  {
    id: 'the-sounding',
    roman: 'IV',
    title: 'The Sounding',
    timeStamp: 'Reef floor, turn of the tide',
    openerMotion: 'zoom-surge',
    interactiveBell: true,
    beats: [
      {
        id: 'sounding-1',
        align: 'left',
        tone: 'abyss',
        frame: 'ink-wash',
        motion: 'slide-left',
        paragraphs: [
          'The bronze was too heavy for one diver to haul free alone, even with the hemp secured around its crown loop. She tied the float buoy tight so the morning salvage skiff could find the exact shoal.',
          'Before kicking back toward the air, Sari gripped a piece of ironwood driftwood wedged beside the rim and swung it squarely against the sound bow.',
        ],
      },
    ],
  },
  {
    id: 'first-light',
    roman: 'V',
    title: 'First Light',
    timeStamp: 'Dawn off Pulau Nira',
    openerMotion: 'ink-stamp',
    beats: [
      {
        id: 'dawn-1',
        align: 'left',
        tone: 'dawn',
        frame: 'deckled-paper',
        motion: 'slide-left',
        tiltDeg: -0.7,
        paragraphs: [
          'When she surfaced, the rain had thinned to warm mist. East of the volcano, pale bone light bled across the cloud seam and turned the choppy strait to hammered pewter.',
          'Two fishing crews from the inner bay had heard the bronze ring through their wooden hulls and steered toward her lantern. Their oars clicked steadily across the flat swell while seabirds crossed the breakwater.',
        ],
      },
      {
        id: 'dawn-2',
        align: 'center',
        tone: 'dawn',
        frame: 'raw-kinetic',
        motion: 'zoom-surge',
        paragraphs: [
          'By noon the tide bell hung again on fresh timber pilings at the mouth of the channel, streaked with salt and silt, answering every passing swell.',
        ],
      },
    ],
  },
];
