import { screen } from '@testing-library/dom';
import { render } from '@testing-library/react';
import { expect, test } from 'vitest';
import { OrderForm } from './order-form';

test('shows the order', () => {
  render(<OrderForm />);
  expect(screen.getByText('Order 1')).toBeInTheDocument();
});
