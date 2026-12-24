# Editing rules

The aim: a client changes their own site without asking anyone, during support and after it.

**Apply when** Profile question 2 names anyone other than the developer as an editor. Id prefix: `EDIT`.

| Id | What must be true | Due by | State in v1.1 |
|---|---|---|---|
| EDIT-1 | The client can change what was agreed, and nothing else | launch | built |
| EDIT-2 | Every field says what belongs in it, and facts that belong together are entered together | verify | built |
| EDIT-3 | The design holds with the shortest and the longest entry | verify | by hand |
| EDIT-4 | Nothing unconfirmed reaches visitors | launch | built |
| EDIT-5 | The editor sees a change before visitors do | launch | missing |
| EDIT-6 | A published change goes live, and a failed one tells a person | launch | by hand |
| EDIT-7 | A normal month of edits fits the plan the client pays for | launch | by hand |
| EDIT-8 | No edit breaks an address that was live | handover | built |
| EDIT-9 | The client does the usual jobs alone, and can undo one | handover | by hand |
| EDIT-10 | Publishing still works after the developer leaves | support | by hand |

## EDIT-1 · The client can change what was agreed, and nothing else

- **Serves:** editor, owner. **Settled at:** scope.
- **Met by:** a list in the offer (each kind of content, who edits it, how often) and a Studio that shows only that list. Single pages such as settings can't be created twice, deleted or unpublished.
- **Proved by:** the client signs in, and the developer compares what they see with the list. Every item is there and nothing else is.
- **Watch for:** on Sanity's free plan every editor is an administrator. The Studio can hide things, but it can't lock an administrator out. Tell the client, or budget for a plan with an Editor role.
- **Kept true:** a new kind of content is new work, agreed first.

## EDIT-2 · Every field says what belongs in it, and facts that belong together are entered together

- **Serves:** editor. **Settled at:** content.
- **Met by:** a help text and a limit on every field, written in the editor's language. Facts that only make sense together share a row: length and price, photo and alt text. Two separate lists slip out of step as soon as one entry is missed.
- **Proved by:** `npm run check:studio`. It fails on a field without a help text or a limit, and warns about parallel lists. The developer checks the language.
- **Kept true:** the Studio can't be deployed while the check fails.

## EDIT-3 · The design holds with the shortest and the longest entry

- **Serves:** visitor, editor. **Settled at:** design.
- **Met by:** designs drawn at both ends of each limit in the content model.
- **Proved by:** for each content type, add one entry filled to its limits and one with only the required fields. Leave both unconfirmed, so they appear in previews and never on the live site. Run `npm run qa:smoke`, then look at both at every design viewport. Delete them afterwards.
- **Kept true:** changing a limit means repeating the test.

## EDIT-4 · Nothing unconfirmed reaches visitors

- **Serves:** visitor, owner. **Settled at:** content.
- **Met by:** a `confirmed` switch on every content type that holds facts (prices, times, names, legal text). It starts switched off. Pages read their entries through `publishable()`:

  | State of the site | Unconfirmed entries |
  |---|---|
  | Before launch, and in every preview | Shown and marked |
  | On launch day | The build stops and lists them |
  | After launch | Left out, and the rest of the site still updates |

- **Proved by:** switch one entry off and build in each state. `npm run qa:demo` proves the mechanism. The project proves that each content type uses it.
- **Kept true:** the Studio lists everything that isn't confirmed yet.

## EDIT-5 · The editor sees a change before visitors do

- **Serves:** editor. **Settled at:** scope.
- **State:** missing in v1.1. A preview of unpublished drafts needs pages rendered on request, so it is planned as a step of its own.
- **Until then:** record an exception in `EVIDENCE.md`, accepted by the client. Tell them that they check a change on the live site after publishing.
- **When it is built, prove it by** editing a draft in the browser the client really uses. The preview changes and the live site doesn't. Previews that depend on a cross-site cookie fail silently in Safari.

## EDIT-6 · A published change goes live, and a failed one tells a person

- **Serves:** editor, owner. **Settled at:** scope (who hears about a failure, during support and after it).
- **Met by:** a Sanity webhook that starts a Netlify build, and an alert that reaches a named person. Steps and alert options: `docs/netlify.md` §6.
- **Proved by:** the client changes one fact and sees it on the published site. Then the developer breaks a build on purpose, and the named person confirms the alert arrived. Before launch, do this on the site's temporary Netlify address.
- **Record:** the minutes it took, and who was told.
- **Kept true:** at the end of support the alert moves to the client.

## EDIT-7 · A normal month of edits fits the plan the client pays for

- **Serves:** owner. **Settled at:** scope.
- **Met by:** a plan chosen from the expected number of edits, written in the offer. On Netlify's credit-based plans, publishes a month × 15 credits must stay well below the monthly credits, because traffic uses credits too.
- **Proved by:** the sum in `PROJECT.md` → Profile, checked against Netlify's usage page one month after launch.
- **Watch for:** when a free account runs out of credits, every site on it is paused until the next month or an upgrade.

## EDIT-8 · No edit breaks an address that was live

- **Serves:** visitor. **Settled at:** build.
- **Met by:** every live build publishes a list of its addresses. The next build compares itself with that list and adds a redirect for anything missing: to the new address if the page was renamed, to its parent page if it was removed. Pages made from content pass a stable `pageId` to the layout.
- **Proved by:** `npm run qa:demo` proves the mechanism. After launch, rename one test page and remove another, then open both old addresses on the live site.
- **Kept true:** nobody has to do anything. If the list can't be read, the build stops and the current site stays up.

## EDIT-9 · The client does the usual jobs alone, and can undo one

- **Serves:** editor. **Settled at:** handover.
- **Met by:** a guide in the client's language, one page per job, handed over when support starts. Each question during support improves a page.
- **Proved by:** the client does every job in the guide on the live site while the developer watches without helping. One of the jobs is restoring an earlier version.
- **Watch for:** Sanity's free plan keeps old versions for 3 days.

## EDIT-10 · Publishing still works after the developer leaves

- **Serves:** owner. **Settled at:** support.
- **Met by:** a committed lockfile, a fixed Node.js version, and the date of the next technical check written in the guide. Node.js 24 is supported until April 2028, so a site on Node.js 24 needs its check before then.
- **Proved by:** in the last month of support, build from a fresh clone and publish one change.
- **Kept true:** the owner has the date, and knows who to ask.

## Facts these rules depend on

Checked on 24 December 2026. Check them again before quoting them in an offer.

| Fact | Source |
|---|---|
| A production deploy costs 15 credits. The free plan has 300 a month | <https://docs.netlify.com/manage/billing/billing-for-credit-based-plans/how-credits-work/> |
| Netlify's email alert for a failed deploy needs the Pro plan | <https://docs.netlify.com/deploy/deploy-notifications> |
| Sanity's free plan has two roles, Administrator and Viewer | <https://www.sanity.io/pricing> |
| Sanity keeps old versions for 3 days (Free) or 90 days (Growth) | <https://www.sanity.io/docs/content-lake/history-experience> |
