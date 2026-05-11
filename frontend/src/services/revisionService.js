import { supabase } from '../lib/supabase';

/**
 * revisionService
 * Logic for fetching, categorizing, and scheduling a student's Spaced Repetition tasks.
 */

/**
 * Fetches and categorizes all revisions for a specific user.
 * @param {string} userId - The Supabase user UUID.
 */
export const fetchUserRevisions = async (userId) => {
  try {
    // 1. Fetch raw revision data
    const { data: revisions, error: revError } = await supabase
      .from('revisions')
      .select(`
        *,
        units (
          title,
          layer_5_exam_kit,
          layer_6_master_question_bank
        )
      `)
      .eq('user_id', userId);

    if (revError) throw revError;

    // 2. Fetch earned master badges
    const { data: badges, error: badgeError } = await supabase
      .from('master_badges')
      .eq('user_id', userId);

    if (badgeError) throw badgeError;

    // 3. Initialize Categorized Structure
    const result = {
      day1: { pending: [], locked: [] },
      day3: { pending: [], locked: [] },
      day7: { pending: [], locked: [] },
      mastered: []
    };

    const now = new Date();

    // 4. Sorting & Categorization Algorithm
    revisions.forEach((rev) => {
      // Common transformations
      const revisionData = {
        id: rev.id,
        title: rev.units?.title || 'Unknown Unit',
        points: rev.day7_passed ? 150 : (rev.day3_passed ? 80 : 50),
        masterBank: rev.units?.layer_6_master_question_bank,
        examKit: rev.units?.layer_5_exam_kit,
        lockedUntil: rev.locked_until ? new Date(rev.locked_until) : null,
        isCooldown: rev.locked_until && new Date(rev.locked_until) > now
      };

      // Attachment for penalty box UI
      if (revisionData.isCooldown) {
        revisionData.cooldownRemaining = Math.max(0, Math.floor((revisionData.lockedUntil - now) / 1000));
      }

      // Logic Check: Mastered
      if (rev.master_badge_earned) {
        const badge = badges.find(b => b.revision_id === rev.id) || {};
        result.mastered.push({
          ...revisionData,
          badgeCode: badge.badge_code || 'VPR-SYNC-OK',
          earnedAt: badge.earned_at
        });
        return; // Already mastered, don't show in active tabs
      }

      // Logic Check: Day 1
      if (!rev.day1_passed) {
        result.day1.pending.push({ ...revisionData, dayLevel: 1 });
      } else if (rev.day1_passed && (!rev.day3_unlocks_at || new Date(rev.day3_unlocks_at) > now)) {
        result.day1.locked.push({ 
          ...revisionData, 
          unlockTime: rev.day3_unlocks_at ? formatDistance(new Date(rev.day3_unlocks_at), now) : 'Pending Sync' 
        });
      }

      // Logic Check: Day 3
      if (rev.day1_passed && !rev.day3_passed) {
        const canUnlock = rev.day3_unlocks_at && new Date(rev.day3_unlocks_at) <= now;
        if (canUnlock) {
          result.day3.pending.push({ ...revisionData, dayLevel: 3 });
        } else {
          result.day3.locked.push({ 
            ...revisionData, 
            unlockTime: rev.day3_unlocks_at ? formatDistance(new Date(rev.day3_unlocks_at), now) : 'Day 1 Complete' 
          });
        }
      }

      // Logic Check: Day 7
      if (rev.day3_passed && !rev.day7_passed) {
        const canUnlock = rev.day7_unlocks_at && new Date(rev.day7_unlocks_at) <= now;
        if (canUnlock) {
          result.day7.pending.push({ ...revisionData, dayLevel: 7 });
        } else {
          result.day7.locked.push({ 
            ...revisionData, 
            unlockTime: rev.day7_unlocks_at ? formatDistance(new Date(rev.day7_unlocks_at), now) : 'Day 3 Complete' 
          });
        }
      }
    });

    return result;
  } catch (err) {
    console.error("[SERVICE] Revision Fetch Failed:", err.message);
    throw err;
  }
};

/**
 * Helper to format countdown text (e.g., "14h 20m")
 */
function formatDistance(future, now) {
  const diff = future - now;
  if (diff <= 0) return "Ready";
  
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${mins}m`;
}
