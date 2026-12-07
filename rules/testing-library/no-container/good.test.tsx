import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { OrderForm } from './order-form';

test('has a save button', () => {
  render(<OrderForm />);
  expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
});
