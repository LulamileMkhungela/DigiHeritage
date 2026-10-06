import type { LangCode } from '../types';

/**
 * Peoples & cultures of South Africa — short, respectful introductions written
 * for young learners. These are *starting points*, not the final word: every
 * profile invites the community to add, correct and deepen it (Indaba Q&A,
 * archive contributions, custodian review).
 *
 * Editorial rules (see docs/11):
 *  - Describe living cultures in the present tense; avoid colonial-era labels.
 *  - Sacred / initiation knowledge is named but never described.
 *  - Every profile lists its sources; contested facts are flagged as such.
 */

export interface CultureQuiz {
  q: string;
  options: string[];
  answer: number;
}

export interface CultureProfile {
  id: string;
  name: string;
  /** How the people name themselves. */
  selfName: string;
  emoji: string;
  color: string;
  langs: LangCode[];
  regions: string[];
  greeting: { text: string; meaning: string };
  summary: string;
  history: string[];
  values: string;
  dress: string;
  music: string;
  ceremonies: string;
  crafts: string;
  food: string;
  places: string[];
  facts: string[];
  /** Protocol: what to be careful about when recording or sharing. */
  respect: string;
  recipeIds: string[];
  gameIds: string[];
  quiz: CultureQuiz[];
  sources: { title: string; url: string }[];
}

const GOVZA = { title: 'South Africa’s people — gov.za', url: 'https://www.gov.za/about-sa/south-africas-people' };

