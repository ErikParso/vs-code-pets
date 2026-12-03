# Roaming Pixel Cats

> A little something dedicated to someone who makes a life a whole lot brighter. Thank you for the laughs, the random moments, the endless conversations, and simply being the person you are. I am genuinely lucky to have you in my life ❤️

![Pixel cats roaming across VS Code](images/pixel-cats-screenshot.png)

## ⚠️ This extension modifies VS Code's files

VS Code doesn't let extensions draw outside their own panels, so Pixel Cat adds one `<script>`
tag to VS Code's `workbench.html`. **It asks first**, and changes nothing if you say no (it asks
again the next time VS Code starts).

- VS Code will then say its installation "appears to be corrupt". That's this change; you can
  dismiss it ("Don't show again").
- **To undo it,** uninstall the extension: that restores VS Code's files.
- After a VS Code update, Pixel Cat puts the cats back and reloads the window once.
- It needs write access to VS Code's install folder. If VS Code is installed for all users, run
  it once as administrator. Read-only installs (such as some Linux packages) can't be patched.

Developing Pixel Cat: see [docs/development.md](docs/development.md).

## Feedback and ideas

Found a bug, have an idea, or want to share your cats? [Open an issue on GitHub](https://github.com/ErikParso/vs-code-pets/issues) — feedback and ideas are always welcome.

All art and code are original, drawn from scratch.

## Sponsor a Cat Coat 🐈‍⬛

Like the cats? Sponsor their keeper and help a new coat join the collection. [See coats looking for a sponsor](https://buymeacoffee.com/sealhunter/extras) 💖.
