import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { OrderForm } from './order-form';

test('lists the first order', () => {
  render(<OrderForm />);
  expect(screen.getByRole('list').firstChild).toHaveTextContent('Order 1');
});
