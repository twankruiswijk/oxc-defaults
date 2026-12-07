import { render } from '@testing-library/react';
import { expect, test } from 'vitest';
import { OrderForm } from './order-form';

test('shows the order', () => {
  const { getByText } = render(<OrderForm />);
  expect(getByText('Order 1')).toBeInTheDocument();
});
