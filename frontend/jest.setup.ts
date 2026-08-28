import '@testing-library/jest-dom';
import React from 'react';

// Polyfill React.act for React 19 + Testing Library compatibility
const actPolyfill = (cb: any) => {
  return cb();
};

Object.defineProperty(React, 'act', {
  value: actPolyfill,
  writable: true,
  configurable: true,
});
