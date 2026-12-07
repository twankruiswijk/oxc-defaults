import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { OrderForm } from './order-form';

test('shows the order', () => {
  render(<OrderForm />);
  screen.debug();
  expect(screen.getByText('Order 1')).toBeInTheDocument();
});
