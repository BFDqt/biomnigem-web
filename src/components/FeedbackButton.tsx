import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';

interface FeedbackButtonProps {
  className?: string;
}

// Mock reviews data
const mockReviews = {
  en: [
    { name: '哈基仙贝', rating: 4, comment: 'bioblock的设计非常好，像copilot一样优雅！使DNA之类的序列输入变得非常方便', date: '2 days ago' },
    { name: 'Anonymous', rating: 5, comment: 'The streaming responses are smooth.', date: '3 days ago' },
    { name: 'Maria Garcia', rating: 4., comment: 'Great interface, very intuitive. Would love more customization options.', date: '2 days ago' },
    { name: '蒋', rating: 3, comment: '中文翻译不是很完全', date: '3 weeks ago' },
    { name: '@klsjdf', rating: 3, comment: 'too bright. add a dark mode plz', date: '1 days ago' },
  ],
  zh: [
    { name: '哈基仙贝', rating: 4, comment: 'bioblock的设计非常好，像copilot一样优雅！使DNA之类的序列输入变得非常方便', date: '2 天前' },
    { name: 'Anonymous', rating: 5, comment: 'The streaming responses are smooth.', date: '3 天前' },
    { name: 'Maria Garcia', rating: 4., comment: 'Great interface, very intuitive. Would love more customization options.', date: '2 天前' },
    { name: '蒋', rating: 3, comment: '中文翻译不是很完全', date: '3 天前' },
    { name: '@klsjdf', rating: 3, comment: 'too bright. add a dark mode plz', date: '1 天前' },
  ],
};

