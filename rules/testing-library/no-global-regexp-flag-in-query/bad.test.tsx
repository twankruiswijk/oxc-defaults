import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { OrderForm } from './order-form';

test('shows the order', () => {
  render(<OrderForm />);
  expect(screen.getByText(/order 1/gi)).toBeInTheDocument();
});
