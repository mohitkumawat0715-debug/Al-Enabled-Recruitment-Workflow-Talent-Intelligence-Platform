import '@testing-library/jest-dom';
import React from 'react';

jest.mock('lucide-react', () => {
  return new Proxy(
    {},
    {
      get: (_target, prop) => {
        if (prop === '__esModule') return true;
        return function MockIcon(props: React.SVGProps<SVGSVGElement>) {
          return React.createElement('svg', {
            ...props,
            'data-testid': `icon-${String(prop)}`,
          });
        };
      },
    },
  );
});
