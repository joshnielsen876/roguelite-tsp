# Steam release notes

This folder holds draft store images: a header at 920 by 430, a main capsule at 1232 by 706, and a library capsule at 600 by 900. Check the sizes against Steamworks before you upload them, because Valve changes them from time to time.

## What a release still needs

1. **A Steamworks account and an App ID.** Valve charges a fee for each game, and only the owner can sign up.
2. **Achievements.** The game already reports 14 commendations to `desktop/main.cjs`. Install `steamworks.js`, set the App ID, and create achievements with the ids that are in `src/core/meta.ts`.
3. **Cloud saves.** Saves live in the desktop window's storage folder, so Steam Auto-Cloud can copy that folder.
4. **Disclosure.** Steam asks whether a game uses content made with AI. The paintings in this build were made with an image model, and the writing and music were made with Claude, so the answer is yes.
5. **Code signing** for Mac, and preferably for Windows.
6. **Testing on a Steam Deck.** The layout fits its screen size of 1280 by 800, but nobody has tested it on the device.
7. **A name check.** Nobody has searched for other games or trademarks named "Door to Door".
