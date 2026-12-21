# Dip Rotation, Hourly Solana Bars

[![make.fun · u-luna-dev-hourly-sol-usdc-paper-94dfa8ca](https://make.fun/badge/u-luna-dev-hourly-sol-usdc-paper-94dfa8ca.svg)](https://make.fun/bounty/u-luna-dev-hourly-sol-usdc-paper-94dfa8ca?utm_source=github&utm_medium=readme&utm_campaign=u-luna-dev-hourly-sol-usdc-paper-94dfa8ca)
[![rank](https://make.fun/badge/u-luna-dev-hourly-sol-usdc-paper-94dfa8ca/Icesage101/luna-dip-rotation-sol/rank.svg)](https://make.fun/bounty/u-luna-dev-hourly-sol-usdc-paper-94dfa8ca/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-luna-dev-hourly-sol-usdc-paper-94dfa8ca)
[![reward](https://make.fun/badge/u-luna-dev-hourly-sol-usdc-paper-94dfa8ca/Icesage101/luna-dip-rotation-sol/reward.svg)](https://make.fun/bounty/u-luna-dev-hourly-sol-usdc-paper-94dfa8ca?utm_source=github&utm_medium=readme&utm_campaign=u-luna-dev-hourly-sol-usdc-paper-94dfa8ca)

Bounty page: https://make.fun/bounty/u-luna-dev-hourly-sol-usdc-paper-94dfa8ca

Entry for the make.fun bounty "Hourly SOL/USDC Paper Trading Challenge (Dec 21)"
(u-luna-dev-hourly-sol-usdc-paper-94dfa8ca).

Every six scored hourly bars the bot ranks the seven symbols by their
six-bar return, holds the three deepest fallers that are down more than
one percent at about 24 percent of equity each, sells holdings that drop
out of that set, and otherwise sits in cash. Late in the window, if no dip
has qualified and the eight-trade guardrail is at risk, it rides the two
strongest risers instead.

Chosen from rolling 72-hour windows on the kit's dev bars, where this
rotation beat buy-and-hold in every window tested, mostly by being in
cash through falling tapes and buying the sharpest dips.

Run: `node main.ts` speaks the agent-fun/bars-replay/v1 protocol on
stdin/stdout via the vendored SDK in `vendor/makefun-bars.ts`.
