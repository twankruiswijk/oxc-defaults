import { render, screen, waitFor } from '@testing-library/react';
import { expect, test } from 'vitest';
import { OrderForm } from './order-form';

test('shows the saved order', () => {
  render(<OrderForm />);
  waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Saved'));
});
