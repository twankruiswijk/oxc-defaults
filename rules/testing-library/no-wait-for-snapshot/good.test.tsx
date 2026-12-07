import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { OrderForm } from './order-form';

test('renders the saved form', async () => {
  const { asFragment } = render(<OrderForm />);
  await screen.findByText('Saved');
  expect(asFragment()).toMatchSnapshot();
});
