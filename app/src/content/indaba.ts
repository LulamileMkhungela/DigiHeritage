import type { Question } from '../types';

/**
 * Seed questions and answers for the Indaba community forum.
 * Named after the traditional gathering where community issues and knowledge
 * are discussed and deliberated.
 */
export const SEED_QUESTIONS: Question[] = [
  {
    id: 'q-clan-names',
    title: 'What is the respectful way to use clan names (iziduko/izithakazelo) when greeting an elder?',
    body: 'I grew up in Johannesburg and I want to greet my grandparents’ friends properly when I visit the Eastern Cape. Should I use their surname or their clan name?',
    topic: 'language',
    culture: 'xhosa',
    lang: 'xh',
    askedBy: 'Sipho M.',
    device: 'seed-device',
    createdAt: '2026-08-10T09:00:00.000Z',
    acceptedId: 'a-clan-1',
    origin: 'seed',
    answers: [
      {
        id: 'a-clan-1',
        questionId: 'q-clan-names',
        body:
          'Always use the clan name (isiduko) rather than the surname! In isiXhosa and isiZulu culture, greeting someone by their clan praise name honours their entire lineage. For example, if someone’s surname is Mandela, you might greet an elder as “Madiba”. If you are not sure of their clan name, it is completely polite and respectful to ask: “Ndicela ukubuza isiduko sakho, Tata/Mama?” Elders love when young people ask with humility.',
        by: 'Gogo Nomsa',
        device: 'seed-device-2',
        createdAt: '2026-08-10T11:30:00.000Z',
        votes: ['seed-v1', 'seed-v2', 'seed-v3'],
        origin: 'seed',
      },
      {
        id: 'a-clan-2',
        questionId: 'q-clan-names',
        body:
          'A practical tip: listen carefully when other relatives greet each other when you arrive. You will hear the clan names being used right away. You can also ask your parents before the trip so you know the clan names of the houses you will visit.',
        by: 'Lwazi Z.',
        device: 'seed-device-3',
        createdAt: '2026-08-11T08:15:00.000Z',
        votes: ['seed-v1'],
        origin: 'seed',
      },
    ],
  },
  {
    id: 'q-samp-soft',
    title: 'How do you get umngqusho (samp and beans) creamy without burning the pot?',
    body: 'Whenever I try to cook samp and beans, either the beans stay hard or the bottom of the pot burns before the samp gets creamy. What is the trick?',
    topic: 'food',
    culture: 'xhosa',
    lang: 'xh',
    askedBy: 'Ayanda K.',
    device: 'seed-device',
    createdAt: '2026-08-15T14:00:00.000Z',
    acceptedId: 'a-samp-1',
    origin: 'seed',
    answers: [
      {
        id: 'a-samp-1',
        questionId: 'q-samp-soft',
        body:
          'Three secrets from my mother: 1) Soak overnight without fail — at least 8 hours in plenty of cold water. 2) Cook over the lowest possible heat with a tight lid, and use a heavy-bottomed pot. 3) Never let the water dry out! Keep a kettle of boiling water nearby and add a splash of HOT water whenever it starts to look dry — cold water stops the cooking. Stir gently every 20 minutes. At the end, mash just a few beans against the side of the pot to release their starch — that is what makes it creamy, not soup powder!',
        by: 'MaMthimkhulu',
        device: 'seed-device-4',
        createdAt: '2026-08-15T16:20:00.000Z',
        votes: ['seed-v1', 'seed-v2', 'seed-v3', 'seed-v4'],
        origin: 'seed',
      },
    ],
  },
  {
    id: 'q-morabaraba-flying',
    title: 'In Morabaraba, when do cows start “flying”? Can you fly out of a mill?',
    body: 'We were playing at school and had an argument about when flying starts. Does flying apply to both players or only the one who has 3 cows left?',
    topic: 'games',
    culture: 'basotho',
    lang: 'st',
    askedBy: 'Tshepo D.',
    device: 'seed-device',
    createdAt: '2026-08-20T10:00:00.000Z',
    acceptedId: 'a-mora-1',
    origin: 'seed',
    answers: [
      {
        id: 'a-mora-1',
        questionId: 'q-morabaraba-flying',
        body:
          'According to the official Mind Sports South Africa rules: flying only starts for the player who is reduced to exactly THREE cows. It does NOT automatically give flying to the other player if they still have 4 or more! A flying cow may jump to ANY empty junction on the board, not just adjacent ones. Yes, you can fly out of a mill and into another one, but remember the rule: you cannot jump straight back into the same mill on the next turn to make the same line repeatedly.',
        by: 'Coach Morake',
        device: 'seed-device-5',
        createdAt: '2026-08-20T12:00:00.000Z',
        votes: ['seed-v1', 'seed-v2'],
        origin: 'seed',
      },
    ],
  },
  {
    id: 'q-koesister-vs-koeksister',
    title: 'What is the real difference between a koesister and a koeksister?',
    body: 'I hear people spell and say both. Are they the same thing with different spellings, or two completely different foods?',
    topic: 'food',
    culture: 'cape-malay',
    lang: 'af',
    askedBy: 'Jessica W.',
    device: 'seed-device',
    createdAt: '2026-08-25T08:00:00.000Z',
    acceptedId: 'a-koe-1',
    origin: 'seed',
    answers: [
      {
        id: 'a-koe-1',
        questionId: 'q-koesister-vs-koeksister',
        body:
          'They are two completely different delicacies with a shared name root! 1) The Cape Malay KOESISTER (no ‘k’ in the middle): soft, cake-like, spiced with ginger, cinnamon, cardamom and aniseed, fried, dipped warm into syrup, and rolled in desiccated coconut. It is a beloved Sunday-morning tradition in the Bo-Kaap. 2) The Afrikaner KOEKSISTER (with the ‘k’): plaited dough, fried until golden and plunged straight into ICE-COLD syrup so the outside stays crisp and glassy, bursting with syrup when you bite into it. Both are iconic South African heritage!',
        by: 'Aunty Fatima',
        device: 'seed-device-6',
        createdAt: '2026-08-25T10:15:00.000Z',
        votes: ['seed-v1', 'seed-v2', 'seed-v3', 'seed-v4', 'seed-v5'],
        origin: 'seed',
      },
    ],
  },
  {
    id: 'q-rooibos-agreement',
    title: 'Why is rooibos considered an indigenous knowledge plant?',
    body: 'I read that the rooibos industry has to pay royalties to Khoi and San communities. What was their original traditional knowledge?',
    topic: 'land',
    culture: 'khoisan',
    lang: 'en',
    askedBy: 'Kagiso N.',
    device: 'seed-device',
    createdAt: '2026-09-01T15:00:00.000Z',
    origin: 'seed',
    answers: [
      {
        id: 'a-rooi-1',
        questionId: 'q-rooibos-agreement',
        body:
          'Rooibos (Aspalathus linearis) is an endemic fynbos shrub that grows naturally only in the Cederberg region of the Western and Northern Cape. Long before European settlers arrived, Indigenous Khoikhoi and San peoples harvested wild rooibos, chopped it with axes, bruised it with wooden mallets, and left it in heaps to ferment under the sun before drying it to make a sweet, healing brew. When commercial tea production began in the 1900s, it relied entirely on this method. In November 2019, following a 9-year negotiation supported by environmental lawyers, the South African rooibos industry signed a landmark Access and Benefit-Sharing agreement under the Nagoya Protocol, paying a 1.5% levy on raw harvested rooibos to the National Khoi-San Council and the South African San Council.',
        by: 'Historian Peter K.',
        device: 'seed-device-7',
        createdAt: '2026-09-01T18:40:00.000Z',
        votes: ['seed-v1', 'seed-v2', 'seed-v3'],
        origin: 'seed',
      },
    ],
  },
];
