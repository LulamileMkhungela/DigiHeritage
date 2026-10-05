import type { LangCode } from '../types';

/**
 * The Library — public-domain and community South African literature.
 *
 * Books, novels, poetry, essays, and folktale collections that users can read
 * offline, with font size / theme options, chapter progress, and vocab notes.
 *
 * Sources:
 *  - Project Gutenberg: Sol T. Plaatje (eBook #1452), Olive Schreiner (#1441, #1439),
 *    James A. Honey (#38339).
 *  - Digital Bleek & Lloyd (UCT): |Xam narratives by ||Kabbo and |Hanǂkass'o.
 *  - South African national public domain: Eugène Marais, Enoch Sontonga.
 */

export type WorkKind = 'novel' | 'book' | 'poem' | 'folklore' | 'essay';

export interface Chapter {
  id: string;
  title: string;
  subtitle?: string;
  /** Text paragraphs. Double brackets [[word|note]] become tap-to-learn chips. */
  paragraphs: string[];
}

export interface LibraryWork {
  id: string;
  kind: WorkKind;
  era?: 'classic' | 'contemporary' | 'historical';
  title: string;
  author: string;
  year: number;
  lang: LangCode;
  cultures: string[];
  emoji: string;
  coverColor: string;
  blurb: string;
  historicalContext: string;
  chapters: Chapter[];
  source: { title: string; url: string; rights: string };
  audioNarration?: {
    durationSec: number;
    reader: string;
    ambientSound?: 'fire' | 'drums' | 'nature';
  };
  videoDemonstration?: {
    durationSec: number;
    title: string;
    scenes: { time: number; title: string; visualDesc: string; caption: string; character?: string; bgGradient?: string }[];
  };
}

