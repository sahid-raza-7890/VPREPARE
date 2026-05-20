import { supabaseAdmin } from '../lib/supabase.mjs';

/**
 * Handles the completion of a flashcard review session.
 * Updates the review_stage and schedules the next review date based on the 1-3-7 day staircase.
 * 
 * @param {string} reviewId - The UUID of the review record in user_reviews table.
 * @returns {Promise<object>} - The updated review record.
 */
export async function handleReviewCompletion(reviewId) {
  try {
    // 1. Fetch current review state
    const { data: review, error: fetchError } = await supabaseAdmin
      .from('user_reviews')
      .select('review_stage, is_mastered')
      .eq('id', reviewId)
      .single();

    if (fetchError || !review) {
      throw new Error(`Review record not found: ${fetchError?.message}`);
    }

    if (review.is_mastered) {
      return review; // Already mastered, no further action needed
    }

    let nextStage = review.review_stage + 1;
    let daysToAdd = 0;
    let isMastered = false;

    // 2. Implement the 1-3-7 Staircase Logic
    switch (review.review_stage) {
      case 0:
        daysToAdd = 1; // Stage 0 -> Stage 1: Review in 1 day
        break;
      case 1:
        daysToAdd = 3; // Stage 1 -> Stage 2: Review in 3 days
        break;
      case 2:
        daysToAdd = 7; // Stage 2 -> Stage 3: Review in 7 days
        break;
      case 3:
        isMastered = true; // Stage 3 passed: Mastered
        break;
      default:
        isMastered = true; // Safety fallback
        break;
    }

    // 3. Calculate next review date
    let nextReviewDate = null;
    if (!isMastered) {
      const now = new Date();
      now.setDate(now.getDate() + daysToAdd);
      nextReviewDate = now.toISOString();
    }

    // 4. Update the database
    const { data: updatedReview, error: updateError } = await supabaseAdmin
      .from('user_reviews')
      .update({
        review_stage: nextStage,
        next_review_date: nextReviewDate,
        is_mastered: isMastered,
        updated_at: new Date().toISOString()
      })
      .eq('id', reviewId)
      .select()
      .single();

    if (updateError) {
      throw new Error(`Failed to update review record: ${updateError.message}`);
    }

    console.log(`✅ Review ${reviewId} updated: Stage ${review.review_stage} -> ${nextStage}, Mastered: ${isMastered}`);
    return updatedReview;

  } catch (error) {
    console.error('Error in handleReviewCompletion:', error);
    throw error;
  }
}
