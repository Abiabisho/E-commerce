// ======================== ONBOARDING WIZARD ========================
// Shows once for new users. They can skip or complete it.
// Saves preferences to the backend so they won't be asked again.
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import './OnboardingWizard.css';

const STEPS = [
  {
    id: 'welcome',
    title: 'Welcome to Merkato Store! 🎉',
    subtitle: 'Let\'s personalize your experience in just a few steps.',
    icon: '🏪',
  },
  {
    id: 'interests',
    title: 'What are you interested in?',
    subtitle: 'Select categories you love. We\'ll show you relevant products.',
    icon: '🎯',
    options: [
      { value: 'electronics', label: '💻 Electronics', emoji: '💻' },
      { value: 'clothing', label: '👕 Fashion', emoji: '👕' },
      { value: 'home', label: '🏠 Home & Living', emoji: '🏠' },
      { value: 'food', label: '☕ Food & Beverage', emoji: '☕' },
      { value: 'beauty', label: '💄 Beauty & Health', emoji: '💄' },
      { value: 'sports', label: '⚽ Sports', emoji: '⚽' },
    ],
    multiSelect: true,
  },
  {
    id: 'location',
    title: 'Where are you located?',
    subtitle: 'We\'ll show sellers and products near you.',
    icon: '📍',
    type: 'location',
  },
  {
    id: 'notifications',
    title: 'Stay in the loop!',
    subtitle: 'Get notified about deals, new arrivals, and order updates.',
    icon: '🔔',
    options: [
      { value: 'deals', label: '🏷️ Deals & Discounts' },
      { value: 'orders', label: '📦 Order Updates' },
      { value: 'newArrivals', label: '✨ New Arrivals' },
      { value: 'chat', label: '💬 Chat Messages' },
    ],
    multiSelect: true,
  },
  {
    id: 'complete',
    title: 'You\'re all set! 🚀',
    subtitle: 'Your personalized shopping experience is ready.',
    icon: '✅',
  },
];

export default function OnboardingWizard({ onComplete }) {
  const { completeWizard } = useAuth();
  const [currentStep, setCurrentStep] = useState(0);
  const [wizardData, setWizardData] = useState({
    interests: [],
    location: '',
    city: '',
    notifications: ['orders'],
  });
  const [saving, setSaving] = useState(false);

  const step = STEPS[currentStep];
  const isFirst = currentStep === 0;
  const isLast = currentStep === STEPS.length - 1;
  const progress = ((currentStep + 1) / STEPS.length) * 100;

  const handleOptionToggle = (field, value) => {
    setWizardData(prev => {
      const arr = prev[field] || [];
      const updated = arr.includes(value) ? arr.filter(v => v !== value) : [...arr, value];
      return { ...prev, [field]: updated };
    });
  };

  const handleNext = async () => {
    if (isLast) {
      setSaving(true);
      await completeWizard(wizardData);
      setSaving(false);
      onComplete?.();
    } else {
      setCurrentStep(prev => prev + 1);
    }
  };

  const handleSkip = async () => {
    setSaving(true);
    await completeWizard({ ...wizardData, skipped: true });
    setSaving(false);
    onComplete?.();
  };

  return (
    <div className="wizard-overlay">
      <div className="wizard-card">
        {/* Progress bar */}
        <div className="wizard-progress">
          <div className="wizard-progress-fill" style={{ width: `${progress}%` }} />
        </div>

        {/* Step counter */}
        <div className="wizard-step-count">
          Step {currentStep + 1} of {STEPS.length}
        </div>

        {/* Content */}
        <div className="wizard-body" key={step.id}>
          <div className="wizard-icon">{step.icon}</div>
          <h2 className="wizard-title">{step.title}</h2>
          <p className="wizard-subtitle">{step.subtitle}</p>

          {/* Multi-select options */}
          {step.options && (
            <div className="wizard-options">
              {step.options.map(opt => {
                const field = step.id === 'interests' ? 'interests' : 'notifications';
                const isSelected = (wizardData[field] || []).includes(opt.value);
                return (
                  <button
                    key={opt.value}
                    className={`wizard-option ${isSelected ? 'selected' : ''}`}
                    onClick={() => handleOptionToggle(field, opt.value)}
                  >
                    <span>{opt.label}</span>
                    {isSelected && <span className="check-mark">✓</span>}
                  </button>
                );
              })}
            </div>
          )}

          {/* Location input */}
          {step.type === 'location' && (
            <div className="wizard-location">
              <div className="wizard-input-group">
                <label>City</label>
                <select
                  value={wizardData.city}
                  onChange={(e) => setWizardData(prev => ({ ...prev, city: e.target.value }))}
                >
                  <option value="">Select your city</option>
                  <option value="Addis Ababa">Addis Ababa</option>
                  <option value="Dire Dawa">Dire Dawa</option>
                  <option value="Bahir Dar">Bahir Dar</option>
                  <option value="Hawassa">Hawassa</option>
                  <option value="Mekelle">Mekelle</option>
                  <option value="Adama">Adama</option>
                  <option value="Gondar">Gondar</option>
                  <option value="Jimma">Jimma</option>
                  <option value="Harar">Harar</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div className="wizard-input-group">
                <label>Address (optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Bole, near Edna Mall"
                  value={wizardData.location}
                  onChange={(e) => setWizardData(prev => ({ ...prev, location: e.target.value }))}
                />
              </div>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="wizard-actions">
          {!isFirst && !isLast && (
            <button className="wizard-btn secondary" onClick={() => setCurrentStep(prev => prev - 1)}>
              Back
            </button>
          )}
          {!isLast && (
            <button className="wizard-btn ghost" onClick={handleSkip}>
              Skip
            </button>
          )}
          <button className="wizard-btn primary" onClick={handleNext} disabled={saving}>
            {saving ? 'Saving...' : isLast ? 'Start Shopping 🛒' : 'Next →'}
          </button>
        </div>

        {/* Step dots */}
        <div className="wizard-dots">
          {STEPS.map((_, i) => (
            <span key={i} className={`dot ${i === currentStep ? 'active' : ''} ${i < currentStep ? 'done' : ''}`} />
          ))}
        </div>
      </div>
    </div>
  );
}
