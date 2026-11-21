import { useMemo, useState } from 'react';
import { go } from '../router';
import { useApp } from '../state/store';
import { STORIES } from '../content/stories';
import { CULTURES } from '../content/cultures';
import { RECIPES } from '../content/recipes';
import { ALL_LIBRARY_WORKS } from '../content/library';
import { GAMES } from '../content/games';
import { CEREMONIES } from '../content/ceremonies';
import { FAMILY_STORIES } from '../content/family';
import { LANGUAGES } from '../content/languages';
import SearchRounded from '@mui/icons-material/SearchRounded';
import CloseRounded from '@mui/icons-material/CloseRounded';
import ChevronRightRounded from '@mui/icons-material/ChevronRightRounded';
import PublicRounded from '@mui/icons-material/PublicRounded';
import AutoStoriesOutlined from '@mui/icons-material/AutoStoriesOutlined';
import GroupsOutlined from '@mui/icons-material/GroupsOutlined';
import SportsEsportsOutlined from '@mui/icons-material/SportsEsportsOutlined';
import RestaurantOutlined from '@mui/icons-material/RestaurantOutlined';
import CelebrationOutlined from '@mui/icons-material/CelebrationOutlined';
import MenuBookOutlined from '@mui/icons-material/MenuBookOutlined';
import ForumOutlined from '@mui/icons-material/ForumOutlined';
import LightbulbOutlined from '@mui/icons-material/LightbulbOutlined';
import ShareOutlined from '@mui/icons-material/ShareOutlined';
import AccountTreeOutlined from '@mui/icons-material/AccountTreeOutlined';
import EditNoteOutlined from '@mui/icons-material/EditNoteOutlined';
import EventOutlined from '@mui/icons-material/EventOutlined';

const groups = [
  { title: 'Discover', items: [
    { path: 'family', name: 'Family time', detail: 'Read, play and talk together', icon: <AutoStoriesOutlined /> },
    { path: 'explore', name: 'People & cultures', detail: 'Explore the communities of South Africa', icon: <PublicRounded /> },
    { path: 'stories', name: 'Stories', detail: 'Folktales, words and wisdom', icon: <AutoStoriesOutlined /> },
    { path: 'library', name: 'Library', detail: 'Books, literature and poetry', icon: <MenuBookOutlined /> },
    { path: 'kitchen', name: 'Heritage kitchen', detail: 'Recipes and food traditions', icon: <RestaurantOutlined /> },
    { path: 'ceremonies', name: 'Ceremonies', detail: 'Customs and celebrations', icon: <CelebrationOutlined /> },
    { path: 'games', name: 'Indigenous games', detail: 'Play and learn the rules', icon: <SportsEsportsOutlined /> },
  ] },
  { title: 'Connect & create', items: [
    { path: 'feed', name: 'Community feed', detail: 'Stories shared in the Kraal', icon: <ForumOutlined /> },
    { path: 'messages', name: 'Messages', detail: 'Open your conversations', icon: <ForumOutlined /> },
    { path: 'circles', name: 'Learning circles', detail: 'Learn together', icon: <GroupsOutlined /> },
    { path: 'requests', name: 'Community requests', detail: 'Ask and contribute', icon: <ForumOutlined /> },
    { path: 'indaba', name: 'Indaba', detail: 'Questions and community answers', icon: <ForumOutlined /> },
    { path: 'groups', name: 'Groups & collections', detail: 'Find your community', icon: <GroupsOutlined /> },
    { path: 'today', name: 'Daily quests', detail: 'Goals and rewards for today', icon: <EventOutlined /> },
    { path: 'play', name: 'Play & practice', detail: 'Games, conversations and more', icon: <SportsEsportsOutlined /> },
    { path: 'roots', name: 'Family roots', detail: 'Keep your family connections', icon: <AccountTreeOutlined /> },
    { path: 'calendar', name: 'Heritage calendar', detail: 'Dates to remember', icon: <EventOutlined /> },
    { path: 'write', name: 'Writers’ studio', detail: 'Make space for your words', icon: <EditNoteOutlined /> },
    { path: 'share', name: 'Share offline', detail: 'Send a heritage pack', icon: <ShareOutlined /> },
    { path: 'ingqondo', name: 'Ingqondo', detail: 'Explore your archive with care', icon: <LightbulbOutlined /> },
  ] },
];
interface SearchResult { key: string; title: string; description: string; type: string; source: string; path: string; search: string; }

