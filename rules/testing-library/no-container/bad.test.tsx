import { render } from '@testing-library/react';
import { expect, test } from 'vitest';
import { OrderForm } from './order-form';

test('has a save button', () => {
  const { container } = render(<OrderForm />);
  expect(container.querySelector('button.save')).toBeTruthy();
});
