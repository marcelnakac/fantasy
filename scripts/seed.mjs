import pg from 'pg'

const CLUBS = [
  {
    name: 'ŠK Dynamo Diviaky',
    short: 'DIV',
    color: '#1d4ed8',
    gk: ['Matej Vaclavík', 'Lukáš Považan', 'Ivan Valko'],
    def: ['Radoslav Ursíny', 'Maroš Magoč', 'Peter Koleno', 'Denis Slivka', 'Jakub Keliar', 'Dávid Klein', 'Marek Chovanec', 'Jaroslav Koleno'],
    mid: ['Ľubomír Mandík', 'Miroslav Sapieta', 'Miloslav Šarlina', 'Lukáš Martin Paučula', 'Branislav Jesenský', 'Filip Bella', 'Matej Marček', 'Róbert Tomahogh', 'Andrej Lomnický', 'Rastislav Karas'],
    fwd: ['Radoslav Ďanovský', 'Ľubomír Horváth'],
  },
  {
    name: 'FK Predmier',
    short: 'PRE',
    color: '#dc2626',
    gk: ['Jozef Minárik'],
    def: ['Marek Slobodník', 'Dominik Hrehor', 'Oliver Rentka', 'Martin Praženica', 'Samuel Pistovčák', 'Samuel Popelka', 'Roman Husár', 'Marek Lokaj', 'Juraj Jánošík', 'Leo Šebík'],
    mid: ['Matúš Klus', 'Jakub Borovička', 'Marek Hrehor', 'Patrik Matúšek', 'Matej Majtán', 'Adrien Nedeljak', 'Adam Hanulík', 'Matúš Čička', 'Samuel Šefara'],
    fwd: ['Matej Kmecík', 'Richard Uríček', 'Ivan Šebík'],
  },
  {
    name: 'TJ Sokol Zubrohlava',
    short: 'ZUB',
    color: '#15803d',
    gk: ['Filip Stoklasa', 'Lukáš Gužík'],
    def: ['Tibor Svetlák', 'Peter Sopúch', 'Juraj Kurják', 'Rastislav Jagnešák', 'Michal Hradský', 'Juraj Siman', 'Timotej Skurčák', 'Marek Čučka', 'Jozef Ľešňovský'],
    mid: ['Ján Jurky', 'Tomáš Fidrik', 'Luis Carlos Palomino Quintero', 'Patrik Jagnešák', 'Samuel Rapšík', 'Roman Sokol', 'Boris Rentka', 'Tomáš Hollý', 'Kaua Do Nascimento Souto Diniz', 'Ivan Banas', 'Miroslav Nevedel'],
    fwd: ['Samuel Ratičák', 'René Blahút'],
  },
  {
    name: 'FC 34 Liptovský Mikuláš - Palúdzka',
    short: 'FC34',
    color: '#0f172a',
    gk: ['Milan Moravčík', 'Radko Václav', 'Bruno Kubáň'],
    def: ['Ivan Svyntsytskyi', 'Filip Berko', 'Ľuboš Veščičík', 'Diogo Carlos Ferreira Da Silva', 'Pedro Furlan Berbel Senis'],
    mid: ['Šimon Šimko', 'Peter Hoferica', 'Patrik Gutleber', 'Renan Augusto Pavani', 'Ivan Klein', 'Jakub Bavoľár', 'Arben Hazrolli', 'Jakub Holiga', 'Norbert Hoferica', 'Adam Mašura', 'Radoslav Mrázik'],
    fwd: ['Francesco Briscoli', 'Adryan Candido Silveira G Nascimento', 'Cauê Pontel Deodato', 'Peter Rusnačko'],
  },
  {
    name: 'ŠK Závažná Poruba',
    short: 'ZAP',
    color: '#ea580c',
    gk: ['Radoslav Mudroň', 'Matúš Mikušiak'],
    def: ['Tomáš Jurík', 'Daniel Kováč', 'Lukáš Bielák', 'Tomáš Bobrík', 'Damián Ovšiak', 'Matúš Hyben', 'Lukas Ambróz'],
    mid: ['Samuel Dubovský', 'Matúš Šuna', 'Matúš Slabecius', 'Mário Devoša', 'Jakub Piovarci', 'Jaroslav Podhorány', 'Milan Kokavec', 'Mário Mydliar', 'Lukáš Čajnák'],
    fwd: ['Matej Brtáň', 'Samuel Rolný', 'Boris Dvorský', 'Dávid Križka', 'Adam Pribylinec'],
  },
  {
    name: 'OFK Teplička nad Váhom',
    short: 'TEP',
    color: '#7c3aed',
    gk: ['Lukáš Sedlák', 'Patrik Struhal'],
    def: ['Marek Šeliga', 'Filip Poljak', 'Jaroslav Hruška', 'Samuel Staník', 'Timotej Beliančin', 'Samuel Husár', 'Filip Šeliga (D)', 'Lukáš Ostrák', 'Pavol Gajdošík'],
    mid: ['Martin Hikaník', 'Dávid Stančík', 'Slavomír Kapusniak', 'Samuel Gajdošík', 'Peter Ďungel', 'Marko Bugala', 'Juraj Hlivka', 'Ľubomír Chovanko', 'Martin Mačinek', 'Matúš Kysela', 'Samuel Ševčik', 'Filip Mráz'],
    fwd: ['Lukáš Blaščik', 'Andrej Mintál', 'Samuel Cigánik'],
  },
  {
    name: 'TJ Družstevník Liptovská Štiavnica',
    short: 'LST',
    color: '#0891b2',
    gk: ['Matúš Čieško'],
    def: ['Pavol Strmenský', 'Marek Potocký', 'Tomáš Požár', 'Branislav Murín', 'Sebastián Gerec', 'Matúš Kostolný', 'Erik Matiaško'],
    mid: ['Lukáš Soumar', 'Matej Špirňák', 'Kristián Demko', 'Ján Mihálik', 'Ľuboš Rázga', 'Jakub Uhričík', 'Erik Bradiak', 'Boris Brašeň', 'Pavel Šiška'],
    fwd: ['Peter Huba', 'Patrik Ondrík', 'Jozef Magušin', 'Marek Pavlík', 'Ján Kohút'],
  },
  {
    name: 'TJ Družstevník Belá - Dulice',
    short: 'BED',
    color: '#ca8a04',
    gk: ['Michal Halaša', 'Radoslav Taraba'],
    def: ['Milan Koleník', 'Samuel Rybárik', 'Tomáš Mravec', 'Andrej Čepan', 'Ján Boďa', 'Ján Jariabka', 'Andrej Velits', 'Martin Jesenský'],
    mid: ['Radoslav Kmeť', 'Šimon Ďanovský', 'Jakub Dolník', 'Samuel Fazika', 'Ján Oravec', 'Lukáš Štyriak', 'Jaroslav Taraba', 'Lukáš Saniga', 'Samuel Tobias Staník', 'Michal Šipula'],
    fwd: ['Peter Paulovič', 'Michal Čierny', 'Tomáš Kucej', 'Branislav Ivanka'],
  },
  {
    name: 'TJ Slovan Podvysoká',
    short: 'POD',
    color: '#be123c',
    gk: ['Matej Galgánek', 'Jozef Hruška', 'Filip Piroščák'],
    def: ['Marián Jarabica', 'Marek Zahaluk', 'Kamil Jašúrek', 'Peter Šurík'],
    mid: ['Jakub Štrkáň', 'Dominik Ploštica', 'Patrik Jarabica', 'Christián Chovanec', 'Gabriel Kubišta', 'Jakub Krela', 'Matteo Burgo', 'Marián Hruška', 'Daniel Novák', 'Nicolas Sýkora'],
    fwd: ['Lukáš Ševčík', 'Roman Konečný', 'Michal Ľuptovec'],
  },
  {
    name: 'ŠK Čierne',
    short: 'CIE',
    color: '#b91c1c',
    gk: ['Martin Gavlák', 'Filip Švancár', 'Miroslav Miko', 'Peter Fonš'],
    def: ['Damián Benko', 'Marián Čačurák', 'Filip Klus', 'Andrej Valčuha', 'Ján Malik', 'Tomáš Maslík', 'Jakub Vorek'],
    mid: ['Vojtěch Kaniok', 'Maroš Krenželák', 'Daniel Janita', 'Peter Staňo', 'Adrián Greguš', 'Marek Kyris', 'Roman Baláž', 'Alex Linhart', 'Tomáš Linhart', 'Tomáš Sikora', 'Juraj Moják', 'Branislav Kubica'],
    fwd: ['Eduard Byrtus', 'Filip Szotkowski', 'Celestin Stehura', 'René Mrenka'],
  },
  {
    name: 'ŠK Tvrdošín',
    short: 'TVR',
    color: '#2563eb',
    gk: ['Adam Jančo'],
    def: ['Tadeáš Ťapaj', 'Marek Kuboš', 'Marek Košarišťan', 'Martin Šimičák', 'Dávid Bakoš'],
    mid: ['Viliam Šutty', 'Marcel Nákačka', 'Martin Kuboš', 'Radovan Medvecký', 'Adam Jurík', 'Oliver Šutty', 'Filip Kováč', 'Andrej Karas', 'Martin Košarišťan', 'Jerguš Lajmon'],
    fwd: ['Milan Ferenčík', 'Miloš Bútora', 'Dávid Mauro Bakoš', 'Michal Suroviak'],
  },
  {
    name: 'ŠK Belá',
    short: 'BEL',
    color: '#16a34a',
    gk: ['Adrián Tichák', 'Adam Cingel'],
    def: ['Kristián Krška', 'Samuel Šipčiak', 'Nikolas Macko', 'Erik Remek', 'Marcel Minárik'],
    mid: ['Matej Bačínsky', 'Adam Hampl', 'Juraj Poliak', 'Peter Tlacháč', 'Rudolf Šipčiak', 'Ján Mažgút', 'Roman Jankovský', 'Tomáš Janťák', 'Tobias Bobčík'],
    fwd: ['Jozef Žingora', 'Miloš Kubala', 'Michal Šipčiak', 'Samuel Boháč', 'Štefan Macho', 'Jakub Konštiak'],
  },
  {
    name: 'OŠK RENOP Liptovská Teplá',
    short: 'REN',
    color: '#0d9488',
    gk: ['Juraj Lukáč'],
    def: ['Samuel Smolka', 'Ladislav Porubän', 'Jozef Tulinský', 'Jozef Žiaran', 'Marcel Eliáš', 'Oleksii Gongalschi', 'Martin Matula', 'Tobias Ovšak'],
    mid: ['Nicolas Dobšinský', 'Peter Kvasničák', 'Sebastián Jurčo', 'Peter Hutník', 'Kristián Múdry', 'Mário Almaský', 'Libor Chovanec', 'Richard Šimo', 'Milan Eliaš'],
    fwd: ['Peter Sališ', 'Filip Gejdoš'],
  },
  {
    name: 'Oravan Oravská Jasenica',
    short: 'ORA',
    color: '#9333ea',
    gk: ['Filip Žofaj', 'Rastislav Bugaj', 'Richard Florek'],
    def: ['Adrián Hvoľka', 'Tobias Hurák', 'Adam Jamrich', 'Milomir Sivčevič', 'Jakub Fedor'],
    mid: ['Stanislav Polák', 'Patrik Žofaj', 'Štefan Verníček', 'Andrej Hojo', 'Patrik Slovík', 'Ľuboš Borek', 'Patrik Žofaj (Z)', 'Ján Bartkovjak', 'Martin Hvolka', 'Michal Hvolka', 'Radovan Bakaľa', 'Adam Sitárik', 'Oliver Tomaštík', 'Marko Madleňák', 'Marián Michalčík', 'Ľubomír Iliev', 'Andrej Polák'],
    fwd: ['Vladimír Trabalík', 'Denis Žofaj', 'Filip Harmata'],
  },
]

