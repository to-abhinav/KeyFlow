import type { PracticePage } from '../types';

export const BUILT_IN_PAGES: PracticePage[] = [
  {
    id: 'builtin-focus',
    title: 'The Architecture of Deep Focus',
    category: 'Productivity',
    difficulty: 'Easy',
    wordCount: 184,
    content:
      'Modern work rewards people who can stay calm and focused for long stretches of time. Every notification pulls attention away from the task in front of you, and even a brief glance at another window leaves a quiet trail of distraction behind. Building deep focus is less about raw willpower and more about removing small points of friction before you begin.\n\nStart with a single clear goal for the next forty minutes. Close tabs you do not need, place your phone out of reach, and let your mind settle into the rhythm of the work. At first, the silence can feel restless, as though you are missing something urgent. Give yourself five honest minutes to push past that feeling. Once momentum arrives, complex problems stop looking intimidating and begin to unfold one clear step at a time.\n\nTyping practice works the very same way. Speed is never forced through tension. It grows naturally when your hands stay relaxed, your eyes read slightly ahead of the cursor, and every mistake becomes quiet feedback instead of frustration.',
  },
  {
    id: 'builtin-history-keyboards',
    title: 'From Mechanical Levers to Glass Keys',
    category: 'Technology',
    difficulty: 'Medium',
    wordCount: 221,
    content:
      'The layout resting under your fingers today was designed more than a century and a half ago. Early mechanical typewriters used metal arms that pivoted upward to strike an inked ribbon against paper. When typists worked quickly on alphabetical layouts, neighboring levers jammed together, forcing the operator to pause and untangle them by hand.\n\nChristopher Sholes and his colleagues rearranged the alphabet to separate common letter pairs across opposite sides of the keyboard. The resulting QWERTY arrangement was never meant to be the fastest theoretical layout for modern glass or plastic switches; instead, it solved a very real physical problem and kept machines moving smoothly at speed.\n\nDecades later, alternative layouts like Dvorak and Colemak proved that finger travel distance can be reduced significantly. Even so, billions of keyboards, muscle memories, and software shortcuts keep QWERTY deeply woven into daily life. What matters most for everyday speed and comfort is not chasing the rarest layout, but developing consistent touch-typing habits: light pressure, minimal wrist drift, and returning your index fingers naturally to the subtle bumps on F and J after every reach.',
  },
  {
    id: 'builtin-starlight',
    title: 'Messages Carried by Starlight',
    category: 'Science',
    difficulty: 'Medium',
    wordCount: 205,
    content:
      'When you step outside on a clear winter evening and look up at the night sky, you are looking backward through time. Light travels at nearly three hundred thousand kilometers every second, yet the distances between stars are so vast that even our closest stellar neighbors appear as they were years ago.\n\nA photon leaving the Sun takes about eight minutes to warm your face. Light from Sirius, the brightest star in Earth\'s sky, spends more than eight years crossing the dark before entering a telescope or an unaided eye. Distant galaxies shine with radiance that began its journey before forests grew on our planet, before mountains finished rising, and long before anyone wondered what waited beyond the horizon.\n\nAstronomers read that faint light like a careful letter. By splitting it into a spectrum of colors, they discover the temperature of a star, the elements swirling in its atmosphere, and whether an unseen planet gently tugs it back and forth. Every silent speck overhead carries an astonishing amount of history, waiting patiently for curious minds to decode it.',
  },
  {
    id: 'builtin-craft',
    title: 'Small Improvements That Compound',
    category: 'Essays',
    difficulty: 'Easy',
    wordCount: 193,
    content:
      'People often overestimate what a single intense weekend can change and underestimate what ten calm minutes a day can build over a year. When you practice a physical skill like typing, playing an instrument, or sketching, your brain strengthens neural pathways during rest as much as during effort.\n\nA hurried thirty-minute sprint filled with typos teaches your fingers the wrong patterns. In contrast, a deliberate two-minute test focused on clean rhythm and high accuracy sends a crystal-clear signal: hit the right key first, let speed follow second. Over weeks, your baseline accuracy climbs toward ninety-eight percent, your shoulders drop lower, and bursts of high speed stop causing sudden slowdowns.\n\nTrack your numbers gently. Notice which days feel sharp and which keys consistently stumble. Celebrate a new personal best, of course, but pay even closer attention to your average line moving steadily upward across the month. Consistency is quiet, unglamorous, and almost impossible to beat.',
  },
  {
    id: 'builtin-engineering',
    title: 'Designing Software That Feels Instant',
    category: 'Engineering',
    difficulty: 'Hard',
    wordCount: 238,
    content:
      'Great desktop software rarely draws attention to itself. Instead, it respects every millisecond between your thought and the screen\'s response. When a window opens cleanly, a keystroke lands without jitter, and charts redraw fluidly as filters change, the tool disappears and only your work remains.\n\nAchieving that quiet responsiveness takes deliberate choices across every layer. Rendering pipelines avoid unnecessary layout thrashing; long lists stay virtualized or cleanly bounded; local databases like SQLite persist your state directly on disk without waiting on distant servers or fragile network connections. Even small details matter: tabular numerals prevent live counters from wobbling sideways during a timed sprint, and high-contrast typography reduces eye strain late at night.\n\nRemember that latency is emotional as well as technical. A delay of twenty milliseconds feels direct and physical; a delay of two hundred milliseconds feels hesitant and disconnected. Whether you are shipping an analytics dashboard, an audio workstation, or a minimalist typing trainer, guard responsiveness as a core feature rather than a final polish pass.',
  },
  {
    id: 'builtin-literature',
    title: 'Morning by the Harbor',
    category: 'Literature',
    difficulty: 'Medium',
    wordCount: 179,
    content:
      'Fog lingered low over the harbor, softening the red hull of the ferry until it looked painted onto pale glass. Along the wooden pier, ropes creaked softly in the turning tide, and a single gull balanced on an iron bollard, watching the baker unlock the corner door.\n\nInside the shop, warm steam fogged the front window. Trays of seeded loaves clattered onto cool marble counters while the kettle began its familiar low whistle. No one spoke above a murmur; the city had not yet remembered its schedules, its traffic, or its hurried lists.\n\nBy seven o\'clock, the sun cleared the eastern ridge in a sudden wash of amber. Mist curled upward and vanished between the masts. Footsteps sharpened along the cobblestones, bicycles clicked past the fountain, and another ordinary morning quietly stepped into motion, bright and full of promise.',
  },
];
