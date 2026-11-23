# Project guidance

This repository records an experimental,owned Notfunk firmware project for Cisco AIR-CAP2702I-E-K9. A functional RF receiver,5.9GHz/10MHz capability and physical sample timing have not yet been demonstrated.

- Read `README.md`, `docs/STATUS.md` and `docs/PROGRESS.md` before changes. For initial GitHub publication,read `docs/PUBLICATION.md`.
- The user authorized creation of a **private** GitHub repository named `cisco2702-notfunk` in their authenticated account. A local preparation is not proof that the remote repository or upload exists. Verify and record the actual GitHub URL after creation.
- Record each completed milestone with its evidence and a distinct commit. Distinguish model checks,static reviews,native hardware measurements and unresolved assumptions. Preserve historical failures and frozen archives;add new versions instead of overwriting evidence.
- Preserve snapshot bytes and hashes. `.gitattributes` disables automatic text conversion deliberately.
- Do not add private serial-access scripts,raw console transcripts,credentials,tokens,or full original Cisco firmware images. Curated own code,own diagnostic images,numerical evidence and hash provenance are included intentionally.
- GitHub publication/documentation work does not require AP access. Do not operate serial ports or run hardware installers for that work.
- For an explicitly requested hardware task,only one process may own COM15. Existing firmware work is receive-only;do not add unknown peripheral writes or RF transmit commands. Restore original BOOT/IOS and verify both original interfaces,User EXEC and port closure after tests.
- Any delegated code reviewer must be read-only and must not operate hardware or private access material. A review without findings is not proof of RF functionality.
