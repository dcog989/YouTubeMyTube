import type { AreaKey } from './areas';
import { type MessageKey, t } from './i18n';
import type { Reason, ReasonKind } from './reason';
import { normalizeHandle } from './url';

const AREA_LABEL_KEYS: Record<AreaKey, MessageKey> = {
  homePage: 'areaHomePageTitle',
  trendingPage: 'areaTrendingPageTitle',
  explorePage: 'areaExplorePageTitle',
  subscriptionsPage: 'areaSubscriptionsPageTitle',
  shortsPage: 'areaShortsPageTitle',
  shortsShelf: 'areaShortsShelfTitle',
  mixPlaylists: 'areaMixPlaylistsTitle',
  commentsSection: 'areaCommentsSectionTitle',
  liveChat: 'areaLiveChatTitle',
  relatedVideos: 'areaRelatedVideosTitle',
  promoSections: 'areaPromoSectionsTitle',
  paidVideos: 'areaPaidVideosTitle',
};

const LABELS: Partial<Record<ReasonKind, MessageKey>> = {
  video: 'reasonVideoBlocked',
  channel: 'reasonChannelBlocked',
  handle: 'reasonChannelBlocked',
  channelName: 'reasonChannelBlocked',
  channelNameRule: 'reasonChannelBlocked',
  area: 'reasonAreaBlocked',
  mix: 'reasonMixBlocked',
};

type Detail = { key: MessageKey; substitute: (value: string) => string | undefined };

const DETAILS: Record<ReasonKind, Detail> = {
  video: { key: 'reasonDetailVideoId', substitute: (value) => value },
  channel: { key: 'reasonDetailChannelId', substitute: (value) => value },
  handle: { key: 'reasonDetailHandle', substitute: (value) => normalizeHandle(value) || undefined },
  title: { key: 'reasonDetailTitle', substitute: (value) => value },
  channelName: {
    key: 'reasonDetailChannelName',
    substitute: (value) => value,
  },
  channelNameRule: {
    key: 'reasonDetailChannelName',
    substitute: (value) => value,
  },
  comment: { key: 'reasonDetailComment', substitute: (value) => value },
  area: { key: 'reasonDetailArea', substitute: (value) => value },
  mix: { key: 'reasonDetailMix', substitute: () => undefined },
};

const EMPTY_DETAILS: Partial<Record<ReasonKind, MessageKey>> = {
  handle: 'reasonDetailHandleEmpty',
  title: 'reasonDetailTitleEmpty',
  channelName: 'reasonDetailChannelNameEmpty',
  comment: 'reasonDetailCommentEmpty',
};

export function reasonLabel(reason: Reason | null, fallback: string): string {
  if (!reason) return fallback;
  const key = LABELS[reason.kind];
  return key ? t(key) : fallback;
}

export function reasonDetail(reason: Reason): string {
  if (reason.kind === 'area') {
    // `value` is an AreaKey; show its title instead of the raw key.
    const label = Object.hasOwn(AREA_LABEL_KEYS, reason.value)
      ? AREA_LABEL_KEYS[reason.value as AreaKey]
      : undefined;
    if (label) return t('reasonDetailArea', t(label));
  }
  const detail = DETAILS[reason.kind];
  const substituted = detail.substitute(reason.value);
  if (substituted) return t(detail.key, substituted);
  const empty = EMPTY_DETAILS[reason.kind];
  return empty ? t(empty) : t(detail.key);
}
