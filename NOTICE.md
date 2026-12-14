# Third-party parts

This package carries these mods and fonts from other people, each under its own licence
(the licence file sits in the mod's or font's folder).

| Part | From | Licence | Changes here |
|---|---|---|---|
| `mods/md-review` | [h0ru5/herdr-md-review](https://github.com/h0ru5/herdr-md-review) (a remix of jlopezlira's [herdr-kanso](https://github.com/jlopezlira/herdr-kanso) Markdown panel) | Apache-2.0 | none |
| `mods/over9k-prompts` | herunan's [herdr-over9k](https://github.com/herunan/herdr-over9k), `over9k-timeline` | MIT | `mod.json` `place` is `"none"` (upstream: `"right"`), so installing it doesn't dock it into your layout; the TIMELINE key opens it |
| `mods/usage-limits` | [nozikov/herdr-usage-limits](https://github.com/nozikov/herdr-usage-limits) | MIT | none |
| `mods/skillsgate` | [skillsgate/skillsgate](https://github.com/skillsgate/skillsgate), `herdr/skillsgate` | MIT | none |
| Tilt Neon font (`mods/bladerunner2099-header/fonts`) | The Tilt Project Authors | SIL OFL 1.1 | none |
| Big Shoulders font (`mods/bladerunner2099-header/fonts`) | The Big Shoulders Project Authors | SIL OFL 1.1 | none |
| Courier Prime font (`mods/bladerunner2099-header/fonts`) | The Courier Prime Project Authors | SIL OFL 1.1 | none |
| Saira Stencil One font (`mods/bladerunner2099-header/fonts`) | The Saira Stencil Project Authors | SIL OFL 1.1 | none |
| Josefin Sans font (`mods/bladerunner2099-header/fonts`) | The Josefin Sans Project Authors | SIL OFL 1.1 | none |

Versions taken on 2026-12-10: herdr-md-review `1609a35`, herdr-over9k `2fde4a4`,
herdr-usage-limits `862bff4`, skillsgate `7c0ff92`.

Everything else (`claude-restart`, `focus-dim`, `questions`, `fullscreen`, `link-router`, `panel-head`, `space-swap`, `timeline-toggle`, `bladerunner2099-agents`, `bladerunner2099-alert`, `bladerunner2099-boot`, `bladerunner2099-header` (with its generated art), `bladerunner2099-pane`, `bladerunner2099-spaces`, `bladerunner2099-tabs`, the layout and the theme)
is this package's own, under the MIT licence in [LICENSE](LICENSE).
