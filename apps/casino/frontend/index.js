/**
 * Frontend Service Entry Point
 *
 * This file MUST initialize OpenTelemetry BEFORE requiring frontend-service.js.
 * getNodeAutoInstrumentations() installs its require-hook only at sdk.start(),
 * so express / http / @grpc/grpc-js have to be required (inside frontend-service.js)
 * only AFTER the SDK has started — otherwise they are cached unpatched and the
 * frontend emits no auto HTTP SERVER or gRPC CLIENT spans, and every
 * frontend -> game edge roots a fresh trace. Mirrors blackjack/index.js.
 */

// Initialize OpenTelemetry first
const { initializeTelemetry } = require('./common/opentelemetry');
initializeTelemetry('vegas-frontend-service', {
  version: '2.1.0',
  gameType: 'frontend',
  gameCategory: 'ui',
  complexity: 'medium',
  rtp: 'N/A',
  owner: 'Frontend-Team',
  technology: 'Node.js-Express-Frontend',
  maxPayout: 'N/A'
});

// Initialize OpenFeature
const { initializeOpenFeature } = require('./common/openfeature');
initializeOpenFeature('vegas-frontend-service');

// Start the frontend service (requires express / grpc AFTER the SDK is live)
require('./frontend-service');
