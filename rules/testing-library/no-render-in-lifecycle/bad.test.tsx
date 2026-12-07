import { render, screen } from '@testing-library/react';
import { beforeEach, expect, test } from 'vitest';
import { OrderForm } from './order-form';

beforeEach(() => {
  render(<OrderForm />);
});

test('shows the order', () => {
  expect(screen.getByText('Order 1')).toBeInTheDocument();
});
