# Start here: v1.1

This folder adds the first set of rules to Astro Foundation, for sites that a client edits. You move one folder and paste one prompt. Claude Code does the rest.

## What's inside

| Path | What it is |
|---|---|
| `IMPLEMENTATION-BRIEF.md` | What Claude Code builds, in what order, and how it proves each part |
| `files/` | Finished files: ten editing rules, the project profile, the evidence list and two updated skills |
| `reference/` | Tested prototypes that Claude Code starts from |

## Steps

1. **Check who can see the repository.** It is public on GitHub and has no licence. The rules will hold your way of working. To make it private, open Settings → General → Danger Zone → Change visibility. It still works as a template for you.
2. **Move the whole `_handoff` folder** into your local `astro-foundation` folder.
3. **Open Claude Code there and paste:**

   > Read `_handoff/IMPLEMENTATION-BRIEF.md` completely, then `docs/architecture.md`, `docs/maintaining.md`, `CLAUDE.md` and `_handoff/files/docs/rules/`. Build v1.1.0 exactly as specified, phase by phase, on the branch `build/v1.1`, and commit after each phase. Check APIs against the current official docs and record every deviation. Don't connect accounts, deploy or push. When everything in §5 passes, give me the build report from §6.

4. **Bring the build report back to our chat.** We check it together before you merge and tag `v1.1.0`.

## What changes for you in a project

- `/new-project` asks eight questions and lists the rules that apply.
- Content that nobody has confirmed can't go live.
- Renamed and removed pages get redirects by themselves.
- After launch there is one small extra step: write the launch date in `src/site.config.ts`. `/pre-deploy launch` reminds you.
