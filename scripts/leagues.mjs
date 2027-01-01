export const SEASON = '2026/2027'

// appSpace is the sportnet API namespace of the federation that runs the competition.
export const FEDERATIONS = {
  SsFZ: 'Stredoslovenský zväz',
  VsFZ: 'Východoslovenský zväz',
  ZsFZ: 'Západoslovenský zväz',
  BFZ: 'Bratislavský zväz',
}

const league = (federation, slug, tier, name, group, competitionId, partId, appSpace = federation) => ({
  slug,
  tier,
  name,
  group: group ? `${federation} · ${group}` : federation,
  federation,
  appSpace,
  competitionId,
  partId,
})

const ROMAN = { 3: 'III', 6: 'VI', 7: 'VII', 8: 'VIII' }
const slugify = (text) =>
  text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

// District (ObFZ) and sub-regional federation leagues: 6th/7th/8th tier of a regional federation.
const local = (federation, appSpace, districtSlug, districtName, tier, suffix, competitionId, partId) =>
  league(
    federation,
    [districtSlug, `${ROMAN[tier].toLowerCase()}-liga`, suffix && slugify(suffix)].filter(Boolean).join('-'),
    tier,
    `${ROMAN[tier]}. liga${suffix ? ` ${suffix}` : ''}`,
    districtName,
    competitionId,
    partId,
    appSpace,
  )

