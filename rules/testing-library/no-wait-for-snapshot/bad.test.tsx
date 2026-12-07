import { render, waitFor } from '@testing-library/react';
import { expect, test } from 'vitest';
import { OrderForm } from './order-form';

test('renders the saved form', async () => {
  const { asFragment } = render(<OrderForm />);
  await waitFor(() => expect(asFragment()).toMatchSnapshot());
});
