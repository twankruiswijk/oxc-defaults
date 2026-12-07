import { render } from '@testing-library/react';
import { test } from 'vitest';
import { OrderForm } from './order-form';

test('unmounts cleanly', () => {
  const { unmount } = render(<OrderForm />);
  unmount();
});
