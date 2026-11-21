/** Original starter stories for reading together. Not presented as traditional stories. */
export interface FamilyStory {
  id: string;
  title: string;
  topic: string;
  minutes: number;
  paragraphs: string[];
  questions: string[];
  activity: string;
}

export const FAMILY_STORIES: FamilyStory[] = [
  {
    id: 'seeds-for-everyone', title: 'Seeds for everyone', topic: 'Sharing', minutes: 2,
    paragraphs: [
      'Lebo found a small packet of seeds. “Let’s plant them,” she said to her brother, Sam.',
      'They had one pot and two ideas. Lebo wanted flowers. Sam wanted vegetables. They looked at the seeds together.',
      '“Can we try both?” asked Sam. They made two little rows in the pot and took turns adding water.',
      'Each morning they checked the soil. One day a green shoot appeared. Then another. “Look what we grew together!” said Lebo.',
    ],
    questions: ['What did Lebo and Sam want to plant?', 'How did they make space for both ideas?', 'What would you like to grow?'],
    activity: 'Draw a plant you would like to grow. Tell someone what it needs.',
  },
  {
    id: 'the-family-song', title: 'The family song', topic: 'Listening', minutes: 2,
    paragraphs: [
      'One rainy afternoon, Nandi heard her aunt humming in the kitchen. “What is that song?” she asked.',
      '“My grandfather used to sing it,” her aunt said. She sang a little more, and Nandi tapped the table to the beat.',
      'Nandi did not know all the words. Her aunt sang slowly, one line at a time. Soon they were singing together.',
      '“Can we make up another verse?” Nandi asked. They laughed and tried different words until the rain stopped.',
    ],
    questions: ['Who taught the song to Nandi’s aunt?', 'What did they do when Nandi did not know the words?', 'Is there a song your family likes to sing?'],
    activity: 'With someone you trust, tap a beat and make up a short song. Ask before recording anyone.',
  },
  {
    id: 'a-place-at-the-table', title: 'A place at the table', topic: 'Belonging', minutes: 2,
    paragraphs: [
      'It was Kabelo’s first day at a new school. At lunchtime he stood near a table, holding his lunch.',
      'Amina saw him and moved her bag. “Would you like to sit here?” she asked. Kabelo nodded and sat down.',
      'They talked about their favourite games. The games had different names, but both children liked to run and laugh.',
      'The next day, Kabelo saw another child standing alone. He remembered Amina’s kind question. “Would you like to sit with us?” he asked.',
    ],
    questions: ['How might Kabelo have felt on his first day?', 'What did Amina do?', 'How could you welcome someone new?'],
    activity: 'Draw a place where you feel welcome. Tell someone what makes it feel that way.',
  },
  {
    id: 'sunday-cooking', title: 'Cooking with Gogo', topic: 'Family food', minutes: 2,
    paragraphs: [
      'On Sunday, Thando asked Gogo what was in the big pot. “Beans,” said Gogo. “They take time to cook.”',
      'Thando washed the tomatoes while Gogo cut them. The kitchen smelled warm and good.',
      '“Who taught you to cook?” asked Thando. Gogo smiled. “My mother showed me. And I learned a few things by trying.”',
      'When the food was ready, they set the table together. Thando could not wait for everyone to taste it.',
    ],
    questions: ['What did Thando help with?', 'Who taught Gogo to cook?', 'What food do you like to share?'],
    activity: 'Ask someone about a food they enjoy making. Draw the ingredients together.',
  },
  {
    id: 'the-rainy-day', title: 'A rainy day plan', topic: 'Problem solving', minutes: 2,
    paragraphs: [
      'It was raining, and Lindi could not play outside. She watched the drops slide down the window.',
      'Her cousin Musa had an idea. “We can make a game inside,” he said. They found some paper and drew a path of squares.',
      'They used two bottle tops as playing pieces. They took turns moving along the path and made up a rule for each corner.',
      'When the rain stopped, they put the game away. “Let’s play again tomorrow,” said Lindi.',
    ],
    questions: ['Why could Lindi not play outside?', 'What did Lindi and Musa use to make their game?', 'What would you play on a rainy day?'],
    activity: 'With a grown-up, draw a simple path on paper and make up your own game.',
  },
  {
    id: 'a-kind-hello', title: 'A kind hello', topic: 'Greetings', minutes: 2,
    paragraphs: [
      'A new neighbour moved in next door. Siya wanted to say hello, but she felt a little shy.',
      'Her father walked with her to the gate. The neighbour smiled and greeted them.',
      'Siya smiled back. She asked what the neighbour liked to grow. “Spinach and tomatoes,” the neighbour said.',
      'Siya told her about the little plant by their door. The next morning, Siya waved when she saw her neighbour again.',
    ],
    questions: ['How did Siya feel before saying hello?', 'What did the neighbour like to grow?', 'How do people greet each other in your home?'],
    activity: 'Practice greeting someone you know in a language you enjoy.',
  },

];
