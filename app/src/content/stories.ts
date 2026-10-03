import type { Proverb, Story } from '../types';

/**
 * Starter stories are short retellings of widely-shared Southern African
 * folktale motifs, written for this prototype. They are placeholders to
 * demonstrate the reading + quiz loop — the real library should be filled with
 * versions recorded from community storytellers (with consent) and with openly
 * licensed material such as the African Storybook (CC-BY).
 *
 * Inline vocab syntax: [[word|lang|meaning]]
 */
export const STORIES: Story[] = [
  {
    id: 'hare-and-the-well',
    title: 'Hare and the Drought Well',
    origin: 'Trickster-hare tales told across Southern Africa',
    emoji: '🐇',
    minutes: 3,
    body: [
      'Long ago a great drought came to the land. The rivers became cracked mud and the animals grew thin. Lion called everyone together under the big tree and said, "If we dig a well together, we will all have [[amanzi|zu|water]]."',
      'Elephant dug with his tusks. Tortoise carried away sand on his back. Even little Mouse dug with her tiny hands. But Hare — clever, quick Hare — lay in the shade. "My paws are too delicate for digging," he said, and went to sleep.',
      'After many days the well filled with cool, sweet water. That night Hare crept to the well, drank until his belly was round, and splashed about until the water was muddy.',
      'In the morning the animals found the muddy water and Hare\'s footprints. Tortoise said slowly, "I have an idea." They made a figure from sticky tree gum and stood it beside the well.',
      'That night Hare came again. "Who are you?" he asked the figure. It said nothing. "Answer me!" He pushed it with one paw — stuck. He pushed with the other paw — stuck! By morning Hare was stuck fast, and all the animals were waiting.',
      '"Hare," said Lion, "the well belongs to those who dug it. But we are a community. You may drink — after you dig your share." And so Hare, for the first time in his life, picked up a digging stick and worked beside the others.',
    ],
    moral: 'What a community builds together, it shares together — and everyone must carry their share.',
    questions: [
      { q: 'Why did the animals dig a well?', options: ['To find gold', 'Because of a drought', 'To trap Hare', 'For a festival'], answer: 1 },
      { q: 'How did the animals catch Hare?', options: ['With a net', 'With a sticky gum figure', 'Lion chased him', 'Mouse followed him'], answer: 1 },
      { q: 'What did Lion ask Hare to do?', options: ['Leave forever', 'Pay with food', 'Dig his share', 'Guard the well'], answer: 2 },
    ],
    source: 'Retelling of a common Southern African motif (prototype placeholder).',
  },
  {
    id: 'tortoise-shell',
    title: 'Why Tortoise\'s Shell Is Cracked',
    origin: 'Pan-African folktale motif',
    emoji: '🐢',
    minutes: 3,
    body: [
      'The birds were invited to a feast in the sky. Tortoise, who loved [[dijo|st|food]] more than anything, begged them to take him along. "I cannot fly," he said, "but if each of you lends me one feather, I can."',
      'The kind birds each gave a feather, and Tortoise flew up with them. On the way he said, "At a sky feast, everyone takes a new name. Mine shall be All of You."',
      'When the hosts brought the food they said, "This is for All of You." Tortoise smiled. "That is my name," he said, and he ate the best of everything while the birds got only scraps.',
      'Angry and hungry, the birds took back their feathers one by one. Tortoise was stranded in the sky. He called to Parrot: "Tell my wife to put out everything soft so I can land!" But Parrot told her to put out hoes, pots and stones.',
      'Tortoise jumped. He landed with a CRACK! His wife gathered the pieces of his shell and stuck them back together — and that is why, to this day, Tortoise\'s shell looks cracked.',
    ],
    moral: 'Greed and trickery may fill your stomach once, but they break the trust of your community.',
    questions: [
      { q: 'What did each bird give Tortoise?', options: ['A seed', 'A feather', 'A song', 'A stone'], answer: 1 },
      { q: 'What new name did Tortoise choose?', options: ['Sky King', 'All of You', 'Big Eater', 'Friend of Birds'], answer: 1 },
      { q: 'What does the story explain?', options: ['Why birds sing', 'Why it rains', 'Why Tortoise\'s shell looks cracked', 'Why hares are fast'], answer: 2 },
    ],
    source: 'Retelling of a widely-told African motif (prototype placeholder).',
  },
  {
    id: 'gogos-pot',
    title: 'Gogo\'s Three-Legged Pot',
    origin: 'Contemporary story about intergenerational knowledge',
    emoji: '🍲',
    minutes: 4,
    body: [
      'Every Sunday, Lindiwe\'s [[ugogo|zu|grandmother]] cooked umngqusho — samp and beans — in a black three-legged pot over the fire. The whole street could smell it.',
      'Lindiwe preferred her phone. "Gogo, I can just look up a recipe," she said. Gogo laughed. "Then look up why we soak the samp overnight. Look up why we stir only one way. Look up the song we sing while it cooks."',
      'Lindiwe searched and searched. She found recipes, but not Gogo\'s song, and not the story of how Gogo\'s own mother learned to cook in the same pot.',
      'So the next Sunday, Lindiwe opened DigiHeritage and pressed record. Gogo told the story of the pot, sang the cooking song, and explained each step. Lindiwe typed out the ingredients and tagged it "Family recipe".',
      'Months later, Lindiwe\'s cousin in a village far away received the recording from a friend\'s phone, with no internet at all. She played it for her own children while they cooked. Gogo\'s voice filled a kitchen she had never visited.',
      '"You see," Gogo said when she heard. "A recipe is not just food. It is a [[ngwana|st|child]] of the family — it must be raised and passed on."',
    ],
    moral: 'Knowledge lives in people. When we record our elders with care, their voices travel further than they ever could alone.',
    questions: [
      { q: 'What did Gogo cook every Sunday?', options: ['Chakalaka', 'Umngqusho (samp and beans)', 'Vetkoek', 'Bobotie'], answer: 1 },
      { q: 'What could Lindiwe NOT find online?', options: ['Any recipe', 'Gogo\'s song and the pot\'s story', 'Pictures of samp', 'A map'], answer: 1 },
      { q: 'How did the cousin receive the recording?', options: ['On TV', 'Through peer-to-peer sharing, offline', 'By post', 'In a newspaper'], answer: 1 },
    ],
    source: 'Original story written for DigiHeritage.',
  },
  {
    id: 'the-singing-drum',
    title: 'The Drum That Remembered',
    origin: 'Contemporary story about music and memory',
    emoji: '🥁',
    minutes: 3,
    body: [
      'In a village near the mountains, there was an old drum that only Mkhulu could play. Every rhythm told a story: a wedding, a harvest, a welcome home.',
      'When Mkhulu\'s hands grew stiff, the young people worried. "Who will remember the rhythms?" Thabo asked. "The drum remembers," Mkhulu said, "but only if someone listens."',
      'So every afternoon after school, Thabo sat beside Mkhulu. Mkhulu tapped the rhythms on his knee, slowly, and named each one. Thabo recorded them, practised, and taught his friends.',
      'At the next harvest, Thabo played the harvest rhythm on the old drum. The elders stood up and began to sing, and the children who had never heard the song learned it by the end of the night.',
      '"[[Ke a leboga|nso|Thank you]]," Thabo told Mkhulu afterwards, using the words of his friend Lerato\'s family. Mkhulu smiled. "Now you are the drum\'s memory."',
    ],
    moral: 'Music carries history. Each generation must learn the rhythm from the one before it.',
    questions: [
      { q: 'Who could play the old drum at first?', options: ['Thabo', 'Mkhulu', 'Lerato', 'Everyone'], answer: 1 },
      { q: 'How did Thabo learn the rhythms?', options: ['From a book', 'By listening, recording and practising with Mkhulu', 'From the radio', 'He made them up'], answer: 1 },
      { q: 'What happened at the harvest?', options: ['It rained', 'Thabo played and the elders sang', 'The drum broke', 'Nobody came'], answer: 1 },
    ],
    source: 'Original story written for DigiHeritage.',
  },
];

