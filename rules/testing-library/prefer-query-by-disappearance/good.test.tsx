import { render, screen, waitForElementToBeRemoved } from '@testing-library/react';
import { test } from 'vitest';
import { OrderForm } from './order-form';

test('hides the spinner once loaded', async () => {
  render(<OrderForm />);
  await waitForElementToBeRemoved(() => screen.queryByText('Loading'));
});
