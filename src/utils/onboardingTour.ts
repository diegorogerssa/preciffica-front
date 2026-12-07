export const TOUR_START_EVENT = 'preciffica:start-onboarding';

export function startOnboardingTour() {
    window.dispatchEvent(new CustomEvent(TOUR_START_EVENT));
}
