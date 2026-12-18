# Truvia Consultants website

Plain HTML site (no framework, no build step).

**How it goes live:** push to the `main` branch on GitHub → Cloudflare Pages
publishes it automatically within about a minute. Hostinger only holds the
domain name; DNS is on Cloudflare.

**Test copies:** push any other branch (for example `preview-something`) and
Cloudflare builds a private test copy at
`https://<branch-name>.truvia-website.pages.dev` (branch names longer than
28 characters are cut short in that address).

This README isn't public on the site: `_redirects` hides it, along with
`CLAUDE.md`, `build-search-index.py` and the `functions/` folder.

---

## AI review page (`/review`)

A page you send to clients after their case. It helps them write a Google
review: they pick stars and a few chips, Claude writes two drafts, and they
copy one, edit it if they like, and post it on Google **themselves**.

### Link format for the CRM

```
https://www.truviaconsultants.com/review?name=Priya&stage=result&service=Australia%20PR
```

- `name`: the client's first name. Used only for "Hi Priya," and removed
  from the address bar as soon as the page opens. It is never sent to the AI,
  to Google, or to analytics (the page has no analytics or Meta Pixel).
- `service`: optional. Pre-selects the service if it matches a service
  name or one of its `aliases` in `review-config.json`, ignoring case. Spaces
  become `%20`. If it doesn't match, nothing is pre-selected and the client
  can choose.
- `stage`: optional. Sets "Where are you with Truvia?", which decides the
  chips. When the link has a valid stage, the page doesn't show that question
  at all:
  - `consultation`: came for a consultation (new applicants)
  - `client`: case in progress (retained clients)
  - `result`: got a result (skills assessment, nomination, invitation, visa)
- All are optional: `https://www.truviaconsultants.com/review` works on its
  own, says "Hi there," and the client picks the stage themselves.

### Where the API key goes

The key lives only in Cloudflare, never in this repo:

1. Cloudflare dashboard → **Workers & Pages** → **truvia-website** →
   **Settings** → **Variables and Secrets** → **Add**.
2. Type **Secret**, name `ANTHROPIC_API_KEY`, value = the key from
   console.anthropic.com (API keys).
3. Add it for both **Production** and **Preview** (switch at the top of the
   Settings page).
4. Changes apply to the next deployment. To apply right away, go to
   **Deployments** and use **Retry deployment** on the latest one.

To replace the key: create a new one in the Anthropic Console, update the
secret in Cloudflare, retry the deployment, then delete the old key in the
Console.

For local testing with `wrangler pages dev`, put `ANTHROPIC_API_KEY=...` in a
file named `.dev.vars` in the project folder. It is listed in `.gitignore` so
it can't be committed.

### Rate limit storage (KV)

The server allows 30 draft requests per internet connection per hour (people on
the same Wi-Fi, such as the office, share it). To make that count
reliable across Cloudflare's servers it uses a small KV store:

1. Cloudflare dashboard → **Storage & Databases** → **KV** → **Create**,
   name it `truvia-review-ratelimit`.
2. **Workers & Pages** → **truvia-website** → **Settings** → **Bindings** →
   **Add** → **KV namespace**. Variable name `RATE_LIMIT`, namespace
   `truvia-review-ratelimit`. Add it for Production and Preview.
3. Retry the latest deployment.

Without the binding the page still works, but the limit is only best-effort.
Visitor addresses are hashed before counting and the counts expire after
about an hour.

### Changing services, chips, the Google link or the feedback email

Everything the client can pick is in **`review-config.json`**. The page and
the server both read it, so you only edit it in one place:

- `googleReviewUrl`: where "Use this" and "Write my own" send the client.
  Use the short review link from Google Business Profile → **Ask for reviews**
  (looks like `https://g.page/r/.../review`).
- `privateFeedbackEmail`: address behind "Tell us privately what we could
  improve" (shown for 1 to 3 stars, next to the Google option, never instead
  of it).
- `staff`: first names shown under "Who helped you? (optional)". Clients can
  tap none, one or several. Only staff who agreed to be named publicly should
  be listed; remove people who leave. An empty list hides the question.
- `stages`: the answers to "Where are you with Truvia?". Each has an `id`
  (used in `?stage=` and as the key in `chipSets`), a `label` (shown to the
  client), `aliases` (other words the CRM might send) and `about` (a short
  note telling the AI how to write for that stage).
- `services`: each has a `name` (shown to the client) and `aliases` (other
  spellings your CRM might send in `?service=`). A service can also have a
  `"stage"` (a stage id) to pick that stage when the client chooses the
  service and no stage is set yet.
- `chipSets`: one set of chips per stage id, plus `general` for clients who
  don't pick a stage. Each set has:
  - `highlights`: the "What stood out?" chips.
  - `improvements`: the "What could have been better?" chips, shown only for
    1 to 3 stars so low-rating drafts can be honest.
  If the client changes the stage, the chips switch and any picks that don't
  exist in the new set are cleared.
- `outcomeChips`: the chips that are results (for example "Visa granted").
  Only these let a draft say how things turned out. Keep the text exactly the
  same here and in `chipSets`. If you add a new result chip, tell whoever
  maintains the server code too, so the usual ways of saying it are allowed
  (see `OUTCOME_SYNONYMS` in `functions/api/review-drafts.js`).

Keep the JSON valid (double quotes, commas between items, no comma after the
last item). Push to a preview branch first and check the page.

### How the drafts are written

`functions/api/review-drafts.js` (a Cloudflare Pages Function) receives the
stars, chips, staff names, service and the optional note, checks every value against
`review-config.json`, and calls the Claude API (`claude-sonnet-5-5`) asking for
JSON with exactly two drafts: medium and detailed. The page shows the medium
one first, marked "Recommended" (most people pick the top one, and a 3 to 4
sentence review reads naturally on Google), and the detailed one second.

Rules built in:

- Every rating gets the same flow and the Google option stays visible. No
  review gating.
- Drafts use only what the client selected or wrote. The server rejects
  drafts that mention outcomes, numbers, scores, links and similar details the
  client didn't give, and retries once. Words like "outcome", "result",
  "granted", "approved", "invitation" or "successful" are allowed only if the
  client picked a matching result chip or wrote about it in their note.
  Timelines ("within a few weeks") are allowed only from the note.
- Drafts name the client's service naturally (good for people searching for
  it), without keyword stuffing or adding a location.
- Clichés and AI-sounding phrases, em dashes, emojis and hashtags are blocked
  or cleaned up.
- The client's note is hidden behind "+ Add your own words (optional)" so
  nobody thinks they must write. It is limited to 500 characters and treated
  as data only.
- Staff: drafts name only the people the client tapped (spelled exactly), say
  simply that they helped, never invent what each person did, and never blame
  a named person, even in a low rating.
- Only requests from the site itself are accepted; 30 per internet connection per hour.
- The page allows 4 sets of drafts per visit (the first plus 3 "Try different
  wording").
- If anything fails, the client sees a friendly message and the "Write my own
  review" link. Nothing is ever posted automatically.
- Nothing the client sends is stored. Logs contain only event names and
  status codes (Cloudflare → truvia-website → Functions/Logs).

Cost: about 1 US cent per set of drafts. Set a monthly spend limit in the
Anthropic Console to cap it.

### Deploying changes

1. Make the change on a branch named `preview-...` and push it.
2. Open the test copy at `https://preview-....truvia-website.pages.dev/review`
   on a phone (iPhone Safari and Android Chrome), ideally by sending the link
   to yourself on WhatsApp. Don't post test reviews on Google.
3. When it looks right, merge the branch into `main` and push. Cloudflare
   publishes it within about a minute.
