import { useApp } from '../state/store';
import { go } from '../router';
import { LANG_BY_CODE } from '../content/languages';
import { dayKey } from '../lib/ids';
import { puzzleKey } from '../lib/puzzle';
import { todayCount } from '../lib/progress';

export default function Play() {
  const { profile, progress, items } = useApp();
  if (!profile) return null;
  const lang = LANG_BY_CODE[profile.learningLang];
  const today = dayKey();
  const igama = progress.puzzles?.[puzzleKey(today, lang.code)];
  const pictures = items.filter((i) => i.kind === 'picture' && i.image).length;
  const refs = items.filter((i) => i.kind === 'pronunciation' && i.audio && i.lang === lang.code).length;

  const Tile = ({ emoji, title, sub, route, badge }: { emoji: string; title: string; sub: string; route: string; badge?: string }) => (
    <button className="play-tile" onClick={() => go(route)}>
      <span className="big-emoji">{emoji}</span>
      <b>{title}</b>
      <span className="small muted">{sub}</span>
      {badge && <span className="tile-badge">{badge}</span>}
    </button>
  );

  return (
    <div className="stack">
      <section className="card">
        <h1>🎮 Play</h1>
        <p className="small muted">Games built on the community’s own words, voices and stories. All of them work offline.</p>
      </section>

      <h2 className="section-title">Daily</h2>
      <div className="play-grid">
        <Tile emoji="🔤" title="Igama" sub={`Today’s ${lang.name} word puzzle`} route="play/igama" badge={igama?.done ? (igama.won ? `✓ ${igama.guesses.length}/6` : '✗') : 'New'} />
        <Tile emoji="🐄" title="Morabaraba" sub="Ancient strategy board game vs CPU or 2P" route="games/morabaraba" badge="Playable" />
        <Tile emoji="🥁" title="Drum Circle" sub={`Echo the drum · best level ${progress.bestDrum ?? 0}`} route="play/drum" badge={todayCount(progress, 'drum') ? `${todayCount(progress, 'drum')} today` : undefined} />
      </div>

      <h2 className="section-title">Practise</h2>
      <div className="play-grid">
        <Tile emoji="💬" title="Conversations" sub="Visit Gogo, meet a classmate, go to the farm…" route="play/talk" />
        <Tile emoji="🎧" title="Echo coach" sub={`Compare your pronunciation · ${refs} reference voice(s)`} route="play/echo" />
        <Tile emoji="🖼️" title="Picture Match" sub={`Picture Dictionary · ${pictures} community photo(s)`} route="play/pictures" />
        <Tile emoji="📖" title="Stories" sub="Folktales with quizzes" route="stories" />
      </div>


      <h2 className="section-title">Living Heritage & Culture</h2>
      <div className="play-grid">
        <Tile emoji="🎯" title="Heritage Games" sub="14 games from the olden days & today" route="games" />
        <Tile emoji="🍲" title="The Kitchen" sub="Traditional recipes with Cook Mode" route="kitchen" />
        <Tile emoji="📚" title="Library" sub="Novels, poems & public domain books" route="library" />
        <Tile emoji="🌍" title="Peoples & Cultures" sub="11 cultural profiles & quizzes" route="explore" />
        <Tile emoji="💬" title="Indaba Q&A" sub="Community questions & answers" route="indaba" />
        <Tile emoji="✍️" title="Write Studio" sub="Compose poems & memoirs" route="write" />
      </div>

      <h2 className="section-title">Together</h2>
      <div className="play-grid">
        <Tile emoji="🎲" title="Family Game Night" sub="Pass-the-phone quiz, 2–6 players" route="play/gamenight" />
        <Tile emoji="⭕" title="Circles" sub="Class & family leaderboards" route="circles" />
        <Tile emoji="📣" title="Ask the Community" sub="Request a word, song or story" route="requests" />
        <Tile emoji="🌳" title="Family Roots" sub="Your family tree & clan praises" route="roots" />
      </div>
    </div>
  );
}
