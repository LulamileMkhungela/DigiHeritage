import { useState } from 'react';
import { Button } from '@mui/material';

type Round = { question: string; detail: string; options: string[]; answer: string; hint: string; count?: number };
const games: { id: string; title: string; intro: string; rounds: Round[] }[] = [
  { id: 'count', title: 'Count together', intro: 'Count the dots and choose a number.', rounds: [
    { question: 'How many dots can you see?', detail: 'Count each dot once.', count: 2, options: ['1', '2', '3'], answer: '2', hint: 'Touch and count each dot: one, two.' },
    { question: 'How many dots can you see?', detail: 'Count each dot once.', count: 3, options: ['2', '3', '4'], answer: '3', hint: 'Touch and count each dot: one, two, three.' },
    { question: 'How many dots can you see?', detail: 'Count each dot once.', count: 4, options: ['3', '4', '5'], answer: '4', hint: 'Touch and count each dot: one, two, three, four.' },
  ] },
  { id: 'letters', title: 'Find the first letter', intro: 'Look at the word and choose its first letter.', rounds: [
    { question: 'Which letter starts the word SUN?', detail: 'Say the word slowly together.', options: ['S', 'M', 'B'], answer: 'S', hint: 'SUN starts with the letter S.' },
    { question: 'Which letter starts the word POT?', detail: 'Say the word slowly together.', options: ['T', 'P', 'L'], answer: 'P', hint: 'POT starts with the letter P.' },
    { question: 'Which letter starts the word CAT?', detail: 'Say the word slowly together.', options: ['M', 'T', 'C'], answer: 'C', hint: 'CAT starts with the letter C.' },
  ] },
];

function Game({ game, onBack }: { game: typeof games[number]; onBack: () => void }) {
  const [round, setRound] = useState(0);
  const [answer, setAnswer] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const current = game.rounds[round];
  const correct = answer === current.answer;
  return <section className="family-panel family-game" aria-labelledby="game-title">
    <button className="family-back" onClick={onBack}>← All activities</button>
    <h2 id="game-title">{game.title}</h2>
    {done ? <div role="status" className="family-result"><strong>Well done for trying together!</strong><p>You finished all {game.rounds.length} questions. Play again whenever you like.</p><Button variant="outlined" onClick={() => { setRound(0); setAnswer(null); setDone(false); }}>Play again</Button></div> : <>
      <p className="family-game-progress">Question {round + 1} of {game.rounds.length}</p>
      <h3>{current.question}</h3><p>{current.detail}</p>
      {current.count && <div className="family-dots" role="img" aria-label={`${current.count} dots`}>{Array.from({ length: current.count }, (_, i) => <span key={i} aria-hidden="true" />)}</div>}
      <div className="family-game-options" aria-label="Choose an answer">{current.options.map(option => <Button key={option} variant={answer === option ? 'contained' : 'outlined'} onClick={() => setAnswer(option)} disabled={correct} aria-pressed={answer === option}>{option}</Button>)}</div>
      {answer && <div className="family-result" role="status">{correct ? 'Yes, that’s right!' : `Not quite. ${current.hint} Try another answer.`}</div>}
      {correct && <Button className="family-game-next" variant="contained" disableElevation onClick={() => { if (round + 1 === game.rounds.length) setDone(true); else { setRound(round + 1); setAnswer(null); } }}>{round + 1 === game.rounds.length ? 'Finish' : 'Next question'}</Button>}
    </>}
  </section>;
}

export default function FamilyGames() {
  const [gameId, setGameId] = useState<string | null>(null);
  const game = games.find(g => g.id === gameId);
  if (game) return <Game key={game.id} game={game} onBack={() => setGameId(null)} />;
  return <section className="family-panel" aria-labelledby="games-title"><h2 id="games-title">Little learning games</h2><p>Choose a game to try together. These activities are in English.</p>
    <div className="family-game-list">{games.map(g => <button key={g.id} onClick={() => setGameId(g.id)}><strong>{g.title}</strong><span>{g.intro}</span><span aria-hidden="true">›</span></button>)}</div>
  </section>;
}
