# Rules

A rule says what must be true about a finished website, how this stack makes it true, and how to prove it. Rules are framework-owned and generic. What applies to one project, and the proof, lives in that project's `EVIDENCE.md`.

## How a rule is written

| Part | What it holds |
|---|---|
| Id and title | A stable id, such as `EDIT-4`, and one sentence that is either true or false |
| Serves | Visitor, editor or owner |
| Applies when | The answer in `PROJECT.md` → Profile that switches it on, or "always" |
| Settled at | The stage where the decision is made |
| Due by | The last stage at which it may still be unproved |
| Met by | How this stack makes it true. The only part that changes with a new host or CMS |
| Proved by | One test, and who runs it: a script, Claude, the designer or the client |
| Kept true | What keeps it true after handover |
| State | **built** (a script or component does it), **by hand** (a person follows the steps), or **missing** |

Stages: brief, scope, content, design, handoff, build, verify, launch, handover, support, on their own.

## Three kinds

- **Universal:** applies to every site. No answer switches it off.
- **Conditional:** switched on by a Profile answer.
- **Optional:** an extra that the client chooses and pays for.

## How the rules are used

1. `/new-project` asks the eight Profile questions and writes one row in `EVIDENCE.md` for each rule that applies.
2. Whoever proves a rule fills in the proof, the date and their name.
3. `/pre-deploy` reads `EVIDENCE.md`. An open rule that is due by the current stage blocks the release.
4. A rule that can't be met becomes an **exception**, with a reason and the name of the person who accepted it. Claude never accepts an exception itself.

## Writing a new rule

- Add it only after a real project needed it.
- If nobody can prove it, don't add it.
- If a public rule set already covers it, refer to that rule by number instead of rewriting it. Default for general web quality: Opquast, <https://checklists.opquast.com/en/digital-quality/>.
- If it must hold every time, build a script or a hook for it. An instruction can be missed.
- Keep project and client names out of this folder.
- Never reuse an id. Mark a retired rule as retired.

## Index

| Slice | File | Applies when |
|---|---|---|
| Editing | `editing.md` | Someone other than the developer edits the site |