export const STORY_BY_ID: Record<string, Story> = Object.fromEntries(STORIES.map((s) => [s.id, s]));

/** Proverbs (izaga / maele / spreekwoorde). To be verified by custodians. */
export const PROVERBS: Proverb[] = [
  { lang: 'zu', text: 'Umuntu ngumuntu ngabantu.', literal: 'A person is a person through people.', meaning: 'Ubuntu — we become who we are through our relationships with others.' },
  { lang: 'xh', text: 'Umntu ngumntu ngabantu.', literal: 'A person is a person through people.', meaning: 'Our humanity is bound up in the humanity of others.' },
  { lang: 'st', text: 'Motho ke motho ka batho.', literal: 'A person is a person through people.', meaning: 'Botho — community makes the individual.' },
  { lang: 'zu', text: 'Izandla ziyagezana.', literal: 'Hands wash each other.', meaning: 'Cooperation benefits everyone; help others and you will be helped.' },
  { lang: 'xh', text: 'Isandla sihlamba esinye.', literal: 'One hand washes the other.', meaning: 'We rely on one another.' },
  { lang: 'zu', text: 'Akukho qili lazikhota emhlane.', literal: 'No clever person ever licked their own back.', meaning: 'No matter how capable you are, you still need help from others.' },
  { lang: 'tn', text: 'Kgetsi ya tsie e kgonwa ka go tshwaraganelwa.', literal: 'A bag of locusts is managed by holding it together.', meaning: 'Unity makes difficult tasks possible.' },
  { lang: 'st', text: 'Ntja pedi ha e hlolwe ke sebata.', literal: 'Two dogs are not defeated by a wild animal.', meaning: 'There is strength in standing together.' },
  { lang: 'af', text: "'n Boer maak 'n plan.", literal: 'A farmer makes a plan.', meaning: 'Be resourceful — there is always a way to solve a problem.' },
];