export default function Discover() {
  const [query, setQuery] = useState('');
  const { items, groups: communityGroups } = useApp();
  const results = useMemo<SearchResult[]>(() => {
    const needle = query.trim().toLocaleLowerCase();
    if (!needle) return [];
    const all: SearchResult[] = [
      ...items.map(item => ({ key: `archive:${item.id}`, title: item.title, description: item.description, type: 'Archive', source: item.origin === 'seed' ? 'Starter archive · Verify with community' : item.origin === 'local' ? 'Saved on this device' : item.origin === 'peer' ? 'Shared from another device' : 'Community archive', path: `item/${encodeURIComponent(item.id)}`, search: [item.title, item.description, item.transcript, item.translation, item.speaker, item.region, ...item.tags].join(' ') })),
      ...FAMILY_STORIES.map(story => ({ key: `family:${story.id}`, title: story.title, description: `${story.topic} · Original family story in English`, type: 'Family story', source: 'Original DigiHeritage starter story · Not independently reviewed', path: `family/${encodeURIComponent(story.id)}`, search: [story.title, story.topic, ...story.paragraphs].join(' ') })),
      ...STORIES.map(story => ({ key: `story:${story.id}`, title: story.title, description: story.nativeTitle || story.origin, type: 'Story', source: `Starter story · ${story.source}`, path: `stories/${encodeURIComponent(story.id)}`, search: [story.title, story.nativeTitle, story.origin, story.culture, ...story.body].join(' ') })),
      ...CULTURES.map(culture => ({ key: `culture:${culture.id}`, title: culture.name, description: culture.summary, type: 'Culture', source: culture.sources[0]?.title || 'Culture guide', path: `explore/${encodeURIComponent(culture.id)}`, search: [culture.name, culture.selfName, culture.summary, ...culture.regions, culture.food, culture.crafts].join(' ') })),
      ...RECIPES.map(recipe => ({ key: `recipe:${recipe.id}`, title: recipe.localName ? `${recipe.localName} (${recipe.title})` : recipe.title, description: recipe.story, type: 'Recipe', source: recipe.source.title, path: `kitchen/${encodeURIComponent(recipe.id)}`, search: [recipe.title, recipe.localName, recipe.story, ...recipe.tags, ...recipe.ingredients.map(i => i.item)].join(' ') })),
      ...ALL_LIBRARY_WORKS.map(work => ({ key: `book:${work.id}`, title: work.title, description: `By ${work.author} · ${work.blurb}`, type: 'Book', source: work.source.title, path: `read/${encodeURIComponent(work.id)}`, search: [work.title, work.author, work.blurb, work.historicalContext].join(' ') })),
      ...GAMES.map(game => ({ key: `game:${game.id}`, title: game.name, description: game.origin, type: 'Game', source: game.sources[0]?.title || 'Game guide', path: `games/${encodeURIComponent(game.id)}`, search: [game.name, ...game.names, game.origin, ...game.equipment].join(' ') })),
      ...CEREMONIES.map(c => ({ key: `ceremony:${c.id}`, title: c.title, description: `${c.nativeName} · ${c.cultureName}`, type: 'Ceremony', source: 'Starter guide · Not yet independently verified', path: `ceremonies/${encodeURIComponent(c.id)}`, search: [c.title, c.nativeName, c.cultureName, c.description, ...c.steps.flatMap(step => [step.title, step.nativeTerm, step.description])].join(' ') })),
      ...LANGUAGES.map(language => ({ key: `language:${language.code}`, title: language.name, description: `${language.greeting} · ${language.family} language`, type: 'Language', source: language.pack === 'starter' ? 'Starter language' : 'Community language · Pack not yet available', path: 'learn', search: [language.name, language.nativeName, language.greeting, language.family].join(' ') })),
      ...communityGroups.map(group => ({ key: `group:${group.id}`, title: group.name, description: group.description, type: 'Group', source: 'Sample community', path: `groups/${encodeURIComponent(group.id)}`, search: [group.name, group.description, group.handle].join(' ') })),
    ];
    return all.filter(result => result.search.toLocaleLowerCase().includes(needle));
  }, [query, items, communityGroups]);
  return <div className="discover-page"><div className="discover-header"><h1>Explore</h1><p className="page-intro">Find stories, recipes, languages and more.</p></div>
    <div className="unified-search"><SearchRounded aria-hidden="true" /><input type="search" aria-label="Search DigiHeritage" placeholder="Search stories, recipes, languages…" value={query} onChange={event => setQuery(event.target.value)} />{query && <button onClick={() => setQuery('')} aria-label="Clear search"><CloseRounded /></button>}</div>
    {!query.trim() && <p className="discover-scope">This is a growing starter collection, not a complete account of South African heritage. Traditions differ between families and communities; check details with knowledgeable community members.</p>}
    {query.trim() ? <section className="search-section" aria-live="polite"><div className="search-heading"><h2>Search results</h2><span>{results.length} {results.length === 1 ? 'result' : 'results'}</span></div><p className="search-disclosure">Searching content already in the app and on this device. Source names are from the starter content; check them before relying on a result. No live web sources are connected.</p>{results.length ? <div className="search-results">{results.map(result => <button key={result.key} onClick={() => go(result.path)}><span className="result-type">{result.type}</span><strong>{result.title}</strong><span className="result-description">{result.description}</span><small>Source: {result.source}</small><ChevronRightRounded className="result-arrow" /></button>)}</div> : <div className="search-empty"><strong>No results for “{query.trim()}”</strong><p>Try a different word, a language or a place.</p><button onClick={() => setQuery('')}>Browse everything</button></div>}</section> : <>{groups.map(group => <section key={group.title}><h2>{group.title}</h2><div className="discover-list">{group.items.map(item => <button key={item.path} onClick={() => go(item.path)}><span className="discover-list-icon">{item.icon}</span><span><strong>{item.name}</strong><small>{item.detail}</small></span><ChevronRightRounded className="discover-chevron" /></button>)}</div></section>)}</>}
  </div>;
}
