export function drawRoom(character, state) {
  const canvas = document.querySelector('#room');
  const width = 480;
  const height = 234;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const look = state.career?.life;
  const jacket = look?.outfit === 'navy' ? { base: '#33486b', shade: '#263455', light: '#657d96', cuff: '#4e6688' }
    : look?.outfit === 'knit' ? { base: '#cfb995', shade: '#aa8c73', light: '#ebd7b2', cuff: '#dbc49e' }
      : character === 'man' ? { base: '#506976', shade: '#394c5f', light: '#6d8991', cuff: '#667985' }
        : { base: '#a35e56', shade: '#884b4b', light: '#c17d67', cuff: '#a9625a' };
  const rect = (x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  const poly = (points, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    points.slice(1).forEach((point) => ctx.lineTo(...point));
    ctx.closePath();
    ctx.fill();
  };

  let seed = 172;
  function next(limit) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return (seed >>> 12) % limit;
  }

  if (state.phase === 'live' || state.phase === 'career-live' || (state.phase === 'result' && state.score !== null)) {
    rect(0, 0, width, height, '#34414c');
    rect(0, 0, width, 18, '#252f40');
    for (let x = 0; x < width; x += 40) rect(x, 19, 1, 143, '#47515a');
    for (let i = 0; i < 750; i++) rect(next(width), 18 + next(155), 1, 1, '#c4a48319');
    rect(120, 34, 247, 107, '#283039');
    rect(127, 35, 234, 99, '#d5cdb1');
    rect(132, 40, 224, 89, '#ecdfbd');
    rect(144, 54, 98, 5, '#7a4d47');
    rect(145, 65, 76, 2, '#667983');
    for (let i = 0; i < 3; i++) {
      const x = 151 + i * 64;
      rect(x, 84, 41, 25, ['#ae6a55', '#788d87', '#ad905c'][i]);
      rect(x + 4, 89, 9, 3, '#f3e4be');
      rect(x + 4, 97, 30, 2, '#f3e4be');
      if (i < 2) rect(x + 46, 95, 12, 2, '#827263');
    }
    rect(0, 144, width, 90, '#6f5950');
    for (let y = 147; y < height; y += 12) rect(0, y, width, 1, '#4b4549');
    poly([[17, 145], [453, 145], [430, 173], [49, 173]], '#aa7957');
    rect(48, 171, 383, 4, '#6a5349');
    const coat = jacket.base;
    rect(88, 99, 24, 25, '#292936');
    rect(94, 106, 18, 17, '#dba47e');
    rect(104, 109, 12, 9, '#edbb91');
    rect(88, 125, 25, 28, coat);
    rect(107, 128, 14, 5, coat);
    rect(120, 126, 6, 6, '#e0ae86');
    rect(91, 151, 19, 17, '#353747');
    rect(91, 167, 8, 3, '#292b36');
    rect(103, 167, 8, 3, '#292b36');
    const lesson = state.career?.leads.find((item) => item.id === state.career?.session?.lead);
    if (lesson?.type === 'enterprise') {
      rect(377, 106, 15, 15, '#2d3649'); rect(379, 111, 11, 11, '#e0ac86');
      rect(376, 123, 18, 22, '#587c74'); rect(374, 143, 19, 11, '#3d4757');
      rect(365, 126, 12, 5, '#587c74'); rect(363, 126, 4, 5, '#e0ac86');
      rect(366, 132, 12, 8, '#e8d2a0');
    }
    const seats = [[165, 181], [218, 182], [278, 183], [337, 183], [135, 211], [196, 210], [260, 207], [325, 212], [391, 206]];
    seats.forEach(([x, y], i) => {
      rect(x - 17, y + 7, 42, 11, '#a5775b');
      rect(x - 15, y + 8, 39, 2, '#d5a579');
      rect(x, y - 14, 13, 13, i % 2 ? '#3f3540' : '#4a3f43');
      rect(x - 3, y - 2, 20, 15, ['#77817a', '#ad7d65', '#506577'][i % 3]);
      rect(x + 18, y + 4, 8, 5, '#ebdbb1');
      if ((state.career?.session?.turn ?? state.liveTurn) > 0 && i % 2 === 0) rect(x + 20, y + 5, 3, 1, '#628774');
    });
    return;
  }

  // Timber floor, patterned wall and skirting.
  rect(0, 0, width, height, '#393e4c');
  rect(0, 0, width, 12, '#262d3a');
  rect(0, 12, width, 2, '#655951');
  for (let x = 10; x < width; x += 13) rect(x, 15, 1, 167, '#7d75651b');
  for (let i = 0; i < 1500; i++) {
    rect(next(width), 14 + next(168), 1, 1, i % 2 ? '#d9ad7a14' : '#121a3828');
  }
  rect(0, 180, width, 3, '#655651');
  rect(0, 183, width, 8, '#282c37');
  rect(0, 191, width, 43, '#594646');
  for (let y = 194; y < height; y += 9) {
    rect(0, y, width, 1, '#372f39');
    rect(0, y + 1, width, 1, '#906449');
    const offset = next(30);
    for (let x = offset; x < width; x += 35) rect(x, y + 2, 1, 8, '#43353a');
  }
  for (let i = 0; i < 145; i++) rect(next(width), 192 + next(41), 2 + next(6), 1, '#c6956225');
  poly([[170, 204], [403, 204], [437, 234], [154, 234]], '#4d393e');
  poly([[176, 207], [400, 207], [419, 229], [168, 229]], '#704c4e');
  poly([[182, 211], [394, 211], [404, 225], [177, 225]], '#815856');
  for (let x = 183; x < 408; x += 7) rect(x, 226, 3, 2, '#b08065');

  // Rainy city. Staggered lit windows keep the horizon readable at phone size.
  rect(125, 27, 169, 129, '#232d3a');
  rect(128, 29, 161, 123, '#847365');
  rect(132, 33, 153, 116, '#2d465b');
  const sky = ctx.createLinearGradient(0, 34, 0, 149);
  sky.addColorStop(0, '#26354f');
  sky.addColorStop(.64, '#3b566f');
  sky.addColorStop(1, '#727282');
  rect(134, 35, 149, 112, sky);
  for (let i = 0; i < 85; i++) rect(136 + next(144), 37 + next(58), 1 + next(3), 1, '#98b3c44a');
  for (let x = 134; x < 281;) {
    const w = 7 + next(11);
    const y = 85 + next(26);
    rect(x, y, Math.min(w, 283 - x), 147 - y, '#45566a');
    rect(x + 2, y - 3, 3, 3, '#45566a');
    x += w + 1;
  }
  const towers = [[136, 116, 16], [150, 95, 20], [170, 110, 17], [188, 83, 21], [210, 104, 12], [228, 94, 18], [246, 115, 14], [261, 87, 20]];
  towers.forEach(([x, y, w], i) => {
    rect(x, y, w, 147 - y, i % 2 ? '#2a394e' : '#34465b');
    rect(x, y, w, 2, '#657282');
    rect(x + 3, y - 4, 2, 4, '#4b5970');
    for (let row = y + 6; row < 143; row += 6) {
      for (let col = x + 3; col < x + w - 2; col += 5) {
        if (next(4)) rect(col, row, 2, 2, next(4) ? '#c39c76' : '#f0c084');
      }
    }
  });
  for (let i = 0; i < 127; i++) {
    const x = 137 + next(142);
    const y = 36 + next(106);
    rect(x, y, 1, 2, '#93bcd63b');
    rect(x - 1, y + 2, 1, 1, '#93bcd63b');
  }
  rect(202, 33, 3, 116, '#918174');
  rect(205, 33, 3, 116, '#33394a');
  rect(132, 91, 153, 3, '#818078');
  rect(132, 94, 153, 2, '#323c4d');
  rect(124, 149, 171, 4, '#aa8f73');
  rect(121, 153, 175, 4, '#282e3b');
  if (look?.owned.includes('car')) {
    poly([[225, 141], [230, 136], [241, 136], [247, 141], [251, 141], [251, 146], [225, 146]], '#9b755f');
    rect(231, 137, 9, 3, '#8098a3');
    rect(228, 144, 4, 3, '#252936'); rect(243, 144, 4, 3, '#252936');
    rect(249, 142, 2, 2, '#f0c790');
  }

  // Bookshelf and the reader's notebook below it.
  rect(16, 34, 94, 151, '#282b33');
  rect(19, 38, 87, 144, look?.room === 'books' ? '#9a6745' : '#755a51');
  rect(24, 44, 77, 130, '#393841');
  rect(20, 184, 6, 11, '#342e37');
  rect(99, 184, 6, 11, '#342e37');
  rect(16, 33, 94, 5, '#a58264');
  const bookColors = ['#a6675a', '#6c8581', '#d1a46f', '#7a868c', '#a98379', '#50706f'];
  for (let row = 0; row < 4; row++) {
    const y = 73 + row * 35;
    rect(21, y, 84, 3, look?.room === 'books' ? '#ddab73' : '#a27a60');
    rect(22, y + 3, 83, 3, '#4c3b3d');
    for (let x = (row % 2 ? 30 : 26); x < 96;) {
      const w = 4 + next(7);
      const h = 10 + next(17);
      rect(x, y - h, w, h, bookColors[next(bookColors.length)]);
      rect(x, y - h, 1, h, '#e4b88960');
      rect(x + 1, y - h + 3, w - 2, 1, '#f5d1a26b');
      rect(x + 1, y - 4, w - 2, 1, '#2e2a3c70');
      x += w + 1 + next(3);
    }
  }
  rect(109, 109, 20, 1, '#ac8369');
  rect(111, 110, 17, 2, '#3b3238');
  rect(115, 100, 8, 9, '#b37b5e');
  rect(116, 101, 5, 3, '#daa27b');
  rect(118, 91, 2, 10, '#697f65');
  rect(114, 94, 4, 2, '#8b9670');
  rect(120, 90, 4, 2, '#8b9670');

  // Clipped reference pages and a small wall clock.
  rect(320, 36, 63, 48, '#2c2d37');
  rect(322, 36, 60, 45, '#86705d');
  rect(324, 38, 56, 41, '#80614f');
  rect(329, 43, 17, 20, '#d8bf96');
  rect(349, 40, 23, 30, '#ead3a7');
  rect(333, 46, 6, 2, '#796353');
  rect(332, 52, 11, 1, '#a2826c');
  rect(332, 55, 9, 1, '#a2826c');
  for (let y = 46; y < 68; y += 3) rect(353, y, 15 - next(4), 1, '#9d7b67');
  rect(359, 53, 10, 1, '#a75950');
  rect(338, 41, 2, 2, '#ae4f46');
  rect(360, 39, 2, 2, '#ae4f46');
  poly([[418, 46], [436, 46], [441, 51], [441, 66], [436, 71], [418, 71], [413, 66], [413, 51]], '#282a36');
  poly([[419, 49], [434, 49], [438, 53], [438, 64], [434, 68], [419, 68], [416, 64], [416, 53]], '#b29a79');
  rect(426, 52, 1, 8, '#55483f');
  rect(426, 59, 6, 1, '#55483f');
  rect(425, 58, 3, 3, '#6a5145');

  // A lamp lights the pen, pages and hands without flattening their silhouettes.
  poly([[408, 119], [436, 119], [479, 195], [253, 208], [344, 154]], '#f6ab5326');
  poly([[412, 120], [433, 120], [468, 190], [293, 197], [363, 151]], '#ffba6234');
  rect(317, 139, 52, 62, '#282b36');
  rect(322, 144, 44, 48, '#725551');
  rect(329, 145, 34, 38, '#a97966');
  rect(346, 188, 4, 34, '#2b2a32');
  rect(329, 218, 37, 3, '#2b2a32');

  // The seated characters share a pose, with distinct hair and clothing.
  const x = 324, y = 105;
  const man = character === 'man';
  if (man) {
    poly([[x + 8, y + 19], [x + 8, y + 10], [x + 12, y + 10], [x + 12, y + 5], [x + 18, y + 5], [x + 18, y + 2], [x + 33, y + 2], [x + 33, y + 5], [x + 39, y + 5], [x + 39, y + 11], [x + 42, y + 11], [x + 42, y + 30], [x + 34, y + 30], [x + 31, y + 21], [x + 17, y + 21], [x + 13, y + 24]], '#262b36');
    rect(x + 16, y + 7, 17, 3, '#53545b');
    rect(x + 12, y + 11, 14, 3, '#424950');
    rect(x + 34, y + 9, 5, 7, '#3a414c');
  } else {
    poly([[x + 4, y + 15], [x + 8, y + 7], [x + 15, y + 7], [x + 15, y + 3], [x + 34, y + 3], [x + 34, y + 6], [x + 40, y + 6], [x + 44, y + 15], [x + 44, y + 39], [x + 39, y + 43], [x + 45, y + 55], [x + 7, y + 60], [x + 7, y + 35], [x + 3, y + 35]], '#282632');
    rect(x + 14, y + 8, 18, 4, '#584248');
    rect(x + 10, y + 12, 16, 4, '#634b50');
    rect(x + 30, y + 7, 6, 5, '#785750');
    rect(x + 33, y + 12, 8, 9, '#4f3b45');
  }
  poly([[x + 13, y + 19], [x + 21, y + 19], [x + 21, y + 15], [x + 32, y + 15], [x + 37, y + 24], [x + 37, y + 32], [x + 32, y + 32], [x + 32, y + 40], [x + 19, y + 40], [x + 19, y + 37], [x + 13, y + 37]], '#dda17e');
  rect(x + 14, y + 24, 11, 10, '#ecb489');
  rect(x + 12, y + 30, 5, 4, '#e9ae84');
  rect(x + 29, y + 33, 4, 6, '#bc7e6c');
  rect(x + 14, y + 26, 4, 2, '#48303b');
  rect(x + 25, y + 26, 3, 2, '#48303b');
  rect(x + 18, y + 34, 5, 1, '#985950');
  rect(x + 22, y + 39, 9, 6, '#cb8a72');
  poly([[x + 14, y + 44], [x + 21, y + 41], [x + 26, y + 46], [x + 34, y + 43], [x + 44, y + 48], [x + 46, y + 69], [x + 7, y + 69], [x + 7, y + 53]], jacket.base);
  rect(x + 34, y + 49, 8, 16, jacket.shade);
  rect(x + 8, y + 52, 4, 15, jacket.light);
  rect(x + 12, y + 49, 9, 2, jacket.light);
  rect(x + 20, y + 46, 9, 1, '#ddb394');

  // Desk top, stationery, open laptop and the pencil-corrected manuscript.
  rect(171, 185, 9, 43, '#332e36');
  rect(173, 188, 3, 36, '#865d4b');
  rect(417, 183, 9, 45, '#332e36');
  rect(420, 185, 3, 38, '#a27557');
  poly([[161, 181], [188, 163], [435, 163], [451, 181], [445, 193], [161, 193]], '#292730');
  poly([[163, 181], [188, 164], [434, 164], [449, 181]], '#bc875c');
  poly([[285, 181], [313, 164], [432, 164], [447, 181]], '#d6a270');
  rect(163, 181, 286, 7, '#94654e');
  rect(163, 181, 286, 2, '#e2a875');
  rect(165, 188, 280, 2, '#5f4341');
  for (let i = 0; i < 127; i++) rect(185 + next(247), 165 + next(14), 1 + next(8), 1, '#704c382a');

  rect(423, 165, 22, 3, '#65483d');
  rect(429, 163, 10, 3, '#9f7452');
  poly([[434, 163], [432, 161], [443, 139], [443, 135], [426, 119], [428, 117], [448, 135], [447, 140], [438, 163]], '#2f3037');
  rect(442, 136, 5, 4, '#a9764e');
  poly([[407, 114], [413, 106], [425, 106], [432, 115], [431, 121], [402, 121]], '#3a4f56');
  rect(413, 106, 11, 2, '#839387');
  rect(402, 120, 29, 2, '#f5d18b');
  rect(408, 122, 18, 1, '#fff1bb');

  poly([[175, 175], [187, 167], [213, 168], [202, 178]], '#554448');
  poly([[176, 174], [188, 165], [212, 166], [202, 176]], '#899d8b');
  poly([[180, 174], [189, 166], [211, 166], [202, 176]], '#b9ad86');
  rect(191, 168, 14, 1, '#6f776d');
  rect(187, 171, 14, 1, '#6f776d');
  rect(184, 174, 15, 1, '#6f776d');

  rect(218, 161, 11, 10, '#383747');
  rect(220, 161, 8, 8, '#d4c2a1');
  rect(228, 163, 4, 4, '#d4c2a1');
  rect(229, 164, 2, 2, '#654b46');
  rect(220, 160, 8, 2, '#684b41');
  rect(222, 154, 1, 3, '#eddeaa72');
  rect(224, 150, 1, 3, '#eddeaa55');

  poly([[255, 172], [247, 144], [289, 143], [304, 169], [310, 172], [294, 178], [257, 177]], '#282e39');
  poly([[254, 167], [250, 146], [287, 145], [299, 166]], '#657981');
  poly([[256, 164], [253, 148], [286, 147], [295, 163]], '#92b7bc');
  poly([[265, 158], [262, 151], [279, 150], [284, 158]], '#f3e1b1');
  rect(268, 153, 9, 1, '#a46358');
  rect(268, 155, 6, 1, '#a46358');
  poly([[257, 172], [299, 169], [307, 172], [293, 176], [258, 175]], '#536370');
  poly([[315, 163], [320, 156], [336, 154], [339, 159], [333, 166], [311, 169], [304, 167]], jacket.cuff);
  rect(302, 164, 12, 4, '#e5af83');

  poly([[360, 175], [369, 166], [391, 165], [408, 168], [402, 178], [378, 179]], '#815749');
  poly([[363, 175], [369, 166], [389, 164], [388, 176], [378, 177]], '#f6e6bc');
  poly([[389, 164], [408, 166], [401, 176], [388, 176]], '#ffefd1');
  rect(373, 169, 11, 1, '#9d8871');
  rect(370, 172, 11, 1, '#9d8871');
  rect(391, 169, 12, 1, '#b29e7a');
  rect(393, 173, 7, 1, '#a9544e');
  rect(399, 172, 3, 1, '#a9544e');
  poly([[412, 175], [415, 175], [408, 180], [405, 180]], '#853f3e');

  if (state.readers > 0) {
    rect(266, 152, 13, 7, '#435f70');
    rect(268, 153, Math.min(9, 3 + state.readers), 2, '#f2d09a');
    rect(268, 156, 8, 1, '#c6ded1');
  }
  if (state.books > 0) {
    // The finished book appears on the desk.
    rect(368, 163, 25, 15, '#68473e');
    rect(370, 162, 25, 11, '#b05d50');
    rect(372, 162, 3, 11, '#803c42');
    rect(378, 165, 13, 2, '#e8c893');
    rect(378, 169, 9, 1, '#e8c893');
    rect(371, 173, 24, 2, '#ebd5ab');
  }
  for (let i = 0; i < Math.min(5, state.reviews); i++) {
    rect(188 + i * 4, 172 - i, 12, 5, '#ead5a6');
    rect(190 + i * 4, 174 - i, 6, 1, '#a05b49');
  }
  if (state.career?.studio?.gear) {
    rect(144, 160, 16, 9, '#252c36');
    rect(147, 161, 8, 4, '#61838d');
    rect(159, 162, 5, 5, '#9e7658');
    rect(151, 169, 3, 30, '#35303a');
    poly([[151, 180], [153, 182], [144, 203], [140, 203]], '#35303a');
    poly([[152, 180], [154, 182], [164, 203], [160, 203]], '#35303a');
  }
  if (look?.room === 'plant') {
    rect(108, 181, 19, 18, '#74554b'); rect(106, 179, 23, 4, '#c49064'); rect(112, 198, 13, 3, '#473945');
    rect(116, 143, 2, 36, '#7b9266');
    for (const [x, y, w, h] of [[108,148,9,4],[118,154,10,4],[106,162,11,4],[118,169,10,4],[112,138,7,6]]) rect(x,y,w,h,'#9aac79');
    rect(60, 19, 22, 12, '#a68065'); rect(63, 21, 16, 8, '#e5cfaa'); rect(67, 25, 7, 2, '#71a07a');
  } else if (look?.room === 'books') {
    rect(422, 108, 3, 58, '#a97d61');
    poly([[413, 110], [433, 110], [437, 120], [409, 120]], '#d4a771');
    rect(411, 119, 24, 3, '#ffdfa4');
    rect(416, 166, 15, 3, '#b79364');
  }
  if (state.career?.growth?.room) {
    rect(385, 92, 35, 25, '#715b50'); rect(388, 95, 29, 19, '#f0d4a4');
    for (let i = 0; i < 3; i++) rect(392, 100 + 3 * i, 17 - i * 2, 1, '#8d725f');
    rect(402, 92, 3, 3, '#b56a52');
  }
}
