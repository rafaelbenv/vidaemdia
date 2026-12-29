import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { CalendarMenu } from '../components/CalendarMenu';
import type { Calendar } from '../types';

describe('CalendarMenu', () => {
  it.each([true, false])('mostra Google somente para agenda própria: %s', (owned) => {
    const calendar = { id: '1', name: 'Agenda', color: '#000', type: 'PERSONAL', ownerId: 'u1' } as Calendar;
    render(<CalendarMenu owned={owned ? [calendar] : []} delegated={owned ? [] : [calendar]} selectedId="1" canShareSelected googleConfigured onSelect={vi.fn()} onShare={vi.fn()} onHistory={vi.fn()} />);
    fireEvent.click(screen.getByLabelText('Menu de agendas'));
    expect(screen.queryByText('Google Agenda…') !== null).toBe(owned);
  });
});
