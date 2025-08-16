const config = {
  // API Configuration
  api: {
    baseURL: process.env.REACT_APP_API_URL || '/api',
    timeout: 30000, // 30 seconds
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
  },

  // App Settings
  app: {
    env: process.env.REACT_APP_ENV || 'development',
    isProduction: process.env.REACT_APP_ENV === 'production',
    isDevelopment: process.env.NODE_ENV === 'development',
    name: 'Alumni Platform',
    version: process.env.REACT_APP_VERSION || '1.0.0',
  },

  // Authentication
  auth: {
    tokenKey: 'alumni_platform_token',
    refreshTokenKey: 'alumni_platform_refresh_token',
    tokenExpiryKey: 'alumni_platform_token_expiry',
  },

  // Analytics is disabled
  analytics: {},

  // Payment Gateways
  payments: {
    stripe: {
      publicKey: process.env.REACT_APP_STRIPE_PUBLIC_KEY,
    },
    razorpay: {
      keyId: process.env.REACT_APP_RAZORPAY_KEY_ID,
    },
  },

  // Error Tracking
  sentry: {
    dsn: process.env.REACT_APP_SENTRY_DSN,
  },

  // Feature Flags
  features: {
    enableAnalytics: process.env.REACT_APP_ENABLE_ANALYTICS === 'true',
    enablePayments: process.env.REACT_APP_ENABLE_PAYMENTS !== 'false',
    enableEmailNotifications: process.env.REACT_APP_ENABLE_EMAIL_NOTIFICATIONS !== 'false',
  },

  // Date & Time
  dateTime: {
    defaultFormat: 'MMMM Do YYYY, h:mm a',
    dateOnlyFormat: 'MMMM Do YYYY',
    timeOnlyFormat: 'h:mm a',
  },

  // Pagination
  pagination: {
    defaultPageSize: 10,
    pageSizeOptions: [5, 10, 20, 50],
  },
};

// Validate required configuration
const requiredConfig = [
  'REACT_APP_API_URL',
];

const missingConfig = requiredConfig.filter(
  (key) => !process.env[key] && process.env.NODE_ENV === 'production'
);

if (missingConfig.length > 0) {
  console.error(
    'Missing required environment variables:\n',
    missingConfig.join('\n')
  );
  // In development, we'll use defaults, but in production this should throw
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Missing required environment variables');
  }
}

export default config;