export const CULTURES: CultureProfile[] = [
  {
    id: 'zulu',
    name: 'amaZulu',
    selfName: 'amaZulu (singular: umZulu)',
    emoji: '🛡️',
    color: '#b5432a',
    langs: ['zu'],
    regions: ['KwaZulu-Natal', 'Gauteng', 'Mpumalanga'],
    greeting: { text: 'Sawubona', meaning: '“We see you” — a greeting that acknowledges the whole person.' },
    summary:
      'isiZulu is the most widely spoken home language in South Africa (about 1 in 4 people). The Zulu kingdom, centred in KwaZulu-Natal, still has a reigning king and a living royal tradition.',
    history: [
      'The Zulu are part of the Nguni-speaking peoples whose ancestors settled along the east coast centuries ago.',
      'In the early 1800s King Shaka kaSenzangakhona built the Zulu kingdom into a powerful state. The kingdom fought the British in 1879 (Isandlwana is remembered as a great victory) before being conquered.',
      'Today the Zulu monarchy is recognised in the Constitution’s framework for traditional leadership, and Zulu culture thrives in cities as much as in rural KwaZulu-Natal.',
    ],
    values:
      'Ubuntu — “umuntu ngumuntu ngabantu” (a person is a person through other people). Respect (inhlonipho) for elders shapes everyday speech and behaviour.',
    dress:
      'Beadwork (ubuhlalu) carries meaning: colours and patterns can send messages, and some pieces are worn at particular stages of life. Isicholo (wide hats) are worn by married women in some areas.',
    music:
      'Isicathamiya — soft-stepping a cappella choral singing made world-famous by Ladysmith Black Mambazo — grew among migrant workers. Indlamu is a high-kicking dance; maskandi is guitar music with praise-style lyrics.',
    ceremonies:
      'Umkhosi woMhlanga (the Reed Dance) is held each September at eNyokeni Royal Palace in Nongoma. Weddings (umshado) and lobola negotiations are major family events.',
    crafts: 'Beadwork, grass weaving (izimbenge baskets and izicephu mats) and clay beer pots (ukhamba).',
    food: 'Uphuthu (crumbly maize porridge) with amasi (soured milk), isijingi (pumpkin porridge), amadumbe, and ujeqe (steamed bread).',
    places: ['eNyokeni Royal Palace, Nongoma', 'Isandlwana battlefield', 'uKhahlamba-Drakensberg'],
    facts: [
      'Umlabalaba is the isiZulu name for the board game Morabaraba.',
      'Clicks in isiZulu (c, q, x) entered Nguni languages through contact with Khoe and San peoples.',
    ],
    respect: 'Royal and ancestral ceremonies have protocols — ask before recording and never share images of rituals without permission.',
    recipeIds: ['uphuthu-amasi', 'ujeqe', 'isijingi'],
    gameIds: ['morabaraba', 'diketo', 'kgati'],
    quiz: [
      { q: 'What does the Zulu greeting “Sawubona” literally mean?', options: ['Good morning', 'We see you', 'Peace be with you', 'Welcome home'], answer: 1 },
      { q: 'What is isicathamiya?', options: ['A beaded hat', 'A maize dish', 'Soft-stepping a cappella choral singing', 'A stick game'], answer: 2 },
      { q: 'Where is Umkhosi woMhlanga (the Reed Dance) held?', options: ['Thaba Bosiu', 'eNyokeni Royal Palace, Nongoma', 'Lake Fundudzi', 'Bo-Kaap'], answer: 1 },
    ],
    sources: [GOVZA, { title: 'Isicathamiya — Wikipedia', url: 'https://en.wikipedia.org/wiki/Isicathamiya' }],
  },
  {
    id: 'xhosa',
    name: 'amaXhosa',
    selfName: 'amaXhosa (singular: umXhosa)',
    emoji: '🌄',
    color: '#2f6f62',
    langs: ['xh'],
    regions: ['Eastern Cape', 'Western Cape'],
    greeting: { text: 'Molo / Molweni', meaning: '“Hello” to one person / to many.' },
    summary:
      'isiXhosa is South Africa’s second most spoken home language. Xhosa-speaking people belong to many related chiefdoms and clans, and are famous for oral poetry, choral music and click-rich speech.',
    history: [
      'Oral tradition traces the kingdom to early leaders Xhosa and Tshawe; Tshawe’s descendants (amaTshawe) built the kingdom by bringing other groups under their rule.',
      'Xhosa chiefdoms resisted colonial expansion in a long series of frontier wars on the Eastern Cape frontier during the 1700s and 1800s.',
      'Many leaders of the liberation struggle — including Nelson Mandela (abaThembu, born at Mvezo) — grew up speaking isiXhosa.',
    ],
    values: 'Clan names (iziduko) are used to greet and honour people. Hospitality and respect for elders are central; “Ubuntu” is lived through sharing.',
    dress:
      'Imibhaco — traditional dress decorated with black braid and beadwork — is worn at weddings, graduations and heritage events. Headwraps (iqhiya) are tied in many styles.',
    music:
      'Missionaries introduced choral singing, and Xhosa composers made it their own: Enoch Sontonga wrote “Nkosi Sikelel’ iAfrika” in 1897. Iimbongi (praise poets) perform izibongo; uhadi is a traditional bow instrument.',
    ceremonies:
      'Intonjane and male initiation are important rites of passage. The details are sacred and not shared publicly. Weddings, imigidi (homecoming celebrations) and ancestral feasts bring families together.',
    crafts: 'Beadwork, carved pipes, and grass mats.',
    food: 'Umngqusho (samp and beans — a favourite of Nelson Mandela), umphokoqo (crumbly pap) with amasi, and umqombothi (sorghum beer brewed for ceremonies).',
    places: ['Mvezo & Qunu (Mandela’s childhood)', 'Wild Coast', 'Makhanda (Grahamstown)'],
    facts: [
      'Folktales are called iintsomi; they are told dramatically, often with song.',
      'isiXhosa has three basic clicks: c (dental), q (alveolar) and x (lateral).',
      'Early Xhosa writers include Tiyo Soga and John Tengo Jabavu, who founded the newspaper Imvo Zabantsundu in 1884.',
    ],
    respect: 'Initiation (ulwaluko, intonjane) is sacred — do not record or describe it. Ask before photographing ceremonies.',
    recipeIds: ['umngqusho', 'umphokoqo'],
    gameIds: ['iintonga', 'diketo', 'kgati'],
    quiz: [
      { q: 'Who wrote the hymn “Nkosi Sikelel’ iAfrika” in 1897?', options: ['Sol Plaatje', 'Enoch Sontonga', 'Tiyo Soga', 'S.E.K. Mqhayi'], answer: 1 },
      { q: 'What is umngqusho?', options: ['Steamed bread', 'Samp and beans', 'Pumpkin porridge', 'Fermented milk'], answer: 1 },
      { q: 'What are iintsomi?', options: ['Clan names', 'Folktales', 'Headwraps', 'Praise poets'], answer: 1 },
    ],
    sources: [{ title: 'Xhosa — South African History Online', url: 'https://sahistory.org.za/article/xhosa' }, GOVZA],
  },
  {
    id: 'basotho',
    name: 'Basotho',
    selfName: 'Basotho (singular: Mosotho)',
    emoji: '🏔️',
    color: '#7a6a1c',
    langs: ['st'],
    regions: ['Free State', 'Gauteng', 'Lesotho'],
    greeting: { text: 'Dumela / Dumelang', meaning: '“Hello” — literally, “believe / agree”.' },
    summary:
      'Basotho (Southern Sotho) live in the Free State, Gauteng and the mountain kingdom of Lesotho. They are known for the iconic Basotho blanket, the conical mokorotlo hat, and a proud tradition of peace-making.',
    history: [
      'In the early 1800s King Moshoeshoe I gathered people scattered by war at the flat-topped mountain fortress of Thaba Bosiu, founding the Basotho nation.',
      'Moshoeshoe is remembered for diplomacy — he welcomed refugees and even former enemies. Basotho call themselves “a nation of peace”.',
    ],
    values: '“Motho ke motho ka batho” — a person is a person through other people. Botho (humanity) is the Sesotho form of ubuntu.',
    dress:
      'The wool Basotho blanket is worn as a cloak; patterns carry meaning and special blankets mark life events. The mokorotlo hat, woven from grass, is said to be shaped like Qiloane mountain near Thaba Bosiu.',
    music: 'The lesiba is a mouth-blown string-and-feather instrument played by herders. Famo is accordion-driven music with sung poetry; mokorotlo is also a men’s dance.',
    ceremonies: 'Initiation schools are sacred and not described publicly. Weddings, harvest celebrations and memorials gather extended families.',
    crafts: 'Weaving (blankets, tapestries), grass hats and baskets, pottery.',
    food: 'Papa (maize porridge), moroho (cooked greens) and motoho (a lightly fermented sorghum porridge).',
    places: ['Thaba Bosiu', 'Golden Gate Highlands', 'Morija'],
    facts: ['The mokorotlo hat appears on the flag of Lesotho.', 'Basotho ponies, bred in the mountains, are still used to reach villages without roads.'],
    respect: 'Initiation is sacred. Blanket patterns linked to royalty or rites should be explained by those who wear them.',
    recipeIds: ['morogo', 'motoho'],
    gameIds: ['morabaraba', 'kgati', 'diketo'],
    quiz: [
      { q: 'Which king founded the Basotho nation at Thaba Bosiu?', options: ['Shaka', 'Moshoeshoe I', 'Sekhukhune', 'Mswati II'], answer: 1 },
      { q: 'The mokorotlo hat is said to be shaped like…', options: ['A beehive', 'Qiloane mountain', 'A calabash', 'A shield'], answer: 1 },
      { q: 'What is the lesiba?', options: ['A blanket', 'A mouth-blown string instrument', 'A sorghum drink', 'A game'], answer: 1 },
    ],
    sources: [{ title: 'The culture of Basotho — South African Tourism', url: 'https://www.southafrica.net/za/en/travel/article/the-culture-of-basotho-history-people-clothing-and-food' }, GOVZA],
  },
  {
    id: 'bapedi',
    name: 'Bapedi',
    selfName: 'Bapedi (Northern Sotho)',
    emoji: '🦔',
    color: '#5b4a9e',
    langs: ['nso'],
    regions: ['Limpopo', 'Mpumalanga', 'Gauteng'],
    greeting: { text: 'Thobela', meaning: 'A respectful greeting, especially to elders.' },
    summary:
      'Bapedi are centred in Sekhukhuneland, Limpopo. Sepedi (Sesotho sa Leboa) is spoken by about 1 in 10 South Africans. Their reed-pipe music, kiba, is a proud symbol of identity.',
    history: [
      'The Maroteng dynasty — whose totem is the porcupine (noko) — established the Pedi paramountcy around the mid-1600s.',
      'King Sekhukhune I resisted both Boer and British forces in the 1870s; the region still carries his name.',
    ],
    values: 'Totems (diboko) such as noko (porcupine), tau (lion) and kwena (crocodile) link families to clans and are used in praise.',
    dress: 'Women’s beaded aprons and colourful headscarves; at kiba performances men often wear kilts — a tradition adopted by migrant workers.',
    music:
      'Kiba (dinaka) is played by an ensemble where each player blows a pipe of a different pitch to build a melody. Reeds have become scarce, so pipes are now often aluminium. Women’s styles include makgakgasa; mmatšhidi is for elders.',
    ceremonies: 'Go phasa is the family ritual of honouring the ancestors, sometimes with traditional sorghum beer. Initiation is sacred.',
    crafts: 'Pottery (clay pots called moeta for beer), beadwork, mural decoration.',
    food: 'Dikgobe (samp and beans), mashotja (mopane worms), morogo wa dikgopana (spinach cooked and sun-dried) and thophi (maize meal with lerotse melon).',
    places: ['Sekhukhuneland', 'Mapungubwe–Limpopo region', 'Polokwane'],
    facts: ['In kiba, every player plays only part of the melody — music made by listening to each other.', 'Mokgopu is the traditional gourd cup for drinking beer.'],
    respect: 'Ancestral rituals (go phasa, malopo) are family matters — record only with the family’s blessing.',
    recipeIds: ['morogo', 'mopane-stew'],
    gameIds: ['moruba', 'diketo', 'masekitlana'],
    quiz: [
      { q: 'What is the totem of the Maroteng (Pedi royal) dynasty?', options: ['Lion', 'Crocodile', 'Porcupine', 'Elephant'], answer: 2 },
      { q: 'In kiba (dinaka) music, how do players make a melody?', options: ['One drummer leads', 'Each pipe plays a different pitch', 'Everyone sings the same note', 'A guitar plays chords'], answer: 1 },
      { q: 'What are mashotja?', options: ['Mopane worms', 'Clay pots', 'Beaded aprons', 'Reed pipes'], answer: 0 },
    ],
    sources: [
      { title: 'Bapedi history, traditions, culture and food — South African Tourism', url: 'https://www.southafrica.net/za/en/travel/article/bapedi-history-traditions-culture-and-food' },
      { title: 'Bapedi musical instruments (meropa, dinaka, phalafala) — JHAAS', url: 'https://medcraveonline.com/JHAAS/JHAAS-03-00124' },
      GOVZA,
    ],
  },
  {
    id: 'batswana',
    name: 'Batswana',
    selfName: 'Batswana (singular: Motswana)',
    emoji: '🐊',
    color: '#2c6aa0',
    langs: ['tn'],
    regions: ['North West', 'Gauteng', 'Northern Cape', 'Botswana'],
    greeting: { text: 'Dumela rra / mma', meaning: '“Hello sir / madam” — titles show respect.' },
    summary:
      'Setswana is spoken across North West province and is the national language of neighbouring Botswana. Batswana are known for the kgotla — the community meeting place where everyone may speak.',
    history: [
      'Tswana groups such as the Bakwena (crocodile), Bafokeng and Barolong formed chiefdoms led by dikgosi.',
      'Sol Plaatje, a Motswana from the Northern Cape, was a founder of the South African Native National Congress (1912, later the ANC), wrote “Native Life in South Africa” (1916) and “Mhudi” — one of the first novels in English by a Black South African — and translated Shakespeare into Setswana.',
    ],
    values: '“Kgosi ke kgosi ka batho” — a chief is a chief through the people. Decisions are discussed openly at the kgotla.',
    dress: 'Shweshwe-print dresses, now worn across Southern Africa, are popular at Tswana weddings and celebrations.',
    music: 'Setapa is a stamping dance with roots among the Bangwaketse of Botswana. Choirs and traditional song accompany every celebration.',
    ceremonies: 'Weddings (lenyalo) with lobola (bogadi) negotiations; first-fruits and harvest celebrations.',
    crafts: 'Basket weaving, pottery, leatherwork.',
    food: 'Seswaa (slow-cooked, pounded beef), bogobe (sorghum or maize porridge) and morogo (wild greens).',
    places: ['Mahikeng', 'Taung (site of the famous fossil skull)', 'Kgalagadi'],
    facts: ['Plaatje compiled a book of Setswana proverbs (1916) with European equivalents.', 'Setswana and Sesotho are closely related and largely mutually understandable.'],
    respect: 'Totems and praise names belong to families — ask before recording them.',
    recipeIds: ['seswaa', 'morogo'],
    gameIds: ['morabaraba', 'moruba', 'mokoko'],
    quiz: [
      { q: 'What is a kgotla?', options: ['A dance', 'A community meeting place', 'A clay pot', 'A blanket'], answer: 1 },
      { q: 'Which Motswana writer wrote “Native Life in South Africa” (1916)?', options: ['Sol Plaatje', 'Can Themba', 'Es’kia Mphahlele', 'Olive Schreiner'], answer: 0 },
      { q: 'What is seswaa?', options: ['Sorghum beer', 'Pounded slow-cooked beef', 'Mopane worms', 'Steamed bread'], answer: 1 },
    ],
    sources: [{ title: 'Native Life in South Africa — Project Gutenberg (intro by Neil Parsons)', url: 'https://www.gutenberg.org/ebooks/1452' }, GOVZA],
  },
  {
    id: 'swati',
    name: 'emaSwati',
    selfName: 'emaSwati (singular: liSwati)',
    emoji: '🌾',
    color: '#3f7f2f',
    langs: ['ss'],
    regions: ['Mpumalanga', 'Eswatini'],
    greeting: { text: 'Sawubona', meaning: '“I see you” — shared with isiZulu.' },
    summary:
      'siSwati speakers live in Mpumalanga and the Kingdom of Eswatini. The Swazi nation was unified under King Mswati II (reigned 1840–1868), whose name the people carry.',
    history: [
      'King Sobhuza I and then Mswati II built a strong kingdom in the 1800s by uniting clans in the region.',
      'The monarchy remains at the heart of Swazi cultural life, with national ceremonies that bring the nation together.',
    ],
    values: 'Respect for the monarchy, elders and age-regiments (emabutfo).',
    dress: 'Brightly printed emahiya cloths, beadwork and, for men, animal-skin and feather regalia at ceremonies.',
    music: 'Sibhaca is an energetic dance with powerful stamping, performed by men in teams.',
    ceremonies:
      'Umhlanga (the Reed Dance, late winter) and Incwala (the kingship ceremony around the summer solstice) are national ceremonies. Parts of Incwala are sacred and not filmed.',
    crafts: 'Grass weaving, candle-making and glass-blowing industries in Eswatini today; beadwork.',
    food: 'Sishwala (stiff porridge) with emasi (soured milk) and seasonal greens.',
    places: ['Eswatini’s Ezulwini Valley', 'Barberton Makhonjwa Mountains (Mpumalanga)'],
    facts: ['The name “Swazi” comes from King Mswati II.', 'siSwati and isiZulu are close Nguni relatives.'],
    respect: 'Royal ceremonies have strict rules on photography — follow the organisers’ guidance.',
    recipeIds: ['uphuthu-amasi'],
    gameIds: ['morabaraba', 'kgati'],
    quiz: [
      { q: 'The Swazi nation is named after which king?', options: ['Sobhuza I', 'Mswati II', 'Shaka', 'Moshoeshoe'], answer: 1 },
      { q: 'What is Incwala?', options: ['A porridge', 'The kingship ceremony', 'A beaded cloth', 'A stick game'], answer: 1 },
      { q: 'Sibhaca is…', options: ['A stamping dance', 'A grass mat', 'A bread', 'A river'], answer: 0 },
    ],
    sources: [GOVZA],
  },
  {
    id: 'ndebele',
    name: 'amaNdebele',
    selfName: 'amaNdebele (Southern Ndebele)',
    emoji: '🎨',
    color: '#1f5e8c',
    langs: ['nr'],
    regions: ['Mpumalanga', 'Gauteng', 'Limpopo'],
    greeting: { text: 'Lotjhani', meaning: '“Hello” in isiNdebele.' },
    summary:
      'The Southern Ndebele are world-famous for geometric house painting and beadwork, mostly created by women of the Ndzundza Ndebele. Women are seen as custodians of isikhethu — “that which is ours”.',
    history: [
      'Ndebele oral history traces the people to Chief Musi, who in the early 1600s settled in the hills near present-day Pretoria.',
      'After Musi’s death his sons Manala and Ndzundza split the people. The Ndzundza moved east near present-day Belfast and kept a distinct Nguni identity.',
      'Northern Ndebele groups near Mokopane were influenced by their Sotho neighbours. The Ndebele of Zimbabwe (Mzilikazi’s people) are a separate history.',
    ],
    values: 'Ukuhlonipha (respect) and the role of women as keepers of isikhethu.',
    dress: 'Beaded aprons (amaphephetu, ijogolo), blankets, and idzila brass/copper neck and leg rings worn by married women in the past.',
    music: 'Songs accompany rites of passage and weddings; praise poetry honours ancestors.',
    ceremonies: 'Ukuwela (male initiation) and iqhude (girls’ coming of age) are sacred rites; wedding dress is elaborate and beaded.',
    crafts:
      'Bold geometric mural painting and beadwork. Artist Esther Mahlangu has painted her designs on a BMW art car and on aircraft, taking Ndebele art to the world.',
    food: 'Pap with meat and vegetables, like many Nguni neighbours.',
    places: ['KwaMhlanga', 'Botshabelo (Mpumalanga)', 'Mapoch (Ndzundza) caves'],
    facts: ['Ndebele painting traditionally used natural pigments; today bright acrylics are common.', 'isiNdebele is one of South Africa’s 12 official languages.'],
    respect: 'Initiation is sacred. Ask permission before photographing painted homesteads — they are people’s homes.',
    recipeIds: [],
    gameIds: ['morabaraba', 'kgati', 'diketo'],
    quiz: [
      { q: 'Which artist painted Ndebele designs on a BMW art car?', options: ['Esther Mahlangu', 'Gerard Sekoto', 'Irma Stern', 'Noria Mabasa'], answer: 0 },
      { q: 'What does “isikhethu” mean?', options: ['Our king', 'That which is ours', 'Painted wall', 'Wedding'], answer: 1 },
      { q: 'Ndebele oral history begins with which chief?', options: ['Musi', 'Shaka', 'Moshoeshoe', 'Soshangane'], answer: 0 },
    ],
    sources: [{ title: 'Ndebele — South African History Online', url: 'https://sahistory.org.za/article/ndebele' }, GOVZA],
  },
  {
    id: 'tsonga',
    name: 'Vatsonga / Machangana',
    selfName: 'Vatsonga, Machangana (Shangaan)',
    emoji: '💃🏾',
    color: '#c06a14',
    langs: ['ts'],
    regions: ['Limpopo', 'Mpumalanga', 'Gauteng', 'Mozambique'],
    greeting: { text: 'Avuxeni', meaning: '“Good morning” in Xitsonga.' },
    summary:
      'Xitsonga speakers live in Limpopo, Mpumalanga and Gauteng, with close family across the border in Mozambique. The xibelani skirt dance is one of South Africa’s most joyful sights.',
    history: [
      'Tsonga-speaking communities lived along the coast and river valleys of southern Mozambique and the Lowveld.',
      'During the upheavals of the early 1800s, Soshangane led a Nguni group north; their mixing with Tsonga communities gave rise to the Shangaan (Machangana) identity.',
    ],
    values: 'Respect for elders and strong extended-family ties; storytelling, riddles and proverbs teach children.',
    dress: 'The xibelani — a pleated skirt that swirls when women dance; nceka cloth shawls and colourful beadwork.',
    music: 'Xibelani dancing to drums and singing; contemporary Tsonga disco and “shangaan electro” bring fast beats to the world.',
    ceremonies: 'Harvest celebrations, weddings and rites of passage (some sacred).',
    crafts: 'Beadwork, wood carving, basketry.',
    food: 'Vuswa (maize porridge), xigugu (roasted maize and peanuts pounded with sugar), tihove and matomani (mopane worms).',
    places: ['Giyani', 'Shangana Cultural Village (Hazyview)', 'Kruger National Park borders'],
    facts: ['Xitsonga has no click sounds, unlike its Nguni neighbours.', 'River-mouth fish traps woven from reeds were a traditional fishing method.'],
    respect: 'Healing and ancestral practices are sensitive — record only with permission.',
    recipeIds: ['xigugu', 'mopane-stew'],
    gameIds: ['moruba', 'diketo', 'three-tins'],
    quiz: [
      { q: 'What is the xibelani?', options: ['A drum', 'A pleated dance skirt', 'A porridge', 'A hat'], answer: 1 },
      { q: 'Which leader’s followers mixed with Tsonga communities to form the Shangaan identity?', options: ['Soshangane', 'Moshoeshoe', 'Musi', 'Sekhukhune'], answer: 0 },
      { q: 'What is xigugu?', options: ['Roasted maize and peanuts pounded with sugar', 'Sorghum beer', 'A steamed bread', 'Pumpkin porridge'], answer: 0 },
    ],
    sources: [{ title: 'Tsonga — South African History Online', url: 'https://sahistory.org.za/article/tsonga' }, { title: 'Tsonga tribe facts (food & clothing)', url: 'https://clipkulture.com/tsonga-tribe-facts-and-origin/' }, GOVZA],
  },
  {
    id: 'venda',
    name: 'Vhavenda',
    selfName: 'Vhavenḓa',
    emoji: '🐍',
    color: '#8c2f5c',
    langs: ['ve'],
    regions: ['Limpopo (Vhembe, Soutpansberg)'],
    greeting: { text: 'Ndaa (men) / Aa (women)', meaning: 'Respectful greetings — men and women use different words.' },
    summary:
      'Vhavenda live in the green Soutpansberg mountains of Limpopo. Water is sacred in Venda belief: Lake Fundudzi and the Thathe Vondo forest are holy places, and the python is linked to rain.',
    history: [
      'Many Vhavenda trace their heritage to the great trading societies of the Limpopo valley, including the era of Mapungubwe.',
      'Venda chiefdoms (led by khosi / vhamusanda) governed through khoro, a council of senior people.',
    ],
    values: 'Respect for royalty and elders; Tshivenda greetings show gender and respect.',
    dress: 'Minwenda — bright striped cloth worn wrapped by women — and beaded jewellery.',
    music:
      'Tshikona is the men’s reed-pipe dance often called the national dance of the Vhavenda — each dancer plays a single note to build the melody. Tshigombela is danced by married women, tshifhasi by young women, and malende at celebrations.',
    ceremonies: 'Domba is the final, pre-marriage initiation (known for its “python” dance). It is sacred; details are not shared publicly.',
    crafts: 'Pottery, wood carving (Venda sculptors such as Noria Mabasa are internationally known), and drum-making.',
    food: 'Tshidzimba (samp with beans or njugo/Bambara groundnuts and peanuts), mashonzha (mopane worms) and vhuswa (maize porridge).',
    places: ['Lake Fundudzi (sacred)', 'Thathe Vondo forest (sacred)', 'Mapungubwe World Heritage Site'],
    facts: ['Tshikona needs many players — it cannot be played alone, which is part of its meaning.', 'The Venda drum ngoma is considered a sacred royal instrument.'],
    respect: 'Lake Fundudzi and Thathe Vondo are sacred: visitors need permission from custodians. Domba is not to be filmed or described.',
    recipeIds: ['tshidzimba', 'mopane-stew'],
    gameIds: ['moruba', 'diketo', 'kgati'],
    quiz: [
      { q: 'Which lake is sacred to the Vhavenda?', options: ['Lake Fundudzi', 'Lake Chrissie', 'Lake Sibaya', 'Lake Gariep'], answer: 0 },
      { q: 'In tshikona, how many notes does each dancer play?', options: ['None — they sing', 'One', 'A full scale', 'Only drums'], answer: 1 },
      { q: 'What is tshidzimba made from?', options: ['Samp, beans/groundnuts and peanuts', 'Sorghum and milk', 'Bread and curry', 'Pumpkin and maize'], answer: 0 },
    ],
    sources: [
      { title: 'Venda People: culture, language and food — Answers Africa', url: 'https://answersafrica.com/venda-people-everything-about-the-culture-language-and-food.html' },
      { title: 'Lake Fundudzi — SA Venues', url: 'https://www.sa-venues.com/language-venda.htm' },
      GOVZA,
    ],
  },
  {
    id: 'khoisan',
    name: 'Khoikhoi & San',
    selfName: 'Khoekhoen, San (many nations, e.g. Nama, Griqua, ǂKhomani, !Xun, Khwe)',
    emoji: '🌌',
    color: '#8a5a1c',
    langs: ['af', 'en'],
    regions: ['Northern Cape', 'Western Cape', 'Eastern Cape', 'Namibia & Botswana'],
    greeting: { text: '!Gâi tsēs', meaning: '“Good day” in Khoekhoegowab (Nama).' },
    summary:
      'The San and Khoekhoe are the first peoples of Southern Africa. San communities were hunter-gatherers; Khoekhoe were herders. Their rock art, star stories and plant knowledge are among humanity’s oldest living heritage.',
    history: [
      'San rock paintings and engravings across the Drakensberg, Cederberg and Karoo are thousands of years old.',
      'Colonial expansion from 1652 took Khoe and San land and many languages were lost. Some, like N|uu, have only a handful of elderly speakers.',
      'In 2019 the Traditional and Khoi-San Leadership Act recognised Khoi-San leadership, and the rooibos industry signed a benefit-sharing agreement recognising Khoi and San traditional knowledge of rooibos — paying a 1.5% levy to their councils.',
    ],
    values: 'Sharing, consensus and deep knowledge of land, animals and plants.',
    dress: 'Leather clothing and ostrich-eggshell beads, still crafted today.',
    music: 'Healing (trance) dances with clapping and singing; the Riel dance of the Northern Cape has Khoe roots.',
    ceremonies: 'Healing dances and coming-of-age ceremonies are sacred to specific communities.',
    crafts: 'Ostrich-eggshell beadwork, bows and arrows, rock art heritage.',
    food: 'Veldkos (wild food) such as tubers and berries; rooibos and honeybush teas; buchu for healing.',
    places: ['Cederberg rock art', 'uKhahlamba-Drakensberg rock art', '!Khwa ttu San Heritage Centre', 'ǂKhomani Cultural Landscape (World Heritage)'],
    facts: [
      'South Africa’s motto, “!ke e: ǀxarra ǁke”, is in the |Xam language and means “diverse people unite”.',
      'The Bleek and Lloyd archive (1870s) recorded |Xam stories told by |Xam narrators like ǁKabbo.',
    ],
    respect: 'Healing practices and plant knowledge are traditional knowledge protected by benefit-sharing law — don’t share remedies without the community’s consent.',
    recipeIds: ['rooibos-iced-tea'],
    gameIds: ['malepa', 'diketo'],
    quiz: [
      { q: 'What does the national motto “!ke e: ǀxarra ǁke” mean?', options: ['Freedom for all', 'Diverse people unite', 'Land of the sun', 'God bless Africa'], answer: 1 },
      { q: 'In 2019 Khoi and San traditional knowledge of which plant was recognised in a benefit-sharing deal?', options: ['Rooibos', 'Maize', 'Sugar cane', 'Tobacco'], answer: 0 },
      { q: 'Traditionally, the Khoekhoe were mainly…', options: ['Fishermen', 'Herders', 'Miners', 'Traders by sea'], answer: 1 },
    ],
    sources: [
      { title: 'Rooibos benefit-sharing agreement — Natural Justice (2019)', url: 'https://naturaljustice.org/the-traditional-knowledge-of-the-khoikhoi-and-san-acknowledged-through-the-benefit-sharing-agreement-for-rooibos/' },
      { title: 'Indigenous World 2020: South Africa — IWGIA', url: 'https://iwgia.org/en/south-africa/3593-iw-2020-south-africa.html' },
      { title: 'Digital Bleek & Lloyd — UCT', url: 'https://digitalbleeklloyd.uct.ac.za/' },
    ],
  },
  {
    id: 'afrikaner',
    name: 'Afrikaners & Afrikaans',
    selfName: 'Afrikaners; Afrikaans-speaking South Africans',
    emoji: '🪵',
    color: '#a0662a',
    langs: ['af'],
    regions: ['Western Cape', 'Free State', 'Gauteng', 'Northern Cape', 'North West'],
    greeting: { text: 'Goeie môre / Hallo', meaning: '“Good morning” / “Hello”.' },
    summary:
      'Afrikaans grew at the Cape from Dutch, shaped by Malay, Portuguese, Khoekhoe and other languages spoken there. Today it is the home language of millions of South Africans of many backgrounds; Afrikaners are one community among them.',
    history: [
      'Dutch settlement at the Cape began in 1652. A local way of speaking developed among settlers, enslaved people and Khoekhoe.',
      'Some of the earliest written Afrikaans was in Arabic script, used by Cape Muslim teachers in the 1800s.',
      'Trekboere (migrant farmers) moved inland from the 1700s; jukskei, played with wagon yoke pins, comes from this time.',
    ],
    values: 'Family, church and farm traditions; “’n boer maak ’n plan” (a farmer makes a plan) celebrates resourcefulness.',
    dress: 'Kappies (sun bonnets) and velskoene (rawhide shoes) belong to the trek era; today’s heritage dress varies.',
    music: 'Boeremusiek with the concertina; volkspele (folk dances); the poetry of Eugène Marais and C. Louis Leipoldt shaped early Afrikaans literature.',
    ceremonies: 'Nagmaal church gatherings; braais on Heritage Day (24 September).',
    crafts: 'Wagon building, riempie chairs, quilting.',
    food: 'Potjiekos (stew in a three-legged pot), melktert, koeksisters, beskuit (rusks), biltong and the braai.',
    places: ['Paarl (Afrikaans Language Monument)', 'Karoo towns', 'Stellenbosch'],
    facts: ['“Winternag” (1905) by Eugène Marais is often called the first great Afrikaans poem.', 'Jukskei became an organised sport in the 1930s.'],
    respect: 'Afrikaans belongs to many communities — avoid assuming every Afrikaans speaker shares one culture.',
    recipeIds: ['potjiekos', 'melktert', 'koeksisters', 'malva-pudding'],
    gameIds: ['jukskei', 'bok-bok', 'drie-stokkies'],
    quiz: [
      { q: 'Some of the earliest written Afrikaans was in which script?', options: ['Greek', 'Arabic', 'Cyrillic', 'Hebrew'], answer: 1 },
      { q: 'Jukskei is played with pins that come from…', options: ['Fishing boats', 'Wagon yokes', 'Fences', 'Mine carts'], answer: 1 },
      { q: 'Who wrote the poem “Winternag” (1905)?', options: ['Eugène Marais', 'N.P. van Wyk Louw', 'Ingrid Jonker', 'Breyten Breytenbach'], answer: 0 },
    ],
    sources: [{ title: 'Jukskei — Wikipedia', url: 'https://en.wikipedia.org/wiki/Jukskei' }, GOVZA],
  },
  {
    id: 'cape-malay',
    name: 'Cape Malay / Cape Muslim',
    selfName: 'Cape Malay, Cape Muslim community',
    emoji: '🕌',
    color: '#2f7d4f',
    langs: ['af', 'en'],
    regions: ['Western Cape (Bo-Kaap, Cape Flats)'],
    greeting: { text: 'Salaam / Slamat', meaning: 'Greetings of peace.' },
    summary:
      'The Cape Malay community descends largely from people brought to the Cape — many enslaved, some political exiles — from today’s Indonesia, Malaysia, India, Sri Lanka, Madagascar and East Africa during Dutch rule. Their food and music are part of every South African’s life.',
    history: [
      'From the 1600s the Dutch East India Company brought enslaved people and exiles to the Cape. Sheikh Yusuf of Makassar, exiled in 1694, is honoured at his kramat (shrine) near Macassar.',
      'The Auwal Mosque in the Bo-Kaap (1794) is regarded as South Africa’s first mosque.',
      'Cape Muslim teachers wrote Afrikaans in Arabic script (Arabic-Afrikaans) to teach religion — among the first written Afrikaans.',
    ],
    values: 'Faith, family and neighbourliness; food shared with neighbours at Eid and on special days.',
    dress: 'Fez (kofia) for men; headscarves and elegant dress at Eid and weddings.',
    music: 'Malay choirs (Sangkore) sing Nederlandsliedjies — old Dutch songs given Cape melodies — in competitions each year.',
    ceremonies: 'Eid, Ramadan iftars, weddings and the Rampie-sny (cutting of fragrant leaves) for the Prophet’s birthday.',
    crafts: 'Tailoring, carpentry and building — enslaved artisans built much of old Cape Town.',
    food: 'Bobotie, bredie, sosaties, samoosas, and koesisters — spiced, soft doughnuts rolled in coconut, a Sunday-morning tradition.',
    places: ['Bo-Kaap, Cape Town', 'Auwal Mosque', 'Sheikh Yusuf Kramat, Macassar'],
    facts: ['Koesisters (Cape Malay) and koeksisters (Afrikaner) are different treats.', 'Words like “piesang” (banana) came into Afrikaans from Malay.'],
    respect: 'Mosques and kramats are places of worship — dress modestly and ask before photographing.',
    recipeIds: ['bobotie', 'koesisters'],
    gameIds: ['kho-kho', 'goat-in-the-cage'],
    quiz: [
      { q: 'Which is regarded as South Africa’s first mosque?', options: ['Auwal Mosque, Bo-Kaap', 'Juma Masjid, Durban', 'Nizamiye, Midrand', 'Palm Tree Mosque'], answer: 0 },
      { q: 'How is a Cape Malay koesister finished?', options: ['Plaited and syrup-soaked', 'Rolled in coconut', 'Dusted in cinnamon sugar only', 'Filled with jam'], answer: 1 },
      { q: 'Sheikh Yusuf was exiled to the Cape in…', options: ['1652', '1694', '1806', '1910'], answer: 1 },
    ],
    sources: [{ title: 'South African Food: sosatie & Bo-Kaap history', url: 'https://www.willflyforfood.net/south-african-food/' }, { title: 'Koeksisters vs koesisters', url: 'https://www.somethingfromhome.co.nz/blogs/living-in-new-zealand/koeksisters-south-africa' }],
  },
  {
    id: 'cape-coloured',
    name: 'Cape Coloured communities',
    selfName: 'Coloured South Africans (many identities: Kaapenaars, Griqua, Nama, and more)',
    emoji: '🎺',
    color: '#c4511f',
    langs: ['af', 'en'],
    regions: ['Western Cape', 'Northern Cape', 'Eastern Cape'],
    greeting: { text: 'Howzit / Hoesit', meaning: 'Everyday Kaaps greeting.' },
    summary:
      'Coloured communities have roots in Khoekhoe, San, enslaved Asian and African, Xhosa and European ancestors. Kaaps — the Cape way of speaking Afrikaans — and the Kaapse Klopse carnival are proud expressions of this culture.',
    history: [
      'Many families descend from people who lived and worked at the Cape for centuries — and from those who resisted slavery and colonial rule.',
      'Under apartheid, District Six in Cape Town was declared a “white” area in 1966 and over 60,000 people were forcibly removed. The District Six Museum keeps their memories.',
    ],
    values: 'Humour, music and close-knit neighbourhoods; Kaaps is now celebrated in literature and dictionaries.',
    dress: 'Shiny satin carnival suits, umbrellas and painted faces at the Klopse.',
    music: 'The ghoema drum and banjo drive Klopse songs; langarm (long-arm) ballroom dancing fills community halls.',
    ceremonies: 'Tweede Nuwe Jaar (2 January): the Kaapse Klopse march through Cape Town.',
    crafts: 'Fishing and boat-building traditions on the West Coast; Riel dancing in the Northern Cape.',
    food: 'Snoek on the braai, the Gatsby (a giant filled roll), smoorsnoek and koesisters shared with Cape Malay neighbours.',
    places: ['District Six Museum', 'Bo-Kaap & Cape Flats', 'Namaqualand'],
    facts: ['A Kaaps dictionary project (Woordeboek van Kaaps) launched in the 2020s.', 'The Gatsby was popularised in Athlone in the 1970s.'],
    respect: 'Forced-removal stories are painful; let speakers decide what to share.',
    recipeIds: ['koesisters', 'bobotie'],
    gameIds: ['three-tins', 'bok-bok', 'goat-in-the-cage'],
    quiz: [
      { q: 'When do the Kaapse Klopse march through Cape Town?', options: ['24 September', 'Tweede Nuwe Jaar (2 January)', '16 June', '27 April'], answer: 1 },
      { q: 'District Six was declared a “white” area in…', options: ['1948', '1966', '1976', '1994'], answer: 1 },
      { q: 'Which drum drives Klopse music?', options: ['Ngoma', 'Ghoema', 'Djembe', 'Meropa'], answer: 1 },
    ],
    sources: [{ title: 'District Six Museum', url: 'https://www.districtsix.co.za/' }, GOVZA],
  },
  {
    id: 'indian-sa',
    name: 'Indian South Africans',
    selfName: 'Indian South Africans (Tamil, Telugu, Hindi, Gujarati, Urdu heritage and more)',
    emoji: '🪔',
    color: '#d1477a',
    langs: ['en'],
    regions: ['KwaZulu-Natal (Durban)', 'Gauteng'],
    greeting: { text: 'Vanakkam / Namaste / Salaam', meaning: 'Greetings from different heritage languages.' },
    summary:
      'Indian South Africans are one of the largest Indian communities outside Asia. The first indentured workers arrived at Port Natal in November 1860 to work on sugar plantations; “passenger Indians” followed as traders.',
    history: [
      'Between 1860 and 1911 more than 150,000 indentured labourers came from India to Natal.',
      'Mohandas Gandhi lived in South Africa from 1893 to 1914, where he developed Satyagraha (non-violent resistance).',
      'Indian South Africans played major roles in the liberation struggle, from the Natal Indian Congress to leaders such as Ahmed Kathrada.',
    ],
    values: 'Faith (Hindu, Muslim, Christian), extended family and community temples, mosques and halls.',
    dress: 'Saris, kurtas and Punjabi suits at weddings and festivals.',
    music: 'Carnatic and Hindustani music schools, bhajans, and Bollywood-inspired dance.',
    ceremonies: 'Diwali (festival of lights), Kavadi (Thaipusam) devotion, Eid, and multi-day weddings.',
    crafts: 'Rangoli (coloured floor patterns), henna (mehndi), and jewellery-making.',
    food: 'Durban curry, roti, samoosas, breyani, and bunny chow — a hollowed loaf filled with curry, born in Durban in the mid-1900s.',
    places: ['Grey Street (Dr Yusuf Dadoo Street), Durban', 'Phoenix Settlement (Gandhi)', 'Victoria Street Market'],
    facts: ['“Bunny” in bunny chow most likely comes from “bania”, a word for merchants.', 'Kho-kho, a tag game from India, is one of South Africa’s official indigenous games codes.'],
    respect: 'Temples and religious festivals have dress and conduct customs — ask before filming.',
    recipeIds: ['bunny-chow'],
    gameIds: ['kho-kho'],
    quiz: [
      { q: 'In what year did the first indentured Indian workers arrive in Natal?', options: ['1652', '1820', '1860', '1910'], answer: 2 },
      { q: 'Bunny chow is…', options: ['A rabbit stew', 'A hollowed loaf filled with curry', 'A sweet', 'A drink'], answer: 1 },
      { q: 'Which game from India is an official SA indigenous games code?', options: ['Kho-kho', 'Cricket', 'Kabaddi', 'Carrom'], answer: 0 },
    ],
    sources: [{ title: 'Bunny chow history — NPR', url: 'https://www.npr.org/sections/thesalt/2017/02/01/511834972/bunny-chow-south-africas-sweet-sounding-dish-has-a-not-so-sweet-past' }, GOVZA],
  },
  {
    id: 'deaf-sasl',
    name: 'Deaf South Africans & SASL',
    selfName: 'The Deaf community (capital D: a cultural and linguistic community)',
    emoji: '🤟🏾',
    color: '#376b6b',
    langs: ['sasl'],
    regions: ['All provinces'],
    greeting: { text: 'Wave or tap the shoulder', meaning: 'Get attention visually; then sign “hello”.' },
    summary:
      'South African Sign Language (SASL) became the country’s 12th official language in 2023. Deaf culture has its own humour, storytelling, poetry and history — passed hand to hand.',
    history: [
      'Schools for Deaf children, often church-run, became places where sign language was passed on — even when signing was discouraged.',
      'Advocacy by Deaf organisations led Parliament to make SASL an official language in 2023.',
    ],
    values: 'Visual communication, eye contact, and directness are respectful in Deaf culture.',
    dress: '—',
    music: 'Sign poetry and visual vernacular storytelling; Deaf people enjoy music through vibration and rhythm.',
    ceremonies: 'Deaf Awareness Month (September) and SASL Day events.',
    crafts: 'Visual arts and theatre are strong traditions.',
    food: 'Shares the food of every South African community.',
    places: ['Schools for the Deaf in every province'],
    facts: ['Each person gets a “name sign” from the Deaf community.', 'SASL is a full language with its own grammar — not signed English.'],
    respect: 'Record signers only with consent; video, not audio, is the way to preserve SASL.',
    recipeIds: [],
    gameIds: [],
    quiz: [
      { q: 'When did SASL become South Africa’s 12th official language?', options: ['1994', '2006', '2023', '2026'], answer: 2 },
      { q: 'What is a “name sign”?', options: ['A signed alphabet', 'A personal sign given by the Deaf community', 'A badge', 'A school'], answer: 1 },
      { q: 'What’s the best way to preserve SASL stories?', options: ['Audio recordings', 'Video recordings', 'Written English only', 'Photographs'], answer: 1 },
    ],
    sources: [GOVZA],
  },
];

export const CULTURE_BY_ID: Record<string, CultureProfile> = Object.fromEntries(CULTURES.map((c) => [c.id, c]));

/** All quiz questions, tagged with their culture. */
export function allCultureQuestions(): (CultureQuiz & { culture: string })[] {
  return CULTURES.flatMap((c) => c.quiz.map((q) => ({ ...q, culture: c.id })));
}
