import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { expect, test } from 'vitest';
import { OrderForm } from './order-form';

test('saves the order', async () => {
  render(<OrderForm />);
  await waitFor(() => {
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByText('Saved')).toBeInTheDocument();
  });
});
