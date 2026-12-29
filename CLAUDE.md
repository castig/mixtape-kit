# Mixtape Kit: instructions for Claude

This folder makes a mixtape web app: a life-size cassette that plays someone's songs on their phone. The person you're helping is making a gift and may never have used a terminal. Run everything yourself, use plain words, and keep technical details to yourself unless asked.

When they say "make my mixtape" (or anything like it), follow the steps below.

## Steps

**1. Set up.** You need to be running on the person's own computer, in this folder. If you're in a cloud session or a browser chat, their songs aren't here and the preview and sign-in won't reach them. Tell them to open the folder in the Claude desktop app instead: **Code** tab, **Local**, **Open folder…**

Run `node -v`. It needs 22.19 or newer. Many people won't have it, and that's fine:
- Tell them the kit needs Node.js, a free tool that builds the tape. Ask them to download the LTS installer from https://nodejs.org, run it with the default choices, and say when it's done. If they already have Homebrew or winget, offer to install it for them (`brew install node` or `winget install OpenJS.NodeJS.LTS`).
- Check `node -v` again. If it still isn't found, they need to quit and reopen the Claude app so it notices the install, then open this folder and say "make my mixtape" again.

Then run `npm install`. On Windows, if PowerShell says running scripts is disabled, use `npm.cmd` in place of `npm` everywhere.

**2. Read the songs.** If `Songs/` is empty, ask them to put their songs there and wait. Then run `npm run songs`. It reads each file's title, artist and year, writes `mixtape.json`, and lists anything missing.

**3. Agree on the tape.** In one message:
- Show the suggested Side A and Side B. Fix obvious tag junk first, such as "(Remastered 2011)", ALL CAPS or "feat." clutter. If the order is only alphabetical, suggest a better one, with a strong opener for each side.
- Fill in missing artists and years you're sure of, and say which ones you filled in. Ask about the rest.
- Ask who it's for, who it's from, and whether they want a short note on any songs or at the end. Mention that stickers are optional: pictures in `Stickers/`, one per song.

Then edit `mixtape.json` and `notes.txt`.

**4. Build and preview.** Run `npm run build`. The first build takes a few seconds per song and may download ffmpeg once, so allow up to 10 minutes. Fix anything marked `!`. Run `npm run preview` in the background and give them the `http://localhost:8787/…` link. Suggest making the browser window narrow, like a phone. After changes, build again and have them reload. Stop the preview when they're done.

**5. Publish, only when they say so.** Publishing puts the tape on the internet.
- Run `npm run deploy`. If it says they aren't signed in, tell them a browser window is about to open where they sign in to Cloudflare (or make a free account) and click **Allow**. Run `npm run login`, allowing 5 minutes, then deploy again. If the browser can't connect back, use `npm run login -- --device`, which shows a code to approve.
- Never ask for a password, API token or account ID in chat.
- If it asks for a workers.dev address, have them open the page it names once, then deploy again.
- If it lists several accounts, ask which to use and put its ID in `mixtape.json` as `cloudflare_account_id`.

**6. Hand over the link.** Give them the full link, including the long random part. The bare address only says "Nothing here". Ask them to try it on their own phone first: play, skip, flip the tape, lock the screen. Tell them whoever gets it can use Share, then Add to Home Screen, in Safari.

For later changes, edit, `npm run build`, preview, then `npm run deploy` when they say so. The link stays the same.

## mixtape.json

| Setting | What it does |
|---|---|
| `to`, `from` | Names. `from` shows in "Robin made you a tape", on the cassette, and as the signature on notes |
| `title` | App name on the Home Screen. Empty means "For {to}" |
| `label` | Handwriting on the cassette. Empty means "for {to}". Best under 17 characters |
| `year` | Printed on the cassette |
| `secret` | The private part of the link. Never change it after sharing, or the link breaks |
| `site` | The site's name on Cloudflare. Changing it makes a second site and a new link |
| `tracks` | The songs, in order: `side` ("A" or "B"), `title`, `artist`, `year`, `file` (inside `Songs/`), `sticker` (inside `Stickers/`) |

Reorder songs by moving lines. If there are no "B" songs, the tape has one side. A real cassette holds 30 to 45 minutes a side, but any length works.

`npm run songs` is safe to run again: it keeps edits, adds new files at the end, and removes songs whose file is gone. `npm run songs -- --fresh` starts the track list over.

## notes.txt

Each song has a `## Song title` section matching its title in `mixtape.json`. If you rename a song, rename its section. Line breaks are kept. An empty section shows no note, and `## The end` shows after the last song. Notes longer than 5 lines show a preview that opens when tapped.

Write notes in the person's own words. Don't invent feelings or memories for them. If they want lyrics in a note, ask them to paste those in themselves.

## Stickers

Transparent PNGs look best, like cut-outs with a white edge. A picture named after a song ("Song Title.png") is matched automatically. Otherwise set `sticker` in `mixtape.json`, or add a `Sticker: file.png` line in that song's notes.

## Changing the look

`app/cassette.js` draws the cassette, `app/style.css` has the colors and layout, `app/template.html` has the screens and player, and `app/icons/` has the Home Screen icons (`app/icon.svg` is the source).

Leave these alone unless you've read why they're there:
- The tape is one continuous file, so it keeps playing with the phone locked. Don't switch to one file per song.
- `app/worker.js` answers range requests, which iPhones need in order to play and skip. Cloudflare's static files ignore them and are limited to 25 MiB each.
- `app/sw.js` never answers audio requests itself, because Safari gets stuck skipping when it does.

Run `npm test` after changing the code in `tools/` or `app/worker.js`.

## Keep private things private

`mixtape.json`, `notes.txt`, `Songs/`, `Stickers/` and `build/` are ignored by git. Don't force-add them, and don't put the private link in a commit. If they ask to share a tape publicly, point out that most music is copyrighted and this is meant for personal gifts.