const FeedbackButton: React.FC<FeedbackButtonProps> = ({ className = '' }) => {
  const { t, i18n } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [feedbackType, setFeedbackType] = useState<'bug' | 'feature' | 'other'>('bug');
  const [feedbackText, setFeedbackText] = useState('');
  const [email, setEmail] = useState('');
  const [rating, setRating] = useState(0);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const currentReviews = mockReviews[i18n.language as 'en' | 'zh'] || mockReviews.en;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!feedbackText.trim()) {
      return;
    }

    setIsSubmitting(true);

    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Log to console (since no backend)
    console.log('Feedback submitted:', {
      type: feedbackType,
      text: feedbackText,
      email: email || 'anonymous',
      rating: rating,
      timestamp: new Date().toISOString(),
    });

    setIsSubmitting(false);
    setIsSubmitted(true);

    // Reset after showing thank you page
    // Don't auto-close, let user close manually
  };

  const handleClose = () => {
    setIsOpen(false);
    setIsSubmitted(false);
    // Reset form
    setTimeout(() => {
      setFeedbackText('');
      setEmail('');
      setRating(0);
      setFeedbackType('bug');
    }, 300);
  };

  const renderStars = (count: number, size: 'sm' | 'md' = 'sm') => {
    const sizeClass = size === 'sm' ? 'text-sm' : 'text-lg';
    return (
      <div className="flex items-center gap-0.5">
        {[...Array(5)].map((_, i) => (
          <span key={i} className={`${sizeClass} ${i < count ? 'text-yellow-400' : 'text-gray-300'}`}>
            ★
          </span>
        ))}
      </div>
    );
  };

  return (
    <>
      {/* Feedback Button */}
      <button
        onClick={() => setIsOpen(true)}
        className={`
          fixed bottom-6 right-6 z-50
          bg-gray-800 hover:bg-gray-900 text-white
          px-4 py-3 rounded-full shadow-lg
          transition-all duration-200 hover:scale-105
          flex items-center gap-2
          ${className}
        `}
        aria-label={t('feedback.button')}
        title={t('feedback.button')}
      >
        <span className="text-lg">💬</span>
        <span className="font-medium hidden sm:inline">{t('feedback.button')}</span>
      </button>

      {/* Feedback Modal */}
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
          onClick={handleClose}
        >
          <div
            className="bg-white rounded-lg shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="bg-gray-800 text-white px-6 py-4 flex items-center justify-between flex-shrink-0">
              <div className="flex items-center gap-2">
                <span className="text-2xl">💬</span>
                <h2 className="text-xl font-semibold">{t('feedback.title')}</h2>
              </div>
              <button
                onClick={handleClose}
                className="text-white/80 hover:text-white transition-colors"
                aria-label={t('accessibility.close')}
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Content - Scrollable */}
            <div className="overflow-y-auto flex-1">
              {isSubmitted ? (
                /* Thank You Page with Reviews */
                <div className="p-6">
                  {/* Success Message */}
                  <div className="text-center mb-8">
                    <div className="text-6xl mb-4">✅</div>
                    <h3 className="text-2xl font-semibold text-gray-800 mb-2">
                      {t('feedback.success')}
                    </h3>
                    <p className="text-gray-600">
                      {t('feedback.successMessage')}
                    </p>
                  </div>

                  {/* Overall Rating Summary */}
                  <div className="bg-gray-50 rounded-lg p-6 mb-6">
                    <h4 className="text-lg font-semibold text-gray-800 mb-4">
                      {t('feedback.overallRating')}
                    </h4>
                    <div className="flex items-center gap-6 mb-4">
                      <div className="text-center">
                        <div className="text-5xl font-bold text-gray-800">3.8</div>
                        <div className="flex items-center justify-center mt-2">
                          {renderStars(4, 'md')}
                        </div>
                        <div className="text-sm text-gray-500 mt-1">34 {t('feedback.reviews')}</div>
                      </div>
                      <div className="flex-1">
                        {[5, 4, 3, 2, 1].map((star) => (
                          <div key={star} className="flex items-center gap-2 mb-1">
                            <span className="text-sm text-gray-600 w-3">{star}</span>
                            <span className="text-yellow-400 text-xs">★</span>
                            <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-yellow-400"
                                style={{ 
                                  width: `${star === 5 ? 38 : star === 4 ? 32 : star === 3 ? 18 : star === 2 ? 6 : 6}%` 
                                }}
                              />
                            </div>
                            <span className="text-xs text-gray-500 w-8 text-right">
                              {star === 5 ? '38%' : star === 4 ? '32%' : star === 3 ? '18%' : star === 2 ? '6%' : '6%'}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* User Reviews */}
                  <div>
                    <h4 className="text-lg font-semibold text-gray-800 mb-4">
                      {t('feedback.recentReviews')}
                    </h4>
                    <div className="space-y-4">
                      {currentReviews.map((review, index) => (
                        <div key={index} className="border-b border-gray-200 pb-4 last:border-b-0">
                          <div className="flex items-start justify-between mb-2">
                            <div>
                              <div className="font-semibold text-gray-800">{review.name}</div>
                              <div className="flex items-center gap-2 mt-1">
                                {renderStars(review.rating)}
                                <span className="text-xs text-gray-500">{review.date}</span>
                              </div>
                            </div>
                          </div>
                          <p className="text-gray-700 text-sm leading-relaxed">{review.comment}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Close Button */}
                  <div className="mt-6 text-center">
                    <button
                      onClick={handleClose}
                      className="px-6 py-2 bg-gray-800 text-white rounded-lg hover:bg-gray-900 transition-colors"
                    >
                      {t('accessibility.close')}
                    </button>
                  </div>
                </div>
              ) : (
                /* Feedback Form */
                <form onSubmit={handleSubmit} className="p-6">
                  {/* Feedback Type */}
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      {t('feedback.type')}
                    </label>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setFeedbackType('bug')}
                        className={`
                          flex-1 px-4 py-2 rounded-lg border-2 transition-colors
                          ${feedbackType === 'bug'
                            ? 'border-gray-800 bg-gray-100 text-gray-800'
                            : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300'
                          }
                        `}
                      >
                        🐛 {t('feedback.typeBug')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setFeedbackType('feature')}
                        className={`
                          flex-1 px-4 py-2 rounded-lg border-2 transition-colors
                          ${feedbackType === 'feature'
                            ? 'border-gray-800 bg-gray-100 text-gray-800'
                            : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300'
                          }
                        `}
                      >
                        ✨ {t('feedback.typeFeature')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setFeedbackType('other')}
                        className={`
                          flex-1 px-4 py-2 rounded-lg border-2 transition-colors
                          ${feedbackType === 'other'
                            ? 'border-gray-800 bg-gray-100 text-gray-800'
                            : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300'
                          }
                        `}
                      >
                        💡 {t('feedback.typeOther')}
                      </button>
                    </div>
                  </div>

                  {/* Rating */}
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      {t('feedback.rating')}
                    </label>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setRating(star)}
                          onMouseEnter={() => setHoveredRating(star)}
                          onMouseLeave={() => setHoveredRating(0)}
                          className="text-3xl transition-transform hover:scale-110 focus:outline-none"
                          aria-label={`${t('feedback.rating')} ${star} ${t('feedback.stars')}`}
                        >
                          <span
                            className={
                              star <= (hoveredRating || rating)
                                ? 'text-yellow-400'
                                : 'text-gray-300'
                            }
                          >
                            ★
                          </span>
                        </button>
                      ))}
                      {rating > 0 && (
                        <span className="ml-2 text-sm text-gray-600">
                          {rating} / 5 {t('feedback.stars')}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Feedback Text */}
                  <div className="mb-4">
                    <label htmlFor="feedback-text" className="block text-sm font-medium text-gray-700 mb-2">
                      {t('feedback.message')}
                    </label>
                    <textarea
                      id="feedback-text"
                      value={feedbackText}
                      onChange={(e) => setFeedbackText(e.target.value)}
                      placeholder={t('feedback.placeholder')}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-800 focus:border-transparent resize-none"
                      rows={5}
                      required
                    />
                  </div>

                  {/* Email (optional) */}
                  <div className="mb-6">
                    <label htmlFor="feedback-email" className="block text-sm font-medium text-gray-700 mb-2">
                      {t('feedback.email')} <span className="text-gray-400">({t('feedback.optional')})</span>
                    </label>
                    <input
                      id="feedback-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="your@email.com"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-800 focus:border-transparent"
                    />
                  </div>

                  {/* Actions */}
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={handleClose}
                      className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                      disabled={isSubmitting}
                    >
                      {t('feedback.cancel')}
                    </button>
                    <button
                      type="submit"
                      className="flex-1 px-4 py-2 bg-gray-800 text-white rounded-lg hover:bg-gray-900 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      disabled={isSubmitting || !feedbackText.trim()}
                    >
                      {isSubmitting ? (
                        <span className="flex items-center justify-center gap-2">
                          <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                          </svg>
                          {t('feedback.submitting')}
                        </span>
                      ) : (
                        t('feedback.submit')
                      )}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default FeedbackButton;
