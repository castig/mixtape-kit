# Mixtape Kit

Make someone a mixtape. Drop songs in a folder, tell Claude who it's for, and get a private link that opens a life-size cassette on their phone.

![The cassette in its case, playing side A with a note, and the track list](docs/screenshot.jpg)

<p align="center">
  <img src="docs/iphone-home.png" width="300" alt="An iPhone Home Screen with the mixtape saved as an app called For Emily"><br>
  <em>It sits on their iPhone like any other app. <a href="#put-it-on-your-iphone">Here's how.</a></em>
</p>

It has two sides, and you flip the tape in the middle. You can stick a handwritten note and a picture on each song. It keeps playing with the phone locked, works offline after the first listen, and can be added to the Home Screen like an app.

## How to make one

You need:
- a Mac or Windows computer with the [Claude desktop app](https://code.claude.com/docs/en/desktop-quickstart) and a paid Claude plan
- a free [Cloudflare](https://dash.cloudflare.com/sign-up) account, which you can make along the way

**Use the desktop app, not Claude in your browser.** Claude has to work with the folder on your computer. Uploading the files to a chat on claude.ai won't work.

1. **Download this project.** Click the green **Code** button above, choose **Download ZIP**, and unzip it.
2. **Put your songs in the `Songs` folder.** MP3, M4A, WAV and FLAC all work.
   - **Need MP3s?** Try the [SpotSaver Spotify playlist downloader](https://spotsaver.net/en/spotify-playlist-downloader/). It's a separate site, not part of this project. Only download music you have the right to.
3. **Open the folder in the Claude app.**
   - Click the **Code** tab at the top of the sidebar.
   - By the message box, set where Claude runs to **Local**.
   - Click the folder button next to it, choose **Open folder…**, and pick the unzipped folder (the one with `Songs` inside).
4. **Type "make my mixtape."** Claude reads the songs, suggests the order for each side, and asks who the tape is for, who it's from, and whether you want notes or stickers. The first time, it may ask you to install Node.js, a free tool that builds the tape.
5. **Check the preview** on your computer and ask for changes.
6. **Say "publish it."** A browser window opens. Sign in to Cloudflare and click **Allow**. Claude gives you the link to send.

If you already use Claude Code in a terminal, run `claude` in the folder and start at step 4.

To change something later, ask Claude: "swap song 3 and publish again." The link stays the same.

## Put it on your iPhone

No App Store needed. Send these steps along with your link. It takes about 20 seconds.

![Four steps: in Safari tap the three dots, tap Share, tap Add to Home Screen, then tap Add](docs/add-to-iphone.jpg)

1. Open the link in **Safari**. If it opened inside a messaging or social app, copy the link and paste it into Safari.
2. Tap **•••** next to the address bar, then **Share**. If you see the Share button (a square with an arrow pointing up) in the toolbar, tap that.
3. Scroll down and tap **Add to Home Screen**. Not there? Tap **Edit Actions** at the bottom and add it.
4. Leave **Open as Web App** on and tap **Add**.

Now open it from the new icon. It runs full screen, like an app.

<sub>The pictures are drawings, so your iPhone may look a little different depending on its iOS version and Safari settings.</sub>

## Good to know

- **The link is private, but not locked.** It has a long random part nobody can guess, and search engines are told to stay away. Anyone you send it to can open it and pass it on.
- **It's free.** Cloudflare's free plan is far more than one tape needs.
- **Songs, notes and pictures are never committed to git.** They're only uploaded to your own Cloudflare account when you publish.
- **Use music you have the right to share,** and keep it a personal gift. Songs from streaming apps are usually copy-protected and won't work.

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
