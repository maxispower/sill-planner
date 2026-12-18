import { db, type Goal, type Task } from "./db.ts";

export function project(g: Goal): Task[] {
  if (g.deletedAt) return [];
  return (g.milestones ?? []).flatMap((s) =>
    s.due
      ? [
          {
            id: "step:" + g.id + ":" + s.id,
            goalId: g.id,
            milestoneId: s.id,
            title: s.label,
            due: s.due,
            list: "inbox" as const,
            area: g.area,
            done: s.done ? (1 as const) : (0 as const),
            doneAt: s.done ? (s.doneAt ?? g.updatedAt) : undefined,
            updatedAt: g.updatedAt,
          },
        ]
      : [],
  );
}
// Called inside the same write transaction as the goal, including after a sync.
export async function refreshTasks(g: Goal) {
  const next = project(g);
  const old = await db.tasks.where("goalId").equals(g.id).toArray();
  await db.tasks.bulkDelete(
    old
      .filter((t) => t.milestoneId && !next.some((n) => n.id === t.id))
      .map((t) => t.id),
  );
  if (next.length) await db.tasks.bulkPut(next);
}
export function saveGoal(g: Goal, expected: number) {
  return db.transaction("rw", db.goals, db.tasks, async () => {
    const prev = await db.goals.get(g.id);
    if ((prev?.updatedAt ?? 0) !== expected)
      throw Error("Goal changed. Reopen it before saving.");
    await db.goals.put(g);
    await refreshTasks(g);
  });
}
export function changeStep(id: string, key: string, done?: boolean) {
  return db.transaction("rw", db.goals, db.tasks, async () => {
    const g = await db.goals.get(id);
    const steps = g?.milestones;
    const step = steps?.find((s) => s.id === key);
    if (!g || g.deletedAt || !steps || !step) return;
    step.done = done ?? !step.done;
    step.doneAt = step.done ? Date.now() : undefined;
    g.progress = Math.round(
      (100 * steps.filter((s) => s.done).length) / steps.length,
    );
    g.updatedAt = Date.now();
    await db.goals.put(g);
    await refreshTasks(g);
  });
}
export function completeTask(t: Task, done = !t.done) {
  if (t.goalId && t.milestoneId)
    return changeStep(t.goalId, t.milestoneId, done);
  return db.tasks.update(t.id, {
    done: done ? 1 : 0,
    doneAt: done ? Date.now() : undefined,
    updatedAt: Date.now(),
  });
}
