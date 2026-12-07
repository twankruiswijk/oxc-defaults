import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { OrderForm } from './order-form';

test('shows the order', async () => {
  render(<OrderForm />);
  expect(await screen.getByText('Order 1')).toBeInTheDocument();
});
