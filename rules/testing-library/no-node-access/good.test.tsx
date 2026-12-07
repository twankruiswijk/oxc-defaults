import { render, screen, within } from '@testing-library/react';
import { expect, test } from 'vitest';
import { OrderForm } from './order-form';

test('lists the first order', () => {
  render(<OrderForm />);
  const [first] = within(screen.getByRole('list')).getAllByRole('listitem');
  expect(first).toHaveTextContent('Order 1');
});
