import type { AreaKey } from '../shared/areas';
import { type MessageKey, t } from '../shared/i18n';

export interface AreaCopy {
  title: string;
  sub: string;
}

function areaCopy(title: MessageKey, sub: MessageKey): AreaCopy {
  return { title: t(title), sub: t(sub) };
}

export const AREA_COPY: Record<AreaKey, AreaCopy> = {
  homePage: areaCopy('areaHomePageTitle', 'areaHomePageSub'),
  trendingPage: areaCopy('areaTrendingPageTitle', 'areaTrendingPageSub'),
  explorePage: areaCopy('areaExplorePageTitle', 'areaExplorePageSub'),
  subscriptionsPage: areaCopy('areaSubscriptionsPageTitle', 'areaSubscriptionsPageSub'),
  shortsPage: areaCopy('areaShortsPageTitle', 'areaShortsPageSub'),
  shortsShelf: areaCopy('areaShortsShelfTitle', 'areaShortsShelfSub'),
  mixPlaylists: areaCopy('areaMixPlaylistsTitle', 'areaMixPlaylistsSub'),
  commentsSection: areaCopy('areaCommentsSectionTitle', 'areaCommentsSectionSub'),
  liveChat: areaCopy('areaLiveChatTitle', 'areaLiveChatSub'),
  liveStreams: areaCopy('areaLiveStreamsTitle', 'areaLiveStreamsSub'),
  relatedVideos: areaCopy('areaRelatedVideosTitle', 'areaRelatedVideosSub'),
  promoSections: areaCopy('areaPromoSectionsTitle', 'areaPromoSectionsSub'),
  paidVideos: areaCopy('areaPaidVideosTitle', 'areaPaidVideosSub'),
};
