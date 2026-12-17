import { t } from '../shared/i18n';
import { parseBlockInput, resolveVideoTitle } from '../shared/resolve';
import { addVideo as addVideoRule, findVideo } from '../shared/rules';
import type { VideoEntry } from '../shared/types';
import { byId } from '../shared/ui';
import { setStatus } from './dom';
import { createEntityPanel, removeLabelFor } from './entity-table';
import { applyVideoIdEdit } from './lookup';
import { createTableSorter, type SortColumns } from './sort';
import { getDraft, setDirty } from './state';

function videoValue(video: VideoEntry, key: string): string {
  return key === 'title' ? video.title : video.id;
}

const VIDEO_COLUMNS: SortColumns = [
  ['id', 0],
  ['title', 1],
];

const sorter = createTableSorter<VideoEntry>('id', VIDEO_COLUMNS, videoValue);

const panel = createEntityPanel<VideoEntry>({
  bodyId: 'video-rows',
  addId: 'video-add',
  idLabel: t('thVideoId'),
  fields: (video) => [video.id, video.title],
  items: () => getDraft().rules.videos,
  idOf: (video) => video.id,
  editId: applyVideoIdEdit,
  columns: [(video) => video.title || (video.lookupFailed ? t('notFound') : '—')],
  removeLabel: (video) => removeLabelFor(video.id || video.title),
  remove: (video) => {
    const videos = getDraft().rules.videos;
    const draftIndex = videos.indexOf(video);
    if (draftIndex !== -1) videos.splice(draftIndex, 1);
  },
  sort: sorter.sort,
});

export function wireVideoSort(onSort: () => void): void {
  sorter.wire('video-rows', onSort);
}

export function setVideoFilter(value: string): void {
  panel.setFilter(value);
}

export function renderVideos(force = false): void {
  panel.render(force);
}

export async function addVideo(): Promise<void> {
  const draft = getDraft();
  const input = byId<HTMLInputElement>('video-add');
  const parsed = parseBlockInput(input.value, 'video');
  if (parsed?.kind !== 'video') {
    setStatus('video-status', t('videosPasteInvalid'), false);
    return;
  }

  const entry: VideoEntry = { id: parsed.videoId, title: '' };
  if (!addVideoRule(draft.rules, entry)) {
    setStatus('video-status', t('videosAlready'), false);
    return;
  }

  input.value = '';
  setDirty(true);
  setStatus('video-status', t('videosLooking'), true);

  const id = entry.id;
  try {
    const title = await resolveVideoTitle(id);
    const video = findVideo(getDraft().rules, id);
    if (!video) {
      setStatus('video-status', '', true);
      return;
    }
    if (title) {
      video.title = title;
      delete video.lookupFailed;
    } else {
      video.lookupFailed = true;
    }
    renderVideos();
    setDirty(true);
    setStatus('video-status', video.title ? t('addedNamed', video.title) : t('videosAdded'), true);
  } catch {
    renderVideos();
    setStatus('video-status', t('videosFetchFailed'), false);
  }
}
