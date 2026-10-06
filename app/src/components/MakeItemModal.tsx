import { useState, useRef } from 'react';
import { useApp } from '../state/store';
import type { Access, ArchiveItem, CategoryId, GameEra, ItemKind, LangCode, SocialPost } from '../types';
import { CATEGORIES } from '../content/categories';
import { CULTURES } from '../content/cultures';
import { LANGUAGES } from '../content/languages';
import { playClick } from '../lib/audio';

interface MakeItemModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultKind?: ItemKind;
  defaultCategory?: CategoryId;
  defaultGroupId?: string;
}

export default function MakeItemModal({
  isOpen,
  onClose,
  defaultKind = 'story',
  defaultCategory,
  defaultGroupId,
}: MakeItemModalProps) {
  const { profile, collections, groups, saveItem, savePost, addItemToCollection, addItemToGroup, award, toast } = useApp();

  const [kind, setKind] = useState<ItemKind>(defaultKind);
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [culture, setCulture] = useState<string>(
    profile?.learningLang ? (profile.learningLang === 'zu' ? 'zulu' : profile.learningLang === 'xh' ? 'xhosa' : 'zulu') : 'zulu'
  );
  const [lang, setLang] = useState<LangCode>(profile?.homeLang || 'zu');
  const [category, setCategory] = useState<CategoryId>(defaultCategory || (kind === 'recipe' ? 'food' : kind === 'game' ? 'games' : kind === 'poem' ? 'literature' : 'stories'));

  // Grouping options
  const [selectedColId, setSelectedColId] = useState<string>('');
  const [selectedGroupId, setSelectedGroupId] = useState<string>(defaultGroupId || '');

  // Recipe specific
  const [ingredientsText, setIngredientsText] = useState('2 cups stamped corn (samp)\n1 cup dried sugar beans\n2 tbsp butter\nSalt and pepper to taste');
  const [stepsText, setStepsText] = useState('Soak samp and beans overnight in water.\nDrain and simmer gently in fresh water for 2 hours until tender.\nSeason with butter, salt and pepper.');
  const [servings, setServings] = useState(4);
  const [cookingMinutes, setCookingMinutes] = useState(120);

  // Game specific
  const [gameEra, setGameEra] = useState<GameEra>('both');
  const [gamePlayers, setGamePlayers] = useState('2–6 players');
  const [gameEquipment, setGameEquipment] = useState('1 large stone (gho) and 10 small pebbles');
  const [gameSteps, setGameSteps] = useState('Dig a shallow round hole in the ground.\nPlace 10 pebbles in the hole.\nToss the gho stone in the air, scoop out pebbles, and catch the gho.');

  // Poem specific
  const [poemVerses, setPoemVerses] = useState('');
  const [praises, setPraises] = useState('');

  // Book & Novel specific
  const [bookAuthor, setBookAuthor] = useState('');
  const [bookEra, setBookEra] = useState<'Classic' | 'Contemporary'>('Classic');
  const [chapterNumber, setChapterNumber] = useState('Chapter 1');
  const [novelExcerpt, setNovelExcerpt] = useState('');

  // Ceremony specific
  const [ceremonyType, setCeremonyType] = useState('Lobola Negotiation');
  const [ceremonyStage, setCeremonyStage] = useState('Ivulamnyango (Gate Entrance Fee)');
  const [ceremonyRespectRules, setCeremonyRespectRules] = useState('Spokespersons speak with humility; delegates sit on grass mats; no sunglasses or hats inside.');
  const [ceremonyAttire, setCeremonyAttire] = useState('Makoti wears pleated Isidwaba / Umbhaco; abakhongi wear formal suits with animal skin or bead accessories.');

  // File Uploads
  const [uploadedImageUrl, setUploadedImageUrl] = useState<string | null>(null);
  const [uploadedImageBlob, setUploadedImageBlob] = useState<Blob | null>(null);
  const [uploadedDocName, setUploadedDocName] = useState<string | null>(null);
  const [uploadedDocBlob, setUploadedDocBlob] = useState<Blob | null>(null);

  // Audio recording
  const [isRecording, setIsRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [recordSec, setRecordSec] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const timerRef = useRef<number | null>(null);

  if (!isOpen) return null;

  const handleImageFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setUploadedImageUrl(reader.result as string);
      setUploadedImageBlob(file);
      toast('Photo attached successfully!', '📸');
    };
    reader.readAsDataURL(file);
  };

  const handleDocFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadedDocName(file.name);
    setUploadedDocBlob(file);
    toast(`Document attached: ${file.name}`, '📄');
  };

  const handleAudioFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setAudioBlob(file);
    setAudioUrl(url);
    setRecordSec(60);
    toast(`Audio file attached: ${file.name}`, '🎵');
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks: Blob[] = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'audio/webm' });
        setAudioBlob(blob);
        setAudioUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((t) => t.stop());
      };

      recorder.start();
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
      setRecordSec(0);
      timerRef.current = window.setInterval(() => setRecordSec((s) => s + 1), 1000);
    } catch {
      toast('Microphone access unavailable — continuing in text mode', '⚠️');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) clearInterval(timerRef.current);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    playClick();
    const itemId = `item-${Date.now()}`;
    const authorName = profile?.name || 'Community Member';
    const authorHandle = profile?.handle || `@${authorName.toLowerCase().replace(/\s+/g, '_')}`;
    const clan = profile?.clan || 'Custodian';

    // Map kind to category if unset
    let finalCategory = category;
    if (kind === 'recipe') finalCategory = 'food';
    else if (kind === 'game') finalCategory = 'games';
    else if (kind === 'poem' || kind === 'writing') finalCategory = 'literature';
    else if (kind === 'song') finalCategory = 'music';
    else if (kind === 'picture') finalCategory = 'crafts';

    const newItem: ArchiveItem = {
      id: itemId,
      kind,
      title: title.trim(),
      lang,
      culture,
      category: finalCategory,
      description: desc.trim() || `${title} preserved by ${authorName}.`,
      speaker: authorName,
      region: profile?.location || 'South Africa',
      tags: [kind, culture, finalCategory],
      access: 'public' as Access,
      consent: {
        speakerConsented: true,
        recordedBy: authorName,
        date: new Date().toISOString().slice(0, 10),
      },
      verification: 'community-endorsed',
      endorsements: 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      provenance: [
        {
          at: new Date().toISOString(),
          event: 'created',
          by: authorName,
          device: profile?.deviceId || 'local',
          note: 'Created and published via DigiHeritage Social Kraal',
        },
      ],
      origin: 'local',
      collectionIds: selectedColId ? [selectedColId] : [],
      groupId: selectedGroupId || undefined,
    };

    if (kind === 'recipe') {
      newItem.recipe = {
        ingredients: ingredientsText.split('\n').map((s) => s.trim()).filter(Boolean),
        steps: stepsText.split('\n').map((s) => s.trim()).filter(Boolean),
        servings: Number(servings) || 4,
        minutes: Number(cookingMinutes) || 30,
      };
    } else if (kind === 'game') {
      newItem.game = {
        era: gameEra,
        players: gamePlayers,
        equipment: gameEquipment.split(',').map((s) => s.trim()).filter(Boolean),
        steps: gameSteps.split('\n').map((s) => s.trim()).filter(Boolean),
      };
    } else if (kind === 'poem') {
      newItem.transcript = poemVerses.trim();
      newItem.translation = praises.trim();
    } else if (kind === 'writing') {
      newItem.transcript = novelExcerpt.trim();
      newItem.description = `${bookEra} African Literature by ${bookAuthor || authorName} · ${chapterNumber}\n\n${desc.trim()}`;
    }

    if (category === 'ceremonies') {
      newItem.description = `[${ceremonyType} - ${ceremonyStage}]\n${desc.trim()}\n\nRespect Rules: ${ceremonyRespectRules}\nAttire: ${ceremonyAttire}`;
    }

    if (audioBlob) {
      newItem.audio = {
        mime: 'audio/webm',
        durationSec: Math.max(1, recordSec),
        blob: audioBlob,
      };
    }

    if (uploadedImageBlob) {
      newItem.image = {
        mime: uploadedImageBlob.type,
        blob: uploadedImageBlob,
      };
    }

    if (uploadedDocBlob) {
      newItem.doc = {
        mime: uploadedDocBlob.type,
        name: uploadedDocName || 'document.pdf',
        blob: uploadedDocBlob,
      };
    }

    // Save archive item
    await saveItem(newItem);

    // Group into collection if chosen
    if (selectedColId) {
      await addItemToCollection(selectedColId, newItem.id);
    }

    // Group into community group if chosen
    if (selectedGroupId) {
      await addItemToGroup(selectedGroupId, newItem.id);
    }

    // Create companion Social Feed Post
    const targetGroup = groups.find((g) => g.id === selectedGroupId);
    const newPost: SocialPost = {
      id: `post-${Date.now()}`,
      author: {
        name: authorName,
        handle: authorHandle,
        clan,
        culture,
        avatarEmoji: profile?.avatarEmoji || '👤',
        badge: 'Contributor',
      },
      text: desc.trim() || `I just preserved and shared “${title.trim()}”! Keeping our roots and living culture strong together.`,
      createdAt: new Date().toISOString(),
      culture,
      category: finalCategory,
      groupId: selectedGroupId || undefined,
      groupName: targetGroup?.name || undefined,
      attachedItemId: newItem.id,
      attachedItemKind: kind,
      attachedItemTitle: newItem.title,
      attachedItemExcerpt: desc.trim().slice(0, 160),
      media: uploadedImageUrl
        ? { type: 'image', url: uploadedImageUrl, label: title }
        : audioUrl
        ? { type: 'audio', url: audioUrl, durationSec: recordSec }
        : undefined,
      reactions: { respect: 1, beads: 0, love: 1, fire: 0 },
      userReactions: ['respect'],
      comments: [],
      shares: 0,
      collectionIds: selectedColId ? [selectedColId] : [],
    };

    await savePost(newPost);
    award(25, 'Published cultural item to Kraal', (p) => ({
      ...p,
      beads: p.beads + 15,
      counters: {
        ...p.counters,
        itemsGrouped: selectedColId ? (p.counters.itemsGrouped ?? 0) + 1 : p.counters.itemsGrouped,
      },
    }));

    toast(`“${title}” published & shared! +25 XP +15 beads`, '🎉');
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet make-item-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Make cultural item">
        <div className="modal-head">
          <div>
            <p className="eyebrow">Create, Upload & Share</p>
            <h3>Make a Cultural Treasure</h3>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close modal">✕</button>
        </div>

        <form onSubmit={handleSubmit} className="modal-body stack-sm">
          {/* Kind Selector Pills */}
          <div className="chip-row">
            <button
              type="button"
              className={`chip ${category === 'ceremonies' ? 'active' : ''}`}
              onClick={() => {
                setKind('story');
                setCategory('ceremonies');
              }}
            >
              💍 Lobola & Marriage
            </button>
            <button
              type="button"
              className={`chip ${kind === 'writing' && category !== 'ceremonies' ? 'active' : ''}`}
              onClick={() => {
                setKind('writing');
                setCategory('literature');
              }}
            >
              📚 Book & Novel
            </button>
            <button
              type="button"
              className={`chip ${kind === 'story' && category !== 'ceremonies' ? 'active' : ''}`}
              onClick={() => {
                setKind('story');
                setCategory('stories');
              }}
            >
              📝 Story / Lore
            </button>
            <button
              type="button"
              className={`chip ${kind === 'recipe' ? 'active' : ''}`}
              onClick={() => {
                setKind('recipe');
                setCategory('food');
              }}
            >
              🍲 Recipe
            </button>
            <button
              type="button"
              className={`chip ${kind === 'game' ? 'active' : ''}`}
              onClick={() => {
                setKind('game');
                setCategory('games');
              }}
            >
              🎮 Game
            </button>
            <button
              type="button"
              className={`chip ${kind === 'poem' ? 'active' : ''}`}
              onClick={() => {
                setKind('poem');
                setCategory('literature');
              }}
            >
              📜 Praise Poem
            </button>
            <button
              type="button"
              className={`chip ${kind === 'picture' ? 'active' : ''}`}
              onClick={() => {
                setKind('picture');
                setCategory('crafts');
              }}
            >
              📸 Photo / Craft
            </button>
            <button
              type="button"
              className={`chip ${kind === 'song' ? 'active' : ''}`}
              onClick={() => {
                setKind('song');
                setCategory('music');
              }}
            >
              🎶 Song / Music
            </button>
          </div>

          {/* Title & Description */}
          <div className="form-group">
            <label>Title of item / post</label>
            <input
              type="text"
              required
              placeholder={
                category === 'ceremonies'
                  ? 'e.g. Zulu Lobola Negotiation & Ivulamnyango Gate Fee'
                  : kind === 'writing'
                  ? 'e.g. Native Life in South Africa (Chapter 1)'
                  : kind === 'recipe'
                  ? 'e.g. Ujeqe (Steamed Bread)'
                  : kind === 'game'
                  ? 'e.g. Diketo / Upuca (Hand-Eye Pebble Play)'
                  : kind === 'poem'
                  ? 'e.g. Izibongo zeSilo uShaka'
                  : 'e.g. The Story of the Rain Bull'
              }
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label>Description / Story / Cultural Significance</label>
            <textarea
              rows={3}
              placeholder="Tell the community how you learned this, family history, or significance…"
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
            />
          </div>

          {/* Culture & Language Selectors */}
          <div className="grid2">
            <div className="form-group">
              <label>Culture / Tribe</label>
              <select value={culture} onChange={(e) => setCulture(e.target.value)}>
                {CULTURES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.emoji} {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Language</label>
              <select value={lang} onChange={(e) => setLang(e.target.value as LangCode)}>
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.name} ({l.nativeName})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Category Domain */}
          <div className="form-group">
            <label>Category Domain</label>
            <select value={category} onChange={(e) => setCategory(e.target.value as CategoryId)}>
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.emoji} {c.label}
                </option>
              ))}
            </select>
          </div>

          {/* CEREMONY & LOBOLA SPECIFIC FIELDS */}
          {category === 'ceremonies' && (
            <div className="card sub-card stack-xs" style={{ background: '#fff1f2', border: '1px solid #fecdd3' }}>
              <h4 style={{ color: '#9f1239' }}>💍 Lobola & Marriage Ceremony Details</h4>
              <div className="grid2">
                <div className="form-group">
                  <label className="small">Ceremony Type</label>
                  <select value={ceremonyType} onChange={(e) => setCeremonyType(e.target.value)}>
                    <option value="Lobola Negotiation">Lobola Negotiation (Ukwakha Ubuhlobo)</option>
                    <option value="Traditional Wedding">Traditional Wedding (Umgcagco / Umtshato)</option>
                    <option value="Mat Gifting">Umabo (Mat & Blanket Gifting)</option>
                    <option value="Milk Tasting">Ukutyiswa Amasi (Sacred Milk Tasting)</option>
                    <option value="Basotho Blanket Ceremony">Ho Apeswa Kobo (Basotho Blanket Gifting)</option>
                    <option value="Bogadi / Magadi">Setswana Bogadi / Magadi</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="small">Stage / Customary Phase</label>
                  <input
                    type="text"
                    value={ceremonyStage}
                    onChange={(e) => setCeremonyStage(e.target.value)}
                    placeholder="e.g. Ivulamnyango, Inkomo Kamama, Slaughter of Imvume"
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="small">Inhlonipho & Customary Respect Rules</label>
                <textarea
                  rows={2}
                  value={ceremonyRespectRules}
                  onChange={(e) => setCeremonyRespectRules(e.target.value)}
                  placeholder="Etiquette rules for abakhongi delegates, elders, and bride…"
                />
              </div>
              <div className="form-group">
                <label className="small">Traditional Attire & Accessories</label>
                <input
                  type="text"
                  value={ceremonyAttire}
                  onChange={(e) => setCeremonyAttire(e.target.value)}
                  placeholder="e.g. Isidwaba, Umbhaco dress, Seanamarena blanket, beadwork"
                />
              </div>
            </div>
          )}

          {/* BOOK & NOVEL SPECIFIC FIELDS */}
          {kind === 'writing' && category !== 'ceremonies' && (
            <div className="card sub-card stack-xs" style={{ background: '#eff6ff', border: '1px solid #bfdbfe' }}>
              <h4 style={{ color: '#1e40af' }}>📚 Book, Novel & Literary Chapter</h4>
              <div className="grid3">
                <div className="form-group">
                  <label className="small">Author Name</label>
                  <input
                    type="text"
                    value={bookAuthor}
                    onChange={(e) => setBookAuthor(e.target.value)}
                    placeholder="e.g. Sol T. Plaatje, Olive Schreiner, or Your Name"
                  />
                </div>
                <div className="form-group">
                  <label className="small">Era</label>
                  <select value={bookEra} onChange={(e) => setBookEra(e.target.value as 'Classic' | 'Contemporary')}>
                    <option value="Classic">Classic / Historical Literature</option>
                    <option value="Contemporary">Modern / Contemporary Novel</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="small">Chapter / Part</label>
                  <input
                    type="text"
                    value={chapterNumber}
                    onChange={(e) => setChapterNumber(e.target.value)}
                    placeholder="e.g. Chapter 1: The Pariah"
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="small">Book Excerpt / Full Chapter Text</label>
                <textarea
                  rows={4}
                  value={novelExcerpt}
                  onChange={(e) => setNovelExcerpt(e.target.value)}
                  placeholder="Paste or write the literary text, chapter opening, or excerpt here…"
                />
              </div>
            </div>
          )}

          {/* RECIPE SPECIFIC FIELDS */}
          {kind === 'recipe' && (
            <div className="card sub-card stack-xs" style={{ background: '#fffbeb', border: '1px solid #fef3c7' }}>
              <h4 style={{ color: '#92400e' }}>🍲 Traditional Food & Recipe</h4>
              <div className="grid2">
                <div className="form-group">
                  <label className="small">Servings</label>
                  <input type="number" min={1} max={50} value={servings} onChange={(e) => setServings(Number(e.target.value))} />
                </div>
                <div className="form-group">
                  <label className="small">Cooking time (mins)</label>
                  <input type="number" min={5} max={600} value={cookingMinutes} onChange={(e) => setCookingMinutes(Number(e.target.value))} />
                </div>
              </div>
              <div className="form-group">
                <label className="small">Ingredients (one per line)</label>
                <textarea rows={3} value={ingredientsText} onChange={(e) => setIngredientsText(e.target.value)} />
              </div>
              <div className="form-group">
                <label className="small">Cooking Steps (one per line)</label>
                <textarea rows={3} value={stepsText} onChange={(e) => setStepsText(e.target.value)} />
              </div>
            </div>
          )}

          {/* GAME SPECIFIC FIELDS */}
          {kind === 'game' && (
            <div className="card sub-card stack-xs" style={{ background: '#f5f3ff', border: '1px solid #ddd6fe' }}>
              <h4 style={{ color: '#5b21b6' }}>🎮 Play Activity & Indigenous Game</h4>
              <div className="grid2">
                <div className="form-group">
                  <label className="small">Era</label>
                  <select value={gameEra} onChange={(e) => setGameEra(e.target.value as GameEra)}>
                    <option value="both">Olden Days & Current Days</option>
                    <option value="olden">Traditional Olden Days</option>
                    <option value="today">Current Days (Township Street)</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="small">Players</label>
                  <input type="text" value={gamePlayers} onChange={(e) => setGamePlayers(e.target.value)} placeholder="e.g. 2–8 players" />
                </div>
              </div>
              <div className="form-group">
                <label className="small">Equipment / Props needed</label>
                <input type="text" value={gameEquipment} onChange={(e) => setGameEquipment(e.target.value)} placeholder="e.g. 3 empty tins, tennis ball" />
              </div>
              <div className="form-group">
                <label className="small">Step-by-step how to play (one step per line)</label>
                <textarea rows={3} value={gameSteps} onChange={(e) => setGameSteps(e.target.value)} />
              </div>
            </div>
          )}

          {/* POEM SPECIFIC FIELDS */}
          {kind === 'poem' && (
            <div className="card sub-card stack-xs" style={{ background: '#faf5ff', border: '1px solid #e9d5ff' }}>
              <h4 style={{ color: '#6b21a8' }}>📜 Praise Poetry (Izibongo / Dithoko)</h4>
              <div className="form-group">
                <label className="small">Verses (original language)</label>
                <textarea rows={3} placeholder="Write the verses or praise lines here…" value={poemVerses} onChange={(e) => setPoemVerses(e.target.value)} />
              </div>
              <div className="form-group">
                <label className="small">Clan Praises / English meaning</label>
                <textarea rows={2} placeholder="Explain the clan praises or meaning…" value={praises} onChange={(e) => setPraises(e.target.value)} />
              </div>
            </div>
          )}

          {/* UPLOAD ATTACHMENTS (PHOTO, AUDIO, DOCUMENT) */}
          <div className="card sub-card upload-box stack-xs">
            <h4>📎 Upload Files & Media</h4>
            <p className="small muted">Upload ceremony photos, traditional attire pictures, audio recordings, or scanned books/documents.</p>

            <div className="grid3">
              {/* Photo Upload */}
              <div className="form-group">
                <label className="small">📸 Upload Photo</label>
                <input type="file" accept="image/*" onChange={handleImageFile} className="small" />
                {uploadedImageUrl && (
                  <div style={{ marginTop: 6 }}>
                    <img src={uploadedImageUrl} alt="Preview" style={{ height: 60, borderRadius: 6, objectFit: 'cover' }} />
                  </div>
                )}
              </div>

              {/* Audio File Upload */}
              <div className="form-group">
                <label className="small">🎵 Upload Audio</label>
                <input type="file" accept="audio/*" onChange={handleAudioFile} className="small" />
              </div>

              {/* Document / PDF Upload */}
              <div className="form-group">
                <label className="small">📄 Upload Book / Doc</label>
                <input type="file" accept=".pdf,.doc,.docx,.txt" onChange={handleDocFile} className="small" />
                {uploadedDocName && <span className="small tag-pill" style={{ marginTop: 4 }}>✓ {uploadedDocName}</span>}
              </div>
            </div>

            {/* Live Voice Recording */}
            <div className="row between items-center" style={{ paddingTop: 8, borderTop: '1px solid #eee' }}>
              <span className="small muted">Or record live voice:</span>
              {isRecording ? (
                <button type="button" className="btn small warn" onClick={stopRecording}>
                  ⏹ Stop ({recordSec}s)
                </button>
              ) : (
                <button type="button" className="btn small" onClick={startRecording}>
                  🎙️ {audioUrl ? 'Re-record Voice' : 'Record Voice'}
                </button>
              )}
            </div>
            {audioUrl && !isRecording && (
              <div className="audio-preview-row">
                <audio src={audioUrl} controls className="audio-player full" />
                <span className="small tag-pill">✓ Audio attached ({recordSec}s)</span>
              </div>
            )}
          </div>

          {/* GROUP THIS ITEM SECTION */}
          <div className="card sub-card group-options-box">
            <h4>📁 Group this Item</h4>
            <p className="small muted">Immediately add this item to a custom collection or community group.</p>

            <div className="grid2">
              <div className="form-group">
                <label className="small">Add to Collection</label>
                <select value={selectedColId} onChange={(e) => setSelectedColId(e.target.value)}>
                  <option value="">(None - ungrouped)</option>
                  {collections.map((col) => (
                    <option key={col.id} value={col.id}>
                      {col.emoji} {col.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="small">Publish to Community Group</label>
                <select value={selectedGroupId} onChange={(e) => setSelectedGroupId(e.target.value)}>
                  <option value="">(None - main kraal feed)</option>
                  {groups.map((grp) => (
                    <option key={grp.id} value={grp.id}>
                      {grp.emoji} {grp.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Submit Actions */}
          <div className="row between items-center modal-actions" style={{ marginTop: 12 }}>
            <button type="button" className="btn ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn primary" disabled={!title.trim()}>
              Publish & Share to Kraal
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
