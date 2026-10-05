import { useState, useRef } from 'react';
import { useApp } from '../state/store';
import BeadAvatar from './BeadAvatar';
import type { CategoryId, ItemKind, SocialPost } from '../types';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  defaultKind?: ItemKind;
  defaultCategory?: CategoryId;
}

export default function FacebookCreatePostModal({
  isOpen,
  onClose,
  defaultKind = 'story',
  defaultCategory,
}: Props) {
  const { profile, progress, savePost, toast } = useApp();
  const [text, setText] = useState('');
  const [category, setCategory] = useState<CategoryId | undefined>(defaultCategory);
  const [itemKind, setItemKind] = useState<ItemKind>(defaultKind);
  const [attachedTitle, setAttachedTitle] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen || !profile) return null;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setPhotoUrl(url);
      toast(`Attached file: ${file.name}`, '📎');
    }
  };

  const handleSelectAttachment = (kind: ItemKind, cat: CategoryId, defaultItemTitle: string) => {
    setItemKind(kind);
    setCategory(cat);
    setAttachedTitle(defaultItemTitle);
  };

  const handlePost = async () => {
    if (!text.trim() && !attachedTitle && !photoUrl) return;

    const newPost: SocialPost = {
      id: `post-${Date.now()}`,
      author: {
        name: profile.name,
        handle: profile.handle || '@you',
        clan: profile.clan || 'Cultural Custodian',
        avatarEmoji: '👤',
        badge: 'Custodian',
      },
      text: text.trim(),
      createdAt: new Date().toISOString(),
      category: category,
      attachedItemKind: itemKind !== 'story' ? itemKind : undefined,
      attachedItemTitle: attachedTitle || undefined,
      attachedItemId: attachedTitle ? `item-${Date.now()}` : undefined,
      attachedItemExcerpt: attachedTitle
        ? `Customary knowledge shared by ${profile.name}`
        : undefined,
      media: photoUrl ? { type: 'image', url: photoUrl } : undefined,
      reactions: { respect: 1, beads: 0, love: 1, fire: 0 },
      userReactions: ['respect'],
      comments: [],
      shares: 0,
    };

    await savePost(newPost);
    toast('Your heritage post has been shared to The Kraal!', '🚀');
    onClose();
  };

  return (
    <div
      className="fb-modal-backdrop"
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.65)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1200,
        padding: '16px',
      }}
      onClick={onClose}
    >
      <div
        className="fb-modal-dialog fb-create-post-card"
        style={{
          width: '100%',
          maxWidth: 520,
          backgroundColor: '#ffffff',
          borderRadius: 8,
          boxShadow: '0 12px 28px rgba(0, 0, 0, 0.28)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="row between items-center"
          style={{ padding: '14px 16px', borderBottom: '1px solid #e4e6eb' }}
        >
          <div style={{ width: 36 }} />
          <b style={{ fontSize: '1.25rem', color: '#050505', textAlign: 'center', flex: 1 }}>
            Create post
          </b>
          <button
            onClick={onClose}
            style={{
              width: 36,
              height: 36,
              borderRadius: '50%',
              backgroundColor: '#e4e6eb',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.1rem',
              color: '#65676b',
            }}
            title="Close"
          >
            ✕
          </button>
        </div>

        {/* User row */}
        <div className="row gap items-center" style={{ padding: '12px 16px 8px' }}>
          <BeadAvatar grid={progress.avatar} size={42} />
          <div>
            <b style={{ fontSize: '0.96rem', color: '#050505', display: 'block' }}>{profile.name}</b>
            <div
              className="row gap-xs items-center"
              style={{
                backgroundColor: '#e4e6eb',
                borderRadius: 6,
                padding: '2px 8px',
                fontSize: '0.78rem',
                fontWeight: 600,
                color: '#050505',
                display: 'inline-flex',
                marginTop: 2,
              }}
            >
              <span>🌐 Public ▾</span>
            </div>
          </div>
        </div>

        {/* Text Input */}
        <div style={{ padding: '8px 16px' }}>
          <textarea
            autoFocus
            rows={4}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={`What's on your mind, ${profile.name}? Share a traditional ceremony, book, recipe, game, or praise…`}
            style={{
              width: '100%',
              border: 'none',
              outline: 'none',
              resize: 'none',
              fontSize: text.length > 80 ? '1rem' : '1.2rem',
              lineHeight: 1.4,
              color: '#050505',
              fontFamily: 'inherit',
            }}
          />
        </div>

        {/* Attached preview chip */}
        {(attachedTitle || photoUrl) && (
          <div style={{ padding: '0 16px 8px' }}>
            <div
              style={{
                backgroundColor: '#f0f2f5',
                borderRadius: 8,
                padding: '10px 14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                border: '1px solid #ced0d4',
              }}
            >
              <div className="row gap-xs items-center">
                <span style={{ fontSize: '1.4rem' }}>
                  {category === 'ceremonies'
                    ? '💍'
                    : category === 'literature'
                    ? '📖'
                    : category === 'food'
                    ? '🍲'
                    : category === 'games'
                    ? '🎮'
                    : '📎'}
                </span>
                <div>
                  <b style={{ fontSize: '0.88rem', color: '#050505', display: 'block' }}>
                    {attachedTitle || 'Photo attached'}
                  </b>
                  <span className="tiny muted">{category ? `Category: ${category}` : 'Attachment'}</span>
                </div>
              </div>
              <button
                onClick={() => {
                  setAttachedTitle('');
                  setPhotoUrl('');
                }}
                style={{
                  border: 'none',
                  background: 'transparent',
                  color: '#65676b',
                  fontSize: '1rem',
                  cursor: 'pointer',
                }}
              >
                ✕
              </button>
            </div>
          </div>
        )}

        {/* Quick Add To Your Post toolbar */}
        <div style={{ padding: '8px 16px' }}>
          <div
            style={{
              border: '1px solid #ced0d4',
              borderRadius: 8,
              padding: '8px 14px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
            }}
          >
            <span style={{ fontSize: '0.88rem', fontWeight: 600, color: '#050505' }}>
              Add to your post
            </span>
            <div className="row gap-xs items-center">
              <button
                onClick={() =>
                  handleSelectAttachment(
                    'story',
                    'ceremonies',
                    'Zulu Lobola: Abakhongi & Ivula-Mnyango Protocol'
                  )
                }
                title="Lobola & Wedding Ceremony"
                style={{
                  border: 'none',
                  background: 'transparent',
                  fontSize: '1.3rem',
                  cursor: 'pointer',
                  padding: 4,
                }}
              >
                💍
              </button>
              <button
                onClick={() =>
                  handleSelectAttachment(
                    'writing',
                    'literature',
                    'Sol T. Plaatje: Native Life in South Africa Excerpt'
                  )
                }
                title="Book, Novel or Poem"
                style={{
                  border: 'none',
                  background: 'transparent',
                  fontSize: '1.3rem',
                  cursor: 'pointer',
                  padding: 4,
                }}
              >
                📖
              </button>
              <button
                onClick={() =>
                  handleSelectAttachment('recipe', 'food', 'Traditional Umngqusho & Samp Recipe')
                }
                title="Traditional Food & Recipe"
                style={{
                  border: 'none',
                  background: 'transparent',
                  fontSize: '1.3rem',
                  cursor: 'pointer',
                  padding: 4,
                }}
              >
                🍲
              </button>
              <button
                onClick={() =>
                  handleSelectAttachment('game', 'games', 'Morabaraba / Diketo Indigenous Play')
                }
                title="Indigenous Game / Activity"
                style={{
                  border: 'none',
                  background: 'transparent',
                  fontSize: '1.3rem',
                  cursor: 'pointer',
                  padding: 4,
                }}
              >
                🎮
              </button>
              <button
                onClick={() => fileInputRef.current?.click()}
                title="Upload Photo or Media"
                style={{
                  border: 'none',
                  background: 'transparent',
                  fontSize: '1.3rem',
                  cursor: 'pointer',
                  padding: 4,
                }}
              >
                📸
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,audio/*,.pdf,.doc"
                style={{ display: 'none' }}
                onChange={handleFileUpload}
              />
            </div>
          </div>
        </div>

        {/* Post Button */}
        <div style={{ padding: '8px 16px 16px' }}>
          <button
            onClick={handlePost}
            disabled={!text.trim() && !attachedTitle && !photoUrl}
            style={{
              width: '100%',
              height: 38,
              borderRadius: 6,
              border: 'none',
              backgroundColor:
                text.trim() || attachedTitle || photoUrl
                  ? 'var(--fb-primary)'
                  : '#e4e6eb',
              color: text.trim() || attachedTitle || photoUrl ? '#ffffff' : '#bcc0c4',
              fontWeight: 700,
              fontSize: '0.96rem',
              cursor: text.trim() || attachedTitle || photoUrl ? 'pointer' : 'not-allowed',
              transition: 'background 0.15s ease',
            }}
          >
            Post
          </button>
        </div>
      </div>
    </div>
  );
}