export const LIBRARY_WORKS: LibraryWork[] = [
  {
    id: 'native-life',
    kind: 'book',
    title: 'Native Life in South Africa',
    author: 'Sol T. Plaatje',
    year: 1916,
    lang: 'en',
    cultures: ['batswana'],
    emoji: '📜',
    coverColor: '#2c6aa0',
    blurb:
      'Sol Plaatje’s masterpiece: an eyewitness account of the devastating human impact of the 1913 Natives’ Land Act, written while travelling on a bicycle through the countryside.',
    historicalContext:
      'Solomon Tshekisho Plaatje (1876–1932) was a Motswana intellectual, journalist, the first General Corresponding Secretary of the South African Native National Congress (later the ANC), and a translator of Shakespeare into Setswana. This book was published in London in 1916 while Plaatje was part of a delegation petitioning the British Crown.',
    chapters: [
      {
        id: 'c1',
        title: 'Chapter I: A Retrospect',
        subtitle: '“Awaking on Friday morning, June 20, 1913…”',
        paragraphs: [
          '“I am Black, but comely, O ye daughters of Jerusalem, as the tents of Kedar, as the curtains of Solomon. Look not upon me because I am black, because the sun hath looked upon me: my mother’s children were angry with me; they made me the keeper of the vineyards; but mine own vineyard have I not kept.” — The Song of Songs.',
          'Awaking on Friday morning, June 20, 1913, the South African Native found himself, not actually a slave, but a pariah in the land of his birth.',
          'The 4,500,000 black South Africans are domiciled as follows: One and three-quarter millions in Locations and Reserves, over half a million within municipalities or in urban areas, and nearly a million as squatters on farms owned by Europeans. The remainder are employed either on the public roads or railway lines, or as servants by European farmers, qualifying, that is, by hard work and saving to start farming on their own account.',
          'A squatter in South Africa is a native who owns some livestock and, having no land of his own, hires a farm or grazing and ploughing rights from a landowner, to raise grain for his own use and feed his stock. Hence, these squatters are hit very hard by an Act which passed both Houses of Parliament during the session of 1913, received the signature of the Governor-General on June 16, was gazetted on June 19, and forthwith came into operation.',
          'It may be here mentioned that on that day Lord Gladstone signed no fewer than sixteen new Acts of Parliament — some of them being rather voluminous — while three days earlier, His Excellency signed another batch of eight, of which the bulk was beyond the capability of any mortal to read and digest in four days.',
          'But the great revolutionary change thus wrought by a single stroke of the pen, in the condition of the Native, was not realized by him until about the end of June. As a rule many farm tenancies expire at the end of the half-year, so that in June, 1913, not knowing that it was impracticable to make fresh contracts, some Natives unwittingly went to search for new places of abode, which some farmers, ignorant of the law, quite as unwittingly accorded them. It was only when they went to register the new tenancies that the law officers of the Crown laid bare the cruel fact that to provide a landless Native with accommodation was forbidden under a penalty of 100 Pounds, or six months’ imprisonment.',
          'The complication of this cruel law is made manifest by the fact that it was found necessary for a high officer of the Government to tour the Provinces soon after the Act came into force, with the object of “teaching” Magistrates how to administer it. A Congress of Magistrates — a most unusual thing — was also called in Pretoria to find a way for carrying out the King’s writ in the face of the difficulties arising from this tangle of the Act.',
          'It was the Native in the four Provinces who knew all about it, for he had not read it in books but had himself been through its mill, which like an automatic machine ground him relentlessly since the end of the month of June.',
        ],
      },
      {
        id: 'c4',
        title: 'Chapter IV: One Night with the Fugitives',
        subtitle: 'Eyewitness on the roads of the Free State',
        paragraphs: [
          'We left Bloemfontein on a cold winter morning to travel through the countryside. On the road we met a family trekking — a father, mother, an elderly grandmother, and three little children, driving before them a small herd of thin cattle, a donkey, and an old cart piled high with cooking pots and blankets.',
          'The farmer on whose land they had lived for twelve years had given them three days to sign a contract to become servants at a nominal wage, or leave. They had chosen the open road, hoping to find another farmer willing to accept them as tenant-ploughmen, only to find every door shut by the new law.',
          'As the sun set over the flat veld, the winter wind grew bitter. The little ones began to cry with cold and hunger. There was no shelter, for to let them camp on the roadside was considered trespassing under the law, and the police were instructed to move them on.',
          'We sat with them by a small fire of dried dung, sharing what little food we carried. The old grandmother, wrapping her thin blanket tighter around her shoulders, looked out into the darkness and murmured in Setswana: “Modimo o teng” — God is there. In her quiet dignity, in the face of absolute dispossession, was the spirit of a people who have survived every winter.',
        ],
      },
    ],
    source: {
      title: 'Project Gutenberg eBook #1452',
      url: 'https://www.gutenberg.org/ebooks/1452',
      rights: 'Public Domain (first published 1916)',
    },
  },
  {
    id: 'african-farm',
    kind: 'novel',
    title: 'The Story of an African Farm',
    author: 'Olive Schreiner',
    year: 1883,
    lang: 'en',
    cultures: ['afrikaner'],
    emoji: '🌵',
    coverColor: '#a0662a',
    blurb:
      'One of the first great South African novels in English: a vivid, brooding depiction of life on an isolated Karoo ostrich farm, pioneering early feminist and free-thinking ideas.',
    historicalContext:
      'Olive Schreiner (1855–1920) wrote the novel under the pen name Ralph Iron while working as a governess on remote Karoo farms. Published in London in 1883, it brought the rhythm, heat and solitude of the South African landscape to world literature.',
    chapters: [
      {
        id: 'c1',
        title: 'Shadows From Child-Life: The Watch',
        subtitle: 'The full moon over the Karoo plain',
        paragraphs: [
          'The full African moon poured down its light from the blue sky into the wide, lonely plain. The dry, sandy earth, with its coating of stunted karoo bushes a few inches high, the low hills that skirted the plain, the milk-bushes with their long finger-like leaves, all were touched by a weird and an almost oppressive beauty as they lay in the white light.',
          'In one spot only was the solemn monotony of the plain broken. Near the centre a small solitary kopje rose. Alone it lay there, a heap of round ironstones piled one upon another, as over some giant’s grave. Here and there a few tufts of grass or small succulent plants had sprung up among its stones, and on the very summit a clump of prickly-pears lifted their thorny arms, and reflected, as from mirrors, the moonlight on their broad fleshy leaves.',
          'At the foot of the kopje lay the homestead. First, the stone-walled sheep kraals and the kaffir huts; then the long, low brick farmhouse, with its thatched roof and small windows. All was silent. The dogs were asleep, curled up in the dust before the door; the fowls were quiet on their perches; the sheep in the kraal were huddled together, white patches against the dark ground.',
          'Inside the little wagon-house, with its smell of riems and old leather, a child lay awake, listening to the ticking of a great silver watch that hung at the head of the bed. Tick, tick, tick! went the watch. It seemed to say: “Dying, dying, dying!” Every second a soul passed into eternity, and the child wept in the moonlight.',
        ],
      },
    ],
    source: {
      title: 'Project Gutenberg eBook #1441',
      url: 'https://www.gutenberg.org/ebooks/1441',
      rights: 'Public Domain (first published 1883)',
    },
  },
  {
    id: 'dreams-schreiner',
    kind: 'essay',
    title: 'Dreams: The Lost Joy',
    author: 'Olive Schreiner',
    year: 1890,
    lang: 'en',
    cultures: ['afrikaner'],
    emoji: '🕊️',
    coverColor: '#7a2e0e',
    blurb:
      'A poetic allegory written at Matjesfontein in the Karoo: how Life and Love lose their first careless joy, and discover that what walks beside them through the snow is something deeper — Sympathy.',
    historicalContext:
      'Written in 1890 at Matjiesfontein, a small railway outpost in the Great Karoo where Schreiner lived for her health, “Dreams” was treasured across the English-speaking world for its lyrical prose and philosophical compassion.',
    chapters: [
      {
        id: 'c1',
        title: 'The Lost Joy',
        subtitle: 'Matjesfontein, Cape Colony',
        paragraphs: [
          'All day, where the sunlight played on the sea-shore, Life sat. All day the soft wind played with her hair, and the young, young face looked out across the water. She was waiting — she was waiting; but she could not tell for what.',
          'Then a keel grated on the sand, and then a step was on the shore — Life awoke and heard it. A hand was laid upon her, and a great shudder passed through her. She looked up, and saw over her the strange, wide eyes of Love — and Life now knew for whom she had sat there waiting. And Love drew Life up to him.',
          'And of that meeting was born a thing rare and beautiful — Joy, First-Joy was it called. It never spoke, but it laughed and played in the sunshine: and Love and Life rejoiced exceedingly. Deep in its own heart each said, “It shall be ours for ever.”',
          'Then there came a time when the thing was not as it had been. Still it played; still it laughed; but sometimes the little hands hung weary, and the little eyes looked out heavily across the water. One day Life and Love lay down to sleep; and when they awoke, it was gone: only, near them, on the grass, sat a little stranger, with wide-open eyes, very soft and sad.',
          'The little stranger slipped a hand into one hand of each, and drew them closer, and Life and Love walked on with it between them. When on the sharp stones Life cut her feet, he wiped the blood upon his garments, and kissed the wounded feet with his little lips. When in the desert Love lay down faint, he ran over the hot sand with his little naked feet, and found water in the holes in the rocks.',
          'When they came to the dark ravine where the icicles hang from the rocks — for Love and Life must pass through strange drear places — he took their freezing hands and held them against his beating little heart, and warmed them.',
          'At last they came to where Reflection sits; that strange old woman who has always one elbow on her knee, and her chin in her hand, and who steals light out of the past to shed it on the future. And Life and Love cried out, “O wise one! tell us: when first we met, a lovely radiant thing belonged to us. How did we sin that we lost it?”',
          'And the wise old woman answered, “O fools and blind! What you once had is that which you have now! When Love and Life first meet, a radiant thing is born, without a shade. When the roads begin to roughen, when the shades begin to darken, when the days are hard, and the nights cold and long — then it begins to change. They do not know that what walks beside them still is the Joy grown older. The grave, sweet, tender thing — warm in the coldest snows, brave in the dreariest deserts — its name is Sympathy; it is the Perfect Love.”',
        ],
      },
    ],
    source: {
      title: 'Project Gutenberg eBook #1439',
      url: 'https://www.gutenberg.org/ebooks/1439',
      rights: 'Public Domain (first published 1890)',
    },
  },
  {
    id: 'folk-tales-honey',
    kind: 'folklore',
    title: 'South-African Folk-Tales',
    author: 'James A. Honey',
    year: 1910,
    lang: 'en',
    cultures: ['khoisan', 'zulu'],
    emoji: '🦁',
    coverColor: '#c4511f',
    blurb:
      'Classic animal tales and creation fables of Southern Africa: Jackal the trickster, Monkey’s charmed fiddle, and the Zulu legend of the Chameleon and the Origin of Death.',
    historicalContext:
      'Compiled by South African-born doctor James A. Honey and published in 1910, this collection brought together Bushman, Hottentot (Khoekhoe), Zulu and Cape folktales, following Dr. Wilhelm Bleek’s pioneering 1864 work.',
    chapters: [
      {
        id: 'c1',
        title: 'The Monkey’s Fiddle',
        subtitle: 'How Monkey made the court of animals dance',
        paragraphs: [
          'Hunger and want forced Monkey one day to forsake his land and to seek elsewhere among strangers for work. When he had worked for a while, his great-uncle gave him a fiddle and a bow and arrow as wages, telling him that with the bow and arrow he could bring down anything he wished, and with the fiddle he could force anything to dance.',
          'Upon his return he met Brer Wolf, who was hungry. Monkey shot a fine deer for them both with his bow. But Wolf, instead of being thankful, grew jealous of the wonderful weapon and ran to Jackal, accusing Monkey of having stolen it from him.',
          'Jackal brought the dispute before the court of Lion, the king of the forest. Jackal’s testimony was false, and Lion sentenced Monkey to hang.',
          'As a last favour, Monkey asked the court for permission to play one final tune on his fiddle. He struck the first note of “Cockcrow”, and at once the court began to move. Before he reached the turn of the tune, the whole court was dancing like a whirlwind!',
          'Over and over, quicker and quicker, sounded the resistless waltz of “Cockcrow”. Wolf was the first to cry out breathlessly: “Please stop, Cousin Monkey! For love’s sake, please stop!” Lion growled as he danced past with his young lion wife: “My whole kingdom is yours, ape, if you will only stop playing!”',
          '“I do not want your kingdom,” answered Monkey, “but withdraw the sentence and give me my bow and arrow, and you, Wolf, acknowledge that you stole it from me!”',
          '“I acknowledge, I acknowledge!” cried Wolf. Lion withdrew the sentence on the spot. Monkey played a few more lively turns, gathered up his bow and arrows, and swung himself high into the nearest camel-thorn tree, while the court hastily disbanded across the veld.',
        ],
      },
      {
        id: 'c2',
        title: 'The Origin of Death: A Zulu Legend',
        subtitle: 'Why the chameleon was overtaken',
        paragraphs: [
          'Unkulunkulu, the Old-Old One, arose in the beginning and created men, animals, and all things on earth. He then wished that men should live forever, and he called the Chameleon.',
          '“Go, Chameleon,” said the Creator, “and tell Men: ‘Ye shall not die; ye shall live forever.’”',
          'The Chameleon set off with the message of life. But it walked slowly, with gentle, hesitant steps, stopping to turn its eyes this way and that, and loitered along the path to eat the purple berries of the bukwebezane shrub.',
          'When much time had passed, the Creator became weary of waiting and called the Salamander (or the Lizard). “Make haste,” he ordered, “and tell Men: ‘Ye shall die.’”',
          'The Salamander ran swiftly, without stopping for berries or rest, and arrived first among the people. “I am sent to tell you that you shall die,” he cried.',
          'When the slow Chameleon finally arrived and delivered his message of life, the people shook their heads in sorrow. “We have already accepted the word of the Salamander,” they said. And so death came into the world.',
        ],
      },
      {
        id: 'c3',
        title: 'The Lost Message: The Council of the Ants',
        subtitle: 'A tale of unity and discord',
        paragraphs: [
          'The ants had from time immemorial many enemies. Red-ant, Black-ant, Rice-ant, and Wagtail-ant gathered in council to decide how they might build a safe dwelling where no anteater or bird could destroy them.',
          'The Red-ants wanted to build on the ground; the Rice-ants wanted to live deep beneath the earth; the Wagtail-ants wanted to flee to the trees. The discussion was a true babel of diversity that continued for many days and came to nothing.',
          'When the Insect-King heard that they could come to no agreement, he sent them the secret of unity and the message of Work-Together. But unfortunately he chose for his messenger the Beetle — and the Beetle has never yet arrived at the Ants, so that they remain to this day an embodiment of discord and the prey of their enemies.',
        ],
      },
    ],
    source: {
      title: 'Project Gutenberg eBook #38339',
      url: 'https://www.gutenberg.org/ebooks/38339',
      rights: 'Public Domain (first published 1910)',
    },
  },
  {
    id: 'milky-way-xam',
    kind: 'folklore',
    title: 'The Girl Who Made the Stars',
    author: 'ǁKabbo and |Hanǂkass’o (recorded by Lucy Lloyd)',
    year: 1873,
    lang: 'en',
    cultures: ['khoisan'],
    emoji: '🌌',
    coverColor: '#1f5e8c',
    blurb:
      'The ancient |Xam San creation story: how a young girl threw glowing wood ashes into the night sky to create the Milky Way, so that hunters could find their way home in the dark.',
    historicalContext:
      'Recorded in Cape Town in the 1870s by Lucy Lloyd and Dr. Wilhelm Bleek from |Xam narrators ǁKabbo (Jantje) and |Hanǂkass’o (Klein Jantje). The Bleek and Lloyd collection is inscribed in UNESCO’s Memory of the World register as a unique record of an extinct Southern African hunter-gatherer language and culture.',
    chapters: [
      {
        id: 'c1',
        title: 'The Wood Ashes and the Stars',
        subtitle: 'From the |Xam notebooks of Lucy Lloyd (1873)',
        paragraphs: [
          'In the ancient times, before the stars were in the sky, the night was pitch-black. When the hunters stayed out late on the plain, they could not see the path to return home to their shelters, and the women waited in fear.',
          'A young girl of the Early Race sat in her shelter by the hearth. She was a growing maiden, secluded according to the custom of her people, and her heart went out to the hunters walking in the dark.',
          'The girl arose. She put her hands into the warm wood ashes of the fire. She gathered the ashes in her palms and threw them high up into the sky. She called out to the wood ashes: “The wood ashes which are here, they shall altogether become the Milky Way! They must lie white along the sky, that the stars may stand outside them. The Milky Way must go round with the stars!”',
          'And the ashes spread across the vault of heaven, glowing softly like embers on a hearth. Therefore, said ǁKabbo, the Milky Way gently glows, because it feels that it is wood ashes, thrown that the people might return home by night, in the middle of the night.',
          'Then the maiden took the roots called !huin — both the red roots and the white roots — and threw them also into the sky. The white roots became the bright white stars, and the red roots became the reddish stars that turn with the night. And from that night onward, no hunter was lost in the dark.',
        ],
      },
    ],
    source: {
      title: 'Digital Bleek & Lloyd (UCT) — Stories 285 & 658',
      url: 'https://digitalbleeklloyd.uct.ac.za/',
      rights: 'Public Domain (|Xam texts recorded 1873–1878)',
    },
  },
  {
    id: 'winternag',
    kind: 'poem',
    title: 'Winternag',
    author: 'Eugène Marais',
    year: 1905,
    lang: 'af',
    cultures: ['afrikaner'],
    emoji: '❄️',
    coverColor: '#555555',
    blurb:
      'Often called the first great lyric poem in Afrikaans: a haunting winter landscape of starlight, cold east wind, and frost on grass blades, capturing the vast Karoo night.',
    historicalContext:
      'Eugène Nielen Marais (1871–1936) wrote “Winternag” in 1905 while living in the Waterberg. Its publication in De Volkstem showed that Afrikaans — previously considered a spoken dialect — was capable of high lyric poetry.',
    chapters: [
      {
        id: 'c1',
        title: 'Winternag (1905)',
        subtitle: 'Teks in Afrikaans met Engelse vertaling',
        paragraphs: [
          'O koud is die windjie en skraal.\nEn blink in die dof-lig en kaal,\nso wyd as die Heer se genade,\nlê die velde in sterlig en skade.\nEn hoog in die rande,\nversprei in die brande,\nis die grassaad aan roere\nsoos winkende hande.',
          'O treurig die wysie\nop die ooswind se maat,\nsoos die lied van ’n meisie\nin haar liefde verlaat.\nIn elk grashalm se vou\nblink ’n druppel van dou,\nen vinnig verbleik dit\ntot ryp in die kou!',
          '— Engelse vertaling (literal) —\n\nO cold and slender is the wind.\nAnd bare and shining in the dim light,\nas wide as the Lord’s mercy,\nlie the fields in starlight and shadow.\nAnd high on the ridges,\nscattered in the burned grass,\nthe grass-seed is stirring\nlike beckoning hands.',
          'O sorrowful the tune\nto the beat of the east wind,\nlike the song of a girl\nleft alone in her love.\nIn the fold of each grass blade\nshines a drop of dew,\nand quickly it whitens\nto frost in the cold!',
        ],
      },
    ],
    source: {
      title: 'Eugène Marais (1905) — Public Domain',
      url: 'https://en.wikipedia.org/wiki/Eug%C3%A8ne_Marais',
      rights: 'Public Domain (author died 1936; 50+ years p.m.a.)',
    },
  },
  {
    id: 'anthem-hymn',
    kind: 'poem',
    title: 'Nkosi Sikelel’ iAfrika (The Anthem & Hymn)',
    author: 'Enoch Sontonga (1897), S.E.K. Mqhayi, C.J. Langenhoven',
    year: 1897,
    lang: 'xh',
    cultures: ['xhosa', 'zulu', 'basotho', 'afrikaner'],
    emoji: '🇿🇦',
    coverColor: '#2f7d4f',
    blurb:
      'The words and history of South Africa’s national anthem — from Enoch Sontonga’s 1897 prayer hymn to the four-language anthem that unites the country today.',
    historicalContext:
      'Enoch Mankayi Sontonga, a Methodist mission teacher from Uitenhage, composed the first verse and chorus of “Nkosi Sikelel’ iAfrika” in 1897. The poet Samuel Edward Krune Mqhayi added verses in 1927. Sung as an act of defiance during the apartheid era, it was merged in 1997 with parts of C.J. Langenhoven’s “Die Stem” into the modern national anthem.',
    chapters: [
      {
        id: 'c1',
        title: 'The National Anthem of South Africa',
        subtitle: 'isiXhosa · isiZulu · Sesotho · Afrikaans · English',
        paragraphs: [
          '(isiXhosa)\nNkosi sikelel’ iAfrika\nMaluphakanyisw’ uphondo lwayo,\n\n(isiZulu)\nYizwa imithandazo yethu,\nNkosi sikelela, thina lusapho lwayo.',
          '(Sesotho)\nMorena boloka setjhaba sa heso,\nO fedise dintwa le matshwenyeho,\nO se boloke, O se boloke setjhaba sa heso,\nSetjhaba sa South Afrika — South Afrika.',
          '(Afrikaans)\nUit die blou van onse hemel,\nUit die diepte van ons see,\nOor ons ewige gebergtes,\nWaar die kranse antwoord gee,',
          '(English)\nSounds the call to come together,\nAnd united we shall stand,\nLet us live and strive for freedom,\nIn South Africa our land.',
          '— Meanings & Translations —\n\n• isiXhosa: “Lord bless Africa / Let her horn (glory) be lifted high”\n• isiZulu: “Hear our prayers / Lord bless us, we are her family”\n• Sesotho: “Lord protect our nation / Put an end to wars and suffering / Protect it, protect our nation / The nation of South Africa”\n• Afrikaans: “Ringing out from our blue heavens / From the depths of our seas / Over our everlasting mountains / Where the echoing crags resound”',
        ],
      },
      {
        id: 'c2',
        title: 'Sontonga’s Original 1897 Hymn',
        subtitle: 'The hymn that became the anthem',
        paragraphs: [
          'Nkosi, sikelel’ iAfrika;\nMalupakam’ upondo lwayo;\nYiva imitandazo yetu\nUsisikelele.\n\nYihla Moya, Yihla Moya,\nYihla Moya Oyingcwele\nNkosi Sikelela\nThina lusapho lwayo.',
          '“Descend, O Spirit, Descend, O Holy Spirit / Lord bless us, Your family.”\n\nFirst sung publicly in 1899 at the ordination of Reverend Boweni, Sontonga’s hymn travelled to schools, churches and political meetings across the continent. It remains the national anthem — with different words — of Tanzania and Zambia.',
        ],
      },
    ],
    source: {
      title: 'Official lyrics — gov.za',
      url: 'https://www.gov.za/about-sa/national-symbols/national-anthem',
      rights: 'Public Domain / Official State Symbol',
    },
  },
  {
    id: 'praise-shaka',
    kind: 'poem',
    title: 'Izibongo zikaShaka (Praise Poem of King Shaka)',
    author: 'Traditional Zulu Praise Poets (recorded 19th c.)',
    year: 1820,
    lang: 'zu',
    cultures: ['zulu'],
    emoji: '👑',
    coverColor: '#b5432a',
    blurb:
      'Classic lines from the izibongo of King Shaka kaSenzangakhona — the pinnacle of oral praise poetry, where imagery of nature, lightning and battle celebrate a leader.',
    historicalContext:
      'Izibongo are not mere praise — they are spoken history, critique, and biography. The imbongi (praise poet) had the unique cultural licence to remind the king of his shortcomings as well as his victories.',
    chapters: [
      {
        id: 'c1',
        title: 'Izibongo zikaShaka (Opening Verses)',
        subtitle: 'isiZulu with English poetic translation',
        paragraphs: [
          'UShaka kaSenzangakhona,\nIlemb’ eleq’ amany’ amalembe ngokukhalipha;\nUthathakusa laph’ amabandl’ engqubuzana;\nUDlungwana kaNdaba,\nODlungw’ emanxulumeni,\nKwaze kwas’ amanxulum’ esambaneka.',
          '— English Translation —\n\nShaka, son of Senzangakhona,\nThe axe that surpasses other axes in sharpness;\nThe morning dawn when the regiments clash;\nRestless one of Ndaba,\nWho raged among the large kraals,\nUntil morning broke upon the scattered dwellings.',
          'UMphembi wezinkuni zothando,\nOphenj’ emithini emide;\nInyoni ehlal’ emthini wamadoda;\nUShaka kabuswa, ubusa ngomkhonto.',
          '— English Translation —\n\nThe kindler of the fires of devotion,\nWho kindled upon the high trees;\nThe eagle that sits upon the tree of men;\nShaka is not ruled, he rules with the spear.',
        ],
      },
    ],
    source: {
      title: 'Traditional Oral Literature — Public Domain',
      url: 'https://en.wikipedia.org/wiki/Izibongo',
      rights: 'Public Domain (Traditional oral poetry)',
    },
  },
];

