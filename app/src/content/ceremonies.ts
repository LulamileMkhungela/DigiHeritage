export interface CeremonyStep {
  stepNumber: number;
  title: string;
  nativeTerm: string;
  culture: string;
  description: string;
  etiquette: string;
  itemsOrGifts?: string[];
  keyQuotes?: string;
  sacredPhrase?: string;
}

export interface TraditionalCeremony {
  id: string;
  type: 'lobola' | 'wedding' | 'rite';
  category?: 'lobola' | 'wedding' | 'rite';
  culture?: string;
  cultureId: string;
  cultureName: string;
  title: string;
  nativeName: string;
  nativeTitle?: string;
  subtitle: string;
  description: string;
  summary?: string;
  importance: string;
  significance?: string;
  duration: string;
  emoji?: string;
  keyParticipants?: string[];
  attire: {
    bride: string;
    groom: string;
    elders: string;
    guests?: string;
  };
  steps: CeremonyStep[];
  respectRules: string[];
  modernAdaptations: string;
}

export const CEREMONIES: TraditionalCeremony[] = [
  // ---------------------------------------------------------------- LOBOLA: ZULU
  {
    id: 'lobola-zulu',
    type: 'lobola',
    cultureId: 'zulu',
    cultureName: 'amaZulu',
    title: 'The Zulu Lobola Negotiation Process',
    nativeName: 'Inqubo Yelobolo lesiZulu',
    subtitle: 'The sacred covenant uniting two clans through negotiations, cattle valuation and mutual respect.',
    description:
      'In Zulu custom, ilobolo is not a commercial transaction or buying of a bride. It is an honorable union of two ancestral families (imindeni emibili), a transfer of custody, and an expression of gratitude to the bride’s mother and father for raising a virtuous daughter.',
    importance:
      'Builds an unbreakable alliance between clans. It establishes the legitimacy of children within the father’s lineage and invites ancestral blessings (amadlozi) through mutual hospitality.',
    duration: 'Typically conducted over 2 to 3 formal visits spanning several months.',
    attire: {
      bride: 'Modest skirt or dress, shoulders covered with an umbhaco or shawl (ithawula), head wrapped with a scarf (iduku) out of respect (ukuhlonipha).',
      groom: 'Formal dark suit or traditional ibheshu / umqhele worn by elders in the delegation. The groom remains outside or at home during the initial negotiations.',
      elders: 'Traditional blankets, isicoco or headbands, suits, carrying walking sticks (izinduku) as a symbol of elder authority.',
    },
    steps: [
      {
        stepNumber: 1,
        title: 'The Letter of Intent',
        nativeTerm: 'Incwadi Yocelo / Ukucela Isihlobo',
        culture: 'Zulu',
        description:
          'The groom’s family drafts a formal letter to the bride’s elders requesting a date to initiate kinship negotiations. The letter must be polite, respectful, and delivered with a modest introductory envelope (imvulamlomo).',
        etiquette:
          'Must never state the lobola offer in writing. It simply states: "Sithunywe ngabakwa-Mkhize ukuzocela isihlobo esihle" (We are sent by the Mkhize clan to seek pleasant kinship).',
        itemsOrGifts: ['Handwritten letter', 'Introductory gift / token of respect'],
        keyQuotes: 'Sithunywe ukuzocela isihlobo esihle phakathi kwemindeni yethu.',
      },
      {
        stepNumber: 2,
        title: 'The Arrival & Gate Opening Fee',
        nativeTerm: 'Ukungqongqoza / Ivula-mnyango',
        culture: 'Zulu',
        description:
          'The groom’s delegation (abakhongi) arrives at the bride’s gate early in the morning. They wait outside at the gate without entering until the bride’s family acknowledges them. The abakhongi chant clan praises (izithakazelo) and present the gate-opening token (ivula-mnyango) to be granted entry into the yard.',
        etiquette:
          'Abakhongi must not look into the windows or barge through the gate. They must stand patiently until the bride’s representative invites them into the room or kraal.',
        itemsOrGifts: ['Ivula-mnyango token / fee', 'Traditional tobacco (ugwayi)'],
      },
      {
        stepNumber: 3,
        title: 'Entering the Negotiation Room',
        nativeTerm: 'Ukuhlalisa Abakhongi / Inxoxo Egunjini',
        culture: 'Zulu',
        description:
          'The abakhongi are seated on traditional grass mats (icansi) on the floor. Elders from both sides sit opposite each other. Strict formal protocol is observed: only appointed spokespersons (onondaba) may speak.',
        etiquette:
          'No hats allowed indoors. No crossing of legs in an aggressive manner. Greetings must recite full ancestral praises (isithakazelo).',
      },
      {
        stepNumber: 4,
        title: 'The Identification of the Bride',
        nativeTerm: 'Ukukhomba uMakoti',
        culture: 'Zulu',
        description:
          'To ensure the abakhongi know whom they are negotiating for, the bride’s elders parade several daughters or sisters into the room, covered in blankets or shawls. The abakhongi must correctly identify their intended bride.',
        etiquette:
          'If the abakhongi pick the wrong daughter, they are fined a playful penalty token (inhlawulo) for not knowing their own bride.',
        itemsOrGifts: ['Blankets / shawls', 'Playful penalty tokens'],
      },
      {
        stepNumber: 5,
        title: 'Cattle Valuation & The Agreement',
        nativeTerm: 'Ukubalwa Kwezinkomo / Imvume',
        culture: 'Zulu',
        description:
          'The core negotiation where the number of cows (izinkomo) is agreed upon. Traditionally 11 cows (10 for the father and 1 inkomo kamama / ingquthu for the mother). In modern times, cows are quantified with an agreed rand value per cow (e.g. R8,000 to R12,000 per cow).',
        etiquette:
          'The mother’s cow (inkomo kamama / ingquthu) cannot be negotiated down—it is a sacred tribute acknowledging the mother for conceiving and raising the daughter.',
        itemsOrGifts: ['10 cows (or equivalent)', 'Ingquthu cow for mother', 'Blankets for grandparents'],
      },
      {
        stepNumber: 6,
        title: 'Celebration & Slaughtering the Beast',
        nativeTerm: 'Ukubonga & Ukuhlaba Inkomo / Imvume',
        culture: 'Zulu',
        description:
          'Once agreement is reached, the bride’s father declares the bond sealed. A goat or cow is slaughtered to introduce the groom to the ancestral spirits. Both families share a joyous feast of meat, uphuthu, and traditional sorghum beer (umqombothi).',
        etiquette:
          'A specific cut of meat (inyama yomhlwehlwe or isifuba) is presented to the abakhongi to cement the pact.',
        itemsOrGifts: ['Beast for slaughter', 'Umqombothi beer', 'Traditional songs'],
      },
    ],
    respectRules: [
      'Groom must not attend the initial negotiation—only his designated elders (abakhongi).',
      'The mother’s beast (ingquthu) is non-negotiable and sacred under customary law.',
      'Always dress modestly with shoulders and knees covered.',
      'Speak through the designated onondaba (spokespersons); never interrupt an elder.',
      'Sorghum beer must be tasted by the host first before serving to visitors.',
    ],
    modernAdaptations:
      'Today, live cattle are frequently substituted with agreed cash deposits or bank transfers, but the ceremonial language, cattle count symbolism, and ancestral slaughtering are preserved faithfully.',
  },

  // ---------------------------------------------------------------- LOBOLA: XHOSA
  {
    id: 'lobola-xhosa',
    type: 'lobola',
    cultureId: 'xhosa',
    cultureName: 'amaXhosa',
    title: 'The Xhosa Lobola & Ikhazi Process',
    nativeName: 'Inqubo Yekhazi nolobolo lwesiXhosa',
    subtitle: 'A dignified cultural covenant honoring the bride’s lineage through clan spokespersons.',
    description:
      'In Xhosa culture, lobola (ikhazi) signifies the union of two ancestral lineages (imizi emibini). It is a process of deep diplomacy, rich metaphorical language, and mutual respect (ukuhlonipha).',
    importance:
      'It grants the groom’s clan parental rights over children, weaves maternal and paternal families together, and establishes lifelong social obligations.',
    duration: 'Conducted across 2 to 4 formal delegation visits.',
    attire: {
      bride: 'Traditional Xhosa umbhaco skirt, black and white beaded necklace, ochre headdress (iqhiya).',
      groom: 'Formal navy/black suit with an umbhaco scarf or traditional blanket.',
      elders: 'Traditional blankets (ingubo), beadwork, carrying isidanga (traditional ceremonial pipes).',
    },
    steps: [
      {
        stepNumber: 1,
        title: 'Initial Letter of Request',
        nativeTerm: 'Incwadi Yocelo',
        culture: 'Xhosa',
        description:
          'The groom’s family sends a written letter asking for a date to meet the bride’s family. No figures or cattle counts are ever mentioned in writing.',
        etiquette: 'Delivered by two trusted young men or messengers from the groom’s extended family.',
      },
      {
        stepNumber: 2,
        title: 'The Spokespersons at the Kraal',
        nativeTerm: 'Abakhongi Ebuhlanti',
        culture: 'Xhosa',
        description:
          'The abakhongi arrive at the homestead. In ancient times, negotiations took place beside the cattle kraal (ebuhlanti) to connect with ancestral spirits. Today, it takes place in a designated room.',
        etiquette: 'Both sides exchange elaborate Xhosa proverbs and clan names before any business is opened.',
      },
      {
        stepNumber: 3,
        title: 'Determining the Ikhazi',
        nativeTerm: 'Ukubalwa Kwekhazi',
        culture: 'Xhosa',
        description:
          'The elders deliberate on the number of cattle (iinkomo), along with specific customary gifts: inkomo yobisi (cow for milk), umnyobo (gifts for aunts and uncles), and impahla kayise (gifts for the father).',
        etiquette: 'Generosity and patience are valued; haggling aggressively is considered disrespectful.',
      },
      {
        stepNumber: 4,
        title: 'The Introduction of the Beast & Feast',
        nativeTerm: 'Ukutshayisa & Umgidi',
        culture: 'Xhosa',
        description:
          'A goat is slaughtered to welcome the new relatives. Traditional Xhosa songs (iingoma zesiXhosa) are sung, and umqombothi is poured to thank the ancestors (izinyanya).',
        etiquette: 'The groom’s delegation must partake in all dishes served as a sign of mutual trust.',
      },
    ],
    respectRules: [
      'Recite the full clan praises (isiduko) before speaking.',
      'Never bring alcohol other than traditional umqombothi to the ancestral negotiation room.',
      'Daughters of the house must be treated with supreme reverence.',
    ],
    modernAdaptations:
      'Cash calculations are pegged to fair market rates per cow, with digital bank transfers replacing physical livestock in urban areas.',
  },

  // ---------------------------------------------------------------- WEDDING: ZULU UMABO
  {
    id: 'wedding-zulu-umabo',
    type: 'wedding',
    cultureId: 'zulu',
    cultureName: 'amaZulu',
    title: 'The Traditional Zulu Wedding & Umabo Ceremony',
    nativeName: 'Umgcagco wesiZulu & Umkhosi WoMabo',
    subtitle: 'The colorful culmination where the bride gifts her in-laws and is formally accepted into the husband’s clan.',
    description:
      'The traditional Zulu wedding (Umgcagco) and its climax, the Umabo, is one of Africa’s most spectacular cultural ceremonies. After the formal wedding dance battle (Isigcawu), the bride and her family present gifts of traditional grass mats, blankets, and pillows to her new in-laws, cementing her eternal place in the groom’s family.',
    importance:
      'Without Umabo, a Zulu marriage is culturally incomplete. Umabo signifies the bride kneeling before each member of the groom’s clan, honoring the ancestors, and binding both families in love.',
    duration: '2 to 3 days of celebration.',
    attire: {
      bride: 'Isidwaba (black pleated cowhide skirt), isicholo (flared Zulu headdress), colorful beadwork covering the chest, beaded veil, and holding an umkhonto (ceremonial spear) pointed at the earth as a sign of maiden purity.',
      groom: 'Ibheshu (cowhide apron), umqhele (leopard/fur headband), imvunulo beadwork, holding an isihlangu (Zulu warrior shield) and knobkerrie.',
      elders: 'Full traditional imvunulo, traditional beadwork, animal skin aprons.',
    },
    steps: [
      {
        stepNumber: 1,
        title: 'The Competitive Dance Challenge',
        nativeTerm: 'Isigcawu / Umdanso Womshado',
        culture: 'Zulu',
        description:
          'The groom’s family and bride’s family engage in a rhythmic, joyful traditional dance battle. The groom’s side sings and stomps (ukugiya), showing their strength, followed by the bride’s side displaying grace, flexibility, and high kicks (ukugida).',
        etiquette: 'It is a friendly, spirited celebration of heritage—neither side "loses"; it demonstrates mutual vigor.',
      },
      {
        stepNumber: 2,
        title: 'The Anointing with Bile',
        nativeTerm: 'Ukuchonywa Ngenyongo',
        culture: 'Zulu',
        description:
          'The gall bladder (inyongo) of the slaughtered beast is pierced, and the green bile is smeared on the bride’s feet, wrists, and head. This sacred ritual connects her directly to the groom’s ancestors (amadlozi), signaling to the spirits that she is now a daughter of this homestead.',
        etiquette: 'Treated with solemn reverence; guests remain silent during the ancestral anointing.',
      },
      {
        stepNumber: 3,
        title: 'The Umabo Mat & Gift Ceremony',
        nativeTerm: 'Umkhosi WoMabo',
        culture: 'Zulu',
        description:
          'The bride sits on a traditional grass mat (icansi) surrounded by her bridesmaids. Members of the groom’s family are called up one by one in order of elder seniority (father, mother, uncles, siblings). The bride covers each elder with a new wool blanket, presents a woven mat, and lays pillows for them. The bride does not smile—she maintains a serene, reverent posture (ukuhlonipha).',
        etiquette:
          'When the bride unrolls the mat and gifts the mother-in-law, the mother-in-law lies down on the mat and embraces her. In-laws sprinkle money or coins on the bride to thank her.',
        itemsOrGifts: ['Handmade grass mats (amacansi)', 'High-quality wool blankets', 'Pillows and basin sets'],
      },
      {
        stepNumber: 4,
        title: 'The Bed Making & Water Fetching',
        nativeTerm: 'Ukuhlobisa Igumbi & Ukukha Amanzi',
        culture: 'Zulu',
        description:
          'Early the next morning, the new bride wakes up before dawn, sweeps the yard, and fetches water for the elders, demonstrating her devotion and industrious character to her new family.',
        etiquette: 'The elders reward her with beadwork and cattle blessings.',
      },
    ],
    respectRules: [
      'The bride must carry the ceremonial spear (umkhonto) pointing downwards toward the earth, never upwards.',
      'During Umabo, the bride does not make loud eye contact or laugh out of profound respect (inhlonipho).',
      'Senior elders must receive their blankets and mats before younger siblings.',
    ],
    modernAdaptations:
      'Many couples hold a "white wedding" in church on Saturday, followed by the full traditional Umgcagco and Umabo on Sunday.',
  },

  // ---------------------------------------------------------------- WEDDING: XHOSA UMTSHATO
  {
    id: 'wedding-xhosa-umtshato',
    type: 'wedding',
    cultureId: 'xhosa',
    cultureName: 'amaXhosa',
    title: 'The Traditional Xhosa Wedding & Ukutyiswa Amasi',
    nativeName: 'Umtshato wesiXhosa & Ukutyiswa Amasi',
    subtitle: 'The historic Xhosa wedding ritual of accepting the new bride through sour milk and sacred black-and-white umbhaco.',
    description:
      'A Xhosa traditional wedding is famous worldwide for the elegance of its umbhaco garments, rhythmic clapping, and the solemn ritual of Ukutyiswa Amasi (eating sour milk), which officially completes the bride’s transition into her husband’s clan.',
    importance:
      'Before Ukutyiswa Amasi, the bride is considered a guest. Once she consumes the sour milk from the groom’s family cattle, she is bound to their ancestors and can never be treated as an outsider.',
    duration: '2 to 3 days of festivities.',
    attire: {
      bride: 'White, cream, or ochre umbhaco skirt with black piping borders, beaded neckpiece, matching headdress (iqhiya), and a blanket worn over the shoulders.',
      groom: 'Matching umbhaco fabric with black geometric embroidery, beaded wristbands, and beaded necklace.',
      elders: 'Traditional long pipes (inqawa), full Xhosa beadwork, and ochre blankets.',
    },
    steps: [
      {
        stepNumber: 1,
        title: 'The Bridal Procession',
        nativeTerm: 'Ukuphelekwa koMakoti',
        culture: 'Xhosa',
        description:
          'The bride is escorted by her aunts, sisters, and family elders to the groom’s village. They sing traditional entrance hymns and announce their arrival.',
        etiquette: 'The bride walks with eyes cast modestly downwards, accompanied by elder women.',
      },
      {
        stepNumber: 2,
        title: 'The Advice to the Bride & Groom',
        nativeTerm: 'Uku-yalwa koMakoti nomKhenyane',
        culture: 'Xhosa',
        description:
          'Both families sit together for the solemn session of Uku-yalwa (giving wisdom). The elder women give the makoti guidance on patience, family harmony, and clan respect. The groom is advised by his fathers on protection, provision, and honor.',
        etiquette: 'Both listen intently without arguing; elder wisdom is received with gratitude.',
      },
      {
        stepNumber: 3,
        title: 'The Milk Tasting Ceremony',
        nativeTerm: 'Ukutyiswa Amasi',
        culture: 'Xhosa',
        description:
          'The climax of the traditional Xhosa marriage. The groom’s family prepares a special calabash of sour milk (amasi) produced from their own cattle. The bride is seated and given a wooden spoon to eat the amasi. This signifies she is now spiritually accepted into the clan.',
        etiquette:
          'A woman must NEVER eat amasi in her in-laws’ house until this official ceremony has occurred.',
        itemsOrGifts: ['Calabash of ancestral amasi', 'Carved wooden spoon'],
      },
    ],
    respectRules: [
      'A new makoti wears her headwrap (iqhiya) low over her forehead as a sign of respect to senior male in-laws.',
      'She must avoid using the names of senior male ancestors—she uses respectful substitutes (ukuhlonipha language).',
    ],
    modernAdaptations:
      'Celebrated with high-fashion Xhosa designer umbhaco couture worn by all wedding guests.',
  },

  // ---------------------------------------------------------------- WEDDING: BASOTHO LENYALO
  {
    id: 'wedding-basotho-lenyalo',
    type: 'wedding',
    cultureId: 'sotho',
    cultureName: 'Basotho',
    title: 'The Traditional Basotho Wedding & Blanket Ceremony',
    nativeName: 'Lenyalo la Setso la Basotho & Mokete wa Kobo',
    subtitle: 'The crowning of the bride and groom with the royal Seanamarena blanket.',
    description:
      'In Basotho culture, the traditional wedding (Lenyalo la setso) celebrates the dignity of family life, highlighted by the ceremonial draping of the world-famous Basotho wool blankets (Kobo ya Seanamarena).',
    importance:
      'The blanket is a garment of royalty, protection, and identity created by King Moshoeshoe I. Placing the blanket upon the bride signifies she is wrapped in ancestral warmth and honor.',
    duration: '2 days of community celebration.',
    attire: {
      bride: 'Seshoeshoe printed fabric dress, beaded necklaces, and the Seanamarena or Poone blanket pinned with a gold pin.',
      groom: 'Basotho wool blanket worn over suit or shirt, conical Basotho hat (Mokorotlo).',
      elders: 'Full Seanamarena blankets and Mokorotlo hats.',
    },
    steps: [
      {
        stepNumber: 1,
        title: 'The Presentation of the Mahadi',
        nativeTerm: 'Pelehi ya Mahadi',
        culture: 'Basotho',
        description:
          'The groom’s representatives (baemedi) present the final cattle or agreed funds to the bride’s family alongside ceremonial sheep for the feast.',
        etiquette: 'Spokespersons speak with humility, using traditional Sesotho idioms of reconciliation.',
      },
      {
        stepNumber: 2,
        title: 'The Gifting of the Blanket',
        nativeTerm: 'Ho Apeswa Kobo',
        culture: 'Basotho',
        description:
          'The bride’s mother-in-law drapes the luxurious Seanamarena blanket around the bride’s shoulders, securing it with an ornamental pin. The bride’s mother does the same for the groom.',
        etiquette: 'The vertical stripes of the blanket must run upwards towards heaven to symbolize prosperity.',
        itemsOrGifts: ['Seanamarena blanket', 'Mokorotlo straw hat', 'Traditional broom and cooking pot'],
      },
      {
        stepNumber: 3,
        title: 'The Village Dance & Feast',
        nativeTerm: 'Mokete le Dipina tsa Setso',
        culture: 'Basotho',
        description:
          'The community dances the traditional Mokhibo and Mohobelo dances accompanied by accordion and drums, sharing ting (fermented sorghum porridge) and roasted mutton.',
        etiquette: 'All neighbors and travelers passing through the village are welcomed to eat.',
      },
    ],
    respectRules: [
      'The Basotho hat (Mokorotlo) must be treated as a sacred national emblem.',
      'Blanket stripes must point vertically, never horizontally.',
    ],
    modernAdaptations:
      'Couples commission custom Seshoeshoe gowns blending European silhouette with authentic three-cat indigo prints.',
  },
  {
    id: 'lobola-batswana-bogadi',
    type: 'lobola',
    category: 'lobola',
    culture: 'batswana',
    cultureId: 'batswana',
    cultureName: 'Batswana (Setswana)',
    title: 'Batswana Bogadi & Magadi: Cattle & Kinship Covenant',
    nativeName: 'Kopano ya Magadi le Bogadi',
    nativeTitle: 'Kopano ya Magadi le Bogadi',
    subtitle: 'From Pula Molomo to the welcoming of the Ngwetsi',
    description:
      'In Setswana culture, Bogadi is the unconditional transfer of live cattle or agreed cash equivalent to unite two extended clans and legitimate children within the paternal totem (Sereto).',
    summary:
      'In Setswana culture, Bogadi is the unconditional transfer of live cattle or agreed cash equivalent to unite two extended clans and legitimate children within the paternal totem (Sereto).',
    importance:
      'Setswana proverb: "Bogadi ke kgomo tsa lefetwa ga di bowe" — once given, Bogadi cattle bind families forever in sacred mutual assistance.',
    significance:
      'Setswana proverb: "Bogadi ke kgomo tsa lefetwa ga di bowe" — once given, Bogadi cattle bind families forever in sacred mutual assistance.',
    duration: '1 to 2 days',
    emoji: '🐂',
    keyParticipants: [
      'Rrangwane (Paternal Uncle - Lead Spokesperson)',
      'Malome (Maternal Uncle - Senior Arbiter)',
      'Batswana Elders & Totem Keepers',
      'Makoti & Ngwetsi (Bride and In-Law)',
    ],
    attire: {
      bride: 'Blue and cream Seshoeshoe skirt, matching headwrap (Tuku), and traditional shawl.',
      groom: 'Brown or tan safari suit with traditional leopard print or sheepskin collar.',
      guests: 'Leteise (Setswana German print) dresses with pleated aprons.',
      elders: 'Traditional blankets (Kobo) and walking sticks (Thobane).',
    },
    steps: [
      {
        stepNumber: 1,
        title: 'Opening of the Gate',
        nativeTerm: 'Pula Molomo',
        culture: 'Batswana',
        description:
          'Literally "mouth opener" — a ceremonial gift or cash token presented by the groom’s uncles to open the negotiation at the family Kgotla (courtyard).',
        etiquette: 'Spoken in formal Setswana with deliberate proverbs (Maele).',
      },
      {
        stepNumber: 2,
        title: 'Presentation of the Bogadi Cattle',
        nativeTerm: 'Ho Isa Dikgomo tsa Bogadi',
        culture: 'Batswana',
        description:
          'The groom’s family presents an even number of cattle (traditionally 4, 6, 8, or 10 head of live cattle, or modern agreed currency value) to the maternal and paternal uncles.',
        etiquette: 'The maternal uncle (Malome) must receive his designated heifer (Kgotso ya Malome).',
      },
      {
        stepNumber: 3,
        title: 'Welcoming the Ngwetsi',
        nativeTerm: 'Go Gorosa Ngwetsi',
        culture: 'Batswana',
        description:
          'The newly wedded bride is escorted into her new in-laws compound at sunset, swept across the threshold, and given her matrimonial Setswana name.',
        etiquette: 'Elders counsel the bride on patience, hospitality, and honoring the family hearth.',
      },
    ],
    respectRules: [
      'The maternal uncle (Malome) holds veto power over the agreement.',
      'Cattle count must always be an even number in Setswana custom.',
    ],
    modernAdaptations:
      'Electronic banking transfers alongside a symbolic live cow or sheep presented in the rural village.',
  },
  {
    id: 'wedding-venda-tshikona',
    type: 'wedding',
    category: 'wedding',
    culture: 'venda',
    cultureId: 'venda',
    cultureName: 'Vhavenda (Tshivenda)',
    title: 'Tshivenda Traditional Wedding & Malobolo Rites',
    nativeName: 'Mbingano ya Tshivenda na Malobolo',
    nativeTitle: 'Mbingano ya Tshivenda na Malobolo',
    subtitle: 'Makhadzi ancestral blessing and the royal Tshikona pipe dance',
    description:
      'Vhavenda traditional marriage unites two dynasties through sacred ancestral consultation, copper ingot (Musuku) tributes, and the majestic Tshikona pipe horn dance.',
    summary:
      'Vhavenda traditional marriage unites two dynasties through sacred ancestral consultation, copper ingot (Musuku) tributes, and the majestic Tshikona pipe horn dance.',
    importance:
      'In Venda culture, marriage links the couple to the sacred ancestral lake of Fundudzi and the royal spirits (Makhadzi).',
    significance:
      'In Venda culture, marriage links the couple to the sacred ancestral lake of Fundudzi and the royal spirits (Makhadzi).',
    duration: '3 days of ceremonial rites',
    emoji: '🎺',
    keyParticipants: [
      'Makhadzi (Paternal Aunt - Highest Spiritual Authority)',
      'Mukwasha (Groom / Son-in-law)',
      'Muvhingwa (The Welcomed Bride)',
      'Vhadzimu Elders',
    ],
    attire: {
      bride: 'Venda Wenda fabric (striking yellow, orange, and turquoise stripes), shedani shoulder cloth, and minwenda beads.',
      groom: 'Wenda waist sash over formal linen shirt, animal skin headband.',
      guests: 'Bright layered Minwenda wraparound cloths and brass arm rings.',
      elders: 'Sacred beads (Vhulungu) and leopard skin trimmings.',
    },
    steps: [
      {
        stepNumber: 1,
        title: 'The Maternal Consultation',
        nativeTerm: 'U Kumedzwa ha Vho-Makhadzi',
        culture: 'Vhavenda',
        description:
          'The groom’s delegation must first obtain the blessing of the Makhadzi (the father’s sister), who is the spiritual protector of the lineage.',
        etiquette: 'Kneeling low with hands together in traditional Tshivenda salute (Losha).',
      },
      {
        stepNumber: 2,
        title: 'The Malobolo & Musuku Exchange',
        nativeTerm: 'Nndu ya Malobolo',
        culture: 'Vhavenda',
        description:
          'Agreement on the lobola cattle and symbolic presentation of ancient copper ingots or heritage gifts symbolizing everlasting union.',
        etiquette: 'No shouting or aggressive haggling permitted in the sacred courtyard.',
      },
      {
        stepNumber: 3,
        title: 'The Royal Tshikona Dance & Feast',
        nativeTerm: 'U Tshina Tshikona',
        culture: 'Vhavenda',
        description:
          'The sacred flute ensemble plays reed pipes (Nanga) in swirling geometric circles, celebrating the arrival of the new bride with roasted meats and sweet sorghum brew.',
        etiquette: 'Spectators must dance with bare feet on sacred red soil.',
      },
    ],
    respectRules: [
      'Perform the Losha greeting (hands clasped flat, bowing to the floor) to all elders.',
      'The Makhadzi must bless the bridal beer before anyone drinks.',
    ],
    modernAdaptations:
      'Venda brides create breathtaking haute couture gowns from traditional striped Wenda fabric.',
  },
];

export const CEREMONY_BY_ID = Object.fromEntries(CEREMONIES.map((c) => [c.id, c])) as Record<string, TraditionalCeremony>;

