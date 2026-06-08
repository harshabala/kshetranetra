import { buildSessionTree, sessionDisplayTitle } from '@/lib/wargame-sessions';
import type { WargameSessionSummary } from '@/lib/wargame';

function summary(
  overrides: Partial<WargameSessionSummary> & Pick<WargameSessionSummary, 'id'>
): WargameSessionSummary {
  return {
    title: null,
    scenario_title: null,
    player_side: 'IND',
    status: 'active',
    current_turn: 1,
    parent_session_id: null,
    branch_from_turn_id: null,
    share_token: null,
    created_at: '2026-06-08T00:00:00Z',
    updated_at: '2026-06-08T00:00:00Z',
    ...overrides,
  };
}

describe('wargame-sessions', () => {
  it('builds a parent/child tree', () => {
    const root = summary({ id: 'root', title: 'Root war' });
    const branch = summary({
      id: 'branch',
      parent_session_id: 'root',
      title: 'Branch war',
    });
    const tree = buildSessionTree([branch, root]);
    expect(tree).toHaveLength(1);
    expect(tree[0].session.id).toBe('root');
    expect(tree[0].children).toHaveLength(1);
    expect(tree[0].children[0].session.id).toBe('branch');
  });

  it('prefers explicit title then scenario title', () => {
    expect(sessionDisplayTitle(summary({ id: 'a', title: 'Custom' }))).toBe('Custom');
    expect(
      sessionDisplayTitle(summary({ id: 'b', scenario_title: 'Errant Missile' }))
    ).toBe('Errant Missile');
    expect(sessionDisplayTitle(summary({ id: 'c', player_side: 'PAK' }))).toBe('War as PAK');
  });
});