# Project guidance

This repository records an experimental,owned Notfunk firmware project for Cisco AIR-CAP2702I-E-K9. A functional RF receiver,5.9GHz/10MHz capability and physical sample timing have not yet been demonstrated.

- Read `README.md`, `docs/STATUS.md` and `docs/PROGRESS.md` before changes. For initial GitHub publication,read `docs/PUBLICATION.md`.
- The user reports that the authorized repository now exists at `https://github.com/NotfunknetzwerkDevelopment/cisco2702-notfunk`. Use that existing target;do not create a duplicate. The requested visibility is **private**. Read its visibility,default branch and current tree before publishing. A configured local remote is not proof of a completed upload. Preserve existing remote changes and never force-push.
- Record each completed milestone with its evidence and a distinct commit. Distinguish model checks,static reviews,native hardware measurements and unresolved assumptions. Preserve historical failures and frozen archives;add new versions instead of overwriting evidence.
- Preserve snapshot bytes and hashes. `.gitattributes` disables automatic text conversion deliberately.
- Do not add private serial-access scripts,raw console transcripts,credentials,tokens,or full original Cisco firmware images. Curated own code,own diagnostic images,numerical evidence and hash provenance are included intentionally.
- GitHub publication/documentation work does not require AP access. Do not operate serial ports or run hardware installers for that work.
- For an explicitly requested hardware task,only one process may own COM15. Existing firmware work is receive-only;do not add unknown peripheral writes or RF transmit commands. Restore original BOOT/IOS and verify both original interfaces,User EXEC and port closure after tests.
- Any delegated code reviewer must be read-only and must not operate hardware or private access material. A review without findings is not proof of RF functionality.

- Current milestone: **3.215**. Treat `docs/RESET-CORRECTION.md` and evidence 3.167/3.172 as the correction to the historical direct-reset claim. Keep original frozen files unchanged. Verify the full `evidence/export-inventory-3.215.json` as well as the preserved earlier inventory.

- The own A5 SRAM service reads a linked synthetic buffer only. Stock IOS `local` uses original firmware command5; `memory` uses a separate PPC aperture. Preserve these distinctions and do not describe the synthetic words as RF samples.

- Fixed comparison reads and hypothetical bit algebra do not establish register functions or authorize unknown writes. Stock table interpretation is conditional; preserve the virtual-versus-physical read limitation and the proven late MMU-enable ordering.

- The original bit7 store1d990 is statically reached by a later startup call after high zero fill. It supplies a hypothetical arithmetic operand, not proof of an early high-memory prerequisite or register function. Historical3.204 added offline evidence only;latest native measurement is3.215.

- Prefill trace205 is bounded tocd0..dc8. It identifies original STRB zero fill and96 unconditional MMIO stores including the two analyzed callees;none were replayed. New own register values in214 do not establish semantics. High records are skipped by the initial own loader;do not treat appending them as supported bank setup.
