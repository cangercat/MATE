# MATE · 模搭

[简体中文](README.md) · English · [Download MATE.html](https://github.com/cangercat/MATE/releases/latest/download/MATE.html) · [Portable ZIP](https://github.com/cangercat/MATE/releases/latest/download/MATE.zip) · [SHA-256 checksums](https://github.com/cangercat/MATE/releases/latest/download/SHA256SUMS.txt)

**Mod Alignment & Troubleshooting Engine** compares up to 16 BepInEx sessions offline. When friends have trouble joining a game, check who has a different plugin version or a load error.

## Install with an AI assistant

The HTML file can compare a group’s manifests without a game plugin.

```text
Download MATE.html from https://github.com/cangercat/MATE/releases/latest and verify it against SHA256SUMS.txt from that release, save it separately, try the built-in four-player example in Chrome or Edge and show me its location without reading my game logs.
```

## Compare sessions

1. Open [MATE.html](https://github.com/cangercat/MATE/releases/latest/download/MATE.html) in Chrome or Edge on Windows or macOS. Select **Try example** to see a four-player group. No account, plugin or setup is needed.
2. Start the game with the affected profile. In r2modman or Thunderstore, open the current profile directory from settings. For a manual setup, start at the game directory. Choose `BepInEx/LogOutput.log`.
3. Inspect the warnings from this launch. Choose **Share summary**, check the preview and send the downloaded `.mate.json` file to your friend.
4. Choose their summary or another local log under **Friend’s session**. A previous working launch is also a useful comparison. Open **All** to search the full list and use the indicated line numbers in the source log.

Each UTF-8 log or summary can be up to 32 MiB. Drop several files onto an empty panel or use the file picker. If one file cannot be read, MATE keeps the previous results intact.

## Compare a group

1. Pick multiple files at once or select **Add players** after loading two files. The third record opens the group view. For two sessions you can select **Compare with host**.
2. Use **Host** to select your reference. The first record is the default. Expand the player list to check filenames, add local labels, replace a record or remove a player. Removing a record renumbers the remaining players.
3. Start with **Check** and filter by player. The host’s count covers their own load issues. Expand **View others** for more versions and log line numbers.
4. Select **Export report** to preview the complete JSON, including records hidden by filters. To share just your own session, use **Share summary** beside your entry in the player list.

## Interpret the result

Start with explicit loader errors even if versions match. Check one-sided entries against client-only requirements and incomplete logs before changing anything. A `Loading` line records an attempt. It cannot prove a plugin finished loading. If several runs appear, MATE uses the last recognized run.

Truncated logs, filtered records and zero declared plugins can leave comparisons inconclusive. Confirm the player launched the modded profile and ask them for a complete log.

Matching names and versions can hide differences in files, configuration, network conditions and game builds. MATE targets BepInEx logs such as those from Lethal Company or Valheim. A different loader or nonstandard log may need another parser.

All processing stays in your browser. A `mate/1` summary contains plugin names, versions, statuses, line numbers, counts and the end marker flag. A `mate-party/1` group report identifies the host and players by number and excludes filenames, local labels and raw logs. You cannot import a group report as an individual session. Review plugin names and ask your group before sharing. Other people can edit summaries.

## Command line

Extract the ZIP and run these commands from the directory containing `mate.mjs`. The CLI requires Node.js 20+ and has no runtime dependencies.

```sh
node mate.mjs summary LogOutput.log
node mate.mjs compare LogOutput.log friend.mate.json
node mate.mjs party --host 2 mine.log host.mate.json friend.log
```

All three commands emit JSON. Use the first command to generate a personal summary. The `party` command numbers players from 1 in file order. `--host 2` chooses the second file as the reference. The default is 1. For each plugin, `states` follows file order and `events` lists the log line numbers by player number.

In the [source repository](https://github.com/cangercat/MATE), run `node build.mjs` to create `dist/MATE.html` and `npm test` to check parsing and comparisons. For browser tests, run `npm ci` to install the development dependency, then run `npm run test:ui` with Chrome or Edge installed. After building, run `package.py` with Python 3 to assemble the ZIP. [Verification notes](VERIFICATION.md) · [Sample list](corpus.csv) · [MIT license](LICENSE)
