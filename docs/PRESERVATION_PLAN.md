# Preservation plan

## Starting condition

The supplied uploads were specification text files, not an existing game repository. No original gameplay source, user assets, Git history, lockfile or deploy workflow was available to preserve.

## Safe-start decision

- Created a new project in a separate folder; neither uploaded prompt was modified.
- Kept the requested Three.js + TypeScript + Vite + WebGL2 + CSS direction.
- Kept Version 1.0 and Version 2.0 prompt files outside the game project so their source text remains unchanged.
- Used a small vertical slice instead of pretending to implement the full target city at once.
- No third-party asset files were downloaded or overwritten.

## Future upgrade rule

When an existing source repository is supplied, create a Git checkpoint, inventory its build and asset state, map existing systems to the ownership boundaries, and merge features additively. Do not replace working user code with this prototype without a reviewed migration plan.
