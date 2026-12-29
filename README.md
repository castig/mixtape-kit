# Mixtape Kit

Make someone a mixtape. Drop songs in a folder, tell Claude who it's for, and get a private link that opens a life-size cassette on their phone.

![The cassette in its case, playing side A with a note, and the track list](docs/screenshot.jpg)

It has two sides, and you flip the tape in the middle. You can stick a handwritten note and a picture on each song. It keeps playing with the phone locked, works offline after the first listen, and can be added to the Home Screen like an app.

## Make one

You need [Claude Code](https://claude.com/claude-code) (the desktop app or the terminal version) and a free [Cloudflare](https://dash.cloudflare.com/sign-up) account. You can make the account along the way.

1. **Download this project.** Click the green **Code** button above, choose **Download ZIP**, and unzip it.
2. **Put your songs in the `Songs` folder.** MP3, M4A, WAV and FLAC all work.
3. **Open the folder in Claude Code and say "make my mixtape."** Claude reads the songs, suggests the order for each side, and asks who the tape is for, who it's from, and whether you want notes or stickers.
4. **Check the preview** on your computer and ask for changes.
5. **Say "publish it."** A browser window opens. Sign in to Cloudflare and click **Allow**. Claude gives you the link to send.

To change something later, ask Claude: "swap song 3 and publish again." The link stays the same.

## Good to know

- **The link is private, but not locked.** It has a long random part nobody can guess, and search engines are told to stay away. Anyone you send it to can open it and pass it on.
- **It's free.** Cloudflare's free plan is far more than one tape needs.
- **Songs, notes and pictures are never committed to git.** They're only uploaded to your own Cloudflare account when you publish.
- **Use music you have the right to share,** and keep it a personal gift. Songs from streaming apps are usually copy-protected and won't work.
- **On iPhone,** open the link in Safari, then Share, then **Add to Home Screen**.

## Without Claude

You need [Node.js](https://nodejs.org) 22.19 or newer.

```
npm install
npm run songs      # reads Songs/ and writes the track list to mixtape.json
npm run build      # makes the tape and the site
npm run preview    # opens it on this computer
npm run login      # signs in to Cloudflare, one time
npm run deploy     # publishes it and prints the link
```

Edit `mixtape.json` for the names, song order and sides, and `notes.txt` for the notes. [CLAUDE.md](CLAUDE.md) explains every setting.

## How it works

The songs are joined into one continuous audio file, because phones often stop between separate files when the screen is locked. iPhones will only skip around in a file if the server can send part of it, which Cloudflare's static hosting doesn't do. So the build cuts the tape into small pieces, and a tiny Worker ([app/worker.js](app/worker.js)) sends back exactly the part the phone asked for.

`npm test` makes a tape from test tones and checks all of this on Cloudflare's local server.

## License

[MIT](LICENSE) for the code and the cassette design. Your music and pictures are yours, or their owners'.
