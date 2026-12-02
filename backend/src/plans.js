export const PLANS = Object.freeze({
  free: {
    id: 'free',
    name: 'Starter',
    amount: 0,
    currency: 'INR',
    credits: 5,
    description: 'Explore the builder and ship your first ideas.',
    features: ['5 AI generations', 'Live responsive preview', 'Code editing', 'ZIP export'],
  },
  pro: {
    id: 'pro',
    name: 'Pro Pack',
    amount: 79_900,
    currency: 'INR',
    credits: 100,
    description: 'A focused credit pack for freelancers and builders.',
    features: ['100 AI generations', 'Unlimited saved projects', 'Priority generation', 'Commercial exports'],
  },
  studio: {
    id: 'studio',
    name: 'Studio Pack',
    amount: 149_900,
    currency: 'INR',
    credits: 300,
    description: 'More runway for teams, portfolios, and client work.',
    features: ['300 AI generations', 'Everything in Pro', 'Best value per build', 'Early feature access'],
  },
});

export const publicPlans = () => Object.values(PLANS).map(({ amount, ...plan }) => ({
  ...plan,
  amount,
  displayPrice: amount === 0 ? 'Free' : `₹${(amount / 100).toLocaleString('en-IN')}`,
}));