const BASE_PRICE = { GK: 45, DEF: 50, MID: 58, FWD: 65 }

function hash(text) {
  let h = 0
  for (const ch of text) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return h
}

function priceFor(position, name) {
  const spread = (hash(name) % 15) - 5
  return BASE_PRICE[position] + spread
}

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL })

async function main() {
  const picks = await pool.query('SELECT COUNT(*)::int AS n FROM picks')
  if (picks.rows[0].n > 0) {
    throw new Error('Picks exist - refusing to replace clubs and players')
  }

  await pool.query('TRUNCATE players, clubs, player_stats, gameweeks RESTART IDENTITY')

  let playerCount = 0
  for (const club of CLUBS) {
    const { rows } = await pool.query(
      'INSERT INTO clubs (name, short_name, color) VALUES ($1, $2, $3) RETURNING id',
      [club.name, club.short, club.color],
    )
    const clubId = rows[0].id
    const groups = [
      ['GK', club.gk],
      ['DEF', club.def],
      ['MID', club.mid],
      ['FWD', club.fwd],
    ]
    for (const [position, names] of groups) {
      for (const raw of names) {
        const name = raw.replace(/ \((D|Z)\)$/, '')
        await pool.query(
          'INSERT INTO players (club_id, name, position, price) VALUES ($1, $2, $3, $4)',
          [clubId, name, position, priceFor(position, raw)],
        )
        playerCount++
      }
    }
  }

  const firstDeadline = new Date('2026-10-16T16:00:00Z')
  for (let id = 1; id <= 26; id++) {
    const deadline = new Date(firstDeadline.getTime() + (id - 12) * 7 * 24 * 3600 * 1000)
    await pool.query(
      'INSERT INTO gameweeks (id, deadline, finished) VALUES ($1, $2, $3)',
      [id, deadline.toISOString(), id < 12],
    )
  }

  console.log(`Seeded ${CLUBS.length} clubs, ${playerCount} players, 26 gameweeks`)
}

main()
  .catch((err) => {
    console.error(err)
    process.exitCode = 1
  })
  .finally(() => pool.end())