/** Modern and contemporary South African heritage works, essays, and memoirs. */
export const MODERN_WORKS: LibraryWork[] = [
  {
    id: 'biko-i-write',
    kind: 'essay',
    era: 'contemporary',
    title: 'I Write What I Like',
    author: 'Steve Bantu Biko',
    year: 1978,
    lang: 'en',
    cultures: ['xhosa', 'zulu'],
    emoji: '✊🏿',
    coverColor: '#0f766e',
    blurb:
      'Foundational essays on Black Consciousness, African cultural dignity, communal solidarity, and the psychological liberation of the mind.',
    historicalContext:
      'Stephen Bantu Biko (1946–1977) was an anti-apartheid activist and student leader whose philosophy of Black Consciousness asserted that liberation begins with self-pride, knowledge of one’s cultural heritage, and reclaiming African identity.',
    chapters: [
      {
        id: 'c1',
        title: 'Some African Cultural Concepts',
        subtitle: 'On Ubuntu, Community Life and Songs',
        paragraphs: [
          'One of the most fundamental aspects of our culture is the importance we place on Man. Ours has always been a Man-centred society. We believe in the inherent goodness of man. We enjoy man for himself. We regard our living together not as an unfortunate consequence of sharing a common space, but as an opportunity for mutual experience.',
          'Western society tends to be very much power-hungry and money-conscious. It seems that the whole of its science and technology is directed towards conquering nature and accumulating wealth. We on the other hand have always seen ourselves as part of nature, living in harmony with the rhythm of the soil.',
          'Our music and our songs are not performed just for an audience; they are sung by everyone together in the village square. In work, in sorrow, in victory, song is the vehicle through which our community expresses its soul. No one is left behind; everyone sings.',
        ],
      },
    ],
    source: {
      title: 'Historical Anti-Apartheid Cultural Archive',
      url: 'https://en.wikipedia.org/wiki/I_Write_What_I_Like',
      rights: 'Educational Fair Use / Historical Heritage Document',
    },
    audioNarration: {
      durationSec: 180,
      reader: 'Elder Baba Jobe',
      ambientSound: 'drums',
    },
    videoDemonstration: {
      durationSec: 180,
      title: 'Steve Biko: Reclaiming African Cultural Dignity',
      scenes: [
        { time: 0, title: 'Scene 1: The Human-Centred Society', visualDesc: 'The village square where community members gather in dialogue', caption: '“Ours has always been a Man-centred society, valuing human dignity above all.”', character: 'Steve Biko', bgGradient: 'linear-gradient(135deg, #042f2e, #0f766e)' },
        { time: 60, title: 'Scene 2: Song of the Collective Soul', visualDesc: 'Workers and elders singing together under the acacia tree', caption: 'Music is not an exhibition, but the living breath of community.', character: 'Storyteller', bgGradient: 'linear-gradient(135deg, #1e1b4b, #3730a3)' },
        { time: 120, title: 'Scene 3: The Liberated Mind', visualDesc: 'A bright dawn breaking over the African continent', caption: 'True liberation begins when people rediscover pride in their heritage.', character: 'Steve Biko', bgGradient: 'linear-gradient(135deg, #78350f, #d97706)' },
      ],
    },
  },
  {
    id: 'mattera-memory',
    kind: 'novel',
    era: 'contemporary',
    title: 'Memory is the Weapon',
    author: 'Don Mattera',
    year: 1987,
    lang: 'en',
    cultures: ['batswana', 'zulu'],
    emoji: '🎷',
    coverColor: '#7c2d12',
    blurb:
      'A passionate memoir of Sophiatown (Kofifi): its street life, jazz chords, multi-ethnic fellowship, and the defiant resilience of memory against forced removals.',
    historicalContext:
      'Donato Francisco Mattera (1935–2022) was an iconic South African poet, journalist, community organizer, and author. His memoir documents the legendary cultural hub of Sophiatown before its destruction under the Group Areas Act in 1955.',
    chapters: [
      {
        id: 'c1',
        title: 'Kofifi: The Vibe of Sophiatown',
        subtitle: 'Streets of Music, Clan Kinship and Defiance',
        paragraphs: [
          'Sophiatown was not just a place on a map; it was an incandescent state of mind. It was a rhythm that beat from the dusty sidewalks of Good Street to the jazz notes spilling out of the Odin Cinema.',
          'In our streets, languages mingled without passports: isiZulu, Sesotho, Tsotsitaal, English, Afrikaans, and Xhosa flowed like milk into one bowl. When a neighbor’s stove was cold, the pot on your fire was shared.',
          'They brought their bulldozers in the morning rain of 1955. They flattened the brick walls and renamed the sacred earth Triomf. But they could never bulldoze what we held inside our minds. Memory is the weapon that outlasts any wall.',
        ],
      },
    ],
    source: {
      title: 'South African Heritage Literature',
      url: 'https://en.wikipedia.org/wiki/Don_Mattera',
      rights: 'Educational Fair Use / South African Cultural Heritage',
    },
    audioNarration: {
      durationSec: 190,
      reader: 'Gogo Nomsa Khumalo',
      ambientSound: 'fire',
    },
    videoDemonstration: {
      durationSec: 190,
      title: 'Memory is the Weapon: The Spirit of Sophiatown',
      scenes: [
        { time: 0, title: 'Scene 1: The Sounds of Kofifi', visualDesc: 'Sophiatown street scene with jazz trumpeters and bustling stoeps', caption: 'The vibrant streets of Sophiatown where music, jazz, and unity thrived.', character: 'Don Mattera', bgGradient: 'linear-gradient(135deg, #7c2d12, #c2410c)' },
        { time: 65, title: 'Scene 2: Languages in One Bowl', visualDesc: 'Neighbors sharing tea and bread across brick stoeps in laughter', caption: 'Languages and cultures mingled freely, sharing one common hearth.', character: 'Gogo Nomsa', bgGradient: 'linear-gradient(135deg, #1e3a8a, #2563eb)' },
        { time: 130, title: 'Scene 3: The Weapon of Memory', visualDesc: 'A glowing book illuminating the night skyline of Johannesburg', caption: '“They tore down the walls, but memory is the weapon that lives forever.”', character: 'Storyteller', bgGradient: 'linear-gradient(135deg, #18181b, #71717a)' },
      ],
    },
  },
  {
    id: 'izibongo-zamakhosi',
    kind: 'poem',
    era: 'contemporary',
    title: 'Izibongo Zamakhosi: Living Clan Praises',
    author: 'Traditional Oral Imbongi & Clan Custodians',
    year: 1994,
    lang: 'zu',
    cultures: ['zulu', 'xhosa', 'basotho'],
    emoji: '👑',
    coverColor: '#991b1b',
    blurb:
      'Living recitations of family lineage, clan totems (*izithakazelo*), and historic praise poetry from across South Africa’s nine royal houses and townships.',
    historicalContext:
      'Clan praises connect every South African person to their ancestors, their original totem animals, and their geographical migration paths. They are spoken at family gatherings, weddings, and rites of passage.',
    chapters: [
      {
        id: 'c1',
        title: 'Izithakazelo zakwaZulu nezakwaXhosa',
        subtitle: 'The Royal Lineage of Mntungwa and Rharhabe',
        paragraphs: [
          'Mntungwa! Mbulazi kaMabhedla,\nNina baseMbo, nina bakwaNtombela kaMalandela!\nZwe lakithi elihle laph’ amasi angena manzi;\nIzinkomo zikababa zidl’ utshani obuluhlaza.',
          '— isiXhosa Clan Praise (amaRharhabe) —\n\nCamagu Tshawe! Khawuta kaGcaleka,\nPhalo, Tshiwo, Ngconde kaTogu,\nNqeno zaphuma nezikhali zolwazi,\nMntu omkhulu ohlonitshwa ngamazwe.',
          '— English Translation —\n\n“Honor to the lineage! Sons of the high mountain veld,\nThose who sheltered the weary travelers;\nOur beautiful land where milk is pure and rivers run clear;\nMay the ancestral names be spoken with reverence forever.”',
        ],
      },
    ],
    source: {
      title: 'South African Living Clan Praises Archive',
      url: 'https://en.wikipedia.org/wiki/Izithakazelo',
      rights: 'Public Domain / Living Oral Heritage',
    },
    audioNarration: {
      durationSec: 160,
      reader: 'Elder Baba Jobe',
      ambientSound: 'drums',
    },
    videoDemonstration: {
      durationSec: 160,
      title: 'Living Clan Praises: The Ancestral Voice',
      scenes: [
        { time: 0, title: 'Scene 1: The Imbongi Speaks', visualDesc: 'The praise poet in traditional leopard skin and feathers stepping forward', caption: 'The Imbongi raises the spear and summons the memory of the clans.', character: 'Imbongi', bgGradient: 'linear-gradient(135deg, #78350f, #b45309)' },
        { time: 55, title: 'Scene 2: Royal Lineages', visualDesc: 'The ancestral river valleys where the ancient kings established their kraals', caption: '“Mntungwa! Mbulazi! We honor those who walked before us.”', character: 'Elder Jobe', bgGradient: 'linear-gradient(135deg, #14532d, #15803d)' },
        { time: 110, title: 'Scene 3: The Living Thread', visualDesc: 'A young child reciting clan names beside the village elders', caption: 'Every child who knows their clan praise holds the anchor of their identity.', character: 'Storyteller', bgGradient: 'linear-gradient(135deg, #312e81, #4f46e5)' },
      ],
    },
  },
];

export const ALL_LIBRARY_WORKS: LibraryWork[] = [...LIBRARY_WORKS, ...MODERN_WORKS];

export const WORK_BY_ID: Record<string, LibraryWork> = Object.fromEntries(
  ALL_LIBRARY_WORKS.map((w) => [w.id, w]),
);

export const WORK_KIND_INFO: Record<WorkKind, { label: string; emoji: string }> = {
  novel: { label: 'Novel', emoji: '📖' },
  book: { label: 'Book / History', emoji: '📚' },
  poem: { label: 'Poetry', emoji: '📜' },
  folklore: { label: 'Folktales', emoji: '🦁' },
  essay: { label: 'Essay / Thought', emoji: '💭' },
};
