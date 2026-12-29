// Список роликов сайта. Новый ролик = новая запись здесь + три файла в папке media:
//   <id>.mp4 (полный, со звуком), <id>-preview.mp4 (лёгкий, без звука), <id>.jpg (обложка).
// cost – сколько долларов ушло на платную генерацию (картинки, видео, голос, музыка; вместе с неудачными пробами); 0 – без платной генерации.
// tech – техника на плитке: 3D, 2D, AI video, Cartoon, Live + AI (нет записи – на плитке только format).
// date – дата готовности ролика (ГГГГ-ММ-ДД): по ней работает сортировка «от новых к старым».
window.VIDEOS = [
  {
    id: 'tell-us-how-it-runs',
    title: 'Tell Us How It Runs',
    tech: '3D',
    format: 'Motion',
    date: '2026-12-29',
    seconds: 17,
    ratio: [9, 16],
    cost: 0,
    client: 'United HVAC Motors',
    role: 'Idea, 3D scene in Blender, motion design, edit, sound',
    about: 'A phone lies on a workbench and four real store reviews rise from it, each with a photo of the motor it was written about. Then the camera rushes into flowing green liquid, where a review form fills itself in: five stars, a typed line, “Thank you!”. The ad asks buyers to leave a review of their own. Built with code in Claude Code.'
  },
  {
    id: 'your-motor-number',
    title: 'Got a Motor Number?',
    tech: '3D',
    format: 'Motion',
    date: '2026-12-29',
    seconds: 25,
    ratio: [9, 16],
    cost: 0,
    client: 'United HVAC Motors',
    role: 'Idea, 3D motor and animation in Blender, edit, sound',
    about: 'Cards with real part numbers fly to a blower motor and circle it as if it were a magnet. Then the motor spins on the beat: each turn brings a new number on its label and a new reason to buy behind it, from the 2-year warranty to free 2-day shipping. The last card flies straight into the screen. Built with code in Claude Code, the music is AI-generated.'
  },
  {
    id: 'whats-inside',
    title: 'What’s Inside',
    tech: '3D',
    format: 'Motion',
    date: '2026-12-29',
    seconds: 26,
    ratio: [9, 16],
    cost: 0.12,
    client: 'United HVAC Motors',
    role: 'Idea, 3D motor and animation in Blender, edit, sound',
    about: 'A blower motor bursts into 37 parts on the bass hit, drifts apart and snaps back together on the beat. The 3D model is built from photos of the real motor. Behind it, a shopper finds that same motor on the company’s website and adds it to the cart. Built with code in Claude Code, the music is AI-generated.'
  },
  {
    id: 'wall-of-reviews',
    title: 'Wall of Reviews',
    tech: '2D + 3D',
    format: 'Motion',
    date: '2026-12-29',
    seconds: 21,
    ratio: [9, 16],
    cost: 0,
    client: 'United HVAC Motors',
    role: 'Idea, motion design, 3D motor in Blender, edit, sound',
    about: 'The camera flies along a wall of real customer reviews and a yellow marker picks out the words that matter: $1,500 saved, delivered the next day. Then a 3D motor lands with a stack of promises. The host is cut from one of the company’s own videos.'
  },
  {
    id: 'bon-voyage',
    title: 'Bon Voyage',
    tech: '3D',
    format: 'Motion',
    date: '2026-12-29',
    seconds: 26,
    ratio: [9, 16],
    cost: 0,
    client: 'United HVAC Motors',
    role: 'Idea, 3D animation in Blender, motion design, edit, sound',
    about: 'A furnace motor travels like an airline passenger: baggage belt, departure board, X-ray, boarding pass, then a winding road from Tampa to Phoenix. Every scene is 3D and cut to the beat. Built with code in Claude Code.',
    post: 'pst_GKqPoRuGPJIAHv8R'
  },
  {
    id: 'read-our-blog',
    title: 'Read Our Blog',
    tech: '3D',
    format: 'Motion',
    date: '2026-12-16',
    seconds: 30,
    ratio: [9, 16],
    cost: 0.48,
    client: 'United HVAC Motors',
    role: '3D animation in Blender, motion design, edit, sound',
    about: 'Twelve real article covers from the company blog ride a curved ribbon behind frosted-glass captions. One light source, so only the card in the centre catches the glint. Rendered in 1080p at 60 fps.'
  },
  {
    id: 'youtube-channel-feed',
    title: 'Channel Feed',
    tech: '2D',
    format: 'Motion',
    date: '2026-12-16',
    seconds: 21,
    ratio: [9, 16],
    cost: 0,
    client: 'United HVAC Motors',
    role: 'Motion design, edit, sound',
    about: 'A phone scrolls through the channel’s six most-watched videos, with a real clip playing on every card and one swipe per beat. It ends on the real channel page and a tap on Subscribe.'
  },
  {
    id: 'around-the-corner',
    title: 'Around the Corner',
    tech: 'AI video',
    format: 'Product ad',
    date: '2026-12-12',
    seconds: 18,
    ratio: [9, 16],
    cost: 4.64,
    client: 'United HVAC Motors',
    role: 'Idea, AI footage, screen insert, edit, sound',
    about: 'A motor, a box and a phone peek out from behind HVAC units. Three shots, no voice-over. The last one lands on the store search with a real model number typed in.'
  },
  {
    id: 'dinner-in-coats',
    title: 'Dinner in Coats',
    tech: 'AI video',
    format: 'UGC ad',
    date: '2026-12-11',
    seconds: 34,
    ratio: [9, 16],
    cost: 3.79,
    client: 'United HVAC Motors',
    role: 'Script, AI footage, voice-over, edit, sound',
    about: 'A family eats dinner in winter coats: the thermostat reads 55°F. The furnace didn’t quit, one motor did. The ad shows which one and how fast a new one ships.'
  },
  {
    id: 'customer-reviews',
    title: 'Customer Reviews',
    tech: '2D',
    format: 'Motion',
    date: '2026-12-03',
    seconds: 12,
    ratio: [4, 5],
    cost: 0,
    client: 'United HVAC Motors',
    role: 'Animation, music edit',
    about: 'A static post with three customer reviews turned into a 12-second loop. The last frame matches the first, so it repeats without a visible cut.'
  },
  {
    id: 'motor-carousel',
    title: 'Motor Carousel',
    tech: '2D',
    format: 'Product ad',
    date: '2026-11-28',
    seconds: 18,
    ratio: [9, 16],
    cost: 0,
    client: 'United HVAC Motors',
    role: 'Motion design, edit, sound',
    about: 'A finger swipes through the ECM motor line-up. Every card and every background change sits on a beat of the music.'
  },
  {
    id: 'basically-the-same',
    title: 'Basically the Same',
    tech: 'AI video',
    format: 'UGC ad',
    date: '2026-11-28',
    seconds: 76,
    ratio: [9, 16],
    cost: 12.28,
    client: 'United HVAC Motors',
    role: 'Script, AI footage, voice-over, edit, subtitles',
    about: 'A customer orders a motor that looks identical to his old one, installs it, and it doesn’t run. The ad explains why you order by model number, not by looks.'
  }
];
