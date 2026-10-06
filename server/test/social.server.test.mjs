import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createServer } from '../index.mjs';

describe('Social Media & Grouping Server Features', () => {
  let tmp;
  let server;
  let port;
  const base = () => `http://127.0.0.1:${port}`;

  before(async () => {
    tmp = mkdtempSync(path.join(tmpdir(), 'dh-social-test-'));
    const s = createServer({ dataDir: tmp, autoApprove: true });
    server = s.server;
    await new Promise((res) => server.listen(0, '127.0.0.1', res));
    port = server.address().port;
  });

  after(async () => {
    await new Promise((res) => server.close(res));
    rmSync(tmp, { recursive: true, force: true });
  });

  it('handles social posts, cultural reactions, and comments', async () => {
    // 1. Create a post
    const post = {
      id: 'post-test-1',
      author: {
        name: 'Gogo Nomsa',
        handle: '@gogo_nomsa',
        clan: 'Mntungwa',
        avatarEmoji: '👵🏿',
      },
      text: 'Sunday umngqusho bubbling on the coals. Let the samp simmer gently with love!',
      createdAt: new Date().toISOString(),
      culture: 'zulu',
      category: 'food',
      reactions: { respect: 0, beads: 0, love: 0, fire: 0 },
      comments: [],
    };

    const postRes = await fetch(`${base()}/api/social/posts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(post),
    });
    assert.equal(postRes.status, 201);
    const postData = await postRes.json();
    assert.equal(postData.id, 'post-test-1');

    // 2. Fetch posts
    const getRes = await fetch(`${base()}/api/social/posts`);
    assert.equal(getRes.status, 200);
    const { posts } = await getRes.json();
    assert.equal(posts.length, 1);
    assert.equal(posts[0].text, post.text);

    // 3. React to post with 'beads'
    const reactRes = await fetch(`${base()}/api/social/posts/post-test-1/react`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reaction: 'beads' }),
    });
    assert.equal(reactRes.status, 200);
    const reactData = await reactRes.json();
    assert.equal(reactData.reactions.beads, 1);

    // 4. Add comment to post
    const commentRes = await fetch(`${base()}/api/social/posts/post-test-1/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        author: { name: 'Thandi', handle: '@thandi' },
        text: 'Camagu Gogo! Siyabonga kakhulu!',
      }),
    });
    assert.equal(commentRes.status, 201);

    // Verify comment in posts
    const verifyRes = await fetch(`${base()}/api/social/posts`);
    const { posts: updatedPosts } = await verifyRes.json();
    assert.equal(updatedPosts[0].comments.length, 1);
    assert.equal(updatedPosts[0].comments[0].text, 'Camagu Gogo! Siyabonga kakhulu!');
  });

  it('handles curated collections and grouping items', async () => {
    // 1. Create a curated collection
    const col = {
      id: 'col-test-feast',
      title: 'Sunday Hearth Feast',
      description: 'Comforting slow-cooked heritage dishes',
      emoji: '🍲',
      category: 'food',
      createdBy: { name: 'Gogo Nomsa', handle: '@gogo_nomsa' },
      itemIds: ['item-umngqusho-1', 'item-ujeqe-1'],
      isPublic: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const colRes = await fetch(`${base()}/api/social/collections`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(col),
    });
    assert.equal(colRes.status, 201);

    // 2. Fetch collections
    const getCols = await fetch(`${base()}/api/social/collections`);
    assert.equal(getCols.status, 200);
    const { collections } = await getCols.json();
    assert.equal(collections.length, 1);
    assert.equal(collections[0].title, 'Sunday Hearth Feast');
    assert.deepEqual(collections[0].itemIds, ['item-umngqusho-1', 'item-ujeqe-1']);
  });

  it('handles cultural communities and grouping items into groups', async () => {
    // 1. Create a cultural community group
    const grp = {
      id: 'grp-test-kasi',
      name: 'Township Indigenous Games League',
      handle: '@kasi_games',
      description: 'Preserving Morabaraba, Diketo, and Dibeke',
      emoji: '🐄',
      culture: 'all',
      membersCount: 120,
      elders: ['Bra Sipho'],
      itemIds: ['item-morabaraba'],
      rules: ['Play fair', 'Teach the youth'],
      createdAt: new Date().toISOString(),
    };

    const grpRes = await fetch(`${base()}/api/social/groups`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(grp),
    });
    assert.equal(grpRes.status, 201);

    // 2. Add an item into the group
    const addItemRes = await fetch(`${base()}/api/social/groups/grp-test-kasi/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ itemId: 'item-diketo' }),
    });
    assert.equal(addItemRes.status, 200);
    const { itemIds } = await addItemRes.json();
    assert.ok(itemIds.includes('item-morabaraba'));
    assert.ok(itemIds.includes('item-diketo'));
  });
});
