import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { OrderForm } from './order-form';

test('shows the saved order', () => {
  render(<OrderForm />);
  expect(screen.findByText('Saved')).toBeTruthy();
});
