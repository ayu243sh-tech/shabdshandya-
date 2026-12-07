import React, { useEffect, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  ArrowLeft,
  Bell,
  Check,
  Copy,
  Heart,
  MessageCircle,
  Plus,
  Search,
  Send,
  Share2,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  ALL_GROUP_CATEGORIES,
  ALL_GROUP_POST_TYPES,
  CommunityShare,
  GroupCategory,
  GroupPost,
  GroupPostReply,
  GroupPostType,
  HindiStory,
  LiteraryGroup,
  Poem,
  PoetPublicProfile,
} from '../types/poetry';
import { GROUP_COVER_IMAGES } from '../data/curatedGroups';
import {
  checkIsGroupMember,
  createGroupPost,
  createGroupReply,
  createLiteraryGroup,
  deleteGroupPost,
  deleteGroupReply,
  joinLiteraryGroup,
  leaveLiteraryGroup,
  subscribeToGroupPosts,
  subscribeToGroupReplies,
} from '../services/socialService';
import { usePoemRoomPresence } from '../hooks/usePoemRoomPresence';
import { SceneryStage } from './SceneryStage';
import { ShareTarget } from './ShareModal';
import { WeeklyMushairaTab } from './WeeklyMushairaTab';

interface CommunityHubViewProps {
  user: User | null;
  displayName: string;
  poems: Poem[];
  stories: HindiStory[];
  poets: PoetPublicProfile[];
  shares: CommunityShare[];
  groups: LiteraryGroup[];
  initialGroupId?: string | null;
  initialTab?: 'feed' | 'mushaira' | 'groups' | 'poets';
  unreadNotifications?: number;
  followingUids: Set<string>;
  likedPoemIds: Set<string>;
  likeCountByPoemId: Map<string, number>;
  onSignIn: () => void;
  onOpenPoem: (poem: Poem) => void;
  onOpenStory: (story: HindiStory) => void;
  onToggleLikePoem: (poemId: string) => Promise<void>;
  onOpenShareForPoem: (poem: Poem) => void;
  onOpenShareForStory: (story: HindiStory) => void;
  onOpenShareTarget: (target: ShareTarget) => void;
  onDeleteShare: (shareId: string) => Promise<void>;
  onOpenPoetProfile: (uid: string, fallbackName?: string) => void;
  onToggleFollow: (poet: PoetPublicProfile) => Promise<void>;
  onGroupCreated: (group: LiteraryGroup) => void;
  onGroupMembershipChanged: () => void;
  onNavigateCompose: () => void;
  onOpenNotifications: () => void;
}

type HubTab = 'feed' | 'mushaira' | 'groups' | 'poets';

