import type { ReactElement } from 'react';
import { OrderList } from './order-list';

interface RenderResult {
  container: HTMLElement;
}

declare function render(element: ReactElement): RenderResult;

declare function expectPresent(element: Element | null): void;

export function rendersTheList(): void {
  const { container } = render(<OrderList orders={[{ id: '1', name: 'Order 1' }]} />);
  expectPresent(container.querySelector('ul'));
}
