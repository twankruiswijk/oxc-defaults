import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { OrderForm } from './order-form';

test('saves the order', async () => {
  render(<OrderForm />);
  fireEvent.click(await screen.findByRole('button', { name: 'Save' }));
  expect(screen.getByText('Saved')).toBeInTheDocument();
});