const GroupPostCard: React.FC<{
  post: GroupPost;
  groupId: string;
  isMember: boolean;
  user: User | null;
  displayName: string;
  poemsById: Map<string, Poem>;
  onOpenPoem: (poem: Poem) => void;
  onOpenPoetProfile: (uid: string, fallbackName?: string) => void;
  onDeletePost: (postId: string) => Promise<void>;
  onSignIn: () => void;
}> = ({
  post,
  groupId,
  isMember,
  user,
  displayName,
  poemsById,
  onOpenPoem,
  onOpenPoetProfile,
  onDeletePost,
  onSignIn,
}) => {
  const [showReplies, setShowReplies] = useState(false);
  const [replies, setReplies] = useState<GroupPostReply[]>([]);
  const [replyBody, setReplyBody] = useState('');
  const [submittingReply, setSubmittingReply] = useState(false);
  const [replyError, setReplyError] = useState('');

  useEffect(() => {
    if (!showReplies) return;
    const unsub = subscribeToGroupReplies(groupId, post.id, (items) => {
      setReplies(items);
    });
    return unsub;
  }, [groupId, post.id, showReplies]);

  const attachedPoem = post.attachedPoemId ? poemsById.get(post.attachedPoemId) : undefined;

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onSignIn();
      return;
    }
    const trimmed = replyBody.trim();
    if (trimmed.length < 2) {
      setReplyError('कम से कम २ अक्षरों की प्रतिक्रिया लिखें।');
      return;
    }
    setSubmittingReply(true);
    setReplyError('');
    try {
      await createGroupReply(groupId, post.id, trimmed, displayName, user);
      setReplyBody('');
    } catch (err) {
      setReplyError(err instanceof Error ? err.message : 'उत्तर सहेजने में त्रुटि हुई।');
    } finally {
      setSubmittingReply(false);
    }
  };

  return (
    <article className="bg-[#FBF7F0] border border-[#DDD3C2] rounded-xl p-5 space-y-3.5">
      <div className="flex items-center justify-between gap-2 text-xs font-ui-hi text-[#78716C]">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => onOpenPoetProfile(post.authorUid, post.authorName)}
            className="font-semibold text-[#1C1917] hover:text-[#9A3412] transition-colors truncate"
          >
            {post.authorName}
          </button>
          <span aria-hidden="true">·</span>
          <span className="text-[#9A3412]">{post.postType}</span>
        </div>

        {user?.uid === post.authorUid && (
          <button
            type="button"
            onClick={() => void onDeletePost(post.id)}
            title="पोस्ट हटाएँ"
            className="text-[#78716C] hover:text-[#9A3412] p-1"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      <p className="font-prose-hi text-base sm:text-lg text-[#1C1917] leading-relaxed whitespace-pre-wrap">
        {post.body}
      </p>

      {post.attachedPoemTitle && (
        <div className="p-3.5 rounded-lg bg-[#F5EFE4] border border-[#DDD3C2] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-ui-hi text-[#9A3412]">संलग्न कविता</p>
            <p className="font-display-hi text-lg text-[#1C1917] truncate">
              {post.attachedPoemTitle}
            </p>
          </div>
          {attachedPoem && (
            <button
              type="button"
              onClick={() => onOpenPoem(attachedPoem)}
              className="px-3.5 py-1.5 text-xs font-ui-hi font-medium bg-[#1C1917] text-[#FBF7F0] rounded-lg hover:bg-[#9A3412] transition-colors whitespace-nowrap shrink-0"
            >
              रचना पढ़ें
            </button>
          )}
        </div>
      )}

      <div className="pt-2 border-t border-[#DDD3C2] flex items-center justify-between text-xs font-ui-hi">
        <button
          type="button"
          onClick={() => setShowReplies((v) => !v)}
          className="inline-flex items-center gap-1.5 text-[#57534E] hover:text-[#9A3412] transition-colors"
        >
          <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{showReplies ? `टिप्पणियाँ छुपाएँ (${replies.length})` : 'टिप्पणियाँ देखें व उत्तर दें'}</span>
        </button>
      </div>

      {showReplies && (
        <div className="pt-3 space-y-3 border-t border-[#DDD3C2]/70">
          {replies.length === 0 ? (
            <p className="text-xs font-ui-hi text-[#78716C]">
              अभी कोई उत्तर नहीं है। संवाद की पहली कड़ी जोड़ें।
            </p>
          ) : (
            <div className="space-y-2.5">
              {replies.map((r) => (
                <div key={r.id} className="pl-3 border-l border-[#DDD3C2] space-y-0.5">
                  <div className="flex items-center justify-between gap-2 text-xs font-ui-hi">
                    <button
                      type="button"
                      onClick={() => onOpenPoetProfile(r.authorUid, r.authorName)}
                      className="font-medium text-[#1C1917] hover:text-[#9A3412]"
                    >
                      {r.authorName}
                    </button>
                    {user?.uid === r.authorUid && (
                      <button
                        type="button"
                        onClick={() => void deleteGroupReply(groupId, post.id, r.id)}
                        className="text-[#78716C] hover:text-[#9A3412]"
                        title="टिप्पणी हटाएँ"
                      >
                        <Trash2 className="w-3 h-3" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                  <p className="text-xs sm:text-sm font-ui-hi text-[#57534E] leading-relaxed">
                    {r.body}
                  </p>
                </div>
              ))}
            </div>
          )}

          {isMember && user ? (
            <form onSubmit={handleSendReply} className="flex gap-2">
              <input
                type="text"
                value={replyBody}
                onChange={(e) => setReplyBody(e.target.value)}
                maxLength={800}
                placeholder="इस पोस्ट पर अपनी दाद या विचार लिखें…"
                className="flex-1 px-3 py-1.5 text-xs sm:text-sm font-ui-hi bg-[#F5EFE4] border border-[#DDD3C2] rounded-lg focus:outline-none focus:border-[#9A3412]"
              />
              <button
                type="submit"
                disabled={submittingReply}
                className="px-3 py-1.5 bg-[#9A3412] text-[#FBF7F0] rounded-lg hover:bg-[#7C2D12] disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </form>
          ) : (
            <p className="text-xs font-ui-hi text-[#78716C]">
              उत्तर लिखने के लिए पहले इस समूह से जुड़ें।
            </p>
          )}
          {replyError && <p className="text-xs font-ui-hi text-[#9A3412]">{replyError}</p>}
        </div>
      )}
    </article>
  );
};

export const CommunityHubView: React.FC<CommunityHubViewProps> = ({
  user,
  displayName,
  poems,
  stories,
  poets,
  shares,
  groups,
  initialGroupId,
  initialTab,
  unreadNotifications = 0,
  followingUids,
  likedPoemIds,
  likeCountByPoemId,
  onSignIn,
  onOpenPoem,
  onOpenStory,
  onToggleLikePoem,
  onOpenShareForPoem,
  onOpenShareForStory,
  onOpenShareTarget,
  onDeleteShare,
  onOpenPoetProfile,
  onToggleFollow,
  onGroupCreated,
  onGroupMembershipChanged,
  onNavigateCompose,
  onOpenNotifications,
}) => {
  const [activeTab, setActiveTab] = useState<HubTab>(
    initialGroupId ? 'groups' : initialTab || 'feed'
  );
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(initialGroupId || null);

  // Group filters & creation
  const [groupCategoryFilter, setGroupCategoryFilter] = useState<'सभी' | GroupCategory>('सभी');
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupDesc, setNewGroupDesc] = useState('');
  const [newGroupCategory, setNewGroupCategory] = useState<GroupCategory>('ग़ज़ल महफ़िल');
  const [newGroupCover, setNewGroupCover] = useState(GROUP_COVER_IMAGES[0].url);
  const [creatingGroup, setCreatingGroup] = useState(false);
  const [groupFormError, setGroupFormError] = useState('');

  // Selected Group Room state
  const [isGroupMember, setIsGroupMember] = useState(false);
  const [membershipBusy, setMembershipBusy] = useState(false);
  const [groupPosts, setGroupPosts] = useState<GroupPost[]>([]);
  const [postType, setPostType] = useState<GroupPostType>('शेर / पंक्ति');
  const [postBody, setPostBody] = useState('');
  const [attachedPoemId, setAttachedPoemId] = useState('');
  const [submittingPost, setSubmittingPost] = useState(false);
  const [postError, setPostError] = useState('');
  const [copiedGroupLink, setCopiedGroupLink] = useState(false);

  // Writers & Readers search
  const [poetSearch, setPoetSearch] = useState('');

  useEffect(() => {
    if (initialGroupId) {
      setActiveTab('groups');
      setSelectedGroupId(initialGroupId);
    } else if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialGroupId, initialTab]);

  const poemsById = useMemo(() => new Map(poems.map((p) => [p.id, p])), [poems]);
  const storiesById = useMemo(() => new Map(stories.map((s) => [s.id, s])), [stories]);

  const selectedGroup = useMemo(
    () => groups.find((g) => g.id === selectedGroupId) || null,
    [groups, selectedGroupId]
  );

  // Live WebSocket presence inside an active literary group
  const [guestClientId] = useState(() => `guest-${Math.random().toString(36).slice(2, 9)}`);
  const { readers: liveGroupReaders } = usePoemRoomPresence(
    selectedGroup ? `group:${selectedGroup.id}` : null,
    user?.uid || guestClientId,
    displayName || 'पाठक'
  );

  useEffect(() => {
    if (!selectedGroup) {
      setGroupPosts([]);
      setIsGroupMember(false);
      return;
    }

    const unsub = subscribeToGroupPosts(
      selectedGroup.id,
      (items) => setGroupPosts(items),
      () => setGroupPosts([])
    );

    if (user) {
      void checkIsGroupMember(selectedGroup.id, user.uid).then(setIsGroupMember);
    } else {
      setIsGroupMember(false);
    }

    return unsub;
  }, [selectedGroup?.id, user?.uid]);

  const filteredGroups = useMemo(() => {
    if (groupCategoryFilter === 'सभी') return groups;
    return groups.filter((g) => g.category === groupCategoryFilter);
  }, [groups, groupCategoryFilter]);

  // Build directory of community poets (registered poet docs + any poem/story community authors)
  const directoryPoets = useMemo(() => {
    const map = new Map<string, PoetPublicProfile>();
    for (const p of poets) {
      map.set(p.uid, p);
    }
    for (const poem of poems) {
      if (poem.authorUid && poem.authorUid !== 'canonical-archive' && !map.has(poem.authorUid)) {
        map.set(poem.authorUid, {
          uid: poem.authorUid,
          displayName: poem.poetName,
          bio: `${poem.form} और ${poem.language} साहित्य के रचनाकार।`,
          favoriteForm: poem.form,
          followersCount: 0,
          followingCount: 0,
        });
      }
    }
    const list = Array.from(map.values());
    const q = poetSearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (p) =>
        p.displayName.toLowerCase().includes(q) ||
        p.bio.toLowerCase().includes(q) ||
        p.favoriteForm.toLowerCase().includes(q)
    );
  }, [poets, poems, poetSearch]);

  // Unified community feed items (explicit shares + recent user poems)
  const recentCommunityWorks = useMemo(
    () => poems.filter((p) => p.authorUid !== 'canonical-archive').slice(0, 10),
    [poems]
  );

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onSignIn();
      return;
    }
    if (newGroupName.trim().length < 2) {
      setGroupFormError('समूह का नाम कम से कम २ अक्षरों का होना चाहिए।');
      return;
    }
    if (newGroupDesc.trim().length < 4) {
      setGroupFormError('कृपया समूह का संक्षिप्त परिचय लिखें।');
      return;
    }
    setCreatingGroup(true);
    setGroupFormError('');
    try {
      const created = await createLiteraryGroup(
        {
          name: newGroupName,
          description: newGroupDesc,
          category: newGroupCategory,
          coverImageUrl: newGroupCover,
          creatorName: displayName,
        },
        user
      );
      onGroupCreated(created);
      setNewGroupName('');
      setNewGroupDesc('');
      setShowCreateGroup(false);
      setSelectedGroupId(created.id);
      setIsGroupMember(true);
    } catch (err) {
      setGroupFormError(err instanceof Error ? err.message : 'समूह बनाने में त्रुटि हुई।');
    } finally {
      setCreatingGroup(false);
    }
  };

  const handleToggleGroupMembership = async () => {
    if (!selectedGroup) return;
    if (!user) {
      onSignIn();
      return;
    }
    setMembershipBusy(true);
    try {
      if (isGroupMember) {
        await leaveLiteraryGroup(selectedGroup.id, user.uid);
        setIsGroupMember(false);
      } else {
        await joinLiteraryGroup(selectedGroup, user, displayName);
        setIsGroupMember(true);
      }
      onGroupMembershipChanged();
    } finally {
      setMembershipBusy(false);
    }
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGroup) return;
    if (!user) {
      onSignIn();
      return;
    }
    if (postBody.trim().length < 2) {
      setPostError('कृपया कम से कम २ अक्षरों की रचना या विचार लिखें।');
      return;
    }
    setSubmittingPost(true);
    setPostError('');
    try {
      const chosenPoem = attachedPoemId ? poemsById.get(attachedPoemId) : undefined;
      await createGroupPost(
        selectedGroup,
        {
          postType,
          body: postBody,
          attachedPoemId: chosenPoem?.id || '',
          attachedPoemTitle: chosenPoem?.title || '',
          authorName: displayName,
        },
        user
      );
      setIsGroupMember(true);
      setPostBody('');
      setAttachedPoemId('');
      onGroupMembershipChanged();
    } catch (err) {
      setPostError(err instanceof Error ? err.message : 'पोस्ट साझा करने में समस्या आई।');
    } finally {
      setSubmittingPost(false);
    }
  };

  const handleCopyGroupLink = async (groupId: string) => {
    const link = `${window.location.origin}/?group=${encodeURIComponent(groupId)}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopiedGroupLink(true);
      window.setTimeout(() => setCopiedGroupLink(false), 2000);
    } catch {
      // Ignore clipboard error
    }
  };

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-8 py-10 space-y-8">
      {/* Header & Sub-Navigation */}
      <header className="pb-6 border-b border-[#DDD3C2] flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-2">
          <p className="text-xs font-ui-hi text-[#9A3412]">साहित्यिक सामाजिक मंच</p>
          <h1 className="font-display-hi text-3xl sm:text-4xl text-[#1C1917]">
            समूह, महफ़िल व समुदाय
          </h1>
          <p className="font-prose-hi text-base text-[#57534E] max-w-2xl">
            कवियों और पाठकों से जुड़ें, अपनी पसंदीदा नज़्म-ग़ज़ल साझा करें और विषय-आधारित साहित्यिक समूहों में सजीव संवाद करें।
          </p>
        </div>

        {/* Clean Segmented Hub Switcher + Notifications Trigger */}
        <div className="flex flex-wrap items-center gap-3 self-start lg:self-auto">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EFE6D6] rounded-lg">
            <button
              type="button"
              onClick={() => {
                setActiveTab('feed');
                setSelectedGroupId(null);
              }}
              className={`px-3.5 py-2 text-xs sm:text-sm font-ui-hi font-medium rounded-md transition-colors whitespace-nowrap ${
                activeTab === 'feed'
                  ? 'bg-[#FBF7F0] text-[#1C1917] shadow-sm'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              समुदाय फ़ीड
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('mushaira');
                setSelectedGroupId(null);
              }}
              className={`px-3.5 py-2 text-xs sm:text-sm font-ui-hi font-medium rounded-md transition-colors whitespace-nowrap ${
                activeTab === 'mushaira'
                  ? 'bg-[#FBF7F0] text-[#1C1917] shadow-sm'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              साप्ताहिक मुशायरा
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('groups')}
              className={`px-3.5 py-2 text-xs sm:text-sm font-ui-hi font-medium rounded-md transition-colors whitespace-nowrap ${
                activeTab === 'groups'
                  ? 'bg-[#FBF7F0] text-[#1C1917] shadow-sm'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              समूह ({groups.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('poets');
                setSelectedGroupId(null);
              }}
              className={`px-3.5 py-2 text-xs sm:text-sm font-ui-hi font-medium rounded-md transition-colors whitespace-nowrap ${
                activeTab === 'poets'
                  ? 'bg-[#FBF7F0] text-[#1C1917] shadow-sm'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              रचनाकार ({directoryPoets.length})
            </button>
          </div>

          {user && (
            <button
              type="button"
              onClick={onOpenNotifications}
              className="relative inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-ui-hi font-medium bg-[#F5EFE4] border border-[#DDD3C2] text-[#1C1917] rounded-lg hover:border-[#9A3412] transition-colors whitespace-nowrap"
            >
              <Bell className="w-4 h-4 text-[#9A3412]" aria-hidden="true" />
              <span>सूचनाएँ</span>
              {unreadNotifications > 0 && (
                <span className="text-[#9A3412] font-semibold tabular-nums">
                  ({unreadNotifications})
                </span>
              )}
            </button>
          )}
        </div>
      </header>

      {/* TAB: WEEKLY MUSHAIRA */}
      {activeTab === 'mushaira' && (
        <WeeklyMushairaTab
          user={user}
          displayName={displayName}
          onSignIn={onSignIn}
          onOpenPoetProfile={onOpenPoetProfile}
          onOpenShareTarget={onOpenShareTarget}
        />
      )}

      {/* TAB 1: COMMUNITY FEED */}
      {activeTab === 'feed' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Main Social Stream */}
          <div className="lg:col-span-8 space-y-6">
            {/* Quick Action Prompt */}
            <div className="bg-[#F5EFE4] border border-[#DDD3C2] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="font-display-hi text-xl text-[#1C1917]">
                  अपनी रचना या पसंदीदा शेर मंच पर साझा करें
                </p>
                <p className="text-xs font-ui-hi text-[#78716C] mt-0.5">
                  किसी भी कविता या कहानी पर “साझा करें” दबाकर समुदाय फ़ीड में टिप्पणी जोड़ें।
                </p>
              </div>
              <button
                type="button"
                onClick={onNavigateCompose}
                className="px-4 py-2 text-xs sm:text-sm font-ui-hi font-medium bg-[#9A3412] text-[#FBF7F0] rounded-lg hover:bg-[#7C2D12] transition-colors whitespace-nowrap"
              >
                नई कविता प्रकाशित करें
              </button>
            </div>

            {/* Community Shares Stream */}
            {shares.length === 0 && recentCommunityWorks.length === 0 ? (
              <div className="py-14 text-center bg-[#F5EFE4] border border-[#DDD3C2] rounded-2xl">
                <p className="font-prose-hi text-lg text-[#57534E]">
                  समुदाय फ़ीड में अभी कोई साझा पोस्ट नहीं है। किसी कविता पर “साझा करें” चुनकर शुरुआत करें।
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                {shares.map((share) => {
                  const targetPoem =
                    share.targetType === 'poem' ? poemsById.get(share.targetId) : undefined;
                  const targetStory =
                    share.targetType === 'story' ? storiesById.get(share.targetId) : undefined;
                  const likeCount = targetPoem ? likeCountByPoemId.get(targetPoem.id) || 0 : 0;
                  const isLiked = targetPoem ? likedPoemIds.has(targetPoem.id) : false;

                  return (
                    <article
                      key={share.id}
                      className="bg-[#F5EFE4] border border-[#DDD3C2] rounded-2xl p-6 space-y-4"
                    >
                      <div className="flex items-center justify-between gap-3 text-xs font-ui-hi text-[#78716C]">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onOpenPoetProfile(share.authorUid, share.authorName)}
                            className="font-semibold text-[#1C1917] hover:text-[#9A3412] transition-colors"
                          >
                            {share.authorName}
                          </button>
                          <span>ने यह {share.targetType === 'poem' ? 'कविता' : 'कहानी'} साझा की</span>
                        </div>

                        {user?.uid === share.authorUid && (
                          <button
                            type="button"
                            onClick={() => void onDeleteShare(share.id)}
                            title="साझा पोस्ट हटाएँ"
                            className="text-[#78716C] hover:text-[#9A3412] p-1"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>

                      {share.commentary && (
                        <p className="font-prose-hi text-base text-[#1C1917] leading-relaxed">
                          {share.commentary}
                        </p>
                      )}

                      <div className="bg-[#FBF7F0] border border-[#DDD3C2] rounded-xl overflow-hidden grid grid-cols-1 sm:grid-cols-12">
                        {share.targetImageUrl && (
                          <div className="sm:col-span-4 aspect-[16/10] sm:aspect-auto">
                            <SceneryStage
                              sceneryUrl={share.targetImageUrl}
                              sceneryCaption={share.targetTitle}
                              title={share.targetTitle}
                              variant="card"
                              className="w-full h-full"
                            />
                          </div>
                        )}
                        <div className={`${share.targetImageUrl ? 'sm:col-span-8' : 'sm:col-span-12'} p-4 flex flex-col justify-between gap-3`}>
                          <div>
                            <p className="text-xs font-ui-hi text-[#9A3412] mb-1">
                              {share.targetAuthor}
                            </p>
                            <h3 className="font-display-hi text-xl text-[#1C1917] leading-snug">
                              {share.targetTitle}
                            </h3>
                            {share.targetExcerpt && (
                              <p className="font-prose-hi text-sm text-[#57534E] mt-1.5 line-clamp-2">
                                {share.targetExcerpt}
                              </p>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#DDD3C2] text-xs font-ui-hi">
                            <button
                              type="button"
                              onClick={() => {
                                if (targetPoem) onOpenPoem(targetPoem);
                                else if (targetStory) onOpenStory(targetStory);
                              }}
                              className="font-medium text-[#9A3412] hover:underline"
                            >
                              पूर्ण रचना पढ़ें →
                            </button>

                            <div className="flex items-center gap-4 text-[#78716C]">
                              {targetPoem && (
                                <button
                                  type="button"
                                  onClick={() => void onToggleLikePoem(targetPoem.id)}
                                  className={`inline-flex items-center gap-1 transition-colors ${
                                    isLiked ? 'text-[#9A3412] font-medium' : 'hover:text-[#9A3412]'
                                  }`}
                                >
                                  <Heart
                                    className={`w-3.5 h-3.5 ${isLiked ? 'fill-[#9A3412]' : ''}`}
                                    aria-hidden="true"
                                  />
                                  <span className="tabular-nums">वाह {likeCount > 0 ? likeCount : ''}</span>
                                </button>
                              )}
                              {targetPoem && (
                                <button
                                  type="button"
                                  onClick={() => onOpenShareForPoem(targetPoem)}
                                  className="inline-flex items-center gap-1 hover:text-[#1C1917]"
                                >
                                  <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>साझा</span>
                                </button>
                              )}
                              {targetStory && (
                                <button
                                  type="button"
                                  onClick={() => onOpenShareForStory(targetStory)}
                                  className="inline-flex items-center gap-1 hover:text-[#1C1917]"
                                >
                                  <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>साझा</span>
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}

                {/* Community Published Poems */}
                {recentCommunityWorks.map((poem) => {
                  const likeCount = likeCountByPoemId.get(poem.id) || 0;
                  const isLiked = likedPoemIds.has(poem.id);
                  return (
                    <article
                      key={`community-poem-${poem.id}`}
                      className="bg-[#F5EFE4] border border-[#DDD3C2] rounded-2xl p-6 space-y-4"
                    >
                      <div className="flex items-center justify-between text-xs font-ui-hi text-[#78716C]">
                        <div>
                          <button
                            type="button"
                            onClick={() => onOpenPoetProfile(poem.authorUid, poem.poetName)}
                            className="font-semibold text-[#1C1917] hover:text-[#9A3412]"
                          >
                            {poem.poetName}
                          </button>
                          <span className="ml-1.5">की नई प्रकाशित {poem.form}</span>
                        </div>
                        <span>{poem.moods.slice(0, 2).join(' · ')}</span>
                      </div>

                      <button
                        type="button"
                        onClick={() => onOpenPoem(poem)}
                        className="text-left block w-full group"
                      >
                        <h3 className="font-display-hi text-2xl text-[#1C1917] group-hover:text-[#9A3412] transition-colors">
                          {poem.title}
                        </h3>
                        <p className="font-prose-hi text-base text-[#57534E] mt-2 line-clamp-3 whitespace-pre-line">
                          {poem.lines.slice(0, 3).join('\n')}
                        </p>
                      </button>

                      <div className="pt-3 border-t border-[#DDD3C2] flex items-center justify-between text-xs font-ui-hi">
                        <button
                          type="button"
                          onClick={() => onOpenPoem(poem)}
                          className="font-medium text-[#1C1917] hover:text-[#9A3412]"
                        >
                          पढ़ें व समीक्षा करें →
                        </button>
                        <div className="flex items-center gap-4 text-[#78716C]">
                          <button
                            type="button"
                            onClick={() => void onToggleLikePoem(poem.id)}
                            className={`inline-flex items-center gap-1 transition-colors ${
                              isLiked ? 'text-[#9A3412] font-medium' : 'hover:text-[#9A3412]'
                            }`}
                          >
                            <Heart
                              className={`w-3.5 h-3.5 ${isLiked ? 'fill-[#9A3412]' : ''}`}
                              aria-hidden="true"
                            />
                            <span className="tabular-nums">वाह {likeCount > 0 ? likeCount : ''}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenShareForPoem(poem)}
                            className="inline-flex items-center gap-1 hover:text-[#1C1917]"
                          >
                            <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>साझा करें</span>
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Sidebar: Suggested Groups & Poets */}
          <aside className="lg:col-span-4 space-y-6">
            <div className="bg-[#F5EFE4] border border-[#DDD3C2] rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display-hi text-xl text-[#1C1917]">सक्रिय महफ़िलें व समूह</h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('groups')}
                  className="text-xs font-ui-hi text-[#9A3412] hover:underline"
                >
                  सभी देखें
                </button>
              </div>
              <div className="space-y-3">
                {groups.slice(0, 3).map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => {
                      setActiveTab('groups');
                      setSelectedGroupId(g.id);
                    }}
                    className="w-full text-left p-3 rounded-xl bg-[#FBF7F0] border border-[#DDD3C2] hover:border-[#9A3412] transition-colors"
                  >
                    <p className="text-xs font-ui-hi text-[#9A3412]">{g.category}</p>
                    <p className="font-display-hi text-lg text-[#1C1917]">{g.name}</p>
                    <p className="text-xs font-ui-hi text-[#78716C] mt-0.5 tabular-nums">
                      {g.memberCount} सदस्य
                    </p>
                  </button>
                ))}
              </div>
            </div>

            {directoryPoets.length > 0 && (
              <div className="bg-[#F5EFE4] border border-[#DDD3C2] rounded-2xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display-hi text-xl text-[#1C1917]">समुदाय के रचनाकार</h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('poets')}
                    className="text-xs font-ui-hi text-[#9A3412] hover:underline"
                  >
                    सभी देखें
                  </button>
                </div>
                <div className="space-y-3">
                  {directoryPoets.slice(0, 4).map((p) => {
                    const isSelf = user?.uid === p.uid;
                    const isFollowing = followingUids.has(p.uid);
                    return (
                      <div
                        key={p.uid}
                        className="flex items-center justify-between gap-3 py-2 border-b border-[#DDD3C2] last:border-b-0"
                      >
                        <button
                          type="button"
                          onClick={() => onOpenPoetProfile(p.uid, p.displayName)}
                          className="text-left min-w-0"
                        >
                          <p className="text-sm font-ui-hi font-medium text-[#1C1917] hover:text-[#9A3412] truncate">
                            {p.displayName}
                          </p>
                          <p className="text-xs font-ui-hi text-[#78716C] truncate">
                            {p.favoriteForm} · {p.followersCount} पाठक
                          </p>
                        </button>

                        {!isSelf && (
                          <button
                            type="button"
                            onClick={() => void onToggleFollow(p)}
                            className={`px-3 py-1 text-xs font-ui-hi rounded-md whitespace-nowrap shrink-0 transition-colors ${
                              isFollowing
                                ? 'bg-[#EFE6D6] text-[#1C1917] border border-[#DDD3C2]'
                                : 'bg-[#9A3412] text-[#FBF7F0] hover:bg-[#7C2D12]'
                            }`}
                          >
                            {isFollowing ? 'जुड़े हुए' : 'जुड़ें'}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </aside>
        </div>
      )}

      {/* TAB 2: LITERARY GROUPS */}
      {activeTab === 'groups' && !selectedGroup && (
        <div className="space-y-6">
          {/* Category Filter + Create Group CTA */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              {(['सभी', ...ALL_GROUP_CATEGORIES] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setGroupCategoryFilter(cat)}
                  className={`px-3.5 py-1.5 text-xs font-ui-hi rounded-md transition-colors whitespace-nowrap ${
                    groupCategoryFilter === cat
                      ? 'bg-[#9A3412] text-[#FBF7F0]'
                      : 'bg-[#EFE6D6] text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowCreateGroup((v) => !v)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-ui-hi font-medium bg-[#1C1917] text-[#FBF7F0] rounded-lg hover:bg-[#9A3412] transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>नया साहित्यिक समूह बनाएँ</span>
            </button>
          </div>

          {/* Inline Create Group Form */}
          {showCreateGroup && (
            <form
              onSubmit={handleCreateGroup}
              className="bg-[#F5EFE4] border border-[#DDD3C2] rounded-2xl p-6 space-y-5"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display-hi text-2xl text-[#1C1917]">नया समूह आरंभ करें</h2>
                <button
                  type="button"
                  onClick={() => setShowCreateGroup(false)}
                  className="text-xs font-ui-hi text-[#78716C] hover:text-[#1C1917]"
                >
                  रद्द करें
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-ui-hi text-[#57534E] mb-1.5">
                    समूह का नाम
                  </label>
                  <input
                    type="text"
                    value={newGroupName}
                    onChange={(e) => setNewGroupName(e.target.value)}
                    maxLength={80}
                    placeholder="उदा. पूर्वांचल कवि गोष्ठी"
                    className="w-full px-3.5 py-2 text-sm font-ui-hi bg-[#FBF7F0] border border-[#DDD3C2] rounded-lg focus:outline-none focus:border-[#9A3412]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-ui-hi text-[#57534E] mb-1.5">
                    साहित्यिक श्रेणी
                  </label>
                  <select
                    value={newGroupCategory}
                    onChange={(e) => setNewGroupCategory(e.target.value as GroupCategory)}
                    className="w-full px-3.5 py-2 text-sm font-ui-hi bg-[#FBF7F0] border border-[#DDD3C2] rounded-lg focus:outline-none focus:border-[#9A3412]"
                  >
                    {ALL_GROUP_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-ui-hi text-[#57534E] mb-1.5">
                  समूह का उद्देश्य व परिचय
                </label>
                <textarea
                  rows={2}
                  value={newGroupDesc}
                  onChange={(e) => setNewGroupDesc(e.target.value)}
                  maxLength={300}
                  placeholder="इस समूह में किस प्रकार की कविताएँ, कहानियाँ या संवाद होंगे…"
                  className="w-full px-3.5 py-2 text-sm font-ui-hi bg-[#FBF7F0] border border-[#DDD3C2] rounded-lg focus:outline-none focus:border-[#9A3412] resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-ui-hi text-[#57534E] mb-2">
                  कवर दृश्य चुनें
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
                  {GROUP_COVER_IMAGES.map((img) => {
                    const selected = newGroupCover === img.url;
                    return (
                      <button
                        key={img.url}
                        type="button"
                        onClick={() => setNewGroupCover(img.url)}
                        className={`rounded-lg overflow-hidden border text-left transition-all ${
                          selected
                            ? 'border-[#9A3412] ring-2 ring-[#9A3412]'
                            : 'border-[#DDD3C2] opacity-85 hover:opacity-100'
                        }`}
                      >
                        <div className="aspect-video w-full overflow-hidden">
                          <img src={img.url} alt={img.label} className="w-full h-full object-cover" />
                        </div>
                        <p className="p-1.5 text-[11px] font-ui-hi text-[#1C1917] line-clamp-1">
                          {img.label}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {groupFormError && (
                <p className="text-xs font-ui-hi text-[#9A3412]">{groupFormError}</p>
              )}

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={creatingGroup}
                  className="px-6 py-2.5 text-sm font-ui-hi font-medium bg-[#9A3412] text-[#FBF7F0] rounded-lg hover:bg-[#7C2D12] disabled:opacity-50"
                >
                  {user
                    ? creatingGroup
                      ? 'समूह बनाया जा रहा है…'
                      : 'समूह प्रकाशित करें'
                    : 'समूह बनाने के लिए प्रवेश करें'}
                </button>
              </div>
            </form>
          )}

          {/* Groups Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
            {filteredGroups.map((group) => (
              <article
                key={group.id}
                className="group bg-[#F5EFE4] border border-[#DDD3C2] rounded-2xl overflow-hidden flex flex-col justify-between hover:border-[#C7B8A1] transition-colors"
              >
                <div>
                  <button
                    type="button"
                    onClick={() => setSelectedGroupId(group.id)}
                    className="relative aspect-[16/8] w-full overflow-hidden block text-left"
                  >
                    <SceneryStage
                      sceneryUrl={group.coverImageUrl}
                      sceneryCaption={group.name}
                      title={group.name}
                      variant="card"
                      className="w-full h-full group-hover:scale-[1.03] transition-transform duration-500"
                    />
                  </button>

                  <div className="p-6 space-y-2.5">
                    <div className="flex items-center gap-2 text-xs font-ui-hi text-[#9A3412]">
                      <span>{group.category}</span>
                      <span aria-hidden="true" className="text-[#78716C]">·</span>
                      <span className="text-[#78716C] tabular-nums">{group.memberCount} सदस्य</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedGroupId(group.id)}
                      className="text-left block w-full"
                    >
                      <h3 className="font-display-hi text-2xl text-[#1C1917] group-hover:text-[#9A3412] transition-colors">
                        {group.name}
                      </h3>
                    </button>
                    <p className="font-prose-hi text-base text-[#57534E] leading-relaxed">
                      {group.description}
                    </p>
                  </div>
                </div>

                <div className="px-6 py-4 border-t border-[#DDD3C2] flex items-center justify-between text-xs font-ui-hi">
                  <span className="text-[#78716C]">सृजन: {group.creatorName}</span>
                  <button
                    type="button"
                    onClick={() => setSelectedGroupId(group.id)}
                    className="font-medium text-[#9A3412] hover:underline"
                  >
                    महफ़िल में प्रवेश करें →
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2B: ACTIVE LITERARY GROUP ROOM */}
      {activeTab === 'groups' && selectedGroup && (
        <div className="space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => setSelectedGroupId(null)}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-ui-hi font-medium bg-[#F5EFE4] border border-[#DDD3C2] rounded-lg hover:bg-[#EFE6D6]"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>सभी समूहों पर लौटें</span>
            </button>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => void handleCopyGroupLink(selectedGroup.id)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-ui-hi font-medium bg-[#F5EFE4] border border-[#DDD3C2] rounded-lg hover:bg-[#EFE6D6]"
              >
                {copiedGroupLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedGroupLink ? 'समूह लिंक कॉपी हुआ' : 'निमंत्रण लिंक कॉपी करें'}</span>
              </button>

              <button
                type="button"
                disabled={membershipBusy}
                onClick={() => void handleToggleGroupMembership()}
                className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-ui-hi font-medium rounded-lg transition-colors ${
                  isGroupMember
                    ? 'bg-[#EFE6D6] text-[#1C1917] border border-[#DDD3C2]'
                    : 'bg-[#9A3412] text-[#FBF7F0] hover:bg-[#7C2D12]'
                }`}
              >
                <Users className="w-4 h-4" aria-hidden="true" />
                <span>{isGroupMember ? 'समूह सदस्य (छोड़ें)' : 'समूह से जुड़ें'}</span>
              </button>
            </div>
          </div>

          {/* Group Banner */}
          <div className="bg-[#F5EFE4] border border-[#DDD3C2] rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
            <div className="lg:col-span-5 aspect-video lg:aspect-auto">
              <SceneryStage
                sceneryUrl={selectedGroup.coverImageUrl}
                sceneryCaption={selectedGroup.name}
                title={selectedGroup.name}
                variant="card"
                className="w-full h-full"
              />
            </div>
            <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-center space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-xs font-ui-hi text-[#9A3412]">
                <span>{selectedGroup.category}</span>
                <span aria-hidden="true" className="text-[#78716C]">·</span>
                <span className="text-[#78716C] tabular-nums">{selectedGroup.memberCount} सदस्य</span>
                {liveGroupReaders.length > 0 && (
                  <>
                    <span aria-hidden="true" className="text-[#78716C]">·</span>
                    <span className="text-[#1C1917] tabular-nums">
                      {liveGroupReaders.length} इस समय ऑनलाइन
                    </span>
                  </>
                )}
              </div>
              <h2 className="font-display-hi text-3xl text-[#1C1917]">{selectedGroup.name}</h2>
              <p className="font-prose-hi text-base text-[#57534E] leading-relaxed">
                {selectedGroup.description}
              </p>
            </div>
          </div>

          {/* Group Wall Composer + Posts */}
          <div className="max-w-3xl mx-auto space-y-6">
            {user ? (
              isGroupMember ? (
                <form
                  onSubmit={handleCreatePost}
                  className="bg-[#F5EFE4] border border-[#DDD3C2] rounded-2xl p-6 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-ui-hi font-medium text-[#57534E]">
                      समूह की दीवार पर कुछ लिखें
                    </span>
                    <div className="flex items-center gap-1.5">
                      {ALL_GROUP_POST_TYPES.map((pt) => (
                        <button
                          key={pt}
                          type="button"
                          onClick={() => setPostType(pt)}
                          className={`px-2.5 py-1 text-xs font-ui-hi rounded-md transition-colors whitespace-nowrap ${
                            postType === pt
                              ? 'bg-[#9A3412] text-[#FBF7F0]'
                              : 'bg-[#FBF7F0] text-[#57534E] border border-[#DDD3C2]'
                          }`}
                        >
                          {pt}
                        </button>
                      ))}
                    </div>
                  </div>

                  <textarea
                    rows={3}
                    value={postBody}
                    onChange={(e) => setPostBody(e.target.value)}
                    maxLength={1500}
                    placeholder="कोई ताज़ा शेर, पंक्ति, रचना पर चर्चा या साहित्यिक प्रश्न साझा करें…"
                    className="w-full px-3.5 py-2.5 text-sm font-ui-hi bg-[#FBF7F0] border border-[#DDD3C2] rounded-lg focus:outline-none focus:border-[#9A3412] resize-none"
                  />

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <select
                      value={attachedPoemId}
                      onChange={(e) => setAttachedPoemId(e.target.value)}
                      className="px-3 py-1.5 text-xs font-ui-hi bg-[#FBF7F0] border border-[#DDD3C2] rounded-lg focus:outline-none focus:border-[#9A3412] max-w-xs"
                    >
                      <option value="">कोई कविता संलग्न करें (वैकल्पिक)</option>
                      {poems.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.title} — {p.poetName}
                        </option>
                      ))}
                    </select>

                    <button
                      type="submit"
                      disabled={submittingPost}
                      className="inline-flex items-center gap-1.5 px-5 py-2 text-xs sm:text-sm font-ui-hi font-medium bg-[#9A3412] text-[#FBF7F0] rounded-lg hover:bg-[#7C2D12] disabled:opacity-50"
                    >
                      <Send className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{submittingPost ? 'भेजा जा रहा है…' : 'मंच पर साझा करें'}</span>
                    </button>
                  </div>

                  {postError && <p className="text-xs font-ui-hi text-[#9A3412]">{postError}</p>}
                </form>
              ) : (
                <div className="bg-[#F5EFE4] border border-[#DDD3C2] rounded-2xl p-6 text-center space-y-3">
                  <p className="text-sm font-ui-hi text-[#57534E]">
                    इस महफ़िल में शेर-ओ-शायरी, कविता और विचार साझा करने के लिए समूह से जुड़ें।
                  </p>
                  <button
                    type="button"
                    disabled={membershipBusy}
                    onClick={() => void handleToggleGroupMembership()}
                    className="px-5 py-2 text-xs sm:text-sm font-ui-hi font-medium bg-[#9A3412] text-[#FBF7F0] rounded-lg hover:bg-[#7C2D12]"
                  >
                    समूह से जुड़ें और लिखें
                  </button>
                </div>
              )
            ) : (
              <div className="bg-[#F5EFE4] border border-[#DDD3C2] rounded-2xl p-6 text-center space-y-3">
                <p className="text-sm font-ui-hi text-[#57534E]">
                  समूह में शामिल होने और पोस्ट करने के लिए अपने Google खाते से प्रवेश करें।
                </p>
                <button
                  type="button"
                  onClick={onSignIn}
                  className="px-5 py-2 text-xs sm:text-sm font-ui-hi font-medium bg-[#9A3412] text-[#FBF7F0] rounded-lg hover:bg-[#7C2D12]"
                >
                  प्रवेश करें
                </button>
              </div>
            )}

            {/* Posts List */}
            {groupPosts.length === 0 ? (
              <div className="py-12 text-center bg-[#F5EFE4] border border-[#DDD3C2] rounded-2xl">
                <p className="font-prose-hi text-lg text-[#57534E]">
                  इस समूह में अभी कोई पोस्ट नहीं है। पहला शेर या विचार साझा कर महफ़िल की शुरुआत करें।
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {groupPosts.map((post) => (
                  <GroupPostCard
                    key={post.id}
                    post={post}
                    groupId={selectedGroup.id}
                    isMember={isGroupMember}
                    user={user}
                    displayName={displayName}
                    poemsById={poemsById}
                    onOpenPoem={onOpenPoem}
                    onOpenPoetProfile={onOpenPoetProfile}
                    onDeletePost={(id) => deleteGroupPost(selectedGroup.id, id)}
                    onSignIn={onSignIn}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: WRITERS & READERS DIRECTORY */}
      {activeTab === 'poets' && (
        <div className="space-y-6">
          <div className="relative max-w-md">
            <Search
              className="w-4 h-4 text-[#78716C] absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={poetSearch}
              onChange={(e) => setPoetSearch(e.target.value)}
              placeholder="कवि का नाम, विधा या परिचय खोजें…"
              className="w-full pl-10 pr-4 py-2.5 text-sm font-ui-hi bg-[#F5EFE4] border border-[#DDD3C2] rounded-lg focus:outline-none focus:border-[#9A3412]"
            />
          </div>

          {directoryPoets.length === 0 ? (
            <div className="py-14 text-center bg-[#F5EFE4] border border-[#DDD3C2] rounded-2xl">
              <p className="font-prose-hi text-lg text-[#57534E]">
                अभी कोई समुदाय लेखक पंजीकृत नहीं मिला। Google से प्रवेश करने पर आपकी साहित्यकार प्रोफ़ाइल स्वतः यहाँ जुड़ जाएगी।
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {directoryPoets.map((poet) => {
                const isSelf = user?.uid === poet.uid;
                const isFollowing = followingUids.has(poet.uid);
                const poemCount = poems.filter((pm) => pm.authorUid === poet.uid).length;
                return (
                  <article
                    key={poet.uid}
                    className="bg-[#F5EFE4] border border-[#DDD3C2] rounded-2xl p-6 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => onOpenPoetProfile(poet.uid, poet.displayName)}
                          className="text-left"
                        >
                          <h3 className="font-display-hi text-2xl text-[#1C1917] hover:text-[#9A3412] transition-colors">
                            {poet.displayName}
                          </h3>
                        </button>
                        <span className="text-xs font-ui-hi text-[#9A3412] shrink-0">
                          {poet.favoriteForm}
                        </span>
                      </div>

                      <p className="font-prose-hi text-sm text-[#57534E] leading-relaxed line-clamp-3">
                        {poet.bio || 'हिंदी-उर्दू साहित्य और काव्य के संवेदनशील रचनाकार।'}
                      </p>
                    </div>

                    <div className="pt-4 border-t border-[#DDD3C2] flex items-center justify-between gap-3 text-xs font-ui-hi">
                      <span className="text-[#78716C] tabular-nums">
                        {poet.followersCount} पाठक · {poemCount} रचनाएँ
                      </span>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenPoetProfile(poet.uid, poet.displayName)}
                          className="px-3 py-1.5 border border-[#DDD3C2] bg-[#FBF7F0] text-[#1C1917] rounded-lg hover:bg-[#EFE6D6]"
                        >
                          प्रोफ़ाइल
                        </button>
                        {!isSelf && (
                          <button
                            type="button"
                            onClick={() => void onToggleFollow(poet)}
                            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg transition-colors ${
                              isFollowing
                                ? 'bg-[#EFE6D6] text-[#1C1917] border border-[#DDD3C2]'
                                : 'bg-[#9A3412] text-[#FBF7F0] hover:bg-[#7C2D12]'
                            }`}
                          >
                            {isFollowing ? (
                              <>
                                <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>जुड़े हुए</span>
                              </>
                            ) : (
                              <>
                                <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>जुड़ें</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
