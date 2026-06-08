import type { WargameSessionSummary } from '@/lib/wargame';

export interface WargameSessionNode {
  session: WargameSessionSummary;
  children: WargameSessionNode[];
}

export function buildSessionTree(sessions: WargameSessionSummary[]): WargameSessionNode[] {
  const byId = new Map(sessions.map((session) => [session.id, session]));
  const childrenByParent = new Map<string, WargameSessionSummary[]>();

  for (const session of sessions) {
    if (!session.parent_session_id) continue;
    const siblings = childrenByParent.get(session.parent_session_id) ?? [];
    siblings.push(session);
    childrenByParent.set(session.parent_session_id, siblings);
  }

  const buildNode = (session: WargameSessionSummary): WargameSessionNode => ({
    session,
    children: (childrenByParent.get(session.id) ?? [])
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
      .map(buildNode),
  });

  return sessions
    .filter((session) => !session.parent_session_id || !byId.has(session.parent_session_id))
    .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())
    .map(buildNode);
}

export function sessionDisplayTitle(session: WargameSessionSummary): string {
  return (
    session.title ||
    session.scenario_title ||
    `War as ${session.player_side}`
  );
}