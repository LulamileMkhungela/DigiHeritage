import type { Person } from '../types';

/** Generation index for each person (0 = oldest known), cycle-safe. */
export function generations(people: Person[]): Map<string, number> {
  const byId = new Map(people.map((p) => [p.id, p]));
  const memo = new Map<string, number>();
  const visit = (id: string, stack: Set<string>): number => {
    if (memo.has(id)) return memo.get(id)!;
    const p = byId.get(id);
    if (!p || stack.has(id)) return 0;
    stack.add(id);
    const parents = p.parents.filter((x) => byId.has(x));
    const g = parents.length ? Math.max(...parents.map((x) => visit(x, stack))) + 1 : 0;
    stack.delete(id);
    memo.set(id, g);
    return g;
  };
  people.forEach((p) => visit(p.id, new Set()));
  // A parentless person who married into the family (e.g. a grandmother whose
  // own parents aren't recorded) is placed one generation above their eldest
  // child, so couples line up visually.
  for (const p of people) {
    if (p.parents.some((x) => byId.has(x))) continue;
    const kids = people.filter((c) => c.parents.includes(p.id));
    if (kids.length) memo.set(p.id, Math.max(memo.get(p.id) ?? 0, Math.min(...kids.map((k) => memo.get(k.id) ?? 1)) - 1));
  }
  return memo;
}

export function childrenOf(people: Person[], id: string): Person[] {
  return people.filter((p) => p.parents.includes(id));
}

/** Would making `parentId` a parent of `childId` create a cycle? */
export function createsCycle(people: Person[], childId: string, parentId: string): boolean {
  if (childId === parentId) return true;
  const byId = new Map(people.map((p) => [p.id, p]));
  const stack = [parentId];
  const seen = new Set<string>();
  while (stack.length) {
    const cur = stack.pop()!;
    if (cur === childId) return true;
    if (seen.has(cur)) continue;
    seen.add(cur);
    stack.push(...(byId.get(cur)?.parents ?? []));
  }
  return false;
}

export function removePerson(people: Person[], id: string): Person[] {
  return people.filter((p) => p.id !== id).map((p) => ({ ...p, parents: p.parents.filter((x) => x !== id) }));
}
