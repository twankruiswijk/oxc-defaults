import { act, fireEvent, render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { OrderForm } from './order-form';

test('saves the order', () => {
  render(<OrderForm />);
  act(() => {
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
  });
  expect(screen.getByText('Saved')).toBeInTheDocument();
});
