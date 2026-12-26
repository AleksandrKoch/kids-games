{
  const { add, P, L, B, C, D, E, R, both, each, star, at } = draw;
  const { red, orange, yellow, lime, green, sky, blue, purple, pink, peach, brown, gray, black, white, back } = draw;
  const arm = P('M650 560Q560 565 530 680L455 850Q440 900 490 915Q535 925 560 880L670 700Z');
  const hand = C(490, 915, 52);
  const HAIR = {
    short: ['', P('M630 330Q600 140 800 138Q1000 140 970 330Q930 240 860 232Q760 272 690 240Q645 275 630 330Z')],
    long: [P('M610 330Q580 110 800 108Q1020 110 990 330Q1010 480 1040 570H560Q590 480 610 330Z'), P('M630 335Q630 140 800 138Q970 140 970 335Q880 310 830 225Q760 320 630 335Z')],
    bun: [C(800, 105, 80), P('M630 330Q620 140 800 138Q980 140 970 330Q900 215 800 215Q700 215 630 330Z')],
    sides: ['', both(P('M632 270Q600 330 636 400Q665 370 662 270Z'))],
    pony: [both(P('M650 400Q540 430 560 590Q640 600 680 470Z')), both(P('M632 270Q610 330 636 390Q672 350 668 270Z'))],
  };
  /* A standing person, front view. body: torso art, hat, extra: things in front, back: behind. */
  // Not a `function`: inside a block, Safari 16 then loses the colors above, and all the people with them.
  const person = ({ scenery = '', hair = 'short', tone = brown, shirt, sleeve = shirt, pants, shoes = black, body = '', hat = '', extra = '', back = '', face = '', legs }) => {
    const skin = peach;
    return scenery + back + tone + HAIR[hair][0] + skin + both(C(628, 350, 38)) +
      pants + (legs || P('M640 840H960L970 1080H820V930H780V1080H630Z')) + shoes + both(P('M770 1140H590Q575 1070 650 1060H770Z')) +
      both(skin + hand + sleeve + arm) + shirt + P('M640 570Q650 530 710 530H890Q950 530 960 570L975 870H625Z') + skin + P('M740 460V545Q800 590 860 545V460Z') + body +
      skin + C(800, 330, 175) + both(D(735, 330, 19)) + L('M800 350Q820 385 795 388M735 420Q800 475 865 420') + face + tone + HAIR[hair][1] + hat + extra;
  };
  const p = (id, name, o) => add('people', id, name, person(o));
  const buttons = yellow + each([640, 720, 800], y => C(800, y, 20));
  const collar = white + both(P('M740 520L800 600L730 640L690 540Z'));
  const tie = black + P('M775 590H825L850 780L800 830L750 780Z');
  const belt = black + R(618, 815, 364, 66, 10) + yellow + R(755, 805, 90, 86, 12);
  const cap = badge => blue + P('M610 215Q560 70 800 60Q1040 70 990 215Q800 165 610 215Z') + P('M625 205Q800 150 975 205V262Q800 215 625 262Z') + black + P('M640 255Q800 210 960 255Q900 310 800 310Q700 310 640 255Z') + badge;

  p('teacher', 'Teacher', {
    scenery: scene.room(yellow, brown, 1020),
    shirt: red, pants: purple,
    hair: 'long', back: brown + R(70, 170, 440, 430, 14) + green + R(105, 205, 370, 360, 6) + L('M150 370L200 240L250 370M170 325H230M300 240V370M300 240Q365 240 360 275Q350 300 300 302Q375 305 370 340Q360 370 300 370M250 430Q180 400 175 465Q180 530 250 505'),
    face: both(`<circle cx="730" cy="330" r="55" fill="none"/>`) + L('M785 325H815'),
    legs: peach + both(R(690, 900, 74, 180)) + purple + P('M640 830H960L1030 1000H570Z'), body: collar + L('M625 800H975') + yellow + C(800, 690, 20) + C(800, 755, 20),
    extra: blue + P('M1020 790H1220V1010H1020Z') + L('M1060 790V1010') + star(1140, 895, 48) + C(1110, 915, 0) + red + P('M1225 745Q1180 700 1120 730Q1080 760 1100 790H1240Q1250 760 1225 745Z') });

  p('doctor', 'Doctor', {
    scenery: scene.room(sky, gray, 1020),
    shirt: sky, sleeve: white, pants: blue,
    body: white + both(P('M800 640L700 535Q650 535 640 570L600 1000H800Z') + P('M800 640L735 530L680 570L710 650L690 670Z')) + R(655, 790, 105, 110, 12) + red + P('M920 750H950V780H980V810H950V840H920V810H890V780H920Z') +
      L('M720 545Q680 760 760 760M880 545Q915 700 850 730') + black + C(850, 760, 34),
    extra: yellow + R(1040, 700, 230, 290, 16) + black + R(1110, 670, 90, 60, 14) + L('M1085 800H1225M1085 860H1225M1085 920H1180') + C(1110, 915, 0) });

  p('firefighter', 'Firefighter', {
    scenery: scene.street(),
    shirt: yellow, pants: yellow,
    body: L('M800 560V870') + orange + R(630, 650, 340, 60) + R(620, 790, 360, 60) + yellow + both(P('M740 530L800 590L700 610L680 535Z')),
    legs: yellow + P('M635 840H965L975 1080H820V930H780V1080H625Z') + orange + both(R(622, 990, 162, 52)),
    hat: red + P('M620 230Q610 50 800 50Q990 50 980 230Z') + P('M570 225H1030Q1050 290 980 290H620Q550 290 570 225Z') + white + P('M740 90H860V200Q800 250 740 200Z') + star(800, 150, 42) + L('M680 95Q655 150 660 225M920 95Q945 150 940 225'),
    extra: red + C(1210, 960, 165) + white + C(1210, 960, 112) + red + C(1210, 960, 58) + orange + P('M1080 860L960 740L1000 700L1130 820Z') + black + P('M975 755L915 725L985 655L1015 715Z') });

  p('police-officer', 'Police officer', {
    scenery: scene.street(),
    shirt: blue, pants: blue,
    hair: 'pony', body: collar + tie + belt + star(900, 670, 48) + blue + R(655, 640, 80, 90, 10) + L('M655 670H735'),
    hat: cap(star(800, 135, 46)),
    extra: black + P('M1030 860V700Q1030 680 1050 680H1140Q1160 680 1160 700V960Q1160 980 1140 980H1050Q1030 980 1030 960Z') + R(1062, 620, 30, 60) + sky + R(1058, 715, 74, 70, 8) + yellow + C(1095, 850, 34) });

  add('people', 'astronaut', 'Astronaut',
    back(blue) + star(260, 260, 80) + star(1370, 210, 60) + star(230, 830, 55) + scene.hills(1060, gray) + E(270, 1130, 90, 26) + E(1330, 1120, 110, 30) + orange + C(1310, 560, 120) + brown + C(1270, 530, 32) + C(1345, 600, 26) +
    white + R(560, 560, 480, 330, 50) + P('M610 860H990L1000 1080H825V960H775V1080H600Z') + red + both(P('M785 1150H565Q550 1070 630 1050H785Z')) +
    both(white + P('M650 590Q540 580 500 700L430 850Q410 920 470 940Q530 950 560 890L680 730Z') + red + C(465, 930, 66) + P('M430 830L575 875L555 920L410 878Z')) +
    white + P('M620 610Q640 560 710 560H890Q960 560 980 610L1000 900H600Z') + sky + R(680, 680, 240, 150, 20) + red + C(740, 730, 26) + yellow + C(800, 730, 26) + lime + C(860, 730, 26) + yellow + R(715, 775, 170, 34, 10) +
    white + C(800, 340, 250) + peach + E(800, 350, 195, 180) + both(D(735, 340, 19)) + L('M735 415Q800 470 865 415') + brown + P('M612 320Q640 200 800 170Q960 200 988 320Q880 300 830 235Q750 320 612 320Z') + red + both(R(525, 280, 50, 130, 20)));

  p('chef', 'Chef', {
    scenery: scene.room(orange, gray, 1020),
    shirt: white, pants: black,
    hair: 'sides', body: both(black + each([640, 720], y => C(745, y, 20))) + L('M690 560V780') + red + R(612, 790, 376, 60, 10) + white + P('M650 850H950V1010H650Z') + red + P('M690 530L800 575L910 530L890 610L800 600L710 610Z'),
    face: B('M800 400Q750 375 700 420Q760 440 800 415Q840 440 900 420Q850 375 800 400Z'),
    hat: white + P('M650 220V130Q560 110 590 20Q640-40 710 10Q800-60 890 10Q960-40 1010 20Q1040 110 950 130V220Z').replace('/>', ' transform="translate(0 55)"/>') + R(640, 205, 320, 70, 14),
    extra: brown + P('M1120 860L1350 700L1375 735L1140 895Z') + black + E(1430, 650, 125, 85, -35) + yellow + E(1430, 645, 80, 48, -35) + brown + P('M430 880L300 560H350L500 850Z') + E(310, 500, 62, 88, -20) });

  p('builder', 'Construction worker', {
    scenery: scene.meadow(960, brown),
    shirt: blue, pants: blue,
    body: both(orange + P('M700 530L640 560L625 870H770V650Z') + yellow + P('M631 690H770V745H628Z')) + belt,
    hat: yellow + P('M625 235Q620 55 800 55Q980 55 975 235Z') + orange + P('M745 62Q800 40 855 62V235H745Z') + yellow + R(575, 225, 450, 60, 30),
    extra: brown + P('M1085 900L1200 520L1250 535L1135 915Z') + black + P('M1120 420L1330 485Q1370 500 1360 550L1330 560L1310 530L1100 490Z') + peach + C(1112, 912, 50) });

  p('mail-carrier', 'Mail carrier', {
    scenery: scene.street(),
    shirt: sky, pants: blue, tone: black,
    hair: 'bun', body: collar + buttons + brown + P('M690 535L740 530L985 800L960 850Z'),
    hat: blue + P('M640 220Q640 70 800 70Q960 70 960 220Z') + black + P('M625 210H975Q990 280 900 285H700Q610 280 625 210Z') + white + R(745, 110, 110, 70, 10),
    extra: brown + R(920, 780, 330, 240, 24) + P('M920 805Q920 780 945 780H1225Q1250 780 1250 805L1085 920Z') + yellow + C(1085, 905, 28) + white + R(290, 800, 250, 170, 10) + P('M290 800L415 900L540 800Z') });

  p('farmer', 'Farmer', {
    scenery: scene.meadow(860) + red + P('M90 860V640L225 520L360 640V860Z') + white + R(180, 720, 90, 140),
    shirt: red, pants: blue,
    hair: 'sides', body: blue + P('M690 640H910V870H690Z') + both(blue + P('M690 535H740V660H690Z') + yellow + C(715, 670, 22)) + blue + R(735, 710, 130, 100, 14) + L('M640 690Q660 780 690 790M960 690Q940 780 910 790'),
    hat: yellow + P('M660 220Q650 50 800 60Q950 50 940 220Z') + red + P('M655 165H945V225H655Z') + yellow + E(800, 235, 300, 52),
    extra: brown + R(1085, 420, 46, 720, 20) + black + P('M980 180H1025V330Q1025 370 1085 370V180H1131V370Q1190 370 1190 330V180H1236V340Q1236 430 1108 430Q980 430 980 340Z') + peach + C(1108, 915, 54) });

  p('pilot', 'Pilot', {
    scenery: scene.air() + scene.ground(880, lime) + scene.ground(980, gray),
    shirt: white, pants: blue, tone: black,
    body: collar + tie + yellow + both(P('M640 560L700 532L715 575L640 605Z') + R(655, 700, 85, 34, 8)) + belt,
    hat: cap(yellow + P('M800 105L830 150L800 180L770 150Z') + both(L('M765 145L700 135'))),
    extra: brown + R(1010, 900, 290, 210, 26) + black + P('M1095 900V850H1215V900H1180V882H1130V900Z') + L('M1070 900V1110M1240 900V1110'),
    back: at(330, 430, 0.8, red + P('M-220 40Q-230-10-120-20H130Q230 0 240 50Q220 90 130 90H-100Q-190 80-220 40Z') + blue + P('M-200 10L-240-90H-170L-100-15Z') + P('M-40 50H70L-30 180H-90Z') + sky + P('M120-10Q180 0 200 35H120Z')) });
}
