import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { OrderForm } from './order-form';

test('shows the saved order', async () => {
  render(<OrderForm />);
  const message = await screen.findByText('Saved');
  expect(message).toBeInTheDocument();
});
