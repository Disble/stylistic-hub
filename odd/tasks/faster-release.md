# Faster release pipeline
Branch `feature/faster-release` from `origin/dev` (`d53077a`). Verify with real GitHub runs; a release only happens on `dev` or `main`.

## Specs

- S1. “el pipeline de CI de las release se demoran mucho. Me gustaría que reduzcas el tiempo al menos un 66.67%”
- S2. No check is removed or weakened (assumption: speed is not worth a less tested release).

## Tasks

- [~] T1 · S1, S2 · parent · reuse tested trees, one release job, fast drive, split tests · Risk: item 5 (CI and release)
- [ ] T2 · S1 · measure a real beta release against the baseline

## Log

- L1: ah, antes de eso, quiero que revises una cosa, el pipeline de CI de las release se demoran mucho. Me gustaría que reduzcas el tiempo al menos un 66.67%
- L2: Baseline: run 52133106667 (hub 1.15.2-beta.2), 746 s: check 375 (tests 257, install 73), release-server 122 (install 92, no server release), release-hub 209 (install 79, installer and publishing 114), catalog-entry 27. Target: 249 s or less.
- L3: Measured on branch `bench/faster-release`, run 52152419006 (Windows, 4 cores): install 92 s, with Bun's cache on the checkout's drive 41-53 s; suite in one machine 202 s, in three parts 75, 128 and 85 s; `dist` 84 s. Ubuntu: install 9 s, suite 207 s, so the tests stay on Windows, where the product runs.
- L4: Verifier `my66ytuz-b-8f65` on `7aefb02`: two blockers. (a) With both releases in one checkout, a server release leaves `out/server` and `out/server-release`, which `out/**` would pack into the installer: RED, then excluded in `electron-builder.yml`. (b) Someone with write access could forge a mark. Not a new power: `dev` and `main` have no branch protection, so that person can already push there, and a compromised dependency would run in the release job itself; forks are filtered. Kept, and stated in `ci.yml`. Also: `check` now accepts only the two exact result combinations and a known tree. Target corrected to 248 s.
- L5: Real runs: everything from scratch 203 s and 200 s (was 375); pull request #156 found the mark of the same tree and ended in 33 s. Installer compression (run 52155560883): level 9 takes 85 s for 148.8 MB, 7 takes 82 s for 159.1 MB, 5 and 3 are no faster and larger, so it stays at 9. Electron 44 downloads nothing at install. SonarCloud S6505 on the new action: the Windows installs now skip package scripts.
