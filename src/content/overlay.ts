import type { Reason } from '../shared/reason';
import type { BlockerState } from '../shared/types';
import { createBlankCover } from './blank-cover';
import { createChannelOverlay } from './channel-overlay';
import type { ChannelOverlayInfo, Feedback } from './overlay-actions';
import type { PlaybackGuard } from './playback';

export interface OverlayFeedback extends Feedback {
  requestBlank(blanked: boolean, reason?: Reason): void;
  clearChannel(): void;
  showChannel(info: ChannelOverlayInfo): void;
}

// The cover and overlay need `feedback.clear` for their remove buttons, while
// feedback needs both to clear them; the consts close over each other, which is
// safe because clear only runs after both are initialized.
export function createOverlayFeedback(
  guard: PlaybackGuard,
  onState?: (state: BlockerState) => void,
): OverlayFeedback {
  const feedback: Feedback = {
    clear() {
      blank.clear();
      overlay.clear();
    },
    apply(state) {
      onState?.(state);
    },
  };

  const blank = createBlankCover({ guard, feedback });
  const overlay = createChannelOverlay({ guard, feedback });

  return {
    clear: feedback.clear,
    apply: feedback.apply,
    requestBlank: (blanked, reason) => blank.set(blanked, reason),
    clearChannel: () => overlay.clear(),
    showChannel: (info) => overlay.show(info),
  };
}
