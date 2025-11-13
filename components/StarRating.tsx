import React, { useState } from 'react';
import StarIcon from './icons/StarIcon';

interface StarRatingProps {
  messageId: string;
  rating?: number;
  onRate: (rating: number) => void;
}

const StarRating: React.FC<StarRatingProps> = ({ rating, onRate }) => {
  const [hoverRating, setHoverRating] = useState(0);
  const isRated = rating !== undefined && rating > 0;

  const handleRate = (rateValue: number) => {
    if (!isRated) {
      onRate(rateValue);
    }
  };

  return (
    <div className="flex items-center gap-1">
      <span className="text-xs text-gray-500 mr-2">{isRated ? 'Thanks for your feedback!' : 'Rate this response:'}</span>
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          onClick={() => handleRate(star)}
          onMouseEnter={() => !isRated && setHoverRating(star)}
          onMouseLeave={() => !isRated && setHoverRating(0)}
          disabled={isRated}
          className={`transition-transform duration-150 ${!isRated ? 'hover:scale-125 cursor-pointer' : 'cursor-default'}`}
          aria-label={`Rate ${star} star${star > 1 ? 's' : ''}`}
        >
          <StarIcon filled={star <= (hoverRating || rating || 0)} />
        </button>
      ))}
    </div>
  );
};

export default StarRating;
