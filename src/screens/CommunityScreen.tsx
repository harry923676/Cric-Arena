import { useState } from 'react';
import {
  collection,
  doc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { Flag, Heart, MessageCircle, Send } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { STICKER_CATALOG, StickerArtwork } from '../components/CricketStickers';
import type { CommentDoc, PostDoc, StickerKey } from '../types';

export function CommunityScreen() {
  const { user, posts, navigate, triggerSticker, showToast } = useApp();
  const [caption, setCaption] = useState('');
  const [sticker, setSticker] = useState<StickerKey | ''>('SIX');
  const [posting, setPosting] = useState(false);

  const [openCommentsId, setOpenCommentsId] = useState<string | null>(null);
  const [comments, setComments] = useState<CommentDoc[]>([]);
  const [commentText, setCommentText] = useState('');
  const [reportPostId, setReportPostId] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState('');

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return navigate('login');
    if (!caption.trim()) return;
    setPosting(true);
    const id = `post-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    try {
      await setDoc(doc(db, 'posts', id), {
        authorId: user.uid,
        authorName: (user.displayName || 'Cricketer').slice(0, 80),
        authorAvatar: (user.photoURL || '').slice(0, 500),
        postType: 'update',
        caption: caption.trim().slice(0, 800),
        stickerKey: sticker,
        likesCount: 0,
        commentsCount: 0,
        createdAt: serverTimestamp(),
      });
      setCaption('');
      if (sticker) triggerSticker(sticker, 'Posted to Community');
      showToast('Post published!', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `posts/${id}`);
    } finally {
      setPosting(false);
    }
  };

  const handleLike = async (post: PostDoc) => {
    if (!user) return navigate('login');
    try {
      await setDoc(doc(db, 'posts', post.id, 'reactions', user.uid), {
        userId: user.uid,
        stickerKey: 'SIX',
        createdAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'posts', post.id), {
        likesCount: increment(1),
      });
      triggerSticker('FOUR', 'Liked post');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `posts/${post.id}`);
    }
  };

  const toggleComments = async (postId: string) => {
    if (openCommentsId === postId) {
      setOpenCommentsId(null);
      return;
    }
    setOpenCommentsId(postId);
    const snap = await getDocs(query(collection(db, 'posts', postId, 'comments'), orderBy('createdAt', 'asc'), limit(30)));
    setComments(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CommentDoc, 'id'>) })));
  };

  const handleAddComment = async (post: PostDoc) => {
    if (!user) return navigate('login');
    if (!commentText.trim()) return;
    const cid = `cm-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    try {
      await setDoc(doc(db, 'posts', post.id, 'comments', cid), {
        authorId: user.uid,
        authorName: (user.displayName || 'Fan').slice(0, 80),
        text: commentText.trim().slice(0, 400),
        createdAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'posts', post.id), { commentsCount: increment(1) });
      setComments((prev) => [
        ...prev,
        { id: cid, authorId: user.uid, authorName: user.displayName || 'Fan', text: commentText.trim() },
      ]);
      setCommentText('');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `posts/${post.id}/comments/${cid}`);
    }
  };

  const handleReport = async () => {
    if (!user || !reportPostId || reportReason.trim().length < 4) return;
    const rid = `rep-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    try {
      await setDoc(doc(db, 'reports', rid), {
        reporterId: user.uid,
        targetType: 'post',
        targetId: reportPostId,
        reason: reportReason.trim().slice(0, 300),
        status: 'open',
        createdAt: serverTimestamp(),
      });
      setReportPostId(null);
      setReportReason('');
      showToast('Report submitted for moderation review.', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `reports/${rid}`);
    }
  };

  return (
    <div className="w-full space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold sm:text-3xl">Community Feed</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Celebrate milestones, share match highlights, and react with animated cricket stickers.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        {/* Composer */}
        <form onSubmit={handlePublish} className="glass-panel rounded-[22px] p-5 lg:sticky lg:top-20 lg:col-span-4">
        <textarea
          rows={3}
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          placeholder={user ? 'Share a match recap, milestone, or tournament update...' : 'Sign in to post to the Cric-Arena community...'}
          className="w-full resize-none bg-transparent text-sm outline-none placeholder:text-slate-400"
        />
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 dark:border-white/5">
          <div className="flex flex-wrap items-center gap-1.5">
            {STICKER_CATALOG.slice(0, 5).map((s) => (
              <button
                key={s.key}
                type="button"
                onClick={() => setSticker(sticker === s.key ? '' : s.key)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                  sticker === s.key
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300'
                }`}
              >
                {s.title}
              </button>
            ))}
          </div>
          <button
            type="submit"
            disabled={posting}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white dark:bg-[#39FF88] dark:text-[#070E1A]"
          >
            <Send className="h-3.5 w-3.5" />
            {user ? (posting ? 'Posting...' : 'Post') : 'Sign In'}
          </button>
        </div>
      </form>

        {/* Posts list */}
        <div className="space-y-4 lg:col-span-8">
        {posts.length === 0 ? (
          <div className="glass-panel rounded-[22px] p-10 text-center text-sm text-slate-600 dark:text-slate-400">
            No community posts yet. Start the conversation above!
          </div>
        ) : (
          posts.map((post) => {
            const stkMeta = post.stickerKey ? STICKER_CATALOG.find((s) => s.key === post.stickerKey) : null;
            return (
              <article key={post.id} className="glass-panel rounded-[22px] p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">{post.authorName}</p>
                    <p className="text-xs text-slate-500 capitalize">{post.postType.replace('_', ' ')}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => (user ? setReportPostId(post.id) : navigate('login'))}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-rose-500 dark:hover:bg-white/10"
                    aria-label="Report post"
                  >
                    <Flag className="h-3.5 w-3.5" />
                  </button>
                </div>

                <p className="mt-3 text-sm leading-relaxed text-slate-700 dark:text-slate-200">{post.caption}</p>

                {stkMeta && (
                  <div className={`mt-4 inline-flex items-center gap-3 rounded-2xl bg-gradient-to-r ${stkMeta.bgClass} px-4 py-2 text-white`}>
                    <StickerArtwork stickerKey={stkMeta.key} size={40} />
                    <div>
                      <p className="font-display text-xs font-extrabold">{stkMeta.title}</p>
                      <p className="text-[10px] opacity-90">{stkMeta.subtitle}</p>
                    </div>
                  </div>
                )}

                <div className="mt-4 flex flex-wrap items-center gap-5 border-t border-slate-100 pt-3 text-xs font-medium text-slate-500 dark:border-white/5">
                  <button
                    type="button"
                    onClick={() => handleLike(post)}
                    className="inline-flex items-center gap-1.5 hover:text-rose-500"
                  >
                    <Heart className="h-4 w-4" />
                    <span className="font-mono tabular-nums">{post.likesCount || 0}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleComments(post.id)}
                    className="inline-flex items-center gap-1.5 hover:text-blue-600 dark:hover:text-[#38BDF8]"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span className="font-mono tabular-nums">{post.commentsCount || 0}</span>
                  </button>
                  {post.matchId && (
                    <button
                      type="button"
                      onClick={() => navigate('scorecard', { matchId: post.matchId })}
                      className="font-semibold text-blue-600 hover:underline dark:text-[#39FF88]"
                    >
                      View Scorecard
                    </button>
                  )}
                </div>

                {openCommentsId === post.id && (
                  <div className="mt-4 space-y-2.5 border-t border-slate-100 pt-3 dark:border-white/5">
                    {comments.map((cm) => (
                      <div key={cm.id} className="rounded-xl bg-slate-50 px-3 py-2 text-xs dark:bg-white/5">
                        <span className="font-semibold">{cm.authorName}: </span>
                        <span className="text-slate-600 dark:text-slate-300">{cm.text}</span>
                      </div>
                    ))}
                    <div className="flex gap-2">
                      <input
                        value={commentText}
                        onChange={(e) => setCommentText(e.target.value)}
                        placeholder="Add a comment..."
                        className="flex-1 rounded-xl border border-slate-200 bg-transparent px-3 py-1.5 text-xs outline-none dark:border-white/15"
                      />
                      <button
                        type="button"
                        onClick={() => handleAddComment(post)}
                        className="rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white dark:bg-blue-600"
                      >
                        Reply
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })
        )}
        </div>
      </div>

      {/* Report modal */}
      {reportPostId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm glass-panel rounded-[22px] p-6">
            <h3 className="font-display text-lg font-bold">Report Post</h3>
            <p className="mt-1 text-xs text-slate-500">Describe the issue for our moderation team.</p>
            <textarea
              rows={3}
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              placeholder="Spam, abuse, or inaccurate match claim..."
              className="mt-3 w-full rounded-xl border border-slate-200 bg-transparent p-3 text-sm dark:border-white/15"
            />
            <div className="mt-4 flex gap-2">
              <button type="button" onClick={() => setReportPostId(null)} className="flex-1 rounded-xl border border-slate-200 py-2 text-xs font-semibold dark:border-white/15">Cancel</button>
              <button type="button" onClick={handleReport} className="flex-1 rounded-xl bg-rose-600 py-2 text-xs font-bold text-white">Submit Report</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
