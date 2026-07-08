/**
 * @component ReviewForm
 * @description Star-rating review form for products.
 * Features: 5-star clickable rating, text review, submit to API.
 */

import { useState } from 'react';
import './ReviewForm.css';
import { reviewAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

function ReviewForm({ productId, onReviewAdded, onClose }) {
  const { isAuthenticated } = useAuth();
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) { toast.error('Please sign in to leave a review'); return; }
    if (rating === 0) { toast.error('Please select a star rating'); return; }
    if (comment.trim().length < 10) { toast.error('Review must be at least 10 characters'); return; }

    setIsSubmitting(true);
    try {
      await reviewAPI.create(productId, { rating, comment: comment.trim() });
      toast.success('Review submitted! 🎉');
      onReviewAdded && onReviewAdded();
      onClose && onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit review');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="review-form-container">
      <h3 className="review-form-title">Write a Review</h3>
      <form onSubmit={handleSubmit}>
        {/* Star Rating */}
        <div className="review-stars-input">
          <label>Your Rating</label>
          <div className="stars-row">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                className={`star-btn ${star <= (hoverRating || rating) ? 'filled' : ''}`}
                onClick={() => setRating(star)}
                onMouseEnter={() => setHoverRating(star)}
                onMouseLeave={() => setHoverRating(0)}
              >
                ★
              </button>
            ))}
            <span className="rating-text">
              {rating > 0 ? ['', 'Poor', 'Fair', 'Good', 'Very Good', 'Excellent'][rating] : 'Select'}
            </span>
          </div>
        </div>

        {/* Review Text */}
        <div className="review-text-input">
          <label htmlFor="review-comment">Your Review</label>
          <textarea
            id="review-comment"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Share your experience with this product..."
            rows={4}
            maxLength={500}
          />
          <span className="char-count">{comment.length}/500</span>
        </div>

        {/* Actions */}
        <div className="review-form-actions">
          {onClose && (
            <button type="button" className="review-cancel-btn" onClick={onClose}>Cancel</button>
          )}
          <button type="submit" className="review-submit-btn" disabled={isSubmitting || rating === 0}>
            {isSubmitting ? 'Submitting...' : 'Submit Review'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default ReviewForm;
