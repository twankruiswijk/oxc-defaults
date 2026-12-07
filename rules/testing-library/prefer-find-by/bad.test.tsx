import { render, screen, waitFor } from '@testing-library/react';
import { expect, test } from 'vitest';
import { OrderForm } from './order-form';

test('shows the saved order', async () => {
  render(<OrderForm />);
  const message = await waitFor(() => screen.getByText('Saved'));
  expect(message).toBeInTheDocument();
});