export const LEAGUES = [
  // Stredoslovenský zväz
  league('SsFZ', 'iv-liga', 4, 'IV. liga', null, '6a154cf844ff24612e07e083', '6a154cf83bff416b52e1da2d'),
  league('SsFZ', 'v-liga-sever', 5, 'V. liga Sever', 'sk. Sever', '6a193c2644ff24612e37f321', '6a193c3fb5f9fd8631502df5'),
  league('SsFZ', 'v-liga-juh', 5, 'V. liga Juh', 'sk. Juh', '6a193c2644ff24612e37f321', '6a193c5fb5f9fd8631502df6'),
  league('SsFZ', 'vi-liga-a', 6, 'VI. liga A', 'sk. A', '6a193c9344ff24612e38c297', '6a193cacb5f9fd8631502e00'),
  league('SsFZ', 'vi-liga-b', 6, 'VI. liga B', 'sk. B', '6a193c9344ff24612e38c297', '6a193cbfb5f9fd8631502e01'),
  league('SsFZ', 'vi-liga-c', 6, 'VI. liga C', 'sk. C', '6a193c9344ff24612e38c297', '6a193cd5b5f9fd8631502e02'),
  league('SsFZ', 'vi-liga-d', 6, 'VI. liga D', 'sk. D', '6a193c9344ff24612e38c297', '6a193cefb5f9fd8631502e03'),

  // Východoslovenský zväz
  league('VsFZ', 'vsfz-iv-liga', 4, 'IV. liga Východ', null, '6a0f09fd5736165c0e627a32', '6a14145d3bff416b52e1d80c'),
  league('VsFZ', 'vsfz-v-liga-juh', 5, 'V. liga Juh', 'sk. Juh', '6a0f0a525736165c0e6330fd', '6a1414a33bff416b52e1d80e'),
  league('VsFZ', 'vsfz-v-liga-sever', 5, 'V. liga Sever', 'sk. Sever', '6a5df775705f8e9a4940e79b', '6a5df775901ea953037c8d32'),
  league('VsFZ', 'vsfz-vi-liga-kosicko-gemerska', 6, 'VI. liga Košicko-gemerská', 'Košicko-gemerská', '6a0f0a745736165c0e637097', '6a1414c03bff416b52e1d80f'),
  league('VsFZ', 'vsfz-vi-liga-podtatranska', 6, 'VI. liga Podtatranská', 'Podtatranská', '6a0f0b285736165c0e64e8f7', '6a1415313bff416b52e1d812'),
  league('VsFZ', 'vsfz-vi-liga-vihorlatsko-dukelska', 6, 'VI. liga Vihorlatsko-dukelská', 'Vihorlatsko-dukelská', '6a0f0b0b5736165c0e64adc1', '6a1415103bff416b52e1d811'),
  league('VsFZ', 'vsfz-vi-liga-zemplinska', 6, 'VI. liga Zemplínska', 'Zemplínska', '6a0f0a8c5736165c0e63a24f', '6a1414f43bff416b52e1d810'),
  league('VsFZ', 'vsfz-vi-liga-sarisska', 6, 'VI. liga Šarišská', 'Šarišská', '6a0f0b5a5736165c0e655762', '6a1415503bff416b52e1d813'),

  // Západoslovenský zväz
  league('ZsFZ', 'zsfz-iv-liga', 4, 'IV. liga', null, '6a0fdf345736165c0e132e9a', '6a0fdf343bff416b52e1cfe7'),
  league('ZsFZ', 'zsfz-v-liga-juhovychod', 5, 'V. liga Juhovýchod', 'Juhovýchod', '6a0ff1ef5736165c0e3f366c', '6a0ff1ef3bff416b52e1d011'),
  league('ZsFZ', 'zsfz-v-liga-severozapad', 5, 'V. liga Severozápad', 'Severozápad', '6a0ff21f5736165c0e3fa12b', '6a0ff21f3bff416b52e1d012'),
  league('ZsFZ', 'zsfz-vi-liga-sever', 6, 'VI. liga Sever', 'Sever', '6a0ff3395736165c0e424726', '6a0ff3393bff416b52e1d023'),
  league('ZsFZ', 'zsfz-vi-liga-juh', 6, 'VI. liga Juh', 'Juh', '6a0ff2a75736165c0e40d814', '6a0ff2a73bff416b52e1d015'),
  league('ZsFZ', 'zsfz-vi-liga-severovychod', 6, 'VI. liga Severovýchod', 'Severovýchod', '6a0ff3155736165c0e41f151', '6a0ff3153bff416b52e1d022'),
  league('ZsFZ', 'zsfz-vi-liga-stred', 6, 'VI. liga Stred', 'Stred', '6a0ff2525736165c0e4014cd', '6a0ff2523bff416b52e1d013'),
  league('ZsFZ', 'zsfz-vi-liga-vychod', 6, 'VI. liga Východ', 'Východ', '6a0ff2845736165c0e4082f9', '6a0ff2843bff416b52e1d014'),
  league('ZsFZ', 'zsfz-vi-liga-zapad', 6, 'VI. liga Západ', 'Západ', '6a0ff2d65736165c0e4155e3', '6a0ff2d63bff416b52e1d01e'),

  // Bratislavský zväz
  league('BFZ', 'bfz-iv-liga', 4, 'IV. liga', null, '6a1201b044ff24612e96f228', '6a180319c9a61a70ee926907'),
  league('BFZ', 'bfz-v-liga', 5, 'V. liga', null, '6a1201f944ff24612e97a052', '6a180371c9a61a70ee92690b'),

  // Bratislavský zväz: 6. a 7. liga hrajú obvodné zväzy
  local('BFZ', 'BA-mesto', 'ba-mesto', 'ObFZ Bratislava-mesto', 6, '', '6a23e9a0233cdeb1e71cfc2f', '6a23e9e207041eda4046bc8f'),
  local('BFZ', 'BA-vidiek', 'ba-vidiek', 'ObFZ Bratislava-vidiek', 6, '', '6a30ef8ee4bf1215246cc80d', '6a30f3160b755716bcd99411'),
  local('BFZ', 'BA-mesto', 'ba-mesto', 'ObFZ Bratislava-mesto', 7, '', '6a23e719233cdeb1e716a3ba', '6a23e78f07041eda4046bc8e'),
  local('BFZ', 'BA-vidiek', 'ba-vidiek', 'ObFZ Bratislava-vidiek', 7, '', '6a310515e4bf1215248f7fc3', '6a3105460b755716bcd99459'),

  // III. liga (celoslovenská súťaž SFZ, skupiny podľa regiónu)
  league('VsFZ', 'iii-liga-vychod', 3, 'III. liga Východ', 'skupina Východ', '6a0da2fa5736165c0ec9843e', '6a173c9ec9a61a70ee926738', 'futbalsfz.sk'),
  league('SsFZ', 'iii-liga-stred', 3, 'III. liga Stred', 'skupina Stred', '6a0da2fa5736165c0ec9843e', '6a173c81c9a61a70ee926737', 'futbalsfz.sk'),
  league('ZsFZ', 'iii-liga-zapad', 3, 'III. liga Západ', 'skupina Západ', '6a0da2fa5736165c0ec9843e', '6a173c66c9a61a70ee926736', 'futbalsfz.sk'),

  // Východoslovenský zväz: 7. a 8. liga
  local('VsFZ', 'obfz-bardejov.futbalnet.sk', 'bardejov', 'ObFZ Bardejov', 7, '', '6a1e683444ff24612e3a21db', '6a1e68728d3969cef869c880'),
  local('VsFZ', 'obfz-bardejov.futbalnet.sk', 'bardejov', 'ObFZ Bardejov', 8, '', '6a1e68c344ff24612e3b2ed6', '6a1e68e28d3969cef869c881'),
  local('VsFZ', 'obfz-humenne.futbalnet.sk', 'humenne', 'ObFZ Humenné', 7, '', '6a22c028233cdeb1e751845c', '6a22c06107041eda4046bb24'),
  local('VsFZ', 'obfz-humenne.futbalnet.sk', 'humenne', 'ObFZ Humenné', 8, '', '6a22c0b9233cdeb1e7526067', '6a22c0fc07041eda4046bb25'),
  local('VsFZ', 'ObFZ-KE-okolie', 'kosice-okolie', 'ObFZ Košice-okolie', 7, '', '6a267bc4233cdeb1e7e92ff0', '6a267be007041eda4046c09b'),
  local('VsFZ', 'ObFZ-KE-okolie', 'kosice-okolie', 'ObFZ Košice-okolie', 8, '', '6a267c12233cdeb1e7e9dd03', '6a267c2107041eda4046c0a7'),
  local('VsFZ', 'obfz-michalovce', 'michalovce', 'ObFZ Michalovce', 7, 'A', '6a2fb735e4bf121524fb09e2', '6a3ce9b05a99fcd8c41ed835'),
  local('VsFZ', 'obfz-michalovce', 'michalovce', 'ObFZ Michalovce', 7, 'B', '6a2fb757e4bf121524fb4974', '6a3ce9d55a99fcd8c41ed836'),
  local('VsFZ', 'ObFZ-Poprad', 'poprad', 'Podtatranský zväz (Poprad)', 7, '', '6a27cd57225470a9be1a7686', '6a27cd7107041eda4046c631'),
  local('VsFZ', 'ObFZ-Poprad', 'poprad', 'Podtatranský zväz (Poprad)', 8, '', '6a27cec3225470a9be1ca9fa', '6a27ced807041eda4046c637'),
  local('VsFZ', 'ObFZ-Presov', 'presov', 'ObFZ Prešov', 7, '', '6a22a6e7233cdeb1e729518b', '6a22a6fa07041eda4046baa4'),
  local('VsFZ', 'ObFZ-Presov', 'presov', 'ObFZ Prešov', 8, '', '6a22a723233cdeb1e729a3d3', '6a22a72f07041eda4046baa5'),
  local('VsFZ', 'obfz-roznava.futbalnet.sk', 'roznava', 'ObFZ Rožňava', 7, '', '6a2bdb09e4bf1215244cde54', '6a436438a190479d48fefbad'),
  local('VsFZ', 'sofz-spisska-nova-ves.futbalnet.sk', 'spisska-nova-ves', 'SOFZ Spišská Nová Ves', 7, '', '6a2ffe06e4bf1215247c8fb4', '6a30ef900b755716bcd9940b'),
  local('VsFZ', 'obfz-stara-lubovna.futbalnet.sk', 'stara-lubovna', 'ObFZ Stará Ľubovňa', 7, '', '6a1c356444ff24612eed70b6', '6a58cda7901ea953037b479f'),
  local('VsFZ', 'ondavsky-futbalovy-zvaz.futbalnet.sk', 'svidnik', 'OOFZ Svidník', 7, '', '6a1d3ce044ff24612e48b0dd', '6a1d3ea68d3969cef869c624'),
  local('VsFZ', 'obfz-trebisov.futbalnet.sk', 'trebisov', 'ObFZ Trebišov', 7, '', '6a2e535ce4bf121524150c48', '6a3a75f6c8f4f5036b6ea91a'),
  local('VsFZ', 'obfz-vranov-nad-toplou.futbalnet.sk', 'vranov', 'ObFZ Vranov nad Topľou', 7, '', '6a1e8e2d44ff24612e879ec5', '6a383d0f0b755716bcd9bc83'),

  // Stredoslovenský zväz: 7. a 8. liga
  local('SsFZ', 'ObFZ-Banska-Bystrica', 'banska-bystrica', 'ObFZ Banská Bystrica', 7, '', '6a26854e233cdeb1e7fbc983', '6a26869f07041eda4046c0de'),
  local('SsFZ', 'ObFZ-Banska-Bystrica', 'banska-bystrica', 'ObFZ Banská Bystrica', 8, '', '6a268587233cdeb1e7fc37a0', '6a26866907041eda4046c0dd'),
  local('SsFZ', 'obfz-kysuc.futbalnet.sk', 'kysuce', 'ObFZ Kysuce', 7, '', '6a18252844ff24612e111167', '6a1e6a8b8d3969cef869c886'),
  local('SsFZ', 'lfz-liptovsky-mikulas.futbalnet.sk', 'liptov', 'LFZ Liptovský Mikuláš', 7, '', '6a294e34225470a9be5c153b', '6a3904d70b755716bcd9c00a'),
  local('SsFZ', 'lfz-liptovsky-mikulas.futbalnet.sk', 'liptov', 'LFZ Liptovský Mikuláš', 8, '', '6a29527c225470a9be62bd38', '6a390aa40b755716bcd9c01d'),
  local('SsFZ', 'obfz-lucenec.futbalnet.sk', 'lucenec', 'ObFZ Lučenec', 7, '', '6a2f7dfee4bf121524891077', '6a2f81c5d94188409a66bf64'),
  local('SsFZ', 'oravsky-futbalovy-zvaz.futbalnet.sk', 'orava', 'Oravský zväz', 7, '', '6a154c8844ff24612e06f5f6', '6a154d0e3bff416b52e1da2e'),
  local('SsFZ', 'oravsky-futbalovy-zvaz.futbalnet.sk', 'orava', 'Oravský zväz', 8, '', '6a15571244ff24612e1c797d', '6a1559e53bff416b52e1da40'),
  local('SsFZ', 'obfz-rimavska-sobota.futbalnet.sk', 'rimavska-sobota', 'ObFZ Rimavská Sobota', 7, '', '6a32e82ae5a4847e6228c344', '6a3535bc0b755716bcd9b146'),
  local('SsFZ', 'TFZ', 'turiec', 'Turčiansky zväz', 7, '(I. trieda)', '6a1813b044ff24612ef5bba9', '6a3d07ff5a99fcd8c41ed8fc'),
  local('SsFZ', 'TFZ', 'turiec', 'Turčiansky zväz', 8, '(II. trieda)', '6a1813f844ff24612ef62593', '6a3d081f5a99fcd8c41ed8fd'),
  local('SsFZ', 'obfz-velky-krtis.futbalnet.sk', 'velky-krtis', 'ObFZ Veľký Krtíš', 7, '', '6a27bcb9225470a9be01c278', '6a3187a00b755716bcd99abe'),
  local('SsFZ', 'obfz-ziar-nad-hronom.futbalnet.sk', 'ziar-nad-hronom', 'ObFZ Žiar nad Hronom', 7, '', '6a143c8944ff24612ee0974f', '6a143ca13bff416b52e1d8ab'),
  local('SsFZ', 'obfz-ziar-nad-hronom.futbalnet.sk', 'ziar-nad-hronom', 'ObFZ Žiar nad Hronom', 8, '', '6a143cce44ff24612ee11a27', '6a143ce23bff416b52e1d8ac'),
  local('SsFZ', 'obfz-zilina', 'zilina', 'ObFZ Žilina', 7, '(I. trieda)', '6a467a7d97d4e73d18fe8f44', '6a467a9f3ac2fe40cc0e3d77'),
  local('SsFZ', 'obfz-zilina', 'zilina', 'ObFZ Žilina', 8, '(II. trieda)', '6a47f53297d4e73d18c18515', '6a47f6c35d3836e51d7eb285'),
  local('SsFZ', 'obfz-zvolen.futbalnet.sk', 'zvolen', 'ObFZ Zvolen', 7, '(I. trieda) Juh', '6a255261233cdeb1e7a53d4b', '6a46140fc89d6650f060c7d4'),
  local('SsFZ', 'obfz-zvolen.futbalnet.sk', 'zvolen', 'ObFZ Zvolen', 7, '(I. trieda) Sever', '6a255261233cdeb1e7a53d4b', '6a293946076b8e72ac234bff'),

  // Západoslovenský zväz: 7. a 8. liga
  local('ZsFZ', 'obfz-dunajska-streda', 'dunajska-streda', 'ObFZ Dunajská Streda', 7, '', '6a17fb9d44ff24612ecf19e4', '6a17fb9dc9a61a70ee926900'),
  local('ZsFZ', 'obfz-dunajska-streda', 'dunajska-streda', 'ObFZ Dunajská Streda', 8, '', '6a3046abe4bf12152410590e', '6a3046ab0b755716bcd99347'),
  local('ZsFZ', 'obfz-galanta.futbalnet.sk', 'galanta', 'ObFZ Galanta', 7, 'A', '6a2c0666e4bf121524a0bdb4', '6a350bbe0b755716bcd9b03d'),
  local('ZsFZ', 'obfz-galanta.futbalnet.sk', 'galanta', 'ObFZ Galanta', 7, 'B', '6a2c0666e4bf121524a0bdb4', '6a4e2e0cbd81013dc7a6938e'),
  local('ZsFZ', 'obfz-komarno.futbalnet.sk', 'komarno', 'ObFZ Komárno', 7, '', '6a2667b4233cdeb1e7bf8ecb', '6a2eedc9d94188409a66bea4'),
  local('ZsFZ', 'obfz-levice.futbalnet.sk', 'levice', 'ObFZ Levice', 7, '', '6a26a26b233cdeb1e73686ef', '6a27be9907041eda4046c5d4'),
  local('ZsFZ', 'obfz-levice.futbalnet.sk', 'levice', 'ObFZ Levice', 8, '', '6a26a2ea233cdeb1e7378075', '6a27beca07041eda4046c5d5'),
  local('ZsFZ', 'obfz-nitra.futbalnet.sk', 'nitra', 'ObFZ Nitra', 7, '', '6a1f41cc233cdeb1e7206aec', '6a1f45cc8d3969cef869ca07'),
  local('ZsFZ', 'obfz-nitra.futbalnet.sk', 'nitra', 'ObFZ Nitra', 8, 'A', '6a1f420b233cdeb1e720ca7c', '6a1f45f58d3969cef869ca08'),
  local('ZsFZ', 'obfz-nitra.futbalnet.sk', 'nitra', 'ObFZ Nitra', 8, 'B', '6a1f4269233cdeb1e721462c', '6a1f461f8d3969cef869ca09'),
  local('ZsFZ', 'ObFZ-Nove-Zamky', 'nove-zamky', 'ObFZ Nové Zámky', 7, '', '6a1de63f44ff24612e84982b', '6a1de67d8d3969cef869c823'),
  local('ZsFZ', 'ObFZ-Nove-Zamky', 'nove-zamky', 'ObFZ Nové Zámky', 8, '', '6a1de6db44ff24612e858d41', '6a1de70c8d3969cef869c824'),
  local('ZsFZ', 'obfz-povazska-bystrica.futbalnet.sk', 'povazska-bystrica', 'ObFZ Považská Bystrica', 7, '', '6a0ea6b45736165c0eaa9d93', '6a0ea7203bff416b52e1cc91'),
  local('ZsFZ', 'obfz-povazska-bystrica.futbalnet.sk', 'povazska-bystrica', 'ObFZ Považská Bystrica', 8, '', '6a0ea7c85736165c0eac8ef6', '6a0ea7e93bff416b52e1cc92'),
  local('ZsFZ', 'obfz-prievidza', 'prievidza', 'ObFZ Prievidza', 7, '', '6a16fb0144ff24612e412a4c', '6a16fb89c9a61a70ee9266e5'),
  local('ZsFZ', 'obfz-prievidza', 'prievidza', 'ObFZ Prievidza', 8, 'A', '6a16fcd944ff24612e4478f8', '6a16fd00c9a61a70ee9266e6'),
  local('ZsFZ', 'obfz-prievidza', 'prievidza', 'ObFZ Prievidza', 8, 'B', '6a1893a344ff24612ef44956', '6a1893edb5f9fd8631502d56'),
  local('ZsFZ', 'obfz-senica.futbalnet.sk', 'senica', 'ObFZ Senica', 7, '', '6a2bfb69e4bf1215248a0202', '6a3154860b755716bcd99a86'),
  local('ZsFZ', 'obfz-senica.futbalnet.sk', 'senica', 'ObFZ Senica', 8, '', '6a2bfaa3e4bf12152488a64b', '6a3154620b755716bcd99a85'),
  local('ZsFZ', 'obfz-topolcany.futbalnet.sk', 'topolcany', 'ObFZ Topoľčany', 7, '', '6a27bb4b225470a9beffaacf', '6a27bbec07041eda4046c5d2'),
  local('ZsFZ', 'obfz-topolcany.futbalnet.sk', 'topolcany', 'ObFZ Topoľčany', 8, '', '6a27bd6c225470a9be02d35c', '6a27bdbf07041eda4046c5d3'),
  local('ZsFZ', 'ObFZTrencin', 'trencin', 'ObFZ Trenčín', 7, '', '6a217b1f233cdeb1e76426f4', '6a29bc41076b8e72ac234d06'),
  local('ZsFZ', 'ObFZTrencin', 'trencin', 'ObFZ Trenčín', 8, 'Juh', '6a217b51233cdeb1e764b240', '6a22ec6a07041eda4046bb62'),
  local('ZsFZ', 'ObFZTrencin', 'trencin', 'ObFZ Trenčín', 8, 'Sever', '6a217b8e233cdeb1e7653743', '6a2fce7fd94188409a66c0f3'),
  local('ZsFZ', 'ObFZ-Trnava', 'trnava', 'ObFZ Trnava', 7, '', '6a26ec1f233cdeb1e7bba90d', '6a26ec7707041eda4046c4f4'),
  local('ZsFZ', 'ObFZ-Trnava', 'trnava', 'ObFZ Trnava', 8, 'A', '6a26eef5233cdeb1e7bfcfcc', '6a26ef1207041eda4046c4f8'),
  local('ZsFZ', 'ObFZ-Trnava', 'trnava', 'ObFZ Trnava', 8, 'B', '6a26edb8233cdeb1e7bde2ad', '6a26eddb07041eda4046c4f7'),
]
